import { EU, SHOP, SAAS, FINTECH } from './eu.js';
import { EUROPE, EU_MEMBERS, euGeneric } from './europe.js';
import { WORLD } from './world.js';

export const NAMES = {
  'US-CA': 'California (CalOPPA / CCPA / CIPA)',
  'US-STATES': 'Other US state privacy laws',
};

/** All jurisdiction modules: code → rules. EU members without a module get local-language + consent rules. */
export function jurisdictionModules() {
  const mods = { ...EUROPE, ...WORLD };
  for (const code of EU_MEMBERS) {
    const own = mods[code] || [];
    const gen = euGeneric(code).filter((g) => {
      if (g.id.endsWith('-C')) return !own.some((r) => r.check.type === 'signal' && r.check.check === 'trackers-before-consent');
      if (g.id.endsWith('-L')) return !own.some((r) => r.check.type === 'lang');
      return true;
    });
    if (gen.length) mods[code] = [...own, ...gen];
  }
  return mods;
}

export const BASELINE = { EU };
export const SITE_TYPES = { shop: SHOP, saas: SAAS, fintech: FINTECH };
export const SITE_TYPE_NAMES = {
  shop: 'Online shop checklist (withdrawal, Omnibus, GPSR, EAA)',
  saas: 'SaaS and platform checklist (DSA, account deletion, Data Act)',
  fintech: 'Fintech checklist (licence, credit ads, MiCA, ADR)',
};

export function allRules() {
  const out = [...EU, ...SHOP, ...SAAS, ...FINTECH];
  for (const rules of Object.values(jurisdictionModules())) out.push(...rules);
  return out;
}

/** Pick the rule sets that apply to a site. */
export function selectRules({ jurisdictions, siteTypes, include = [] }) {
  const mods = jurisdictionModules();
  const codes = new Set(include);
  // National modules for medium and high confidence only. A low-confidence signal (one language tag, one price in
  // USD, one phone prefix) is not enough to apply a country's law; it is used only when nothing stronger exists,
  // and then only the strongest one, and only when it clearly leads: on a tie (an en-US tag next to hreflang pl and
  // de) no country's law is guessed, and the EU or global baseline applies.
  const ranked = jurisdictions.list || [];
  const strong = ranked.filter((j) => j.confidence !== 'low');
  const [top, next] = ranked;
  // One point (an en-US tag, which templates ship by default; one phone prefix) is never enough on its own: a Toronto
  // pizzeria with lang="en-US" is not under US state law.
  const leads = top && (top.points === undefined || top.points >= 2) && (!next || top.points === undefined || next.points === undefined || top.points > next.points);
  for (const j of strong.length ? strong : include.length || !leads ? [] : [top]) codes.add(j.code);
  const sets = [];
  // The EU checklist applies to an EU country, to the global baseline, and when only weak signals exist (an en-US tag
  // on an Estonian company's site is not proof that the EU is out of scope).
  if (jurisdictions.eu || jurisdictions.global || !strong.length || [...codes].some((c) => EU_MEMBERS.includes(c))) sets.push({ code: 'EU', name: 'European Union', rules: EU });
  for (const code of codes) {
    if (mods[code]) sets.push({ code, name: code, rules: mods[code] });
    if (code === 'US') {
      sets.push({ code: 'US-CA', name: NAMES['US-CA'], rules: mods['US-CA'] });
      sets.push({ code: 'US-STATES', name: NAMES['US-STATES'], rules: mods['US-STATES'] });
    }
  }
  // With no country signals no national law is guessed: a US company was getting FAILs from the UK module (Companies
  // House, ICO). The note on `jurisdictions` tells the user to add --include.
  // The shop, SaaS and fintech checklists cite EU law (CRD, DSA, CCD2): they apply with the EU set only, not to a
  // UK-only bank or a US-only SaaS.
  const euSet = sets.some((s) => s.code === 'EU');
  for (const t of euSet ? siteTypes : []) if (SITE_TYPES[t]) sets.push({ code: `type:${t}`, name: SITE_TYPE_NAMES[t], rules: SITE_TYPES[t], type: t });
  return sets;
}
