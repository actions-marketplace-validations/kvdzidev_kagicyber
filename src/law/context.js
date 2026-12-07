import { safeUrl, sameSite } from '../util.js';
import { detectEntity } from './entity.js';

/** The site says the right of withdrawal does not apply (to some or all products). */
const WITHDRAWAL_EXCLUDED = /prawo (do )?odstąpienia (od umowy )?nie przysługuje|nie przysługuje (ci |państwu |panu |pani |konsumentowi |kupującemu |klientowi )?prawo (do )?odstąpienia|brak (jest )?(możliwości|prawa) (do )?odstąpienia|wyłączon\p{L}* (jest )?prawo (do )?odstąpienia|nie podlega(ją)? (zwrotowi|zwrotom|wymianie)|(right of withdrawal|right to withdraw|right to cancel)[^.]{0,40}(does not apply|is excluded|not available)|no right (of|to) (withdraw|cancel)|kein widerrufsrecht|widerrufsrecht besteht nicht|pas de droit de rétractation|droit de rétractation ne s'applique pas/iu;
/** The products are made to the customer's specification (CRD art. 16(c), art. 38 ust. 1 pkt 3 ustawy o prawach konsumenta). */
const PERSONALISED = /spersonalizowan\p{L}*|personalizowan\p{L}*|personalizacj\p{L}*|na (indywidualne )?zamówienie|wykonan\p{L}* według (twojego |państwa )?(projektu|specyfikacji)|z (twoim|własnym) (imieniem|napisem|zdjęciem|grawerem)|grawerowan\p{L}*|z grawerem|personali[sz]ed|personali[sz]ation|custom[- ]made|made[- ]to[- ]order|made to measure|engraved|personalisiert|maßanfertigung|personnalisé/iu;
const GRANTS_PERIOD = /\b14 (dni|days|tage|jours|días|giorni|dagen|dias)\b|czternastu dni/iu;
const GRANTS_RIGHT = /odstąpi|odstapi|withdraw|widerruf|rétractation|desistimiento|recesso|herroeping/iu;

const snippetOf = (text, re) => {
  const m = text.match(re);
  if (!m) return null;
  return text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 60).replace(/\s+/g, ' ').trim();
};

const STOPWORDS = {
  pl: [' i ', ' w ', ' się ', ' oraz ', ' nie ', ' jest ', ' na ', ' z ', ' do ', ' danych '],
  de: [' und ', ' der ', ' die ', ' das ', ' nicht ', ' ist ', ' mit ', ' für ', ' von ', ' werden '],
  fr: [' et ', ' les ', ' des ', ' est ', ' pour ', ' vous ', ' une ', ' dans ', ' sur ', ' nous '],
  es: [' y ', ' los ', ' las ', ' para ', ' por ', ' una ', ' con ', ' sus ', ' datos ', ' usted '],
  it: [' e ', ' il ', ' della ', ' per ', ' che ', ' una ', ' sono ', ' dei ', ' con ', ' dati '],
  nl: [' en ', ' de ', ' het ', ' van ', ' een ', ' voor ', ' met ', ' zijn ', ' wij ', ' uw '],
  pt: [' e ', ' os ', ' das ', ' para ', ' com ', ' uma ', ' dos ', ' não ', ' seus ', ' você '],
  en: [' the ', ' and ', ' of ', ' to ', ' you ', ' is ', ' for ', ' with ', ' your ', ' we '],
};

/** Guess the language of a text from stop-word frequency (good enough for legal pages). */
export function detectLang(text) {
  if (!text || text.length < 200) return null;
  const t = ` ${text.slice(0, 20000).toLowerCase().replace(/\s+/g, ' ')} `;
  let best = null;
  let bestScore = 0;
  for (const [lang, words] of Object.entries(STOPWORDS)) {
    const score = words.reduce((s, w) => s + (t.split(w).length - 1), 0);
    if (score > bestScore) [best, bestScore] = [lang, score];
  }
  return bestScore >= 8 ? best : null;
}

/** Build the evaluation context from an audit result (with evidence). */
export function buildContext(result) {
  if (!result?.evidence) throw new Error('audit result has no evidence: use the JSON output of kagicyber audit');
  const ev = result.evidence;
  // Prefer the browser-rendered text of a legal page when the served HTML is a client-rendered shell.
  const rendered = Object.fromEntries((ev.renderedPages || []).map((r) => [r.url, r.text || '']));
  const allPages = (ev.pages || []).map((p) => (rendered[p.url] && rendered[p.url].length > (p.text || '').length ? { ...p, text: rendered[p.url] } : p));
  // An error page is not a legal text: judge only pages that loaded (or were rendered in the browser).
  const pages = allPages.filter((p) => p.sameAs || p.status === 200 || rendered[p.url]);
  const textOf = (kind) => pages.filter((p) => p.kind === kind && p.text).map((p) => p.text).join(' ');
  const home = ev.html?.text || '';
  const legal = pages.map((p) => p.text || '').join(' ');
  const texts = { home, privacy: textOf('privacy'), terms: textOf('terms'), imprint: textOf('imprint'), cookies: textOf('cookies'), legal, any: `${home} ${legal}` };
  const pageOf = (kind) => pages.find((p) => p.kind === kind && !p.sameAs) || null;
  const links = (ev.html?.links || []).map((l) => ({ text: (l.text || '').toLowerCase(), href: safeDecode(l.href || '').toLowerCase(), raw: l }));
  const siteHost = safeUrl(ev.home?.finalUrl)?.hostname || ev.host || '';
  const siteLinks = links.filter((l) => {
    const u = safeUrl(l.raw.href || '');
    return u && /^https?:$/.test(u.protocol) && sameSite(u.hostname, siteHost);
  });
  const pageAt = (href) => allPages.find((p) => p.url === href && !p.sameAs) || null;
  const checks = Object.fromEntries((result.compliance?.checks || []).map((c) => [c.key, c]));
  const siteLang = (ev.html?.lang || '').slice(0, 2).toLowerCase() || detectLang(home);
  // Withdrawal: personalised products are read from the homepage only, because the standard list of exceptions in
  // terms ("goods made to the consumer's specifications") appears in almost every shop's terms.
  const excluded = snippetOf(texts.any, WITHDRAWAL_EXCLUDED);
  const personalised = snippetOf(home, PERSONALISED);
  const grants = GRANTS_PERIOD.test(texts.any) && GRANTS_RIGHT.test(texts.any);
  const withdrawal = { excluded, personalised, grants, allExcluded: !!excluded && (!grants || !!personalised) };
  return {
    result,
    ev,
    texts,
    pageOf,
    pageAt,
    links,
    siteLinks,
    checks,
    siteLang,
    siteTypes: result.siteTypes || ['company'],
    inventory: result.inventory || {},
    browser: result.browser || ev.browser || null,
    findings: result.security?.findings || [],
    jurisdictions: result.jurisdictions || { list: [], eu: false, global: true },
    triggerText: `${texts.any} ${links.map((l) => `${l.text} ${l.href}`).join(' ')}`,
    entity: detectEntity(`${texts.imprint} ${home} ${legal}`, { host: siteHost }),
    withdrawal,
  };
}

function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
