import { TRACKERS, PRIVACY_FRIENDLY_ANALYTICS, TRACKER_COOKIES, CMPS, EMBEDS, FORM_PROCESSORS } from '../knowledge.js';
import { parseSetCookie } from './security.js';
import { safeUrl, uniq, truncate, sameSite, PRIVACY_WORDS, PLAIN_EN, blockedStatus } from '../util.js';
import { siteLanguage, pageLang, unsupportedLang, langNote } from '../law/lang.js';
import { checkIds } from '../ids.js';
import { findAddress } from '../address.js';
import { outsideEu } from '../jurisdiction.js';

/** The GDPR art. 3(2) condition, for a result on an operator that looks established outside the EU/EEA. */
export const outsideEuNote = (top) => `The operator looks established ${top.confidence === 'low' ? `outside the EU (weak signals: ${top.name})` : `in ${top.name}`}: EU law applies only if it offers goods or services to, or monitors, people in the EU (GDPR art. 3(2)).`;

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const rx = (s) => new RegExp(s, 'iu');

const ACCEPT = /\b(accept all|accept cookies|allow all|allow cookies|got it|i agree|agree and (close|continue)|ok, got it|zaakceptuj|akceptuj|akceptuję|zgadzam się|alle akzeptieren|akzeptieren|einverstanden|geht klar|tout accepter|j'accepte|aceptar|accetta|alles accepteren|accepteren|accepteer|aceitar|godkänn|acceptera|godta|hyväksy|souhlasím|přijmout|elfogad|acceptă)/giu;
const REJECT = /(reject|decline|deny|refuse|only necessary|necessary only|essential only|odrzuć|odrzucam|tylko niezbędne|tylko wymagane|ablehnen|nur notwendige|nur erforderliche|nicht akzeptieren|refuser|continuer sans accepter|rechazar|rifiuta|weigeren|rejeitar|recusar|avvisa|avböj|neka|afvis|hylkää|odmítnout|elutasít|respinge)/iu;
/** A link to change consent ("Dostosuj zgody", "Cookie-Einstellungen", "Manage cookies"): the site has a consent tool. */
const CONSENT_SETTINGS = /(cookie|consent|zgod|einwillig|privacy|datenschutz|ciasteczk).{0,25}(settings|einstellung|ustawien|preferen|choices|instellingen|paramètres|configuraci|impostazioni)|(dostosuj|zarządzaj|zmień|manage|change|edit|gérer|verwalten|beheren).{0,25}(zgod|cookie|consent|ciasteczk)|modal-cookie|cookie-?settings|consent-?settings/i;
const REVIEWS =/\b(opinie|opinia klient|testimonials?|customer reviews|product reviews|\d[\d,.]* reviews|recenzje|bewertungen|kundenstimmen|avis clients|témoignages|reseñas|testimonios|recensioni|referenzen)\b/iu;
const PLACEHOLDER_NEAR_REVIEWS = /(poglądow\w*|do podmiany|lorem ipsum|placeholder (reviews?|testimonials?)|(reviews?|testimonials?) placeholder|sample (reviews?|testimonials?)|dummy (reviews?|testimonials?)|przykładow\w* opini\w*|beispielbewertung)/iu;
const REVIEW_VERIFIED = /(weryfik|zweryfik|verified|verifiziert|geprüft|vérifié|verificad|verificat|geverifieerd)/iu;
const AI_DISCLOSURE = /(you are (chatting|talking) (with|to) (an )?(ai|artificial|bot|virtual)|rozmawiasz z (ai|botem|asystentem)|sztuczn\w+ inteligencj|ki-assistent|assistant virtuel|asistente virtual|assistente virtuale|ai assistant)/iu;
const ANON_GA = /(anonimow\w*|anonymous|anonymi\w*|anonyme\w*|anónim\w*|anonim\w*)\s+(statystyk\w*|statistic\w*|statistik\w*|statistiques|estadístic\w*|statistich\w*|dane|data)/iu;

export { findAddress };
// A register, tax or company number behind its label, in the languages of the countries the rules cover. The label
// sits at a letter boundary (\b is ASCII-only, so it would never match before "ΑΦΜ" or "IČO").
const ID_LABEL = [
  'NIP', 'KRS', 'REGON', 'CEIDG', 'VAT(?:\\s?(?:ID|No\\.?|number|reg\\.?|registration(?: number)?))?', 'USt\\.?-?Id(?:Nr|\\.?-Nr)?\\.?', 'UID(?:-Nr)?\\.?',
  'Umsatzsteuer-Identifikationsnummer', 'Steuernummer', 'HRB', 'HRA', 'SIRE[NT]', 'RCS', 'P\\.?\\s?IVA', 'P\\.\\s?I\\.', 'Partita IVA', 'C\\.F\\.', 'Codice Fiscale',
  'CIF', 'NIF', 'NIPC', 'KvK(?:-nummer)?', 'CVR(?:-nr\\.?)?', 'IČO', 'DIČ', 'ABN', 'ACN', 'CNPJ', 'UEN', 'CIN', 'RFC', 'GSTIN',
  'Company (?:No\\.?|number|registration(?: number)?)', 'Registered (?:in|number|no\\.?)', 'Registration (?:No\\.?|number)', 'Handelsregister',
  'Firmenbuch(?:nummer)?', 'FN', 'Y-tunnus', 'FO-nummer', 'Reg\\.? ?(?:nr|no)\\.?', 'registrikood', 'org\\.? ?nr\\.?', 'organisa(?:s|t)jonsnummer',
  'organisationsnummer', 'CUI', 'cod (?:unic )?de înregistrare(?: fiscală)?', 'Nr\\.? ORC', 'ΑΦΜ', 'Α\\.Φ\\.Μ\\.', 'ΓΕΜΗ', 'Γ\\.Ε\\.ΜΗ\\.?',
  'ondernemingsnummer', 'BTW(?:-nummer)?', 'BTW-id', "numéro d'entreprise", 'N° TVA', 'TVA intracommunautaire', 'BCE', 'KBO', 'RPR',
  'Companies House', 'CRO', 'OIB', 'ח\\.פ\\.?', '法人番号',
].join('|');
const REG_ID_LABELLED = new RegExp(
  `(?<![\\p{L}\\d])(?:${ID_LABEL})(?![\\p{L}])[\\s:#.]*(?:n[°ºo]\\.?|nr\\.?|no\\.?|number|nummer|numer)?[\\s:#.]*[A-Z]{0,3}\\s?\\d[\\d\\s.-]{4,}`,
  'iu'
);
// Numbers that identify themselves: an EU VAT number ("DE123456789", "ATU12345678"), "883 452 443 RCS Lyon", a
// Belgian enterprise number ("0123.456.789"). Case-sensitive: "de123456789" in a URL is not a VAT number.
const REG_ID_BARE =
  /(?<![\p{L}\d])(?:(?:AT|BE|BG|CY|CZ|DE|DK|EE|EL|ES|FI|FR|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK)U?\s?\d{8,12}(?:B\d{2})?|\d{3}\s?\d{3}\s?\d{3}\s+R\.?C\.?S\.?|0\d{3}\.\d{3}\.\d{3})(?![\p{L}\d])/u;

/** The first register, tax or VAT number in the text, as a match, or null. */
export function findRegId(text) {
  const s = String(text || '');
  return s.match(REG_ID_LABELLED) || s.match(REG_ID_BARE);
}
export const REG_ID = REG_ID_LABELLED;

/**
 * A legal text that says it is not final ("Pre-launch version", "the controller will be published here on 10 December",
 * "wersja robocza"): what it promises is not there yet, so it cannot pass as complete.
 */
// Only phrases about the document itself: "when the site will be published" in a web agency's own copy is not one.
const DRAFT = /pre-?launch (version|draft|notice|policy|terms)|draft (version|policy|terms)|this (policy|notice|document|page) is (a )?(draft|placeholder|preliminary)|(will|to) be (published|added|completed|provided|announced) here|(details|information|identity)[^.]{0,60}(will|to) be (published|added|completed|provided)|lorem ipsum|to be confirmed in legal review|wersj[aię] robocz|projekt (polityki|regulaminu)|(polityk|regulamin|dokument|dane administratora)[^.]{0,80}zostan(ie|ą) (opublikowan|uzupełnion|podan)\p{L}*|wird (in kürze|noch) (veröffentlicht|ergänzt)/iu;
export function draftSnippet(text) {
  const m = String(text || '').match(DRAFT);
  if (!m) return null;
  const s = text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 60).replace(/\s+/g, ' ').trim();
  return s.length > 140 ? `${s.slice(0, 137)}...` : s;
}
export const PRIVACY_GROUPS = [
  // A policy that names a company and defines it as "we" ("Replit, Inc. ("Replit", "we")", "X Ltd ("we", "us")")
  // identifies the controller without using the word.
  ['controller identity', `controller|\\b(inc|llc|ltd|limited|plc|gmbh|ag|sas|sarl|s\\.a|b\\.v|n\\.v|s\\.r\\.l|s\\.l|sp\\. z o\\.o)\\.?,?(?![\\p{L}])[^()]{0,160}\\(\\s*(hereinafter\\s+)?(referred to as\\s+)?["“”„'«]|(operated|provided|run|owned) by [^.]{0,80}\\b(inc|llc|ltd|limited|plc|gmbh)\\b|administrator(em)? (danych|jest)|administratorem|verantwortlich|responsable du traitement|titular del tratamiento|titolare del trattamento|verwerkingsverantwoordelijke|responsável pelo tratamento|${PRIVACY_WORDS.controller}`],
  ['purposes', `purpose|cel(u|ach|em|e)? przetwarzania|w celu|cele i podstawy|zweck|finalit|propósito|finalidad|\\bdoel|finalidade|${PRIVACY_WORDS.purposes}`],
  ['legal basis', `legal bas(is|es)|lawful bas(is|es)|legitimate interests?|art(icle|\\.)? ?6 ?\\(1\\)|podstaw(a|ą|ie|y) (prawn|przetwarzania)|art\\.? ?6|rechtsgrundlage|base (légale|juridique)|base jurídica|base giuridica|rechtsgrond|base legal|${PRIVACY_WORDS.basis}`],
  ['retention', `retention|retain|stored for|kept for|how long (we|do we|will we) (keep|store|hold)|(keep|store|hold) [^.]{0,60}\\bfor (up to )?\\d+ (years?|months?|days)|przechowyw|przechowuj|okres przechowywania|speicherdauer|aufbewahr|gespeichert|durée de conservation|conserv|plazo de conservación|periodo di conservazione|bewaartermijn|bewaren|prazo de conservação|${PRIVACY_WORDS.retention}`],
  // Rights are written many ways: "right of access", "Your rights: access, rectification, erasure", "rights of the data subject".
  ['data-subject rights', `(right|prawo) (of |to |do )?(access|dostępu)|your rights|rights of (the )?data subjects?|data[- ]subject rights|rectification|right to (erasure|be forgotten|object|data portability)|data portability|przysługuje (Pani|Panu|Państwu|Ci) prawo|prawa osób|prawo do (sprostowania|usunięcia|przenoszenia|sprzeciwu|ograniczenia)|auskunft|ihre rechte|betroffenenrechte|recht auf (berichtigung|löschung)|droit d.accès|vos droits|droit de rectification|derecho de acceso|sus derechos|derechos arco|derecho de (rectificación|supresión)|diritto di accesso|i tuoi diritti|diritti dell.interessato|recht op inzage|uw rechten|direito de acesso|seus direitos|direitos do titular|${PRIVACY_WORDS.rights}`],
  ['complaint to a supervisory authority', `supervisory authority|\\bUODO\\b|PUODO|Urzęd(u|em) Ochrony Danych|skarg|aufsichtsbehörde|beschwerde|\\bCNIL\\b|réclamation|\\bAEPD\\b|reclamación|\\bGarante\\b|reclamo|Autoriteit Persoonsgegevens|\\bICO\\b|complaint|${PLAIN_EN.complaint}|${PRIVACY_WORDS.complaint}`],
  ['recipients', `recipient|odbiorc|podmiot(y|om) przetwarzaj|powierz|empfänger|auftragsverarbeit|destinataire|destinatario|ontvanger|destinatários|processor|${PLAIN_EN.recipients}|${PRIVACY_WORDS.recipients}`],
];

/** Inventory of trackers, consent managers, embeds and banners visible in markup and first-party JS. */
export function inventory(ev, bundleText = '') {
  const html = ev.rawHtml || '';
  const h = ev.html;
  const trackers = [];
  const add = (t, where, gated) => {
    if (!trackers.some((x) => x.name === t.name)) trackers.push({ name: t.name, host: t.host, where, gated });
    else if (!gated) trackers.find((x) => x.name === t.name).gated = false;
  };
  // The audited company's own scripts are not a third-party tracker (posthog.com loading its own files).
  const own = (src) => {
    const u = safeUrl(src, `https://${ev.host}/`);
    return !!u && sameSite(u.hostname, ev.host);
  };
  const ownTracker = (t) => sameSite(t.host.split('/')[0], ev.host || '');
  for (const s of h.scripts) {
    if (s.src && own(s.src)) continue;
    const t = TRACKERS.find((x) => s.src.includes(x.host));
    if (t) add(t, truncate(s.src, 100), s.gated);
  }
  for (const s of h.inlineScripts) {
    for (const t of TRACKERS) if (s.code.includes(t.host)) add(t, 'inline script', s.gated);
    if (/fbq\(\s*['"]init/.test(s.code)) add({ name: 'Meta Pixel', host: 'connect.facebook.net' }, 'inline script', s.gated);
    if (/gtag\(\s*['"]config['"]\s*,\s*['"](G-|UA-|AW-)/.test(s.code)) add({ name: 'Google Analytics', host: 'google-analytics.com' }, 'inline gtag config', s.gated);
  }
  for (const i of h.iframes) {
    const t = TRACKERS.find((x) => i.src.includes(x.host));
    if (t) add(t, truncate(i.src, 100), i.deferred);
  }
  const rawBundles = (ev.scripts || []).map((s) => s.body || '').join('\n');
  const dynamicTrackers = uniq(TRACKERS.filter((t) => !ownTracker(t) && rawBundles.includes(t.host) && !trackers.some((x) => x.name === t.name)).map((t) => t.name));
  const privacyFriendly = uniq(h.scripts.map((s) => safeUrl(s.src)?.hostname).filter((x) => x && PRIVACY_FRIENDLY_ANALYTICS.some((p) => x.endsWith(p))));
  // Consent platforms are recognised from markup and code only (tags, attributes, script code),
  // never from visible text: a blog post that mentions "Usercentrics" is not a consent banner.
  const markup = `${html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (s) => s.slice(0, s.indexOf('>') + 1)).replace(/>[^<]*</g, '><')}\n${h.inlineScripts.map((s) => s.code).join('\n')}`.toLowerCase();
  const cmps = CMPS.filter((c) => c.markers.some((m) => markup.includes(m.toLowerCase()) || rawBundles.includes(m)));
  const consentModeDenied = /gtag\(\s*['"`]consent['"`]\s*,\s*['"`]default['"`][\s\S]{0,300}?denied/.test(html + rawBundles.slice(0, 2_000_000));
  const embeds = [];
  for (const i of h.iframes) {
    const e = EMBEDS.find((x) => x.re.test(i.src));
    if (e) embeds.push({ name: e.name, src: truncate(i.src, 100), deferred: i.deferred });
  }
  const googleFonts = h.styles.some((s) => /fonts\.googleapis\.com/.test(s.href)) || /fonts\.googleapis\.com/.test(html);
  const processors = uniq(h.forms.map((f) => FORM_PROCESSORS.find((p) => p.re.test(f.action))?.name).filter(Boolean));
  for (const p of FORM_PROCESSORS) if (p.re.test(rawBundles) && !processors.includes(p.name)) processors.push(p.name);
  const firstResponseCookies = (ev.home.setCookies || []).map(parseSetCookie);
  const trackerCookies = firstResponseCookies.filter((c) => TRACKER_COOKIES.some((re) => re.test(c.name)));
  // A banner read from the JavaScript bundles is a list of strings, not a layout: short button labels ("Odrzuć") are
  // not kept and the reject label may sit far from the accept one, so a missing reject there is unknown.
  const inHtml = findBanner(ev.html.text);
  const inCode = !inHtml && bundleText ? findBanner(bundleText) : null;
  const customBanner = inHtml || (inCode && { ...inCode, fromCode: true }) || findSharedBanner(ev.pages || []);
  // Signs of a consent banner that a script renders (no CMP we know, no banner text in the HTML): a cookie-settings
  // control, an element named like a banner, a cookie policy. Without a browser they make a missing banner unproven.
  const consentHints = [];
  const btn = (h.buttons || []).find((x) => /cookie|consent|zgod|ciasteczk|einwilligung|privacy choices/i.test(`${x.text} ${x.label} ${x.id} ${x.cls}`));
  if (btn) consentHints.push(`a control "${truncate(btn.text || btn.label || btn.id || btn.cls, 40)}"`);
  const el = html.match(/\b(?:id|class)\s*=\s*["'][^"']{0,80}?\b(cookie[-_]?(?:banner|notice|bar|consent|popup|modal|law|box|layer|wall)|consent[-_]?(?:banner|manager|modal|popup|layer)|gdpr[-_]?(?:banner|cookie|consent))/i);
  if (el) consentHints.push(`an element "${el[1]}"`);
  const settingsLink = (h.links || []).find((l) => CONSENT_SETTINGS.test(`${l.text || ''} ${l.href || ''}`));
  if (settingsLink) consentHints.push(`a consent-settings link "${truncate(settingsLink.text || settingsLink.href, 40)}"`);
  if (ev.linksByKind?.cookies?.length) consentHints.push('a cookie policy link');
  return { trackers, dynamicTrackers, privacyFriendly, cmps, consentModeDenied, embeds, googleFonts, processors, firstResponseCookies, trackerCookies, customBanner, consentHints };
}

/**
 * A banner the server renders into the subpages but not into the homepage's HTML (the homepage is a client-side app)
 * shows up as the same block of text on several pages. Only text shared by two pages counts: that is site chrome,
 * not a policy sentence such as "you can accept cookies in your browser".
 */
function findSharedBanner(pages) {
  const texts = pages.map((p) => p.text || '').filter((t) => t.length > 200);
  for (const [i, t] of texts.entries()) {
    for (const m of t.matchAll(ACCEPT)) {
      // The longest block before the button that another page repeats word for word, and that is about cookies.
      for (const len of [300, 200, 140, 90]) {
        const snippet = t.slice(Math.max(0, m.index - len), m.index + m[0].length);
        if (!/cookie|ciasteczk|zgod|consent|datenschutz/i.test(snippet)) break;
        if (!texts.some((o, j) => j !== i && o.includes(snippet))) continue;
        const r = snippet.match(REJECT);
        return { accept: m[0], reject: r ? r[0] : null, shared: true };
      }
    }
  }
  return null;
}

/** Whether a privacy policy names the company behind a tracker ("Meta Pixel" is named by "Facebook" or "Meta"). */
const TRACKER_VENDOR = [
  [/^Google/, /\bgoogle\b/i],
  [/^Meta/, /\b(meta|facebook|instagram)\b/i],
  [/^Microsoft/, /\b(microsoft|clarity|bing)\b/i],
  [/^X \(Twitter\)/, /\b(twitter|x corp)\b/i],
  [/^Segment/, /\b(segment|twilio)\b/i],
];
const strongCountOf = (list) => list.filter((s) => s.strong).length;

export function trackerNamed(name, text) {
  const v = TRACKER_VENDOR.find(([re]) => re.test(name));
  if (v) return v[1].test(text);
  const word = name.split(/[\s/(]/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${word}\\b`, 'i').test(text);
}

function findBanner(text) {
  for (const m of text.matchAll(ACCEPT)) {
    const win = text.slice(Math.max(0, m.index - 900), m.index + 900);
    if (!/cookie|ciasteczk|zgod|consent|datenschutz/i.test(win)) continue;
    const r = win.match(REJECT);
    return { accept: m[0], reject: r ? r[0] : null };
  }
  return null;
}

/** Human-readable string literals from first-party bundles (for client-rendered sites). */
export function bundleStrings(scripts, cap = 600_000) {
  const out = [];
  let size = 0;
  for (const s of scripts || []) {
    if (!s.body) continue;
    for (const m of s.body.matchAll(/(["'`])((?:\\.|(?!\1)[^\\\n]){12,1500}?)\1/g)) {
      const v = m[2];
      if (!/\s/.test(v) || !/\p{L}{3,}/u.test(v) || /^[\w.-]+\/[\w./-]+$/.test(v) || /[{};]\s*$/.test(v)) continue;
      out.push(v);
      size += v.length;
      if (size > cap) return out.join('\n');
    }
  }
  return out.join('\n');
}

function check(id, key, title, weight, status, evidence, basis, fix) {
  return { id, key, title, weight, status, evidence, basis, fix };
}

/** Site type hints used to pick the site-type checklists. */
export function siteTypes(ev) {
  return detectSiteTypes(ev).types;
}

/**
 * Site types with the evidence for each. One weak hint is never enough: a /checkout link (a SaaS subscription), a
 * Product schema (used for ratings), "WooCommerce" in the markup or a customer login on a shop do not make a shop or
 * a SaaS on their own, and the wrong checklist would fill the report with requirements that do not apply.
 * @returns {{types:string[], signals:Record<string,string[]>}}
 */
export function detectSiteTypes(ev) {
  const text = (ev.html.text || '').toLowerCase();
  const hrefs = ev.html.links.map((l) => (l.href || '').toLowerCase());
  const linkTexts = ev.html.links.map((l) => (l.text || '').toLowerCase()).join(' | ');
  const markup = (ev.rawHtml || '').slice(0, 400000).toLowerCase();
  const signals = { shop: [], saas: [], fintech: [] };
  const found = (type, strong, re, haystack, label) => {
    const m = haystack.match(re);
    if (m) signals[type].push({ strong, why: label || `"${m[0].trim().slice(0, 40)}"` });
    return !!m;
  };
  const hrefHit = (re) => hrefs.find((h) => re.test(h));

  // Shop: an add-to-cart control, a cart link or a shop platform is enough; otherwise two weak hints.
  found('shop', true, /add[- ]to[- ](cart|basket|bag)|do koszyka|dodaj do koszyka|in den warenkorb|ajouter au panier|añadir al carrito|aggiungi al carrello|in winkelwagen/, `${text} ${linkTexts}`);
  const cart = hrefHit(/\/(cart|basket|koszyk|warenkorb|panier|carrito|carrello|winkelwagen|winkelmand|varukorg|ostoskori|handlekurv|kosik)(\.html?|\.php)?(\/|\?|#|$)/);
  if (cart) signals.shop.push({ strong: true, why: `cart link ${cart.replace(/^https?:\/\/[^/]+/, '')}` });
  // A cart control without an href (a button, or a link whose URL is set by script) named by its text or aria-label.
  const CART_NAME = /^(cart|basket|shopping (cart|bag)|koszyk|warenkorb|panier|carrito|carrello|winkelwagen|varukorg|kurv|ostoskori|košík)\b/;
  const cartControl = (ev.html.buttons || []).find((b) => CART_NAME.test((b.label || b.text || '').trim().toLowerCase())) || (/aria-label\s*=\s*["'](warenkorb|koszyk|panier|carrito|carrello|winkelwagen|shopping cart|cart|basket)["']/.test(markup) && { label: 'cart control' });
  if (!cart && cartControl) signals.shop.push({ strong: true, why: `cart control "${(cartControl.label || cartControl.text || '').slice(0, 30)}"` });
  // Platform code, not platform names: an agency writing about Magento or WooCommerce is not running a shop.
  found('shop', true, /cdn\.shopify\.com|\bvar prestashop\s*=|mage\/cookies|\/static\/version\d+\/frontend\/|shoper\.pl\/|idosell\.com\/|wc-ajax=add_to_cart|class\s*=\s*["'][^"']*\badd_to_cart_button/, markup, 'shop platform in the page code');
  found('shop', false, /"@type"\s*:\s*"product"[\s\S]{0,600}"offers"/, markup, 'Product schema with offers');
  found('shop', false, /\d+[.,]\d{2}\s?(zł|pln|€|eur|£|gbp|chf|kč|\$)|(€|£|\$)\s?\d+[.,]\d{2}/, text, 'prices');
  found('shop', false, /\/wp-content\/plugins\/woocommerce\/|woocommerce_params/, markup, 'WooCommerce');

  // SaaS: a trial, plans/pricing or an app subdomain; a login alone (every shop has one) is only a weak hint.
  found('saas', true, /free trial|start (your |a )?(free )?trial|try (it )?(for )?free|bezpłatn\p{L}* (okres )?(próbn|test)|darmow\p{L}* (okres )?próbn|wypróbuj za darmo|kostenlos testen|essai gratuit|prueba gratuita|prova gratuita/u, `${text} ${linkTexts}`);
  const app = hrefHit(/^https?:\/\/(app|dashboard|console|portal)\.[a-z0-9-]+\.[a-z.]{2,}/);
  if (app) signals.saas.push({ strong: true, why: `app link ${app.replace(/\/.*$/, '').replace(/^https?:\/\//, '')}` });
  const pricing = hrefHit(/\/(pricing|plans|plany|preise|tarifs|precios|prezzi)(\/|\?|#|$)/);
  if (pricing) signals.saas.push({ strong: true, why: `pricing link ${pricing.replace(/^https?:\/\/[^/]+/, '')}` });
  found('saas', false, /sign ?up|log ?in\b|zaloguj|załóż konto|zarejestruj się|registrieren|anmelden|s'inscrire|crear cuenta/u, `${text} ${linkTexts}`);
  found('saas', false, /(per|\/)\s?(month|mo)\b|miesięcznie|\/\s?mies|monatlich|par mois|al mes/u, text, 'monthly prices');

  // Financial services. A shop that sells insurance or leasing with its goods ("ubezpiecz", "leasing" on morele.net)
  // is not a fintech: those words only add to a credit or investment sign, and a shop needs a credit cost (APR/RRSO).
  const fin = ['\\bapr\\b', 'rrso', '\\btaeg\\b', 'loan', 'kredyt', 'pożyczk', 'darlehen', 'préstamo', 'investing', 'crypto', 'kryptowalut', 'brokerage'].filter((w) => new RegExp(w).test(text));
  const finWeak = ['insurance', 'ubezpiecz', 'leasing'].filter((w) => new RegExp(w).test(text));
  const creditCost = fin.some((w) => /apr|rrso|taeg/.test(w));
  const shopLike = strongCountOf(signals.shop) >= 1 || signals.shop.length >= 2;
  if (shopLike ? fin.length >= 2 && creditCost : fin.length >= 2 || (fin.length >= 1 && finWeak.length >= 1))
    signals.fintech.push(...[...fin, ...finWeak].slice(0, 3).map((w) => ({ strong: true, why: `"${w.replace(/\\b/g, '')}"` })));

  const strongCount = (t) => strongCountOf(signals[t]);
  const types = [];
  if (strongCount('shop') >= 1 || signals.shop.length >= 2) types.push('shop');
  // A shop's customer account and price list are not a SaaS: a shop also needs a strong SaaS sign of its own.
  if (strongCount('saas') >= 1 && (signals.saas.length >= 2 || (!types.includes('shop') && strongCount('saas') >= 1))) types.push('saas');
  if (signals.fintech.length) types.push('fintech');
  const why = Object.fromEntries(types.map((t) => [t, signals[t].map((s) => s.why)]));
  return types.length ? { types, signals: why } : { types: ['company'], signals: { company: ['no shop, SaaS or fintech signals'] } };
}

/**
 * Core EU compliance checks (C-01 to C-14). Country rules, the extended EU checklist and
 * site-type checklists run afterwards in src/law and fold their national legal basis into these rows.
 */
export function runComplianceChecks(ev, types, { tech = [], jurisdictions = null } = {}) {
  const bundleText = ev.bundleText || '';
  const inv = inventory(ev, bundleText);
  const b = ev.browser?.ran ? ev.browser : null;
  const spa = ev.html.clientRendered;
  const out = [];
  const rendered = Object.fromEntries((ev.renderedPages || []).map((p) => [p.url, p.text]));
  const textOfPage = (p) => (p ? rendered[p.url] || p.text || '' : '');
  const pages = Object.fromEntries(ev.pages.map((p) => [p.kind, p]));
  const privacy = pages.privacy;
  let privacyText = textOfPage(privacy);
  let privacySource = rendered[privacy?.url] ? 'rendered page' : 'page HTML';
  if (privacy && privacyText.length < 600 && spa && bundleText) {
    privacyText = bundleText;
    privacySource = 'JavaScript bundles (page is rendered client-side)';
  }
  const legalText = ev.pages.map(textOfPage).join('\n');
  const allText = `${ev.html.text}\n${legalText}\n${spa ? bundleText : ''}`;
  const jsonLd = (ev.html.jsonLd || []).join('\n');
  // The link, privacy and banner keywords cover eight languages: on a site in another language a missing keyword
  // means "not checked" (MANUAL), never a failure.
  const lang = siteLanguage(ev);
  const otherLang = unsupportedLang(lang);
  // An app shell: the homepage HTML is rendered by JavaScript and has (almost) no links, so a missing privacy link
  // says nothing about the page people see. Only a browser run can tell.
  const canvas = b && (b.home?.canvasShare || 0) >= 0.5 && (b.renderedWords ?? 0) < 80;
  const shell = (spa && ev.html.links.length < 5 && !Object.keys(rendered).length) || canvas;
  const shellNote = canvas
    ? `The page draws its content on a <canvas> (${Math.round(b.home.canvasShare * 100)}% of the screen, ${b.renderedWords} words of text): links and legal texts drawn there cannot be read by this audit, crawlers or screen readers. Check them by hand, and publish the legal pages as HTML pages linked from the page.`
    : `The homepage is rendered by JavaScript and its HTML has ${ev.html.links.length} link(s), so the footer could not be read.${b ? ' The rendered page had no links either.' : ' Run with --browser.'}`;
  const privacyLang = privacy ? pageLang(privacy, privacyText) || lang : lang;

  // C-01 operator identity. Name, geographic address and e-mail are always required (art. 5(1)(a)-(c));
  // the register and VAT numbers only where the business has them (art. 5(1)(d), (g)), so their absence is PARTIAL.
  {
    const hasEmail =
      /[\w.+-]+@[\w-]+\.(?!(png|jpe?g|gif|webp|svg|avif)\b)[a-z][\w.]{1,}/i.test(allText) ||
      /[\w.+-]+\s?(\[at\]|\(at\)|\{at\}|\[małpa\]|\(małpa\))\s?[\w-]+\s?(\[dot\]|\(dot\)|\.)\s?[a-z]{2,}/i.test(allText) ||
      ev.html.links.some((l) => l.mailto || /\/cdn-cgi\/l\/email-protection/.test(l.href || '')) ||
      /"email"\s*:/.test(jsonLd);
    // Legal pages first: an address there is the operator's. On the homepage a lone number and a capitalised word
    // is as likely a product ("11386 Bob", a LEGO set) as a postcode, so only a street next to a postcode counts.
    // Pages about other things (an accessibility page listing "6000 Nvidia" GPUs, returns, cookies) count as strictly
    // as the homepage.
    // The legal notice and contact page come before the privacy policy and terms, which also name processors and
    // authorities with their addresses.
    const ownPages = ev.pages.filter((p) => ['imprint', 'contact', 'privacy', 'terms'].includes(p.kind));
    const textOfKinds = (kinds) => ownPages.filter((p) => kinds.includes(p.kind)).map(textOfPage).join('\n');
    const host = ev.host || '';
    const addr =
      findAddress(textOfKinds(['imprint', 'contact']), { host }) ||
      findAddress(textOfKinds(['privacy', 'terms']), { host }) ||
      findAddress(`${ev.html.text}\n${ev.pages.filter((p) => !ownPages.includes(p)).map(textOfPage).join('\n')}\n${spa ? bundleText : ''}`, { strict: true, host }) ||
      jsonLd.match(/"streetAddress"\s*:\s*"([^"]{4,})"/);
    const id = findRegId(allText);
    const imprint = pages.imprint || ev.linksByKind?.imprint?.[0];
    const found = [id && `registration/tax ID ("${truncate(id[0], 28)}")`, addr && `address ("${truncate(addr[0], 40)}")`, hasEmail && 'e-mail'].filter(Boolean);
    // The e-Commerce Directive binds providers established in the EEA: a clearly non-EU operator (a US LLC) is not
    // asked for an EU register or VAT number here; its own country's rules apply.
    const top = jurisdictions?.list?.[0];
    const nonEu = top && top.confidence !== 'low' && !top.eu && !(jurisdictions.list || []).some((j) => j.eu && j.confidence !== 'low');
    const missing = [!addr && 'a geographic address', !hasEmail && 'an e-mail address', !id && !nonEu && 'a registration or VAT number (required where the business is registered or VAT-registered)'].filter(Boolean);
    const where = imprint ? ` Legal notice: ${truncate(imprint.url || imprint.href, 60)}.` : '';
    // A number with a wrong check digit is a typo: the number shown does not identify the business.
    const badIds = checkIds(allText).filter((x) => !x.valid);
    const idNote = badIds.length ? ` ${badIds.map((x) => `${x.type} ${x.value}`).join(', ')} fails the check-digit test (a typo?).` : '';
    // Client-rendered pages can hide the address or e-mail from the HTML: not seeing them there is not proof.
    // The legal notice served as a PDF is not read: what is missing may be in it.
    // A legal notice, privacy notice or terms served as PDF can hold the address (a Mexican "aviso de privacidad" must).
    const pdfImprint = (ev.pages || []).some((p) => ['imprint', 'privacy', 'terms'].includes(p.kind) && p.pdf);
    const status = !missing.length && !badIds.length ? 'pass' : pdfImprint && !badIds.length ? 'manual' : addr && hasEmail ? 'partial' : spa && !b ? 'manual' : 'fail';
    const pdfKind = (ev.pages || []).find((p) => ['imprint', 'privacy', 'terms'].includes(p.kind) && p.pdf)?.kind;
    const manualWhy = pdfImprint ? ` The ${{ imprint: 'legal notice', privacy: 'privacy notice', terms: 'terms' }[pdfKind]} is a PDF, which was not read: check it there.` : ' The page is rendered by JavaScript: run with --browser.';
    out.push(check('C-01', 'operator-identity', 'Operator identity: geographic address, e-mail, registration/VAT number', 3, status, `${found.length ? `Found: ${found.join(', ')}.` : 'No operator details found.'}${missing.length ? ` Missing: ${missing.join(', ')}.` : ''}${idNote}${where}${status === 'manual' ? manualWhy : ''}`, 'Directive 2000/31/EC art. 5(1)(a)-(c), and (d) and (g) where applicable; Directive (EU) 2017/1132 art. 26 (company websites); national law (e.g. § 5 DDG, art. 5 ust. 2 UŚUDE)', 'Publish the full business name as registered, a street address and an e-mail address, plus the register and VAT numbers if the business has them, in the footer or on a legal-notice page.'));
  }

  // C-02 privacy policy linked
  {
    const title = 'Privacy policy linked from the homepage';
    const basis = 'GDPR art. 12(1), 13; Article 29 WP Guidelines on transparency (WP260 rev.01) para. 11 (a link on every page)';
    out.push(
      privacy && !privacy.guessed
        ? check('C-02', 'privacy-linked', title, 3, 'pass', `Link "${truncate(privacy.linkText, 40)}" to ${privacy.url}${privacy.linkedIn ? ` (in the page rendered by JavaScript)` : ''}`, basis, '')
        : privacy?.guessed && spa && !b
          ? check('C-02', 'privacy-linked', title, 3, 'manual', `Found at ${privacy.url}${privacy.fromSitemap ? ' (listed in the sitemap)' : ''}. The homepage is rendered by JavaScript, so its footer links are not in the HTML: run with --browser to check the link.`, basis, 'Make sure the privacy policy is linked in the footer of every page.')
        : privacy?.guessed
          ? check('C-02', 'privacy-linked', title, 3, 'partial', `Found at ${privacy.url}${privacy.fromSitemap ? ' (listed in the sitemap)' : ''} but not linked from the homepage${b ? ', also not after JavaScript rendering' : ''}.`, basis, 'Link the privacy policy in the footer of every page.')
          : shell
            ? check('C-02', 'privacy-linked', title, 3, 'manual', shellNote, basis, 'Make sure a privacy policy is linked in the footer of every page.')
          : otherLang
            ? check('C-02', 'privacy-linked', title, 3, 'manual', `No privacy link recognised. ${langNote(lang, 'site')}`, basis, 'Make sure a privacy policy is linked in the footer of every page.')
            : check('C-02', 'privacy-linked', title, 3, 'fail', 'No privacy policy link found on the homepage.', basis, 'Publish a privacy policy and link it in the footer of every page.')
    );
  }

  // C-03 privacy policy readable
  {
    const title = 'Privacy policy loads and is readable';
    if (!privacy && shell) out.push(check('C-03', 'privacy-readable', title, 3, 'manual', shellNote, 'GDPR art. 12(1)', ''));
    else if (!privacy && otherLang) out.push(check('C-03', 'privacy-readable', title, 3, 'manual', `No privacy policy recognised. ${langNote(lang, 'site')}`, 'GDPR art. 12(1)', ''));
    else if (!privacy) out.push(check('C-03', 'privacy-readable', title, 3, 'fail', 'No privacy policy to read.', 'GDPR art. 12(1)', 'Publish the policy as a normal, readable page.'));
    else if (privacy.sameAs) out.push(check('C-03', 'privacy-readable', title, 3, 'manual', 'Shares a URL with another legal page; read it manually.', 'GDPR art. 12(1)', ''));
    else {
      const own = textOfPage(privacy);
      const moj = privacy.garbled || 0;
      // Both faults on one page are reported together: fixing one leaves the other.
      const faults = [
        privacy.download && `the policy at ${privacy.url} is sent as ${privacy.download.split(';')[0]}, so browsers download a file instead of showing it`,
        moj >= 3 && `broken character encoding (${moj} garbled sequences such as "${privacy.garbledSample}": UTF-8 text that was read as Windows-1250/1252 and saved again)`,
      ].filter(Boolean);
      const faultFix = [privacy.download && 'Serve the page as Content-Type: text/html; charset=utf-8 (check the web server rule for this path).', moj >= 3 && 'Convert the text back to correct UTF-8 or paste the original text again: re-saving the garbled file as UTF-8 keeps the garbled characters.'].filter(Boolean).join(' ');
      if (!privacy.status) out.push(check('C-03', 'privacy-readable', title, 3, 'manual', `${privacy.url} could not be fetched (${privacy.error || 'no response'}); check it manually.`, 'GDPR art. 12(1)', ''));
      else if (blockedStatus(privacy.status)) out.push(check('C-03', 'privacy-readable', title, 3, 'manual', `${privacy.url} answered HTTP ${privacy.status} (rate limit, bot protection or server error), so it was not read: check it in a browser.`, 'GDPR art. 12(1)', ''));
      else if (privacy.status !== 200) out.push(check('C-03', 'privacy-readable', title, 3, 'fail', `${privacy.url} returned HTTP ${privacy.status}.`, 'GDPR art. 12(1)', 'Fix the link or the page.'));
      else if (faults.length) out.push(check('C-03', 'privacy-readable', title, 3, 'fail', `${cap(faults.join('; and '))}.`, 'GDPR art. 12(1): easily accessible, clear and plain language', faultFix));
      else if (privacy.pdf) out.push(check('C-03', 'privacy-readable', title, 3, 'manual', `${privacy.url} is a PDF, which was not read. A PDF is allowed if it opens in the browser and is easy to read; a web page is easier on phones.`, 'GDPR art. 12(1)', ''));
      else if (own.length < 600 && spa) out.push(check('C-03', 'privacy-readable', title, 3, 'partial', 'HTTP 200, but the text is rendered by JavaScript (empty HTML). Visitors see it; crawlers and archive tools may not.', 'GDPR art. 12(1)', 'Pre-render or server-render legal pages so the text is in the HTML.'));
      else if (own.length < 600) out.push(check('C-03', 'privacy-readable', title, 3, 'partial', `Only ${own.length} characters of text.`, 'GDPR art. 12(1)', 'Serve the full policy as HTML text.'));
      else out.push(check('C-03', 'privacy-readable', title, 3, 'pass', `${own.length.toLocaleString('en')} characters, HTTP 200, clean encoding.`, 'GDPR art. 12(1)', ''));
    }
  }

  // C-04 privacy policy content
  {
    const title = 'Privacy policy covers the core GDPR art. 13 information';
    if (!privacy && shell) out.push(check('C-04', 'privacy-content', title, 3, 'manual', shellNote, 'GDPR art. 13', ''));
    else if (!privacy && otherLang) out.push(check('C-04', 'privacy-content', title, 3, 'manual', `No privacy policy recognised. ${langNote(lang, 'site')}`, 'GDPR art. 13', ''));
    else if (!privacy) out.push(check('C-04', 'privacy-content', title, 3, 'fail', 'No privacy policy.', 'GDPR art. 13', 'Publish a privacy policy with the art. 13 information.'));
    else if (!privacy.sameAs && !privacy.status) out.push(check('C-04', 'privacy-content', title, 3, 'manual', `${privacy.url} could not be fetched (${privacy.error || 'no response'}).`, 'GDPR art. 13', ''));
    else if (!privacy.sameAs && blockedStatus(privacy.status) && !rendered[privacy.url]) out.push(check('C-04', 'privacy-content', title, 3, 'manual', `${privacy.url} answered HTTP ${privacy.status} (rate limit, bot protection or server error), so the policy was not read: check it in a browser.`, 'GDPR art. 13', ''));
    else if (!privacy.sameAs && privacy.status !== 200 && !rendered[privacy.url]) out.push(check('C-04', 'privacy-content', title, 3, 'fail', `${privacy.url} returned HTTP ${privacy.status}, so the policy cannot be read.`, 'GDPR art. 13', 'Fix the link or the page, then make sure it contains the art. 13 information.'));
    else if (privacyText.length < 300) out.push(check('C-04', 'privacy-content', title, 3, 'manual', 'Policy text could not be read (rendered by JavaScript). Run with --browser.', 'GDPR art. 13', ''));
    else if (unsupportedLang(privacyLang)) out.push(check('C-04', 'privacy-content', title, 3, 'manual', `${privacy.url}: ${langNote(privacyLang, 'privacy policy')}`, 'GDPR art. 13(1)-(2)', 'Check that the policy names the controller, each purpose with its legal basis, recipients, transfers, retention, all rights and the right to complain.'));
    else {
      const found = [];
      const missing = [];
      for (const [label, p] of PRIVACY_GROUPS) (rx(p).test(privacyText) ? found : missing).push(label);
      const processorsNotNamed = inv.processors.filter((p) => !privacyText.toLowerCase().includes(p.toLowerCase().split(' ')[0]));
      // A page with text but almost none of the items is not a policy we could read: the policy may be loaded by
      // JavaScript into an empty template, or the page is a summary that links to the full statement.
      const unread = (found.length <= 1 || privacy.fullPdf) && !rendered[privacy.url];
      const status = found.length >= 7 ? 'pass' : found.length >= 4 ? 'partial' : unread ? 'manual' : 'fail';
      // Trackers the site loads that the policy never names. GDPR art. 13(1)(e) allows "categories of recipients",
      // so this is a note, not a lower status: a policy that says "analytics providers" may still be complete.
      const trackersNotNamed = uniq([...inv.trackers.map((t) => t.name), ...inv.dynamicTrackers]).filter((name) => !trackerNamed(name, privacyText));
      // The bundles hold every string of the app, not the policy: a draft phrase there says nothing about the policy.
      const draft = privacySource === 'JavaScript bundles (page is rendered client-side)' ? null : draftSnippet(privacyText);
      const note = `${draft ? ` The policy says it is not final: "${draft}"; what it promises for later does not count.` : ''}${processorsNotNamed.length ? ` Not named: ${processorsNotNamed.join(', ')}.` : ''}${trackersNotNamed.length ? ` Trackers in use that the policy does not name (fine if it lists the category, e.g. "analytics providers"): ${trackersNotNamed.slice(0, 6).join(', ')}.` : ''}`;
      out.push(check('C-04', 'privacy-content', title, 3, (processorsNotNamed.length || draft) && status === 'pass' ? 'partial' : status, `${found.length}/${PRIVACY_GROUPS.length} elements found (source: ${privacySource})${missing.length ? `; missing: ${missing.join(', ')}` : ''}.${note}${status === 'manual' && privacy.fullPdf ? ` This page links the full statement as a PDF (${privacy.fullPdf}), which was not read; check that it has the missing items.` : status === 'manual' ? ` ${privacy.url} has ${privacyText.length.toLocaleString('en')} characters but almost none of the items: the policy may be loaded by JavaScript or be on another page this one links to (a summary page, a PDF). Check it in a browser or run with --browser.` : ''}`, 'GDPR art. 13(1)(a)-(f), 13(2)(a)-(f)', 'Name the controller with address, each purpose with its legal basis (and the legitimate interest where used), recipients (incl. hosting, form and analytics providers), transfers outside the EEA with the safeguard, retention, all rights and the right to complain to the supervisory authority.'));
    }
  }

  // C-05 forms
  {
    const title = 'Forms explain how data is used (notice at collection)';
    // Forms that collect personal data: an e-mail, a phone, a message or a person's name. Not a search box or a
    // parcel-tracking field (every input has a name= attribute, so "name" alone means nothing).
    const dataForms = ev.html.forms.filter((f) => f.hasEmail || /<textarea\b|type\s*=\s*["']?tel\b|name\s*=\s*["']?(first_?|last_?|full_?|your-?)?name\b|autocomplete\s*=\s*["']?(name|given-name|family-name|tel)\b/i.test(f.innerHtml || ''));
    const unlisted = inv.processors.filter((p) => privacyText && !privacyText.toLowerCase().includes(p.toLowerCase().split(' ')[0]));
    if (!dataForms.length && !inv.processors.length) out.push(check('C-05', 'form-notice', title, 2, 'na', 'No data-collection forms found.', 'GDPR art. 13', ''));
    else if (!dataForms.length) {
      out.push(
        unlisted.length
          ? check('C-05', 'form-notice', title, 2, 'partial', `Form rendered by JavaScript sends data to ${inv.processors.join(', ')}, which the privacy policy does not name.`, 'GDPR art. 13(1), 13(1)(e) (recipients, including processors)', 'Name the form processor as a recipient in the privacy policy and add a one-line notice with a privacy-policy link under the form.')
          : check('C-05', 'form-notice', title, 2, 'manual', `Form rendered by JavaScript (${inv.processors.join(', ')}); check that a privacy notice sits next to it.`, 'GDPR art. 13', 'Add a one-line notice with a privacy-policy link under the form.')
      );
    } else {
      const noNotice = dataForms.filter((f) => !/(privacy|prywatno|datenschutz|confidentialit|privacidad|privacidade|riservatezza|rodo|gdpr|dsgvo)/i.test(`${f.innerText} ${f.innerHtml || ''}`));
      const issues = [];
      if (noNotice.length) issues.push(`${noNotice.length} form(s) without a privacy notice or link next to them`);
      if (unlisted.length) issues.push(`form processor ${unlisted.join(', ')} not named in the privacy policy`);
      out.push(
        issues.length
          ? check('C-05', 'form-notice', title, 2, 'partial', `${cap(issues.join('; '))}.`, 'GDPR art. 13(1), 13(1)(e) (recipients, including processors)', 'Add a one-line notice with a privacy-policy link under each form; name third-party form processors in the policy.')
          : check('C-05', 'form-notice', title, 2, 'pass', `${dataForms.length} form(s) with a privacy notice.`, 'GDPR art. 13', '')
      );
    }
  }

  const htmlTrackers = inv.trackers;
  const nonEssential = htmlTrackers.length > 0 || inv.dynamicTrackers.length > 0 || inv.trackerCookies.length > 0 || inv.embeds.length > 0;
  const bannerKnown = inv.cmps.length > 0 || inv.customBanner;
  // A banner probably rendered by JavaScript: not proof of consent, but a missing banner is no longer proven either.
  const bannerLikely = bannerKnown || inv.consentHints.length > 0;

  // C-06 consent mechanism
  {
    const title = 'Cookie consent with a reject option on the first layer';
    // The duty to ask is in the law; a reject option on the first layer is regulator guidance (EDPB taskforce report,
    // national guidelines), so its absence is PARTIAL here and FAIL only in the national modules that enforce it.
    const basis = 'ePrivacy Directive art. 5(3), 2(f); GDPR art. 4(11), 7; reject option on the first layer: regulator guidance (EDPB Cookie Banner Taskforce report, 18 Jan 2023)';
    if (b) {
      if (!nonEssential && !b.trackerRequests.length && !b.trackerCookies.length) out.push(check('C-06', 'consent-mechanism', title, 3, 'na', 'No non-essential trackers or embeds detected.', basis, ''));
      else if (!b.banner.found) out.push(check('C-06', 'consent-mechanism', title, 3, 'fail', 'Trackers/embeds present but no consent banner was visible on load.', basis, 'Add a consent banner that blocks non-essential scripts until opt-in.'));
      else if (!b.banner.reject) out.push(check('C-06', 'consent-mechanism', title, 3, 'partial', `Banner found ("${truncate(b.banner.text, 60)}") but no reject option on the first layer.`, basis, 'Put "Reject all" next to "Accept all" with equal prominence.'));
      else out.push(check('C-06', 'consent-mechanism', title, 3, 'pass', `Real browser: banner offers "${truncate(b.banner.accept || 'accept', 30)}" and "${truncate(b.banner.reject, 30)}".`, basis, 'Check that both buttons have the same visual weight.'));
    } else if (!nonEssential) {
      out.push(check('C-06', 'consent-mechanism', title, 3, 'na', 'No non-essential trackers or embeds detected in the page or its scripts.', basis, ''));
    } else if (inv.cmps.length) {
      // A consent platform in the code does not show that its first layer offers Reject: that needs the browser.
      out.push(check('C-06', 'consent-mechanism', title, 3, 'manual', `${inv.cmps.map((c) => c.name).join(', ')} found in the site code. Whether the first layer offers a reject option was not verified: run with --browser or check the banner manually.`, basis, 'Make sure "Reject all" sits next to "Accept all" with equal prominence.'));
    } else if (inv.customBanner) {
      out.push(
        inv.customBanner.reject
          ? check('C-06', 'consent-mechanism', title, 3, 'pass', `Custom consent banner ${inv.customBanner.shared ? "on the site's pages" : 'in the site code'} with "${inv.customBanner.accept}" and "${inv.customBanner.reject}". Run with --browser to confirm it shows.`, basis, 'Check that both buttons have the same visual weight.')
          : inv.customBanner.fromCode
            ? check('C-06', 'consent-mechanism', title, 3, 'manual', `Custom consent banner in the site's JavaScript with "${inv.customBanner.accept}"; no reject wording was found next to it in the code, which does not show the layout. Run with --browser or check that the first layer offers a reject option.`, basis, 'Make sure "Reject all" sits next to "Accept all" with equal prominence.')
            : check('C-06', 'consent-mechanism', title, 3, 'partial', `Custom consent banner with "${inv.customBanner.accept}" but no reject wording found.`, basis, 'Add "Reject all" on the first layer.')
      );
    } else if (otherLang) {
      out.push(check('C-06', 'consent-mechanism', title, 3, 'manual', `Trackers/embeds present (${[...htmlTrackers.map((t) => t.name), ...inv.dynamicTrackers, ...inv.embeds.map((e) => e.name)].slice(0, 4).join(', ')}) and no known consent platform in the code; a custom banner in ${lang} cannot be recognised by the keyword checks. Run with --browser or check manually.`, basis, 'Make sure non-essential scripts wait for opt-in and the banner offers a way to refuse.'));
    } else if (!htmlTrackers.length && !inv.embeds.length && !inv.trackerCookies.length) {
      // Trackers only in the JavaScript bundles: the same script that injects them usually renders the banner too,
      // and only a browser can see it (C-07 says the same for the trackers).
      out.push(check('C-06', 'consent-mechanism', title, 3, 'manual', `${inv.dynamicTrackers.slice(0, 4).join(', ')} is injected by the site's JavaScript and no banner is in the HTML; a banner rendered by the same JavaScript cannot be seen without a browser. Run with --browser or check manually.`, basis, 'Make sure non-essential scripts wait for opt-in and the first layer offers "Reject all".'));
    } else if (inv.consentHints.length) {
      out.push(check('C-06', 'consent-mechanism', title, 3, 'manual', `Trackers/embeds present (${uniq([...htmlTrackers.map((t) => t.name), ...inv.dynamicTrackers, ...inv.embeds.map((e) => e.name)]).slice(0, 4).join(', ')}). No consent platform or banner text recognised in the HTML, but the page has ${inv.consentHints.join(', ')}: the banner is probably rendered by JavaScript. Run with --browser or check manually.`, basis, 'Make sure non-essential scripts wait for opt-in and the first layer offers "Reject all".'));
    } else {
      out.push(check('C-06', 'consent-mechanism', title, 3, 'fail', `Trackers/embeds present (${[...htmlTrackers.map((t) => t.name), ...inv.dynamicTrackers, ...inv.embeds.map((e) => e.name)].slice(0, 4).join(', ')}) but no consent banner detected.`, basis, 'Add a consent banner that blocks non-essential scripts until opt-in.'));
    }
  }

  // C-07 trackers before consent
  {
    const title = 'No trackers load before consent';
    const basis = 'ePrivacy Directive art. 5(3); CJEU C-673/17 Planet49';
    if (b) {
      if (b.trackerRequests.length || b.trackerCookies.length) {
        const names = uniq([...b.trackerRequests.map((r) => r.name), ...b.trackerCookies.map((c) => c.name)]);
        out.push(check('C-07', 'trackers-before-consent', title, 3, 'fail', `Before any click: ${names.slice(0, 6).join(', ')} (${b.trackerRequests.length} tracker requests, ${b.trackerCookies.length} tracker cookies).`, basis, 'Block these scripts until the visitor opts in.'));
      } else out.push(check('C-07', 'trackers-before-consent', title, 3, 'pass', `Real browser load: ${b.requests} requests, none to trackers, no tracker cookies before interaction.`, basis, ''));
    } else {
      const ungated = htmlTrackers.filter((t) => !t.gated);
      const incomplete = ev.scriptsIncomplete;
      if (!htmlTrackers.length && !inv.dynamicTrackers.length && incomplete) out.push(check('C-07', 'trackers-before-consent', title, 3, 'manual', `No trackers in the page, but ${incomplete}, so trackers injected by JavaScript cannot be ruled out. Run with --browser.`, basis, ''));
      else if (!htmlTrackers.length && !inv.dynamicTrackers.length) out.push(check('C-07', 'trackers-before-consent', title, 3, 'pass', `No tracker scripts in the page or its ${ev.scripts.filter((s) => s.body).length} first-party scripts.`, basis, ''));
      else if (!htmlTrackers.length) out.push(check('C-07', 'trackers-before-consent', title, 3, 'manual', `${inv.dynamicTrackers.join(', ')} is injected by the site's JavaScript${bannerKnown ? ' and a consent banner exists' : ''}${inv.consentModeDenied ? '; Google Consent Mode defaults to denied' : ''}. Confirm with --browser that nothing loads before consent.`, basis, ''));
      else if (!ungated.length) out.push(check('C-07', 'trackers-before-consent', title, 3, 'pass', `${htmlTrackers.length} tracker(s), all consent-gated in the markup.`, basis, ''));
      else if (!bannerLikely && spa) out.push(check('C-07', 'trackers-before-consent', title, 3, 'manual', `Not gated in the markup: ${uniq(ungated.map((t) => t.name)).join(', ')}. The page is rendered by JavaScript, which may also render a consent banner that blocks them: run with --browser.`, basis, 'Load these only after opt-in.'));
      else if (!bannerLikely) out.push(check('C-07', 'trackers-before-consent', title, 3, 'fail', `Loaded directly with no consent banner: ${ungated.map((t) => t.name).join(', ')}.`, basis, 'Load these only after opt-in.'));
      else out.push(check('C-07', 'trackers-before-consent', title, 3, 'partial', `Not gated in the markup: ${ungated.map((t) => t.name).join(', ')}${inv.consentModeDenied ? ' (Consent Mode default denied found)' : ''}. The banner may block them at runtime: run with --browser.`, basis, 'Gate these scripts until consent (type="text/plain" with a category, or CMP auto-blocking).'));
    }
  }

  // C-08 tracking cookies
  {
    const cookieSource = b ? b.trackerCookies : inv.trackerCookies;
    const title = 'No tracking cookies set before consent';
    if (cookieSource.length) out.push(check('C-08', 'tracking-cookies-first-response', title, 3, 'fail', `Set before consent: ${uniq(cookieSource.map((c) => c.name)).join(', ')}.`, 'ePrivacy Directive art. 5(3)', 'Set analytics/advertising cookies only after opt-in.'));
    // Without a browser only Set-Cookie headers are visible; with trackers or client rendering, JavaScript may still set cookies.
    else if (!b && (nonEssential || spa)) out.push(check('C-08', 'tracking-cookies-first-response', title, 3, 'manual', `${inv.firstResponseCookies.length} cookie(s) in the HTTP response, none used for tracking; the page ${spa ? 'is rendered by JavaScript' : 'loads trackers or embeds'}, which can set cookies from JavaScript. Run with --browser to verify.`, 'ePrivacy Directive art. 5(3)', ''));
    else out.push(check('C-08', 'tracking-cookies-first-response', title, 3, 'pass', b ? `Browser cookie jar after load: ${b.cookies.length} cookie(s), none used for tracking.` : `${inv.firstResponseCookies.length} cookie(s) in the HTTP response, none used for tracking (cookies set by JavaScript need --browser).`, 'ePrivacy Directive art. 5(3)', ''));
  }

  // C-09 cookie information
  {
    const title = 'Cookie information is available and accurate';
    const usesCookies = nonEssential || inv.firstResponseCookies.length || inv.dynamicTrackers.length;
    if (!usesCookies) out.push(check('C-09', 'cookie-info', title, 1, 'na', 'No cookies or trackers detected.', 'ePrivacy Directive art. 5(3)', ''));
    else if (unsupportedLang(privacyLang)) out.push(check('C-09', 'cookie-info', title, 1, 'manual', langNote(privacyLang, 'site'), 'ePrivacy Directive art. 5(3); CJEU C-673/17 Planet49', 'Check that the cookie information gives the purposes, the third parties with access and the lifetime of each cookie or category.'));
    else {
      const hasInfo = pages.cookies || /cookie/i.test(privacyText);
      const anon = (inv.dynamicTrackers.concat(htmlTrackers.map((t) => t.name)).some((n) => /Google/.test(n)) && allText.match(ANON_GA)) || null;
      const issues = [];
      if (!hasInfo) issues.push('no cookie policy or cookie section found');
      if (!/_ga\b|_gid|lifetime|okres ważności|czas przechowywania|gültigkeit|durée de vie|duración/i.test(`${privacyText} ${textOfPage(pages.cookies)}`)) issues.push('no list of cookies with provider, purpose and lifetime');
      if (anon) issues.push(`Google Analytics described as "${truncate(anon[0], 40)}" although GA4 uses pseudonymous identifiers`);
      out.push(issues.length ? check('C-09', 'cookie-info', title, 1, 'partial', `${cap(issues.join('; '))}.`, 'ePrivacy Directive art. 5(3): clear and comprehensive information; CJEU C-673/17 Planet49 (lifetime and third-party access); GDPR art. 5(1)(a)', 'Give the purposes, the third parties with access and the lifetime of each cookie or category, and describe analytics accurately. A table naming every cookie is good practice.') : check('C-09', 'cookie-info', title, 1, 'pass', 'Cookie information found.', 'ePrivacy Directive art. 5(3)', ''));
    }
  }

  // C-10 embeds. Google Fonts are not an EU-wide rule (one German regional court ruling, questions pending at the
  // CJEU): they are reported as a note here and as a national risk in the German module (DE-07).
  {
    const title = 'Third-party embeds wait for consent';
    const basis = 'GDPR art. 6(1); ePrivacy Directive art. 5(3); CJEU C-40/17 Fashion ID';
    const liveEmbeds = inv.embeds.filter((e) => !e.deferred);
    const fonts = inv.googleFonts ? ' Note: Google Fonts are loaded from Google\'s servers, which receive visitor IP addresses. There is no EU-wide rule against this; it is a litigation risk in Germany (see DE-07). Self-hosting the fonts removes it.' : '';
    out.push(
      liveEmbeds.length
        ? check('C-10', 'embeds-before-consent', title, 2, 'partial', `${uniq(liveEmbeds.map((e) => e.name)).join(', ')} embedded without click-to-load.${fonts}`, basis, 'Use click-to-load placeholders for maps and videos so they load only after consent.')
        : spa && !b
          ? check('C-10', 'embeds-before-consent', title, 2, 'manual', `No eager embeds in the HTML, but the page is rendered by JavaScript. Run with --browser to verify.${fonts}`, basis, '')
          : check('C-10', 'embeds-before-consent', title, 2, 'pass', `No eager third-party embeds.${fonts}`, basis, '')
    );
  }

  // C-11 terms
  {
    // EU law requires terms for contracts concluded online (shops, sign-ups); a brochure company site has no EU duty,
    // although national law can add one (Poland: art. 8 UŚUDE even for a contact form, checked by PL-01).
    const title = 'Terms of service published';
    const basis = 'Directive 2000/31/EC art. 10(1), 10(3) (contracts concluded online); Directive 2011/83/EU art. 6(1), 8 (B2C distance contracts)';
    const terms = pages.terms || ev.linksByKind?.terms?.[0];
    const isShop = types.includes('shop');
    const isApp = types.includes('saas');
    const termsBroken = pages.terms && !pages.terms.sameAs && pages.terms.status && pages.terms.status !== 200;
    const tp = pages.terms && !pages.terms.sameAs ? pages.terms : null;
    const termsDraft = tp ? draftSnippet(textOfPage(tp)) : null;
    const termsFaults = tp ? [tp.download && `it is sent as ${tp.download.split(';')[0]}, so browsers download a file instead of showing the page`, tp.garbled && `its text has a broken character encoding (${tp.garbled} garbled sequences such as "${tp.garbledSample}")`, termsDraft && `they say they are not final ("${termsDraft}")`].filter(Boolean) : [];
    out.push(
      termsBroken
        ? check('C-11', 'terms-linked', title, 2, 'partial', `Terms link ${truncate(pages.terms.url, 70)} returned HTTP ${pages.terms.status}.`, basis, 'Fix the terms link or the page.')
        : termsFaults.length
          ? check('C-11', 'terms-linked', title, 2, 'partial', `Terms found at ${truncate(tp.url, 70)}, but ${termsFaults.join(', and ')}.`, basis, `${tp.download ? 'Serve the page as Content-Type: text/html; charset=utf-8. ' : ''}${tp.garbled ? 'Convert the text back to correct UTF-8 (re-saving the garbled file keeps the garbled characters). ' : ''}${termsDraft ? 'Publish the final terms before taking orders or sign-ups.' : ''}`.trim())
        : terms
          ? check('C-11', 'terms-linked', title, 2, 'pass', `Terms link found (${truncate(terms.url || terms.href, 70)}).`, basis, '')
          : !isShop && !isApp
            ? check('C-11', 'terms-linked', title, 2, 'na', `No terms link found. EU law requires terms only where contracts are concluded online (shops, sign-ups)${(jurisdictions?.list || []).some((j) => j.code === 'PL') ? '; Polish law still requires them for any e-service (art. 8 UŚUDE, checked by PL-01)' : '; national law may add a duty'}.`, basis, '')
            : otherLang
              ? check('C-11', 'terms-linked', title, 2, 'manual', `No terms link recognised. ${langNote(lang, 'site')}`, basis, 'Make sure terms are linked in the footer and before ordering or sign-up.')
              : check('C-11', 'terms-linked', title, 2, isShop ? 'fail' : 'partial', isShop ? 'Shop features detected but no terms link.' : 'Sign-up or subscription features detected but no terms link.', basis, 'Publish terms and link them in the footer and before ordering or sign-up, in a form the customer can save.')
    );
  }

  // C-12 reviews
  {
    const title = 'Reviews and testimonials: genuine and verification stated';
    const basis = 'Directive 2005/29/EC art. 7(6) and Annex I points 23b-23c (Omnibus)';
    const m = allText.match(REVIEWS) || bundleText.match(REVIEWS);
    if (!m) out.push(check('C-12', 'reviews', title, 2, 'na', 'No reviews or testimonials found.', basis, ''));
    else {
      const hay = `${allText}\n${bundleText}`;
      const idx = hay.search(REVIEWS);
      const near = hay.slice(Math.max(0, idx - 3000), idx + 3000);
      const placeholder = near.match(PLACEHOLDER_NEAR_REVIEWS) || bundleText.match(new RegExp(`(opinie|testimonials?|reviews?)[^\\n]{0,60}(${PLACEHOLDER_NEAR_REVIEWS.source})`, 'iu'));
      const verified = REVIEW_VERIFIED.test(hay);
      if (placeholder) out.push(check('C-12', 'reviews', title, 2, 'partial', `Testimonials are shown and the site code labels review content as placeholder ("${truncate(placeholder[0], 50)}"). Verify every testimonial is genuine: invented reviews presented as real are banned.`, basis, 'Show only testimonials you can document (client consent and source), remove placeholder content and state how reviews are verified.'));
      else if (!verified) out.push(check('C-12', 'reviews', title, 2, 'partial', `Reviews/testimonials section found ("${m[0]}") without a statement on whether and how they are verified.`, basis, 'State next to the reviews whether and how you check that they come from real clients.'));
      else out.push(check('C-12', 'reviews', title, 2, 'pass', 'Reviews shown with a verification statement.', basis, ''));
    }
  }

  // C-13 AI disclosure
  {
    const title = 'AI chatbot tells users they are talking to AI';
    const basis = 'Regulation (EU) 2024/1689 (AI Act) art. 50(1), 50(5), applies from 2 Aug 2026; the duty is on the provider of the AI system, so a site using a vendor\'s chat should check that the vendor shows it';
    const chat = tech.filter((t) => t.category === 'Chat').map((t) => t.name);
    const aiWords = /\b(chatbot|ai assistant|asystent ai|ki-assistent|assistant ia|asistente ia)\b/i.test(allText);
    if (!chat.length && !aiWords) out.push(check('C-13', 'ai-disclosure', title, 2, 'na', 'No chat widget or AI assistant detected.', basis, ''));
    else if (AI_DISCLOSURE.test(allText)) out.push(check('C-13', 'ai-disclosure', title, 2, 'pass', 'AI disclosure wording found.', basis, ''));
    else out.push(check('C-13', 'ai-disclosure', title, 2, 'manual', `${chat.length ? `Chat widget detected (${chat.join(', ')})` : 'AI assistant mentioned'}; if it answers with AI, it must say so.`, basis, 'Show a clear notice in the chat window that the user is talking to an AI system.'));
  }

  // C-14 accessibility basics. A legal duty for consumer e-commerce and other EAA services (micro-enterprises
  // excepted) and for the public sector; for other sites it is good practice: shown, but no weight and no penalty.
  {
    const a11y = [];
    if (!ev.html.lang) a11y.push('no <html lang>');
    if (ev.html.images.missingAlt) a11y.push(`${ev.html.images.missingAlt}/${ev.html.images.total} images without alt`);
    if (ev.html.inputs.unlabeled) a11y.push(`${ev.html.inputs.unlabeled} form field(s) without a label`);
    if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(ev.html.metas.viewport || '')) a11y.push('zoom disabled in viewport meta');
    const inScope = types.includes('shop');
    const weight = inScope ? 1 : 0;
    const basis = inScope
      ? 'European Accessibility Act (Directive (EU) 2019/882) art. 4, 13 and Annex I, for consumer e-commerce from 28 Jun 2025 (micro-enterprises providing services are exempt); WCAG 2.1 AA as the reference'
      : 'Good practice, not a legal requirement for this site: WCAG 2.1 AA. A legal duty applies to consumer e-commerce and other EAA services (Directive (EU) 2019/882) and to the public sector (Directive (EU) 2016/2102)';
    out.push(
      a11y.length
        ? check('C-14', 'a11y-basics', 'Accessibility basics', weight, 'partial', `${inScope ? '' : 'Recommended (not a legal requirement for this site). '}${a11y.join('; ')}.`, basis, 'Fix the listed items; a full WCAG audit needs manual testing.')
        : spa && !b
          ? check('C-14', 'a11y-basics', 'Accessibility basics', weight, 'manual', 'The HTML shell has lang set and no unlabelled images or fields, but the content is rendered by JavaScript and was not inspected. Run with --browser or test manually.', basis, '')
          : check('C-14', 'a11y-basics', 'Accessibility basics', weight, 'pass', 'lang set, images have alt text, fields labelled, zoom allowed.', basis, '')
    );
  }

  // An operator clearly established outside the EU/EEA (a US Inc. with a US address, no EU country signal) is bound by
  // the GDPR and ePrivacy rules only where it targets people in the EU (GDPR art. 3(2)). The scan cannot tell, so a
  // GDPR or cookie failure is PARTIAL with that condition stated, not a FAIL.
  const away = outsideEu(jurisdictions);
  if (away) {
    for (const c of out) {
      // C-01 cites the e-Commerce Directive, which binds providers established in the EEA.
      if (c.status !== 'fail' || !['C-01', 'C-02', 'C-03', 'C-04', 'C-06', 'C-07'].includes(c.id)) continue;
      c.status = 'partial';
      c.evidence += c.id === 'C-01' ? ` The operator looks established ${away.confidence === 'low' ? `outside the EU (weak signals: ${away.name})` : `in ${away.name}`}: the e-Commerce Directive binds providers established in the EEA, so its own country's disclosure rules apply.` : ` ${outsideEuNote(away)}`;
    }
  }
  return { checks: out, inventory: inv };
}
