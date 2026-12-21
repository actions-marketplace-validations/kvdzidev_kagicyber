import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlToText, sameBrand, repairMojibake, countMojibake } from '../src/util.js';
import { parseHtml } from '../src/html.js';
import { findAddress } from '../src/address.js';
import { findRegId, detectSiteTypes, runComplianceChecks, PRIVACY_GROUPS } from '../src/checks/compliance.js';
import { detectEntity } from '../src/law/entity.js';
import { detectJurisdictions, outsideEu } from '../src/jurisdiction.js';
import { selectRules } from '../src/law/rules.js';
import { classifyLink, privacyQuality, pageRecord, legalCandidates, sitemapLegal } from '../src/collect.js';
import { securityScope } from '../src/audit.js';
import { GRANTS_PERIOD, NEWSLETTER_SUBSCRIPTION } from '../src/law/context.js';
import { evaluateLaw } from '../src/law/evaluate.js';
import { scanText } from '../src/checks/secrets.js';
import { LIB_BANNERS } from '../src/knowledge.js';
import { blankHtml } from '../src/http.js';

// Regression tests for the errors found by checking audits of 50 real sites (shops, large companies and small
// businesses in 25 countries) against what the sites actually show.

test('entities and invisible characters decode to plain text', () => {
  assert.equal(htmlToText('<p>Mentions l&eacute;gales &Auml;rger &szlig; &frac12;</p>'), 'Mentions légales Ärger ß ½');
  assert.equal(htmlToText('<p>Daten&shy;schutz Impres​sum</p>'), 'Datenschutz Impressum');
  // A tag with kilobytes of props in an attribute is still a tag; a stray "<" in text is not.
  assert.equal(htmlToText(`<div data-props='${'x'.repeat(9000)}'>Hallo</div> a < b`), 'Hallo a < b');
});

test('links come from the rendered markup, not from scripts or JSON', () => {
  const h = parseHtml('<html><body><script>var t = \'<a href="/">Impressum</a>\';</script><template><a href="/x">Datenschutz</a></template><a href="/impressum">Impressum</a></body></html>', 'https://shop.de/');
  assert.deepEqual(h.links.map((l) => l.href), ['https://shop.de/impressum']);
});

test('a link that is really a script control is kept with the buttons', () => {
  const h = parseHtml('<footer><a href="#" onclick="x()">Dostosuj zgody</a><a href="javascript:void(0)">Cookie settings</a></footer>', 'https://shop.pl/');
  assert.deepEqual(h.buttons.map((b) => [b.text, b.tag]), [['Dostosuj zgody', 'a'], ['Cookie settings', 'a']]);
  assert.equal(h.links.length, 0);
});

test('an app shell with almost no text counts as client-rendered', () => {
  assert.equal(parseHtml('<html><body><app-root></app-root><p>Laster inn</p><script src="/main.js"></script></body></html>', 'https://power.no/').clientRendered, true);
  assert.equal(parseHtml('<html><body><p>Laster inn</p></body></html>', 'https://x.no/').clientRendered, false);
});

test('addresses: street and postcode formats from many countries', () => {
  const cases = [
    ['Brigate Dental, GDC 69406. 12 Park Row, Leeds LS1 4AF', /12 Park Row, Leeds LS1 4AF/],
    ['Östra Ågatan 11, 753 22 Uppsala', /Östra Ågatan 11, 753 22 Uppsala/],
    ['Jakobi 38, 51005, Tartu', /51005, Tartu/],
    ['Calea Dorobanților nr. 43, București', /Calea Dorobanților nr\. 43/],
    ['600 Brickell Ave, Miami, FL 33131', /600 Brickell Ave, Miami, FL 33131/],
    ['Rua Augusta 100, 1100-053 Lisboa', /Rua Augusta 100, 1100-053 Lisboa/],
    ['Haslehøjvej 1A, 8000 Aarhus', /Haslehøjvej 1A, 8000 Aarhus/],
    ['ul. Marszałkowska 1, 00-001 Warszawa', /ul\. Marszałkowska 1, 00-001 Warszawa/],
  ];
  for (const [text, re] of cases) assert.match(findAddress(text)?.[0] || '', re, text);
});

test('addresses: numbers next to a capitalised word are not addresses', () => {
  for (const text of ['Call 6834 0877 EN ZH', '50 ANOS de história Dr', 'Cap 21100 Tel 0332', 'Tel 05332/56212 Familie', '© 2026 Dr', '2026 Ad hoc', '5070 Ti RTX', '971 Harley Benton ST', 'Vector search via pgvector.']) {
    assert.equal(findAddress(text), null, text);
  }
  // On the homepage a lone "postcode" needs a street next to it: "11386 Bob" is a LEGO set.
  assert.equal(findAddress('LEGO 11386 Bob the builder', { strict: true }), null);
  assert.match(findAddress('Hauptstraße 5, 10115 Berlin', { strict: true })[0], /Hauptstraße 5, 10115 Berlin/);
});

test('register and tax numbers in many languages', () => {
  for (const t of ['USt.-ID: DE123456789', 'UID-Nr. ATU 12345678', '883 452 443 RCS LYON', 'P.I. 01234567890', 'IČO: 12345678', 'Y-tunnus 1234567-8', 'org.nr 912 345 678', 'CVR-nr. 12345678', 'CUI RO12345678', 'ΑΦΜ 123456789', 'ondernemingsnummer 0123.456.789', 'KvK-nummer: 34215639', 'ACN 123 456 789', 'see 0412.345.678 here']) {
    assert.ok(findRegId(t), t);
  }
  for (const t of ['Serving 12345 users', 'version 2026-12-12', 'de123456789 in a url']) assert.equal(findRegId(t), null, t);
});

test('the operator: the site\'s own bank, a bare SA before its data, a Spanish S.L.', () => {
  assert.equal(detectEntity('Firmy i działalność gospodarcza. ING Bank Śląski S.A. z siedzibą w Katowicach, KRS 0000005459', { host: 'www.ing.pl' }).kind, 'company');
  assert.equal(detectEntity('Powszechny Zakład Ubezpieczeń SA z siedzibą w Warszawie', { host: 'pzu.pl' }).form.name, 'S.A.');
  assert.equal(detectEntity('Casa Lucio S.L. CIF B12345678', { host: 'casalucio.es' }).kind, 'company');
  // "działalność gospodarcza" in a bank's menu, with no NIP, does not make the operator a sole trader.
  assert.equal(detectEntity('Klienci indywidualni. Firmy i działalność gospodarcza. Kontakt', { host: 'bank.pl' }).kind, 'unknown');
  assert.equal(detectEntity('Jan Kowalski prowadzący działalność gospodarczą, NIP 525-000-00-09', { host: 'jan.pl' }).kind, 'sole-trader');
});

const jev = ({ host, lang = '', text = '', pages = [], hreflang = [], jsonLd = [], title = '', finalUrl }) => ({ host, input: host, home: { finalUrl: finalUrl || `https://${host}/` }, html: { lang, metas: {}, hreflang, text, jsonLd, title }, pages });
const codes = (j) => j.list.map((x) => x.code);

test('jurisdiction: a regional or shared language names that country', () => {
  assert.ok(!codes(detectJurisdictions(jev({ host: 'contramar.com.mx', lang: 'es-MX' }))).includes('ES'), 'es-MX is Mexico');
  assert.equal(codes(detectJurisdictions(jev({ host: 'contramar.com.mx', lang: 'es-MX' })))[0], 'MX');
  assert.deepEqual(codes(detectJurisdictions(jev({ host: 'gasthof.at', lang: 'de' }))), ['AT']);
  const ch = detectJurisdictions(jev({ host: 'treuhand.ch', lang: 'de', pages: [{ kind: 'imprint', text: 'Neustadt Treuhand GmbH, Zürich' }] }));
  assert.equal(codes(ch)[0], 'CH');
  assert.ok(!codes(ch).includes('DE'));
});

test('jurisdiction: currency codes count only next to an amount', () => {
  assert.ok(!codes(detectJurisdictions(jev({ host: 'studio.com', text: 'CAD drawings, TRY our demo, SAR reports' }))).length);
  assert.equal(codes(detectJurisdictions(jev({ host: 'sklep.com', lang: 'pl', text: 'Cena 99,99 zł' })))[0], 'PL');
});

test('jurisdiction: Norway is in the EEA, so the EU rules apply', () => {
  const j = detectJurisdictions(jev({ host: 'power.no', lang: 'nb' }));
  assert.equal(j.list[0].code, 'NO');
  assert.ok(j.eu);
  assert.ok(selectRules({ jurisdictions: j, siteTypes: ['shop'] }).some((s) => s.code === 'EU'));
});

test('jurisdiction: register numbers of more countries', () => {
  assert.equal(codes(detectJurisdictions(jev({ host: 'bakkerij.com', pages: [{ kind: 'imprint', text: 'Ondernemingsnummer: 0123.456.789' }] })))[0], 'BE');
  assert.equal(codes(detectJurisdictions(jev({ host: 'firma.com', pages: [{ kind: 'imprint', text: 'Truhlářství, IČO: 12345678' }] })))[0], 'CZ');
  assert.equal(codes(detectJurisdictions(jev({ host: 'firma.com', pages: [{ kind: 'imprint', text: 'Y-tunnus 1234567-8' }] })))[0], 'FI');
});

test('legal links: words must start a word and the query string is ignored', () => {
  assert.ok(!classifyLink({ text: 'Meble ogrodowe', href: 'https://morele.net/meble-ogrodowe/' }).includes('privacy'));
  assert.ok(!classifyLink({ text: 'Abo-Zentrale', href: 'https://zooplus.de/autoshipment/central-hub?id=AbX8AGbz' }).includes('terms'));
  assert.ok(!classifyLink({ text: 'Niedostępność produktu', href: '/info' }).includes('accessibility'));
  assert.ok(!classifyLink({ text: 'Actievoorwaarden', href: '/actievoorwaarden' }).includes('terms'));
  assert.ok(classifyLink({ text: 'Algemene voorwaarden', href: '/algemene-voorwaarden' }).includes('terms'));
  assert.ok(classifyLink({ text: 'Datenschutzerklärung', href: '/datenschutzerklaerung' }).includes('privacy'));
  assert.ok(classifyLink({ text: 'Informations légales', href: '/aide/53-informations-legales' }).includes('imprint'));
  assert.ok(classifyLink({ text: 'Ochrona danych', href: '/ochrona-danych' }).includes('privacy'));
  assert.deepEqual(classifyLink({ text: `Datenschutz ${'x'.repeat(200)}`, href: '/datenschutz' }), [], 'a paragraph in a link is not a legal link');
});

test('a privacy hub scores lower than the full policy', () => {
  assert.ok(privacyQuality('Privacy at HEMA. Read our privacy statement. Cookies. Contact.') < 3);
  assert.ok(privacyQuality('The controller is X. Purposes and legal basis: legitimate interest. Retention: 2 years. Your rights: access. You may complain to the supervisory authority. Recipients: processors.') >= 6);
});

test('the 14-day withdrawal period in words', () => {
  for (const t of ['innerhalb von vierzehn Tagen', 'dans un délai de quatorze jours', '14 dni kalendarzowych', 'binnen 14 dagen', '14-tägiges Widerrufsrecht']) assert.ok(GRANTS_PERIOD.test(t), t);
});

test('secrets: a PEM header check, CSS and public client keys are not leaked secrets', () => {
  assert.equal(scanText('if(s.indexOf("-----BEGIN PRIVATE KEY-----")>-1)return 1').length, 0);
  const b64 = 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7';
  assert.equal(scanText(`const k="-----BEGIN PRIVATE KEY-----\\n${b64}\\n-----END PRIVATE KEY-----"`)[0].type, 'Private key');
  assert.equal(scanText('{password:"[type=password]",x:1}').length, 0);
  assert.equal(scanText('{"forgotten-password":"forgotten-password__PibWC"}').length, 0);
  assert.equal(scanText('algoliasearch("APPID",{apiKey:"a8f3b9c2d1e4f5a6b7c8d9e0f1a2b3c4"})')[0].severity, 'info');
  assert.equal(scanText('const api_key = "Zx8Qp2Lm9Tr4Vb7Nc1Kd"')[0].severity, 'medium');
});

test('jQuery version only from its own banner', () => {
  const re = LIB_BANNERS.find((l) => l.name === 'jQuery').re;
  assert.ok(re.test('/*! jQuery v1.12.4 | (c) jQuery Foundation'));
  assert.ok(!re.test('This plugin requires at least jQuery v1.9.1'));
  assert.ok(!re.test('SmartMenus jQuery v0.9.6'));
});

const siteEv = ({ text = '', links = [], buttons = [], rawHtml = '' }) => ({ host: 'shop.pl', html: { lang: 'pl', metas: {}, hreflang: [], text, links, buttons }, rawHtml, pages: [] });

test('a shop selling insurance or leasing with its goods is not a fintech', () => {
  const t = detectSiteTypes(siteEv({ text: 'Laptopy. Dodaj do koszyka. Ubezpiecz sprzęt. Leasing dla firm. Raty 0%', links: [{ href: 'https://shop.pl/koszyk', text: 'Koszyk' }] }));
  assert.deepEqual(t.types, ['shop']);
});

/** Minimal evidence for runComplianceChecks. */
function cev({ text = '', rawHtml = '', buttons = [], scripts = [], linksByKind = {}, pages = [] } = {}) {
  return {
    host: 'example.com', rawHtml, home: { setCookies: [], finalUrl: 'https://example.com/' }, scripts: [], pages, linksByKind,
    html: { lang: 'en', text, links: [], buttons, forms: [], scripts, inlineScripts: [], iframes: [], styles: [], jsonLd: [], metas: {}, images: { total: 0, missingAlt: 0 }, inputs: { unlabeled: 0 }, clientRendered: false },
  };
}
const byId = (r) => Object.fromEntries(r.checks.map((c) => [c.id, c]));

test('trackers with signs of a script-rendered banner are MANUAL, not a missing banner', () => {
  const ga = [{ src: 'https://www.googletagmanager.com/gtag/js?id=G-1', attrs: {} }];
  const bare = byId(runComplianceChecks(cev({ text: 'Shop', scripts: ga }), ['company']));
  assert.equal(bare['C-06'].status, 'fail');
  const hinted = byId(runComplianceChecks(cev({ text: 'Shop', scripts: ga, rawHtml: '<div id="cookie-banner"></div>', buttons: [{ text: 'Cookie settings', label: '', id: '', cls: '', tag: 'a' }] }), ['company']));
  assert.equal(hinted['C-06'].status, 'manual');
  assert.notEqual(hinted['C-07'].status, 'fail');
});

test('a US operator gets PARTIAL, not FAIL, for GDPR cookie rules', () => {
  const ga = [{ src: 'https://www.googletagmanager.com/gtag/js?id=G-1', attrs: {} }];
  const us = { list: [{ code: 'US', name: 'United States', eu: false, confidence: 'high' }], eu: false, global: false };
  const r = byId(runComplianceChecks(cev({ text: 'Shop', scripts: ga }), ['company'], { jurisdictions: us }));
  assert.equal(r['C-06'].status, 'partial');
  assert.match(r['C-06'].evidence, /art\. 3\(2\)/);
});

/** A Polish shop audit result for the law engine. */
function lawResult({ home = '', terms = '', links = [], buttons = [], inventory = {}, jur } = {}) {
  return {
    evidence: { host: 'sklep.pl', home: { finalUrl: 'https://sklep.pl/' }, html: { text: home, links, buttons, lang: 'pl', hreflang: [] }, pages: terms ? [{ kind: 'terms', url: 'https://sklep.pl/regulamin', status: 200, text: terms }] : [] },
    siteTypes: ['shop'],
    jurisdictions: jur || { list: [{ code: 'PL', name: 'Poland', eu: true, confidence: 'high' }], eu: true, global: false },
    compliance: { checks: [] }, inventory, security: { findings: [] },
  };
}
const statusOf = (law, id) => law.results.find((r) => r.id === id)?.status;
const evidenceOf = (law, id) => law.results.find((r) => r.id === id)?.evidence || '';

test('"kapitale zakładowym" states the share capital', () => {
  const law = evaluateLaw(lawResult({ home: 'Dodaj do koszyka', terms: 'Sprzedawcą jest Empik S.A. z siedzibą w Warszawie, KRS 0000634024, o kapitale zakładowym 97 028 362 zł.' }));
  assert.equal(statusOf(law, 'PL-05'), 'pass');
});

test('a footer "link" that runs a script counts as the consent control', () => {
  const law = evaluateLaw(lawResult({ home: 'Dodaj do koszyka', inventory: { trackers: [{ name: 'Google Analytics' }] }, buttons: [{ text: 'Dostosuj zgody', label: '', id: '', cls: '', tag: 'a' }] }));
  assert.equal(statusOf(law, 'EU-A3e'), 'pass');
});

test('an external price-comparison badge does not make a shop a marketplace', () => {
  const law = evaluateLaw(lawResult({ home: 'Dodaj do koszyka', links: [{ href: 'https://www.idealo.de/preisvergleich/Shop/1.html', text: 'idealo Preisvergleich marketplace sellers' }] }));
  assert.ok(!['fail', 'partial', 'pass'].includes(statusOf(law, 'EU-A8a')) || statusOf(law, 'EU-A8a') === undefined);
});

// Second and third pass over the same sites.

test('a blank "200 OK" HTML page is read again', () => {
  assert.ok(blankHtml({ status: 200, headers: { 'content-type': 'text/html; charset=UTF-8' }, body: ' ' }));
  assert.ok(!blankHtml({ status: 200, headers: { 'content-type': 'text/html' }, body: '<html>Impressum</html>' }));
  assert.ok(!blankHtml({ status: 200, headers: { 'content-type': 'text/html' }, body: '' }, { method: 'HEAD' }));
  assert.ok(!blankHtml({ status: 204, headers: { 'content-type': 'text/html' }, body: '' }));
});

test('addresses: not the supervisory authority, a listed vendor or a law', () => {
  const dsb = 'Beschwerde bei der Aufsichtsbehörde. In Österreich ist dies die Datenschutzbehörde, (Hohenstaufengasse 3, 1010 Wien) www.dsb.gv.at';
  assert.equal(findAddress(dsb), null);
  assert.equal(findAddress('Skarga do Prezesa Urzędu Ochrony Danych Osobowych, ul. Stawki 2, 00-193 Warszawa'), null);
  assert.equal(findAddress('Wir nutzen YouTube. Anbieter ist YouTube LLC, 901 Cherry Ave., San Bruno, CA 94066.'), null);
  assert.match(findAddress('Stripe, Inc., 354 Oyster Point Blvd, South San Francisco, CA 94080', { host: 'stripe.com' })[0], /354 Oyster Point Blvd/);
  for (const t of ['from September 2024, Law No. 27 of 2022', 'Companies Act, SA 2003', '30 Tage Money-Back-Garantie 3 Jahre', 'Room 9661 Bookings']) assert.equal(findAddress(t), null, t);
  assert.match(findAddress('Hotel Gasthof Baumgarten, Baumgarten 22, A-6300 Wörgl')[0], /6300 Wörgl/);
  assert.match(findAddress('Otto GmbH & Co. KGaA Werner-Otto-Straße 1-7 22179 Hamburg')[0], /Werner-Otto-Straße 1-7 22179 Hamburg/);
});

test('jurisdiction: a town in the page title, and only counted identifiers', () => {
  assert.equal(codes(detectJurisdictions(jev({ host: 'joesstonecrab.com', lang: 'en-US', title: "Joe's Stone Crab | Seafood Restaurant in Miami Beach, FL" })))[0], 'US');
  const libretto = detectJurisdictions(jev({ host: 'pizzerialibretto.com', lang: 'en-US', title: 'Pizza in Toronto - Vegan & Gluten Free Pizza' }));
  assert.equal(libretto.list[0].code, 'CA');
  // A list of data categories ("numer NIP, numery RCS, SIREN") names no company.
  const pl = detectJurisdictions(jev({ host: 'inpost.pl', lang: 'pl', pages: [{ kind: 'privacy', text: 'dane firmy (NIP, numery RCS, SIREN, REGON)' }] }));
  assert.deepEqual(codes(pl), ['PL']);
  assert.equal(codes(detectJurisdictions(jev({ host: 'gymshark.com', lang: 'en-US', text: '© 2026 | Gymshark Limited | All Rights Reserved.' })))[0], 'GB');
  assert.ok(!codes(detectJurisdictions(jev({ host: 'shop.com', text: 'Processors: Google Ireland Limited, Gordon House, Dublin' }))).includes('GB'));
});

test('jurisdiction: processors\' US addresses do not count, the site\'s own does', () => {
  const ch = detectJurisdictions(jev({ host: 'neustadt-treuhand.ch', lang: 'de', pages: [{ kind: 'privacy', text: 'Google LLC, 1600 Amphitheatre Parkway, Mountain View, CA 94043, USA' }] }));
  assert.ok(!codes(ch).includes('US'));
  const stripe = detectJurisdictions(jev({ host: 'stripe.com', lang: 'en', pages: [{ kind: 'terms', text: 'Stripe, Inc., 354 Oyster Point Blvd, South San Francisco, CA 94080' }] }));
  assert.equal(codes(stripe)[0], 'US');
});

test('jurisdiction: a language path chosen for the visitor is not the operator\'s country', () => {
  const hreflang = ['fr', 'en-gb', 'de', 'pl', 'es'].map((lang) => ({ lang, href: `https://www.ovhcloud.com/${lang}/` }));
  const j = detectJurisdictions(jev({ host: 'ovhcloud.com', lang: 'pl', hreflang, finalUrl: 'https://www.ovhcloud.com/pl/' }));
  assert.ok(!codes(j).includes('PL'));
});

test('an en-US tag alone does not select US law', () => {
  const j = detectJurisdictions(jev({ host: 'restaurant.com', lang: 'en-US' }));
  assert.ok(!selectRules({ jurisdictions: j, siteTypes: ['company'] }).some((s) => s.code === 'US'));
});

test('outsideEu: a non-EU operator with no EU signal at all', () => {
  assert.equal(outsideEu({ list: [{ code: 'US', eu: false }], hints: [] }).code, 'US');
  assert.equal(outsideEu({ list: [{ code: 'US', eu: false }], hints: [{ code: 'PL', eu: true }] }), null);
  assert.equal(outsideEu({ list: [{ code: 'NO', eu: true }], hints: [] }), null);
});

test('legal links: "Dostępność według regionów" is availability, a group domain is the brand', () => {
  assert.ok(!classifyLink({ text: 'Dostępność według regionów', href: 'https://www.ovhcloud.com/pl/about-us/global-infrastructure/' }).includes('accessibility'));
  assert.ok(classifyLink({ text: 'Deklaracja dostępności', href: '/deklaracja-dostepnosci' }).includes('accessibility'));
  assert.ok(sameBrand('www.groupe-ldlc.com', 'www.ldlc.com'));
  assert.ok(!sameBrand('www.example-shop.com', 'www.ldlc.com'));
});

test('GDPR items in Dutch and Nordic notices', () => {
  assert.ok(privacyQuality('HEMA is verantwoordelijk voor de verwerking. Doeleinden en grondslag. Bewaartermijn. Uw rechten. Klacht bij de Autoriteit Persoonsgegevens. Ontvangers en verwerkers.') >= 7);
  assert.ok(privacyQuality('Dataansvarlig er Alstrup Byg. Formål og retsgrundlag. Opbevaring. Dine rettigheder. Klage til Datatilsynet. Modtagere.') >= 7);
});

test('newsletter subscriptions and the withdrawal exception are not paid subscriptions', () => {
  for (const t of ['solange das Newsletter-Abonnement aktiv ist', 'Zeitschriften mit Ausnahme von Abonnement-Verträgen', 'met uitzondering van abonnementen hierop', 'subscribe to our newsletter', "abonnement à la newsletter"]) {
    assert.ok(t.replace(NEWSLETTER_SUBSCRIPTION, ' ').search(/abo|subscri|abonne/i) === -1, t);
  }
});

/** A German shop or company audit result for the law engine. */
function deResult({ home = '', pages = [], types = ['shop'], host = 'laden.de' } = {}) {
  return {
    evidence: { host, home: { finalUrl: `https://${host}/` }, html: { text: home, links: [], buttons: [], lang: 'de', hreflang: [] }, pages: pages.map((p) => ({ status: 200, url: `https://${host}/${p.kind}`, ...p })) },
    siteTypes: types,
    jurisdictions: { list: [{ code: 'DE', name: 'Germany', eu: true, confidence: 'high' }], eu: true, global: false },
    compliance: { checks: [] }, inventory: {}, security: { findings: [] },
  };
}

test('the cancellation button applies to subscriptions the shop sells, not to its newsletter', () => {
  const privacy = { kind: 'privacy', text: `${'Datenschutz. '.repeat(30)} Ihre Daten werden gespeichert, solange das Newsletter-Abonnement aktiv ist.` };
  const terms = { kind: 'terms', text: 'Kein Widerrufsrecht für Zeitungen, Zeitschriften mit Ausnahme von Abonnement-Verträgen.' };
  assert.equal(statusOf(evaluateLaw(deResult({ home: 'In den Warenkorb', pages: [privacy, terms] })), 'DE-09'), 'na');
  assert.equal(statusOf(evaluateLaw(deResult({ home: 'In den Warenkorb. 15% auf die erste Abo-Bestellung', pages: [privacy, terms] })), 'DE-09'), 'fail');
});

test('company-form rules read the operator\'s own text, not the processors in the privacy policy', () => {
  const imprint = { kind: 'imprint', text: 'Tischlerei Goddemeier, Inhaber: Ralf Goddemeier, USt-ID DE227082946' };
  const privacy = { kind: 'privacy', text: `${'Datenschutzerklärung. '.repeat(200)} Wir nutzen Mailchimp. Anbieter ist die Rocket Science Group LLC. Hosting: IONOS SE und STRATO AG, Berlin.` };
  assert.equal(statusOf(evaluateLaw(deResult({ host: 'tischlerei.de', types: ['company'], pages: [imprint, privacy] })), 'DE-02'), 'na');
  const gmbh = { kind: 'imprint', text: 'Muster GmbH, Hauptstraße 1, 10115 Berlin. Geschäftsführer: Max Muster' };
  assert.equal(statusOf(evaluateLaw(deResult({ host: 'muster.de', types: ['company'], pages: [gmbh] })), 'DE-02'), 'fail');
});

test('French publisher details written in English count', () => {
  const terms = 'The site is operated by Airbus SAS, a French simplified stock corporation, with a share capital of Euros 3.226.781, registered with the Trade and Companies Registry of Toulouse (France) under No. 383 474 814. The Director of Publication is Julie Kitcher. The hosting provider of the Site is amazee.io.';
  const r = { ...deResult({ host: 'airbus.com', types: ['company'], pages: [{ kind: 'terms', text: terms }] }), jurisdictions: { list: [{ code: 'FR', name: 'France', eu: true, confidence: 'medium' }], eu: true, global: false } };
  r.evidence.html.lang = 'en';
  const law = evaluateLaw(r);
  for (const id of ['FR-02', 'FR-03', 'FR-04', 'FR-05']) assert.equal(statusOf(law, id), 'pass', id);
});

test('an app shell with no links gives MANUAL for the privacy link, not FAIL', () => {
  const ev = cev({ text: 'Spotify' });
  ev.html.clientRendered = true;
  const r = byId(runComplianceChecks(ev, ['company']));
  for (const id of ['C-02', 'C-03', 'C-04']) assert.equal(r[id].status, 'manual', id);
});

test('every mention of a recognised third party is a third party (a photo credit in the legal notice)', () => {
  const imprint = { kind: 'imprint', text: 'Hotel Gasthof Baumgarten, Baumgarten 22, A-6320 Angerberg. info@gasthof.at. Bildnachweise: Bildbank-Archiv der Kitzbüheler Alpen Marketing GmbH Kitzbüheler Alpen Marketing GmbH Hinterstadt 11, A-6370 Kitzbühel' };
  const r = { ...deResult({ host: 'gasthof-baumgarten.at', types: ['company'], pages: [imprint] }), jurisdictions: { list: [{ code: 'AT', name: 'Austria', eu: true, confidence: 'high' }], eu: true, global: false } };
  assert.equal(statusOf(evaluateLaw(r), 'AT-02'), 'na');
});

test('a legal notice whose HTML holds only the menu is unread, not missing', () => {
  const imprint = { kind: 'imprint', text: `Impressum | Volkswagen ${'Modelle Konfigurieren Leasing Finanzierung Service '.repeat(20)} © Volkswagen 2026 Disclaimer von Volkswagen AG` };
  assert.equal(statusOf(evaluateLaw(deResult({ host: 'volkswagen.de', types: ['company'], pages: [imprint] })), 'DE-04'), 'manual');
  const real = { kind: 'imprint', text: 'Volkswagen AG, Berliner Ring 2, 38440 Wolfsburg. Amtsgericht Braunschweig HRB 100484.' };
  assert.equal(statusOf(evaluateLaw(deResult({ host: 'volkswagen.de', types: ['company'], pages: [real] })), 'DE-04'), 'fail');
});

test('a privacy summary that links its full statement as PDF is MANUAL', () => {
  const ev = cev({ text: 'Tandarts' });
  ev.pages = [{ kind: 'privacy', url: 'https://tandarts.nl/privacybeleid/', status: 200, linkText: 'Privacy statement', text: `${'Toestemming voor de behandeling. '.repeat(20)} Privacyreglement in PDF`, fullPdf: 'https://tandarts.nl/privacyreglement.pdf' }];
  const r = byId(runComplianceChecks(ev, ['company']));
  assert.equal(r['C-04'].status, 'manual');
  assert.match(r['C-04'].evidence, /PDF/);
});

test('a non-EU operator is not failed under the e-Commerce Directive', () => {
  const ca = { list: [{ code: 'CA', name: 'Canada', eu: false, confidence: 'low' }], hints: [], eu: false, global: false };
  const r = byId(runComplianceChecks(cev({ text: 'Pizza in Toronto' }), ['company'], { jurisdictions: ca }));
  assert.equal(r['C-01'].status, 'partial');
  assert.match(r['C-01'].evidence, /e-Commerce Directive/);
});

test('more wordings: UK "Reg No", "Updated July 7", a footer cookie button, French privacy sections', () => {
  const gb = { ...deResult({ host: 'gymshark.com', types: ['company'], pages: [{ kind: 'privacy', text: 'Our main trading entity is Gymshark Limited (Reg No 08130873) which is incorporated in England and Wales.' }] }), jurisdictions: { list: [{ code: 'GB', name: 'United Kingdom', eu: false, confidence: 'high' }], eu: false, global: false } };
  gb.evidence.html.text = '© 2026 | Gymshark Limited';
  assert.equal(statusOf(evaluateLaw(gb), 'GB-01'), 'pass');
  const pl = lawResult({ home: 'Konto', inventory: { trackers: [{ name: 'Google Analytics' }] }, buttons: [{ text: 'Ustawienia cookie', label: '', id: '', cls: 'js-cookie-policy-deputed-settings-button footer__buttonCookie', tag: 'button' }] });
  assert.equal(statusOf(evaluateLaw(pl), 'EU-A3e'), 'pass');
  assert.ok(privacyQuality('Pourquoi collectons-nous ces informations ? Nous les utilisons aux fins suivantes. Qui a accès à vos informations ? Vous avez le droit d\'accéder à vos informations.') >= 3);
});

test('a legal page the server refused (429, 403) is MANUAL; a 404 is still a finding', () => {
  const at = (status) => {
    const r = deResult({ host: 'shop.de', types: ['company'], home: 'Thomann GmbH & Co. KG', pages: [{ kind: 'imprint', url: 'https://shop.de/impressum.html', status, text: '' }] });
    r.evidence.html.links = [{ text: 'Impressum', href: 'https://shop.de/impressum.html' }];
    return evaluateLaw(r);
  };
  for (const s of [429, 403, 503]) {
    const res = at(s);
    for (const id of ['DE-01', 'DE-02', 'DE-04']) assert.equal(statusOf(res, id), 'manual', `${id} with HTTP ${s}`);
  }
  assert.match(evidenceOf(at(429), 'DE-02'), /HTTP 429/);
  assert.equal(statusOf(at(404), 'DE-01'), 'fail');
});

// Errors found by checking the audits of three React sites (allranker.pl, devperium.pl, kagicyber.com) by hand.

/** Polish text saved as UTF-8 after being read as Windows-1250, as the server sends it (UTF-8 again). */
const garble = (s) => new TextDecoder('windows-1250').decode(new TextEncoder().encode(s));

test('text with a broken encoding is repaired for the checks and reported', () => {
  const good = 'KATALOG USŁUG. Skarga do Prezesa Urzędu Ochrony Danych Osobowych. Jacek Kowalski, prowadzący działalność gospodarczą, NIP 5842877433.';
  assert.equal(repairMojibake(garble(good)), good);
  assert.ok(countMojibake(garble(good)) >= 3);
  // Served as a file: browsers download it. "Ł" garbled carries a control character, so the repair runs on the HTML.
  const rec = pageRecord('privacy', { href: 'https://x.pl/polityka-prywatnosci', text: '' }, { status: 200, headers: { 'content-type': 'application/octet-stream' }, body: `<html><body><p>${garble(good)}</p></body></html>` });
  assert.equal(rec.download, 'application/octet-stream');
  assert.ok(rec.garbled >= 3);
  assert.match(rec.text, /USŁUG/);
  assert.match(rec.text, /Prezesa Urzędu Ochrony Danych/);
  // "USĹUG" never holds a German "UG".
  assert.equal(detectEntity(`${htmlToText(garble('KATALOG USŁUG'))} ${good}`, { host: 'x.pl' }).kind, 'sole-trader');
  const ev = cev({ text: 'Ranking' });
  ev.pages = [{ ...rec, kind: 'privacy' }, { kind: 'terms', url: 'https://x.pl/regulamin', status: 200, text: good, download: 'application/octet-stream', garbled: 12, garbledSample: 'Ĺ‚' }];
  const r = byId(runComplianceChecks(ev, ['company']));
  assert.equal(r['C-03'].status, 'fail');
  assert.match(r['C-03'].evidence, /download a file/);
  assert.match(r['C-03'].evidence, /broken character encoding/);
  assert.equal(r['C-11'].status, 'partial');
});

test('controls in the footer, letter-by-letter headings, noscript headings and nomodule scripts', () => {
  const h = parseHtml('<html><head><script src="/polyfills.js" nomodule></script></head><body><noscript><h1>Fallback</h1></noscript><h1><span>B</span><span>u</span><span>i</span><span>l</span><span>t</span> for you</h1><footer><button>Ustawienia cookies</button></footer><div class="banner"><button>Ustawienia</button></div></body></html>', 'https://x.pl/');
  assert.equal(h.headBlockingScripts, 0);
  assert.deepEqual(h.headings.map((x) => [x.text, !!x.noscript]), [['Fallback', true], ['Built for you', false]]);
  assert.deepEqual(h.buttons.map((b) => [b.text, !!b.inFooter]), [['Ustawienia cookies', true], ['Ustawienia', false]]);
  const law = evaluateLaw(lawResult({ home: 'Konto', inventory: { trackers: [{ name: 'Google Analytics' }] }, buttons: [{ text: 'Ustawienia cookies', label: '', id: '', cls: '', inFooter: true }] }));
  assert.equal(statusOf(law, 'EU-A3e'), 'pass');
  const banner = evaluateLaw(lawResult({ home: 'Konto', inventory: { trackers: [{ name: 'Google Analytics' }] }, buttons: [{ text: 'Ustawienia cookies', label: '', id: '', cls: '' }] }));
  assert.notEqual(statusOf(banner, 'EU-A3e'), 'pass');
});

test('a short link keyword is a whole word; the most specific keyword wins', () => {
  const card = { text: '04 revamp strony odświeżenie po nowemu', href: 'https://sklep.pl/uslugi#revamp' };
  assert.notEqual(statusOf(evaluateLaw(lawResult({ home: 'Dodaj do koszyka', links: [card] })), 'PL-01'), 'pass');
  const law = evaluateLaw(lawResult({ home: 'Dodaj do koszyka', links: [card, { text: 'Regulamin', href: 'https://sklep.pl/regulamin' }] }));
  assert.match(evidenceOf(law, 'PL-01'), /regulamin/i);
});

test('without a browser, the footer links of a JavaScript homepage are unknown, not missing', () => {
  const r = lawResult({ home: 'Dodaj do koszyka', terms: 'Regulamin sklepu. Reklamacje rozpatrujemy w 14 dni.' });
  r.evidence.html.clientRendered = true;
  assert.equal(statusOf(evaluateLaw(r), 'PL-01'), 'manual');
});

test('legal pages from the rendered links and from the sitemap', () => {
  const byKind = legalCandidates([{ href: 'https://x.pl/polityka-prywatnosci', text: 'Polityka prywatności' }, { href: 'https://x.pl/', text: 'Start' }, { href: 'https://other.com/privacy', text: 'Privacy' }], 'x.pl', 'https://x.pl/');
  assert.deepEqual(Object.keys(byKind), ['privacy']);
  assert.deepEqual(sitemapLegal(['https://x.pl/', 'https://x.pl/uslugi', 'https://x.pl/regulamin', 'https://x.pl/polityka-prywatnosci', 'https://evil.com/privacy'], 'x.pl'), { terms: 'https://x.pl/regulamin', privacy: 'https://x.pl/polityka-prywatnosci' });
});

test('a privacy policy that says it is not final cannot pass; plain-English complaint and recipients count', () => {
  const text = `${'Privacy policy. '.repeat(30)} The data controller is Example Ltd. We process your data for the purpose of providing the service, on the legal basis of a contract. We keep it for 12 months. Your rights: access, rectification, erasure. You may also complain to your data protection authority. Who processes data for us: Hostinger, Stripe.`;
  const ev = cev({ text: 'App' });
  ev.pages = [{ kind: 'privacy', url: 'https://example.com/privacy', status: 200, linkText: 'Privacy', text }];
  assert.equal(byId(runComplianceChecks(ev, ['company']))['C-04'].status, 'pass');
  ev.pages[0].text = `Pre-launch version. The full policy, including the controller's details, will be published here on 10 December 2026. ${text}`;
  const draft = byId(runComplianceChecks(ev, ['company']))['C-04'];
  assert.equal(draft.status, 'partial');
  assert.match(draft.evidence, /not final/);
});

test('a Polish policy in plain language: purposes without "cel", rights as a list; sp.k. is not a S.K.A.', () => {
  const text = `${'Polityka prywatności. '.repeat(30)} Administrator danych. Administratorem Twoich danych osobowych jest Przykład Kowalski spółka komandytowa z siedzibą w Warszawie. Przetwarzamy dane, które nam przekażesz: imię i nazwisko, adres e-mail. Robimy to, aby odpowiedzieć na Twoją wiadomość. Podstawą prawną jest nasz prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO). Korespondencję przechowujemy przez rok. Odbiorcy danych: dostawcy usług IT. Twoje prawa. Masz prawo do: dostępu do swoich danych, sprostowania danych, usunięcia danych, wniesienia skargi do Prezesa Urzędu Ochrony Danych Osobowych.`;
  const ev = cev({ text: 'Kontakt' });
  ev.pages = [{ kind: 'privacy', url: 'https://x.pl/polityka-prywatnosci', status: 200, linkText: 'Polityka prywatności', text }];
  const c04 = byId(runComplianceChecks(ev, ['company']))['C-04'];
  assert.equal(c04.status, 'pass', c04.evidence);
  assert.ok(privacyQuality(text) >= 7);
  // Each phrasing alone, so a later edit cannot hide one behind another.
  const purposes = new RegExp(PRIVACY_GROUPS.find(([l]) => l === 'purposes')[1], 'iu');
  const rights = new RegExp(PRIVACY_GROUPS.find(([l]) => l === 'data-subject rights')[1], 'iu');
  assert.match('Dane te są potrzebne, aby wyświetlić stronę.', purposes);
  assert.match('Robimy to, aby odpowiedzieć na wiadomość.', purposes);
  assert.doesNotMatch('Kliknij tutaj, aby przejść dalej.', purposes);
  assert.match('Masz prawo do: dostępu do danych', rights);
  assert.match('Twoje prawa', rights);
  assert.doesNotMatch('Masz prawo odstąpić od umowy w ciągu 14 dni.', rights);
  assert.equal(detectEntity('Sprzedawcą jest Przykład Kowalski spółka komandytowa z siedzibą w Warszawie, KRS 0000123456').form.name, 'sp.k.');
  assert.equal(detectEntity('Sprzedawcą jest Przykład spółka komandytowo-akcyjna z siedzibą w Warszawie, KRS 0000123456').form.name, 'S.K.A.');
  assert.equal(detectEntity('Przykład Sp. k., ul. Prosta 1, NIP 1234567890').form.name, 'sp.k.');
});

test('a page drawn on a canvas is reported as unreadable, not as missing', () => {
  const ev = cev({ text: '' });
  ev.html.clientRendered = true;
  ev.browser = { ran: true, renderedWords: 4, home: { canvasShare: 0.95, links: [], buttons: [], h1: [] }, cookies: [], trackerRequests: [], trackerCookies: [], banner: { found: false } };
  const r = byId(runComplianceChecks(ev, ['company']));
  assert.equal(r['C-02'].status, 'manual');
  assert.match(r['C-02'].evidence, /canvas/);
});

test('fix advice matches the finding: a Maps browser key is restricted, a CSP gets only what it lacks', () => {
  const [maps] = scanText('const m = "https://maps.googleapis.com/maps/api/js?key=AIzaSyA1234567890abcdefghijklmnopqrstuv";', 'app.js');
  assert.match(maps.fix, /restrict the key/i);
  assert.match(securityScope(), /not that the application is secure/);
});