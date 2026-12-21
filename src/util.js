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
  // "inpost-group" and "groupe-ldlc": the brand at either end of a hyphenated label.
  return apexOf(host).split('.').slice(0, -1).some((l) => l === brand || l.startsWith(`${brand}-`) || l.endsWith(`-${brand}`));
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
  ordf: 'ª', ordm: 'º', iexcl: '¡', iquest: '¿', cent: '¢', curren: '¤', brvbar: '¦', uml: '¨', not: '¬', macr: '¯',
  plusmn: '±', sup1: '¹', sup2: '²', sup3: '³', acute: '´', micro: 'µ', cedil: '¸', frac14: '¼', frac12: '½', frac34: '¾',
  divide: '÷', thinsp: ' ', ensp: ' ', emsp: ' ', lrm: '', rlm: '', prime: '′', Prime: '″', minus: '-', larr: '←', rarr: '→',
};
// Latin-1 and Latin Extended-A letters (&eacute; &Auml; &szlig; &oelig; ...): French, German, Spanish, Nordic and other pages
// still write accented letters this way, and "Mentions l&eacute;gales" must read as "Mentions légales".
for (const [base, marks] of Object.entries({
  a: { grave: 'àÀ', acute: 'áÁ', circ: 'âÂ', tilde: 'ãÃ', uml: 'äÄ', ring: 'åÅ' },
  e: { grave: 'èÈ', acute: 'éÉ', circ: 'êÊ', uml: 'ëË' },
  i: { grave: 'ìÌ', acute: 'íÍ', circ: 'îÎ', uml: 'ïÏ' },
  o: { grave: 'òÒ', acute: 'óÓ', circ: 'ôÔ', tilde: 'õÕ', uml: 'öÖ', slash: 'øØ' },
  u: { grave: 'ùÙ', acute: 'úÚ', circ: 'ûÛ', uml: 'üÜ' },
  y: { acute: 'ýÝ', uml: 'ÿŸ' },
  n: { tilde: 'ñÑ' },
  c: { cedil: 'çÇ', caron: 'čČ' },
  s: { caron: 'šŠ' },
  z: { caron: 'žŽ' },
})) {
  for (const [mark, [lower, upper]] of Object.entries(marks)) {
    NAMED[base + mark] = lower;
    NAMED[base.toUpperCase() + mark] = upper;
  }
}
Object.assign(NAMED, { szlig: 'ß', aelig: 'æ', AElig: 'Æ', oelig: 'œ', OElig: 'Œ', eth: 'ð', ETH: 'Ð', thorn: 'þ', THORN: 'Þ' });

/** Soft hyphens and zero-width characters: "Daten&shy;schutz" and "Impres\u200Bsum" must still match. */
const INVISIBLE = /[\u00ad\u200b-\u200d\u2060\ufeff]/g;

/** Decode HTML entities in one pass (enough for link text and page text); "&amp;middot;" stays "&middot;". */
export function decodeEntities(s) {
  return stripControl(s.replace(/&(?:#(\d{1,8})|#x([0-9a-f]{1,8})|([a-z][a-z0-9]{1,7}));/gi, (m, d, h, name) => {
    if (d) return codePoint(Number(d));
    if (h) return codePoint(parseInt(h, 16));
    // Case matters for letters (&Eacute; is É); "&AMP;" and "&NBSP;" in the wild still mean & and a space.
    const v = NAMED[name] ?? NAMED[name.toLowerCase()];
    return v === undefined ? m : v;
  })).replace(INVISIBLE, '');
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
    // A long `<...>` is still a tag when a name follows the `<` (Astro and Next put kilobytes of JSON props in
    // attributes); a bare "<" in text ("a < b ... >") keeps the 8 KB limit so a stray one cannot swallow a page.
    if (gt - lt - 1 > 8192 && !/[a-z/!]/i.test(s[lt + 1] || '')) continue;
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

/**
 * UTF-8 text that was decoded once as Windows-1250 or Windows-1252 and saved again ("ś" stored as "Ĺ›", "é" as "Ã©").
 * The bytes really are wrong, so visitors see the garbled text too; the checks still read what the author wrote.
 */
export const MOJIBAKE = /Ä[…\u0085\u0099\u0087\u008d]|Å[›¼‚ºž›„]|Ã[©¡³¼¶¤±§ª]|â€[™œ“”\u009d\u0093\u0094]|Ĺ[›‚ş„Ľš]|Ä‡|Ä™|Ăł/g;
export const countMojibake = (text) => (String(text || '').match(MOJIBAKE) || []).length;
let codePages = null;
function loadCodePages() {
  if (codePages) return codePages;
  codePages = [];
  for (const enc of ['windows-1250', 'windows-1252']) {
    try {
      const d = new TextDecoder(enc);
      const map = new Map();
      for (let b = 0x80; b < 256; b++) {
        const ch = d.decode(Uint8Array.of(b));
        if (!map.has(ch)) map.set(ch, b);
      }
      codePages.push(map);
    } catch {
      // A Node.js build without full ICU has no legacy decoders: the text is left as it is.
    }
  }
  return codePages;
}
export function repairMojibake(text) {
  const s = String(text || '');
  const before = countMojibake(s);
  if (before < 3) return s;
  const utf8 = new TextDecoder('utf-8', { fatal: true });
  let best = s;
  let bestCount = before;
  for (const map of loadCodePages()) {
    const out = s.replace(/[\u0080-￿]+/g, (run) => {
      const bytes = [];
      for (const ch of run) {
        const b = map.get(ch);
        if (b === undefined) return run;
        bytes.push(b);
      }
      try {
        return utf8.decode(Uint8Array.from(bytes));
      } catch {
        return run;
      }
    });
    const n = countMojibake(out);
    if (n < bestCount) {
      best = out;
      bestCount = n;
    }
  }
  return best;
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

/** How many of the GDPR art. 13 items a privacy text mentions, in the languages the rules cover (0-7). */
/**
 * An HTTP status that says the server would not serve the page to us (no answer, login, bot protection, rate limit,
 * server error), as opposed to a 404 or 410 that says the page is gone.
 */
export const blockedStatus = (s) => s === 0 || s === 401 || s === 403 || s === 429 || s >= 500;

/**
 * GDPR art. 13 items in more languages (Dutch, Nordic, Baltic, Czech, Slovak, Romanian, Greek, Hungarian), shared by
 * C-04, the EU-A2 rows and privacyQuality. Each value is a regex alternation, matched case-insensitively.
 */
/** English phrasings of the complaint right and the recipients that do not use the legal terms. */
export const PLAIN_EN = {
  complaint: "complain\\b|data protection authority|lodge a complaint",
  recipients: "who processes|process(es|ing)? (your |personal )?data (for|on behalf of) us|service providers?\\b|sub-?processors?",
};

export const PRIVACY_WORDS = {
  controller: 'verantwoordelijk(e)? (voor|is)|is verantwoordelijk|personuppgiftsansvarig|dataansvarlig|behandlingsansvarlig|rekisterinpitäjä|vastutav töötleja|správce (osobních )?údajů|prevádzkovateľ|operatorul|υπεύθυνος επεξεργασίας|adatkezelő',
  // Polish policies in plain language give the purpose without the word "cel": "Robimy to, aby odpowiedzieć",
  // "Dane te są potrzebne, aby wyświetlić stronę", "Po co przetwarzamy dane".
  purposes: 'w jakim celu|po co (przetwarzamy|zbieramy|wykorzystujemy|używamy)|do czego (wykorzystujemy|używamy|służą)|(robimy|przetwarzamy|zbieramy|wykorzystujemy|używamy) (to|je|ich|dane|twoje dane)[^.]{0,40}?,? (aby|żeby|by)\\s|(dane|informacje) (te )?(są )?(nam )?potrzebne,? (aby|żeby|by|do)\\s|aux fins|à des fins|pourquoi collectons|why (do )?we (collect|process)|how we use (your|the)|wofür wir|para qué (usamos|utilizamos|tratamos)|per quali finalità|waarvoor (we|wij) |formål|ändamål|tarkoitu|účel|eesmärk|scopul|σκοπ|célj',
  basis: 'grondslag|retsgrundlag|rättslig grund|rettslig grunnlag|oikeusperuste|käsittelyperuste|právní (základ|titul)|právny základ|õiguslik alus|temeiul? legal|νομική βάση|jogalap',
  retention: 'opbevar|lagras|lagres|lagrer|säilyt|uchováv|doba uložení|säilit|păstr|διατήρ|megőrz',
  // Polish: a "Twoje prawa" heading, "Masz prawo do:" followed by a list, or the list items themselves.
  rights: 'twoje prawa|masz prawo (do\\s*:|do (dostępu|sprostowania|usunięcia|ograniczenia|przenoszenia|sprzeciwu|wniesienia skargi|żądania)|żądać)|przysługuj\\p{L}* (ci|pani|panu|państwu) (następujące )?prawa|sprostowani[ae] (swoich |twoich )?danych|droits? d.accès|vous (avez|disposez) (le|du|d.un) droit|you have the right|sie haben das recht|tiene(s)? (el )?derecho|hai il diritto|ha il diritto|u heeft (het )?recht|tem o direito|dine rettigheder|dine rettigheter|dina rättigheter|oikeutesi|rekisteröidyn oikeudet|vaše práva|právo na přístup|teie õigused|drepturile|δικαιώματ|jogai',
  complaint: 'klacht|klage|klagomål|valitus|stížnost|sťažnosť|kaebus|plângere|καταγγελία|panasz|datatilsynet|integritetsskyddsmyndigheten|tietosuojavaltuutet|andmekaitse|ÚOOÚ|ANSPDCP|Αρχή Προστασίας|NAIH|Datenschutzbehörde|EDÖB|\\bAPD\\b|\\bGBA\\b|\\bCNPD\\b',
  recipients: 'qui a accès|who has access|wer hat zugriff|partag\\p{L}* vos (informations|données)|share your (personal )?(data|information)|transmettre les informations|derden|verwerker|modtager|mottaker|mottagare|vastaanottaj|příjemc|príjemc|vastuvõtja|destinatar|αποδέκτ|címzett|third part(y|ies)|weitergabe|sous-traitant|encargado del tratamiento|responsabil\\p{L}* del trattamento',
};
const PRIVACY_ITEMS = [
  new RegExp(`controller|administrator|verantwortlich|responsable|titolare|verwerkingsverantwoordelijke|operated by|we are|${PRIVACY_WORDS.controller}`, 'iu'),
  new RegExp(`purpose|cel(u|ach)? przetwarzania|zweck|finalit|propósito|doel(einden)?\\b|finalidade|${PRIVACY_WORDS.purposes}`, 'iu'),
  new RegExp(`legal basis|lawful basis|legitimate interest|podstaw|rechtsgrundlage|base (légale|juridique|jurídica|giuridica|legal)|${PRIVACY_WORDS.basis}`, 'iu'),
  new RegExp(`retention|retain|how long|przechowyw|przechowuj|speicherdauer|aufbewahr|conservation|conservación|conservazione|bewaartermijn|bewaren|${PRIVACY_WORDS.retention}`, 'iu'),
  new RegExp(`your rights|right (of|to) access|prawo do|ihre rechte|vos droits|sus derechos|i tuoi diritti|uw rechten|seus direitos|${PRIVACY_WORDS.rights}`, 'iu'),
  new RegExp(`supervisory authority|complain|skarg|beschwerde|réclamation|reclamación|reclamo|UODO|CNIL|ICO\\b|${PRIVACY_WORDS.complaint}`, 'iu'),
  new RegExp(`recipient|odbiorc|empfänger|destinataire|destinatari|ontvanger|processors?\\b|${PLAIN_EN.recipients}|${PRIVACY_WORDS.recipients}`, 'iu'),
];
export const privacyQuality = (text) => PRIVACY_ITEMS.filter((re) => re.test(text || '')).length;
