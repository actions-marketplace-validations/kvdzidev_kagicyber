import { readFileSync } from 'node:fs';
import { penaltyForArea } from '../penalties.js';

const DATA = JSON.parse(readFileSync(new URL('../../data/penalties.json', import.meta.url), 'utf8'));

/**
 * Rules the legal verification (checked 2026-12-07) found to carry no legal duty and therefore no penalty, even
 * if a rule file still lists them as law: FIN-05 (ad-click parameters), EU-A11 (security.txt), SHOP-09 (link to
 * the closed ODR platform), AU-02 (ABN on the website), JP-03 (Japanese-language pages).
 */
const NO_PENALTY = new Set(['FIN-05', 'EU-A11', 'SHOP-09', 'AU-02', 'JP-03']);

const matches = (e, id) => e.triggers.some((t) => id === t || id.startsWith(t));
const noPenalty = (r) => r.kind === 'practice' || r.maxPenalty === null || NO_PENALTY.has(r.id);

/** Map failing or partial rows to the statutory maximum penalties of each jurisdiction (JSON summary). */
export function penaltyExposure(sets, results) {
  const bad = results.filter((r) => (r.status === 'fail' || r.status === 'partial') && !noPenalty(r));
  const out = [];
  for (const set of sets) {
    const entries = DATA[set.code];
    if (!Array.isArray(entries)) continue;
    for (const e of entries) {
      const hits = bad.filter((r) => matches(e, r.id));
      if (hits.length) out.push({ jurisdiction: set.code, name: set.name, law: e.law, max: e.max, triggeredBy: [...new Set(hits.map((h) => h.id))] });
    }
  }
  return out;
}

export const PENALTY_DATA = DATA;

/**
 * Fallback only: guess the legal area from the rule title and basis when no penalty entry lists the rule.
 * Results are marked "(approximate)". Explicit `triggers` in data/penalties.json are preferred for every rule.
 */
const AREA_RULES = [
  ['financial', /PSD2|MiFID|MiCA|\bCFD\b|\bKNF\b|BaFin|consumer credit|credit ads?\b|2008\/48|2023\/2225|\bAML\b|\bKYC\b|2015\/849|financial ADR|financial supervisor/i],
  ['platform', /\bDSA\b|2022\/2065|Online Safety Act|ECA Digital|likely used by minors|age assurance/i],
  // GDPR art. 8 (children's consent) and art. 27 (EU representative) are in the lower tier of art. 83(4).
  ['controller', /parental consent|digital consent|age of (digital )?consent|GDPR art\. (8|27)\b|EU representative/i],
  ['data', /Data Act|2023\/2854/i],
  ['marketing', /e-mail marketing|2002\/58\/EC art\. 13|newsletter|unsolicited|CAN-SPAM|CASL|Spam Act|commercial messages|İYS/i],
  ['ai', /\bAI\b|artificial intelligence|chatbot|KI-|deepfake/i],
  ['accessibility', /accessib|dostępn|barrierefrei|WCAG|EAA|BFSG/i],
  ['cookies', /cookie|tracker|pixel|banner|ePrivacy|TDDDG|PECR|\bGPC\b|Global Privacy Control|do not sell|wiretap|CIPA/i],
  ['transparency', /Datenschutz|DSGVO|privacy|privacidad|privacidade|informativa|aviso de privacidad|tratamiento de datos|personal (data|information)|données|Do Not Track|CalOPPA|APPI|PIPEDA|Health|biometric|PAIA|CNDP|PDPC|opt-out|profiling|sensitive/i],
  ['consumer', /local language|in (Italian|German|French|Spanish|Portuguese|Castilian|Polish)\b|Content in|Information in|Toubon|language information|consumer|withdraw|order button|ordering|price|pricing|checkout|review|subscription|warranty|guarantee|delivery|refund|cancellation|renewal|regret|arrepentimiento|reclama|complaint|cooling-off|\bODR\b|dark pattern|button|UOKiK|DGCCRF|Omnibus|GPSR|ANPC|PQR|청약철회/i],
  ['operator', /imprint|impressum|operator|identity|trader|mentions légales|aviso legal|regulamin|registration|register|registro|KRS|NIP|VAT|BTW|IVA|IČO|KvK|KBO|BCE|\bCRO\b|\bCUI\b|NIPC|SIREN|RCS|MERS[İI]S|ETB[İI]S|\bUID\b|CNPJ|\bABN\b|cégjegyzék|company (name|number)|registered office|chamber|KSH|share capital|tokushoho|Commercial Transactions|ICP filing|website disclosures|2000\/31|e-commerce|electronic contact|LCEN|DDG|UŚUDE/i],
  ['transparency', /GDPR|controller|retention|DPO|art\. 13|notice|terms/i],
];

const GENERIC = 'Set by national law (verify)';

/**
 * Maximum penalty for one rule row: the penalty table entries that list the rule first (national entries before
 * EU ones for site-type checklists), then an approximate area default. Returns null for rules without a penalty.
 */
export function rowPenalty(r, setCode, fallbackJ) {
  if (NO_PENALTY.has(r.id)) return null;
  const tables = setCode.startsWith('type:')
    ? [DATA[fallbackJ], DATA.EU]
    : [DATA[setCode] || (setCode.startsWith('US-') ? DATA.US : null)];
  for (const table of tables) {
    const hits = (Array.isArray(table) ? table : []).filter((e) => matches(e, r.id));
    if (hits.length) return hits.map((e) => `${e.law}: ${e.max}`).join('; ');
  }
  const text = `${r.title} ${r.basis || ''}`;
  const area = (AREA_RULES.find(([, re]) => re.test(text)) || ['lawfulness'])[0];
  const j = setCode.startsWith('type:') || setCode === 'EU' ? fallbackJ : setCode.startsWith('US-') ? 'US' : setCode;
  const guess = penaltyForArea(area, j) || penaltyForArea(area, 'EU');
  return guess && guess !== GENERIC ? `${guess} (approximate)` : guess || 'Set nationally (verify)';
}
