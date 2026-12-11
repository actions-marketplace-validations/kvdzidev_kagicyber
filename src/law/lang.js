/**
 * Page language for the keyword checks. The privacy, terms and banner keywords cover eight languages; a page in
 * another language cannot be judged by them, so a missing keyword there means "not checked" (MANUAL), never FAIL.
 */

/** Languages the keyword checks cover. */
export const KEYWORD_LANGS = new Set(['en', 'pl', 'de', 'fr', 'es', 'it', 'nl', 'pt']);

const NAMES = {
  en: 'English', pl: 'Polish', de: 'German', fr: 'French', es: 'Spanish', it: 'Italian', nl: 'Dutch', pt: 'Portuguese',
  sv: 'Swedish', da: 'Danish', no: 'Norwegian', is: 'Icelandic', fi: 'Finnish', et: 'Estonian', lv: 'Latvian', lt: 'Lithuanian',
  cs: 'Czech', sk: 'Slovak', sl: 'Slovenian', hr: 'Croatian', hu: 'Hungarian', ro: 'Romanian', bg: 'Bulgarian', el: 'Greek',
  tr: 'Turkish', ja: 'Japanese', ko: 'Korean', zh: 'Chinese', ar: 'Arabic', he: 'Hebrew', th: 'Thai', ru: 'Cyrillic-script',
  uk: 'Ukrainian', mt: 'Maltese', ga: 'Irish', ca: 'Catalan', sr: 'Serbian', vi: 'Vietnamese', id: 'Indonesian', ms: 'Malay',
};

export const langName = (code) => NAMES[code] || code;

/** Languages a national module's keywords and duties are written for (official or main business languages). */
export const COUNTRY_LANGS = {
  PL: ['pl'], DE: ['de'], AT: ['de'], CH: ['de', 'fr', 'it'], FR: ['fr'], BE: ['nl', 'fr', 'de'], LU: ['fr', 'de', 'lb'],
  IT: ['it'], ES: ['es'], PT: ['pt'], NL: ['nl'], IE: ['en', 'ga'], GB: ['en'], SE: ['sv'], DK: ['da'], FI: ['fi', 'sv'],
  NO: ['no'], EE: ['et'], LV: ['lv'], LT: ['lt'], CZ: ['cs'], SK: ['sk'], HU: ['hu'], RO: ['ro'], BG: ['bg'], GR: ['el'],
  CY: ['el', 'tr'], HR: ['hr'], SI: ['sl'], MT: ['mt', 'en'], TR: ['tr'], US: ['en'], 'US-CA': ['en'], 'US-STATES': ['en'],
  CA: ['en', 'fr'], MX: ['es'], BR: ['pt'], AR: ['es'], PE: ['es'], CO: ['es'], CL: ['es'], JP: ['ja'], KR: ['ko'],
  CN: ['zh'], VN: ['vi'], PH: ['en', 'tl'], SG: ['en'], ID: ['id'], IN: ['en', 'hi'], AU: ['en'], NZ: ['en'],
  SA: ['ar'], AE: ['ar', 'en'], EG: ['ar'], IL: ['he'], NG: ['en'], ZA: ['en'], KE: ['en', 'sw'], MA: ['ar', 'fr'],
};

/** Primary language subtag of a BCP 47 tag ("pt-BR" -> "pt", "nb" -> "no"). */
export function primaryLang(tag) {
  const p = String(tag || '').trim().toLowerCase().split(/[-_]/)[0];
  if (!/^[a-z]{2,3}$/.test(p)) return null;
  if (p === 'nb' || p === 'nn') return 'no';
  if (p === 'fil') return 'tl';
  return p;
}

const STOPWORDS = {
  pl: [' i ', ' w ', ' się ', ' oraz ', ' nie ', ' jest ', ' na ', ' z ', ' do ', ' danych '],
  de: [' und ', ' der ', ' die ', ' das ', ' nicht ', ' ist ', ' mit ', ' für ', ' von ', ' werden '],
  fr: [' et ', ' les ', ' des ', ' est ', ' pour ', ' vous ', ' une ', ' dans ', ' sur ', ' nous '],
  es: [' y ', ' los ', ' las ', ' para ', ' por ', ' una ', ' con ', ' sus ', ' datos ', ' usted '],
  it: [' e ', ' il ', ' della ', ' per ', ' che ', ' una ', ' sono ', ' dei ', ' con ', ' dati '],
  nl: [' en ', ' de ', ' het ', ' van ', ' een ', ' voor ', ' met ', ' zijn ', ' wij ', ' uw '],
  pt: [' e ', ' os ', ' das ', ' para ', ' com ', ' uma ', ' dos ', ' não ', ' seus ', ' você '],
  en: [' the ', ' and ', ' of ', ' to ', ' you ', ' is ', ' for ', ' with ', ' your ', ' we '],
  sv: [' och ', ' att ', ' som ', ' för ', ' är ', ' på ', ' till ', ' inte ', ' dina ', ' uppgifter '],
  da: [' og ', ' at ', ' som ', ' er ', ' på ', ' til ', ' af ', ' ikke ', ' dine ', ' oplysninger '],
  no: [' og ', ' at ', ' som ', ' er ', ' på ', ' til ', ' av ', ' ikke ', ' dine ', ' opplysninger '],
  fi: [' ja ', ' on ', ' tai ', ' että ', ' tietoja ', ' voi ', ' sekä ', ' kun ', ' ovat ', ' jos '],
  et: [' ja ', ' on ', ' või ', ' mis ', ' kui ', ' andmed ', ' ning ', ' oma ', ' ei ', ' andmeid '],
  lv: [' un ', ' ir ', ' vai ', ' ar ', ' par ', ' lai ', ' datu ', ' kas ', ' uz ', ' jūsu '],
  lt: [' ir ', ' yra ', ' arba ', ' kad ', ' su ', ' duomenų ', ' jūsų ', ' į ', ' tai ', ' kaip '],
  cs: [' je ', ' se ', ' že ', ' pro ', ' nebo ', ' jsou ', ' osobní ', ' údaje ', ' které ', ' jako '],
  sk: [' je ', ' sa ', ' že ', ' pre ', ' alebo ', ' sú ', ' osobné ', ' údaje ', ' ktoré ', ' ako '],
  sl: [' in ', ' je ', ' za ', ' ali ', ' se ', ' podatkov ', ' ki ', ' so ', ' da ', ' osebnih '],
  hr: [' i ', ' je ', ' za ', ' ili ', ' se ', ' podataka ', ' koji ', ' su ', ' da ', ' osobnih '],
  hu: [' és ', ' az ', ' hogy ', ' nem ', ' vagy ', ' adatok ', ' egy ', ' is ', ' meg ', ' személyes '],
  ro: [' și ', ' în ', ' sau ', ' pentru ', ' datele ', ' care ', ' cu ', ' nu ', ' sunt ', ' personale '],
  tr: [' ve ', ' bir ', ' bu ', ' için ', ' ile ', ' veya ', ' olarak ', ' kişisel ', ' verilerin ', ' veri '],
};

const SCRIPTS = [
  ['ko', /[가-힯]/g],
  ['ja', /[぀-ヿ]/g],
  ['zh', /[一-鿿]/g],
  ['ar', /[؀-ۿ]/g],
  ['he', /[֐-׿]/g],
  ['el', /[Ͱ-Ͽ]/g],
  ['th', /[฀-๿]/g],
  ['ru', /[Ѐ-ӿ]/g],
];

/**
 * Guess the language of a text: the writing system first (Korean, Japanese, Chinese, Arabic, Hebrew, Greek, Thai,
 * Cyrillic), then stop-word frequency. Returns null when the text is short or no language clearly wins.
 */
export function detectLang(text) {
  if (!text || text.length < 200) return null;
  const sample = text.slice(0, 20000);
  const letters = (sample.match(/\p{L}/gu) || []).length || 1;
  // Japanese uses Han characters too: kana decide between Japanese and Chinese.
  const scriptCounts = SCRIPTS.map(([code, re]) => [code, (sample.match(re) || []).length]);
  const kana = scriptCounts.find(([c]) => c === 'ja')[1];
  for (const [code, n] of scriptCounts) {
    if (n / letters < 0.3) continue;
    if (code === 'zh' && kana > 20) return 'ja';
    return code;
  }
  const t = ` ${sample.toLowerCase().replace(/\s+/g, ' ')} `;
  const scores = Object.entries(STOPWORDS)
    .map(([lang, words]) => [lang, words.reduce((s, w) => s + (t.split(w).length - 1), 0)])
    .sort((a, b) => b[1] - a[1]);
  const [[best, top], [runnerUp, second]] = scores;
  if (top < 8) return null;
  // A narrow lead between a covered and an uncovered language is not enough to call either; between two covered
  // languages (or two uncovered ones) the leader is kept, as the keyword checks treat both the same way.
  if (top < second * 1.25 && KEYWORD_LANGS.has(best) !== KEYWORD_LANGS.has(runnerUp)) return null;
  return best;
}

/** Language of a page: its lang attribute, else the language of its text. */
export function pageLang(page, text) {
  return primaryLang(page?.lang) || detectLang(text ?? page?.text ?? '');
}

/** Language of the site: the homepage lang attribute, else the homepage text. */
export function siteLanguage(ev) {
  return primaryLang(ev?.html?.lang) || detectLang(ev?.html?.text || '');
}

/** True when the keyword checks cannot read a text in this language. */
export const unsupportedLang = (code) => !!code && !KEYWORD_LANGS.has(code);

/** Evidence line for a check that could not be judged because of the language. */
export const langNote = (code, what = 'page') => `The ${what} is in ${langName(code)}, a language the keyword checks do not cover (they read English, Polish, German, French, Spanish, Italian, Dutch and Portuguese); check it manually.`;
