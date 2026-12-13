import { buildContext, detectLang } from './context.js';
import { primaryLang, unsupportedLang, langNote, langName, COUNTRY_LANGS } from './lang.js';
import { KIND_LABEL, P } from './dsl.js';
import { selectRules, NAMES } from './rules.js';
import { rowPenalty } from './exposure.js';
import { countryInfo, outsideEu } from '../jurisdiction.js';
import { complianceScore } from '../score.js';
import { privacyQuality, blockedStatus } from '../util.js';

/**
 * Law engine: evaluates the country, EU-extended and site-type rule sets against the evidence of an audit.
 * The 14 core checks (C-01 to C-14) stay the headline EU baseline; rules that only restate a core check
 * are folded into that check (their national legal basis is added to it) instead of being counted twice.
 */

/** EU checklist rules already covered by a core check. */
export const COVERED_BY_CORE = {
  'EU-A1b': 'C-01', 'EU-A1c': 'C-01', 'EU-A1d': 'C-01', 'EU-A1e': 'C-01',
  'EU-A2a': 'C-04', 'EU-A2c': 'C-04', 'EU-A2d': 'C-04',
  'EU-A3a': 'C-07', 'EU-A3b': 'C-08', 'EU-A3c': 'C-06', 'EU-A3d': 'C-06', 'EU-A3f': 'C-09',
  'EU-A4a': 'C-05', 'EU-A6a': 'C-10', 'EU-A6b': 'C-10', 'EU-A7': 'C-13',
};

/** Patterns are case-insensitive unless they start with "(?c)": company forms and IDs ("KG", "S.A.", "Ltd") must match case. */
export const rx = (p) => (p.startsWith('(?c)') ? new RegExp(p.slice(4), 'u') : new RegExp(p, 'iu'));

function snippet(text, re) {
  const m = text.match(re);
  if (!m) return '';
  const i = Math.max(0, m.index - 40);
  return `"${text.slice(i, m.index + m[0].length + 40).replace(/\s+/g, ' ').trim()}"`;
}

/** Evaluate one rule against the context. Returns { status, evidence }. */
export function evaluateRule(rule, ctx) {
  const c = rule.check;
  // When the page a rule reads (or, for "any", one of the legal pages) is a PDF, a missing item may be in it.
  const pickKind = (kinds) => (kinds?.size && ['text', 'count'].includes(c.type) ? (['any', 'legal'].includes(c.where) || !c.where ? [...kinds.keys()].find((k) => ['imprint', 'privacy', 'terms'].includes(k)) : kinds.has(c.where) ? c.where : null) : null);
  const pdf = pickKind(ctx.pdfKinds);
  // A legal notice whose HTML holds only the site's menu (volkswagen.de loads the Impressum text by script).
  const unread = !pdf && pickKind(ctx.unreadKinds);
  // A legal page the server refused to the audit (HTTP 429 from thomann.de's rate limit, a WAF's 403): unknown, not missing.
  const blocked = !pdf && !unread && pickKind(ctx.blockedKinds);
  // A homepage rendered by JavaScript with no legal links in its HTML (open.spotify.com: 0 links): the footer exists
  // only in the browser, so "no page" or "no link" is unknown, not missing.
  // Without a browser, the links of a homepage rendered by JavaScript are unknown even when legal pages were found
  // by their usual paths or in the sitemap (allranker.pl: the footer links "Regulamin", the HTML has no links).
  const shell = ctx.ev?.html?.clientRendered && ((!(ctx.ev?.pages || []).length && ['text', 'count', 'link', 'lang'].includes(c.type)) || (c.type === 'link' && !ctx.browser?.ran));
  const miss = (evidence) =>
    pdf
      ? { status: 'manual', evidence: `${evidence} The ${pdf} page is a PDF, which was not read: check it there.` }
      : unread
        ? { status: 'manual', evidence: `${evidence} The text of the ${unread} page is not in its HTML (an address, e-mail or register number would be), so it is probably loaded by JavaScript: run with --browser or check it manually.` }
      : blocked
        ? { status: 'manual', evidence: `${evidence} The ${blocked} page answered HTTP ${ctx.blockedKinds.get(blocked)} (rate limit, bot protection or server error), so it was not read: check it in a browser.` }
      : shell && rule.missing !== 'manual'
        ? { status: 'manual', evidence: `${evidence} The homepage is rendered by JavaScript and its links are not in the HTML: run with --browser or check manually.` }
        : { status: rule.missing, evidence };
  switch (c.type) {
    case 'link': {
      const kws = c.keywords.map((k) => k.toLowerCase());
      // A control to withdraw cookie consent is needed only where consent is asked for something.
      const inv = ctx.inventory;
      if (c.orCmp && !(inv.trackers || []).length && !(inv.dynamicTrackers || []).length && !(inv.embeds || []).length && !(inv.consentManagers || []).length && !(ctx.browser?.trackerRequests || []).length && !(ctx.browser?.trackerCookies || []).length) {
        return { status: 'na', evidence: 'No trackers, embeds or consent manager detected: no cookie consent to withdraw.' };
      }
      // Same-site links only: a link to another company's legal notice is not this site's.
      // Keywords in their order (the most specific first: "regulamin" before "owu"), and a short keyword only as a
      // whole word: "owu" is inside many Polish words of a long card link ("Odświeżenie ... po nowemu").
      const word = (k) => new RegExp(`(^|[^\\p{L}\\d])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}\\d]|$)`, 'u');
      const matches = (l, k) => (k.length <= 4 ? word(k).test(l.text) || word(k).test(l.href) : l.text.includes(k) || l.href.includes(k.replace(/\s+/g, '-')) || l.href.includes(k));
      let hit = null;
      for (const k of kws) {
        hit = ctx.siteLinks.find((l) => matches(l, k));
        if (hit) break;
      }
      if (hit) {
        const page = ctx.pageAt(hit.raw.href);
        if (page && page.status && page.status !== 200 && blockedStatus(page.status)) return { status: 'manual', evidence: `Link "${(hit.raw.text || '').slice(0, 50)}" to ${hit.raw.href} found, but the page answered HTTP ${page.status} (rate limit, bot protection or server error): check it in a browser.` };
        if (page && page.status && page.status !== 200) return miss(`Link "${(hit.raw.text || '').slice(0, 50)}" to ${hit.raw.href} returned HTTP ${page.status}.`);
        return { status: 'pass', evidence: `Link "${(hit.raw.text || '').slice(0, 50)}" to ${hit.raw.href}` };
      }
      if (c.orCmp) {
        // A persistent consent control is often an icon-only button: its name is in aria-label or title, or its id
        // says it reopens the banner. The banner's own "Manage settings" button has neither and is not counted.
        const reopen = /re-?open|revisit|(cookie|consent|privacy)[-_ ]?(settings|preferences|manage|button|icon)/i;
        const named = (b) => b.label && (kws.some((k) => b.label.toLowerCase().includes(k)) || /cookie|consent|privacy|manage (settings|preferences)|zgod|ciasteczk/i.test(b.label));
        // A footer "link" that is really a script control (<a href="#">Cookie settings</a>) counts by its text; a <button>
        // with the same text is usually the banner's own second-layer button, which is gone once the visitor chooses.
        // A <button> styled as a footer item ("footer__buttonCookie" on ing.pl) stays on the page like a link.
        // So is a <button> inside the page's <footer> ("Cookie settings" on kagicyber.com, "Ustawienia cookies" in a
        // React footer): the banner's own buttons are never in the footer.
        const linkLike = (b) => (b.tag === 'a' || b.inFooter || /footer/i.test(`${b.cls || ''} ${b.id || ''}`)) && kws.some((k) => (b.text || '').toLowerCase().includes(k));
        const btn = (ctx.ev.html?.buttons || []).find((b) => named(b) || linkLike(b) || reopen.test(b.id) || reopen.test(b.cls));
        if (btn) return { status: 'pass', evidence: `Button "${btn.label || btn.text || btn.id}"${btn.id ? ` (#${btn.id})` : ''} reopens the consent settings.` };
      }
      if (c.orCmp && ctx.inventory.consentManagers?.length) return { status: 'manual', evidence: `${ctx.inventory.consentManagers.join(', ')} found in the site code; check that it offers a control to re-open the consent settings that stays visible.` };
      return miss(`No link matching ${c.keywords.slice(0, 4).map((k) => `"${k}"`).join(', ')}${c.keywords.length > 4 ? ' or similar' : ''}.`);
    }
    case 'text': {
      const t = ctx.texts[c.where] ?? ctx.texts.any;
      if (!t && ['privacy', 'terms', 'imprint'].includes(c.where)) return miss(`No ${c.where} page could be read.`);
      for (const p of c.patterns) {
        const re = rx(p);
        if (re.test(t)) return { status: 'pass', evidence: `Found${c.where === 'any' ? '' : ` (${c.where})`}: ${snippet(t, re).slice(0, 140)}` };
      }
      return miss(`Not found in ${c.where === 'any' ? 'homepage or legal pages' : `${c.where} text`}.`);
    }
    case 'count': {
      const t = ctx.texts[c.where] ?? ctx.texts.any;
      if (!t) return miss(`No ${c.where} page could be read.`);
      // A privacy page with text but almost none of the art. 13 items: loaded by JavaScript, or a summary page.
      if (c.where === 'privacy' && privacyQuality(t) <= 1 && t.length >= 300 && !unsupportedLang(ctx.textLang?.('privacy'))) return { status: 'manual', evidence: 'The privacy page has almost none of the expected items: the policy may be loaded by JavaScript or be on another page it links to. Check it in a browser.' };
      const found = [];
      const missing = [];
      for (const [label, p] of c.groups) (rx(p).test(t) ? found : missing).push(label);
      const status = found.length >= c.min ? 'pass' : found.length >= Math.ceil(c.min / 2) && found.length > 0 ? 'partial' : rule.missing;
      const evidence = `${found.length}/${c.groups.length} elements found${found.length ? ` (${found.join(', ')})` : ''}${missing.length ? `; missing: ${missing.join(', ')}` : ''}.`;
      // A page whose text was not read (PDF, JavaScript shell, refused): the missing items are unknown.
      if (status !== 'pass' && (pdf || unread || blocked)) return miss(evidence);
      return { status, evidence };
    }
    case 'signal': {
      const s = ctx.checks[c.check];
      if (!s) return { status: 'manual', evidence: `Check "${c.check}" not available.` };
      return { status: s.status, evidence: `${s.id}: ${s.evidence}` };
    }
    case 'lang': {
      const page = c.where === 'home' ? null : ctx.pageOf(c.where);
      const text = page ? page.text : ctx.texts.home;
      const pageLang = (primaryLang(page?.lang) || detectLang(text)) ?? null;
      // code: 'site', one language, or a list for countries with several official languages (FI fi/sv, LU fr/de/lb).
      const want = c.code === 'site' ? (ctx.siteLang ? [ctx.siteLang] : []) : [].concat(c.code);
      if (!want.length) return { status: 'manual', evidence: 'Site language unknown.' };
      if (!page && c.where !== 'home') return miss(`No ${c.where} page found to check the language.`);
      if (!pageLang) return { status: 'manual', evidence: 'Could not determine the page language.' };
      return want.includes(pageLang) ? { status: 'pass', evidence: `${c.where} page language: ${pageLang}.` } : miss(`${c.where} page language is "${pageLang}", expected ${want.map((w) => `"${w}"`).join(' or ')}.`);
    }
    case 'has-lang': {
      const langs = [ctx.ev.html?.lang, ...(ctx.ev.html?.hreflang || []).map((h) => h.lang)].filter(Boolean).map((l) => l.slice(0, 2).toLowerCase());
      return langs.includes(c.code) ? { status: 'pass', evidence: `Language versions: ${[...new Set(langs)].join(', ')}.` } : miss(`No "${c.code}" version found (languages: ${[...new Set(langs)].join(', ') || 'unknown'}).`);
    }
    case 'absent': {
      const t = ctx.texts[c.where] ?? ctx.texts.any;
      const links = ctx.links.map((l) => l.href).join(' ');
      for (const p of c.patterns) {
        const re = rx(p);
        if (re.test(t) || re.test(links)) return miss(`Present: ${snippet(`${t} ${links}`, re).slice(0, 120)}`);
      }
      return { status: 'pass', evidence: 'Not present.' };
    }
    case 'inventory': {
      const v = ctx.inventory[c.key];
      return v === c.expect ? { status: 'pass', evidence: `${c.key} = ${JSON.stringify(v)}.` } : miss(`${c.key} = ${JSON.stringify(v)} (expected ${JSON.stringify(c.expect)}).`);
    }
    case 'inventory-trackers': {
      const names = [...new Set([...(ctx.inventory.trackers || []).map((t) => t.name), ...(ctx.inventory.dynamicTrackers || []), ...((ctx.browser?.trackerRequests || []).map((t) => t.name))])];
      return names.length ? { status: 'partial', evidence: `Third-party pixels/replay present: ${names.slice(0, 5).join(', ')}.` } : { status: 'pass', evidence: 'No pixels or session-replay tools detected.' };
    }
    case 'browser-reject': {
      const b = ctx.browser;
      if (!b?.ran) return { status: 'manual', evidence: 'Needs the real-browser test (run with --browser).' };
      if (b.banner?.found && b.banner.reject) return { status: 'pass', evidence: `First layer offers "${b.banner.reject}" next to "${b.banner.accept || 'accept'}".` };
      if (b.banner?.found) return { status: 'fail', evidence: `Banner offers "${b.banner.accept}" but no reject option on the first layer.` };
      const nonEssential = (ctx.inventory.trackers || []).length || (b.trackerRequests || []).length || (ctx.inventory.embeds || []).length;
      return nonEssential ? { status: 'fail', evidence: 'No consent banner visible although trackers/embeds are present.' } : { status: 'na', evidence: 'No consent needed: no trackers detected.' };
    }
    case 'no-finding': {
      const re = rx(c.title);
      const f = ctx.findings.find((x) => re.test(x.title));
      return f ? miss(`${f.id}: ${f.title}.`) : { status: 'pass', evidence: 'OK.' };
    }
    case 'link-param': {
      const re = rx(c.pattern);
      const bad = ctx.links.filter((l) => re.test(l.raw.href || ''));
      return bad.length ? miss(`${bad.length} link(s), e.g. ${bad[0].raw.href.slice(0, 110)}`) : { status: 'pass', evidence: 'No foreign ad-click parameters in links.' };
    }
    case 'consent-mode': {
      if (!ctx.inventory.consentModeDenied) return { status: 'na', evidence: 'Google Consent Mode not detected.' };
      const ungated = (ctx.inventory.trackers || []).filter((t) => !t.gated && /google/i.test(t.name));
      return ungated.length ? { status: 'partial', evidence: `Consent Mode default=denied, but Google tags load before consent (${ungated.map((t) => t.name).join(', ')}).` } : { status: 'pass', evidence: 'Consent Mode used together with tag blocking.' };
    }
    case 'legal-form': {
      const e = ctx.entity;
      if (e.kind === 'company') return { status: 'pass', evidence: `Operator: "${e.evidence.slice(0, 120)}"` };
      if (e.kind === 'sole-trader') return { status: 'manual', evidence: `Looks like a sole trader (${e.fromNip ? 'a NIP without any company form' : `"${e.evidence}"`}): the owner's first and last name with the business name are required; a company form is not.` };
      const t = ctx.texts.any;
      for (const p of c.patterns) if (rx(p).test(t)) return { status: 'manual', evidence: `A legal form appears only next to another company (${snippet(t, rx(p)).slice(0, 100)}${e.ignored.length ? `, e.g. ${e.ignored[0].slice(0, 80)}` : ''}); the operator's own name and form were not found.` };
      return miss('No operator name with a legal form, and no sole-trader details (owner\'s name and tax or register number), found.');
    }
    case 'pl-registry': {
      const e = ctx.entity;
      if (e.kind === 'sole-trader') return { status: 'na', evidence: 'Sole trader: entered in CEIDG, not in the KRS, and identified by the NIP (see PL-03). REGON is not required on the website.' };
      if (e.kind !== 'company') return { status: 'manual', evidence: 'The legal form of the operator was not found: companies in the KRS must show the KRS number and registry court; sole traders only need the NIP.' };
      if (!e.form.krs) return { status: 'na', evidence: `Operator form "${e.form.name}" is not entered in the Polish KRS.` };
      for (const p of c.patterns) {
        const re = rx(p);
        if (re.test(ctx.texts.any)) return { status: 'pass', evidence: `Found: ${snippet(ctx.texts.any, re).slice(0, 140)}` };
      }
      return miss(`The operator is a ${e.form.name} ("${e.evidence.slice(0, 80)}"), entered in the KRS, but no KRS number was found.`);
    }
    case 'eu-representative': {
      const top = ctx.jurisdictions.list?.[0];
      // Only a clear non-EU operator needs one: a low-confidence foreign signal (an en-US language tag, a USD price)
      // or any EU country with medium or high confidence means the operator is not established outside the EU.
      const euOperator = (ctx.jurisdictions.list || []).some((j) => countryInfo(j.code).eu && j.confidence !== 'low');
      if (!ctx.jurisdictions.eu || !top || countryInfo(top.code).eu || top.confidence === 'low' || euOperator) return { status: 'na', evidence: 'Operator appears to be in the EU (or the site does not target the EU).' };
      const re = rx('EU representative|representative in the (EU|European Union)|art(icle)?\\.? ?27|EU-Vertreter|représentant (dans l\'UE|européen)');
      // Where the operator is established is a heuristic, and art. 27(2) exempts occasional low-risk processing:
      // a missing representative is PARTIAL with a request to confirm, never FAIL.
      return re.test(ctx.texts.privacy || ctx.texts.any) ? { status: 'pass', evidence: 'EU representative named.' } : { status: rule.missing === 'fail' ? 'partial' : rule.missing, evidence: `Operator signals point to ${countryInfo(top.code).name} while EU users are targeted; no EU representative named. Confirm where the operator is established and whether the art. 27(2) exemption (occasional, low-risk processing) applies.` };
    }
    case 'manual':
      return { status: 'manual', evidence: c.how };
    default:
      return { status: 'manual', evidence: `Unknown check type ${c.type}.` };
  }
}


function applies(rule, ctx) {
  return rule.appliesTo.includes('all') || rule.appliesTo.some((t) => ctx.siteTypes.includes(t));
}

/** Rules that depend on the operator's legal form: N/A for sole traders, MANUAL when the form is unknown. */
function entityGate(rule, ctx) {
  if (!rule.entity) return null;
  const e = ctx.entity;
  if (e.kind === 'company' && e.form?.[rule.entity]) return null;
  if (e.kind === 'company') return { status: 'na', evidence: `Not applicable to the operator's form (${e.form.name}).` };
  if (e.kind === 'sole-trader') return { status: 'na', evidence: `Not applicable: the operator looks like a sole trader (${e.fromNip ? 'NIP without a company form' : `"${e.evidence}"`}).` };
  const others = e.ignored.length ? ` Other companies named on the site (not the operator): ${e.ignored.map((s) => `"${s.slice(0, 60)}"`).join('; ')}.` : '';
  return { status: 'na', evidence: `Not applicable: the operator's own legal form was not found.${others}` };
}

/** Withdrawal rules when the site says the right of withdrawal does not apply to its products. */
function withdrawalOverride(rule, ctx, r) {
  const w = ctx.withdrawal;
  if (!rule.withdrawal || (r.status !== 'fail' && r.status !== 'partial')) return r;
  // National law is cited only for its country: a German shop is not pointed at the Polish consumer-rights act.
  const pl = (ctx.jurisdictions?.list || []).some((j) => j.code === 'PL' && j.confidence !== 'low');
  if (w.allExcluded) {
    const basis = `CRD art. 16 and art. 6(1)(k)${pl ? '; in Poland art. 38 ust. 1 pkt 3 ustawy o prawach konsumenta for personalised goods' : ''}`;
    if (rule.withdrawal === 'info') return { status: 'pass', evidence: `The site says the right of withdrawal does not apply: "${w.excluded.slice(0, 120)}". For excluded goods (${basis}) this statement is the information the law requires.` };
    return { status: 'manual', evidence: `The site says the right of withdrawal does not apply ("${w.excluded.slice(0, 100)}")${w.personalised ? ` and sells personalised products ("${w.personalised.slice(0, 60)}")` : ''}. A withdrawal form or function is only needed for products that can be withdrawn from; confirm that every product is excluded.` };
  }
  if (w.personalised && !w.excluded && rule.withdrawal === 'info') {
    return { ...r, evidence: `${r.evidence} Personalised products seen ("${w.personalised.slice(0, 60)}"): if the right of withdrawal does not apply to them (CRD art. 16(c)${pl ? '; art. 38 ust. 1 pkt 3 ustawy o prawach konsumenta' : ''}), say so clearly before the order; that statement satisfies this row for those products.` };
  }
  return r;
}

const day = (d) => d.toISOString().slice(0, 10);

/** Rules with a start or end date: MANUAL before they apply, N/A after they stop applying. */
function dateGate(rule, ctx, r) {
  const today = day(ctx.now);
  if (rule.effectiveUntil && today > rule.effectiveUntil) return { status: 'na', evidence: `No longer applies (until ${rule.effectiveUntil}).` };
  if (rule.effectiveFrom && today < rule.effectiveFrom) return { status: 'manual', evidence: `Applies from ${rule.effectiveFrom}, not yet in force: prepare for it. Current state: ${r.evidence}` };
  return r;
}

/**
 * The EU-wide and site-type checklists read keywords in eight languages. On a page in another language a missing
 * keyword says nothing about the page, so the row is MANUAL instead of FAIL. National modules are written in their
 * own language and are not gated.
 */
function langGate(rule, ctx, r, setCode) {
  if (r.status !== 'fail' && r.status !== 'partial') return r;
  if (setCode !== 'EU' && !setCode.startsWith('type:')) return r;
  const c = rule.check;
  if (!['text', 'count', 'link'].includes(c.type)) return r;
  const where = c.type === 'link' ? 'site' : c.where;
  const code = ctx.textLang(where);
  if (unsupportedLang(code)) return { status: 'manual', evidence: langNote(code, where === 'site' || where === 'any' || where === 'home' ? 'site' : `${where} page`) };
  if (!code && c.type === 'count' && /^0\//.test(r.evidence)) return { status: 'manual', evidence: `None of the elements were found and the language of the ${where} page could not be determined; check it manually.` };
  return r;
}

/**
 * A national module reads keywords in its country's language. When the audited version of the site is in another
 * language (the homepage redirected to /en/) and hreflang names a version in the country's language, a missing keyword
 * says nothing about that version: the row is MANUAL and points at it.
 */
function altLangGate(rule, ctx, r, setCode) {
  if (r.status !== 'fail' && r.status !== 'partial') return r;
  const want = COUNTRY_LANGS[setCode];
  if (!want || !['text', 'count', 'link', 'lang'].includes(rule.check.type)) return r;
  const where = rule.check.type === 'link' ? 'site' : rule.check.where || 'any';
  const code = rule.check.type === 'lang' ? primaryLang(ctx.pageOf(where)?.lang) || ctx.textLang(where) : ctx.textLang(where);
  if (!code || want.includes(code)) return r;
  const alt = (ctx.ev.html?.hreflang || []).find((h) => want.includes(primaryLang(h.lang)) && h.href);
  if (!alt) return r;
  return { status: 'manual', evidence: `The audited version is in ${langName(code)}; a ${langName(primaryLang(alt.lang))} version exists at ${alt.href} (hreflang) and was not read. Check it there, or run: kagicyber audit ${alt.href}. Result on the audited version: ${r.evidence}` };
}

/**
 * Regulator guidance gives at most PARTIAL in the EU-wide checklists (a national module whose regulator enforces it
 * may still FAIL); good practice is never a failure, carries no weight and has no penalty.
 */
function kindGate(rule, r, setCode) {
  if (rule.kind === 'practice' && (r.status === 'fail' || r.status === 'partial')) return { status: 'partial', evidence: `Recommended (not a legal requirement). ${r.evidence}` };
  if (rule.kind === 'guidance' && r.status === 'fail' && (setCode === 'EU' || setCode.startsWith('type:'))) return { status: 'partial', evidence: `${r.evidence} (Regulator guidance, not a rule written in the law itself.)` };
  return r;
}

/**
 * The EU checklists on an operator that looks established outside the EU/EEA (a Toronto pizzeria, a US restaurant):
 * EU law binds it only under GDPR art. 3(2) and the targeting tests of the consumer directives, which a scan cannot
 * settle. A failure is PARTIAL with that condition stated.
 */
/**
 * Subscription rules look for a subscription in what the site offers, and company-form rules ("(?c)GmbH|AG") for
 * the operator's own form, not in the privacy or cookie texts that name processors and newsletters.
 */
export function triggerHay(rule, ctx) {
  if (rule.trigger.includes(P.subscription) && typeof ctx.offerText === 'string') return ctx.offerText;
  if (rule.trigger.startsWith('(?c)') && typeof ctx.operatorText === 'string') return ctx.operatorText;
  return ctx.triggerText;
}

function scopeGate(setCode, ctx, r) {
  if (r.status !== 'fail' || !(setCode === 'EU' || setCode.startsWith('type:'))) return r;
  const top = outsideEu(ctx.jurisdictions);
  if (!top) return r;
  const where = top.confidence === 'low' ? `outside the EU (weak signals: ${top.name})` : `in ${top.name}`;
  return { status: 'partial', evidence: `${r.evidence} The operator looks established ${where}: EU law applies only if it targets people in the EU (GDPR art. 3(2); for consumer law, an offer directed at EU consumers).` };
}

function setName(code, fallback) {
  if (code.startsWith('type:')) return fallback;
  if (code === 'EU') return 'European Union (extended checklist)';
  if (code.startsWith('US-')) return NAMES[code];
  return countryInfo(code).name;
}

/**
 * Evaluate all applicable rule sets.
 * @param {object} result  audit result with evidence, compliance.checks, inventory, findings, jurisdictions
 * @param {{include?:string[], siteTypes?:string[], penaltyJurisdiction?:string}} opts
 * @returns {{sets:object[], results:object[], folded:Record<string,string[]>}}
 */
export function evaluateLaw(result, opts = {}) {
  const ctx = buildContext(result);
  if (opts.siteTypes?.length) ctx.siteTypes = [...new Set([...ctx.siteTypes.filter((t) => t !== 'company'), ...opts.siteTypes])];
  const core = Object.fromEntries((result.compliance?.checks || []).map((c) => [c.key, c]));
  const coreById = Object.fromEntries((result.compliance?.checks || []).map((c) => [c.id, c]));
  const pj = opts.penaltyJurisdiction || result.penaltyJurisdiction || 'EU';
  const folded = {};
  const fold = (checkId, label, basis) => {
    if (!checkId || !basis) return;
    (folded[checkId] ||= []);
    const line = `${label}: ${basis}`;
    if (!folded[checkId].includes(line)) folded[checkId].push(line);
  };
  const sets = [];
  const results = [];
  for (const set of selectRules({ jurisdictions: ctx.jurisdictions, siteTypes: ctx.siteTypes, include: opts.include || [] })) {
    const name = setName(set.code, set.name);
    const label = set.code.startsWith('type:') ? name.split(' (')[0] : set.code === 'EU' ? 'EU' : name;
    const rows = [];
    for (const rule of set.rules) {
      if (!applies(rule, ctx)) continue;
      if (COVERED_BY_CORE[rule.id] && coreById[COVERED_BY_CORE[rule.id]]) continue;
      if (rule.check.type === 'signal' && core[rule.check.check]) {
        // A national basis is added to the core check only where the rule applies (e.g. Québec-only law).
        const triggered = !rule.trigger || rx(rule.trigger).test(triggerHay(rule, ctx));
        if (set.code !== 'EU' && triggered && !entityGate(rule, ctx)) fold(core[rule.check.check].id, label, KIND_LABEL[rule.kind] ? `${rule.basis} (${KIND_LABEL[rule.kind].toLowerCase()})` : rule.basis);
        continue;
      }
      const raw = entityGate(rule, ctx) || (rule.trigger && !rx(rule.trigger).test(triggerHay(rule, ctx)) ? { status: 'na', evidence: 'Not applicable: no trigger found on the site.' } : withdrawalOverride(rule, ctx, evaluateRule(rule, ctx)));
      const r = raw.status === 'na' ? raw : scopeGate(set.code, ctx, kindGate(rule, dateGate(rule, ctx, altLangGate(rule, ctx, langGate(rule, ctx, raw, set.code), set.code)), set.code));
      const basis = KIND_LABEL[rule.kind] ? `${KIND_LABEL[rule.kind]}: ${rule.basis}` : rule.basis;
      const row = { id: rule.id, set: set.code, title: rule.title, weight: rule.kind === 'practice' ? 0 : rule.weight, status: r.status, evidence: r.evidence, basis, fix: rule.fix, verify: rule.verify, note: rule.note, kind: rule.kind };
      if (rule.source?.length) row.source = rule.source;
      if (rule.checked) row.checked = rule.checked;
      if (rule.effectiveFrom) row.effectiveFrom = rule.effectiveFrom;
      row.maxPenalty = rule.kind === 'practice' ? null : 'penalty' in rule ? rule.penalty : rowPenalty(row, set.code, pj);
      rows.push(row);
      results.push(row);
    }
    if (rows.length) sets.push({ code: set.code, name, kind: set.code === 'EU' ? 'eu' : set.code.startsWith('type:') ? 'site-type' : 'jurisdiction', results: rows, ...complianceScore(rows) });
  }
  return { sets, results, folded };
}
