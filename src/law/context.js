import { safeUrl, sameBrand, blockedStatus } from '../util.js';
import { detectEntity } from './entity.js';
import { siteLanguage, pageLang } from './lang.js';

/** The site says the right of withdrawal does not apply (to some or all products). */
const WITHDRAWAL_EXCLUDED = /prawo (do )?odstąpienia (od umowy )?nie przysługuje|nie przysługuje (ci |państwu |panu |pani |konsumentowi |kupującemu |klientowi )?prawo (do )?odstąpienia|brak (jest )?(możliwości|prawa) (do )?odstąpienia|wyłączon\p{L}* (jest )?prawo (do )?odstąpienia|nie podlega(ją)? (zwrotowi|zwrotom|wymianie)|(right of withdrawal|right to withdraw|right to cancel)[^.]{0,40}(does not apply|is excluded|not available)|no right (of|to) (withdraw|cancel)|kein widerrufsrecht|widerrufsrecht besteht nicht|pas de droit de rétractation|droit de rétractation ne s'applique pas/iu;
/** The products are made to the customer's specification (CRD art. 16(c), art. 38 ust. 1 pkt 3 ustawy o prawach konsumenta). */
const PERSONALISED = /spersonalizowan\p{L}*|personalizowan\p{L}*|personalizacj\p{L}*|na (indywidualne )?zamówienie|wykonan\p{L}* według (twojego |państwa )?(projektu|specyfikacji)|z (twoim|własnym) (imieniem|napisem|zdjęciem|grawerem)|grawerowan\p{L}*|z grawerem|personali[sz]ed|personali[sz]ation|custom[- ]made|made[- ]to[- ]order|made to measure|engraved|personalisiert|maßanfertigung|personnalisé/iu;
// The period in digits or in words: "vierzehn Tage", "quatorze jours", "14 dni kalendarzowych".
export const GRANTS_PERIOD = /\b14[\s-]?(kalendarzowych |calendar |Kalender)?(dni|days|tagen?|tägig\p{L}*|jours|días|giorni|dagen|dias|dage|dagar|päivää)(?![\p{L}])|czternast\p{L}* dni|fourteen days|vierzehn tage|quatorze jours|catorce días|quattordici giorni|veertien dagen|catorze dias|fjorton dagar|fjorten dage/iu;
/**
 * "Newsletter-Abo", "abonnement à la newsletter", "subscribe to our newsletter": not a paid subscription. Nor is the
 * standard withdrawal exception "newspapers ... with the exception of subscription contracts" (CRD art. 16(j)).
 */
export const NEWSLETTER_SUBSCRIPTION = /(ausnahme von|uitzondering van|exception of|exception des?|excepción de|eccezione d\p{L}*|wyjątkiem)\s+(?:[\p{L}']+[\s-]+){0,2}(abo\p{L}*|subscri\p{L}*|abonne\p{L}*|suscrip\p{L}*|abbonament\p{L}*|prenumerat\p{L}*)([\s-]+\p{L}+)?|(newslett\p{L}*|e-?mail\p{L}*|mailing\p{L}*)[\s-]*(abo\p{L}*|subscri\p{L}*|abonne\p{L}*|subskrypc\p{L}*|suscrip\p{L}*|abbonament\p{L}*)|(abo\p{L}*|subscri\p{L}*|abonne\p{L}*|subskrypc\p{L}*|suscri\p{L}*|abbona\p{L}*|iscri\p{L}*)\s+(?:(?:à|a|au|aux|to|for|of|zum|zu|des|del|della|alla|al|na|do|our|the|la|le|les|nasz\p{L}*|unser\p{L}*|un|une|einen?)\s+){0,3}(newslett\p{L}*|e-?mail\p{L}*|mailing\p{L}*)/giu;
/** What any legal notice contains at least one of: an e-mail, a postcode before a town, a register or tax number. */
const IMPRINT_CONTENT = /[\w.+-]+@[\w-]+\.\p{L}{2,}|\[at\]|\(at\)|(?<![\d])\d{2}-\d{3}\s+\p{Lu}|(?<![\d])(?!(?:19|20)\d{2}\s)\d{4,5}\s+\p{Lu}\p{Ll}{2,}|\b(HRB|HRA|FN|KRS|NIP|REGON|SIRE[NT]|RCS|USt|UID|VAT|KvK|CIF|NIF|IČO?|CVR|ABN|Companies House|Registered in)\b/u;
const GRANTS_RIGHT = /odstąpi|odstapi|withdraw|widerruf|rétractation|desistimiento|recesso|herroeping/iu;

const snippetOf = (text, re) => {
  const m = text.match(re);
  if (!m) return null;
  return text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 60).replace(/\s+/g, ' ').trim();
};

export { detectLang } from './lang.js';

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
  // Legal pages served as PDF are not read: what they contain is unknown, not missing.
  // So is a summary page whose full statement is a linked PDF ("Privacyreglement in PDF").
  const pdfKinds = new Set(allPages.filter((p) => p.pdf || p.fullPdf).map((p) => p.kind));
  // A legal notice with text but none of what a legal notice holds (no e-mail, postcode or register number): only the
  // menu is in the HTML and the notice itself is loaded by script.
  // So is a legal page of a site rendered by JavaScript whose HTML is the empty app shell (found by its usual path or
  // in the sitemap, not rendered in a browser).
  const unreadKinds = new Set(
    pages
      .filter((p) => !p.sameAs && !p.pdf && !rendered[p.url] && ((p.kind === 'imprint' && (p.text || '').length >= 300 && !IMPRINT_CONTENT.test(p.text)) || (['imprint', 'privacy', 'terms'].includes(p.kind) && ev.html?.clientRendered && (p.text || '').length < 300)))
      .map((p) => p.kind)
  );
  // A legal page the server refused to serve to the audit (rate limit, bot protection, server error): its content is
  // unknown, not missing. A 404 is a broken link and stays a finding.
  const blockedKinds = new Map(allPages.filter((p) => blockedStatus(p.status) && !rendered[p.url] && !pages.some((q) => q.kind === p.kind)).map((p) => [p.kind, p.status]));
  const links = (ev.html?.links || []).map((l) => ({ text: (l.text || '').toLowerCase(), href: safeDecode(l.href || '').toLowerCase(), raw: l }));
  const siteHost = safeUrl(ev.home?.finalUrl)?.hostname || ev.host || '';
  const siteLinks = links.filter((l) => {
    const u = safeUrl(l.raw.href || '');
    return u && /^https?:$/.test(u.protocol) && sameBrand(u.hostname, siteHost);
  });
  const pageAt = (href) => allPages.find((p) => p.url === href && !p.sameAs) || null;
  const checks = Object.fromEntries((result.compliance?.checks || []).map((c) => [c.key, c]));
  const siteLang = siteLanguage(ev);
  // Language of the text each rule reads: a legal page by its own lang attribute or text, the rest by the site language.
  const textLang = (where) => {
    if (['privacy', 'terms', 'imprint', 'cookies'].includes(where)) {
      const p = pages.find((x) => x.kind === where);
      return (p && pageLang(p, texts[where])) || siteLang;
    }
    return siteLang;
  };
  // Withdrawal: personalised products are read from the homepage only, because the standard list of exceptions in
  // terms ("goods made to the consumer's specifications") appears in almost every shop's terms.
  const excluded = snippetOf(texts.any, WITHDRAWAL_EXCLUDED);
  const personalised = snippetOf(home, PERSONALISED);
  const grants = GRANTS_PERIOD.test(texts.any) && GRANTS_RIGHT.test(texts.any);
  const withdrawal = { excluded, personalised, grants, allExcluded: !!excluded && (!grants || !!personalised) };
  const entity = detectEntity(`${texts.imprint} ${home} ${legal}`, { host: siteHost });
  return {
    result,
    ev,
    texts,
    pageOf,
    pageAt,
    pdfKinds,
    unreadKinds,
    blockedKinds,
    links,
    siteLinks,
    checks,
    siteLang,
    textLang,
    // Dated rules are judged at the time of the audit, so re-reading a stored result gives the same answer.
    now: new Date(result.evaluatedAt || result.startedAt || Date.now()),
    siteTypes: result.siteTypes || ['company'],
    inventory: result.inventory || {},
    browser: result.browser || ev.browser || null,
    findings: result.security?.findings || [],
    jurisdictions: result.jurisdictions || { list: [], eu: false, global: true },
    // Only the site's own links: an external price-comparison badge (idealo.de/preisvergleich) does not make a shop
    // a marketplace.
    triggerText: `${texts.any} ${siteLinks.map((l) => `${l.text} ${l.href}`).join(' ')}`,
    // What the site sells: homepage, terms and own links, without privacy and cookie texts (a privacy policy names
    // "Abonnement" or "subscription" for its newsletter on almost every shop) and without newsletter phrases.
    // Where the operator names itself: homepage, legal notice, terms, the opening of the privacy policy (the
    // controller) and the form found by entity detection; not the processors a privacy policy lists further down
    // ("Google Ireland Limited", "Mailchimp GmbH").
    // Third parties that entity detection recognised ("Bildnachweis: Kitzbüheler Alpen Marketing GmbH") are removed;
    // a sole trader has no company form of its own.
    operatorText: entity.kind === 'sole-trader' ? '' : `${withoutOthers(`${home} ${texts.imprint} ${texts.terms} ${texts.privacy.slice(0, 2500)}`, entity.others)} ${entity.kind === 'company' ? entity.evidence || '' : ''}`,
    offerText: `${home}${texts.terms} ${textOf('returns')} ${siteLinks.map((l) => `${l.text} ${l.href}`).join(' ')}`.replace(NEWSLETTER_SUBSCRIPTION, ' '),
    entity,
    withdrawal,
  };
}

/** Remove every mention of the third parties' names with their form (the last words of each span, any spacing). */
function withoutOthers(text, others = []) {
  const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const phrases = new Set(others.map((o) => o.trim().split(/\s+/).slice(-4).join(' ')).filter((p) => p.split(' ').length >= 2));
  let out = text;
  for (const p of phrases) out = out.replace(new RegExp(p.split(' ').map(esc).join('\\s+'), 'gu'), ' ');
  return out;
}

function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
