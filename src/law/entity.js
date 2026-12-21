/**
 * Who runs the site, as far as its own texts say: the operator's legal form (company in a register, sole trader or
 * unknown). A site names many companies (payment operators, couriers, hosting, shop software); only a form written
 * next to an operator marker ("the seller is", "©", a NIP or KRS right after it) counts as the operator's.
 */

/** Legal forms. krs: entered in the Polish KRS; capital: must state its share capital (art. 206 / 374 KSH). */
export const FORMS = [
  { name: 'sp. z o.o.', re: /\bsp\.?\s?z\s?o\.?\s?o\b\.?|spółk\p{L}* z ograniczoną odpowiedzialnością/iu, pl: true, krs: true, capital: true },
  { name: 'prosta spółka akcyjna', re: /prost\p{L}* spółk\p{L}* akcyjn\p{L}*|(?<![A-Za-z.])P\.S\.A\.(?![A-Za-z])/u, pl: true, krs: true, capital: false },
  // "Spółka Akcyjna" and "SPÓŁKA AKCYJNA" in headers; a bare "SA" only right before the company data ("PZU SA z siedzibą").
  { name: 'S.A.', re: /(?<![Pp]rost\p{L}* )(?:[Ss]półk\p{L}*|SPÓŁK\p{L}*) (?:[Aa]kcyjn\p{L}*|AKCYJN\p{L}*)|(?<![A-Za-z.])S\.A\.(?![A-Za-z])|(?<![\p{L}.])SA(?=,?\s+(?:z siedzibą|KRS|NIP|REGON|ul\.))/u, pl: true, krs: true, capital: true },
  // A limited partnership (sp.k., art. 102-124 KSH) is not a S.K.A. (art. 125-150): only the S.K.A. must give company
  // data on its website (art. 127 § 5) under the art. 595 KSH fine.
  { name: 'S.K.A.', re: /\bS\.K\.A\.|spółk\p{L}* komandytowo-akcyjn\p{L}*/iu, pl: true, krs: true },
  { name: 'sp.k.', re: /\bsp\.\s?k\.|spółk\p{L}* komandytow(?!o-)\p{L}*/iu, pl: true, krs: true },
  { name: 'sp.j.', re: /\bsp\.\s?j\.|spółk\p{L}* jawn\p{L}*/iu, pl: true, krs: true },
  { name: 'spółka partnerska', re: /spółk\p{L}* partnersk\p{L}*|\bsp\.\s?p\./iu, pl: true, krs: true },
  { name: 'fundacja / stowarzyszenie', re: /\bfundacj[aię]\b|\bstowarzyszeni[ea]\b/iu, pl: true, krs: true },
  // Whole words only: "\b" ends a word at a non-ASCII letter, so "USĹUG" (a garbled "USŁUG") would hold "UG".
  { name: 'GmbH / AG / UG', re: /(?<![\p{L}\d])(GmbH|AG|UG)(?![\p{L}\d])/u },
  { name: 'SARL / SAS', re: /(?<![\p{L}\d])(SARL|SAS|SASU|EURL)(?![\p{L}\d])/u },
  { name: 'S.r.l. / S.p.A.', re: /\bS\.r\.l\.|\bS\.p\.A\./u },
  { name: 'S.L.', re: /\bS\.L\.U?(?![\p{L}])/u },
  { name: 'B.V. / N.V.', re: /\b[BN]\.V\.(?![\p{L}])/u },
  // Belgian and Dutch forms written without dots, the Belgian and Romanian SRL: "Bakkerij Marc BV", "Budusan S.R.L.".
  { name: 'BV / NV / SRL', re: /(?<=\p{L} )(BV|NV|BVBA|VOF|CommV|SRL|S\.R\.L\.|SPRL|S\.P\.R\.L\.|S\.C\.)(?![\p{L}])/u },
  { name: 'Ltd / LLC / Inc.', re: /\bLtd\b|\bLTD\b|\bLimited\b|\bLLC\b|\bInc\.|\bINC\./u },
  { name: 's.r.o. / a.s.', re: /\bs\.r\.o\.|(?<![A-Za-z.])a\.s\.(?![A-Za-z.])/u },
  // Bare "AS" (Norway, Estonia) is left out: "AS IS" and "SUCH AS" in upper-case disclaimers would match.
  { name: 'AB / Oy / ApS / A/S', re: /(?<=\p{L} )(AB|Oyj?|ApS|A\/S)(?![\p{L}\d])/u },
  { name: 'ЕООД / ООД / АД', re: /(?<![\p{L}])(ЕООД|ООД|ЕАД|АД)(?![\p{L}])/u },
  { name: 'Α.Ε. / Ι.Κ.Ε. / Ε.Π.Ε.', re: /(?<![\p{L}])(Α\.Ε\.|Ι\.Κ\.Ε\.|Ε\.Π\.Ε\.|ΑΕ|ΙΚΕ|ΕΠΕ)(?![\p{L}])/u },
  { name: 'd.o.o. / d.d.', re: /\bd\.o\.o\.|(?<![A-Za-z.])d\.d\.(?![A-Za-z.])/u },
  { name: 'OÜ / UAB / SIA', re: /(?<![\p{L}])(OÜ|UAB|SIA)(?![\p{L}])/u },
];

/** Service providers a site typically names in its legal texts: their legal form is not the operator's. */
const THIRD_PARTY = /cyber_?folks|home\.pl|nazwa\.pl|\bovh|hostinger|zenbox|\blh\.pl|google|meta platforms|facebook|paypal|\bpayu\b|paypro|przelewy24|blue ?media|autopay|\btpay\b|krajowy integrator|\bimoje\b|polski standard płatności|\bblik\b|dotpay|hotpay|paynow|stripe|klarna|\bing bank|mbank|\bpko\b|santander|pekao|alior|millennium|inpost|\bdpd\b|\bdhl\b|\bgls\b|\bups\b|fedex|poczta polska|orlen|furgonetka|apaczka|sendit|allegro|shoper|idosell|sky-?shop|comarch|baselinker|smsapi|freshmail|getresponse|mailchimp|shopify|automattic|cloudflare|amazon|microsoft|apple|tiktok|linkedin|ceneo|opineo|trustmate|trusted ?shops/i;

/** Words that introduce the operator, just before its name. */
const OPERATOR_BEFORE = /(administrator\p{L}*( danych)?( osobowych)?( jest)?|sprzedawc\p{L}*|usługodawc\p{L}*|właściciel\p{L}*( (sklepu|serwisu|strony|firmy))?|wydawc\p{L}*|prowadzon\p{L}* przez|należąc\p{L}* do|©|copyright|\(c\)|operator(em)? (serwisu|sklepu|strony)|anbieter|betreiber|verantwortlich|éditeur|responsable|titular|seller is|operated by|provided by)[^.;\n]{0,60}$/iu;
/** Words that introduce a provider, not the operator. */
const PROVIDER_BEFORE = /(dostawc\p{L}*|operator\p{L}* (płatności|kart|systemu)|przewoźnik\p{L}*|kurier\p{L}*|partner\p{L}*|bank\p{L}*|hosting\p{L}*|oprogramowani\p{L}*|realizowan\p{L}* przez|świadczon\p{L}* przez|za pośrednictwem|obsługiwan\p{L}* przez|podmiot\p{L}* przetwarzając\p{L}*|odbiorc\p{L}*|processor|provider|powered by)[^.;\n]{0,60}$/iu;
/** Company data right after the name: NIP, KRS, registered office or street. */
const OPERATOR_AFTER = /^[^.;\n]{0,40}(\bNIP\b|\bKRS\b|\bREGON\b|z siedzibą|siedziba|\bul\.|kapitał|USt-?Id|Handelsregister|\bHRB\b|\bRCS\b|SIRE[NT]|Companies House|company number|\bCIF\b|\bNIF\b|\bKvK\b|\bBTW\b|P\.?\s?IVA|Partita IVA|\bUID\b|\bCVR\b|ondernemingsnummer|\bIČO\b|registered (office|in|address)|\bVAT\b|\bABN\b|Sitz|siège)/iu;

/** Words a sole trader (no company form) uses about itself. */
// Polish words also name a customer segment ("Firmy i działalność gospodarcza" in a bank's menu): they count only next to a NIP.
const SOLE_TRADER_PL = /działalnoś\p{L}* gospodarcz\p{L}*|jednoosobow\p{L}*|\bCEIDG\b|Centraln\p{L}* Ewidencj\p{L}*|przedsiębiorc\p{L}* wpisan\p{L}*/iu;
const SOLE_TRADER = /Einzelunternehm\p{L}*|\bInhaber(in)?\b|entreprise individuelle|auto-entrepreneur|micro-entrepreneur|sole (trader|proprietor)|autónomo|ditta individuale|impresa individuale|\bOSVČ\b|osoba samostatně výdělečně činná|eenmanszaak|empresário em nome individual|enskild firma|enkeltpersonforetak|enkeltmandsvirksomhed|toiminimi|füüsilisest isikust ettevõtja|\bFIE\b/iu;
const NIP = /\bNIP[:\s]*(PL)?\s?\d{3}-?\d{3}-?\d{2}-?\d{2}\b|\bNIP[:\s]*\d{10}\b/u;

const around = (text, i, n) => text.slice(Math.max(0, i - n), i);
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');

/** The brand label of a host ("ing" for www.ing.pl, "pkobp" for pkobp.pl). */
function brandOf(host) {
  const labels = String(host || '').toLowerCase().replace(/^www\./, '').split('.');
  if (labels.length < 2) return labels[0] || '';
  return labels.length >= 3 && labels.at(-2).length <= 3 ? labels.at(-3) : labels.at(-2);
}

/**
 * @param {string} text  imprint, homepage and legal-page text, the imprint first
 * @param {{host?:string}} [opts]  the audited host: a provider name that is also the site's own name is not skipped
 * @returns {{kind:'company'|'sole-trader'|'unknown', form?:object, evidence:string|null, ignored:string[]}}
 */
export function detectEntity(text, { host = '' } = {}) {
  const ignored = [];
  // The raw text of every third party's name and form, so rules can read the operator's text without them.
  const others = [];
  const known = new Set();
  const brand = norm(brandOf(host));
  // The site's own name ("ING Bank Śląski" on ing.pl, "PKO Bank Polski" on pkobp.pl) is not a provider.
  const own = (s) => brand.length >= 3 && norm(s).includes(brand);
  const isThirdParty = (name) => {
    const m = name.match(THIRD_PARTY);
    if (!m) return false;
    const t = norm(m[0]);
    return !(brand.length >= 3 && (t.includes(brand) || brand.includes(t)));
  };
  // Every form match in text order: the imprint comes first, so its operator wins over a tool's
  // "Betreibergesellschaft" further down in the privacy policy.
  const hits = [];
  for (const form of FORMS) {
    const re = new RegExp(form.re.source, form.re.flags.includes('g') ? form.re.flags : `${form.re.flags}g`);
    for (const m of text.matchAll(re)) {
      hits.push({ form, m });
      if (hits.length > 2000) break;
    }
  }
  hits.sort((a, b) => a.m.index - b.m.index);
  let anyForm = false;
  for (const { form, m } of hits) {
    const before = around(text, m.index, 90);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 80);
    const name = before.slice(-40);
    const snippet = `${before.slice(-50)}${m[0]}${after.slice(0, 30)}`.replace(/\s+/g, ' ').trim();
    const ours = own(name);
    // The last words before the form name the company: once a provider, every mention of it is that provider.
    const key = name.toLowerCase().replace(/[^\p{L}\d ]+/gu, ' ').trim().split(/\s+/).slice(-3).join(' ');
    if (!ours && (isThirdParty(name) || PROVIDER_BEFORE.test(before) || (key && known.has(key)))) {
      if (key) known.add(key);
      if (ignored.length < 3) ignored.push(snippet);
      if (others.length < 50) others.push(text.slice(Math.max(0, m.index - 60), m.index + m[0].length));
      continue;
    }
    anyForm = true;
    if (OPERATOR_BEFORE.test(before) || OPERATOR_AFTER.test(after) || (ours && /[©]|copyright|\(c\)/i.test(before.slice(-60))))
      return { kind: 'company', form, evidence: snippet, ignored, others };
  }
  // A company form the site uses for itself, though not next to an operator marker: not a sole trader either.
  if (anyForm) return { kind: 'unknown', evidence: null, ignored, others };
  const nip = text.match(NIP);
  const sole = text.match(SOLE_TRADER) || (nip && text.match(SOLE_TRADER_PL));
  if (sole) return { kind: 'sole-trader', evidence: sole[0], ignored, others };
  // A NIP with no company form near any operator data: the usual footer of a sole trader.
  if (nip) return { kind: 'sole-trader', evidence: nip[0], ignored, others, fromNip: true };
  return { kind: 'unknown', evidence: null, ignored, others };
}