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
  const base = result({ home: 'Home', siteTypes: ['company'] });
  const withButton = { ...base, evidence: { ...base.evidence, html: { ...base.evidence.html, buttons: [{ text: '', label: 'Manage settings', id: 'cc-reopen', cls: '' }] } } };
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
