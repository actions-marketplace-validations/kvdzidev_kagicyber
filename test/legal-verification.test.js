import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runComplianceChecks } from '../src/checks/compliance.js';
import { evaluateLaw } from '../src/law/evaluate.js';
import { R, text, count } from '../src/law/dsl.js';
import { detectLang, primaryLang } from '../src/law/lang.js';

// Behaviour required by the legal verification of 7 Dec 2026: no FAIL for what the tool cannot read or what the law
// does not require of the site.

const SV_POLICY = 'Vi behandlar dina personuppgifter för att kunna leverera tjänsten och för att uppfylla våra rättsliga skyldigheter. Personuppgiftsansvarig är Exempel AB. Uppgifterna sparas så länge som det är nödvändigt och vi delar inte dina uppgifter med andra som inte behöver dem. Du har rätt att begära tillgång till dina uppgifter och att få dem rättade eller raderade, och du kan alltid klaga till IMY om du inte är nöjd med hur vi hanterar dina uppgifter och dina önskemål.';
const EN_POLICY = 'We process your personal data to provide the service and to comply with our legal obligations. The data is kept for as long as necessary and we do not share it with anyone who does not need it. You have the right to access your data and to have it corrected or deleted, and you can always complain to the supervisory authority if you are not satisfied with the way we handle your data and your requests.';

/** Minimal evidence for the core checks. */
function ev({ lang = 'en', text = '', pages = [], links = [], forms = [], clientRendered = false } = {}) {
  return {
    host: 'example.com',
    rawHtml: '',
    home: { setCookies: [], finalUrl: 'https://example.com/' },
    scripts: [],
    pages,
    linksByKind: {},
    html: { lang, text, links, forms, scripts: [], inlineScripts: [], iframes: [], styles: [], jsonLd: [], metas: {}, images: { total: 0, missingAlt: 0 }, inputs: { unlabeled: 0 }, clientRendered },
  };
}
const core = (e, types = ['company']) => Object.fromEntries(runComplianceChecks(e, types).checks.map((c) => [c.id, c]));

test('language detection covers more languages and keeps covered ones', () => {
  assert.equal(detectLang(SV_POLICY), 'sv');
  assert.equal(detectLang(EN_POLICY), 'en');
  assert.equal(detectLang('当社は、お客様の個人情報を適切に取り扱います。利用目的は、サービスの提供およびお問い合わせへの対応です。'.repeat(4)), 'ja');
  assert.equal(primaryLang('pt-BR'), 'pt');
  assert.equal(primaryLang('nb'), 'no');
});

test('traditional Chinese is not a signal for mainland China', async () => {
  const { detectJurisdictions } = await import('../src/jurisdiction.js');
  const j = detectJurisdictions({ host: 'example.com.tw', html: { lang: 'zh-Hant-TW', metas: {}, hreflang: [], text: '' }, pages: [] });
  assert.ok(!j.list.some((x) => x.code === 'CN'));
  assert.equal(j.list[0].code, 'TW');
});

test('a privacy policy in a language the keywords do not cover is MANUAL, not FAIL', () => {
  const page = { kind: 'privacy', url: 'https://example.se/integritetspolicy', status: 200, text: SV_POLICY.repeat(2), lang: 'sv', linkText: 'Integritetspolicy' };
  const c = core(ev({ lang: 'sv', text: 'Välkommen', pages: [page] }));
  assert.equal(c['C-04'].status, 'manual');
  assert.match(c['C-04'].evidence, /Swedish/);
  // No privacy link recognised on a Swedish site: not checked, not failed.
  const none = core(ev({ lang: 'sv', text: 'Välkommen till vår webbplats' }));
  assert.equal(none['C-02'].status, 'manual');
});

test('the same policy in English is still judged', () => {
  const page = { kind: 'privacy', url: 'https://example.com/privacy', status: 200, text: EN_POLICY.repeat(2), lang: 'en', linkText: 'Privacy' };
  const c = core(ev({ text: 'Welcome', pages: [page] }));
  assert.notEqual(c['C-04'].status, 'manual');
});

test('operator identity: a missing e-mail fails, a missing register number is only partial', () => {
  const noMail = core(ev({ text: 'Example Ltd, 12 Main Street, London SW1A 1AA. Company number 01234567.' }));
  assert.equal(noMail['C-01'].status, 'fail');
  const noId = core(ev({ text: 'Example, 12 Main Street, London SW1A 1AA. Write to hello@example.com.' }));
  assert.equal(noId['C-01'].status, 'partial');
  const obfuscated = core(ev({ text: 'Example, 12 Main Street, London SW1A 1AA. Company number 01234567. hello [at] example [dot] com' }));
  assert.equal(obfuscated['C-01'].status, 'pass');
});

test('terms are not required of a brochure site at EU level, and accessibility there is good practice', () => {
  const c = core(ev({ text: 'We design gardens.' }), ['company']);
  assert.equal(c['C-11'].status, 'na');
  assert.equal(c['C-14'].weight, 0, 'accessibility outside the EAA carries no weight');
  const shop = core(ev({ text: 'Add to cart' }), ['shop']);
  assert.equal(shop['C-11'].status, 'fail');
  assert.equal(shop['C-14'].weight, 1);
});

/** A one-rule audit result for the law engine. */
function lawResult({ lang = 'en', privacy = '', home = 'Home', startedAt = '2026-12-07T10:00:00Z' } = {}) {
  return {
    startedAt,
    evidence: {
      host: 'example.com',
      home: { finalUrl: 'https://example.com/' },
      html: { text: home, links: [], lang, hreflang: [] },
      pages: privacy ? [{ kind: 'privacy', url: 'https://example.com/privacy', status: 200, text: privacy, lang }] : [],
    },
    siteTypes: ['company'],
    jurisdictions: { list: [{ code: 'SE', confidence: 'high' }], eu: true, global: false },
    compliance: { checks: [] },
    inventory: {},
    security: { findings: [] },
  };
}
const row = (law, id) => law.results.find((r) => r.id === id);

test('EU checklist rows on a page in an uncovered language are MANUAL', () => {
  const law = evaluateLaw(lawResult({ lang: 'sv', privacy: SV_POLICY.repeat(2) }));
  const a2b = row(law, 'EU-A2b');
  assert.ok(a2b, 'EU-A2b is evaluated');
  assert.equal(a2b.status, 'manual');
  assert.match(a2b.evidence, /Swedish/);
});

test('dated rules, guidance and good practice', async () => {
  const { R: Rule } = await import('../src/law/dsl.js');
  assert.equal(Rule, R);
  const rules = [
    R('T-FUTURE', 'Future duty', 2, 'Test law', text('never-present-xyz'), 'Fix.', { effectiveFrom: '2027-10-15' }),
    R('T-PAST', 'Expired duty', 2, 'Test law', text('never-present-xyz'), 'Fix.', { effectiveUntil: '2026-01-01' }),
    R('T-PRACTICE', 'security.txt', 1, 'RFC 9116', text('never-present-xyz'), 'Fix.', { kind: 'practice' }),
    R('T-GUIDANCE', 'Reject button', 3, 'EDPB report', count({ where: 'home', groups: [['a', 'never-present-xyz']] }), 'Fix.', { kind: 'guidance' }),
  ];
  const { evaluateLaw: evalWith } = await import('../src/law/evaluate.js');
  const rulesMod = await import('../src/law/rules.js');
  // Evaluate the test rules as an EU-wide set by calling the per-rule pipeline through a fake set.
  const orig = rulesMod.BASELINE.EU.slice();
  rulesMod.BASELINE.EU.length = 0;
  rulesMod.BASELINE.EU.push(...rules);
  try {
    const law = evalWith(lawResult({ home: EN_POLICY }));
    assert.equal(row(law, 'T-FUTURE').status, 'manual');
    assert.match(row(law, 'T-FUTURE').evidence, /2027-10-15/);
    assert.equal(row(law, 'T-PAST').status, 'na');
    const practice = row(law, 'T-PRACTICE');
    assert.equal(practice.status, 'partial');
    assert.equal(practice.weight, 0);
    assert.equal(practice.maxPenalty, null);
    assert.match(practice.basis, /^Good practice/);
    assert.equal(row(law, 'T-GUIDANCE').status, 'partial', 'guidance never FAILs in the EU-wide checklist');
  } finally {
    rulesMod.BASELINE.EU.length = 0;
    rulesMod.BASELINE.EU.push(...orig);
  }
});
