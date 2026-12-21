/**
 * MAXIMUM penalties per compliance area and jurisdiction, shown on every compliance row. They are statutory
 * maximums, not predictions, checked 2026-12-07 against the sources named in the legal-verification report.
 * Each text says what kind of sanction it is where that is known (administrative fine, criminal fine, court
 * fine, civil claim, litigation risk). Entries marked (verify) still need confirmation in a primary source.
 *
 * Areas
 *   transparency  privacy notice duties (GDPR art. 12-14)
 *   lawfulness    processing/transfer without a legal basis (GDPR art. 6, 44)
 *   controller    lower-tier GDPR duties (art. 8 children's consent, art. 27 EU representative): GDPR art. 83(4)
 *   cookies       storage/access on the device without consent (ePrivacy art. 5(3))
 *   operator      provider identification (E-Commerce Directive art. 5)
 *   consumer      consumer-information and unfair-practice rules (CRD, UCPD, Omnibus)
 *   accessibility European Accessibility Act and national equivalents
 *   ai            AI Act art. 50 transparency
 *   marketing     unsolicited electronic marketing (ePrivacy art. 13 and national law)
 *   financial     financial-services supervision (PSD2, MiFID II, consumer credit, MiCA)
 *   data          Data Act switching and export duties
 *   platform      online platform duties (DSA, UK Online Safety Act)
 */
const EU_EEA = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'NO', 'IS', 'LI']);
/** EEA states outside the EU: only the GDPR ceilings are certain; incorporation of the other acts is unverified. */
const EEA_ONLY = new Set(['NO', 'IS', 'LI']);
const GDPR_AREAS = new Set(['transparency', 'lawfulness', 'controller']);

const EU = {
  transparency: 'GDPR art. 83(5)(b) (art. 12-14): administrative fine up to EUR 20M or 4% of worldwide annual turnover, whichever is higher',
  lawfulness: 'GDPR art. 83(5)(a) and (c) (art. 6, 44-49): administrative fine up to EUR 20M or 4% of worldwide annual turnover, whichever is higher',
  controller: 'GDPR art. 83(4): administrative fine up to EUR 10M or 2% of worldwide annual turnover, whichever is higher',
  cookies: 'Set nationally under the ePrivacy Directive (art. 15a); no EU-wide cap. Where tracking means processing personal data without a legal basis, GDPR art. 83(5) applies: administrative fine up to EUR 20M or 4% of worldwide annual turnover, whichever is higher',
  operator: 'Set nationally (Directive 2000/31/EC art. 20), e.g. Germany up to EUR 50,000 (§ 33 DDG), France up to EUR 375,000 for legal entities (LCEN art. 1-2)',
  consumer: 'Set nationally. For widespread infringements handled in a coordinated CPC action (Regulation (EU) 2017/2394 art. 21), national law must set a MAXIMUM fine of at least 4% of annual turnover in the member states concerned, or at least EUR 2M where turnover is unknown (UCPD art. 13(3)-(4), CRD art. 24(3)-(4), from 28 May 2022)',
  accessibility: 'Set nationally (EAA art. 30), e.g. Germany up to EUR 100,000 (§ 37 BFSG); service microenterprises are exempt and brochure sites without consumer e-commerce are usually out of scope',
  ai: 'AI Act art. 99(4)(g): administrative fine up to EUR 15M or 3% of worldwide annual turnover, whichever is higher; for SMEs and start-ups whichever is lower (art. 99(6))',
  marketing: 'Set nationally (ePrivacy Directive art. 13 and 15a)',
  financial: 'Set nationally (PSD2 art. 103 and CCD2 art. 44 give no EU amounts). MiCA art. 111(3): national maximums of at least EUR 5M or, for legal entities, at least 3% (white papers and marketing communications), 5% (crypto-asset service providers) or 12.5% (token issuers) of annual turnover',
  data: 'Data Act art. 40: penalties set by each member state; data protection authorities impose GDPR-level fines only for chapters II, III and V (switching duties fall under national penalties)',
  platform: 'Digital Services Act art. 52(3): national cap of 6% of worldwide annual turnover (1% for incorrect information or refusing an inspection); for very large platforms the Commission up to 6% (art. 74)',
};

const UK_GDPR = 'UK GDPR: administrative fine up to GBP 17.5M or 4% of worldwide annual turnover, whichever is higher';
const LGPD = 'LGPD (ANPD): administrative fine up to 2% of revenue in Brazil, capped at BRL 50M per infraction';

const NATIONAL = {
  PL: {
    transparency: 'UODO (GDPR art. 83(5)): administrative fine up to EUR 20M or 4% of worldwide annual turnover, whichever is higher; public-finance units, research institutes and the NBP up to PLN 100,000, state and local cultural institutions up to PLN 10,000 (art. 102 of the Personal Data Protection Act)',
    lawfulness: 'UODO (GDPR art. 83(5)): administrative fine up to EUR 20M or 4% of worldwide annual turnover, whichever is higher; public-finance units, research institutes and the NBP up to PLN 100,000, state and local cultural institutions up to PLN 10,000 (art. 102 of the Personal Data Protection Act)',
    cookies: 'UKE (President of UKE, art. 444 ust. 1 pkt 82 and ust. 2 pkt 8 with art. 446 ust. 1 PKE): administrative fine up to 3% of the previous calendar year\'s revenue; also up to 300% of the monthly salary of the person managing the company (art. 444 ust. 4)',
    operator: 'sp. z o.o., P.S.A. and S.A.: fine of up to PLN 5,000 for board members for missing company data on the website, in a S.K.A. for a general partner who represents it (art. 595 § 1 KSH with art. 206 § 1, 374 § 1 and 127 § 5, criminal-law fine). Partnerships (sp.j., sp.k., sp.p.) and sole traders: no KSH fine. No administrative fine for art. 5 and art. 8 UŚUDE (terms not made available do not bind, art. 8 ust. 2). Omissions towards consumers: UOKiK administrative fine up to 10% of turnover (art. 106 ust. 1 pkt 4 uokik)',
    consumer: 'UOKiK (art. 24 and art. 106 ust. 1 pkt 4 of the competition and consumer protection act, Dz.U. 2025 poz. 1714): administrative fine up to 10% of the previous year\'s turnover (up to EUR 2M where turnover data are missing, art. 106 ust. 8). Price information: also the Trade Inspection (Inspekcja Handlowa) up to PLN 20,000, up to PLN 40,000 for at least three breaches within 12 months (art. 6 of the price information act)',
    accessibility: 'Art. 73 of the act of 26.04.2024 (Dz.U. 2024 poz. 731): administrative fine up to ten times the average monthly salary in the national economy, not more than 10% of the previous year\'s turnover; imposed by the President of PFRON or the market-surveillance authority (e-commerce: the minister for computerisation, art. 38 ust. 3 pkt 2); service microenterprises are exempt (art. 4 pkt 1)',
    marketing: 'UKE (President of UKE, art. 444 ust. 1 pkt 81 with art. 446 ust. 5 PKE): administrative fine up to 3% of revenue or up to PLN 1,000,000, whichever is higher; sending without consent is also an act of unfair competition (art. 398 ust. 4)',
    financial: 'KNF sanctions under the Polish financial-market acts (amount depends on the act, verify)',
  },
  DE: {
    cookies: 'TDDDG § 28 Abs. 1 Nr. 13 with Abs. 2: administrative fine up to EUR 300,000',
    lawfulness: 'GDPR art. 83(5): administrative fine up to EUR 20M or 4%; civil claims under GDPR art. 82 (LG München I, 3 O 17493/20, awarded one plaintiff EUR 100 for Google Fonts; mass claims held abusive, LG München I, 4 O 13063/22; questions pending before the CJEU after BGH VI ZR 258/24)',
    operator: 'DDG § 33 Abs. 2 Nr. 1 with Abs. 6 Nr. 3: administrative fine up to EUR 50,000, plus cease-and-desist letters (Abmahnung, civil) from competitors and associations',
    consumer: 'Art. 246e EGBGB: up to 4% of annual turnover for widespread infringements (verify), plus cease-and-desist letters (Abmahnung, civil)',
    accessibility: '§ 37 Abs. 2 BFSG: administrative fine up to EUR 100,000 (e.g. breach of § 14 Abs. 1); up to EUR 10,000 for other breaches',
  },
  AT: {
    operator: '§ 26 Abs. 1 Z 1 ECG: administrative fine up to EUR 3,000; § 27 Abs. 1 MedienG: up to EUR 20,000; company register data: coercive fines (Zwangsstrafen) of the register court (§ 14 Abs. 5 UGB, § 24 FBG)',
    cookies: '§ 188 Abs. 4 Z 24 TKG 2021: administrative fine up to EUR 50,000 (missing information contrary to § 165 Abs. 3); GDPR route up to EUR 20M or 4%',
    consumer: 'FAGG § 19 Abs. 1: administrative fine up to EUR 1,450 (e.g. missing withdrawal function, Z 6a); § 19 Abs. 3: up to 4% of annual turnover (EUR 2M where unknown) in actions under art. 21 of Regulation (EU) 2017/2394',
  },
  FR: {
    cookies: 'CNIL (Loi 78-17 art. 20 IV 7°): administrative fine up to EUR 10M or 2% of worldwide turnover, whichever is higher, for breaches of art. 82; EUR 20M / 4% only in the cases of GDPR art. 83(5)-(6)',
    operator: 'LCEN art. 1-2: 1 year and EUR 75,000 for individuals and managers; legal entities up to EUR 375,000 plus penalties under Code pénal art. 131-39 2° and 9° (criminal); missing RCS data: 4th-class petty offence (Code de commerce R123-237)',
    consumer: 'DGCCRF administrative fines: online termination (L215-1-1) up to EUR 15,000 for individuals / EUR 75,000 for legal entities; consumer-mediator information EUR 3,000 / 15,000 (L641-1); missing B2C terms of sale EUR 15,000',
  },
  IT: {
    cookies: 'Garante (Codice privacy art. 166(2): breaches of art. 122 fall under GDPR art. 83(5)): administrative fine up to EUR 20M or 4% of worldwide turnover',
    consumer: 'AGCM (Codice del consumo art. 27(9)): administrative fine EUR 5,000-10,000,000 per practice; art. 27(9-bis): up to 4% of annual turnover (EUR 2M where unknown) in actions under art. 21 of Regulation (EU) 2017/2394',
    operator: 'Missing Partita IVA on the homepage: EUR 258-2,065 (verify); art. 2250 c.c.: fine under art. 2630 c.c. (verify current amounts)',
  },
  ES: {
    cookies: 'LSSI-CE: cookies without information or consent are a minor (leve) infringement (art. 38.4 g)), administrative fine up to EUR 30,000 (art. 39.1); serious (grave, EUR 30,001-150,000) only on repetition within 3 years (art. 38.3 i))',
    operator: 'LSSI-CE: missing NIF or register data is a minor (leve) infringement (art. 38.4 b)), administrative fine up to EUR 30,000; a material breach of art. 10.1 a) or f) is serious (grave, art. 38.3 b)), EUR 30,001-150,000',
    consumer: 'TRLGDCU book I title IV and regional consumer laws (amounts depend on the region, verify); breaches of Ley 10/2025 fall under the same regime',
  },
  NL: {
    cookies: 'ACM / AP: up to EUR 900,000 per breach or 10% of turnover (verify); where personal data are processed, the AP under the GDPR up to EUR 20M or 4%',
  },
  IE: {
    cookies: 'S.I. 336/2011: a breach of reg. 5 is enforced by an enforcement notice (reg. 17); failing to comply with the notice is an offence with a class A fine on summary conviction (reg. 17(10), 27(1)); where personal data are processed, the DPC under the GDPR up to EUR 20M or 4%',
    marketing: 'S.I. 336/2011 reg. 13(15): class A fine on summary conviction; on indictment up to EUR 250,000 (legal entity) or EUR 50,000 (individual); each message is a separate offence (reg. 13(13)(b)) (criminal)',
    operator: 'Companies Act 2014 s. 151(6): category 4 offence by the company and every officer in default (criminal)',
  },
  SE: {
    cookies: 'LEK ch. 9 § 28: no administrative fee (not listed in ch. 12 § 1); PTS orders under ch. 11 § 6 (with a conditional fine, vite) and a criminal fine (böter) under ch. 13 § 2; where personal data are processed, IMY under the GDPR up to EUR 20M or 4%',
  },
  DK: {
    cookies: 'Cookie Order (BEK 1148/2011) § 5: criminal fine imposed by a court after a police report (no statutory cap)',
    transparency: 'GDPR via Databeskyttelsesloven § 41: court-imposed fines within the limits of GDPR art. 83 (Datatilsynet does not impose administrative fines); so far DKK 25,000-120,000',
    lawfulness: 'GDPR via Databeskyttelsesloven § 41: court-imposed fines within the limits of GDPR art. 83 (Datatilsynet does not impose administrative fines); so far DKK 25,000-120,000',
  },
  FI: {
    cookies: '917/2014 § 205: Traficom orders with a conditional fine (§ 330, § 332); an intentional breach is punishable by a criminal fine (§ 349); no administrative fee; the Data Protection Ombudsman under the GDPR where personal data are processed',
  },
  EE: {
    cookies: 'No national opt-in rule (ESS § 102(3) is opt-out); where personal data are processed, the Data Protection Inspectorate under the GDPR',
  },
  LV: {
    cookies: 'ISPL art. 7.1: no fine in the ISPL (orders under art. 13); the DVI under the GDPR where personal data are processed',
  },
  HR: {
    cookies: 'ZEK art. 170(1)(12): administrative fine EUR 13,270-132,720 for a legal entity (plus EUR 2,650-13,270 for the responsible person); AZOP under the GDPR',
  },
  MT: {
    cookies: 'S.L. 586.01 reg. 13: IDPC administrative fine up to EUR 23,293.73 per breach plus EUR 2,329.37 for each day it continues; GDPR where personal data are processed',
  },
  RO: {
    cookies: 'ANSPDCP, Legea 506/2004 art. 13: fine RON 5,000-100,000; for turnover above RON 5M up to 2% of turnover',
    consumer: 'ANPC under OG 21/1992 (verify)',
    operator: 'Sanction under Legea 31/1990 (verify)',
  },
  CZ: {
    cookies: 'ÚOOÚ: § 89(3) ZEK enforced with the GDPR, administrative fine up to EUR 20M or 4% (e.g. order of 18.07.2023 for CZK 602,000)',
    operator: 'Registry court fine up to CZK 100,000 after a request (§ 104, § 107 of Act No. 304/2013 Coll.) (verify)',
  },
  SK: {
    cookies: 'RÚ, § 124 ods. 3 of Act No. 452/2021 Z. z.: administrative fine from EUR 200 to 5% of turnover (non-entrepreneurs EUR 200-20,000)',
  },
  HU: {
    operator: 'Consumer-protection authority under Ektv. § 16/A (amount verify)',
  },
  GB: {
    transparency: UK_GDPR,
    lawfulness: UK_GDPR,
    cookies: 'PECR (from 5 Feb 2026, DUA Act 2025 s. 115, Sch. 13): administrative fine up to GBP 17.5M or 4% of worldwide turnover',
    operator: 'SI 2015/17 reg 28: criminal fine up to level 3 on the standard scale plus a daily default fine of up to one-tenth of level 3',
    consumer: 'CMA under the DMCCA 2024: administrative fine up to GBP 300,000 or, if higher, 10% of worldwide turnover; GBP 150,000 or 5% for breaching directions or undertakings',
    accessibility: 'Equality Act 2010: civil claims; no fixed cap',
    platform: 'Online Safety Act 2023 (Sch. 13 para 4): up to GBP 18M or 10% of qualifying worldwide revenue',
  },
  CH: {
    transparency: 'FADP art. 60: criminal fine up to CHF 250,000 on the responsible private individuals for an intentional breach of the information duties (art. 19, 21), on complaint only; art. 64: the company itself up to CHF 50,000 where identifying the individual would be disproportionate',
    lawfulness: 'FADP art. 61: criminal fine up to CHF 250,000 (intentional, on complaint) only for disclosure abroad without safeguards, non-compliant outsourcing or breach of the minimum data-security requirements; no criminal penalty for processing without a legal basis as such',
    operator: 'UWG art. 23 Abs. 1: intentional unfair competition under art. 3 (including lit. s), on complaint: custodial sentence of up to 3 years or a monetary penalty (criminal)',
    cookies: 'FMG art. 53: fine up to CHF 5,000 for other breaches of telecommunications law (whether it applies to art. 45c is unverified, verify)',
  },
  TR: {
    transparency: 'KVKK art. 18(1)(a) (clarification notice, art. 10): administrative fine TRY 85,437-1,709,200 (2026; amounts indexed every 1 January, 2027 values pending)',
  },
  US: {
    transparency: 'CCPA: USD 2,663 per violation, USD 7,988 if intentional or involving data of consumers under 16 (Civ. Code §1798.155(a), §1798.199.90(a), CPI 2025); FTC: orders for §5 deception, a civil penalty of up to USD 53,088 only for violations of an FTC rule or order',
    lawfulness: 'State privacy laws: typically up to USD 7,500 per violation (VA, TX), Colorado up to USD 20,000; CCPA USD 2,663 / 7,988 per violation',
    cookies: 'CIPA §631: private lawsuits, the greater of USD 5,000 per violation or 3x actual damages (§637.2(a)); from 1 Jan 2027 claims under §638.51 against private entities only by the Attorney General (SB 690) (litigation risk)',
    consumer: 'FTC: civil penalty up to USD 53,088 per violation of an FTC rule (ROSCA, Reviews Rule 16 CFR 465, CAN-SPAM) or order (16 CFR 1.98); otherwise injunctive orders',
    accessibility: 'Unruh Act: at least USD 4,000 per violation (Civ. Code §52(a), civil damages); ADA Title III: injunctions and attorney fees (litigation risk)',
    operator: 'No general imprint duty; CAN-SPAM requires a postal address in marketing e-mail (15 U.S.C. 7704(a)(5)(A)(iii)); FTC civil penalty up to USD 53,088 per e-mail',
  },
  CA: {
    transparency: 'PIPEDA: no administrative fines; OPC findings and Federal Court remedies; fines up to CAD 100,000 only for offences under s. 28; Bill C-36 (penalties up to CAD 10M or 3%) is at second reading. Québec P-39.1: administrative monetary penalties up to CAD 10M or 2% of worldwide turnover (s. 90.12), penal fines CAD 15,000-25M or 4% (s. 91)',
    cookies: 'Québec P-39.1: administrative monetary penalties up to CAD 10M or 2% of worldwide turnover (s. 90.12) for failures listed in s. 90.1; penal fines CAD 15,000-25M or 4% (s. 91). Outside Québec, PIPEDA has no administrative fines',
    consumer: 'Competition Act s. 74.1(1)(c): corporations, the greater of CAD 10M (CAD 15M for subsequent orders) and 3x the benefit or, if that cannot be determined, 3% of annual worldwide gross revenues (administrative monetary penalty)',
    marketing: 'CASL s. 20(4): administrative monetary penalty up to CAD 10M per violation (CAD 1M for individuals)',
  },
  MX: {
    transparency: 'LFPDPPP art. 59: fine of 100-160,000 UMA or 200-320,000 UMA; an additional 100-320,000 UMA for persistent breaches; up to double for sensitive data',
    consumer: 'LFPC art. 127 (art. 7 BIS, 34): fine MXN 760.89-2,434,847.42; art. 128 (art. 76 BIS): MXN 1,093.02-4,274,960.73; particularly serious cases MXN 228,266.96-6,391,474.56 and closure (art. 128 BIS)',
  },
  BR: {
    transparency: LGPD,
    lawfulness: LGPD,
    cookies: LGPD,
    consumer: 'CDC art. 56-57: fine of 200 to 3,000,000 UFIR',
    platform: 'ECA Digital (Lei 15.211/2025) art. 35: up to 10% of the group\'s revenue in Brazil or BRL 10-1,000 per user, at most BRL 50M per infraction',
  },
  AR: {
    transparency: 'Ley 25.326 art. 31: warning, suspension, fine (ARS 1,000-100,000 in the original text, verify) or closure of the database',
    consumer: 'Ley 24.240 (Disp. 954/2025 art. 7), amounts under art. 47 (verify)',
  },
  CO: {
    transparency: 'SIC (Ley 1581 art. 23): fine up to 2,000 SMMLV',
    consumer: 'SIC (Ley 1480 art. 61): fine up to 2,000 SMMLV',
  },
  CL: {
    transparency: 'From 15 Oct 2027 (Ley 21.719 art. 35): minor infringements up to 5,000 UTM, serious up to 10,000 UTM, very serious up to 20,000 UTM; up to 3x on repetition; large companies 2% / 4% of revenue. Until then Ley 19.628 applies',
  },
  JP: {
    transparency: 'APPI: no direct penalty for information gaps; first a PPC recommendation or order, then (for breaching an order) up to 1 year or JPY 1M and up to JPY 100M for companies (criminal; article numbering to check in e-Gov). The surcharge from the 2026 APPI amendment is announced, not yet in force',
    consumer: 'Tokushoho art. 12-6 (final confirmation screen): up to 3 years or JPY 3M, companies up to JPY 100M (criminal)',
  },
  KR: {
    transparency: 'PIPA: up to 3% of total revenue; up to 10% (art. 64-2(2), Act No. 21445, from 11 Sep 2026) for repeated intentional or grossly negligent breaches within 3 years, harm to 10 million or more people, or a breach after ignoring an order; KRW 5 billion where there is no revenue',
    lawfulness: 'PIPA: up to 3% of total revenue; up to 10% (art. 64-2(2), Act No. 21445, from 11 Sep 2026) for repeated intentional or grossly negligent breaches within 3 years, harm to 10 million or more people, or a breach after ignoring an order; KRW 5 billion where there is no revenue',
  },
  CN: {
    transparency: 'PIPL art. 66: up to CNY 1M if the violation is not corrected after an order (responsible persons CNY 10,000-100,000); in serious cases up to CNY 50M or 5% of the previous year\'s turnover',
    lawfulness: 'PIPL art. 66: up to CNY 1M if the violation is not corrected after an order (responsible persons CNY 10,000-100,000); in serious cases up to CNY 50M or 5% of the previous year\'s turnover',
    operator: 'Missing ICP number: CNY 5,000-50,000 after an order (Measures for the Administration of Internet Information Services)',
  },
  VN: {
    transparency: 'Law 91/2025/QH15: administrative fine up to VND 3 billion; cross-border transfers up to 5% of revenue; trading in personal data up to 10x the revenue',
    cookies: 'Decree 330/2026/ND-CP (from 19 Aug 2026): consent violations up to VND 70M',
  },
  PH: {
    transparency: 'Data Privacy Act 2012: criminal penalties and NPC administrative fines (amounts verify)',
  },
  SG: {
    transparency: 'PDPA: up to SGD 1M or, where annual Singapore turnover exceeds SGD 10M, 10% of that turnover, whichever is higher (s. 48J, verify)',
  },
  ID: {
    transparency: 'PDP Law: administrative fine up to 2% of annual revenue (through the PDP Agency); criminal penalties after Law No. 1/2026 (verify); access blocking for a missing PSE registration',
  },
  IN: {
    transparency: 'DPDP schedule (mostly from 13 May 2027): up to INR 250 crore (security safeguards), INR 200 crore (breach notification; children), INR 150 crore (significant data fiduciaries); until then IT Act s. 43A and the Consumer Protection Act 2019',
  },
  AU: {
    transparency: 'Privacy Act s. 13G: civil penalty up to the greater of AUD 50M, 3x the benefit or 30% of adjusted turnover; infringement notices for APP 1.3/1.4: AUD 21,840 (60 units), AUD 72,800 for listed companies',
    consumer: 'Australian Consumer Law: civil penalty up to the greater of AUD 100M, 3x the benefit or 30% of adjusted turnover (from 28 Mar 2026; previously AUD 50M)',
  },
  NZ: {
    transparency: 'Privacy Act 2020: no administrative fines; compliance notices and the Human Rights Review Tribunal; offences up to NZD 10,000 (verify s. 212)',
  },
  SA: {
    transparency: 'PDPL art. 35-36: warning or administrative fine up to SAR 5M, doubled on repetition; disclosing sensitive data to cause harm or for gain up to 2 years and/or SAR 3M (criminal)',
    lawfulness: 'PDPL art. 35-36: warning or administrative fine up to SAR 5M, doubled on repetition; disclosing sensitive data to cause harm or for gain up to 2 years and/or SAR 3M (criminal)',
    operator: 'E-Commerce Law art. 18: warning; fine up to SAR 1,000,000; suspension; blocking of the store',
    consumer: 'E-Commerce Law art. 18: warning; fine up to SAR 1,000,000; suspension; blocking of the store',
  },
  AE: {
    consumer: 'Federal Law 15/2020: AED 100,000 per listed violation (e.g. information, advertisements and contracts in Arabic)',
    transparency: 'PDPL: sanctions to be set by Cabinet resolution, none in force (verify); DIFC USD 10,000-100,000; ADGM up to USD 28M',
  },
  EG: {
    transparency: 'Law 151/2020: fines EGP 100,000-5,000,000 depending on the breach (controller duties EGP 300,000-3M; no DPO EGP 200,000-2M; licence EGP 500,000-5M); imprisonment in some cases; doubled on repetition',
    consumer: 'Law 181/2018 art. 64: fine EGP 10,000-500,000 or the value of the product',
  },
  IL: {
    accessibility: 'Court compensation without proof of damage, reported as NIS 50,000 (verify)',
    transparency: 'Privacy Protection Act after Amendment 13 (from 14 Aug 2025): higher penalties; up to NIS 10,000 per breach without proof of damage (s. 15A) (verify)',
  },
  NG: {
    transparency: 'NDPA s. 48: data controllers and processors of major importance up to the higher of NGN 10M or 2% of annual gross revenue; others up to the higher of NGN 2M or 2%',
    lawfulness: 'NDPA s. 48: data controllers and processors of major importance up to the higher of NGN 10M or 2% of annual gross revenue; others up to the higher of NGN 2M or 2%',
  },
  ZA: {
    transparency: 'POPIA: administrative fine up to ZAR 10M (s. 109); a fine or up to 10 years only for specific offences (s. 107(a)), otherwise up to 12 months',
    lawfulness: 'POPIA: administrative fine up to ZAR 10M (s. 109); a fine or up to 10 years only for specific offences (s. 107(a)), otherwise up to 12 months',
    consumer: 'ECT Act: no fine; the consumer may cancel within 14 days (s. 43(3)) and complain under s. 49',
    operator: 'ECT Act: no fine; the consumer may cancel within 14 days (s. 43(3)) and complain under s. 49',
  },
  KE: {
    transparency: 'Data Protection Act s. 63: administrative fine up to KES 5M or 1% of turnover, whichever is lower; offences under s. 73: up to KES 3M and/or 10 years',
    lawfulness: 'Data Protection Act s. 63: administrative fine up to KES 5M or 1% of turnover, whichever is lower; offences under s. 73: up to KES 3M and/or 10 years',
  },
  MA: {
    lawfulness: 'Loi 09-08: processing without a CNDP declaration or authorisation, fine MAD 10,000-100,000 (art. 52); doubled for legal entities (art. 64) and on repetition (art. 65)',
    consumer: 'Loi 31-08 art. 177: fine MAD 1,200-10,000 for missing distance-selling information',
  },
};

export const CHECK_AREA = {
  'operator-identity': 'operator',
  'privacy-linked': 'transparency',
  'privacy-readable': 'transparency',
  'privacy-content': 'transparency',
  'form-notice': 'transparency',
  'consent-mechanism': 'cookies',
  'trackers-before-consent': 'cookies',
  'tracking-cookies-first-response': 'cookies',
  'cookie-info': 'cookies',
  'embeds-before-consent': 'lawfulness',
  'terms-linked': 'consumer',
  reviews: 'consumer',
  'ai-disclosure': 'ai',
  'a11y-basics': 'accessibility',
};

/** Pick the jurisdiction whose penalties apply: forced country, else the strongest detected one. */
export function penaltyJurisdiction(jurisdictions, forced) {
  if (forced) return forced.toUpperCase();
  const top = (jurisdictions?.list || []).find((j) => j.confidence !== 'low');
  return top ? top.code : 'EU';
}

export function maxPenalty(checkKey, jurisdiction) {
  return penaltyForArea(CHECK_AREA[checkKey], jurisdiction);
}

/** Maximum penalty for a legal area in a jurisdiction; outside the EU/EEA without a national value: "Set by national law (verify)". */
export function penaltyForArea(area, jurisdiction) {
  if (!area) return null;
  const nat = NATIONAL[jurisdiction] || {};
  if (nat[area]) return nat[area];
  if (!jurisdiction || jurisdiction === 'EU' || EU_EEA.has(jurisdiction)) {
    if (!EU[area]) return null;
    return EEA_ONLY.has(jurisdiction) && !GDPR_AREAS.has(area) ? `${EU[area]} (EEA incorporation to verify)` : EU[area];
  }
  return 'Set by national law (verify)';
}

export const PENALTY_AREAS = { EU, NATIONAL };
