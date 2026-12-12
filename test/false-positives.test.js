import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectJurisdictions } from '../src/jurisdiction.js';
import { selectRules, allRules } from '../src/law/rules.js';
import { evaluateLaw, evaluateRule } from '../src/law/evaluate.js';
import { detectSiteTypes } from '../src/checks/compliance.js';
import { detectEntity } from '../src/law/entity.js';

// Regression tests for false positives reported from real sites.

const ev = ({ host = 'example.pl', lang = 'pl', metas = {}, text = '', links = [], rawHtml = '' }) => ({ host, html: { lang, metas, hreflang: [], text, links }, rawHtml, pages: [] });

/** A minimal audit result for the law engine: a Polish site with the given homepage and terms text. */
function result({ home, terms = '', siteTypes = ['shop'] }) {
  return {
    evidence: {
      host: 'sklep.pl',
      home: { finalUrl: 'https://sklep.pl/' },
      html: { text: home, links: [], lang: 'pl', hreflang: [] },
      pages: terms ? [{ kind: 'terms', url: 'https://sklep.pl/regulamin', status: 200, text: terms }] : [],
    },
    siteTypes,
    jurisdictions: { list: [{ code: 'PL', name: 'Poland', eu: true, confidence: 'high' }], eu: true, global: false },
    compliance: { checks: [] },
    inventory: {},
    security: { findings: [] },
  };
}
const statusOf = (law, id) => law.results.find((r) => r.id === id)?.status;

test('template defaults do not make a Polish site American', () => {
  const j = detectJurisdictions(ev({ metas: { 'og:locale': 'en_US' }, text: 'Grafiki do druku. Ceny w USD dla klientów spoza UE. Telefon +48 600 000 000.' }));
  assert.equal(j.list[0].code, 'PL');
  assert.ok(!j.list.some((x) => x.code === 'US'), 'weak signals are not listed next to a strong country');
  const us = j.hints.find((x) => x.code === 'US');
  assert.equal(us?.confidence, 'low', 'one language tag and one currency are weak signals, kept as hints');
  const codes = selectRules({ jurisdictions: j, siteTypes: ['company'] }).map((s) => s.code);
  for (const c of ['US', 'US-CA', 'US-STATES']) assert.ok(!codes.includes(c), `${c} must not apply`);
  assert.ok(codes.includes('PL'));
});

test('a low-confidence country is used only when nothing stronger exists', () => {
  const onlyLow = { list: [{ code: 'US', confidence: 'low', eu: false }, { code: 'GB', confidence: 'low', eu: false }], eu: false, global: false };
  const codes = selectRules({ jurisdictions: onlyLow, siteTypes: ['company'] }).map((s) => s.code);
  assert.ok(codes.includes('US') && !codes.includes('GB'), 'only the strongest of the weak signals');
  // A tie of weak signals (an en-US tag next to hreflang pl and de) guesses no country's law.
  const tie = { list: [{ code: 'US', confidence: 'low', points: 1 }, { code: 'PL', confidence: 'low', points: 1, eu: true }, { code: 'DE', confidence: 'low', points: 1, eu: true }], eu: true, global: false };
  const tied = selectRules({ jurisdictions: tie, siteTypes: ['company'] }).map((s) => s.code);
  for (const c of ['US', 'US-CA', 'PL', 'DE']) assert.ok(!tied.includes(c), `${c} must not apply on a tie`);
  assert.ok(tied.includes('EU'));
});

test('a NIP and a Polish postal address deep in a long privacy policy identify a Polish operator', () => {
  const policy = `${'Lorem ipsum dolor sit amet. '.repeat(1200)} Controller: Jan Kowalski WPPoland, ul. Przykładowa 1, 81-356 Gdynia, tax ID (NIP): 7393037445.`;
  const j = detectJurisdictions({ host: 'example.com', html: { lang: 'en-US', metas: {}, hreflang: [{ lang: 'pl', href: 'https://example.com/pl/' }, { lang: 'de', href: 'https://example.com/de/' }], text: 'Welcome' }, pages: [{ kind: 'privacy', text: policy }] });
  assert.equal(j.list[0].code, 'PL');
  assert.equal(j.list[0].confidence, 'high');
  const codes = selectRules({ jurisdictions: j, siteTypes: ['company'] }).map((s) => s.code);
  assert.ok(codes.includes('PL') && !codes.includes('US'));
});

test('platform names in page content are not the platform', async () => {
  const { detectTech } = await import('../src/tech.js');
  const names = (rawHtml, generator) => detectTech({ rawHtml, html: { metas: generator ? { generator } : {}, scripts: [] }, home: { headers: {}, setCookies: [] }, scripts: [] }).map((t) => t.name);
  const agency = names('<main><h2>WooCommerce and PrestaShop development</h2><p>We migrate Magento shops.</p></main><script src="/_astro/app.js"></script>', 'Astro v5');
  assert.ok(!agency.includes('WooCommerce') && !agency.includes('PrestaShop'), agency.join(','));
  assert.ok(agency.includes('Astro'));
  assert.ok(names('<link rel="stylesheet" href="/wp-content/plugins/woocommerce/assets/css/woocommerce.css">').includes('WooCommerce'));
  assert.deepEqual(detectSiteTypes(ev({ lang: 'en', text: 'WooCommerce development. We build Magento and PrestaShop stores for clients.', rawHtml: '<p>WooCommerce development</p>' })).types, ['company']);
});

test('English prose and CSS sizes are not addresses', async () => {
  const { findAddress } = await import('../src/checks/compliance.js');
  assert.equal(findAddress('Vector search via pgvector. Redis 7 for caching. Images 2000px wide.'), null);
  assert.equal(findAddress('Serving 12345 users daily.'), null);
  assert.match(findAddress('Office: Via Roma 10, Milano')[0], /Via Roma 10/);
  assert.match(findAddress('Biuro: ul. prosta 1, 00-001 Warszawa')[0], /ul\. prosta 1/);
  assert.match(findAddress('Postbus, 1012 AB Amsterdam')[0], /1012 AB Amsterdam/);
});

test('rights listed after "Your rights:" count as data-subject rights', () => {
  const law = evaluateLaw({ ...result({ home: 'Home', siteTypes: ['company'] }), evidence: { host: 'example.com', home: { finalUrl: 'https://example.com/' }, html: { text: 'Home', links: [], lang: 'en', hreflang: [] }, pages: [{ kind: 'privacy', url: 'https://example.com/privacy', status: 200, lang: 'en', text: 'Your rights: access, rectification, erasure, restriction, portability, objection, and a complaint to the supervisory authority. You may withdraw your consent at any time.' }] } });
  assert.equal(statusOf(law, 'EU-A2d'), 'pass');
});

test('an icon-only button with an aria-label is a persistent consent control', () => {
  const plain = result({ home: 'Home', siteTypes: ['company'] });
  assert.equal(statusOf(evaluateLaw(plain), 'EU-A3e'), 'na', 'no trackers: no consent to withdraw');
  const base = { ...plain, inventory: { trackers: [{ name: 'Google Analytics' }] } };
  const withButton ={ ...base, evidence: { ...base.evidence, html: { ...base.evidence.html, buttons: [{ text: '', label: 'Manage settings', id: 'cc-reopen', cls: '' }] } } };
  assert.equal(statusOf(evaluateLaw(withButton), 'EU-A3e'), 'pass');
  const bannerOnly = { ...base, evidence: { ...base.evidence, html: { ...base.evidence.html, buttons: [{ text: 'Manage settings', label: '', id: '', cls: 'btn' }] } } };
  assert.notEqual(statusOf(evaluateLaw(bannerOnly), 'EU-A3e'), 'pass', "the banner's own settings button is not a persistent control");
});

test('national rows read on an English version point at the hreflang version in the country language', () => {
  const law = evaluateLaw({
    evidence: { host: 'example.com', home: { finalUrl: 'https://example.com/en/' }, html: { text: 'Welcome to our studio. We design websites for clients.', links: [], lang: 'en', hreflang: [{ lang: 'pl', href: 'https://example.com/pl/' }, { lang: 'en', href: 'https://example.com/en/' }] }, pages: [{ kind: 'privacy', url: 'https://example.com/en/privacy/', status: 200, lang: 'en', text: 'We process your personal data. The controller is Example. You have the right of access and can complain to UODO.' }] },
    siteTypes: ['company'],
    jurisdictions: { list: [{ code: 'PL', name: 'Poland', eu: true, confidence: 'high' }], eu: true, global: false },
    compliance: { checks: [] }, inventory: {}, security: { findings: [] },
  });
  const pl01 = law.results.find((r) => r.id === 'PL-01');
  assert.equal(pl01.status, 'manual');
  assert.match(pl01.evidence, /https:\/\/example\.com\/pl\//);
});

test('HTML entities in page text are decoded once', async () => {
  const { decodeEntities } = await import('../src/util.js');
  assert.equal(decodeEntities('A &middot; B &copy; 2026 &ndash; C'), 'A · B © 2026 - C');
  assert.equal(decodeEntities('&amp;middot;'), '&middot;');
  assert.equal(decodeEntities('&unknown; &#39;x&#x27;'), "&unknown; 'x'");
});

test('e-mail addresses hidden by Cloudflare are decoded', async () => {
  const { htmlToText } = await import('../src/util.js');
  const { parseHtml } = await import('../src/html.js');
  // "privacy@example.com" XOR 0x42, the format Cloudflare's email-protection writes.
  const hex = '42' + [...'privacy@example.com'].map((c) => (c.charCodeAt(0) ^ 0x42).toString(16).padStart(2, '0')).join('');
  const html = `<p>Email us at <a href="/cdn-cgi/l/email-protection#${hex}"><span class="__cf_email__" data-cfemail="${hex}">[email&#160;protected]</span></a>.</p>`;
  assert.match(htmlToText(html), /Email us at privacy@example\.com/);
  assert.ok(parseHtml(html, 'https://example.com/').links.some((l) => l.href === 'mailto:privacy@example.com'));
  assert.equal(htmlToText('<span data-cfemail="zz">[email protected]</span>'), '[email protected]', 'invalid data is left alone');
});

test('a policy that defines "X, Inc." as "we" names the controller', async () => {
  const { PRIVACY_GROUPS } = await import('../src/checks/compliance.js');
  const re = new RegExp(PRIVACY_GROUPS.find(([l]) => l === 'controller identity')[1], 'iu');
  assert.ok(re.test('Replit, Inc., its subsidiaries, and affiliates (“Replit,” “we,” “our,” and/or “us”) value the privacy of'));
  assert.ok(re.test('Example Ltd ("we", "us") operates this website.'));
  assert.ok(!re.test('We use Google Analytics, provided by Google (see their policy).'));
});

test('a consent banner rendered into the subpages is found; a sentence in one policy is not a banner', async () => {
  const { inventory } = await import('../src/checks/compliance.js');
  const banner = 'This website uses cookies and similar technologies. You can accept or reject non-essential cookies at any time. Learn more in our Privacy Policy. Reject Got it';
  const base = { rawHtml: '', html: { text: 'App', scripts: [], inlineScripts: [], iframes: [], styles: [], forms: [] }, home: { setCookies: [] }, scripts: [] };
  const filler = 'Policy text. '.repeat(30);
  const shared = inventory({ ...base, pages: [{ text: `${filler} privacy ${banner}` }, { text: `${filler} terms ${banner}` }] });
  assert.equal(shared.customBanner?.accept, 'Got it');
  assert.ok(shared.customBanner.reject);
  const single = inventory({ ...base, pages: [{ text: `${filler} To manage cookies click Got it in the cookie notice.` }, { text: `${filler} terms` }] });
  assert.equal(single.customBanner, null);
});

test('a US postal address and corporate form identify a US operator; no signals apply no national law', () => {
  const j = detectJurisdictions({ host: 'example.com', html: { lang: 'en', metas: {}, hreflang: [], text: 'Build apps' }, pages: [{ kind: 'privacy', text: 'Example, Inc. ("we"). Write to us at 1001 E Hillsdale Blvd, Suite 400, Foster City, CA 94404.' }] });
  assert.equal(j.list[0].code, 'US');
  assert.equal(j.list[0].confidence, 'high');
  const none = detectJurisdictions({ host: 'example.com', html: { lang: 'en', metas: {}, hreflang: [], text: 'Build apps' }, pages: [] });
  assert.equal(none.global, true);
  const codes = selectRules({ jurisdictions: none, siteTypes: ['saas'] }).map((s) => s.code);
  for (const c of ['GB', 'US', 'US-CA']) assert.ok(!codes.includes(c), `${c} must not be guessed`);
  assert.ok(codes.includes('EU'));
});

test('register and tax numbers are checked by their check digits', async () => {
  const { checkIds } = await import('../src/ids.js');
  const v = (t) => checkIds(t).map((x) => x.valid);
  assert.deepEqual(v('NIP: 739-303-74-45'), [true]);
  assert.deepEqual(v('NIP 7393037446'), [false]);
  assert.deepEqual(v('REGON 123456785'), [true]);
  assert.deepEqual(v('SIREN 732 829 320, SIRET 732 829 320 00074'), [true, true]);
  assert.deepEqual(v('SIREN 732829321'), [false]);
  assert.deepEqual(v('P.IVA 00743110157 / Partita IVA 00743110158'), [true, false]);
  assert.deepEqual(v('USt-IdNr.: DE136695976'), [true]);
  assert.deepEqual(v('USt-IdNr DE136695977'), [false]);
  assert.deepEqual(v('Order 1234567890, call 600 000 000'), [], 'unlabelled numbers are not read');
});

test('legal links: whole-word short keywords, ranking, and legal texts on another domain of the brand', async () => {
  const { classifyLink, rankLinks } = await import('../src/collect.js');
  const { sameBrand } = await import('../src/util.js');
  assert.ok(!classifyLink({ text: 'Przesyłki międzynarodowe', href: 'https://inpost.pl/inpost-international' }).includes('privacy'), '"rodo" inside "międzynarodowe"');
  assert.ok(classifyLink({ text: 'RODO', href: '/rodo' }).includes('privacy'));
  const ranked = rankLinks('privacy', [
    { text: 'Privacy-focused web analytics for your website', href: 'https://plausible.io/privacy-focused-web-analytics' },
    { text: 'Privacy settings', href: 'https://www.doctolib.fr/privacy-settings' },
    { text: 'Privacy', href: 'https://plausible.io/privacy' },
  ]);
  assert.equal(ranked[0].href, 'https://plausible.io/privacy');
  assert.equal(ranked.at(-1).href, 'https://www.doctolib.fr/privacy-settings', 'the consent manager comes last');
  assert.ok(sameBrand('doctolib.legal', 'www.doctolib.fr'));
  assert.ok(sameBrand('terms.inpost-group.com', 'inpost.pl'));
  assert.ok(!sameBrand('google.com', 'inpost.pl'));
  assert.ok(!sameBrand('abc.de', 'abc.pl'), 'short brand labels are not trusted');
});

test('jurisdiction: processors, subsidiaries, market lists and geo redirects do not decide the country', () => {
  const page = (text) => [{ kind: 'privacy', text }];
  const base = { host: 'example.com', html: { lang: 'en', metas: {}, hreflang: [], text: 'Shop' } };
  // A German shop's policy lists Google LLC in California: still German, not American.
  const de = detectJurisdictions({ ...base, host: 'shop.de', html: { ...base.html, lang: 'de' }, pages: page('Verantwortlich: Shop GmbH, HRB 12345, USt-IdNr. DE136695976. Empfänger: Google LLC, 1600 Amphitheatre Parkway, Mountain View, CA 94043.') });
  assert.equal(de.list[0].code, 'DE');
  assert.ok(!de.list.some((j) => j.code === 'US'));
  // A US company with a German subsidiary.
  const us = detectJurisdictions({ ...base, pages: page('PostHog Inc., 2261 Market St, San Francisco, CA 94114. Our subsidiary PostHog GmbH.') });
  assert.equal(us.list[0].code, 'US');
  assert.ok(!us.list.some((j) => j.code === 'DE'));
  // "US$" is not Singapore dollars; dozens of hreflang alternates are markets, not the operator.
  const intl = detectJurisdictions({ ...base, html: { ...base.html, text: 'Plans from US$10', hreflang: ['en-gb', 'de-de', 'fr-fr', 'pl-pl', 'es-es', 'sg-sg'].map((lang) => ({ lang })) }, pages: [] });
  assert.ok(!intl.list.some((j) => j.code === 'SG'));
  assert.ok(!intl.list.some((j) => ['GB', 'DE', 'FR', 'PL', 'ES'].includes(j.code)));
  // Redirected from / to /en-pl/ for a visitor in Poland: the PLN prices describe the visitor.
  const geo = detectJurisdictions({ ...base, input: 'stripe.com', home: { finalUrl: 'https://stripe.com/en-pl' }, html: { ...base.html, lang: 'en-PL', text: 'Pricing 1.5% + 1 zł' }, pages: [] });
  assert.ok(!geo.list.some((j) => j.code === 'PL'));
  // An Estonian OÜ.
  const ee = detectJurisdictions({ ...base, host: 'plausible.io', html: { ...base.html, lang: 'en-US' }, pages: page('Plausible Insights OÜ, registrikood 14709274, Tartu, Estonia.') });
  assert.equal(ee.list[0].code, 'EE');
});

test('rule sets: weak signals keep the EU checklist; EU site-type checklists need the EU set', () => {
  const weak = { list: [{ code: 'US', confidence: 'low', eu: false }], eu: false, global: false };
  assert.ok(selectRules({ jurisdictions: weak, siteTypes: ['saas'] }).some((s) => s.code === 'EU'));
  const gb = { list: [{ code: 'GB', confidence: 'high', eu: false }], eu: false, global: false };
  const codes = selectRules({ jurisdictions: gb, siteTypes: ['fintech', 'saas'] }).map((s) => s.code);
  assert.ok(codes.includes('GB') && !codes.includes('type:fintech') && !codes.includes('type:saas'), codes.join(','));
});

test('a year before a word is not a Dutch postcode; a search box is not a data form', async () => {
  const { findAddress } = await import('../src/checks/compliance.js');
  assert.equal(findAddress('Copyright 2026 In this release we added'), null);
  assert.equal(findAddress('Since 2043 An expired token'), null);
  assert.match(findAddress('Herengracht 1, 1012 AB Amsterdam')[0], /Herengracht 1|1012 AB Amsterdam/);
});

test('the audited company\'s own scripts are not third-party trackers', async () => {
  const { inventory } = await import('../src/checks/compliance.js');
  const inv = inventory({ host: 'posthog.com', rawHtml: '', html: { text: 'x', scripts: [{ src: 'https://posthog.com/theme-init.js' }], inlineScripts: [], iframes: [], styles: [], forms: [] }, home: { setCookies: [] }, scripts: [{ body: 'fetch("https://us.i.posthog.com/e")' }], pages: [] });
  assert.deepEqual(inv.trackers, []);
  assert.ok(!inv.dynamicTrackers.includes('PostHog'));
});

test('a legal page served as PDF makes missing items MANUAL, not FAIL', () => {
  const base = result({ home: 'Accueil', siteTypes: ['company'] });
  const law = evaluateLaw({ ...base, jurisdictions: { list: [{ code: 'FR', name: 'France', eu: true, confidence: 'high' }], eu: true, global: false }, evidence: { ...base.evidence, html: { ...base.evidence.html, lang: 'fr' }, pages: [{ kind: 'imprint', url: 'https://doctolib.legal/mentions', status: 200, pdf: true, text: '' }] } });
  const fr = law.results.filter((r) => r.id.startsWith('FR-') && r.status === 'fail');
  assert.deepEqual(fr.map((r) => r.id), [], 'no FR row fails on a PDF it could not read');
});

test('an EU representative is required only from a clearly non-EU operator', () => {
  const rule = allRules().find((r) => r.id === 'EU-A9');
  const ctx = (list) => ({ jurisdictions: { list, eu: true }, texts: { privacy: '', any: '' } });
  assert.equal(evaluateRule(rule, ctx([{ code: 'US', confidence: 'medium' }, { code: 'PL', confidence: 'high' }])).status, 'na');
  assert.equal(evaluateRule(rule, ctx([{ code: 'US', confidence: 'low' }])).status, 'na');
  assert.equal(evaluateRule(rule, ctx([{ code: 'US', confidence: 'high' }])).status, 'manual', 'establishment is a heuristic and art. 27(2) has an exemption: never FAIL');
});

test('site types need real evidence', () => {
  const saas = detectSiteTypes(ev({
    text: 'Start your free trial. Log in',
    links: [{ href: 'https://tool.example/pricing', text: 'Pricing' }, { href: 'https://tool.example/checkout', text: 'Buy' }],
    rawHtml: '<script type="application/ld+json">{"@type":"Product","offers":{"price":"29"}}</script>',
  }));
  assert.deepEqual(saas.types, ['saas'], 'a subscription checkout and a Product schema are not a shop');
  const shop = detectSiteTypes(ev({ text: 'Kubki ceramiczne Dodaj do koszyka Zaloguj się Cennik dostaw: 19,99 zł', links: [{ href: 'https://sklep.pl/koszyk', text: 'Koszyk' }, { href: 'https://sklep.pl/cennik', text: 'Cennik' }] }));
  assert.deepEqual(shop.types, ['shop'], 'a customer login and a delivery price list do not make a shop a SaaS');
  assert.ok(shop.signals.shop.length >= 1);
  assert.deepEqual(detectSiteTypes(ev({ text: 'Pakiet podstawowy od 199 zł. Napisz do nas.' })).types, ['company']);
});

test('only the operator\'s own legal form counts', () => {
  const providers = detectEntity('Płatności obsługuje PayU S.A. z siedzibą w Poznaniu, KRS 0000274399. Dostawcą oprogramowania sklepu jest cyber_Folks S.A.');
  assert.equal(providers.kind, 'unknown');
  assert.ok(providers.ignored.length >= 1);
  assert.equal(detectEntity('Sprzedawcą jest Jan Kowalski prowadzący działalność gospodarczą pod nazwą Pixels, NIP 123-456-78-90.').kind, 'sole-trader');
  const nipOnly = detectEntity('Pixels, ul. Prosta 1, 00-001 Warszawa, NIP 1234567890');
  assert.equal(nipOnly.kind, 'sole-trader');
  assert.ok(nipOnly.fromNip);
  const company = detectEntity('Sprzedawcą jest Pixels sp. z o.o. z siedzibą w Warszawie, KRS 0000123456.');
  assert.equal(company.kind, 'company');
  assert.equal(company.form.name, 'sp. z o.o.');
  assert.equal(detectEntity('© 2026 Pixels Sp. z o.o. Wszelkie prawa zastrzeżone.').kind, 'company');
  const own = 'Administratorem danych jest InPost sp. z o.o. z siedzibą w Krakowie.';
  assert.equal(detectEntity(own, { host: 'inpost.pl' }).kind, 'company', 'on its own site a known provider is the operator');
  assert.equal(detectEntity(own, { host: 'sklep.pl' }).kind, 'unknown', 'on another site it is a provider');
});

test('a sole trader is not asked for a KRS number, share capital or a company form', () => {
  const law = evaluateLaw(result({ home: 'Grafiki. Dodaj do koszyka', terms: 'Sprzedawcą jest Jan Kowalski prowadzący działalność gospodarczą pod nazwą Pixels, ul. Prosta 1, 00-001 Warszawa, NIP 123-456-78-90.' }));
  assert.equal(statusOf(law, 'PL-04'), 'na');
  assert.equal(statusOf(law, 'PL-05'), 'na');
  assert.equal(statusOf(law, 'EU-A1a'), 'manual');
  assert.match(law.results.find((r) => r.id === 'PL-04').evidence, /REGON is not required/);
});

test('a company named on the site is not the operator', () => {
  const law = evaluateLaw(result({ home: 'Kubki. Dodaj do koszyka', terms: 'Płatności obsługuje PayU S.A. z siedzibą w Poznaniu. Dostawcą oprogramowania sklepu jest cyber_Folks S.A.' }));
  assert.equal(statusOf(law, 'PL-05'), 'na');
  assert.notEqual(statusOf(law, 'EU-A1a'), 'pass');
});

test('a company in the KRS still has to show its KRS number and share capital', () => {
  const law = evaluateLaw(result({ home: 'Kubki. Dodaj do koszyka', terms: 'Sprzedawcą jest Pixels sp. z o.o., ul. Prosta 1, 00-001 Warszawa, NIP 123-456-78-90.' }));
  assert.equal(statusOf(law, 'PL-04'), 'fail');
  assert.equal(statusOf(law, 'PL-05'), 'fail');
  assert.equal(statusOf(law, 'EU-A1a'), 'pass');
});

test('personalised goods without a right of withdrawal are not failed for a missing form', () => {
  const law = evaluateLaw(result({
    home: 'Personalizowane kubki z Twoim imieniem. Dodaj do koszyka',
    terms: 'Z uwagi na personalizowany charakter produktów prawo odstąpienia od umowy nie przysługuje (art. 38 ust. 1 pkt 3 ustawy o prawach konsumenta).',
  }));
  assert.equal(statusOf(law, 'SHOP-02'), 'pass', 'saying the right does not apply is the required information');
  for (const id of ['SHOP-03', 'SHOP-04', 'PL-10']) assert.equal(statusOf(law, id), 'manual', id);
});

test('the standard list of exceptions in terms does not hide a missing withdrawal form', () => {
  const law = evaluateLaw(result({
    home: 'Kubki ceramiczne. Dodaj do koszyka',
    terms: 'Konsument może odstąpić od umowy w terminie 14 dni bez podania przyczyny. Prawo odstąpienia od umowy nie przysługuje konsumentowi w odniesieniu do umowy, w której przedmiotem świadczenia jest rzecz wyprodukowana według specyfikacji konsumenta.',
  }));
  assert.equal(statusOf(law, 'SHOP-02'), 'pass');
  assert.equal(statusOf(law, 'SHOP-03'), 'partial', 'the model form is missing; the shop may give it at checkout or by e-mail, so PARTIAL');
});
