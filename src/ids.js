/**
 * Offline validation of business register and tax numbers by their check digits. Only identifiers with a published,
 * unambiguous checksum are tested; a number that passes is well-formed, not proof that it exists in the register
 * (that needs the register itself: KRS/CEIDG, Handelsregister, INSEE, VIES).
 */

const digits = (s) => String(s).replace(/\D/g, '');

const weighted = (d, weights) => weights.reduce((sum, w, i) => sum + w * Number(d[i]), 0);

/** Luhn, as used by the French SIREN and SIRET. */
function luhn(d) {
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
    sum += n;
  }
  return sum % 10 === 0;
}

const VALIDATORS = [
  {
    // Polish NIP: weights 6,5,7,2,3,4,5,6,7; the remainder mod 11 is the last digit (10 is never issued).
    type: 'NIP',
    re: /\bNIP\)?[:\s]*(?:PL)?\s?(\d{3}[- ]?\d{3}[- ]?\d{2}[- ]?\d{2}|\d{3}[- ]?\d{2}[- ]?\d{2}[- ]?\d{3})(?!\d)/g,
    valid: (d) => d.length === 10 && weighted(d, [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11 === Number(d[9]),
  },
  {
    // Polish REGON, 9 or 14 digits: remainder mod 11, with 10 counted as 0.
    type: 'REGON',
    re: /\bREGON\)?[:\s]*(\d{9}(?:\d{5})?)(?!\d)/g,
    valid: (d) =>
      d.length === 9
        ? (weighted(d, [8, 9, 2, 3, 4, 5, 6, 7]) % 11) % 10 === Number(d[8])
        : d.length === 14 && (weighted(d, [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8]) % 11) % 10 === Number(d[13]),
  },
  {
    // French SIREN (9 digits) and SIRET (14 digits): Luhn. La Poste's SIRETs (SIREN 356000000) use a different sum.
    type: 'SIREN/SIRET',
    re: /\b(?:SIREN|SIRET)\)?[:\s]*((?:\d[\s.]?){13}\d|(?:\d[\s.]?){8}\d)(?![\d])/g,
    valid: (d) => (d.length === 9 || d.length === 14) && (luhn(d) || d.startsWith('356000000')),
  },
  {
    // Italian Partita IVA: 11 digits, Luhn-style check digit.
    type: 'Partita IVA',
    re: /\b(?:P\.?\s?IVA|Partita IVA)\)?[:\s]*(?:IT)?\s?(\d{11})(?!\d)/gi,
    valid: (d) => d.length === 11 && luhn(d),
  },
  {
    // German USt-IdNr: DE + 9 digits, ISO 7064 MOD 11,10.
    type: 'USt-IdNr',
    re: /\bUSt-?Id(?:Nr)?\.?\)?[:\s]*DE\s?(\d{9})(?!\d)/gi,
    valid: (d) => {
      let p = 10;
      for (let i = 0; i < 8; i++) {
        const s = (Number(d[i]) + p) % 10 || 10;
        p = (2 * s) % 11;
      }
      return (11 - p) % 10 === Number(d[8]);
    },
  },
];

/** Every labelled identifier found in the text, with whether its check digit is right. */
export function checkIds(text) {
  const out = [];
  const seen = new Set();
  for (const v of VALIDATORS) {
    for (const m of String(text || '').matchAll(v.re)) {
      const d = digits(m[1]);
      const key = `${v.type}:${d}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ type: v.type, value: m[1].trim(), valid: v.valid(d) });
    }
  }
  return out;
}
