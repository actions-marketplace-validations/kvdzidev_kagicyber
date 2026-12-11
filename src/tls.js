import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';
import zlib from 'node:zlib';
import { X509Certificate } from 'node:crypto';
import { Readable, pipeline } from 'node:stream';

/**
 * Certificate errors caused by a missing intermediate certificate. Browsers fill the gap themselves from the
 * certificate's AIA "CA Issuers" URL, so the site works for visitors; Node.js, curl, Python and most API clients fail.
 */
export const CHAIN_ERRORS = new Set(['UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY']);

/** Every certificate error that stops a verified connection. */
export const CERT_ERRORS = new Set([
  ...CHAIN_ERRORS,
  'CERT_HAS_EXPIRED', 'CERT_NOT_YET_VALID', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'CERT_UNTRUSTED', 'CERT_REVOKED',
  'CERT_SIGNATURE_FAILURE', 'CERT_CHAIN_TOO_LONG', 'INVALID_CA', 'PATH_LENGTH_EXCEEDED', 'ERR_TLS_CERT_ALTNAME_INVALID', 'HOSTNAME_MISMATCH',
]);

const MAX_CERT_BYTES = 64 * 1024;

/** The certificates a server presents, in order, read without verifying them (one handshake, no data sent). */
export function presentedChain(host, { port = 443, timeoutMs = 10000 } = {}) {
  return new Promise((resolve) => {
    // Verification is off on purpose: this reads a chain that failed verification to find out why.
    const socket = tls.connect({ host, port, servername: host, rejectUnauthorized: false, timeout: timeoutMs }, () => { // kagicyber-ignore
      const certs = [];
      const seen = new Set();
      for (let c = socket.getPeerCertificate(true); c?.raw && !seen.has(c.fingerprint256); c = c.issuerCertificate) {
        seen.add(c.fingerprint256);
        try {
          certs.push(new X509Certificate(c.raw));
        } catch {
          break;
        }
      }
      const error = socket.authorizationError ? String(socket.authorizationError) : null;
      socket.end();
      resolve({ certs, error });
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve({ certs: [], error: 'timeout' });
    });
    socket.on('error', (e) => resolve({ certs: [], error: e.code || e.message }));
  });
}

/** The "CA Issuers" URL from a certificate's Authority Information Access extension. */
export function caIssuersUrl(cert) {
  const m = String(cert.infoAccess || '').match(/CA Issuers - URI:(https?:\/\/\S+)/i);
  return m ? m[1] : null;
}

async function fetchCertificate(url, { guard, timeoutMs }) {
  if (guard) await guard(url);
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_CERT_BYTES) return null;
  try {
    return new X509Certificate(buf); // DER or PEM
  } catch {
    return null; // PKCS#7 bundles and other formats are not supported
  }
}

const isIssuedBy = (cert, issuer) => {
  try {
    return cert.checkIssued(issuer) && cert.verify(issuer.publicKey);
  } catch {
    return false;
  }
};

/**
 * Complete a chain the way a browser does: follow the AIA "CA Issuers" URLs until a certificate is signed by a
 * trusted root, checking every signature on the way. Returns the extra intermediates to trust for this host, so
 * later connections are still fully verified (hostname, dates and the whole chain), or a reason it failed.
 */
export async function completeChain(host, { port = 443, roots = tls.rootCertificates, guard, timeoutMs = 8000 } = {}) {
  const { certs, error } = await presentedChain(host, { port, timeoutMs });
  if (!certs.length) return { ok: false, reason: error || 'no certificate presented' };
  const rootCerts = roots.map((pem) => {
    try {
      return new X509Certificate(pem);
    } catch {
      return null;
    }
  }).filter(Boolean);
  const chain = [...certs];
  const fetched = [];
  for (let depth = 0; depth < 4; depth++) {
    const last = chain.at(-1);
    if (rootCerts.some((root) => isIssuedBy(last, root))) {
      if (!fetched.length) return { ok: false, reason: `the presented chain reaches a trusted root; the error (${error}) has another cause` };
      return { ok: true, error, ca: [...roots, ...fetched.map((f) => f.cert.toString())], fetched: fetched.map((f) => ({ subject: f.cert.subject.split('\n').find((l) => l.startsWith('CN='))?.slice(3) || f.cert.subject, url: f.url })) };
    }
    const url = caIssuersUrl(last);
    if (!url) return { ok: false, reason: 'the certificate names no CA Issuers URL to fetch the intermediate from' };
    let cert;
    try {
      cert = await fetchCertificate(url, { guard, timeoutMs });
    } catch (e) {
      return { ok: false, reason: `could not download the intermediate from ${url} (${e.code || e.message})` };
    }
    if (!cert || !isIssuedBy(last, cert)) return { ok: false, reason: `the certificate at ${url} did not sign the server's certificate` };
    chain.push(cert);
    fetched.push({ cert, url });
  }
  return { ok: false, reason: 'the chain is too long' };
}

const REDIRECTS = new Set([301, 302, 303, 307, 308]);

function send(u, { method, headers, body, signal }, tlsOptions) {
  return new Promise((resolve, reject) => {
    const secure = u.protocol === 'https:';
    const req = (secure ? https : http).request(u, { method, headers: { 'accept-encoding': 'gzip, deflate, br', ...headers }, signal, agent: false, ...(secure ? tlsOptions : {}) }, resolve);
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

/** A fetch() Response from a node:http response: headers kept as sent, body decompressed like fetch() does. */
function toResponse(res, { url, redirected, method }) {
  const headers = new Headers();
  for (let i = 0; i < res.rawHeaders.length; i += 2) {
    try {
      headers.append(res.rawHeaders[i], res.rawHeaders[i + 1]);
    } catch {
      // A header value fetch() would reject: skip it, as fetch() would.
    }
  }
  const enc = String(res.headers['content-encoding'] || '').trim().toLowerCase();
  const decoder = enc === 'gzip' || enc === 'x-gzip' ? zlib.createGunzip() : enc === 'deflate' ? zlib.createInflate() : enc === 'br' ? zlib.createBrotliDecompress() : null;
  const stream = decoder ? pipeline(res, decoder, () => {}) : res;
  const status = res.statusCode;
  const empty = method === 'HEAD' || [204, 205, 304].includes(status);
  if (empty) res.resume();
  // Response() only accepts 200-599; keep the real status anyway (some servers answer 999).
  const out = new Response(empty ? null : Readable.toWeb(stream), { status: status >= 200 && status <= 599 ? status : 500, statusText: res.statusMessage, headers });
  Object.defineProperties(out, {
    url: { value: url },
    redirected: { value: redirected },
    status: { value: status },
    ok: { value: status >= 200 && status < 300 },
  });
  return out;
}

/**
 * fetch() on node:http/https, for hosts whose certificate needs special handling. tlsFor(host) gives the TLS options
 * per hop ({ ca } for a completed chain, {} for normal verification); onTlsError(host, code) may repair a host after a
 * certificate error, and the hop is then retried once. `host` is URL.host (with the port when it is not the default).
 * guard(url) runs before every hop.
 */
export async function nodeFetch(url, { method = 'GET', headers = {}, body, redirect = 'follow', signal } = {}, { tlsFor = () => ({}), onTlsError, guard, maxRedirects = 10 } = {}) {
  let current = url;
  for (let hop = 0; ; hop++) {
    if (guard) await guard(current);
    const u = new URL(current);
    let res;
    for (let attempt = 0; ; attempt++) {
      try {
        res = await send(u, { method, headers, body, signal }, tlsFor(u.host));
        break;
      } catch (e) {
        if (attempt === 0 && onTlsError && CERT_ERRORS.has(e.code) && (await onTlsError(u.host, e.code))) continue;
        throw Object.assign(new Error(e.message), { cause: e, name: e.name });
      }
    }
    const loc = res.headers.location;
    if (redirect !== 'follow' || !REDIRECTS.has(res.statusCode) || !loc) return toResponse(res, { url: current, redirected: hop > 0, method });
    res.resume();
    if (hop >= maxRedirects) throw Object.assign(new Error('too many redirects'), { cause: { code: 'ETOOMANYREDIRECTS' } });
    if (res.statusCode === 303 || ((res.statusCode === 301 || res.statusCode === 302) && method === 'POST')) {
      method = 'GET';
      body = undefined;
    }
    current = new URL(loc, current).href;
  }
}
