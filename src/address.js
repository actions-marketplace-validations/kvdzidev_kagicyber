/**
 * Find the operator's geographic address in page text. Not a parser: it collects street-like and postcode-like
 * candidates and returns the best one, preferring a street with a postcode and town next to it.
 *
 * The patterns are case-sensitive on purpose: a capital letter is what tells "Via Roma 10" and "via pgvector" apart,
 * or "10115 Berlin" and "12345 users". Keywords are matched in both initial cases.
 */

const B = '(?<![\\p{L}\\d])';
const E = '(?![\\p{L}\\d])';
// Before a postcode: not part of a phone number or a decimal ("05332/56212", "+49 30.12345").
const PB = '(?<![\\p{L}\\d/.+-])';
const LU = '\\p{Lu}';
const LL = '\\p{Ll}';
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/** "via" -> "[vV]ia": the keyword in lower or upper initial case, without making the rest of the pattern ignore case. */
const either = (w) => w.replace(/^\p{L}/u, (c) => `[${c.toLowerCase()}${c.toUpperCase()}]`);
const words = (list) => list.map((w) => either(esc(w))).join('|');

// Street keyword before the name: "ul. Prosta 1", "Rue de Rivoli 5", "Calea Dorobanților nr. 43", "Av. Paulista 925".
const PREFIX = words([
  'rue', 'avenue', 'av.', 'avda.', 'avenida', 'bd', 'boulevard', 'via', 'viale', 'piazza', 'corso', 'largo', 'calle', 'c/', 'carrer', 'paseo',
  'plaza', 'rua', 'praça', 'travessa', 'alameda', 'estrada', 'calea', 'strada', 'str.', 'bulevardul', 'bd.', 'șoseaua', 'soseaua', 'splaiul',
  'aleea', 'piața', 'piata', 'chaussée', 'chemin', 'route', 'place', 'quai', 'allée', 'impasse', 'odos', 'οδός', 'λεωφόρος',
]);
// Polish street keywords: street names after them may be written in lower case ("ul. prosta 1").
const PL_PREFIX = words(['ul.', 'ulica', 'al.', 'aleja', 'aleje', 'pl.', 'plac', 'os.', 'osiedle']);
// Street word at the end of a compound name: "Hauptstraße 5", "Haslehøjvej 1A", "Östra Ågatan 11", "Keizersgracht 123".
const SUFFIX = [
  'straße', 'strasse', 'str.', 'gasse', 'weg', 'platz', 'allee', 'ring', 'damm', 'ufer', 'markt', 'straat', 'gracht', 'laan', 'plein', 'kade', 'singel',
  'vej', 'gade', 'stræde', 'gatan', 'gata', 'vägen', 'väg', 'gränd', 'torget', 'vegen', 'veien', 'veg', 'vei', 'gaten', 'gata', 'katu', 'tie', 'kuja',
  'polku', 'tänav', 'tn.', 'mnt.', 'iela', 'gatvė', 'utca', 'út', 'ulice', 'třída', 'náměstí', 'cesta', 'ulica', 'ulitsa',
  // Hyphenated names keep the capital: "Werner-Otto-Straße 1-7".
  '-Straße', '-Strasse', '-Str.', '-Weg', '-Platz', '-Allee', '-Ring', '-Gasse', '-Damm', '-Ufer', '-Markt',
].map(esc).join('|');
// Street word after a number in English and French addresses: "12 Main Street", "1600 Amphitheatre Parkway".
const AFTER_NUMBER = words([
  'street', 'st.', 'road', 'rd.', 'avenue', 'ave.', 'lane', 'drive', 'way', 'parkway', 'place', 'square', 'court', 'boulevard', 'blvd.', 'highway',
  'terrace', 'crescent', 'close', 'row', 'rue', 'avenue', 'boulevard', 'chemin', 'route', 'allée', 'ave', 'blvd', 'rd', 'st',
]);
const NAME = `${LU}[\\p{L}.'’-]*(?:\\s+(?:${LU}[\\p{L}.'’-]*|de|del|della|di|da|do|dos|das|du|des|la|le|van|von|der|den|y|e|i)){0,4}`;

const STREET = [
  `${B}(?:${PREFIX})\\s+${NAME},?\\s+(?:nr\\.?\\s*|n[º°o]\\.?\\s*)?\\d{1,4}[a-zA-Z]?${E}`,
  `${B}(?:${PL_PREFIX})\\s*\\p{L}[\\p{L}.'’ -]{1,40}?\\s\\d{1,4}[a-zA-Z]?(?:\\/\\d{1,4})?${E}`,
  `${B}(?:${LU}\\p{Ll}+\\s)?${LU}[\\p{L}-]{0,30}(?:${SUFFIX})\\s?\\d{1,4}[a-zA-Z]?${E}`,
  `${B}\\d{1,5}[a-zA-Z]?,?\\s+(?:${LU}${LL}[\\p{L}'.-]*\\s+){0,4}(?:${AFTER_NUMBER})(?![\\p{L}\\d])`,
].map((s) => new RegExp(s, 'gu'));

const TOWN = `${LU}${LL}{2,}`;
const POSTCODE = [
  `${PB}\\d{2}-\\d{3}\\s+${TOWN}`, // PL 00-950 Warszawa
  `${PB}\\d{5},?\\s+${TOWN}`, // DE/FR/IT/ES/FI/EE/MX/GR 10115 Berlin, 51005, Tartu
  `${PB}\\d{3}\\s\\d{2},?\\s+${TOWN}`, // SE/CZ/SK/GR 753 22 Uppsala
  `${PB}\\d{4},?\\s+${TOWN}`, // AT/CH/DK/NO/BE/HU/LU/PT-like 8210 Aarhus
  `${PB}\\d{4}-\\d{3},?\\s+${TOWN}`, // PT 1000-001 Lisboa
  `${PB}\\d{4}\\s?[A-Z]{2}\\s+${TOWN}`, // NL 1012 AB Amsterdam
  `${PB}[A-Z]{1,2}\\d[A-Z\\d]?\\s\\d[A-Z]{2}${E}`, // UK LS1 4AF
  `${PB}[A-Z]\\d[A-Z]\\s\\d[A-Z]\\d${E}`, // CA M4S 1Z1
  `,\\s+[A-Z]{2},?\\s+\\d{5}(?:-\\d{4})?${E}`, // US , CA 94404
  `${LU}${LL}{3,},?\\s+(?:NSW|VIC|QLD|WA|SA|TAS|ACT|NT)\\s+\\d{4}${E}`, // AU Sydney NSW 2000 (the town keeps "SA 2003" from counting)
  `${PB}\\d{5}-\\d{3}${E}`, // BR CEP 01310-100
  `${PB}(?:A|D|CH|FL|L|B|F|I|NL|DK|S|N|FIN|E|P|CZ|SK|SLO|H)\\s?[-–]\\s?\\d{4,5}\\s+${TOWN}`, // old country prefix A-6300 Wörgl, D-10115 Berlin
  `${PB}(?:Singapore|SINGAPORE)\\s+\\d{6}${E}`, // SG Singapore 248649
  `${PB}${TOWN}\\s?[-–]?\\s?\\d{3}\\s?\\d{3}${E}`, // IN Mumbai 400 020
  '〒\\s?\\d{3}-\\d{4}', // JP 〒104-0031
  '(?:東京都|北海道|大阪府|京都府|\\p{Script=Han}{2,3}県)\\p{Script=Han}{1,6}[市区町村]', // JP prefecture + city
].map((s) => new RegExp(s, 'gu'));

/** Words that follow a number but are not a town: "21100 Tel", "69406 Qualifying", "2026 Copyright". */
const NOT_TOWN = /^(Tel|Telefon|Telephone|Phone|Fax|Mobile|Mob|Email|Mail|Copyright|All|Alle|Tous|Todos|Tutti|Users|Customers|Clients|Reviews|Followers|Likes|Views|Members|Projects|Qualifying|Registered|Since|Seit|Est|Founded|Hours|Open|Opening|Mon|Tue|Wed|Thu|Fri|Sat|Sun|January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Total|Price|Items|Products|Euro|Euros|Dollars|Points|Stars|Sterne|Bewertungen|Kunden|Mitarbeiter|Employees|Years|Jahre|Lat|Lon|Version|Update|Updated|Page|Seite|Google|Facebook|Instagram|Whatsapp|WhatsApp|Get|Call|Our|The|And|For|New|Free|Best|Top|More|View|See|Read|Your|Buy|Shop|Order|Book|Contact|Visit|Learn|Find|Join|Sign|Download|Click|Follow|Share|Send|Nvidia|Intel|Apple|Samsung|Sony|Series|Pro|Max|Plus|Ultra|Edition|Model|Size|Pack|Set|Kit|Euro|Ref|Law|Act|Bookings|Booking|Reservations|Tickets|Guests|Rooms|Nights)\b/;
/** A number labelled as something else just before: "GDC 69406", "Tel. 8210 ...", "Reg. nr 51005". */
const LABELLED = /(?:\b(?:no|nr|nº|gdc|id|reg|ref|number|nummer|numer|tel|tlf|phone|fax|mob|isbn|vat|nip|krs|regon|cvr|org|kvk|iban|bic|account|konto|order|invoice|faktura|ticket|code|kod|pin|sms|ext)\.?|#|:)\s*$/i;
/** Names after a street keyword that are not streets: "Via Google 7" (a review credit), "Via Email 24". */
const NOT_STREET = /^(?:\S+\s+)?(?:Google|Facebook|Instagram|Email|E-mail|WhatsApp|Whatsapp|Booking|Tripadvisor|TripAdvisor|Trustpilot|Yelp|Phone|Telefon)\b/;

/** Words that end like a street suffix (Finnish "-tie", German "-ring") but are not streets: "Money-Back-Garantie 3", "Spring 2025". */
const NOT_STREET_WORD = /(?:garantie|partie|sortie|batterie|kategorie|strategie|technologie|therapie|energie|melodie|lotterie|spring|string|offspring|herring|catering)\s?\d/i;

const ADDRESS_LABEL = /(address|adresse|adres|anschrift|dirección|direccion|domicilio|indirizzo|endereço|morada|adress|osoite|aadress|adresa|διεύθυνση|sede|siedziba|located at|find us)\s*:?[^.:]{0,40}$/i;

/**
 * A privacy policy gives the supervisory authority's address for complaints ("Datenschutzbehörde, Hohenstaufengasse
 * 3, 1010 Wien"; "Prezes UODO, ul. Stawki 2, 00-193 Warszawa"): that is not the operator's address.
 */
const AUTHORITY = /(datenschutzbehörde|aufsichtsbehörde|datenschutzbeauftragte[nr]? (des|der) (bundes|landes)|landesbeauftragte|bundesbeauftragte|edöb|supervisory authority|data protection (authority|commission|commissioner)|information commissioner|\bico\b|uodo|urzędu ochrony danych|organ nadzorczy|cnil|commission nationale de l'informatique|garante (per la protezione|privacy)|\baepd\b|agencia española de protección|autoriteit persoonsgegevens|gegevensbeschermingsautoriteit|autorité de protection des données|datatilsynet|integritetsskyddsmyndigheten|imy\b|tietosuojavaltuutetun|andmekaitse inspektsioon|úřad pro ochranu osobních údajů|úrad na ochranu osobných údajov|\bcnpd\b|anspdcp|hellenic data protection|αρχή προστασίας|naih|nemzeti adatvédelmi|selbstkontrolle|jugendschutzbeauftragte|schlichtungsstelle|streitbeilegung|ombudsman|médiateur de la consommation|consumer mediator)/i;

/** US and global vendors whose addresses privacy policies list ("Google LLC, 1600 Amphitheatre Parkway"). */
const VENDOR_NAMES = /google|alphabet|youtube|meta platforms|facebook|instagram|whatsapp|adobe|microsoft|linkedin|amazon|aws|apple|cloudflare|stripe|paypal|hubspot|mailchimp|intuit|salesforce|slack|shopify|twitter|x corp|tiktok|vimeo|zoom|calendly|typeform|wix|squarespace|godaddy|automattic|wordpress|hotjar|segment|twilio|sendgrid|zendesk|intercom|dropbox|atlassian|github|openai|anthropic|oracle|akamai|fastly|digitalocean|heroku|netlify|vercel|yahoo|pinterest|snap inc|reddit|spotify|mixpanel|amplitude|klaviyo|squareup|square, inc|doubleclick|trustpilot|yelp|opentable|resy|toast/i;
export const VENDOR = new RegExp(`(?<![\\p{L}])(?:${VENDOR_NAMES.source})(?![\\p{L}])`, 'iu');
const VENDOR_ALL = new RegExp(VENDOR.source, 'giu');
/** A vendor is named in the text, other than the audited site itself (stripe.com's own address is Stripe's). */
export const vendorNamed = (text, host = '') => [...String(text).matchAll(VENDOR_ALL)].some((m) => !String(host).toLowerCase().includes(m[0].toLowerCase()));

function collect(text, host = '') {
  const found = [];
  // A vendor named just before the address, unless the audited site is that vendor.
  const vendor = (i) => vendorNamed(text.slice(Math.max(0, i - 100), i), host);
  const official = (i) => AUTHORITY.test(text.slice(Math.max(0, i - 160), i)) || vendor(i);
  for (const re of STREET) {
    for (const m of text.matchAll(re)) {
      if (NOT_STREET.test(m[0].replace(/^\S+\s+/, '')) || NOT_STREET_WORD.test(m[0])) continue;
      if (official(m.index)) continue;
      found.push({ kind: 'street', s: m[0], i: m.index });
      if (found.length > 400) return found;
    }
  }
  for (const re of POSTCODE) {
    for (const m of text.matchAll(re)) {
      const s = m[0].replace(/^,\s+/, '');
      const i = m.index + (m[0].length - s.length);
      const town = s.match(/\p{L}{2,}$/u)?.[0] || '';
      if (NOT_TOWN.test(town)) continue;
      if (LABELLED.test(text.slice(Math.max(0, i - 14), i))) continue;
      if (official(i)) continue;
      found.push({ kind: 'postcode', s, i, year: /^(19|20)\d{2},?\s/.test(s) });
      if (found.length > 400) return found;
    }
  }
  return found;
}

/**
 * The best address in the text, as a match-like array (`[0]` is the text, `.index` its position), or null.
 * A street with a postcode within 120 characters scores highest; a lone 4-digit "postcode" that is a year
 * ("2026 Berlin") needs a street next to it. With strict, every candidate does.
 */
export function findAddress(text, { strict = false, host = '' } = {}) {
  const t = String(text || '');
  const cands = collect(t, host);
  if (!cands.length) return null;
  let best = null;
  for (const c of cands) {
    const near = cands.find((o) => o.kind !== c.kind && Math.abs(o.i - c.i) <= 120);
    // A lone 4-digit number before a short word is too often a year or a model ("5357 Get"): a town needs 4 letters.
    if (!near && c.kind === 'postcode' && /^\d{4}\s/.test(c.s) && (c.s.match(/\p{L}+$/u)?.[0] || '').length < 4) continue;
    // With `strict`, a lone candidate needs an address label just before it ("Address:", "Adresse", "Dirección").
    if ((c.year || strict) && !near && !(strict && ADDRESS_LABEL.test(t.slice(Math.max(0, c.i - 60), c.i)))) continue;
    const score = 2 + (near ? 3 : 0) + (c.kind === 'street' ? 0.5 : 0);
    if (!best || score > best.score) best = { ...c, near, score };
  }
  if (!best) return null;
  let { s, i } = best;
  if (best.near) {
    const a = Math.min(best.i, best.near.i);
    const b = Math.max(best.i + best.s.length, best.near.i + best.near.s.length);
    s = t.slice(a, b).replace(/\s+/g, ' ').trim();
    i = a;
  }
  return Object.assign([s], { index: i });
}
