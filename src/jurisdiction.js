import { vendorNamed } from './address.js';

/** Detect target jurisdictions from language, ccTLD, currency, phone prefixes and company identifiers. */

export const COUNTRIES = {
  PL: ['Poland', true], DE: ['Germany', true], AT: ['Austria', true], FR: ['France', true],
  IT: ['Italy', true], ES: ['Spain', true], NL: ['Netherlands', true], BE: ['Belgium', true],
  IE: ['Ireland', true], PT: ['Portugal', true], SE: ['Sweden', true], DK: ['Denmark', true],
  FI: ['Finland', true], CZ: ['Czechia', true], SK: ['Slovakia', true], HU: ['Hungary', true],
  RO: ['Romania', true], BG: ['Bulgaria', true], GR: ['Greece', true], HR: ['Croatia', true],
  SI: ['Slovenia', true], LT: ['Lithuania', true], LV: ['Latvia', true], EE: ['Estonia', true],
  LU: ['Luxembourg', true], MT: ['Malta', true], CY: ['Cyprus', true],
  // Norway, Iceland and Liechtenstein are in the EEA: GDPR and the EU consumer directives apply there through the EEA
  // Agreement, so for the checklist they count with the EU (power.no was audited with no GDPR rules at all).
  NO: ['Norway', true], IS: ['Iceland', true], LI: ['Liechtenstein', true],
  GB: ['United Kingdom', false], CH: ['Switzerland', false], TR: ['Turkey', false],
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
  uk: 'GB', ch: 'CH', no: 'NO', li: 'LI', tr: 'TR', ua: 'UA', us: 'US', ca: 'CA', mx: 'MX', br: 'BR', ar: 'AR', cl: 'CL', pe: 'PE', jp: 'JP',
  kr: 'KR', cn: 'CN', tw: 'TW', hk: 'HK', in: 'IN', au: 'AU', nz: 'NZ', sg: 'SG', ph: 'PH', id: 'ID', vn: 'VN', il: 'IL', sa: 'SA',
  ae: 'AE', eg: 'EG', za: 'ZA', ng: 'NG', ke: 'KE', ma: 'MA',
};
/** ccTLDs widely used as generic domains: ignored. */
const GENERIC_TLD = new Set(['io', 'co', 'ai', 'me', 'tv', 'ly', 'fm', 'gg', 'app', 'dev', 'to', 'cc', 'ws', 'sh', 'so', 'is', 'it.com']);

const LANG = {
  pl: 'PL', de: 'DE', fr: 'FR', it: 'IT', es: 'ES', nl: 'NL', cs: 'CZ', sk: 'SK', hu: 'HU', ro: 'RO', sv: 'SE', da: 'DK', fi: 'FI',
  nb: 'NO', nn: 'NO', no: 'NO', el: 'GR', bg: 'BG', hr: 'HR', sl: 'SI', lt: 'LT', lv: 'LV', et: 'EE', ja: 'JP', ko: 'KR', zh: 'CN',
  tr: 'TR', he: 'IL', vi: 'VN', uk: 'UA', pt: 'PT', id: 'ID', is: 'IS', th: null, ar: null, en: null,
};
// Languages a country shares with another: German on a .at or .ch site, Dutch or French on a .be site, Spanish on a
// .mx site point to that country, not to Germany, the Netherlands or Spain.
const COUNTRY_LANGS = {
  AT: ['de'], CH: ['de', 'fr', 'it'], LI: ['de'], LU: ['fr', 'de'], BE: ['nl', 'fr', 'de'], CY: ['el'], FI: ['sv'], IE: ['en'],
  MX: ['es'], AR: ['es'], CL: ['es'], CO: ['es'], PE: ['es'], BR: ['pt'], CA: ['fr', 'en'], TW: ['zh'], HK: ['zh'], SG: ['zh', 'en'],
};

/** A currency code counts only next to an amount: "CAD", "TRY", "SAR" and "RON" are also words and abbreviations. */
const code = (c) => new RegExp(`\\d[\\d.,]*\\s?${c}(?![\\p{L}])|(?<![\\p{L}])${c}\\s?\\d`, 'u');
const CURRENCY = [
  [/(?<![\p{L}])zł(?![\p{L}])|\d\s?PLN\b|\bPLN\s?\d/u, 'PL', 2], [/£|\bGBP\b/, 'GB', 2], [code('CHF'), 'CH', 2], [/(?<![A-Z])R\$|\bBRL\b/, 'BR', 2], [/MX\$|\bMXN\b/, 'MX', 2],
  [/(?<![A-Z])C\$|\d\s?CAD\b|\bCAD\s?\$?\d/, 'CA', 2], [/(?<![A-Z])A\$|\bAUD\b/, 'AU', 2], [/₹|\bINR\b/, 'IN', 2], [/₩|\bKRW\b/, 'KR', 2], [/₺|\d\s?TRY\b|\bTRY\s?\d/, 'TR', 2],
  [/\bUSD\b|US\$/, 'US', 1], [code('SEK'), 'SE', 2], [code('DKK'), 'DK', 2], [code('NOK'), 'NO', 2], [/\bCZK\b|(?<![\p{L}])Kč(?![\p{L}])/u, 'CZ', 2],
  [/\bHUF\b|\d\s?Ft\b/, 'HU', 1], [code('RON'), 'RO', 1], [code('lei'), 'RO', 1], [code('AED'), 'AE', 2], [code('SAR'), 'SA', 2], [code('ZAR'), 'ZA', 2], [/₦|\bNGN\b/, 'NG', 2],
  [/\bJPY\b|\d\s?円/, 'JP', 2], [/\bCNY\b|\bRMB\b/, 'CN', 2], [/\bTWD\b|NT\$/, 'TW', 2], [/\bHKD\b|HK\$/, 'HK', 2], [/\bSGD\b|(?<![A-Z])S\$/, 'SG', 2],
  [/\bNZD\b|(?<![A-Z])NZ\$/, 'NZ', 2], [/\bIDR\b/, 'ID', 2], [/\bVND\b|₫/, 'VN', 2], [/₪|\bILS\b|\bNIS\b/, 'IL', 2], [code('ISK'), 'IS', 2],
];
const PHONE = { 48: 'PL', 49: 'DE', 43: 'AT', 33: 'FR', 39: 'IT', 34: 'ES', 31: 'NL', 32: 'BE', 353: 'IE', 351: 'PT', 46: 'SE', 45: 'DK', 358: 'FI', 372: 'EE', 371: 'LV', 370: 'LT', 352: 'LU', 356: 'MT', 357: 'CY', 420: 'CZ', 421: 'SK', 36: 'HU', 40: 'RO', 359: 'BG', 30: 'GR', 385: 'HR', 386: 'SI', 44: 'GB', 41: 'CH', 47: 'NO', 90: 'TR', 55: 'BR', 52: 'MX', 81: 'JP', 82: 'KR', 86: 'CN', 886: 'TW', 852: 'HK', 63: 'PH', 62: 'ID', 84: 'VN', 91: 'IN', 61: 'AU', 64: 'NZ', 65: 'SG', 972: 'IL', 971: 'AE', 966: 'SA', 27: 'ZA', 234: 'NG', 254: 'KE' };

/** Chinese written in traditional characters (Taiwan, Hong Kong, Macau) is not a signal for mainland China. */
const traditionalChinese = (tag) => /^zh-(hant|tw|hk|mo)\b/.test(tag);

// Register and tax identifiers: the operator shows its own. 3 points.
const COMPANY = [
  // "NIP: 123-456-78-90", "(NIP): 1234567890", "NIP PL1234567890".
  [/\bNIP\)?[:\s]*(PL)?\s?\d{3}[- ]?\d{3}[- ]?\d{2}[- ]?\d{2}\b|\bKRS[:\s]*\d{10}|\bREGON[:\s]*\d{9}(?:\d{5})?\b/i, 'PL', 3],
  [/\bUSt-?Id(?:Nr|\.-Nr)?\.?[:\s]*DE\s?\d{9}\b|\bHRB\s?\d+|Amtsgericht\s+\p{Lu}/iu, 'DE', 3],
  [/\b(?:SIRE[NT]|siren|siret)[:\s]*(?:n°\s*)?\d{3}\s?\d{3}\s?\d{3}|\bRCS\s+(?:de\s+)?\p{Lu}\p{Ll}+|\bSAS\b au capital/u, 'FR', 3],
  [/(?:\bP\.?\s?IVA|Partita IVA)[\s:.]*(?:IT)?\s?\d{11}\b/i, 'IT', 3],
  [/\bCIF[:\s]*[A-Z]\d{7}|\bNIF[:\s]*(?:[A-Z]\d{7}[A-Z0-9]|\d{8}[A-Z])\b/i, 'ES', 3],
  [/\bNIPC[:\s]*\d{9}\b|\bNIF[:\s]*(PT)?\s?\d{9}\b/i, 'PT', 3],
  [/\bKvK[-\s]*(?:nummer|nr\.?|number|no\.?)?[:\s]*\d{8}\b|Kamer van Koophandel[^.]{0,40}?\d{8}\b/i, 'NL', 3],
  [/Companies House|Registered in England|incorporated in England|company number \d{8}/i, 'GB', 3],
  [/\bABN[:\s]*\d{2}\s?\d{3}\s?\d{3}\s?\d{3}/i, 'AU', 3],
  [/\bCNPJ[:\s]*(?:n[º°o]\.?\s*)?\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/i, 'BR', 3],
  [/\bGSTIN[:\s]*\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]{2}/i, 'IN', 3],
  [/\bUID[:\s]*CHE-|\bCHE-\d{3}\.\d{3}\.\d{3}/i, 'CH', 3],
  [/\bATU\s?\d{8}\b|\bFN\s?\d{5,6}\s?[a-z]\b|Firmenbuch/i, 'AT', 3],
  [/(?:ondernemingsnummer|numéro d.entreprise|\bBCE\b|\bKBO\b|\bBTW\b|\bTVA\b)[\s:.-]*(?:nr\.?|n°)?[\s:]*(?:BE)?\s?0\d{3}[.\s]?\d{3}[.\s]?\d{3}\b|\bBE\s?0\d{3}\.\d{3}\.\d{3}\b/i, 'BE', 3],
  [/(?<![\p{L}])IČO?:?\s*\d{8}\b|(?<![\p{L}])IČ:?\s*\d{8}\b/u, 'CZ', 3],
  [/\bCVR(?:-nr\.?)?[:\s]*(DK)?\s?\d{8}\b/i, 'DK', 3],
  [/organisationsnummer[:\s]*\d{6}-\d{4}|\borg\.?\s?nr\.?[:\s]*\d{6}-\d{4}/i, 'SE', 3],
  [/organisasjonsnummer[:\s]*(?:NO\s?)?\d{3}\s?\d{3}\s?\d{3}\b|\borg\.?\s?nr\.?[:\s]*(NO\s?)?\d{3}\s?\d{3}\s?\d{3}\b|\bForetaksregisteret\b/i, 'NO', 3],
  [/\bY-tunnus[:\s]*\d{7}-\d\b/i, 'FI', 3],
  [/\bCUI[:\s]*(RO)?\s?\d{2,10}\b|\bJ\d{2}\/\d{1,6}\/\d{4}\b|cod (unic )?de înregistrare/i, 'RO', 3],
  [/(?<![\p{L}])(?:ΑΦΜ|Α\.Φ\.Μ\.|ΓΕΜΗ|Γ\.Ε\.ΜΗ\.?)[:\s]*\d{9,12}/u, 'GR', 3],
  [/Companies Registration Office|\bCRO\b[\s:]*(No\.?|number)?\s*\d{5,6}\b/i, 'IE', 3],
  [/(?<![\p{L}])ח\.פ/u, 'IL', 3],
  [/\bUEN[:\s]*\d{8,9}[A-Z]\b/, 'SG', 3],
  [/\bRFC[:\s]*[A-ZÑ&]{3,4}\d{6}/, 'MX', 3],
  [/法人番号/u, 'JP', 3],
  [/\bACN[:\s]*\d{3}\s?\d{3}\s?\d{3}\b/, 'AU', 3],
  [/\bCIN[:\s]*[LU]\d{5}[A-Z]{2}\d{4}/, 'IN', 3],
  [/registrikood[:\s]*\d{8}\b|\bEE\d{9}\b/i, 'EE', 3],
];
// Company forms alone: a page can name a subsidiary or a partner ("Locker InPost Italia S.r.l." in a list of
// documents), so a form counts 2 and only when no other country has a register or tax identifier.
const FORMS = [
  [/\bsp\.\s?z\s?o\.?\s?o\.?/i, 'PL'], [/\bGmbH\b/, 'DE', 'AT', 'CH', 'LI'], [/\bSARL\b/, 'FR', 'LU', 'CH'], [/\bS\.r\.l\.|\bS\.p\.A\./, 'IT'],
  [/\bS\.L\.U?(?!\p{L})/u, 'ES'], [/\bB\.V\.(?!\p{L})/u, 'NL', 'BE'], [/\bPty\.? Ltd\b/, 'AU', 'ZA'], [/\bLtda\.?(?!\p{L})/u, 'BR'], [/Pvt\.? Ltd/, 'IN'], [/(?<!\p{L})OÜ(?!\p{L})/u, 'EE'],
  [/(?<=\p{L} )(S\.R\.L\.|SRL)(?!\p{L})/u, 'RO', 'IT', 'BE'], [/(?<=\p{L} )(BV|NV)(?![\p{L}])/u, 'NL', 'BE'], [/(?<=\p{L} )(BVBA|SPRL|CommV)(?![\p{L}])/u, 'BE'],
];

/**
 * The homepage redirected from the root to a market path chosen for the visitor: /en-pl/ or /de-de/, or a language
 * path (/pl/) on a site that lists several language versions (ovhcloud.com sent a Polish auditor to /pl/).
 */
function geoRedirect(ev) {
  try {
    const final = new URL(ev.home?.finalUrl || '');
    const input = new URL(/^https?:/i.test(ev.input || '') ? ev.input : `https://${ev.input || ev.host}`);
    if (input.pathname !== '/') return false;
    if (/^\/[a-z]{2}[-_][a-z]{2}(\/|$)/i.test(final.pathname)) return true;
    const langs = new Set((ev.html?.hreflang || []).filter((h) => !/x-default/i.test(h.lang)).map((h) => h.lang.toLowerCase().split('-')[0]));
    return /^\/[a-z]{2}(\/|$)/i.test(final.pathname) && langs.size >= 3;
  } catch {
    return false;
  }
}

/**
 * The operator looks established outside the EU/EEA: the strongest country is not in it and no EU or EEA country
 * shows up at all, not even as a hint. GDPR and ePrivacy then bind it only under art. 3(2).
 */
export function outsideEu(jurisdictions) {
  const top = jurisdictions?.list?.[0];
  if (!top || top.eu) return null;
  if ([...(jurisdictions.list || []), ...(jurisdictions.hints || [])].some((j) => j.eu)) return null;
  return top;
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
  const tldCountry = !GENERIC_TLD.has(tld) ? TLD[tld] : null;
  const geo0 = geoRedirect(ev);
  for (const l of tags) {
    const [lc, script] = l.split('-');
    const region = /^[a-z]{4}$/.test(script || '') ? l.split('-')[2] : script;
    const rc = region?.toUpperCase();
    // The language points go to the country the tag or the ccTLD names when it shares the language: es-MX is
    // Mexico, pt-BR is Brazil, German on a .at site is Austria; only a bare "es" or "de" names Spain or Germany.
    const regionShares = rc && COUNTRIES[rc] && !geo0 && rc !== LANG[lc] && COUNTRY_LANGS[rc]?.includes(lc);
    const tldShares = tldCountry && tldCountry !== LANG[lc] && COUNTRY_LANGS[tldCountry]?.includes(lc);
    const langCountry = regionShares ? rc : tldShares ? tldCountry : LANG[lc];
    // On a geo-redirected homepage the language was chosen for the auditor, like the region and the prices.
    if (langCountry && !geo0 && !seenLang.has(lc) && !traditionalChinese(l)) {
      seenLang.add(lc);
      add(langCountry, 2, `page language "${lc}"`);
    }
    if (rc && COUNTRIES[rc] && !seenRegion.has(rc) && !geo0) {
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
    const shared = tldCountry && COUNTRY_LANGS[tldCountry]?.includes(parts[0]) ? tldCountry : null;
    const code = region && COUNTRIES[region.toUpperCase()] ? region.toUpperCase() : traditionalChinese(h.lang.toLowerCase()) ? null : shared || LANG[parts[0]];
    if (!code || seenAlt.has(code)) continue;
    seenAlt.add(code);
    add(code, 1, `hreflang ${h.lang}`);
  }
  // A homepage that redirected to a market path (/en-pl/) was localised for the visitor's location: its prices and
  // region tag describe the auditor, not the operator.
  const geo = geoRedirect(ev);
  const text = ev.html.text.slice(0, 40000);
  if (!geo) for (const [re, code, pts] of CURRENCY) if (re.test(text)) add(code, pts, `currency ${text.match(re)[0]}`);
  // Phone numbers from the homepage and the legal notice or contact page (not the privacy policy, which lists
  // processors' numbers).
  const phoneText = `${text} ${ev.pages.filter((p) => /imprint|contact/.test(p.kind || '')).map((p) => (p.text || '').slice(0, 20000)).join(' ')}`;
  for (const m of phoneText.matchAll(/\+(\d{2,3})[\s(-]?\d/g)) {
    const code = PHONE[m[1]] || PHONE[m[1].slice(0, 2)];
    if (code && !(signals[code] || []).some((s) => s.startsWith('phone'))) add(code, 1, `phone prefix +${m[1]}`);
  }
  // Long privacy policies often put the operator's details (NIP, address) at the end, so read the whole page.
  // A full statement reached through a privacy hub can be the group's (InPost's lists its French and Italian companies).
  const legalText = `${text} ${ev.pages.filter((p) => !p.via).map((p) => (p.text || '').slice(0, 300000)).join(' ')}`;
  const withId = new Set();
  for (const [re, c, pts] of COMPANY) {
    if (!re.test(legalText)) continue;
    // IČO is Czech and Slovak alike.
    const code = c === 'CZ' && tldCountry === 'SK' ? 'SK' : c;
    withId.add(code);
    add(code, pts, `company identifier "${legalText.match(re)[0].trim().slice(0, 30)}"`);
  }
  // A Polish postal address: "81-356 Gdynia", "00-001 Warszawa" (the NN-NNN format is used only in Poland).
  const plPost = legalText.match(/(?<![\d-])\d{2}-\d{3}\s+(?=[A-ZĆŁŚŹŻ])[\p{Lu}][\p{Ll}]+/u);
  if (plPost) add('PL', 2, `postal address "${plPost[0]}"`);
  // A US postal address: "Foster City, CA 94404" (city, state code, ZIP), and a US corporate form next to it.
  // A US address in the homepage, legal notice, terms or privacy policy, but not one of the US vendors a policy lists
  // ("Adobe Systems Incorporated, 345 Park Avenue, San Jose, CA 95110", "Google LLC, Mountain View, CA") and not a
  // contact page listing offices worldwide (airbus.com names Herndon, VA).
  const ownText = `${text} ${ev.pages.filter((p) => !p.via && /imprint|terms|privacy/.test(p.kind || '')).map((p) => (p.text || '').slice(0, 300000)).join(' ')}`;
  const US_POST = /\p{L}[\p{L}.'-]*,\s+(A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY]),?\s+\d{5}(-\d{4})?(?!\d)/gu;
  const usPost = [...ownText.matchAll(US_POST)].find((m) => !vendorNamed(ownText.slice(Math.max(0, m.index - 200), m.index), host));
  // EU privacy policies list their US processors with addresses ("Google LLC, Mountain View, CA 94043"): a US address
  // counts only when no other country has the operator's register or tax identifier.
  const usAllowed = ![...withId].some((c) => c !== 'US') && (!tldCountry || tldCountry === 'US');
  if (usPost && usAllowed) add('US', 3, `postal address "${usPost[0].slice(-24)}"`);
  const usForm = [...ownText.matchAll(/\b[\p{Lu}][\p{L}\d&.-]*,? (Inc\.|LLC\b|L\.L\.C\.|Corp\.|Corporation\b)|\ba Delaware (corporation|limited liability company)/gu)].find((m) => !vendorNamed(m[0], host));
  if (usAllowed && usForm && (usPost || /\bDelaware\b/.test(usForm[0]))) add('US', 2, `company form "${usForm[0].trim().slice(0, 30)}"`);
  if (usPost && usAllowed) withId.add('US');
  // A Canadian address: "Toronto, ON M5V 2T6" (province code and postal code, both in capitals).
  const caPost = legalText.match(/(?<![\p{L}])(AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT),?\s+[A-Z]\d[A-Z]\s?\d[A-Z]\d(?![\p{L}\d])/u);
  if (caPost && ![...withId].some((c) => c !== 'CA')) {
    add('CA', 3, `postal address "${caPost[0]}"`);
    withId.add('CA');
  }
  // Local businesses put their town in the page title: "Seafood Restaurant in Miami Beach, FL", "Pizza in Toronto".
  // Read from the title only (a body text names other places), and only when no stronger address was found.
  const title = String(ev.html.title || '');
  const noOther = (c) => ![...withId].some((x) => x !== c) && (!tldCountry || tldCountry === c);
  const usTitle = title.match(/(?<![\p{L}])\p{Lu}\p{Ll}+(?: \p{Lu}\p{Ll}+){0,2},\s(A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])(?![\p{L}])/u);
  if (usTitle && !usPost && noOther('US')) add('US', 2, `town in the page title "${usTitle[0]}"`);
  const caTitle = title.match(/(?<![\p{L}])(Toronto|Montr[eé]al|Vancouver|Calgary|Ottawa|Edmonton|Winnipeg|Halifax|Mississauga|Qu[eé]bec City)(?![\p{L}])|(?<![\p{L}])\p{Lu}\p{Ll}+,\s(Ontario|Quebec|Québec|British Columbia|Alberta|Manitoba|Nova Scotia)(?![\p{L}])/u);
  if (caTitle && !caPost && noOther('CA')) add('CA', 2, `town in the page title "${caTitle[0]}"`);
  // The operator's own structured data: Organization / LocalBusiness with an address country.
  const ld = (ev.html.jsonLd || []).join('\n');
  const ldCountry = ld.match(/"addressCountry"\s*:\s*(?:\{[^}]{0,80}?"name"\s*:\s*)?"([^"]{2,40})"/)?.[1];
  const ldCode = ldCountry && (COUNTRIES[ldCountry.toUpperCase()] ? ldCountry.toUpperCase() : Object.keys(COUNTRIES).find((k) => COUNTRIES[k][0].toLowerCase() === ldCountry.toLowerCase()));
  // A market page (/en-pl/) describes the local entity or the market, not the operator.
  if (ldCode && !geo && ![...withId].some((c) => c !== ldCode)) add(ldCode, 2, `structured data addressCountry "${ldCountry}"`);
  // Last, the forms: one of a subsidiary ("PostHog GmbH" next to PostHog Inc. in San Francisco) does not count when
  // another country already has the operator's identifier or address.
  for (const [re, ...codes] of FORMS) {
    // GmbH is German, Austrian and Swiss: the ccTLD picks among them.
    const code = codes.includes(tldCountry) ? tldCountry : codes[0];
    if (!re.test(legalText) || [...withId].some((c) => c !== code)) continue;
    add(code, 2, `company form "${legalText.match(re)[0].trim()}"`);
  }
  // "Limited" is used from Dublin to Hong Kong and in every list of processors ("Google Ireland Limited"), so it counts
  // only in the operator's own copyright line ("© 2026 | Gymshark Limited"), for the ccTLD's country or else the UK.
  const copyLtd = legalText.match(/©\s*(?:\d{4}(?:\s*[-–]\s*\d{4})?\s*)?(?:[|–-]\s*)?(\p{Lu}[\p{L}\d&.'’ -]{1,40}? (?:Ltd\.?|Limited))(?![\p{L}])/u);
  const ltdCountry = ['GB', 'IE', 'CY', 'MT', 'NZ', 'HK'].includes(tldCountry) ? tldCountry : tldCountry ? null : 'GB';
  if (copyLtd && ltdCountry && !vendorNamed(copyLtd[1], host) && ![...withId].some((c) => c !== ltdCountry)) add(ltdCountry, 2, `company form "${copyLtd[1].trim()}"`);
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
