import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import { Fetcher, explainNetworkError } from '../src/http.js';
import { CERT_ERRORS } from '../src/tls.js';

// A throwaway PKI made per run with the openssl CLI, so no private key ever lives in the repository.
const hasOpenssl = (() => {
  try {
    execFileSync('openssl', ['version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();
const skip = !hasOpenssl && 'openssl CLI not available';

let dir;
let aia;
let chainless;
let selfSigned;
const listen = (srv) => new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));

before(async () => {
  if (!hasOpenssl) return;
  dir = mkdtempSync(join(tmpdir(), 'kc-tls-'));
  const ssl = (...a) => execFileSync('openssl', a, { cwd: dir, stdio: 'ignore' });
  const ec = ['-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes'];
  aia = http.createServer((req, res) => {
    if (req.url !== '/int.cer') return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': 'application/pkix-cert' });
    res.end(readFileSync(join(dir, 'int.der')));
  });
  const aiaUrl = `http://127.0.0.1:${await listen(aia)}/int.cer`;
  writeFileSync(join(dir, 'ca.ext'), 'basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\n');
  writeFileSync(join(dir, 'leaf.ext'), `basicConstraints=CA:FALSE\nsubjectAltName=IP:127.0.0.1\nauthorityInfoAccess=caIssuers;URI:${aiaUrl}\n`);
  ssl('req', '-x509', ...ec, '-keyout', 'root.key', '-out', 'root.pem', '-days', '2', '-subj', '/CN=KagiCyber Test Root', '-addext', 'basicConstraints=critical,CA:TRUE', '-addext', 'keyUsage=critical,keyCertSign,cRLSign');
  ssl('req', ...ec, '-keyout', 'int.key', '-out', 'int.csr', '-subj', '/CN=KagiCyber Test Intermediate');
  ssl('x509', '-req', '-in', 'int.csr', '-CA', 'root.pem', '-CAkey', 'root.key', '-CAcreateserial', '-out', 'int.pem', '-days', '2', '-extfile', 'ca.ext');
  ssl('x509', '-in', 'int.pem', '-outform', 'DER', '-out', 'int.der');
  ssl('req', ...ec, '-keyout', 'leaf.key', '-out', 'leaf.csr', '-subj', '/CN=127.0.0.1');
  ssl('x509', '-req', '-in', 'leaf.csr', '-CA', 'int.pem', '-CAkey', 'int.key', '-CAcreateserial', '-out', 'leaf.pem', '-days', '2', '-extfile', 'leaf.ext');
  ssl('req', '-x509', ...ec, '-keyout', 'self.key', '-out', 'self.pem', '-days', '2', '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1');
  const read = (f) => readFileSync(join(dir, f));
  // The misconfiguration from the field: only the leaf, no intermediate. The body is gzip, like most servers send.
  chainless = https.createServer({ key: read('leaf.key'), cert: read('leaf.pem') }, (req, res) => {
    res.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip', 'set-cookie': ['a=1; Secure', 'b=2; Secure'] });
    res.end(zlib.gzipSync('<html><body>chain completed</body></html>'));
  });
  selfSigned = https.createServer({ key: read('self.key'), cert: read('self.pem') }, (req, res) => res.end('self-signed'));
  chainless.port = await listen(chainless);
  selfSigned.port = await listen(selfSigned);
});

after(() => {
  for (const s of [aia, chainless, selfSigned]) s?.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
});

test('a missing intermediate is fetched from AIA and the chain is still verified', { skip }, async () => {
  const root = readFileSync(join(dir, 'root.pem'), 'utf8');
  const f = new Fetcher({ delayMs: 0, tlsRoots: [root] });
  const r = await f.get(`https://127.0.0.1:${chainless.port}/`);
  assert.equal(r.status, 200, r.error);
  assert.equal(r.body, '<html><body>chain completed</body></html>', 'gzip body is decoded');
  assert.equal(r.headers['content-encoding'], 'gzip', 'headers stay as the server sent them (compression checks)');
  assert.equal(r.setCookies.length, 2);
  const [repair] = f.tlsSummary();
  assert.equal(repair.mode, 'chain');
  assert.match(repair.intermediates[0].url, /\/int\.cer$/);
  // Completing one chain does not lower the bar elsewhere: a self-signed host still fails.
  const bad = await f.get(`https://127.0.0.1:${selfSigned.port}/`);
  assert.equal(bad.status, 0);
  assert.ok(CERT_ERRORS.has(bad.error), bad.error);
});

test('an untrusted certificate is read without verification only for the audited site', { skip }, async () => {
  const other = new Fetcher({ delayMs: 0 });
  assert.equal((await other.get(`https://127.0.0.1:${selfSigned.port}/`)).status, 0, 'not the audited site: refused');
  const site = new Fetcher({ delayMs: 0 });
  site.site = '127.0.0.1';
  const r = await site.get(`https://127.0.0.1:${selfSigned.port}/`);
  assert.equal(r.status, 200);
  assert.equal(r.body, 'self-signed');
  assert.equal(site.tlsSummary()[0].mode, 'unverified');
});

test('network errors are explained in plain language', () => {
  assert.match(explainNetworkError('UNABLE_TO_VERIFY_LEAF_SIGNATURE'), /intermediate certificate/);
  assert.match(explainNetworkError('ENOTFOUND'), /does not resolve/);
  assert.match(explainNetworkError('CERT_HAS_EXPIRED'), /expired/);
  assert.equal(explainNetworkError('SOMETHING_ELSE'), null);
});
