/** Detect target jurisdictions from language, ccTLD, currency, phone prefixes and company identifiers. */

export const COUNTRIES = {
  PL: ['Poland', true], DE: ['Germany', true], AT: ['Austria', true], FR: ['France', true],
  IT: ['Italy', true], ES: ['Spain', true], NL: ['Netherlands', true], BE: ['Belgium', true],
  IE: ['Ireland', true], PT: ['Portugal', true], SE: ['Sweden', true], DK: ['Denmark', true],
  FI: ['Finland', true], CZ: ['Czechia', true], SK: ['Slovakia', true], HU: ['Hungary', true],
  RO: ['Romania', true], BG: ['Bulgaria', true], GR: ['Greece', true], HR: ['Croatia', true],
  SI: ['Slovenia', true], LT: ['Lithuania', true], LV: ['Latvia', true], EE: ['Estonia', true],
  LU: ['Luxembourg', true], MT: ['Malta', true], CY: ['Cyprus', true],
  GB: ['United Kingdom', false], CH: ['Switzerland', false], NO: ['Norway', false], TR: ['Turkey', false],
  UA: ['Ukraine', false], US: ['United States', false], CA: ['Canada', false], MX: ['Mexico', false],
  BR: ['Brazil', false], AR: ['Argentina', false], CL: ['Chile', false], CO: ['Colombia', false],
  PE: ['Peru', false], JP: ['Japan', false], KR: ['South Korea', false], CN: ['China', false],
  TW: ['Taiwan', false], HK: ['Hong Kong', false], IN: ['India', false], AU: ['Australia', false],
  NZ: ['New Zealand', false], SG: ['Singapore', false], PH: ['Philippines', false], ID: ['Indonesia', false],
  VN: ['Vietnam', false], IL: ['Israel', false], SA: ['Saudi Arabia', false], AE: ['United Arab Emirates', false],
  EG: ['Egypt', false], ZA: ['South Africa', false], NG: ['Nigeria', false], KE: ['Kenya', false], MA: ['Morocco', false],
};

const TLD = {
  pl: 'PL', de: 'DE', at: 'AT', fr: 'FR', it: 'IT', es: 'ES', nl: 'NL', be: 'BE', ie: 'IE', pt: 'PT', se: 'SE', dk: 'DK', fi: 'FI',
  cz: 'CZ', sk: 'SK', hu: 'HU', ro: 'RO', bg: 'BG', gr: 'GR', hr: 'HR', si: 'SI', lt: 'LT', lv: 'LV', ee: 'EE', lu: 'LU', mt: 'MT', cy: 'CY',
  uk: 'GB', ch: 'CH', no: 'NO', tr: 'TR', ua: 'UA', us: 'US', ca: 'CA', mx: 'MX', br: 'BR', ar: 'AR', cl: 'CL', pe: 'PE', jp: 'JP',
  kr: 'KR', cn: 'CN', tw: 'TW', hk: 'HK', in: 'IN', au: 'AU', nz: 'NZ', sg: 'SG', ph: 'PH', id: 'ID', vn: 'VN', il: 'IL', sa: 'SA',
  ae: 'AE', eg: 'EG', za: 'ZA', ng: 'NG', ke: 'KE', ma: 'MA',
};
/** ccTLDs widely used as generic domains: ignored. */
const GENERIC_TLD = new Set(['io', 'co', 'ai', 'me', 'tv', 'ly', 'fm', 'gg', 'app', 'dev', 'to', 'cc', 'ws', 'sh', 'so', 'is', 'it.com']);

const LANG = {
  pl: 'PL', de: 'DE', fr: 'FR', it: 'IT', es: 'ES', nl: 'NL', cs: 'CZ', sk: 'SK', hu: 'HU', ro: 'RO', sv: 'SE', da: 'DK', fi: 'FI',
  nb: 'NO', nn: 'NO', no: 'NO', el: 'GR', bg: 'BG', hr: 'HR', sl: 'SI', lt: 'LT', lv: 'LV', et: 'EE', ja: 'JP', ko: 'KR', zh: 'CN',
  tr: 'TR', he: 'IL', vi: 'VN', uk: 'UA', pt: 'PT', id: 'ID', th: null, ar: null, en: null,
};

const CURRENCY = [
  [/\bzł\b|\bPLN\b/, 'PL', 2], [/£|\bGBP\b/, 'GB', 2], [/\bCHF\b/, 'CH', 2], [/(?<![A-Z])R\$|\bBRL\b/, 'BR', 2], [/MX\$|\bMXN\b/, 'MX', 2],
  [/(?<![A-Z])C\$|\bCAD\b/, 'CA', 2], [/(?<![A-Z])A\$|\bAUD\b/, 'AU', 2], [/₹|\bINR\b/, 'IN', 2], [/₩|\bKRW\b/, 'KR', 2], [/₺|\bTRY\b/, 'TR', 2],
  [/\bUSD\b|US\$/, 'US', 1], [/\bSEK\b/, 'SE', 2], [/\bDKK\b/, 'DK', 2], [/\bNOK\b/, 'NO', 2], [/\bCZK\b|\bKč\b/, 'CZ', 2],
  [/\bHUF\b|\bFt\b/, 'HU', 1], [/\bRON\b|\blei\b/, 'RO', 1], [/\bAED\b/, 'AE', 2], [/\bSAR\b/, 'SA', 2], [/\bZAR\b/, 'ZA', 2], [/₦|\bNGN\b/, 'NG', 2],
  [/\bJPY\b/, 'JP', 2], [/\bCNY\b|\bRMB\b/, 'CN', 2], [/\bTWD\b|NT\$/, 'TW', 2], [/\bHKD\b|HK\$/, 'HK', 2], [/\bSGD\b|(?<![A-Z])S\$/, 'SG', 2],
  [/\bNZD\b|(?<![A-Z])NZ\$/, 'NZ', 2], [/\bIDR\b/, 'ID', 2], [/\bVND\b|₫/, 'VN', 2],
];

const PHONE = { 48: 'PL', 49: 'DE', 43: 'AT', 33: 'FR', 39: 'IT', 34: 'ES', 31: 'NL', 32: 'BE', 353: 'IE', 351: 'PT', 46: 'SE', 45: 'DK', 358: 'FI', 372: 'EE', 371: 'LV', 370: 'LT', 352: 'LU', 356: 'MT', 357: 'CY', 420: 'CZ', 421: 'SK', 36: 'HU', 40: 'RO', 359: 'BG', 30: 'GR', 385: 'HR', 386: 'SI', 44: 'GB', 41: 'CH', 47: 'NO', 90: 'TR', 55: 'BR', 52: 'MX', 81: 'JP', 82: 'KR', 86: 'CN', 886: 'TW', 852: 'HK', 63: 'PH', 62: 'ID', 84: 'VN', 91: 'IN', 61: 'AU', 64: 'NZ', 65: 'SG', 972: 'IL', 971: 'AE', 966: 'SA', 27: 'ZA', 234: 'NG', 254: 'KE' };

/** Chinese written in traditional characters (Taiwan, Hong Kong, Macau) is not a signal for mainland China. */
const traditionalChinese = (tag) => /^zh-(hant|tw|hk|mo)\b/.test(tag);

// Register and tax identifiers: the operator shows its own. 3 points.
const COMPANY = [
  // "NIP: 123-456-78-90", "(NIP): 1234567890", "NIP PL1234567890".
  [/\bNIP\)?[:\s]*(PL)?\s?\d{3}[- ]?\d{3}[- ]?\d{2}[- ]?\d{2}\b|\bKRS[:\s]*\d{10}|\bREGON\b/i, 'PL', 3],
  [/\bUSt-?IdNr|\bHRB\s?\d+|Amtsgericht/i, 'DE', 3],
  [/\bSIRET\b|\bSIREN\b|\bRCS\s+[A-Z][a-z]+|\bSAS\b au capital/i, 'FR', 3],
  [/\bP\.?\s?IVA\b|Partita IVA/i, 'IT', 3],
  [/\bCIF[:\s]*[A-Z]\d{7}|\bNIF[:\s]*[A-Z0-9]\d{7}/i, 'ES', 3],
  [/\bKvK\b/i, 'NL', 3],
  [/Companies House|Registered in England|company number \d{8}/i, 'GB', 3],
  [/\bABN[:\s]*\d{2}\s?\d{3}\s?\d{3}\s?\d{3}/i, 'AU', 3],
  [/\bCNPJ\b/i, 'BR', 3],
  [/\bGSTIN\b/i, 'IN', 3],
  [/\bUID[:\s]*CHE-|\bCHE-\d{3}\.\d{3}\.\d{3}/i, 'CH', 3],
  [/\bATU\d{8}\b|\bFN\s?\d{5,6}[a-z]\b/i, 'AT', 3],
  [/registrikood|\bEE\d{9}\b/i, 'EE', 3],
];
// Company forms alone: a page can name a subsidiary or a partner ("Locker InPost Italia S.r.l." in a list of
// documents), so a form counts 2 and only when no other country has a register or tax identifier.
const FORMS = [
  [/\bsp\.\s?z\s?o\.?\s?o\.?/i, 'PL'], [/\bGmbH\b/, 'DE'], [/\bSARL\b/, 'FR'], [/\bS\.r\.l\.|\bS\.p\.A\./, 'IT'],
  [/\bS\.L\.U?\b/, 'ES'], [/\bB\.V\.(?!\p{L})/u, 'NL'], [/\bPty\.? Ltd\b/, 'AU'], [/\bLtda\.?(?!\p{L})/u, 'BR'], [/Pvt\.? Ltd/, 'IN'], [/(?<!\p{L})OÜ(?!\p{L})/u, 'EE'],
];

/** The homepage redirected from the root to a market path such as /en-pl/ or /de-de/. */
function geoRedirect(ev) {
  try {
    const final = new URL(ev.home?.finalUrl || '');
    const input = new URL(/^https?:/i.test(ev.input || '') ? ev.input : `https://${ev.input || ev.host}`);
    return input.pathname === '/' && /^\/[a-z]{2}[-_][a-z]{2}(\/|$)/i.test(final.pathname);
  } catch {
    return false;
  }
}

export function countryInfo(code) {
  const c = COUNTRIES[code];
  return c ? { code, name: c[0], eu: c[1] } : { code, name: code, eu: false };
}

export function detectJurisdictions(ev) {
  const score = {};
  const signals = {};
  const add = (code, pts, why) => {
    if (!code) return;
    score[code] = (score[code] || 0) + pts;
    (signals[code] ??= []).push(why);
  };
  const host = ev.host.toLowerCase();
  const labels = host.split('.');
  const tld = labels.at(-1);
  if (!GENERIC_TLD.has(tld) && TLD[tld]) add(TLD[tld], 3, `ccTLD .${tld}`);

  // Language tags say who a page is written for, not where its operator is, and templates ship defaults such as
  // og:locale "en_US" on sites from anywhere. The language counts 2 (once), a region in the tag 1 (once).
  const tags = [ev.html.lang, ev.html.metas['og:locale'], ev.html.metas['content-language']].filter(Boolean).map((l) => String(l).replace('_', '-').toLowerCase());
  const seenLang = new Set();
  const seenRegion = new Set();
  for (const l of tags) {
    const [lc, script] = l.split('-');
    const region = /^[a-z]{4}$/.test(script || '') ? l.split('-')[2] : script;
    if (LANG[lc] && !seenLang.has(lc) && !traditionalChinese(l)) {
      seenLang.add(lc);
      add(LANG[lc], 2, `page language "${lc}"`);
    }
    const rc = region?.toUpperCase();
    if (rc && COUNTRIES[rc] && !seenRegion.has(rc) && !geoRedirect(ev)) {
      seenRegion.add(rc);
      add(rc, 1, `language tag ${l}`);
    }
  }
  // hreflang lists the markets a site serves. A handful can hint at the operator's country; a long list (Stripe has
  // dozens) says the site is international and nothing about where its operator is.
  const alternates = ev.html.hreflang.filter((h) => !/x-default/i.test(h.lang));
  const seenAlt = new Set();
  for (const h of alternates.length <= 4 ? alternates : []) {
    const parts = h.lang.toLowerCase().split('-');
    const region = parts.find((p, i) => i > 0 && p.length === 2);
    const code = region && COUNTRIES[region.toUpperCase()] ? region.toUpperCase() : traditionalChinese(h.lang.toLowerCase()) ? null : LANG[parts[0]];
    if (!code || seenAlt.has(code)) continue;
    seenAlt.add(code);
    add(code, 1, `hreflang ${h.lang}`);
  }
  // A homepage that redirected to a market path (/en-pl/) was localised for the visitor's location: its prices and
  // region tag describe the auditor, not the operator.
  const geo = geoRedirect(ev);
  const text = ev.html.text.slice(0, 40000);
  if (!geo) for (const [re, code, pts] of CURRENCY) if (re.test(text)) add(code, pts, `currency ${text.match(re)[0]}`);
  for (const m of text.matchAll(/\+(\d{2,3})[\s(-]?\d/g)) {
    const code = PHONE[m[1]] || PHONE[m[1].slice(0, 2)];
    if (code && !(signals[code] || []).some((s) => s.startsWith('phone'))) add(code, 1, `phone prefix +${m[1]}`);
  }
  // Long privacy policies often put the operator's details (NIP, address) at the end, so read the whole page.
  const legalText = `${text} ${ev.pages.map((p) => (p.text || '').slice(0, 300000)).join(' ')}`;
  const withId = new Set();
  for (const [re, code, pts] of COMPANY) {
    if (!re.test(legalText)) continue;
    withId.add(code);
    add(code, pts, `company identifier "${legalText.match(re)[0].trim().slice(0, 30)}"`);
  }
  // A Polish postal address: "81-356 Gdynia", "00-001 Warszawa" (the NN-NNN format is used only in Poland).
  const plPost = legalText.match(/(?<![\d-])\d{2}-\d{3}\s+(?=[A-ZĆŁŚŹŻ])[\p{Lu}][\p{Ll}]+/u);
  if (plPost) add('PL', 2, `postal address "${plPost[0]}"`);
  // A US postal address: "Foster City, CA 94404" (city, state code, ZIP), and a US corporate form next to it.
  const usPost = legalText.match(/\p{L}[\p{L}.'-]*,\s+(A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY]),?\s+\d{5}(-\d{4})?(?!\d)/u);
  // EU privacy policies list their US processors with addresses ("Google LLC, Mountain View, CA 94043"): a US address
  // counts only when no other country has the operator's register or tax identifier.
  const usAllowed = ![...withId].some((c) => c !== 'US');
  if (usPost && usAllowed) add('US', 3, `postal address "${usPost[0].slice(-24)}"`);
  const usForm = legalText.match(/\b[\p{Lu}][\p{L}\d&.-]*,? (Inc\.|LLC\b|L\.L\.C\.|Corp\.|Corporation\b)|\ba Delaware (corporation|limited liability company)/u);
  if (usAllowed && usForm && (usPost || /\bDelaware\b/.test(usForm[0]))) add('US', 2, `company form "${usForm[0].trim().slice(0, 30)}"`);
  if (usPost && usAllowed) withId.add('US');
  // Last, the forms: one of a subsidiary ("PostHog GmbH" next to PostHog Inc. in San Francisco) does not count when
  // another country already has the operator's identifier or address.
  for (const [re, code] of FORMS) {
    if (!re.test(legalText) || [...withId].some((c) => c !== code)) continue;
    add(code, 2, `company form "${legalText.match(re)[0].trim()}"`);
  }
  if (/€|\bEUR\b/.test(text) && !Object.keys(score).some((c) => COUNTRIES[c]?.[1])) add('EU', 1, 'prices in EUR');

  const all = Object.entries(score)
    .filter(([code]) => code !== 'EU')
    .sort((a, b) => b[1] - a[1])
    .map(([code, pts]) => {
      const info = countryInfo(code);
      return { ...info, points: pts, confidence: pts >= 5 ? 'high' : pts >= 3 ? 'medium' : 'low', signals: signals[code] };
    });
  // Weak signals (an en-US tag, hreflang to other markets) are audience hints. Next to a medium or high country they
  // are not shown as jurisdictions; they stay in `hints` for the JSON output.
  const strong = all.filter((j) => j.confidence !== 'low');
  const list = strong.length ? strong : all.slice(0, 3);
  const hints = all.filter((j) => !list.includes(j)).slice(0, 5);
  const eu = list.some((j) => j.eu) || score.EU > 0;
  return {
    list,
    hints,
    eu,
    global: list.length === 0,
    note: list.length === 0 ? 'No clear country signals: audited against the EU/GDPR baseline only; no national law applied. Add --include (for example --include US,GB) to check national rules.' : null,
  };
}
