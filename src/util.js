import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, isAbsolute } from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Absolute path of npm's JavaScript entry point next to the running Node.js, or null. */
function npmCli() {
  const bin = dirname(process.execPath);
  const candidates = [
    process.env.npm_execpath,
    join(bin, 'node_modules', 'npm', 'bin', 'npm-cli.js'), // Windows installers, nvm-windows
    join(bin, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'), // Unix prefix layout
  ];
  return candidates.find((p) => p && isAbsolute(p) && /npm-cli\.js$/.test(p) && existsSync(p)) || null;
}

/**
 * Run npm with fixed arguments, never through a shell. A shell would let `cmd.exe` pick up an
 * `npm.cmd` planted in the working directory (for example inside a repository being scanned), so npm
 * is started as `node <absolute npm-cli.js>`. On Unix, without that file, `npm` is resolved from PATH only.
 */
export function spawnNpm(args, opts = {}) {
  const cli = npmCli();
  if (cli) return spawnSync(process.execPath, [cli, ...args], { ...opts, shell: false });
  if (process.platform === 'win32') return { status: null, stdout: '', stderr: '', error: new Error('npm not found next to node') };
  return spawnSync('npm', args, { ...opts, shell: false });
}

export const uniq = (arr) => [...new Set(arr)];

/** "shop (cart link /koszyk, "do koszyka"), saas (...)": the site types with the evidence that chose them. */
export function siteTypeText(r) {
  return (r.siteTypes || []).map((t) => {
    const why = r.siteTypeSignals?.[t];
    return why?.length ? `${t} (${why.slice(0, 2).join(', ')})` : t;
  }).join(', ');
}

export function truncate(s, n = 160) {
  if (s == null) return '';
  s = stripControl(s);
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** Mask a secret: first 4 + last 4 characters plus length. Never print secrets in full. */
export function maskSecret(v) {
  v = String(v);
  return v.length <= 12 ? `${v.slice(0, 2)}…(len ${v.length})` : `${v.slice(0, 4)}…${v.slice(-4)} (len ${v.length})`;
}

/** Strip "www." to get the domain used for DNS e-mail records. No public-suffix list: good enough for apex domains. */
export function apexOf(host) {
  return host.replace(/^www\./i, '').toLowerCase();
}

/** True when `host` is the target host or one of its subdomains / parent site. */
export function sameSite(host, targetHost) {
  const a = apexOf(host);
  const b = apexOf(targetHost);
  return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
}

/** The brand label of a host: "doctolib" for www.doctolib.fr, "example" for shop.example.co.uk. */
export function brandOf(host) {
  const labels = apexOf(host).split('.');
  if (labels.length < 2) return labels[0] || '';
  return labels.length >= 3 && labels.at(-2).length <= 3 ? labels.at(-3) : labels.at(-2);
}

/**
 * The same site, or another domain of the same brand: legal texts are often hosted apart (doctolib.fr links to
 * doctolib.legal, inpost.pl to terms.inpost-group.com). Short brand labels are not trusted: "abc" is in too many hosts.
 */
export function sameBrand(host, targetHost) {
  if (sameSite(host, targetHost)) return true;
  const brand = brandOf(targetHost);
  if (brand.length < 4) return false;
  return apexOf(host).split('.').slice(0, -1).some((l) => l === brand || l.startsWith(`${brand}-`));
}

export function isLocalHost(host) {
  return /^(localhost|127\.\d+\.\d+\.\d+|\[?::1\]?|0\.0\.0\.0)$/i.test(host);
}

export function safeUrl(u, base) {
  try {
    return new URL(u, base);
  } catch {
    return null;
  }
}

const NAMED = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", middot: '·', bull: '•', ndash: '-', mdash: '-', hellip: '...',
  copy: '©', reg: '®', trade: '™', sect: '§', para: '¶', deg: '°', euro: '€', pound: '£', yen: '¥', times: '×',
  laquo: '«', raquo: '»', lsquo: "'", rsquo: "'", sbquo: "'", ldquo: '"', rdquo: '"', bdquo: '"', shy: '', zwnj: '', zwj: '',
};

/** Decode HTML entities in one pass (enough for link text and page text); "&amp;middot;" stays "&middot;". */
export function decodeEntities(s) {
  return stripControl(s.replace(/&(?:#(\d{1,8})|#x([0-9a-f]{1,8})|([a-z]{2,8}));/gi, (m, d, h, name) => {
    if (d) return codePoint(Number(d));
    if (h) return codePoint(parseInt(h, 16));
    const v = NAMED[name.toLowerCase()];
    return v === undefined ? m : v;
  }));
}

/** A character reference to text; invalid code points (which make String.fromCodePoint throw) become U+FFFD. */
function codePoint(n) {
  return Number.isInteger(n) && n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '�';
}

/** Remove `<tag ...>...</tag>` blocks (or `<!-- ... -->` with tag '!--') with indexOf: linear even when a block is unterminated. */
function stripBlocks(html, tag) {
  const lower = html.toLowerCase();
  const openTok = tag === '!--' ? '<!--' : `<${tag}`;
  const closeTok = tag === '!--' ? '-->' : `</${tag}`;
  let out = '';
  let i = 0;
  for (;;) {
    const open = lower.indexOf(openTok, i);
    if (open === -1) return out + html.slice(i);
    out += `${html.slice(i, open)} `;
    const close = lower.indexOf(closeTok, open + openTok.length);
    if (close === -1) return out; // unterminated: drop the rest, as a browser would treat it as script/comment text
    const end = tag === '!--' ? close + 3 : html.indexOf('>', close) + 1 || html.length;
    i = end;
  }
}

/** Control characters from a page (raw or via &#27;) must never reach a terminal: they can retitle windows or write the clipboard. */
// eslint-disable-next-line no-control-regex -- matching control characters is the point
export const stripControl = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '');

/**
 * Replace every `<...>` (up to 8 KB inside) with a space. Same result as s.replace(/<[^>]{0,8192}>/g, ' '),
 * but the regex rescans up to 8 KB for each `<` that is never closed, so a page of them took seconds.
 */
function stripTags(s) {
  let out = '';
  let i = 0;
  let gt = -1;
  for (let lt = s.indexOf('<'); lt !== -1; lt = s.indexOf('<', lt + 1)) {
    if (gt <= lt) gt = s.indexOf('>', lt + 1);
    if (gt === -1) break;
    if (gt - lt - 1 > 8192) continue;
    out += `${s.slice(i, lt)} `;
    i = gt + 1;
    lt = gt;
  }
  return out + s.slice(i);
}

/** Cloudflare Email Address Obfuscation: the first byte is the key, every following byte is XORed with it. */
function cfDecode(hex) {
  if (!/^(?:[0-9a-f]{2}){4,}$/i.test(hex)) return null;
  const key = parseInt(hex.slice(0, 2), 16);
  const bytes = new Uint8Array(hex.length / 2 - 1);
  for (let i = 2; i < hex.length; i += 2) bytes[i / 2 - 1] = parseInt(hex.slice(i, i + 2), 16) ^ key;
  const s = new TextDecoder().decode(bytes);
  return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(s) ? s : null;
}

/**
 * Put back e-mail addresses hidden by Cloudflare ("[email protected]" in the page, the address XOR-encoded in
 * data-cfemail or in a /cdn-cgi/l/email-protection#... link). A visitor's browser decodes them with a script; a
 * passive check that does not would report a missing e-mail address on every site with the feature on.
 */
export function decodeCfEmails(html) {
  const s = String(html);
  if (!s.includes('cfemail') && !s.includes('email-protection')) return s;
  return s
    .replace(/<(span|a)\b([^>]*)\bdata-cfemail\s*=\s*["']?([0-9a-f]+)["']?[^>]*>[\s\S]{0,300}?<\/\1>/gi, (m, tag, attrs, hex) => {
      const e = cfDecode(hex);
      if (!e) return m;
      return tag.toLowerCase() === 'a' ? `<a href="mailto:${e}">${e}</a>` : e;
    })
    .replace(/(href\s*=\s*["']?)[^"'>\s]*\/cdn-cgi\/l\/email-protection#([0-9a-f]+)/gi, (m, pre, hex) => {
      const e = cfDecode(hex);
      return e ? `${pre}mailto:${e}` : m;
    });
}

export function htmlToText(html) {
  let s = decodeCfEmails(html);
  for (const tag of ['script', 'style', 'noscript', '!--']) s = stripBlocks(s, tag);
  return stripControl(decodeEntities(stripTags(s)))
    .replace(/\s+/g, ' ')
    .trim();
}

/** Parse the attributes of a single tag's attribute string into a lower-cased map. */
export function parseAttrs(s) {
  const out = {};
  const re = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(s))) {
    out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

export const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'];
export const sevRank = (s) => {
  const i = SEVERITY_ORDER.indexOf(s);
  return i === -1 ? SEVERITY_ORDER.length : i;
};

export function sortBySeverity(findings) {
  return [...findings].sort((a, b) => sevRank(a.severity) - sevRank(b.severity));
}

export function todayISO(d = new Date()) {
  return d.toISOString().slice(0, 10);
}
