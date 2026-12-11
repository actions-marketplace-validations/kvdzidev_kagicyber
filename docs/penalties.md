# Maximum penalties

Every compliance row in the report shows the maximum penalty for its area in the jurisdiction KagiCyber selects: the strongest detected country (from language, domain, currency, phone prefixes and company identifiers) or the one you pass with `--country`. If no country is detected, EU ceilings are shown.

These are statutory ceilings, not predictions. Regulators usually start with guidance or small fines, and many duties are enforced through orders, civil claims or criminal courts rather than administrative fines; the penalty texts say which. The amounts were checked against primary sources on 7 December 2026. Entries marked (verify) still need confirmation in a primary source, and approximate matches by legal area are marked "(approximate)". Good-practice rows and rules the law attaches no penalty to show none. Not legal advice.

| Area | Checks | EU default | National values |
|---|---|---|---|
| Transparency | C-02, C-03, C-04, C-05 | GDPR art. 83(5)(b): up to EUR 20M or 4% of worldwide turnover | PL (UODO), DK (court-imposed fines), GB (UK GDPR GBP 17.5M or 4%), CH (FADP, CHF 250,000 on individuals, on complaint), TR (KVKK), US (CCPA, FTC orders), CA (PIPEDA: no administrative fines; Québec P-39.1 up to CAD 10M or 2%), BR (LGPD) |
| Lawfulness | C-10 | GDPR art. 83(5)(a) | PL, DE (plus civil claims; Google Fonts: one plaintiff awarded EUR 100, mass claims held abusive), GB, CH, US, BR |
| Cookies | C-06, C-07, C-08, C-09 | Set nationally under the ePrivacy Directive; GDPR art. 83(5) where personal data are processed without a basis | PL (UKE, up to 3% of revenue), DE (TDDDG, EUR 300,000), AT (TKG, EUR 50,000), FR (CNIL, EUR 10M or 2%), IT (Garante), ES (LSSI-CE, up to EUR 30,000; EUR 150,000 only on repetition), NL (verify), IE (enforcement notice first), SE, DK, FI, HR, MT, RO, CZ, SK, GB (PECR, GBP 17.5M or 4%), US (CIPA litigation risk), CA (Québec) |
| Operator identity | C-01 | Set nationally, e.g. Germany EUR 50,000, France EUR 375,000 | PL (art. 595 KSH fine for board members; no administrative fine for art. 5 UŚUDE), DE (DDG § 33), AT (ECG, MedienG), FR (LCEN art. 1-2), ES (LSSI-CE leve up to EUR 30,000), IE (Companies Act), GB (SI 2015/17 reg 28), US (CAN-SPAM, marketing e-mail only) |
| Consumer law | C-11, C-12 | Set nationally; in coordinated CPC actions the maximum fine must be at least 4% of turnover or EUR 2M | PL (UOKiK, 10% of turnover; Trade Inspection for prices), DE (Art. 246e EGBGB, verify), AT (FAGG § 19), FR (DGCCRF), IT (AGCM, EUR 10M), GB (CMA, GBP 300,000 or 10% of worldwide turnover), US (FTC, only for violations of an FTC rule or order), CA (Competition Act) |
| Accessibility | C-14 (shops) | Set nationally under the EAA, e.g. Germany up to EUR 100,000; service microenterprises exempt | PL (art. 73, up to ten times the average salary), DE (BFSG § 37), GB (Equality Act claims), US (ADA, Unruh Act, litigation risk) |
| AI transparency | C-13 | AI Act art. 99(4)(g): up to EUR 15M or 3%; for SMEs whichever is lower | - |

The table lives in [`src/penalties.js`](../src/penalties.js). Rows from the EU checklist, the national modules and the site-type checklists first use the national penalty table in [`data/penalties.json`](../data/penalties.json) (linked to rule IDs), then this table by legal area. Corrections with a source link are very welcome.
