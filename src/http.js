import tls from 'node:tls';
import { sleep, sameSite } from './util.js';
import { VERSION } from './version.js';
import { assertPublicUrl } from './netguard.js';
import { CERT_ERRORS, CHAIN_ERRORS, completeChain, nodeFetch } from './tls.js';

export const USER_AGENT = `Mozilla/5.0 (compatible; kagicyber/${VERSION}; +https://kagicyber.com/bot)`;

/**
 * Request profiles. Requests run in parallel up to `perHost`, paced to `rps` per host with a
 * little jitter. A 429/503 pauses the host (Retry-After honoured) and the request is retried up to twice.
 */
export const PROFILES = {
  quiet: { perHost: 1, rps: 2, jitter: 0.3, timeoutMs: 15000, maxRequests: 90 },
  balanced: { perHost: 6, rps: 12, jitter: 0.2, timeoutMs: 12000, maxRequests: 100 },
  fast: { perHost: 10, rps: 25, jitter: 0.1, timeoutMs: 10000, maxRequests: 120 },
};

const MAX_BACKOFF_MS = 8000;
const MAX_REDIRECTS = 10;

/**
 * Polite, parallel HTTP client: per-host concurrency cap and pacing, request budget,
 * response size cap, coalescing of identical GETs, and backoff on 429/503.
 */
export class Fetcher {
  constructor({ profile = 'balanced', maxRequests, timeoutMs, maxBytes = 3_000_000, userAgent = USER_AGENT, delayMs, publicOnly = false, lookup, tlsRoots } = {}) {
    // publicOnly: refuse non-public addresses on every request and every redirect hop (kagicyber serve).
    this.publicOnly = publicOnly;
    this.lookup = lookup;
    // TLS repairs, per host, after a certificate error (see _repairTls). `site` is the audited domain: only its
    // hosts may be read without certificate verification when the chain cannot be completed.
    this.tlsRoots = tlsRoots || tls.rootCertificates;
    this.site = null;
    this.tlsRepairs = new Map();
    this.tlsState = new Map();
    this.nodeTransport = false;
    const p = PROFILES[profile] || PROFILES.balanced;
    this.profile = PROFILES[profile] ? profile : 'balanced';
    this.perHost = p.perHost;
    // delayMs: 0 disables pacing entirely (used by the test suite).
    this.gapMs = delayMs === 0 ? 0 : delayMs ?? 1000 / p.rps;
    this.jitter = p.jitter;
    this.timeoutMs = timeoutMs ?? p.timeoutMs;
    this.maxRequests = maxRequests ?? p.maxRequests;
    this.maxBytes = maxBytes;
    this.userAgent = userAgent;
    this.count = 0;
    this.skipped = 0;
    this.log = [];
    this.hosts = new Map();
    this.inflight = new Map();
  }

  get remaining() {
    return this.maxRequests - this.count;
  }

  _host(url) {
    let h;
    try {
      h = new URL(url).host;
    } catch {
      h = 'invalid';
    }
    if (!this.hosts.has(h)) this.hosts.set(h, { active: 0, nextAt: 0, pausedUntil: 0 });
    return this.hosts.get(h);
  }

  async _acquire(state) {
    for (;;) {
      const now = Date.now();
      if (state.active < this.perHost && now >= state.nextAt && now >= state.pausedUntil) {
        state.active++;
        const gap = this.gapMs * (1 + (Math.random() * 2 - 1) * this.jitter);
        state.nextAt = now + Math.max(0, gap);
        return;
      }
      const wait = Math.max(state.nextAt - now, state.pausedUntil - now, 0);
      await sleep(Math.min(Math.max(wait, 10), 250));
    }
  }

  /** GET (or other method). Identical concurrent GETs share one request. */
  get(url, opts = {}) {
    const method = opts.method || 'GET';
    const key = method === 'GET' && !opts.body ? `${url}|${opts.redirect || 'follow'}|${JSON.stringify(opts.headers || {})}` : null;
    if (key && this.inflight.has(key)) return this.inflight.get(key);
    const p = this._run(url, opts);
    if (key) this.inflight.set(key, p);
    return p;
  }

  async _run(url, opts) {
    if (this.count >= this.maxRequests) {
      this.skipped++;
      return { url, status: 0, ok: false, error: 'request budget exhausted', headers: {}, setCookies: [], body: '' };
    }
    this.count++;
    const state = this._host(url);
    for (let attempt = 0; ; attempt++) {
      await this._acquire(state);
      let res;
      try {
        res = await this._fetch(url, opts);
      } finally {
        state.active--;
      }
      // Twice: the second pause is at least 4 s, since a 1-second pause did not lift thomann.de's rate limit.
      if ((res.status === 429 || res.status === 503) && attempt < 2) {
        const wait = Math.max(retryAfterMs(res.headers['retry-after']) ?? 0, attempt ? 4000 : 0);
        if (wait !== null && wait <= MAX_BACKOFF_MS) {
          state.pausedUntil = Date.now() + wait;
          continue;
        }
      }
      // Some servers answer a burst of requests with "200 OK" and a blank HTML body. Pause the host and read the page
      // again, up to twice.
      if (attempt < 2 && blankHtml(res, opts)) {
        state.pausedUntil = Date.now() + BLANK_RETRY_MS * (attempt + 1);
        continue;
      }
      return res;
    }
  }

  get _guard() {
    return this.publicOnly ? (u) => assertPublicUrl(u, this.lookup) : null;
  }

  /**
   * After a certificate error on `host`: complete a chain that only lacks an intermediate (still fully verified
   * afterwards), or, for the audited site only, read it without verification. Runs once per host.
   */
  _repairTls(host, code) {
    if (!this.tlsRepairs.has(host)) {
      this.tlsRepairs.set(host, (async () => {
        const { hostname, port } = new URL(`https://${host}`);
        let reason = null;
        if (CHAIN_ERRORS.has(code)) {
          const c = await completeChain(hostname, { port: Number(port) || 443, roots: this.tlsRoots, guard: this._guard });
          if (c.ok) return this._setTls(host, { host, error: code, mode: 'chain', ca: c.ca, intermediates: c.fetched });
          reason = c.reason;
        }
        if (this.site && sameSite(hostname, this.site)) return this._setTls(host, { host, error: code, mode: 'unverified', reason });
        return this._setTls(host, { host, error: code, mode: 'none', reason });
      })());
    }
    return this.tlsRepairs.get(host).then((r) => r.mode !== 'none');
  }

  _setTls(host, state) {
    this.tlsState.set(host, state);
    return state;
  }

  _tlsFor(host) {
    const s = this.tlsState.get(host);
    if (s?.mode === 'chain') return { ca: s.ca };
    // Only the audited site, only after its certificate failed: the finding and a limitation say so.
    if (s?.mode === 'unverified') return { rejectUnauthorized: false }; // kagicyber-ignore
    return {};
  }

  /** What was repaired, for the report: host, original error, mode and the intermediates that were fetched. */
  tlsSummary() {
    return [...this.tlsState.values()].map(({ host, error, mode, intermediates, reason }) => ({ host, error, mode, intermediates: intermediates || [], reason: reason || null }));
  }

  /** fetch() that, in publicOnly mode, checks the address of the URL and of every redirect target. */
  async _guardedFetch(url, init) {
    if (this.nodeTransport) {
      return nodeFetch(url, init, { tlsFor: (h) => this._tlsFor(h), onTlsError: (h, code) => this._repairTls(h, code), guard: this._guard, maxRedirects: MAX_REDIRECTS });
    }
    if (!this.publicOnly) return fetch(url, init);
    const follow = init.redirect !== 'manual';
    let current = url;
    for (let hop = 0; ; hop++) {
      await assertPublicUrl(current, this.lookup);
      const res = await fetch(current, { ...init, redirect: 'manual' });
      const loc = res.headers.get('location');
      if (!follow || res.status < 300 || res.status > 399 || !loc) {
        if (hop > 0) Object.defineProperties(res, { url: { value: current }, redirected: { value: true } });
        return res;
      }
      if (hop >= MAX_REDIRECTS) throw Object.assign(new Error('too many redirects'), { cause: { code: 'ETOOMANYREDIRECTS' } });
      await res.body?.cancel().catch(() => {});
      current = new URL(loc, current).href;
    }
  }

  async _fetch(url, opts = {}, retried = false) {
    const { redirect = 'follow', maxBytes = this.maxBytes, headers = {}, method = 'GET', body } = opts;
    const started = Date.now();
    try {
      const res = await this._guardedFetch(url, {
        method,
        body,
        redirect,
        headers: { 'user-agent': this.userAgent, accept: '*/*', 'accept-language': 'en;q=0.8, *;q=0.5', ...headers },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      const ttfb = Date.now() - started;
      const h = {};
      res.headers.forEach((v, k) => {
        if (k !== 'set-cookie') h[k] = v;
      });
      const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
      const text = await readText(res, maxBytes);
      const out = {
        url,
        finalUrl: res.url || url,
        status: res.status,
        ok: res.ok,
        redirected: res.redirected,
        headers: h,
        setCookies,
        body: text.body,
        bytes: text.bytes,
        truncated: text.truncated,
        ttfb,
        ms: Date.now() - started,
      };
      this.log.push({ url, status: res.status, ms: out.ms });
      return out;
    } catch (err) {
      const msg = networkErrorCode(err);
      // A certificate error: switch to the transport that can repair TLS per host, and try once more.
      if (!retried && CERT_ERRORS.has(msg)) {
        this.nodeTransport = true;
        return this._fetch(url, opts, true);
      }
      this.log.push({ url, status: 0, error: msg });
      return { url, status: 0, ok: false, error: msg, headers: {}, setCookies: [], body: '' };
    }
  }
}

/**
 * A short, useful reason for a failed fetch. undici wraps the socket error in `cause`, and for
 * dual-stack hosts in an AggregateError (`cause.errors`), so a bare `err.name` would only say "TypeError".
 */
export function networkErrorCode(err) {
  const cause = err?.cause;
  if (err?.name === 'TimeoutError' || err?.name === 'AbortError') return 'timeout';
  if (err?.code === 'EBLOCKED') return err.message;
  return cause?.code || cause?.errors?.find((e) => e?.code)?.code || cause?.message || err?.message || err?.name || String(err);
}

const NETWORK_HELP = {
  ENOTFOUND: 'the domain does not resolve in DNS; check the spelling',
  EAI_AGAIN: 'the DNS lookup failed; check the internet connection and try again',
  ECONNREFUSED: 'the server refused the connection',
  ECONNRESET: 'the server closed the connection',
  EHOSTUNREACH: 'the server is not reachable from this network',
  ENETUNREACH: 'the network is not reachable from this machine',
  timeout: 'no answer within the time limit; try again or raise it with --timeout 30000',
  ETOOMANYREDIRECTS: 'the site redirects in a loop',
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'the server does not send the intermediate certificate, and it could not be fetched from the address in the certificate',
  CERT_HAS_EXPIRED: 'the TLS certificate has expired',
  DEPTH_ZERO_SELF_SIGNED_CERT: 'the TLS certificate is self-signed',
  ERR_TLS_CERT_ALTNAME_INVALID: 'the TLS certificate is for a different domain',
};

/** A plain-language explanation of a network error code, or null. */
export function explainNetworkError(code) {
  if (NETWORK_HELP[code]) return NETWORK_HELP[code];
  if (CERT_ERRORS.has(code)) return 'the TLS certificate could not be verified';
  if (/^EBLOCKED|blocked non-public address/.test(code || '')) return 'the address is private or reserved, which this audit does not connect to';
  return null;
}

const BLANK_RETRY_MS = 1500;

/** A GET that returned 200 with an HTML content type and nothing but whitespace in the body. */
export function blankHtml(res, opts = {}) {
  if ((opts.method || 'GET') !== 'GET' || res.status !== 200) return false;
  if (!/text\/html/i.test(res.headers?.['content-type'] || '')) return false;
  return typeof res.body === 'string' && res.body.trim() === '';
}

/** Retry-After in ms (seconds or HTTP date); null means "do not retry"; missing header = 1 s. */
export function retryAfterMs(v) {
  if (v == null || v === '') return 1000;
  if (/^\d+$/.test(String(v).trim())) return Number(v) * 1000;
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : Math.max(0, t - Date.now());
}

async function readText(res, maxBytes) {
  if (!res.body) return { body: '', truncated: false, bytes: 0 };
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      chunks.push(value.subarray(0, value.byteLength - (size - maxBytes)));
      truncated = true;
      try {
        await reader.cancel();
      } catch {}
      break;
    }
    chunks.push(value);
  }
  const buf = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  return { body: new TextDecoder('utf-8', { fatal: false }).decode(buf), truncated, bytes: size };
}
