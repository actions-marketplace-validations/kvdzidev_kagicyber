import { R, link, text, count, signal, lang, absent, inventory, browserReject, manual, legalForm, P } from './dsl.js';
import { PRIVACY_WORDS, PLAIN_EN } from '../util.js';

/** Date the rules below were last checked against the primary sources listed in `source`. */
const CHECKED = '2026-12-07';
/** Verified against a primary source that was opened ([O] in the legal verification of December 2026). */
const ok = (...source) => ({ source, checked: CHECKED });
/** Primary source linked but not yet opened in the verification ([N]): the citation still needs confirmation. */
const unverified = (...source) => ({ source, verify: true });

const S = {
  ecd: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32000L0031',
  companyLaw: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32017L1132',
  c298: 'https://curia.europa.eu/juris/liste.jsf?num=C-298/07',
  crdConsolidated: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02011L0083-20220528',
  crd: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32011L0083',
  gdpr: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng',
  gdprHtml: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32016R0679',
  wp260: 'https://ec.europa.eu/newsroom/article29/items/622227',
  planet49: 'https://curia.europa.eu/juris/liste.jsf?num=C-673/17',
  eprivacy: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02002L0058-20091219',
  edpbBanner: 'https://www.edpb.europa.eu/system/files/2023-01/edpb_20230118_report_cookie_banner_taskforce_en.pdf',
  edpb0223: 'https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf',
  fashionId: 'https://curia.europa.eu/juris/liste.jsf?num=C-40/17',
  breyer: 'https://curia.europa.eu/juris/liste.jsf?num=C-582/14',
  t553: 'https://curia.europa.eu/juris/liste.jsf?num=T-553/23',
  aiAct: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32026R1744',
  ucpdConsolidated: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02005L0029-20220528',
  ucpd: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32005L0029',
  dsa: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32022R2065',
  wad: 'https://eur-lex.europa.eu/eli/dir/2016/2102/oj/eng',
  eaa: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32019L0882',
  rfc9116: 'https://www.rfc-editor.org/rfc/rfc9116',
  cra: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32024R2847',
  nis2: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32022L2555',
  d2673: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023L2673',
  omnibus: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32019L2161',
  ecgt: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32024L0825',
  sgd: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0771',
  odrRepeal: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32024R3228',
  gpsr: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R0988',
  pid: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:31998L0006',
  adr2025: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32025L2647',
  dataAct: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R2854',
  dcd: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32019L0770',
  psd2: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32015L2366',
  ccd2: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023L2225',
  inf261760: 'https://europa.eu/newsroom/ecpc-failover/pdf/inf-26-1760_en.pdf',
  esma796: 'https://eur-lex.europa.eu/eli/dec/2018/796/oj',
  mifir: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32014R0600',
  mica: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1114',
  amld: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32015L0849',
};

/** Directive (EU) 2023/2673 binds traders only in its national wording; many Member States transposed it late. */
const LATE_2673 = 'Directive (EU) 2023/2673 applies through national law. On 30 Jan 2026 the Commission sent letters of formal notice to 21 Member States (BE, BG, CZ, DE, EE, EL, ES, HR, IE, CY, LV, LU, MT, NL, AT, PL, PT, RO, SI, FI, SE); Germany and Austria have transposed it since, Poland has not.';

/**
 * UCPD art. 7(4a) and Annex I point 11a cover a search for products offered by different traders, not every "top 10"
 * article: the rule applies only when the site shows a search and signs of offers from several sellers. Both
 * lookaheads are anchored at the start, so each scans the text once.
 */
const SEARCH = 'search|szukaj|wyszukiw|suche|rechercher|buscar|búsqueda|ricerca|zoeken';
const MULTI_SELLER = 'compare prices|price comparison|porównaj ceny|porównywarka cen|preisvergleich|comparateur de prix|comparador de precios|comparatore di prezzi|prijsvergelijk|marketplace sellers|sellers on (our|the) marketplace|other sellers|more sellers|all sellers|offers from \\d+|sold by (a )?third[- ]party|inni sprzedawcy|pozostali sprzedawcy|oferty od \\d+|w \\d+ sklepach|weitere anbieter|andere händler|autres vendeurs|otros vendedores|altri venditori|andere verkopers';
const MULTI_SELLER_SEARCH = `^(?=[\\s\\S]*?(?:${SEARCH}))(?=[\\s\\S]*?(?:${MULTI_SELLER}))`;

/** Links of common affiliate networks (outbound offer links that earn a commission). */
const AFFILIATE_LINKS = 'amzn\\.to|[?&]tag=[\\w.-]+-2\\d(?![\\w])|awin1\\.com|tradedoubler|webgains|anrdoezrs|dpbolvw|jdoqocy|kqzyfj|tkqlhce|shareasale|partnerize|prf\\.hn|clickbank|skimresources|viglink|convertiser|[?&](aff|affid|aff_id|irclickid)=';

/**
 * Public-sector bodies (Directive (EU) 2016/2102). Host names are not used: every Polish privacy notice links
 * uodo.gov.pl, so a ".gov." link says nothing about the operator.
 */
const PUBLIC_SECTOR = 'biuletyn informacji publicznej|bip\\.[a-z0-9-]+\\.pl|urząd (gminy|miasta|miejski|marszałkowski|wojewódzki)|urzad (gminy|miasta|miejski)|starostwo powiatowe|ministerstwo [a-ząćęłńóśźż]+|official website of the|municipality of|city council|county council|stadtverwaltung|gemeindeverwaltung|gemeindeamt|landratsamt|bundesministerium|landesregierung|hôtel de ville|\\bmairie\\b|ministère de|préfecture de|ayuntamiento de|ministerio de|diputación provincial|comune di|ministero dell|rijksoverheid|câmara municipal|ministério d';

/** The operator says its activity is licensed or supervised (not a GDPR supervisory authority). */
const AUTHORISATION = 'licensed (and regulated )?by|authori[sz]ed and regulated by|authori[sz]ed by the [\\w ]{0,40}(authority|commission|bank|regulator)|regulated by|supervised by|under the supervision of|licencj[aię] (nr|numer)|zezwoleni[ae] (nr|numer|komisji|prezesa|ministra)|pod nadzorem|erlaubnis nach|konzession|agréé par|autoridad (de supervisión|supervisora)|autorizad[ao] por|autorità di vigilanza|autorizzat[ao] da|vergunning van';

/** Regulated professions (E-Commerce Directive art. 5(1)(f)). */
const PROFESSION = 'adwokat|radc(a|y) prawn|notariusz|\\bnotary\\b|attorney at law|solicitor|barrister|rechtsanwalt|steuerberater|wirtschaftsprüfer|doradc(a|y) podatkow|biegł(y|ego) rewident|lekarz (dentysta|specjalista)|gabinet (lekarski|stomatologiczny)|zahnarzt|\\bavocat\\b|expert-comptable|\\babogado\\b|\\bavvocato\\b|commercialista|\\badvocaat\\b|izb(a|y) (lekarsk|adwokack|radców|notarialn)|(rechtsanwalts|ärzte|steuerberater)kammer|chartered accountant|kancelaria (prawna|adwokacka|radcy|notarialna)';

/** A rate or cost figure in credit advertising (CCD2 art. 8(2)): the word "credit" alone does not trigger it. */
const RATE_BEFORE = 'rrso|\\btaeg\\b|\\btae\\b|effektiver jahreszins|sollzins|zinssatz|oprocentowanie|interest rate|taux (débiteur|d\'intérêt|annuel effectif global)|tipo de interés|tasso (di interesse|annuo)|rentevoet|jaarlijks kostenpercentage';
const RATE_FIGURE = `(${RATE_BEFORE})[\\s:=]{0,3}(od |from |ab |à partir de |desde |da |vanaf )?\\d|\\d+([.,]\\d+)?\\s?%\\s?(${RATE_BEFORE}|\\bapr\\b)`;

/** EU horizontal law: extended checklist on top of the 14 core checks (restated rules are folded into the core). */
export const EU = [
  // A1 - operator identification (E-Commerce Directive 2000/31/EC art. 5)
  R('EU-A1a', 'Operator name (for companies also the legal form)', 2, 'Directive 2000/31/EC art. 5(1)(a) (name); Directive (EU) 2017/1132 art. 26 (legal form of companies)',
    // Case-sensitive: "limited edition", "a.s.a.p." or "sas" in prose are not legal forms. Only the operator's own
    // form counts (src/law/entity.js); a sole trader has no form and needs the owner's name instead.
    legalForm('(?c)sp\\.\\s?z\\s?o\\.?\\s?o|[Ss]p\\. z o\\.o\\.|(?<![A-Za-z.])S\\.A\\.(?![A-Za-z])|\\bGmbH\\b|\\bAG\\b|\\bUG\\b|\\bSARL\\b|\\bSAS\\b|\\bS\\.r\\.l\\.|\\bS\\.p\\.A\\.|\\bS\\.L\\.|\\bB\\.V\\.|\\bN\\.V\\.|\\bLtd\\b|\\b(Limited|LIMITED)\\b(?! (edition|time|offer|stock|warranty|liability|to|access|number))|\\bLLC\\b|\\bInc\\.|\\bs\\.r\\.o\\.|(?<![A-Za-z.])a\\.s\\.(?![A-Za-z.])|\\bKft\\.|\\bOÜ\\b|\\bUAB\\b|\\bSIA\\b|\\bApS\\b|\\bA/S\\b|\\bOy\\b(?!-)|\\bOyj\\b|\\bAB\\b|\\bAS\\b(?! IS\\b)|(?<![\\p{L}\\p{N}])(ЕООД|ООД|АД)(?![\\p{L}\\p{N}])|(?<![\\p{L}.])(Α\\.Ε\\.|Ι\\.Κ\\.Ε\\.|Ε\\.Π\\.Ε\\.)|\\bd\\.\\s?o\\.\\s?o\\b|(?<![A-Za-z.])d\\.d\\.(?![A-Za-z])|[Dd]ziałalność gospodarcz|[Jj]ednoosobow|Einzelunternehm|[Ee]ntreprise individuelle|[Aa]uto-entrepreneur'),
    'Give the operator\'s name. Companies: the full legal name including the legal form (e.g. "Example sp. z o.o.", "Example AB", "Example d.o.o."). Sole traders: the owner\'s first and last name with the business name; no legal form is needed.',
    { missing: 'partial', ...ok(S.ecd, S.companyLaw) }),
  R('EU-A1b', 'Geographic address of the operator', 3, 'Directive 2000/31/EC art. 5(1)(b)',
    text('(\\bul\\.|ulica|\\bal\\.|aleja|\\bplac\\b|straße|strasse|\\bstr\\.|\\brue\\b|avenue|\\bvia\\b|calle|street|\\broad\\b|\\bweg\\b|\\blaan\\b|gasse)\\s*[\\p{L}\\d .\'-]{2,40}\\d|\\b\\d{2}-\\d{3}\\s+\\p{L}{3,}'),
    'Publish a full postal address (street, number, postcode, city, country), a P.O. box is not enough.', ok(S.ecd)),
  R('EU-A1c', 'Direct electronic contact (e-mail and a second direct channel)', 3, 'Directive 2000/31/EC art. 5(1)(c); CJEU C-298/07',
    text('[\\w.+-]+@[\\w-]+\\.[\\w.]{2,}'), 'Show an e-mail address and a second rapid, direct channel of communication (telephone or contact form; CJEU C-298/07).', unverified(S.c298)),
  R('EU-A1d', 'Trade register and registration number (if registered)', 2, 'Directive 2000/31/EC art. 5(1)(d), where the provider is entered in a trade or similar public register',
    text([
      '\\bKRS\\b|CEIDG|Handelsregister|\\bHR[AB]\\s?\\d|Amtsgericht|\\bRCS\\b|\\bSIRE[NT]\\b|Registro (delle )?Imprese|\\bREA\\b|Registro Mercantil|\\bKvK\\b|Kamer van Koophandel|Companies House|company (no|number)|registered (in|number)|Firmenbuch|\\bFN\\s?\\d|\\bIČO\\b|\\bCRO\\b|\\bKBO\\b|\\bBCE\\b|cégjegyzék|Handelsregistret|\\bCVR\\b|Y-tunnus|org\\.? ?nr|organisationsnummer|registrikood|reģistrācijas (numurs|nr)|įmonės kodas|ЕИК|ΓΕΜΗ|Γ\\.Ε\\.ΜΗ|\\bOIB\\b|\\bMBS\\b|matična številka',
      // Maltese ("C 12345") and Cypriot ("HE 123456") company numbers: case-sensitive.
      '(?c)(?<![\\p{L}\\p{N}])(HE|ΗΕ) ?\\d{4,6}(?!\\d)|(?<![A-Za-z])C \\d{5}(?!\\d)',
    ]),
    'If the business is entered in a trade or similar public register, name the register (e.g. KRS, Handelsregister, RCS, Bolagsverket) and the registration number.',
    { missing: 'partial', ...ok(S.ecd) }),
  R('EU-A1e', 'VAT identification number', 2, 'Directive 2000/31/EC art. 5(1)(g)',
    // Case-sensitive, and the number must follow within a few characters ("VAT. Opening hours 9" is not a VAT ID).
    text('(?c)(\\bNIP\\b|\\bVAT\\b|USt-?Id(Nr\\.?)?|\\bTVA\\b|\\bIVA\\b|\\bBTW\\b|P\\.?\\s?IVA|\\bUID\\b|\\bDIČ\\b|\\bALV\\b|\\bMOMS\\b|Momsregistreringsnummer|Momsreg(istrerings)?\\.?\\s?nr\\.?|\\bPVN\\b|\\bPVM\\b|\\bKMKR\\b|ДДС|ΑΦΜ|ΦΠΑ|\\bPDV\\b|\\bDDV\\b|\\bCIF\\b|\\bNIF\\b|\\bCVR\\b)( ?(ID|No\\.?|number|nr\\.?|Nr\\.?|reg\\.?|reģ\\.? ?Nr\\.?|mokėtojo kodas|номер|-Nr\\.?))?[\\s:#.-]{0,4}[A-Z]{0,3}\\s?\\d'),
    'Show the VAT ID if the business is VAT-registered.', { missing: 'partial', ...ok(S.ecd) }),
  R('EU-A1f', 'Telephone number for consumers', 1, 'Directive 2011/83/EU art. 6(1)(c), as amended by Directive (EU) 2019/2161',
    text('(\\+\\d{1,3}[\\s-]?)?\\(?\\d{2,4}\\)?[\\s-]?\\d{3}[\\s-]?\\d{2,4}'), 'Shops must give a telephone number in the pre-contract information (it may appear only at checkout).', { applies: 'shop', missing: 'partial', ...ok(S.crdConsolidated) }),
  R('EU-A1g', 'Supervisory authority named where the activity needs an authorisation', 1, 'Directive 2000/31/EC art. 5(1)(e)',
    manual('The site refers to a licence, authorisation or supervision: check that the competent supervisory authority is named.'),
    'Where the activity is subject to an authorisation scheme, name the competent supervisory authority.', { trigger: AUTHORISATION, missing: 'manual', ...ok(S.ecd) }),
  R('EU-A1h', 'Regulated profession: professional body, title and rules', 1, 'Directive 2000/31/EC art. 5(1)(f)',
    manual('The site refers to a regulated profession: check that the professional body, the professional title and the Member State where it was granted, and a reference to the applicable professional rules (with access to them) are given.'),
    'For a regulated profession, name the professional body or institution, the professional title and the Member State where it was granted, and refer to the applicable professional rules with a way to access them.', { trigger: PROFESSION, missing: 'manual', ...ok(S.ecd) }),

  // A2 - privacy notice content (GDPR art. 13)
  R('EU-A2a', 'Privacy notice: controller, purposes and legal bases', 3, 'GDPR art. 13(1)(a), (c), (d)',
    count({ where: 'privacy', groups: [
      ['controller identity', `controller|administrator(em)? (danych|jest)|administratorem|verantwortlich|responsable du traitement|titular|titolare|verwerkingsverantwoordelijke|responsável pelo tratamento|${PRIVACY_WORDS.controller}`],
      ['purposes', `purpose|cel(u|ach|em)? przetwarzania|w celu|zweck|finalit|propósito|finalidad|\\bdoel|finalidade|${PRIVACY_WORDS.purposes}`],
      ['legal basis', `legal bas(is|es)|lawful bas(is|es)|legitimate interests?|podstaw(a|ą|ie|y) (prawn|przetwarzania)|art\\.? ?6|rechtsgrundlage|base (légale|juridique)|base jurídica|base giuridica|rechtsgrond|base legal|${PRIVACY_WORDS.basis}`],
    ] }), 'Name the controller and list each purpose with its legal basis (art. 6 GDPR), including the legitimate interests pursued where art. 6(1)(f) is relied on.', unverified(S.gdpr)),
  R('EU-A2b', 'Privacy notice: recipients and international transfers', 2, 'GDPR art. 13(1)(e); art. 13(1)(f) where applicable',
    // Not expressible yet: the transfers group should be required only when the inventory found non-EEA providers.
    count({ where: 'privacy', min: 2, groups: [
      ['recipients', `recipient|odbiorc|empfänger|destinataire|destinatario|ontvanger|destinatários|processor|podmiot(y|om) przetwarzaj|${PLAIN_EN.recipients}|${PRIVACY_WORDS.recipients}`],
      ['transfers / safeguards', 'third countr|outside the (EEA|EU|European)|państw(a|ach) trzecich|poza (EOG|Europejski|UE)|drittl(a|ä)nd|drittstaat|angemessenheitsbeschluss|standardvertragsklausel|pays tiers|clauses contractuelles types|décision d.adéquation|terceros países|cláusulas contractuales tipo|terceros países|paesi terzi|derde landen|países terceiros|standard contractual|standard data protection clauses|binding corporate rules|transfers? of (your )?personal (data|information)|international (data )?transfers?|\\bSCC|Data Privacy Framework|adequacy'],
    ] }), 'List recipients (incl. processors such as hosting, analytics, form tools). Where data goes outside the EEA (e.g. Google, Meta, US form tools), explain the transfer and the safeguard used.', unverified(S.gdpr)),
  R('EU-A2c', 'Privacy notice: retention periods', 2, 'GDPR art. 13(2)(a)',
    text('retention|retain|stored for|kept for|how long (we|do we|will we) (keep|store|hold)|(keep|store|hold) [^.]{0,60}\\bfor (up to )?\\d+ (years?|months?|days)|przechowyw|przechowuj|okres przechowywania|speicherdauer|aufbewahr|gespeichert|durée de conservation|conserv|plazo de conservación|periodo di conservazione|bewaartermijn|bewaren|prazo de conservação', 'privacy'),
    'State how long each category of data is kept, or the criteria used.', unverified(S.gdpr)),
  R('EU-A2d', 'Privacy notice: data-subject rights and complaint', 3, 'GDPR art. 13(2)(b)-(d); (c) only for processing based on consent',
    count({ where: 'privacy', min: 3, groups: [
      ['right of access', '(right|prawo) (of |to |do )?(access|dostępu)|rights\\W{1,3}(include )?access|access to (your|the) (personal )?data|auskunft|droit d\'accès|derecho de acceso|diritto di accesso|recht op inzage|direito de acesso'],
      ['erasure / portability / objection', 'erasure|be forgotten|portability|\\bobject|usunięci|przenoszeni|sprzeciw|löschung|übertragbarkeit|widerspruch|effacement|portabilité|opposition|supresión|portabilidad|oposición|cancellazione|portabilità|opposizione'],
      ['withdraw consent', 'withdraw (your )?consent|cofnię|wycofa|widerruf|retirer (votre )?consentement|retirar (el|su) consentimiento|revoca|intrekken'],
      ['complaint to supervisory authority', 'supervisory authority|complaint|\\bUODO\\b|Urzęd(u|em) Ochrony Danych|skarg|aufsichtsbehörde|beschwerde|\\bCNIL\\b|réclamation|\\bAEPD\\b|reclamación|\\bGarante\\b|reclamo|Autoriteit Persoonsgegevens|\\bICO\\b'],
    ] }), 'List all rights (access, rectification, erasure, restriction, portability, objection), the right to withdraw consent where processing is based on consent, and the right to complain to the supervisory authority.', unverified(S.gdpr)),
  R('EU-A2e', 'Privacy notice: DPO contact and automated decisions (where applicable)', 1, 'GDPR art. 13(1)(b) where a DPO is designated; art. 13(2)(f) only where decisions under art. 22 are made',
    // Either element passes; neither found is MANUAL, because both duties are conditional.
    text([
      'data protection officer|\\bDPO\\b|inspektor(a)? ochrony danych|\\bIOD\\b|datenschutzbeauftragt|délégué à la protection|delegado de protección|responsabile della protezione|functionaris gegevensbescherming|encarregado',
      'automated decision|profiling|profilowani|zautomatyzowan|automatisierte entscheidung|décision automatisée|profilage|decisiones automatizadas|processo decisionale automatizzato|geautomatiseerde besluit',
    ], 'privacy'),
    'Confirm whether a DPO is designated and whether decisions under art. 22 GDPR are made. If so, give the DPO contact details, and describe the automated decision-making with the logic involved and its consequences.', { missing: 'manual', ...unverified(S.gdpr) }),
  R('EU-A2f', 'Privacy notice in the language of the targeted users', 2, 'GDPR art. 12(1) as interpreted by the Article 29 Working Party Guidelines on transparency (WP260 rev.01): a translation where the controller targets speakers of that language', lang('site', 'privacy'),
    'Provide the privacy notice in the language of the users the site targets. National language laws are checked in the country modules.', { missing: 'partial', kind: 'guidance', ...ok(S.wp260) }),

  // A3 - cookies & tracking (ePrivacy art. 5(3))
  R('EU-A3a', 'No trackers before consent', 3, 'Directive 2002/58/EC art. 5(3); CJEU C-673/17 Planet49', signal('trackers-before-consent'),
    'Block analytics/advertising scripts until the visitor opts in.', unverified(S.planet49)),
  R('EU-A3b', 'No tracking cookies before consent', 3, 'Directive 2002/58/EC art. 5(3)', signal('tracking-cookies-first-response'),
    'Set analytics/advertising cookies only after opt-in.', unverified(S.eprivacy)),
  R('EU-A3c', 'Consent mechanism present where needed', 3, 'Directive 2002/58/EC art. 5(3), art. 2(f); GDPR art. 4(11), art. 7 (standard of consent)', signal('consent-mechanism'),
    'Use a consent manager that blocks non-essential scripts and records consent.', unverified(S.eprivacy)),
  R('EU-A3d', 'A way to refuse on the first layer, not visually inferior to "Accept all"', 3, 'EDPB Cookie Banner Taskforce report (18 Jan 2023) and national regulator guidance (CNIL, AEPD, Garante, DSB, APD/GBA, CNPD, Traficom) interpreting Directive 2002/58/EC art. 5(3) and GDPR art. 4(11)', browserReject(),
    'If the first layer offers "Accept all", offer a way to refuse on that same layer that is not visually inferior. The same size and style for both buttons is advisable, not a legal test.', { kind: 'guidance', ...ok(S.edpbBanner) }),
  R('EU-A3e', 'Persistent way to change or withdraw cookie consent', 2, 'GDPR art. 7(3)',
    { type: 'link', keywords: ['cookie settings', 'cookie preferences', 'ustawienia cookie', 'ustawienia cookies', 'ustawienia plików cookie', 'preferencje', 'cookie-einstellungen', 'paramètres des cookies', 'gestion des cookies', 'configuración de cookies', 'impostazioni cookie', 'privacy settings', 'manage consent', 'zarządzaj zgodami',
      'dostosuj zgody', 'zmień zgody', 'zmień ustawienia cookies', 'ustawienia prywatności', 'zarządzaj cookies', 'gérer mes cookies', 'gérer les cookies', 'gérer mes choix',
      'cookie-instellingen', 'cookie instellingen', 'cookies beheren', 'cookievoorkeuren', 'privacy choices', 'your privacy choices', 'manage cookies', 'consent preferences',
      'datenschutzeinstellungen', 'privatsphäre-einstellungen', 'cookie einstellungen', 'preferencias de cookies', 'gestionar cookies', 'impostazioni dei cookie', 'gestisci cookie',
      'cookieindstillinger', 'evästeasetukset', 'cookie-inställningar', 'informasjonskapsler'], orCmp: true },
    'Add a footer link or a floating consent-manager icon that reopens the consent settings.', unverified(S.gdpr)),
  R('EU-A3f', 'Cookie information (purposes, providers, lifetimes)', 1, 'Directive 2002/58/EC art. 5(3); CJEU C-673/17 Planet49', signal('cookie-info'),
    'Describe each cookie: name, provider, purpose and lifetime.', unverified(S.planet49)),
  R('EU-A3g', 'Cookieless pings (e.g. Google Consent Mode) not sent before consent', 1, 'Directive 2002/58/EC art. 5(3) as interpreted by EDPB Guidelines 2/2023 v2.0 (7 Oct 2024), paras 47-56',
    { type: 'consent-mode' }, 'Pings sent from the browser before consent in "cookieless" mode likely fall under art. 5(3): block the tags until consent or document the exemption relied on.',
    { kind: 'guidance', note: 'Not confirmed whether the EDPB guidelines name Google Consent Mode explicitly.', ...ok(S.edpb0223) }),

  // A4-A6 - forms, marketing, embeds
  R('EU-A4a', 'Data-collection forms carry a privacy notice', 2, 'GDPR art. 13(1), 13(1)(e)', signal('form-notice'),
    'Add a one-line notice with a link to the privacy policy under each form and name the recipients, such as third-party form tools, in the policy.', unverified(S.gdpr)),
  R('EU-A4b', 'Marketing consent is separate and not pre-ticked', 2, 'GDPR art. 4(11), art. 7(2), art. 7(4), recital 32; CJEU C-673/17 Planet49', manual('Open each sign-up/contact form: marketing consent must be a separate, unticked checkbox.'),
    'Use a separate, unticked checkbox for marketing.', { trigger: P.newsletter, ...unverified(S.planet49) }),
  R('EU-A5', 'E-mail marketing: prior consent, sender identified, unsubscribe in every message', 1, 'Directive 2002/58/EC art. 13(1), 13(2) (soft opt-in), 13(4); Directive 2000/31/EC art. 6', manual('Subscribe with a test address and check the consent, the sender and the unsubscribe link in the footer.'),
    'Send marketing e-mail only with prior consent, or to existing customers for similar products under the soft opt-in with an easy opt-out; identify the sender and include an unsubscribe link in every message. Double opt-in is good evidence of consent (GDPR art. 7(1)), not an EU legal requirement.',
    { trigger: P.newsletter, note: 'Poland: art. 398 of the Electronic Communications Law (art. 10 of the e-services act was repealed), also for B2B lists. Ireland: reg. 13(11)-(12) of S.I. 336/2011.', ...ok(S.eprivacy, S.ecd) }),
  R('EU-A6a', 'Third-party embeds load only after consent', 2, 'GDPR art. 6(1); Directive 2002/58/EC art. 5(3); CJEU C-40/17 Fashion ID', signal('embeds-before-consent'),
    'Use click-to-load placeholders for maps, videos and social embeds.', unverified(S.fashionId)),
  R('EU-A6b', 'Web fonts self-hosted (visitor IP not sent to a font CDN)', 1, 'At EU level no specific rule: GDPR art. 6(1) (balancing of interests); CJEU C-582/14 Breyer; transfers to recipients certified under the EU-US Data Privacy Framework are covered by Decision (EU) 2023/1795; EDPB Guidelines 2/2023 paras 55-56. National risk in Germany: see DE-07', inventory('googleFonts', false),
    'Fonts load from an external CDN, so the visitor\'s IP address reaches the provider. Good practice: host the fonts locally.', { kind: 'practice', ...unverified(S.breyer, S.t553) }),

  // A7-A11
  R('EU-A7', 'AI chatbot discloses that users talk to an AI', 2, 'Regulation (EU) 2024/1689 (AI Act) art. 50(1), 50(5); applies from 2 Aug 2026',
    text('(you are|you\'re) (chatting|talking) (with|to) (an )?(AI|artificial|bot|virtual)|rozmawiasz z (AI|botem|asystentem)|sztuczn(a|ej) inteligencj|KI-Assistent|assistant virtuel|asistente virtual|assistente virtuale'),
    'Show a clear notice in the chat window, at the latest at the first interaction, that the user is interacting with an AI system.',
    { trigger: P.chat, missing: 'manual', effectiveFrom: '2026-08-02', note: 'The transitional period for marking generated content (art. 50(2)) ended on 2 Dec 2026, so all of art. 50 now applies.', ...ok(S.aiAct) }),
  R('EU-A8a', 'Product search across sellers: main ranking parameters disclosed', 2, 'Directive 2005/29/EC art. 7(4a); Directive 2011/83/EU art. 6a(1)(a) (online marketplaces)',
    text('ranking criteria|main parameters|kryteri(a|ów) (rankingu|oceny|sortowania)|główne parametry|methodolog|metodologi|how we (rank|rate|test)|how (results|offers) are (ranked|sorted|ordered)|jak (oceniamy|tworzymy ranking|sortujemy)|rankingkriterien|hauptparameter|critères de classement|paramètres principaux|criterios de clasificación|parámetros principales|criteri di classificazione|parametri principali|belangrijkste parameters'),
    'Where consumers can search for products offered by different traders, explain the main parameters that determine the ranking of results and their relative importance.',
    { trigger: MULTI_SELLER_SEARCH, missing: 'partial', ...ok(S.ucpdConsolidated, S.crdConsolidated) }),
  R('EU-A8b', 'Product search across sellers: paid placement in results disclosed', 2, 'Directive 2005/29/EC Annex I point 11a',
    text('sponsor|promoted|promowan|paid (placement|ranking|listing)|płatn(e|a) (pozycj|wyróżnieni)|reklama|\\bad\\b|advert|anzeige|werbung|gesponsert|annonce|sponsoris|publicidad|patrocinad|pubblicità|sponsorizzat|betaald|gesponsord'),
    'Clearly disclose paid advertisement or payment made specifically to achieve a higher ranking of products in the search results.',
    { trigger: MULTI_SELLER_SEARCH, missing: 'partial', ...ok(S.ucpdConsolidated) }),
  R('EU-A8c', 'Sponsored and affiliate content recognisable as such', 2, 'Directive 2005/29/EC art. 7(2), Annex I point 11; Directive 2000/31/EC art. 6',
    text('affiliate|afiliac|link(i|s)? (partnersk|afiliacyjn)|partner link|we (may )?(earn|receive) (a )?commission|zarabiamy|prowizj|provision|werbung|anzeige|sponsor|advertorial|reklama|lien(s)? (affilié|sponsorisé)|publicidad|enlaces? de afiliado|link (di )?affiliazione|pubblicità|commissie|gesponsord|advertentie'),
    'Label sponsored content and affiliate links as advertising where they appear, and disclose that you earn a commission on them.',
    { trigger: AFFILIATE_LINKS, missing: 'partial', ...ok(S.ucpdConsolidated, S.ecd) }),
  // The 'eu-representative' check sets its own FAIL in evaluate.js; `missing` records the intended status (MANUAL).
  R('EU-A9', 'EU representative named (non-EU controllers targeting the EU)', 1, 'GDPR art. 27 and art. 13(1)(a) (controllers outside the EU covered by art. 3(2)); DSA art. 13(1), 13(4) only for intermediary services', { type: 'eu-representative' },
    'Confirm where the operator is established and whether the art. 27(2) GDPR exemption applies. A non-EU controller covered by art. 3(2) must designate an EU representative and name it in the privacy notice. DSA art. 13 applies only to intermediary services, not to a shop selling its own goods.',
    { missing: 'manual', penalty: 'GDPR art. 83(4): up to EUR 10M or 2% of worldwide annual turnover, whichever is higher', source: [S.gdpr, S.dsa], checked: CHECKED }),
  R('EU-A10', 'Accessibility statement (public sector body)', 1, 'Directive (EU) 2016/2102 art. 7 (public sector bodies); for e-commerce services under the European Accessibility Act see SHOP-10',
    link('accessibility', 'dostępność', 'dostepnosc', 'deklaracja dostępności', 'barrierefreiheit', 'accessibilité', 'accesibilidad', 'accessibilità', 'toegankelijkheid'),
    'Public sector bodies must publish an accessibility statement for their website. Other sites: not applicable here (see SHOP-10 for e-commerce).',
    { trigger: PUBLIC_SECTOR, missing: 'partial', ...unverified(S.wad, S.eaa) }),
  R('EU-A11', 'security.txt with a security contact', 1, 'No legal duty for websites. Good practice: RFC 9116. Regulation (EU) 2024/2847 (CRA) Annex I Part II points 5-6 bind only manufacturers of products with digital elements, from 11 Dec 2027; Directive (EU) 2022/2555 (NIS2) art. 21(2)(e) prescribes no format', { type: 'no-finding', title: 'No security\\.txt' },
    'Publish /.well-known/security.txt with a security contact.', { missing: 'partial', kind: 'practice', ...ok(S.rfc9116, S.cra, S.nis2) }),
];

/** EU checks that only apply to shops, SaaS or fintech. */
export const SHOP = [
  R('SHOP-01', 'Contract terms and CRD information available before ordering in a storable form', 3, 'Directive 2000/31/EC art. 10(3); Directive 2011/83/EU art. 6(1), art. 8(1)', signal('terms-linked'),
    'Publish the terms of sale and the pre-contract information before the order, in a form the consumer can store and reproduce, and link them in the footer and at checkout.', { applies: 'shop', ...ok(S.ecd, S.crd) }),
  R('SHOP-02', '14-day right of withdrawal explained', 3, 'Directive 2011/83/EU art. 6(1)(h), (i), (k), art. 9-16',
    count({ where: 'any', groups: [
      ['14-day period', '14[\\s-]?(kalendarzowych |calendar )?(dni|days|tagen?|tägig|jours|días|giorni|dagen|dias|päivää|dagar|dage)|czternast|fourteen days|vierzehn tage|quatorze jours|catorce días|quattordici giorni|veertien dagen|catorze dias|fjorton dagar|fjorten dage'],
      ['withdrawal', 'odstąpi|odstapi|withdraw|cancel|widerruf|rétractation|desistimiento|recesso|herroeping|livre resolução|peruutus|ångerrätt'],
    ] }), 'Explain the 14-day withdrawal right, how to exercise it, return costs and exceptions. For goods without that right (e.g. personalised products), say clearly that it does not apply.',
    { applies: 'shop', withdrawal: 'info', note: 'Consumer law: not required from shops selling only to businesses.', ...unverified(S.crd) }),
  R('SHOP-03', 'Model withdrawal form provided', 2, 'Directive 2011/83/EU art. 6(1)(h), Annex I(B)',
    text('formularz(a)? odstąpienia|wzór formularza|model withdrawal form|withdrawal form|muster-widerrufsformular|widerrufsformular|formulaire (type )?de rétractation|formulario de desistimiento|modulo (tipo )?di recesso|modelformulier'),
    'Provide the model withdrawal form from Annex I(B) of the Consumer Rights Directive. It is often in a PDF of the terms or in the cart: check there if it is not on the public pages.', { applies: 'shop', withdrawal: 'form', missing: 'partial', ...unverified(S.crd) }),
  R('SHOP-04', 'Online withdrawal function ("withdraw from contract here")', 3, 'Directive 2011/83/EU art. 11a, inserted by art. 1 of Directive (EU) 2023/2673; applies from 19 Jun 2026 (art. 2(1)) as transposed nationally',
    link('odstąp od umowy', 'odstąpienie od umowy tutaj', 'withdraw from contract', 'withdraw from the contract', 'vertrag widerrufen', 'widerruf erklären', 'se rétracter', 'desistir del contrato', 'recedere dal contratto', 'herroepen'),
    'Add a function labelled "withdraw from contract here" (or equivalent), available throughout the withdrawal period, leading to a "confirm withdrawal" step, and send an acknowledgement on a durable medium. It may sit in the customer account: check there if no public link is found.',
    { applies: ['shop', 'saas', 'fintech'], withdrawal: 'form', missing: 'partial', effectiveFrom: '2026-06-19', note: LATE_2673, ...ok(S.d2673) }),
  R('SHOP-05', 'Price reductions show the lowest price of the last 30 days', 3, 'Directive 98/6/EC art. 6a(1)-(2), inserted by Directive (EU) 2019/2161; applies from 28 May 2022',
    text('najni(ż|z)sza cena( z (ostatnich )?30 dni| przed obniżk|[^.]{0,80}cena regularna)|najnizsza cena|lowest price (in|of|from|during) the (last|previous|prior) 30 days|30-day low|niedrigste(r)? (gesamt)?preis der letzten 30 tage|prix le plus bas (des|pratiqué au cours des) 30 derniers jours|precio más bajo (de|en) los últimos 30 días|prezzo più basso (degli|negli) ultimi 30 giorni|laagste prijs (van|in) de afgelopen 30 dagen'),
    'Next to every announced price reduction, show the lowest price applied in the 30 days before the reduction.',
    { applies: 'shop', trigger: P.discount, missing: 'partial', note: 'Member States may provide derogations (art. 6a(3)-(5)), e.g. for perishable goods, goods on the market for less than 30 days or progressive reductions. Penalties are national (art. 8 sets only criteria).', ...ok(S.omnibus) }),
  R('SHOP-06', 'Reviews: statement on whether and how they are verified', 2, 'Directive 2005/29/EC art. 7(6), Annex I points 23b-23c (inserted by Directive (EU) 2019/2161)',
    text('weryfik|verified|verifiziert|geprüft|vérifié|verificad|verificat|geverifieerd'),
    'Where the shop gives access to consumer reviews of products, state next to the reviews whether and how you check that they come from consumers who used or bought the product.', { applies: 'shop', trigger: P.reviews, missing: 'partial', ...ok(S.omnibus) }),
  R('SHOP-07', 'Delivery costs and payment methods stated', 2, 'Directive 2011/83/EU art. 6(1)(e), (g); art. 8(3)',
    count({ groups: [
      ['delivery', 'dostaw|wysyłk|delivery|shipping|versand|lieferung|livraison|envío|spedizione|verzending|bezorg|levering|entrega|levering|frakt|toimitus'],
      ['payment methods', 'płatno|platnosc|payment|zahlung|paiement|\\bpago|pagamento|betaling|betalen|iDEAL|Bancontact|BLIK|PayPal|Przelewy24|Klarna|maksutapa|betalingsmåde'],
    ] }), 'State delivery costs, restrictions and accepted payment methods at the latest at the start of ordering.', { applies: 'shop', ...unverified(S.crd) }),
  R('SHOP-08', 'Complaints and the legal guarantee of conformity explained', 2, 'Directive 2011/83/EU art. 6(1)(g), (l), (m); Directive (EU) 2019/771 art. 10',
    text('reklamacj|rękojm|rekojm|complaint|warranty|legal guarantee|gewährleistung|mängel|garantie légale|garantía|garanzia legale|conformit|klacht|wettelijke garantie|garantie|reclamatie|reklamation|reklamace|reklamaatio'),
    'Explain the legal guarantee of conformity (at least 2 years; longer in some Member States) and the complaint procedure.', { applies: 'shop', ...ok(S.ecgt, S.sgd) }),
  R('SHOP-08b', 'Harmonised notice on the legal guarantee of conformity', 2, 'Directive 2011/83/EU art. 6(1)(l) with the harmonised notice under art. 22a, as amended by Directive (EU) 2024/825; applies from 27 Sep 2026',
    manual('Check the pre-contract information and product pages for the harmonised notice on the legal guarantee of conformity (CRD art. 22a).'),
    'Show the harmonised notice on the legal guarantee of conformity in the pre-contract information.',
    { applies: 'shop', missing: 'manual', effectiveFrom: '2026-09-27', note: 'The number of the implementing act that sets the notice and the national transposition of Directive (EU) 2024/825 were not verified.', ...ok(S.ecgt) }),
  R('SHOP-09', 'No outdated link to the closed EU ODR platform', 1, 'Regulation (EU) 2024/3228 art. 1 (repeals Regulation (EU) No 524/2013 from 20 Jul 2025), art. 2(2)',
    absent('ec\\.europa\\.eu/consumers/odr|platforma ODR|OS-Plattform|plateforme RLL'), 'The link to the closed ODR platform is outdated: remove it. ADR information is covered by SHOP-15.', { applies: 'shop', missing: 'partial', kind: 'practice', ...ok(S.odrRepeal) }),
  R('SHOP-10', 'Accessibility information for e-commerce (EAA)', 2, 'Directive (EU) 2019/882 art. 4(3), (5), art. 13(2), Annex V; applies from 28 Jun 2025',
    link('accessibility', 'dostępność', 'deklaracja dostępności', 'barrierefreiheit', 'barrierefrei', 'accessibilité', 'accesibilidad', 'accessibilità', 'toegankelijkheid', 'tilgængelighed', 'tillgänglighet', 'saavutettavuus', 'tilgjengelighet', 'acessibilidade', 'přístupnost'),
    'Consumer e-commerce services: publish how the service meets the accessibility requirements. Microenterprises (fewer than 10 persons and annual turnover or balance sheet total not exceeding EUR 2 million) providing services are exempt.',
    { applies: 'shop', missing: 'partial', effectiveFrom: '2025-06-28', note: 'Penalties are national (art. 30).', ...ok(S.eaa) }),
  R('SHOP-11', 'Order button states the obligation to pay', 3, 'Directive 2011/83/EU art. 8(2), second subparagraph', manual('Go through checkout to the last step: the button must read e.g. "Order with obligation to pay" (national wording).'),
    'Label the final button with the national equivalent of "order with obligation to pay".', { applies: 'shop', ...unverified(S.crd) }),
  R('SHOP-12', 'GPSR product information online', 2, 'Regulation (EU) 2023/988 art. 19(a)-(d); applies from 13 Dec 2024 (art. 52)', manual('Open product pages of consumer products: manufacturer name/address, EU responsible person, product identifier and warnings must be shown.'),
    'Show manufacturer, EU responsible person, product identifier and safety warnings on each consumer product page.', { applies: 'shop', effectiveFrom: '2024-12-13', note: 'Penalties are national (art. 44 sets no EU amount).', ...ok(S.gpsr) }),
  R('SHOP-13', 'Prices for consumers are final prices including VAT and unavoidable charges', 2, 'Directive 98/6/EC art. 2(a), art. 3; Directive 2011/83/EU art. 6(1)(e); Directive 2005/29/EC art. 7(4)(c)',
    manual('Check product pages and the cart: prices shown to consumers must be final prices including VAT and all unavoidable charges. EU law does not require the words "including VAT".'),
    'Show consumers final prices including VAT and all unavoidable charges.', { applies: 'shop', missing: 'manual', ...unverified(S.pid) }),
  R('SHOP-14', 'Subscriptions: trial, renewal and cancellation terms before ordering', 2, 'Directive 2011/83/EU art. 6(1)(e), 6(1)(o); Directive 2005/29/EC art. 9(d), Annex I point 20', manual('Check that the terms for converting a free trial to paid, renewal and cancellation are given before the order, and that cancelling meets no onerous barriers.'),
    'State before the order how a trial becomes paid, how the subscription renews and how to cancel; do not put onerous barriers in the way of cancelling. "As easy as signing up" is a national test (e.g. Germany, France), not an EU one.', { applies: ['shop', 'saas'], trigger: P.subscription, ...unverified(S.crd, S.ucpd) }),
  R('SHOP-15', 'ADR information where the trader uses or must use ADR', 1, 'Directive 2013/11/EU art. 13 (as amended by Directive (EU) 2025/2647 from 20 Sep 2028)',
    text('\\bADR\\b|alternative dispute resolution|pozasądow|rzecznik konsument|schlichtungsstelle|verbraucherschlichtung|streitbeilegung|médiateur de la consommation|médiation de la consommation|resolución alternativa|entidad de resolución|risoluzione alternativa|geschillencommissie|ADR-entiteit'),
    'If you are committed or obliged to use an ADR entity, name it with its website on your site and in the terms.', { applies: 'shop', missing: 'manual', ...ok(S.adr2025) }),
];

export const SAAS = [
  R('SAAS-01', 'DSA point of contact for users and authorities', 2, 'Regulation (EU) 2022/2065 (DSA) art. 11(1)-(3), art. 12(1); applies from 17 Feb 2024',
    text('point of contact|punkt kontaktowy|kontaktstelle|point de contact|punto de contacto|punto di contatto|contactpunt|Digital Services Act|\\bDSA\\b|akt o usługach cyfrowych'),
    'Intermediary services of any size (a SaaS that stores customer content is hosting) must publish a single point of contact for authorities and users and the languages accepted. A pure tool without third-party content is probably out of scope.',
    { applies: 'saas', trigger: `${P.ugc}|file sharing|share (files|documents)|cloud storage|udostępniani[ae] plików`, missing: 'partial', effectiveFrom: '2024-02-17', ...ok(S.dsa) }),
  R('SAAS-02', 'Notice-and-action channel for illegal content', 2, 'DSA art. 16(1)-(6), art. 17 (hosting services; no exemption for small providers)',
    text('report (content|abuse|illegal)|zgłoś (treść|naruszenie)|zgłoszenie (treści|naruszenia)|inhalte melden|signaler (un contenu|un abus)|denunciar (contenido|abuso)|segnala(re)? (contenuti|abusi)'),
    'Offer an easy electronic way to report illegal content; acknowledge receipt, notify the reporter of the decision (art. 16(4)-(5)) and give affected users a statement of reasons (art. 17).', { applies: 'saas', trigger: P.ugc, missing: 'partial', ...ok(S.dsa) }),
  R('SAAS-03', 'How to delete an account is explained', 2, 'GDPR art. 12(2), 13(2)(b), 17: the duty is to inform about the right to erasure (checked in EU-A2d); an account-deletion guide is good practice',
    text('delete (your |the )?account|usu(ń|nięcie|wanie) konta|konto löschen|supprimer (votre|le) compte|eliminar (tu|la|su) cuenta|eliminare (il|l\')account|account verwijderen'),
    'Explain how users delete their account and what happens to their data.', { applies: 'saas', missing: 'partial', kind: 'practice', ...ok(S.gdprHtml) }),
  R('SAAS-04', 'Minimum age / parental consent addressed (services for children)', 1, 'GDPR art. 8(1)-(2): consent-based information society services offered directly to a child; national age 13-16',
    text('(13|14|15|16|18) (years|lat|roku|jahre|ans|años|anni|jaar)|parental consent|zgod(a|y) (rodzica|opiekuna)|einwilligung der eltern|consentement parental|consentimiento (de los padres|parental)'),
    'If the service is offered directly to children and relies on consent, state the minimum age and how parental consent is collected below the national digital-consent age (13-16). Not applicable to B2B services.',
    { applies: 'saas', trigger: `${P.kids}|social network|serwis społecznościow|soziales netzwerk|réseau social|red social|rete sociale|sociaal netwerk|\\bteens?\\b|nastolat|jugendliche`, missing: 'manual', penalty: 'GDPR art. 83(4)(a): up to EUR 10M or 2% of worldwide annual turnover, whichever is higher', ...ok(S.gdprHtml) }),
  R('SAAS-05', 'Data export / switching information (data processing services)', 1, 'Regulation (EU) 2023/2854 (Data Act) art. 25(2), 26(a)-(b), 29(1)-(3); applies from 12 Sep 2025 (art. 50); exemptions in art. 31',
    text('export|eksport|portability|przenoszeni|data act|switching|migrat'),
    'Describe how customers export their data and switch provider, and keep an online register of the data structures and formats (art. 26(b)). Switching charges may only cover costs until 12 Jan 2027 and are banned from 12 Jan 2027.',
    { applies: 'saas', missing: 'partial', effectiveFrom: '2025-09-12', ...ok(S.dataAct) }),
  R('SAAS-06', 'Changes to the digital service notified with a right to terminate', 1, 'Directive (EU) 2019/770 art. 19(1)-(2), as transposed nationally (consumer contracts)', manual('Check the terms: modifications beyond what is needed must be notified with a right to terminate.'),
    'Commit to notify material changes in advance and allow consumers to terminate.', { applies: 'saas', note: 'Consumer contracts only. Penalties are national (art. 21 sets no amount).', ...ok(S.dcd) }),
];

export const FINTECH = [
  R('FIN-01', 'Licence / authorisation and regulator shown', 3, 'Directive 2000/31/EC art. 5(1)(e); Directive 2011/83/EU art. 16a(1)(e) (from 19 Jun 2026); Directive (EU) 2015/2366 (PSD2) art. 52(1)(b); Regulation (EU) 2023/1114 (MiCA) art. 59; national law',
    text('\\bKNF\\b|Komisj[ai] Nadzoru Finansowego|\\bBaFin\\b|\\bFCA\\b|Financial Conduct Authority|\\bAMF\\b|\\bACPR\\b|\\bCNMV\\b|Banco de España|\\bCONSOB\\b|Banca d\'Italia|\\bAFM\\b|\\bDNB\\b|\\bCySEC\\b|\\bMFSA\\b|\\bCSSF\\b|Central Bank of Ireland|licen[cs]j?[ae]|zezwoleni|authori[sz]ed (and regulated )?by|regulated by|nadz(ór|orem)|registered with'),
    'If you provide the regulated service yourself, name the regulator, the licence type and number, with a link to the public register.',
    { applies: 'fintech', missing: 'partial', note: 'A FAIL is justified only when the site itself provides the regulated service (account, payment or credit application); comparison and affiliate sites use the same words.', ...ok(S.ecd, S.psd2, S.d2673) }),
  R('FIN-02', 'Register number shown (link to the public register recommended)', 2, 'Directive 2000/31/EC art. 5(1)(d)-(e); Directive 2011/83/EU art. 16a(1)(d); Directive (EU) 2015/2366 (PSD2) art. 52(1)(b)',
    text('(rejestr|register|registry|\\bFRN\\b|nr (licencji|zezwolenia|wpisu))[\\s\\S]{0,60}\\d{3,}'), 'Show the register entry number; a link to the public register is good practice.', { applies: 'fintech', missing: 'partial', ...ok(S.ecd, S.psd2, S.d2673) }),
  R('FIN-03', 'Credit ads with a rate or cost figure include a representative example', 3, 'Directive (EU) 2023/2225 (CCD2) art. 8(2)-(4), as transposed nationally; applies from 20 Nov 2026 (Directive 2008/48/EC repealed with effect from 20 Nov 2026)',
    text('przykład reprezentatywny|przyklad reprezentatywny|representative example|repräsentatives beispiel|exemple représentatif|ejemplo representativo|esempio rappresentativo|representatief voorbeeld'),
    'Wherever an interest rate or a cost figure is shown, add the representative example (APR, total amount, total cost, term). Mortgage credit falls under Directive 2014/17/EU (not verified).',
    { applies: ['fintech', 'all'], trigger: RATE_FIGURE, effectiveFrom: '2026-11-20', ...ok(S.ccd2) }),
  R('FIN-04', 'Credit warning ("Borrowing money costs money")', 2, 'Directive (EU) 2023/2225 (CCD2) art. 8(1): mandatory warning "Caution! Borrowing money costs money" or an equivalent; applies from 20 Nov 2026',
    text('pożyczanie pieniędzy kosztuje|pozyczanie pieniedzy kosztuje|borrowing money costs money|geld lenen kost geld|kredit kostet geld|emprunter de l\'argent coûte|pedir dinero prestado cuesta|prendere in prestito denaro costa'),
    'Add the national credit warning to credit advertising.',
    { applies: ['fintech', 'all'], trigger: P.credit, missing: 'partial', effectiveFrom: '2026-11-20', note: 'On 1 Oct 2026 the Commission sent reasoned opinions to 16 Member States that had not transposed CCD2 (BG, CZ, EE, IE, ES, FR, HR, CY, LV, LU, MT, NL, PL, PT, RO, SI); there the national warning may not exist yet. Elsewhere a missing warning is a breach.', ...ok(S.ccd2, S.inf261760) }),
  R('FIN-05', 'Outbound offer links carry no foreign ad-click identifiers (affiliate hygiene)', 1, 'No legal duty: Directive 2005/29/EC art. 6 covers misleading actions, not click identifiers such as gclid or fbclid', { type: 'link-param', pattern: '[?&](gclid|gad_source|gbraid|wbraid|fbclid|msclkid|affid|aff_id|irclickid)=' },
    'Strip ad-click and foreign affiliate parameters from outbound offer links; use your own tracking IDs.', { applies: ['fintech', 'all'], missing: 'partial', kind: 'practice' }),
  R('FIN-06', 'CFD risk warning with the loss percentage', 3, 'National product intervention measures under Regulation (EU) No 600/2014 (MiFIR) art. 42, modelled on ESMA Decision (EU) 2018/796 (expired); Directive 2014/65/EU (MiFID II) art. 24(3)',
    text('\\d{2}([.,]\\d+)?\\s?% (of )?(retail investor accounts|rachunków inwestorów detalicznych|der kleinanlegerkonten|des comptes d\'investisseurs)'),
    'Show the standard CFD risk warning with the firm-specific loss percentage.', { applies: 'fintech', trigger: '\\bCFDs?\\b', note: 'The warning is a national measure in each Member State. A FAIL fits CFD providers; for affiliates it is PARTIAL.', ...ok(S.esma796, S.mifir) }),
  R('FIN-07', 'Crypto: MiCA white papers, risk warnings and marketing labels', 2, 'Regulation (EU) 2023/1114 (MiCA) art. 59, art. 66(2)-(3), (5) (crypto-asset service providers); art. 7, 29, 53 (marketing communications of offerors and issuers); the transitional period under art. 143(3) ended by 1 Jul 2026 at the latest',
    text('\\bMiCA\\b|white ?paper|\\bCASP\\b|crypto-asset service provider'),
    'Offerors and issuers: publish the white paper and label marketing communications. Crypto-asset service providers: link the white papers of the crypto-assets offered, warn about the risks and publish the information on climate and environmental impact.', { applies: 'fintech', trigger: 'crypto|kryptowalut|bitcoin|stablecoin|e-money tokens?|asset-referenced tokens?|tokens? (sale|offering|holders)|\\bICO\\b', missing: 'partial', ...ok(S.mica) }),
  R('FIN-08', 'Complaint procedure and financial ADR', 2, 'Directive (EU) 2015/2366 (PSD2) art. 101(1)-(4); Directive 2013/11/EU art. 13',
    text('reklamacj|complaint|beschwerde|réclamation|reclamación|reclamo|Rzecznik Finansowy|Financial Ombudsman|Ombudsmann|médiateur|FIN-NET'), 'Describe the complaint procedure, deadlines and the competent financial ADR body.',
    { applies: 'fintech', missing: 'partial', note: 'Payment service providers must give the ADR information on their website (PSD2 art. 101(4)): for them a missing statement is a FAIL.', ...ok(S.psd2) }),
  R('FIN-09', 'AML/KYC processing described in the privacy notice', 1, 'Directive (EU) 2015/849 art. 41(3); GDPR art. 13(1)(c)',
    text('\\bAML\\b|przeciwdziałani[ua] praniu|money laundering|geldwäsche|blanchiment|blanqueo|riciclaggio|\\bKYC\\b', 'privacy'), 'Give new customers the AML/KYC information and its legal basis, e.g. in the privacy notice.',
    { applies: 'fintech', missing: 'partial', note: 'The duty concerns new customers, not necessarily the website. Regulation (EU) 2024/1624 (AMLR) applies from 10 Jul 2027 (date not verified).', ...ok(S.amld) }),
  R('FIN-10', 'Distance financial services: 14-day withdrawal information', 2, 'Directive 2011/83/EU art. 11a, 16a-16e, inserted by Directive (EU) 2023/2673; applies from 19 Jun 2026 (Directive 2002/65/EC repealed from 19 Jun 2026)', manual('Review pre-contract information and the withdrawal function for financial services contracts concluded online.'),
    'Provide pre-contract information and a withdrawal function for distance financial contracts.', { applies: 'fintech', effectiveFrom: '2026-06-19', note: LATE_2673, ...ok(S.d2673) }),
];
