import { R, link, text, count, signal, lang, hasLang, manual, P } from './dsl.js';

/** Date of the legal verification these rules were last checked against (primary sources marked [O] in the report). */
const CHECKED = '2026-12-07';
/** source + checked for rules whose verdict rests on a primary source. */
const ok = (...source) => ({ source, checked: CHECKED });

/** Primary and secondary sources cited by the legal verification of 7 Dec 2026. */
const S = {
  // United States
  calOppa: 'https://law.justia.com/codes/california/code-bpc/division-8/chapter-22/section-22575/',
  tx541102: 'https://texas.public.law/statutes/tex._bus._and_com._code_section_541.102',
  coppa: 'https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule',
  canSpam: 'https://www.law.cornell.edu/uscode/text/15/7704',
  rosca: 'https://www.law.cornell.edu/uscode/text/15/8403',
  ftcNegOption: 'https://www.ftc.gov/news-events/news/press-releases/2026/03/ftc-seeks-public-comment-response-advance-notice-proposed-rulemaking-regarding-negative-option',
  adaGuidance: 'https://www.ada.gov/resources/web-guidance/',
  adaTitle2Dates: 'https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web',
  tcpa: 'https://www.law.cornell.edu/uscode/text/47/227',
  tcpaOneToOne: 'https://www.mofo.com/resources/insights/250130-eleventh-circuit-vacates-fcc-s-tcpa-one-to-one-consent-rule',
  ftcReviews: 'https://www.federalregister.gov/documents/2024/08/22/2024-18519/trade-regulation-rule-on-the-use-of-consumer-reviews-and-testimonials',
  ccpa: 'https://cppa.ca.gov/regulations/pdf/ccpa_statute.pdf',
  ccpaCpi: 'https://www.cppa.ca.gov/regulations/cpi_adjustment.html',
  ccpa2026: 'https://cppa.ca.gov/pdf/things_to_know_before_2026_updates.pdf',
  ccr7025: 'https://law.cornell.edu/regulations/california/11-CCR-7025',
  pc6372: 'https://california.public.law/codes/penal_code_section_637.2',
  sb690: 'https://www.bakerdonelson.com/sb-690-signed-into-law-what-it-means-for-cipa/web-tracking-litigation',
  caArl: 'https://oag.ca.gov/news/press-releases/attorney-general-bonta-issues-consumer-alert-california%E2%80%99s-automatic-renewal-law',
  sb478: 'https://www.oag.ca.gov/hiddenfees',
  drop: 'https://privacy.ca.gov/drop-for-data-brokers/',
  fpf: 'https://fpf.org/wp-content/uploads/2025/07/FPF-Effective-Dates-Chart-v1.7.pdf',
  privacyWorld: 'https://www.privacyworld.blog/2026/08/adding-to-the-count-the-latest-in-state-consumer-privacy-laws/',
  ny349a: 'https://www.nysenate.gov/legislation/laws/GBS/349-A',
  mhmda: 'https://lawfilesext.leg.wa.gov/Law/RCW/RCW%20%2019%20%20TITLE/RCW%20%2019%20.373%20%20CHAPTER/RCW%20%2019%20.373%20.020.htm',
  bipa: 'https://ilga.gov/legislation/publicacts/103/103-0769.htm',
  // Canada
  pipeda: 'https://laws-lois.justice.gc.ca/eng/acts/P-8.6/FullText.html',
  casl: 'https://laws-lois.justice.gc.ca/eng/acts/E-1.6/FullText.html',
  p391: 'https://www.legisquebec.gouv.qc.ca/en/showdoc/cs/P-39.1',
  qcProfiling: 'https://www.quebec.ca/gouvernement/travailler-gouvernement/normes-gouvernance-pratiques-internes/protection-des-renseignements-personnels/technologie-et-droit-a-la-protection-des-renseignements-personnels/identification-localisation-profilage',
  c11: 'https://www.legisquebec.gouv.qc.ca/en/pdf/cs/C-11.pdf',
  competitionAct: 'https://laws-lois.justice.gc.ca/eng/acts/C-34/page-11.html',
  // Latin America
  lfpdppp: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf',
  lfpc: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPC.pdf',
  lfpc76bis: 'https://gaceta.diputados.gob.mx/PDF/66/2025/sep/DOF12DIC2025-Art76BisLeyFedProtConsumidor.pdf',
  lgpd: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
  anpd18: 'https://sintse.tse.jus.br/documentos/2024/Jul/17/diario-oficial-da-uniao-secao-1/autoridade-nacional-de-protecao-de-dados-resolucao-no-18-de-16-de-julho-de-2024-aprova-o-regulamento',
  d7962: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm',
  ecaDigital: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm',
  lei15352: 'https://www.planalto.gov.br/ccivil_03/_Ato2023-2026/2026/Lei/L15352.htm',
  cdc: 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm',
  arDisp954: 'https://www.boletinoficial.gob.ar/detalleAviso/primera/330827/20250904',
  arDisp954Copy: 'https://www.rionegro.com.ar/wp-content/uploads/2025/09/aviso_330827.pdf',
  ley25326: 'https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/texto',
  peDs011: 'https://faolex.fao.org/docs/pdf/per100684.pdf',
  peDs101: 'https://busquedas.elperuano.pe/api/visor_html/2095978-1',
  peDs016: 'https://www.congreso.gob.pe/Docs/DGP/DIDP/files/ds_016-2024-jus.pdf',
  ley1581: 'https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=49981',
  dec1377: 'https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=53646',
  ley1480: 'https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=44306',
  ley21855: 'https://www.diariooficial.interior.gob.cl/publicaciones/2026/11/23/44606/01/2907953.pdf',
  // Asia and Pacific
  tokushoho: 'https://www.kansai.meti.go.jp/4syokei/tokusyou/consumer_transaction_cms202_220322_01.pdf',
  appiTable: 'https://www.sn-hoki.co.jp/data/pickup_hourei/onct/KOJINZYOUHOU-SEI20211029-291.html',
  appiEgov: 'https://laws.e-gov.go.jp/law/415AC0000000057',
  micExternal: 'https://www.soumu.go.jp/main_sosiki/joho_tsusin/d_syohi/gaibusoushin_kiritsu.html',
  krPipa: 'https://www.law.go.kr/법령/개인정보보호법',
  krPipaBkl: 'https://www.bkl.co.kr/en/law/insight/newsletter/6459',
  krEcommerce: 'https://www.law.go.kr/법령/전자상거래등에서의소비자보호에관한법률/제10조',
  cnIcp: 'https://www.cac.gov.cn/2000-09/30/c_126193701.htm',
  pipl: 'https://www.cac.gov.cn/2021-08/20/c_1631050028355286.htm',
  cnNetworkData: 'https://www.gov.cn/zhengce/content/202409/content_6977766.htm',
  vnPdpl: 'https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/',
  sgPdpa: 'https://sso.agc.gov.sg/Act/PDPA2012',
  idPdp: 'https://www.dlapiperdataprotection.com/index.html?c=ID&t=law',
  inDpdp: 'https://www.taxmann.com/post/blog/analysis-indias-dpdp-act-and-rules/',
  inDpdpRules: 'https://www.scconline.com/blog/post/2025/11/14/meity-notified-digital-personal-data-protection-rules-2025/',
  oaicNotices: 'https://www.oaic.gov.au/about-the-OAIC/our-regulatory-approach/privacy-regulatory-action-policy/infringement-notices',
  asic: 'https://asic.gov.au/for-business/registering-a-company/steps-to-register-a-company/australian-company-numbers',
  oaicAdm: 'https://www.oaic.gov.au/__data/assets/pdf_file/0021/269013/APP-1.7-1.9-Transparency-Obligation-Fact-Sheet.PDF',
  accc: 'https://www.accc.gov.au/business/compliance-and-enforcement/fines-and-penalties',
  nzOfficers: 'https://www.privacy.org.nz/responsibilities/privacy-officers/',
  nzIpp3a: 'https://www.privacy.org.nz/privacy-principles/3a/',
  // Middle East and Africa
  saEcommerce: 'https://misa.gov.sa/app/uploads/2025/07/E-Commerce-Law.pdf',
  saVat: 'https://zatca.gov.sa/en/HelpCenter/guidelines/Documents/Guideline-on-Electronic-Commerce-under-VAT-Provisions.pdf',
  saMoc2025: 'https://mc.gov.sa/en/mediacenter/News/Pages/09-09-25-01.aspx',
  saMoc2023: 'https://mc.gov.sa/en/mediacenter/News/Pages/29-03-23-02.aspx',
  saPdpl: 'https://misa.gov.sa/app/uploads/2025/08/PersonalDataProtectionLaw.pdf',
  aeCr66: 'https://uaelegislation.gov.ae/en/legislations/2157/regulations/730/download',
  aePdplStatus: 'https://www.morganlewis.com/pubs/2026/06/uae-establishes-federal-authority-for-artificial-intelligence-and-data',
  aeDl14: 'https://uaelegislation.gov.ae/en/legislations/2150/download',
  ilW3c: 'https://www.w3.org/wai/policies/israel',
  ilSi5568: 'https://www.gov.il/BlobFolder/legalinfo/israeli_accessibility_standards_pdf/he/sitedocs_si-5568-2-september-2023.pdf',
  egPdpl: 'https://acc.com/sites/default/files/program-materials/upload/Data%20Protection%20Law%20-%20Egypt%20-%20EN%20-%20MBH.PDF',
  egRegs: 'https://cms.law/en/are/legal-updates/egypt-s-pdpl-executive-regulations-issued-one-year-compliance-countdown-begins',
  ngGaid: 'https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf',
  zaEct: 'https://lawlibrary.org.za/akn/za/act/2002/25/eng@2021-12-01',
  zaPaia: 'https://www.gov.za/node/807482',
  zaPopia: 'https://lawlibrary.org.za/akn/za/act/2013/4/eng@2013-11-26',
  zaIoGuidance: 'https://inforegulator.org.za/wp-content/uploads/2025/07/Guidance_Note_on_Information_Officers_.pdf',
  keRegistration: 'https://www.odpc.go.ke/wp-content/uploads/2024/03/THE-DATA-PROTECTION-REGISTRATION-OF-DATA-CONTROLLERS-AND-DATA-PROCESSORS-REGULATIONS-2021.pdf',
  keDpa: 'https://www.odpc.go.ke/wp-content/uploads/2024/02/TheDataProtectionAct__No24of2019.pdf',
  ma0908: 'https://adala.justice.gov.ma/api/uploads/2024/04/30/Protection%20des%20personnes%20physiques-1714464099884.pdf',
  maCndp: 'https://www.cndp.ma/wp-content/uploads/2025/07/CNDP_Procedure-de-Notification-des-traitements_20250724.pdf',
};

/** An e-mail address written out (bounded, so the pattern stays linear). */
const EMAIL = '[\\w.+-]{1,64}@[\\w-]{1,63}\\.[a-z]{2,}';

/**
 * A Québec connection: the place names, a .qc.ca domain, "QC" next to a Québec postal code (H2X 1Y4), or a phone
 * number with a Québec area code. Québec law (P-39.1, Charter of the French Language) is not applied to the rest of Canada.
 */
const QUEBEC = 'qu[ée]bec|montr[ée]al|\\.qc\\.ca\\b|\\bQC\\b\\)?,?\\s{0,3}[GHJ]\\d[A-Z] ?\\d[A-Z]\\d|(?<!\\d)(\\+?1[\\s.-]?)?\\(?(418|438|450|514|579|581|819|873|367|354|263)\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4}(?!\\d)';

/** CCPA applies only to a "business" under Cal. Civ. Code §1798.140(d); the thresholds cannot be seen from outside. */
const CCPA_SCOPE = 'Applies only to a CCPA "business" (Cal. Civ. Code §1798.140(d)): annual gross revenue above USD 26,625,000 (CPI 2025-26), or buying, selling or sharing personal information of 100,000 or more consumers or households, or 50% or more of revenue from selling or sharing personal information. The thresholds cannot be verified automatically.';

export const US = [
  R('US-01', 'Privacy policy published and accurate', 3, 'Cal. Bus. & Prof. Code §22575(a) (CalOPPA); FTC Act §5, 15 U.S.C. 45(a) (deception: the policy must match actual practice); state laws, e.g. Tex. Bus. & Com. Code §541.102(a)', signal('privacy-linked'),
    'Publish a privacy policy that matches actual data practices (required where the site collects personal information: forms, accounts, identifiers).',
    { source: [S.calOppa, S.tx541102], note: 'FTC Act §5 does not itself require a privacy policy; it prohibits a misleading one. Sources are secondary mirrors (Justia, public.law): confirm on the official portals.' }),
  R('US-02', 'COPPA: verifiable parental consent for under-13 users', 2, 'COPPA Rule, 16 CFR Part 312 (amended 90 FR 16918; effective 23 Jun 2025, compliance from 22 Apr 2026, except §312.11(d)(1), (d)(4), (g))', manual('If the site is directed to children or knowingly collects data from under-13s, check notice and verifiable parental consent.'), 'Implement COPPA notice and parental consent.', { trigger: P.kids, ...ok(S.coppa) }),
  R('US-03', 'CAN-SPAM: ad identification, opt-out and postal address in marketing e-mail', 1, 'CAN-SPAM, 15 U.S.C. 7704(a)(3)-(5)', manual('Subscribe with a test address; check that the message is identified as an advertisement, has a working opt-out honoured within 10 business days and a valid physical postal address. CAN-SPAM is an opt-out regime, not opt-in.'), 'Identify marketing e-mail as advertising, include a working opt-out (honoured within 10 business days) and a valid postal address.', { trigger: P.newsletter, source: S.canSpam }),
  R('US-04', 'ROSCA: clear subscription terms, express consent and simple cancellation', 2, 'Restore Online Shoppers\' Confidence Act, 15 U.S.C. 8403(1)-(3)', manual('Check disclosure of all material terms before billing, express informed consent before charging, and a simple mechanism to stop recurring charges.'), 'Disclose material terms before billing, get express informed consent and provide a simple way to stop recurring charges.',
    { trigger: P.subscription, ...ok(S.rosca, S.ftcNegOption), note: 'The FTC 2024 negative option ("click-to-cancel") amendments were vacated by the 8th Circuit on 8 Jul 2025; the FTC published an ANPRM on 13 Mar 2026. "Click-to-cancel" is not federal law; ROSCA and state laws (e.g. California, USCA-07) apply.' }),
  R('US-05', 'Accessibility: ADA Title III litigation risk', 2, 'ADA Title III, 42 U.S.C. 12182 (no codified web standard for private businesses); DOJ guidance of 18 Mar 2022 (non-binding); WCAG 2.1 AA as reference', signal('a11y-basics'),
    'Target WCAG 2.1 AA; an accessibility statement with a contact is recommended.',
    { ...ok(S.adaGuidance, S.adaTitle2Dates), note: 'Litigation risk, never a failure on its own. Public entities (Title II) follow 28 CFR 35.200 with compliance dates 26 Apr 2027 and 26 Apr 2028.' }),
  R('US-06', 'TCPA: prior express written consent for marketing SMS', 1, 'TCPA, 47 U.S.C. 227(b)(1)(A)(iii); 47 CFR 64.1200(a)(2)', manual('Check SMS opt-in wording and consent records.'), 'Collect prior express written consent for marketing texts.',
    { trigger: 'sms|text message|wiadomości sms', source: [S.tcpa, S.tcpaOneToOne], verify: true, note: 'The FCC "one-to-one consent" rule was vacated by the 11th Circuit in January 2025. 47 CFR 64.1200(a)(2) could not be read in eCFR during the verification.' }),
  R('US-07', 'FTC Reviews Rule: no fake, bought or suppressed reviews', 1, 'FTC Trade Regulation Rule on the Use of Consumer Reviews and Testimonials, 16 CFR Part 465 (from 21 Oct 2024)', manual('Check that reviews and testimonials are genuine, that incentivised reviews are not conditioned on sentiment and that negative reviews are not suppressed.'), 'Show only genuine reviews and testimonials; do not buy, condition or suppress them.', { trigger: P.reviews, ...ok(S.ftcReviews) }),
];

export const US_CA = [
  R('USCA-01', 'CalOPPA: Do Not Track disclosure', 2, 'Cal. Bus. & Prof. Code §22575(b)(5)-(6)', text('do not track|\\bDNT\\b', 'privacy'), 'State how the site responds to Do Not Track signals and whether third parties track users across sites.',
    { missing: 'partial', source: S.calOppa, penalty: 'CalOPPA has no penalty of its own: the Attorney General enforces it under the Unfair Competition Law, civil penalty up to USD 2,500 per violation (Bus. & Prof. Code §17206) (verify how violations are counted)', note: 'The disclosure matters where the site or third parties track users across sites (pixels, ad networks); without cross-site tracking it is not relevant.' }),
  R('USCA-02', 'CalOPPA: effective date of the privacy policy', 1, 'Cal. Bus. & Prof. Code §22575(b)(4)', text('effective date|effective (as of|on|from) |last (updated|modified|revised)|(updated|revised)( on|:)? (\\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)', 'privacy'), 'Show the effective/last-updated date.', { source: S.calOppa, penalty: 'CalOPPA has no penalty of its own: the Attorney General enforces it under the Unfair Competition Law, civil penalty up to USD 2,500 per violation (Bus. & Prof. Code §17206) (verify how violations are counted)' }),
  R('USCA-03', '"Do Not Sell or Share" / "Your Privacy Choices" link (CCPA business only)', 3, 'Cal. Civ. Code §1798.135(a)-(b); only a "business" under §1798.140(d) (revenue above USD 26,625,000, or 100,000+ consumers or households, or 50%+ of revenue from selling or sharing)',
    link('do not sell', 'your privacy choices', 'do not share', 'opt out of sale', 'privacy choices'),
    'If CCPA applies and you sell or share personal information, add the "Do Not Sell or Share My Personal Information" (or "Your Privacy Choices") link, or honour opt-out preference signals as allowed by §1798.135(b)(1).',
    { missing: 'manual', ...ok(S.ccpa, S.ccpaCpi), note: `${CCPA_SCOPE} The link is not required when the business honours opt-out preference signals (§1798.135(b)(1)).` }),
  R('USCA-04', 'Global Privacy Control honoured (CCPA business only)', 2, '11 CCR §7025, incl. §7025(c)(6) (display of the opt-out status from 1 Jan 2026); CCPA business only (§1798.140(d))', text('global privacy control|\\bGPC\\b|opt-out preference signal', 'privacy'),
    'If CCPA applies, treat GPC as a valid opt-out of sale and sharing, say so in the policy and show the status (e.g. "Opt-Out Request Honored").',
    { missing: 'partial', ...ok(S.ccpa2026, S.ccr7025), note: CCPA_SCOPE }),
  R('USCA-05', 'Notice at collection with categories of personal information (CCPA business only)', 2, 'Cal. Civ. Code §1798.100(a); 11 CCR §7012; CCPA business only (§1798.140(d))', text('notice at collection|categories of personal information', 'privacy'),
    'If CCPA applies, provide a notice at collection listing categories, purposes and retention.', { missing: 'partial', ...ok(S.ccpa), note: CCPA_SCOPE }),
  R('USCA-06', 'CIPA litigation risk from pixels, chat and session replay', 2, 'Cal. Penal Code §631 (private suits: the greater of USD 5,000 per violation or 3x damages, §637.2(a)); §638.51', { type: 'inventory-trackers' },
    'Litigation risk, not a consent rule: disclose pixels, chat and session replay in the privacy policy, consider loading them only after consent and review vendor contracts.',
    { source: [S.pc6372, S.sb690], note: 'CIPA contains no cookie-consent rule; this row flags litigation risk and is never a failure. From 1 Jan 2027 (SB 690) claims under §638.51 against private entities can be brought only by the Attorney General; private suits under §631 remain.' }),
  R('USCA-07', 'Automatic Renewal Law: consent, reminders and online cancellation', 2, 'Cal. Bus. & Prof. Code §§17600-17606 as amended by AB 2863 (from 1 Jul 2025)', manual('Check affirmative consent to the renewal terms, renewal reminders and that online sign-ups can be cancelled online.'), 'Obtain consent to auto-renewal terms, send the required reminders and offer online cancellation.', { trigger: P.subscription, ...ok(S.caArl) }),
  R('USCA-08', 'Advertised prices include all mandatory fees', 2, 'California SB 478 (hidden fees / drip pricing)', manual('Check that every displayed price includes all mandatory fees (service, booking, handling); only government taxes and shipping may be added later.'), 'Show prices that include all mandatory fees.', { applies: 'shop', ...ok(S.sb478) }),
  R('USCA-09', 'Data brokers: California registration and DROP', 1, 'California data broker rules; Delete Request and Opt-out Platform (DROP), California Privacy Protection Agency', manual('If the operator is a data broker, check its California registration and its handling of deletion requests received through DROP.'), 'If you are a data broker, register in California and process DROP deletion requests.', { trigger: 'data broker|people search|people-search', ...ok(S.drop) }),
];

export const US_STATES = [
  R('USST-01', 'Opt-out of targeted advertising, sale and profiling', 2, '18 state privacy laws in force on 7 Dec 2026: VA, CO, CT, UT, TX, OR, MT, IA, DE, NE, NH, NJ, TN, MN, MD, IN, KY, RI; OK and LA from 1 Jan 2027, AL from 1 May 2027, VT 2027 or 2028 (sources conflict)', link('opt out', 'do not sell', 'your privacy choices', 'targeted advertising', 'privacy choices'), 'Provide opt-out mechanisms for targeted ads, sale and profiling.',
    { missing: 'partial', source: [S.fpf, S.privacyWorld], note: 'Each state law applies only above its own applicability threshold (number of consumers or revenue from selling data).' }),
  R('USST-02', 'Universal opt-out signal (GPC) honoured', 2, 'Required in CO (from 1 Jul 2024), CT, TX, MT, NH (1 Jan 2025), NE, NJ (15 Jul 2025), MN (31 Jul 2025), OR, DE (1 Jan 2026); MD unclear; not required in VA, UT, IA, TN, IN, KY, RI', text('global privacy control|\\bGPC\\b|universal opt-out|opt-out preference signal', 'privacy'), 'Honour GPC and state it in the privacy policy.',
    { missing: 'partial', source: S.fpf, note: 'Only for operators above the threshold of a state that requires universal opt-out signals.' }),
  R('USST-03', 'Texas sensitive and biometric data sale notices', 1, 'Tex. Bus. & Com. Code §541.102(b)-(c)', manual('If sensitive or biometric personal data is sold, check for "NOTICE: We may sell your sensitive personal data." and "NOTICE: We may sell your biometric personal data."'), 'Add the statutory notice(s) where they apply.', { source: S.tx541102 }),
  R('USST-04', 'New York algorithmic pricing disclosure', 1, 'N.Y. Gen. Bus. Law §349-a(2) (Attorney General enforcement)', manual('If prices are personalised, show "THIS PRICE WAS SET BY AN ALGORITHM USING YOUR PERSONAL DATA".'), 'Add the disclosure next to personalised prices.',
    { applies: 'shop', ...ok(S.ny349a), note: 'NRF v. James was dismissed on 8 Oct 2025; the status of the appeal is unknown.' }),
  R('USST-05', 'Washington My Health My Data policy', 2, 'RCW 19.373.020(1)(a)-(b) (consumer health data privacy policy, linked on the homepage)', link('consumer health data'), 'Publish a separate Consumer Health Data Privacy Policy and link it on the homepage.',
    { trigger: 'consumer health data|my health my data|health (history|questionnaire|assessment|records)|medical (history|records|questionnaire)|patient (portal|intake)|telehealth|telemedicine|symptom checker|period tracker|ovulation|fertility|reproductive health|mental health (assessment|screening)', missing: 'partial', ...ok(S.mhmda), note: 'Applies only where the site collects consumer health data; the word "health" alone is not enough.' }),
  R('USST-06', 'Illinois BIPA: biometric consent and retention policy', 2, '740 ILCS 14/15(a)-(b), 14/20 (P.A. 103-0769: one recovery per person)', manual('If face/voice/fingerprint data is processed, check written consent and a public retention policy.'), 'Obtain written consent and publish a biometric retention schedule.', { trigger: 'biometric|face ?id|facial|fingerprint|voiceprint', ...ok(S.bipa) }),
];

export const CA = [
  R('CAN-01', 'Contact of the person accountable for privacy', 2, 'PIPEDA Sch. 1 cl. 4.1, 4.1.2 (identity made known on request), 4.8.2(a) (name or title and address)', text('privacy officer|chief privacy officer|privacy office|person accountable|accountable for (our )?(privacy|personal information)|responsable de la protection', 'privacy'),
    'Give the title (or name) and contact address of the person accountable for privacy.', { missing: 'partial', ...ok(S.pipeda) }),
  R('CAN-02', 'CASL: consent, sender identification and unsubscribe', 2, 'CASL s. 6(1)(a), 6(2), 10, 11(2)-(3) (penalty s. 20(4))', manual('Check consent (express, or implied under s. 10(9)), sender identification, and an unsubscribe valid for 60 days and honoured within 10 business days.'), 'Collect consent, identify the sender and include an unsubscribe that works within 10 business days.', { trigger: P.newsletter, ...ok(S.casl) }),
  R('CAN-03', 'Québec: person in charge of personal information published', 2, 'Act respecting the protection of personal information in the private sector, CQLR c. P-39.1, s. 3.1 (as amended by Law 25)', text('person in charge of the protection|responsable de la protection des renseignements personnels|personne responsable de la protection'),
    'Publish the title and contact details of the person in charge of protecting personal information.', { missing: 'partial', trigger: QUEBEC, ...ok(S.p391), note: 'Only for sites with a Québec connection (address, area code, .qc.ca).' }),
  R('CAN-04', 'Québec: identification, location and profiling technologies off by default', 2, 'CQLR c. P-39.1 s. 8.1; "off by default" is the Québec government interpretation (s. 65.0.1 of the Access Act)', signal('trackers-before-consent'),
    'For Québec users, keep identification, location and profiling technologies off until the person activates them.',
    { kind: 'guidance', trigger: QUEBEC, ...ok(S.p391, S.qcProfiling), note: 'Only for sites with a Québec connection; PIPEDA has no statutory cookie opt-in for the rest of Canada. Browser cookie settings are dealt with in s. 9.1.' }),
  R('CAN-05', 'Québec: French version of commercial content', 2, 'Charter of the French Language, CQLR c. C-11, s. 52 (am. 2022, c. 14); s. 55 for contracts of adhesion', hasLang('fr'),
    'Provide French versions of catalogues, the website and contracts of adhesion for Québec, on terms at least as favourable as any other language.', { missing: 'partial', trigger: QUEBEC, ...ok(S.c11), note: 'Only for sites with a Québec connection.' }),
  R('CAN-06', 'All-in price (no drip pricing)', 1, 'Competition Act s. 74.01(1)(a), (1.1)', manual('Check that displayed prices include all mandatory fees; only taxes and charges imposed by law may be added.'), 'Include mandatory fees in the advertised price.', { applies: 'shop', ...ok(S.competitionAct) }),
  R('CAN-07', 'Québec: privacy policy published on the website', 2, 'CQLR c. P-39.1 s. 8.2', link('privacy', 'confidentialit', 'vie privée', 'renseignements personnels'),
    'Publish the privacy policy (politique de confidentialité) on the website in clear terms.', { missing: 'partial', trigger: QUEBEC, ...ok(S.p391) }),
];

export const MX = [
  R('MX-01', 'Aviso de privacidad', 3, 'LFPDPPP (DOF 20 Mar 2025) art. 14-16 (duty in art. 14, content in art. 15)', text('aviso de privacidad'), 'Publish an "Aviso de privacidad" (integral) and link it.', ok(S.lfpdppp)),
  R('MX-02', 'Total price including taxes', 1, 'LFPC art. 7 BIS', manual('Check that offers show the total price including taxes and all charges (the words "IVA incluido" are not required).'), 'Show prices with all taxes and charges.', { applies: 'shop', ...ok(S.lfpc) }),
  R('MX-03', 'Product information and advertising in Spanish', 2, 'LFPC art. 34 (product information and advertising in Spanish, prices in pesos)', hasLang('es'), 'Provide product information and advertising in Spanish, with prices in Mexican pesos.', { applies: 'shop', missing: 'partial', ...ok(S.lfpc) }),
  R('MX-04', 'Auto-renewal notice and immediate cancellation', 2, 'LFPC art. 76 BIS fr. VIII-IX (DOF 12 Dec 2025, in force 13 Dec 2025)', manual('Check a renewal notice at least 5 calendar days before each renewal and that cancellation takes effect immediately.'), 'Notify at least 5 calendar days before renewals and allow immediate cancellation.', { trigger: P.subscription, ...ok(S.lfpc76bis) }),
  R('MX-05', 'Provider contact details before the transaction', 1, 'LFPC art. 76 BIS fr. III, V', manual('Check that the provider\'s name, address, phone and contact details are available before the purchase.'), 'Show the provider\'s contact details before the transaction.', { applies: 'shop', ...ok(S.lfpc) }),
];

export const BR = [
  R('BR-01', 'LGPD: encarregado (DPO) identity and contact channel', 3, 'LGPD art. 41 caput and §1; Res. CD/ANPD 18/2024 art. 9 (art. 3 §3 for small processing agents)',
    count({ where: 'privacy', groups: [['encarregado (DPO)', 'encarregad[oa]|\\bDPO\\b'], ['contact channel', `${EMAIL}|canal de (atendimento|comunica|contato)|fale conosco|formulário de contato`]] }),
    'Publish the identity and contact of the encarregado (small processing agents may provide a contact channel instead).', { ...ok(S.lgpd, S.anpd18), note: 'PARTIAL when only one of the two is found: small processing agents may be exempt from appointing an encarregado.' }),
  R('BR-02', 'CNPJ or CPF, address and service channel', 3, 'Decreto 7.962/2013 art. 2 I-II, art. 4 V',
    count({ groups: [['CNPJ or CPF', '\\bCNPJ\\b|\\bCPF\\b'], ['physical address', 'endere[çc]o|\\brua\\b|\\bavenida\\b|\\bav\\.|\\bCEP\\b'], ['service channel', `atendimento|\\bSAC\\b|fale conosco|${EMAIL}`]] }),
    'Show the CNPJ (or CPF), physical address and a service channel.', { applies: 'shop', ...ok(S.d7962) }),
  R('BR-03', '7-day right of regret', 2, 'CDC art. 49; Decreto 7.962/2013 art. 5', count({ groups: [['7 days', '7 dias|sete dias'], ['regret', 'arrependimento|desistência|devolução']] }), 'Explain the 7-day right of regret.', { applies: 'shop', ...ok(S.cdc, S.d7962) }),
  R('BR-04', 'ECA Digital: services likely used by minors', 1, 'Lei 15.211/2025 (ECA Digital) art. 1, 9, 17, 22; in force 17 Mar 2026 (art. 41-A inserted by Lei 15.352/2026)', manual('If minors are likely users, check age assurance and no ad profiling of minors.'), 'Implement age assurance and protections for minors.',
    { trigger: `${P.kids}|crianças|criancas|infantil|adolescentes`, ...ok(S.ecaDigital, S.lei15352) }),
  R('BR-05', 'Offer information in Portuguese', 2, 'CDC art. 31', hasLang('pt'), 'Provide offer and product information in Portuguese.', { applies: 'shop', missing: 'partial', ...ok(S.cdc) }),
];

export const AR = [
  R('AR-01', '"BOTÓN DE ARREPENTIMIENTO" on first access', 3, 'Disposición SSDCyLC 954/2025 art. 1, 3, 5; Ley 24.240 art. 34; CCyC art. 1110', link('botón de arrepentimiento', 'boton de arrepentimiento'),
    'Add a link labelled "BOTÓN DE ARREPENTIMIENTO" visible on first access to the site.', { applies: 'shop', source: [S.arDisp954, S.arDisp954Copy], note: 'Disposición 954/2025 (Boletín Oficial 4 Sep 2025) repealed Res. SCI 424/2020 and kept the button duty. The Boletín Oficial page did not load during the verification; a copy was used.' }),
  R('AR-02', '"BOTÓN DE BAJA DE SERVICIO" for subscriptions', 2, 'Disposición SSDCyLC 954/2025 art. 4, 5, 8; Ley 24.240 art. 10 ter', link('botón de baja de servicio', 'boton de baja de servicio'),
    'Add a cancellation link labelled "BOTÓN DE BAJA DE SERVICIO".', { trigger: P.subscription, source: [S.arDisp954, S.arDisp954Copy], note: 'Disposición 954/2025 repealed Res. 316/2018. A newsletter "darse de baja" link is not this button.' }),
  R('AR-03', 'Data protection notice (Ley 25.326)', 1, 'Ley 25.326 art. 6', text('25\\.326|\\bAAIP\\b', 'privacy'), 'Reference Ley 25.326 and the AAIP.', { missing: 'partial', ...ok(S.ley25326) }),
];

export const PE = [
  R('PE-01', 'Virtual Libro de Reclamaciones', 3, 'Ley 29571 (Código de Protección y Defensa del Consumidor) art. 150; D.S. 011-2011-PCM art. 4 and 9 (am. D.S. 101-2022-PCM)', link('libro de reclamaciones'), 'Provide a virtual complaints book.', { applies: 'shop', ...ok(S.peDs011, S.peDs101) }),
  R('PE-02', 'Privacy policy and data protection officer', 1, 'D.S. 016-2024-JUS art. 7, 37.4, 74', manual('Check the privacy policy and the data protection officer duties under D.S. 016-2024-JUS.'), 'Publish a privacy policy and appoint a data protection officer where required.', ok(S.peDs016)),
];

export const CO = [
  R('CO-01', 'Política de tratamiento de datos (Ley 1581)', 2, 'Ley 1581/2012 art. 12, 17(k); Decreto 1377/2013 art. 13-15', text('1581|política de tratamiento', 'privacy'), 'Publish the data-processing policy under Ley 1581.', ok(S.ley1581, S.dec1377)),
  R('CO-02', 'SIC reference and PQR complaints channel', 2, 'Ley 1480/2011 art. 50 lit. g (am. Ley 2439/2024) and parágrafo',
    count({ groups: [['SIC (sic.gov.co)', 'sic\\.gov\\.co|Superintendencia de Industria y Comercio'], ['PQR channel', '\\bPQRS?D?\\b|peticiones,? quejas']] }),
    'Link to sic.gov.co and provide a PQR channel that gives a filing number.', { applies: 'shop', ...ok(S.ley1480), note: 'Only the text of the pages is read: a link to sic.gov.co without the name in the text is not seen.' }),
  R('CO-03', 'Seller identification and right of retracto', 1, 'Ley 1480/2011 art. 50 lit. a, art. 47', manual('Check that the seller is identified and that the right of retracto is explained before the purchase.'), 'Identify the seller and explain the right of retracto.', { applies: 'shop', ...ok(S.ley1480) }),
];

export const CL = [
  R('CL-01', 'Ley 21.719 readiness (personal data, from 15 Oct 2027)', 1, 'Ley 21.719 art. 14 ter, in force from 15 Oct 2027 (Ley 21.855, Diario Oficial 23 Nov 2026); until then Ley 19.628', manual('Check the privacy notice against the Ley 21.719 duties.'), 'Prepare the privacy notice for Ley 21.719.',
    { effectiveFrom: '2027-10-15', ...ok(S.ley21855), note: 'Never a failure before 15 Oct 2027; until then Ley 19.628 applies.' }),
  R('CL-02', 'General terms available before purchase; withdrawal rules', 1, 'Ley 19.496 art. 12 A and 3 bis', manual('Check that the general terms are accessible before the purchase and that the withdrawal rules are explained (a mention of SERNAC is not the test).'), 'Make the general terms available before purchase and explain the withdrawal rules.',
    { applies: 'shop', verify: true }),
];

export const JP = [
  R('JP-01', 'Specified Commercial Transactions Act page (tokushoho)', 3, '特定商取引に関する法律 (Act No. 57 of 1976) art. 11; Enforcement Ordinance', link('特定商取引', 'tokushoho', 'specified commercial', 'commercial transactions'), 'Publish the 特定商取引法に基づく表記 page.',
    { applies: 'shop', ...ok(S.tokushoho), note: 'B2C sales only; B2B sales are out of scope.' }),
  R('JP-02', 'APPI: purposes of use and how to request disclosure', 2, 'APPI (Act No. 57 of 2003) art. 21(1), 32(1) (from 1 Apr 2022)',
    count({ where: 'privacy', groups: [['purpose of use (利用目的)', '利用目的|purposes? of use'], ['disclosure, correction or suspension requests (開示/訂正/利用停止)', '開示|訂正|利用停止|請求|disclosure request|request (for|to) (disclos|correct)']] }),
    'State the purposes of use and how to request disclosure, correction and suspension of use.', { source: [S.appiTable, S.appiEgov] }),
  R('JP-03', 'Japanese-language legal pages', 1, 'No general statutory duty found; Japanese versions are good practice for Japanese consumers', lang('ja', 'privacy'), 'Provide Japanese versions of legal pages.', { kind: 'practice', missing: 'partial', ...ok(S.micExternal) }),
  R('JP-04', 'Final confirmation screen before the order', 2, '特定商取引法 art. 12-6 (from 1 Jun 2022)', manual('Check that the final confirmation screen shows quantity, price including shipping, payment, delivery time, the contract period and the cancellation conditions.'), 'Show all required terms on the final confirmation screen.', { applies: 'shop', ...ok(S.tokushoho) }),
  R('JP-05', 'External transmission notice (covered services only)', 1, 'Telecommunications Business Act, external transmission rule (from 16 Jun 2023; article 27-12 unverified)', manual('Only for covered services (social networks, search engines, information services): check the notice or announcement about data sent to third parties from the user\'s device.'), 'If the service is covered, publish the external transmission notice.',
    { applies: 'saas', verify: true, source: S.micExternal, note: 'Not a duty for a company site or a shop selling its own goods.' }),
];

export const KR = [
  R('KR-01', '개인정보 처리방침 with the CPO', 3, '개인정보 보호법 (Act No. 21445, am. 10 Mar 2026, in force 11 Sep 2026) art. 30(1), 31(1)', text('개인정보 ?보호 ?책임자|개인정보보호책임자|개인정보 ?관리 ?책임자|chief privacy officer|privacy officer|\\bCPO\\b', 'privacy'), 'Name the Chief Privacy Officer in the privacy policy.', { source: [S.krPipa, S.krPipaBkl] }),
  R('KR-02', 'Business registration and mail-order numbers in the footer', 3, 'E-Commerce Act (Act No. 21312, in force 21 Jul 2026) art. 10(1), 13(1)', count({ groups: [['사업자등록번호', '사업자 ?등록 ?번호'], ['통신판매업', '통신판매업']] }), 'Show business registration and mail-order sales registration numbers.',
    { applies: 'shop', verify: true, source: S.krEcommerce, note: 'For Korean B2C shops; for foreign sellers check manually.' }),
  R('KR-03', '7-day withdrawal (청약철회)', 2, 'E-Commerce Act art. 17(1)', text('청약 ?철회[^.。]{0,80}(?<!\\d)7 ?일|(?<!\\d)7 ?일[^.。]{0,80}(청약 ?철회|반품|환불)'), 'Explain the 7-day withdrawal right.', { applies: 'shop', withdrawal: 'info', verify: true, source: S.krEcommerce }),
];

export const CN = [
  R('CN-01', 'ICP filing number in the footer (if hosted in mainland China)', 2, '互联网信息服务管理办法 (Measures for the Administration of Internet Information Services, Decree 292, am. 8 Jan 2011) art. 4, 12', text('ICP备|ICP证'), 'Show the ICP number if hosted in mainland China.', { missing: 'manual', ...ok(S.cnIcp) }),
  R('CN-02', 'PIPL privacy policy: contact, retention, withdrawal of consent', 2, 'PIPL art. 17; Network Data Security Management Regulations (Decree 790, from 1 Jan 2025) art. 21',
    count({ where: 'privacy', groups: [['contact (联系方式)', '联系方式|联系我们'], ['retention period (保存期限)', '保存期限|存储期限'], ['withdraw consent or delete account (撤回同意/注销账号)', '撤回.{0,6}同意|注销账号|注销账户|注销帐号']] }),
    'Publish a PIPL privacy policy with contact details, retention periods and how to withdraw consent or delete the account.', ok(S.pipl, S.cnNetworkData)),
  R('CN-03', 'Separate consent for sensitive data and cross-border transfer', 2, 'PIPL art. 29, 39', manual('Check separate consent flows.'), 'Collect separate consent where PIPL requires it.', ok(S.pipl)),
  R('CN-04', 'Representative in China for foreign processors', 2, 'PIPL art. 53; Network Data Security Management Regulations art. 26', manual('If the operator is outside mainland China and targets people in China, check that a representative or dedicated entity in China is designated.'), 'Designate a representative or dedicated entity in China.', ok(S.pipl, S.cnNetworkData)),
];

export const VN = [
  R('VN-01', 'Consent before trackers that process personal data', 3, 'Law No. 91/2025/QH15 on Personal Data Protection; Decree 356/2025/ND-CP (from 1 Jan 2026)', signal('trackers-before-consent'), 'Obtain consent before trackers that process personal data.', { source: S.vnPdpl, note: 'No cookie-specific rule; the duty is the general consent requirement.' }),
  R('VN-02', 'E-commerce notification for Vietnamese-language sites', 2, 'New E-commerce Law (number and date unconfirmed); previously Decree 52/2013/ND-CP as amended by Decree 85/2021/ND-CP', manual('Check registration/notification duties for foreign sites with a Vietnamese version.'), 'Complete the e-commerce notification where required.', { verify: true }),
];

export const PH = [
  R('PH-01', 'Seller details on the homepage', 2, 'Internet Transactions Act 2023 (RA 11967) and its IRR (section unconfirmed)', signal('operator-identity'), 'Show seller identity and contact details (DTI or SEC registration).', { applies: 'shop', verify: true }),
  R('PH-02', 'NPC registration (above thresholds)', 1, 'Data Privacy Act 2012 (RA 10173); NPC Circular 2022-04 (thresholds unverified)', manual('Check NPC registration.'), 'Register with the NPC where required.', { verify: true }),
];

export const SG = [R('SG-01', 'PDPA: business contact of the DPO', 2, 'PDPA 2012 (2020 Rev. Ed.) s. 11(5), s. 20',
  count({ where: 'privacy', groups: [['data protection officer', 'data protection officer|\\bDPO\\b'], ['e-mail address or phone number', `${EMAIL}|\\+65|\\(65\\)|(?<!\\d)[689]\\d{3}[\\s-]?\\d{4}(?!\\d)`]] }),
  'Publish the business contact information (e-mail or phone) of the DPO.', { verify: true, source: S.sgPdpa })];

export const ID = [
  R('ID-01', 'PDP Law privacy notice', 1, 'UU No. 27 Tahun 2022 (PDP Law), fully applicable from 17 Oct 2024; implementing regulation and PDP Agency pending (as of Feb 2026)', manual('Check the privacy notice for PDP Law elements.'), 'Align the privacy notice with the PDP Law.', { verify: true, source: S.idPdp }),
  R('ID-02', 'Registration as a private PSE with KOMDIGI', 2, 'Permenkominfo 5/2020 as amended by 10/2021 (private electronic system operator registration)', manual('Check registration as a private PSE with KOMDIGI.'), 'Register as a private PSE with KOMDIGI.', { verify: true, source: S.idPdp }),
];

export const IN = [
  R('IN-01', 'Grievance officer name and contact', 3, 'IT (SPDI) Rules 2011 r. 5(9) (until DPDP Act s. 44(2) takes effect on 13 May 2027); Consumer Protection (E-Commerce) Rules 2020 r. 4(4)', text('grievance officer'), 'Publish the grievance officer\'s name and contact.',
    { verify: true, source: S.inDpdp, note: 'From 13 May 2027 the SPDI Rules give way to the DPDP Act duties; the E-Commerce Rules duty remains for e-commerce entities.' }),
  R('IN-02', 'E-commerce seller details and country of origin', 2, 'Consumer Protection (E-Commerce) Rules 2020 r. 5-6', manual('Check product pages for seller details and country of origin.'), 'Show seller details and country of origin.', { applies: 'shop', verify: true }),
  R('IN-03', 'No dark patterns', 1, 'Guidelines for Prevention and Regulation of Dark Patterns, 2023 (Central Consumer Protection Authority, Consumer Protection Act 2019)', manual('Review checkout and consent flows for the 13 listed dark patterns.'), 'Remove dark patterns.', { verify: true }),
  R('IN-04', 'DPDP Act readiness', 1, 'DPDP Act 2023 (GSR 843(E)) and DPDP Rules 2025 (GSR 846(E)): duties from 13 May 2027; consent managers from 13 Nov 2026', manual('Plan the DPDP notice and consent manager integration.'), 'Prepare a DPDP-compliant notice and consent.',
    { effectiveFrom: '2027-05-13', source: [S.inDpdpRules, S.inDpdp] }),
];

export const AU = [
  R('AU-01', 'APP 1 privacy policy contents', 2, 'Privacy Act 1988 Sch 1 APP 1.3-1.4',
    count({ where: 'privacy', groups: [['complaints', 'complain'], ['access or correction', 'access (to )?(your |the )?(personal )?information|request access|seek access|correction|correct (your|the) (personal )?information'], ['overseas disclosure', 'overseas|outside (of )?australia|foreign countr|other countries']] }),
    'Cover complaints, access and correction, and overseas disclosure in the privacy policy.', { missing: 'partial', ...ok(S.oaicNotices), note: 'Only APP entities: most businesses with annual turnover of AUD 3 million or less are exempt (small business exemption).' }),
  R('AU-02', 'ABN or ACN shown', 1, 'No duty to show it on a website: Corporations Act 2001 s. 153 covers documents, and ASIC does not list websites', text('\\bABN\\b|\\bACN\\b'), 'Showing the ABN or ACN on the website is good practice.', { kind: 'practice', missing: 'partial', ...ok(S.asic) }),
  R('AU-03', 'Automated decisions disclosed in the privacy policy (where used)', 1, 'Privacy Act 1988 APP 1.7-1.9 (Privacy and Other Legislation Amendment Act 2024), from 10 Dec 2026; only decisions that could significantly affect an individual\'s rights or interests',
    text('automated decision|automated means|automatically (make|made) decisions', 'any'), 'If substantially automated decisions significantly affect individuals, disclose the kinds of personal information used and the kinds of decisions.',
    { missing: 'manual', effectiveFrom: '2026-12-10', ...ok(S.oaicAdm) }),
  R('AU-04', 'Spam Act: consent, sender identification and unsubscribe', 1, 'Spam Act 2003 ss. 16-18', manual('Check consent, sender identification and a functional unsubscribe.'), 'Use consent, identify the sender and provide a functional unsubscribe.', { trigger: P.newsletter, verify: true }),
  R('AU-05', 'No drip pricing', 1, 'Australian Consumer Law (CCA 2010 Sch 2) s. 48', manual('Check total price display.'), 'Show the single total price.', { applies: 'shop', ...ok(S.accc) }),
];

export const NZ = [
  R('NZ-01', 'Privacy statement covering IPP 3', 2, 'Privacy Act 2020 s. 22 IPP 3; s. 201 (privacy officer)', text('privacy officer|Privacy Act 2020|\\bIPP ?3\\b', 'privacy'), 'Publish a privacy statement with the IPP 3 information; giving the privacy officer\'s contact is useful.',
    { missing: 'partial', ...ok(S.nzOfficers), note: 'The Privacy Commissioner calls a published privacy officer contact "useful", not mandatory; s. 201 was not verified.' }),
  R('NZ-02', 'IPP 3A: notice when personal information is collected indirectly', 1, 'Privacy Act 2020 IPP 3A (indirect collection), in force from May 2026', manual('If personal information is collected from third parties, check that individuals are told about it.'), 'Tell individuals when you collect their personal information from someone else.', ok(S.nzIpp3a)),
];

export const SA = [
  R('SA-01', 'Commercial Registration (CR) number on the homepage', 3, 'E-Commerce Law (Royal Decree M/126, 10 Jul 2019) art. 6; Ministry of Commerce 2025 standards (homepage)', text('السجل التجاري|رقم السجل|\\bCR\\b ?(No|Number|#)|Commercial Registration', 'home'), 'Show the CR number on the homepage.',
    { applies: 'shop', ...ok(S.saEcommerce, S.saMoc2025) }),
  R('SA-01b', 'VAT number on the homepage (VAT-registered sellers)', 1, 'ZATCA Guideline on Electronic Commerce under VAT Provisions s. 3.3 (VAT-registered taxpayers only)', text('الرقم الضريبي|رقم التسجيل الضريبي|\\bVAT\\b ?(No|Number|Reg|ID)|VAT registration|tax (registration )?number', 'home'), 'If registered for VAT, show the VAT number on the homepage.',
    { applies: 'shop', missing: 'partial', ...ok(S.saVat), note: 'Only for VAT-registered taxpayers.' }),
  R('SA-02', 'Store verified on the Saudi Business Center Business Platform', 1, 'Business Platform of the Saudi Business Center (replaced Maroof from 29 Mar 2023); Ministry of Commerce 2025 standards', manual('Check the store verification on business.sa and that the store link is recorded in the CR.'), 'Verify the store on business.sa and record the store link in the CR.',
    { applies: 'shop', verify: true, source: [S.saMoc2023, S.saMoc2025], note: 'Whether verification is mandatory was not confirmed.' }),
  R('SA-03', 'Arabic-language information', 1, 'No confirmed basis: E-Commerce Law art. 6 does not require Arabic; the implementing regulations were not read', hasLang('ar'), 'Consider Arabic versions of legal and consumer information.', { missing: 'manual', verify: true, source: S.saEcommerce }),
  R('SA-04', 'PDPL privacy policy', 2, 'Personal Data Protection Law art. 12', link('privacy', 'الخصوصية', 'سياسة الخصوصية', 'خصوصية'), 'Publish a privacy policy under the PDPL and make it available before collecting personal data.', { missing: 'partial', ...ok(S.saPdpl) }),
];

export const AE = [
  R('AE-01', 'Arabic consumer information and contracts', 2, 'Federal Law 15/2020 (Consumer Protection); Cabinet Resolution 66/2023 art. 26 (data, advertising and contracts in Arabic), art. 8(4) (invoices)', hasLang('ar'), 'Provide consumer information, advertising and contracts in Arabic.', { applies: 'shop', missing: 'partial', ...ok(S.aeCr66) }),
  R('AE-02', 'Privacy notice (UAE PDPL)', 1, 'Federal Decree-Law 45/2021 (PDPL); no implementing regulations or operating private-sector regulator (as of June 2026)', manual('Check the privacy notice; naming the PDPL is not required, and the law is not yet enforceable in practice.'), 'Keep a privacy notice ready for the PDPL implementing regulations.',
    { verify: true, source: S.aePdplStatus }),
  R('AE-03', 'Digital trader licence details', 1, 'Federal Decree-Law 14/2023 (trading by modern technology means)', manual('Check that the digital trader licence details are shown.'), 'Show the trade licence details of the digital trader.', { applies: 'shop', ...ok(S.aeDl14) }),
];

export const EG = [
  R('EG-01', 'Arabic version of the site (privacy notice)', 2, 'Law 151/2020; Executive Regulations (Ministerial Decision 816/2025, issued 1 Nov 2025, transition until about 1 Nov 2026); Law 181/2018 art. 5', hasLang('ar'), 'Provide an Arabic privacy notice and Arabic consumer information.',
    { missing: 'partial', source: [S.egPdpl, S.egRegs], note: 'The test looks for an Arabic version of the site, not of the privacy notice itself. The end of the transition period (31 Oct, 1 Nov or 31 Dec 2026) is unconfirmed.' }),
  R('EG-02', 'PDPC licence and DPO', 2, 'Law 151/2020 art. 4(10) (licence), art. 8 (data protection officer)', manual('Check the PDPC licence and DPO appointment.'), 'Obtain the PDPC licence and appoint a DPO.', { source: S.egPdpl, note: 'Source is an unofficial translation.' }),
];

export const IL = [
  R('IL-01', 'Accessibility statement (IS 5568)', 3, 'Equal Rights for Persons with Disabilities (Service Accessibility Adjustments) Regulations 5773-2013, reg. 35 (am. 2017)', link('הצהרת נגישות', 'accessibility statement', 'נגישות', 'accessibility'), 'Publish an accessibility statement with a contact.',
    { ...ok(S.ilW3c, S.ilSi5568), note: 'Small businesses may be exempt (reported threshold NIS 100,000; verify).' }),
  R('IL-02', 'Accessibility basics (≈WCAG 2.0 AA)', 2, 'Reg. 35; IS 5568 part 1 (≈WCAG 2.0 AA); part 2 (Sep 2023) for documents', signal('a11y-basics'), 'Meet IS 5568 (≈WCAG 2.0 AA).', ok(S.ilW3c, S.ilSi5568)),
];

export const NG = [
  R('NG-01', 'Privacy and cookie notices on the homepage', 2, 'NDPA 2023 s. 27(3); GAID 2025 art. 7(k)-(l)', signal('privacy-linked'), 'Link the privacy and cookie notices on the homepage.', ok(S.ngGaid)),
  R('NG-02', 'Banner prominence (centre or side, not a bottom strip)', 2, 'GAID 2025 art. 7(l), 19(4), 19(6), 19(7)(a); from 19 Sep 2025', manual('Check that the consent banner is prominent (centre or side of the screen, not a bottom strip), offers accept and reject, and can be used without scrolling.'), 'Use a prominent banner with accept and reject, usable without scrolling.', ok(S.ngGaid)),
  R('NG-03', 'Consent before non-essential cookies', 2, 'GAID 2025 art. 19', manual('Check that non-essential cookies are set only after consent.'), 'Set non-essential cookies only after consent.', ok(S.ngGaid)),
];

export const ZA = [
  R('ZA-01', 'ECT Act s43 website disclosures', 3, 'ECT Act 2002 s. 43(1)(a)-(r)', count({ min: 4, groups: [
    ['legal status / registration number', 'registration number|reg\\.? no|\\(Pty\\) Ltd|CIPC'],
    ['physical address', 'physical address|street|road|avenue'],
    ['privacy policy', 'privacy'],
    ['returns / refunds', 'return|refund'],
    ['security procedures', 'security|SSL|encrypt'],
    ['complaints / ADR', 'complaint|dispute'],
  ] }), 'Publish the ECT Act s43 information (legal status, address, registration, policies, security procedures).',
  { applies: 'shop', ...ok(S.zaEct), note: 'There is no fine: missing s. 43 information lets the consumer cancel within 14 days (s. 43(3)).' }),
  R('ZA-02', 'PAIA manual', 2, 'PAIA s. 51 (all private bodies from 1 Jan 2022)', link('PAIA', 'promotion of access to information'), 'Publish the PAIA manual.',
    // Only the homepage links are read: the manual is often linked from a legal or contact page, or given on request.
    { missing: 'partial', ...ok(S.zaPaia), note: 'PARTIAL when no homepage link is found: the manual may be linked from another page; s. 51(3) asks for it to be on the website if the body has one.' }),
  R('ZA-03', 'Information Officer named', 2, 'POPIA s. 55(2); Information Officer details in the PAIA manual (PAIA s. 51; Guidance Note para 11.2)', text('information officer', 'any'), 'Name the registered Information Officer and give contact details on the site or in the PAIA manual.',
    { missing: 'partial', ...ok(S.zaPopia, S.zaIoGuidance), note: 'PARTIAL when not found in the pages read: the details may be only in the PAIA manual (often a PDF).' }),
  R('ZA-04', '7-day cooling-off', 1, 'ECT Act s. 44(1); exclusions s. 42(2)', text('(cancel|return|cooling[- ]off)[^.]{0,80}(?<!\\d)(7|seven) (business |working )?days|(?<!\\d)(7|seven) (business |working )?days[^.]{0,80}(cancel|return|cooling[- ]off)'), 'Explain the 7-day cooling-off right.', { applies: 'shop', ...ok(S.zaEct) }),
];

export const KE = [
  R('KE-01', 'ODPC registration (above thresholds)', 1, 'Data Protection Act 2019 s. 18; Data Protection (Registration of Data Controllers and Data Processors) Regulations 2021 (LN 265/2021) reg. 13 and Third Schedule', manual('Check ODPC registration: exempt only with annual turnover below KES 5 million and fewer than 10 employees, outside the Third Schedule sectors; the certificate is valid for 24 months.'), 'Register with the ODPC where required.', ok(S.keRegistration)),
  R('KE-02', 'Data Protection Act s. 29 notice elements', 1, 'Data Protection Act 2019 s. 29(a)-(h)',
    count({ where: 'privacy', min: 4, groups: [
      ['data subject rights', 'your rights|rights of (the )?data subject|right to (access|object|rectif|eras|delet|correct)'],
      ['purpose of collection', 'purpose'],
      ['third parties and transfers', 'third part|transfer'],
      ['contact details', `${EMAIL}|contact us|contact details`],
      ['security safeguards', 'security|safeguard'],
      ['voluntary or mandatory, and consequences of not providing', 'voluntary|mandatory|fail(ure)? to provide|consequence'],
    ] }),
    'Tell data subjects what s. 29 requires: rights, purpose, recipients and transfers, contacts, security safeguards, and whether providing data is mandatory.', { missing: 'partial', ...ok(S.keDpa) }),
];

export const MA = [R('MA-01', 'CNDP declaration or authorisation', 2, 'Loi 09-08 art. 12 (declaration or authorisation), art. 52 (sanction); no duty to display the CNDP number', text('\\bCNDP\\b|09-08'), 'Declare the processing to the CNDP (or obtain its authorisation); showing the receipt or authorisation number is good practice and evidence.',
  { missing: 'manual', ...ok(S.ma0908, S.maCndp) })];

export const WORLD = { US, 'US-CA': US_CA, 'US-STATES': US_STATES, CA, MX, BR, AR, PE, CO, CL, JP, KR, CN, VN, PH, SG, ID, IN, AU, NZ, SA, AE, EG, IL, NG, ZA, KE, MA };
