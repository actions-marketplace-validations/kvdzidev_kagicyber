import { R, link, text, count, signal, lang, hasLang, inventory, browserReject, manual, plRegistry, P } from './dsl.js';

/** Date of the legal verification these rules were last checked against (rules with a primary source only). */
const CHECKED = '2026-12-07';

/** Primary sources (official texts and regulator pages) used in the 2026-12-07 verification. */
const S = {
  gdpr: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj',
  eCommerceDir: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32000L0031',
  // Poland
  usude: 'https://api.sejm.gov.pl/eli/acts/DU/2024/1513/text/U/D20241513Lj.pdf',
  ksh: 'https://eli.gov.pl/api/acts/DU/2024/18/text/U/D20240018Lj.pdf',
  upk: 'https://api.sejm.gov.pl/eli/acts/DU/2026/1244/text/T/D20261244L.pdf',
  pke: 'https://api.sejm.gov.pl/eli/acts/DU/2024/1221/text/T/D20241221L.pdf',
  pkeEli: 'https://eli.gov.pl/eli/DU/2024/1221',
  jezyk: 'https://api.sejm.gov.pl/eli/acts/DU/2021/672/text/T/D20210672L.pdf',
  ceny: 'https://api.sejm.gov.pl/eli/acts/DU/2023/168/text.html',
  dozik10: 'https://uokik.gov.pl/Download/1710',
  dozik9: 'https://uokik.gov.pl/Download/1709',
  dostepnosc: 'https://api.sejm.gov.pl/eli/acts/DU/2024/731/text/T/D20240731L.pdf',
  // Germany
  ddg5: 'https://www.gesetze-im-internet.de/ddg/__5.html',
  tddg28: 'https://www.gesetze-im-internet.de/ttdsg/__28.html',
  lgm2022: 'https://www.gesetze-bayern.de/Content/Document/Y-300-Z-BECKRS-B-2022-N-612',
  lgm2023: 'https://www.gesetze-bayern.de/Content/Document/Y-300-Z-BECKRS-B-2023-N-6354',
  bghFonts: 'https://curia.europa.eu/site/upload/docs/application/pdf/2026-02/vi_zr_258-24.pdf',
  bgb312j: 'https://www.gesetze-im-internet.de/bgb/__312j.html',
  bgb312k: 'https://www.gesetze-im-internet.de/bgb/__312k.html',
  bgb356a: 'https://www.gesetze-im-internet.de/bgb/__356a.html',
  bgbl2026: 'https://www.recht.bund.de/bgbl/1/2026/28/VO.html',
  brDrs726: 'https://dserver.bundestag.de/brd/2026/0007-26.pdf',
  bfsg14: 'https://www.gesetze-im-internet.de/bfsg/__14.html',
  bfsg3: 'https://www.gesetze-im-internet.de/bfsg/__3.html',
  // Austria
  ecg: 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20001703',
  medienG25: 'https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10000719&Paragraf=25',
  ugb14: 'https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10001702&Paragraf=14',
  tkg165: 'https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20011678&Paragraf=165',
  fagg: 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20008847',
  // Switzerland
  dsg: 'https://www.fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2022/491/20230901/de/html/fedlex-data-admin-ch-eli-cc-2022-491-20230901-de-html-1.html',
  uwg: 'https://www.fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/1988/223_223_223/20220101/de/html/fedlex-data-admin-ch-eli-cc-1988-223_223_223-20220101-de-html-1.html',
  edoebCookies: 'https://www.edoeb.admin.ch/dam/de/sd-web/ByXs53ExpIEy/20260327%20Merkblatt%20Cookies_DE.pdf',
  // France
  lcen: 'https://www.legifrance.gouv.fr/jorf/article_jo/JORFARTI000049563632',
  r123237: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000023379456/',
  cnil2025: 'https://cnil.fr/fr/regulation-des-cookies-la-cnil-poursuit-le-plan-daction-initie-en-2019-et-prononce-deux-amendes',
  toubon: 'https://www.culture.gouv.fr/en/switchToLanguage/81119/eng-GB',
  dgccrfResiliation: 'https://www.economie.gouv.fr/dgccrf/resiliation-des-contrats-quels-changements-pour-les-professionnels',
  f33338: 'https://entreprendre.service-public.gouv.fr/vosdroits/F33338?lang=fr',
  // Italy, Spain
  garante: 'https://www.garanteprivacy.it/home/docweb/-/docweb-display/print/9677876',
  aepd: 'https://www.aepd.es/prensa-y-comunicacion/notas-de-prensa/aepd-actualiza-guia-cookies-para-adaptarla-a-nuevas-directrices-cepd',
  ley10_2025: 'https://boe.es/boe/dias/2025/12/27/pdfs/BOE-A-2025-26698.pdf',
  // Benelux, Ireland
  acm: 'https://www.acm.nl/nl/onderwerpen/telecommunicatie/internet/cookies',
  gba: 'https://www.gegevensbeschermingsautoriteit.be/burger/thema-s/internet/cookies',
  ieSi336: 'https://www.irishstatutebook.ie/eli/2011/si/336/made/en/print',
  ieS151: 'https://revisedacts.lawreform.ie/eli/2014/act/38/section/151/revised/en/html',
  // Central Europe
  uoou: 'https://uoou.gov.cz/media/poskytnute-informace/2025/1292025/prikaz-cj-uoou-0248222-9.pdf',
  sk452: 'https://static.slov-lex.sk/pdf/SK/ZZ/2021/452/ZZ_2021_452_20260530.pdf',
  skRu: 'https://www.teleoff.gov.sk/files/urad/odbory-oddelenia/odbor-statneho-dohladu-elektronickych-komunikacii/problematika-cookies/stanovisko-uradu-k-ziskavaniu-suhlasu/cookies-stanovisko_12-11-2025.pdf',
  ektv: 'https://njt.jog.gov.hu/jogszabaly/2001-108-00-00',
  ektvSztnh: 'https://www.sztnh.gov.hu/sites/default/files/2001_cviii_torveny.pdf',
  eht: 'https://njt.jog.gov.hu/jogszabaly/2003-100-00-00',
  // Nordic, Baltic, south-east EU
  seLek: 'https://data.riksdagen.se/dokument/sfs-2022-482.text',
  seLekForordning: 'https://data.riksdagen.se/dokument/sfs-2022-511.html',
  seEhandel: 'https://data.riksdagen.se/dokument/sfs-2002-562.text',
  seKonsumentverket: 'https://www.konsumentverket.se/en/articles/information-about-distance-contracts-rules-for-companies/',
  dkNettjek: 'https://forbrugerombudsmanden.dk/media/18319/nettjek.pdf',
  dkCookie: 'https://www.retsinformation.dk/eli/lta/2011/1148/pdf',
  fiKkv: 'https://www.kkv.fi/en/consumer-affairs/online-stores/obligation-to-provide-information-in-online-stores/',
  fi917: 'https://data.finlex.fi/api/media/statute-foreign-language-translation/70891/mainPdf/main.pdf',
  fiTraficom: 'https://www.kyberturvallisuuskeskus.fi/files/media/regulation/Guidance_on_the_use_of_web_cookies_for_the_service_providers%20%28002%29.pdf',
  eeEss: 'https://www.riigiteataja.ee/public-api/api/v1/akt/111072026086/blob-html',
  lvVvl: 'https://likumi.lv/ta/id/14740-valsts-valodas-likums',
  lvIspl: 'https://likumi.lv/ta/id/96619-informacijas-sabiedribas-pakalpojumu-likums',
  mtSl586: 'https://legislation.mt/eli/sl/586.1/eng/pdf',
  cyLaw: 'http://www.cylaw.org/nomoi/enop/non-ind/2004_1_112/full.html',
  // United Kingdom, Turkey
  gbSi2015: 'https://www.legislation.gov.uk/uksi/2015/17/part/6',
  gbPecrA1: 'https://www.legislation.gov.uk/uksi/2003/2426/schedule/A1',
  gbSi2026: 'https://www.legislation.gov.uk/uksi/2026/82/regulation/2/made',
  gbCcr29: 'https://www.legislation.gov.uk/uksi/2013/3134/regulation/29',
  gbDmcc230: 'https://www.legislation.gov.uk/ukpga/2024/13/section/230',
  gbDmccSch20: 'https://www.legislation.gov.uk/ukpga/2024/13/schedule/20',
  gbOsa: 'https://legislation.gov.uk/ukpga/2023/50/schedule/13/paragraph/4',
  gbIcoDuaa: 'https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/02/statement-on-the-commencement-of-the-data-use-and-access-act-duaa',
  gbDsitDuaa: 'https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement',
  trVerbis: 'https://www.kvkk.gov.tr/Icerik/6592/Board-Decision-on-Data-Controllers-to-be-Derogated-from-the-Obligation-of-Registration-with-the-Data-Controllers-Registry',
  trTicaret: 'https://ticaret.gov.tr/ic-ticaret/sikca-sorulan-sorular/elektronik-ticaret',
};

/** Withdrawal-function link test shared by DE-10 (§ 356a BGB) and AT-06 (§ 13a FAGG). */
const WITHDRAWAL_FUNCTION = ['vertrag widerrufen', 'widerruf bestätigen', 'widerruf erklären', 'widerrufsbutton'];

export const PL = [
  R('PL-01', 'Regulamin świadczenia usług drogą elektroniczną published', 3, 'Art. 8 ust. 1 pkt 1-2 UŚUDE (t.j. Dz.U. 2024 poz. 1513 ze zm.)', link('regulamin', 'warunki korzystania', 'warunki świadczenia', 'ogólne warunki', 'owu'),
    'Publish terms of electronic services (regulamin), required for any e-service (account, shop, newsletter, contact or booking form, comments). Make them available free of charge before the contract is concluded, in a form that can be downloaded and stored: provisions not made available do not bind the user (art. 8 ust. 2). Link them in the footer.',
    { source: S.usude, checked: CHECKED, note: 'A static business-card site with no e-service should be PARTIAL, not FAIL: the scan cannot tell whether a contact form or account exists, so review a FAIL on such a site manually.' }),
  R('PL-02', 'Regulamin covers the complaint procedure', 2, 'Art. 8 ust. 3 pkt 4 UŚUDE; for consumers art. 12 ust. 1 pkt 8 and art. 7a ustawy o prawach konsumenta (t.j. Dz.U. 2026 poz. 1244)', text('reklamac|tryb(u)? postępowania reklamacyjnego', 'terms'),
    'Describe how complaints about the e-service are filed and handled (art. 8 ust. 3 pkt 1-4 UŚUDE are the mandatory minimum of the regulamin).', { source: [S.usude, S.upk], checked: CHECKED, note: 'Meant to fail only when a regulamin exists without the complaint procedure; a missing regulamin is PL-01.' }),
  R('PL-03', 'NIP shown (operator data in online offers)', 2, 'Art. 20 ust. 3 Prawa przedsiębiorców (offers at a distance); art. 206 § 1 pkt 3 KSH (sp. z o.o.), art. 374 § 1 pkt 3 KSH (S.A.)', text('NIP[:\\s]*(PL)?\\s?\\d{3}-?\\d{3}-?\\d{2}-?\\d{2}|NIP[:\\s]*\\d{10}'),
    'Show the NIP (tax ID) with the company data.',
    // Prawo przedsiębiorców art. 20 checked only in a secondary source: https://standardyprawa.pl/akt/41/art/7686
    { source: S.ksh, checked: CHECKED, note: 'For a sole trader\'s business-card site without online offers a missing NIP should be PARTIAL; review manually.' }),
  R('PL-04', 'Registry court and KRS number (companies in the KRS)', 2, 'Art. 206 § 1 pkt 2 and art. 374 § 1 pkt 2 KSH (registry court and KRS number); art. 12 ust. 1 pkt 2 ustawy o prawach konsumenta (consumer distance sales)',
    plRegistry('KRS[:\\s.]*(nr|numer)?[:\\s.]*\\d{10}[\\s\\S]{0,300}?s(ą|a)d\\p{L}*\\s+rej(on|estr)|s(ą|a)d\\p{L}*\\s+rej(on|estr)[\\s\\S]{0,300}?KRS[:\\s.]*(nr|numer)?[:\\s.]*\\d{10}'),
    'Companies in the KRS (sp. z o.o., S.A., partnerships, foundations): show the 10-digit KRS number together with the registry court (e.g. "Sąd Rejonowy ... Wydział Gospodarczy KRS"); the word "KRS" alone is not enough. Sole traders are in CEIDG, not the KRS: the NIP identifies them and no KRS number applies. REGON is not required on the website.',
    { source: [S.ksh, S.upk], checked: CHECKED, note: 'A sole trader running a shop should show its CEIDG data (PARTIAL when missing); the engine reports sole traders as N/A here.' }),
  R('PL-05', 'Share capital stated (sp. z o.o. / S.A.)', 2, 'Art. 206 § 1 pkt 4 KSH (sp. z o.o.; for a company formed in S24, until contributions are paid, the information that they have not been paid); art. 374 § 1 pkt 4 KSH (S.A.: share capital and the amount paid up)', text('kapita\\p{L}* zakładow\\p{L}*|kapitał zakładowy'),
    'A sp. z o.o. or S.A. must state its share capital on every company website, not only a shop (an S.A. also how much has been paid up). This applies to the operator\'s own form only, not to companies the site names (payment operators, couriers, software providers).',
    { entity: 'capital', source: S.ksh, checked: CHECKED, note: 'S.A.: check manually that the paid-up amount is also stated. Art. 206 § 1 pkt 5 / art. 374 § 1 pkt 5 KSH (group of companies) is not checked automatically.' }),
  R('PL-06', 'Cookies: opt-in before non-essential storage', 3, 'Art. 399 ust. 1-3 ustawy z 12.07.2024 Prawo komunikacji elektronicznej (Dz.U. 2024 poz. 1221), od 10.11.2024', signal('trackers-before-consent'),
    'Collect opt-in consent before storing or reading non-essential cookies.', { source: [S.pke, S.pkeEli], checked: CHECKED }),
  R('PL-07', 'Privacy notice and consumer information in Polish', 2, 'Art. 12 ust. 1 RODO; art. 7 ust. 1 and art. 7a ust. 1 ustawy o języku polskim (t.j. Dz.U. 2021 poz. 672)', lang('pl', 'privacy'),
    'Provide the privacy notice, terms and consumer information in Polish.',
    { source: S.jezyk, checked: CHECKED, note: 'Applies to consumer-facing services; for a B2B-only service a missing Polish version should be PARTIAL. Whether the GDPR notice is "consumer information required by other provisions" under the Polish Language Act is a question for a lawyer.' }),
  R('PL-08', 'Complaint to the President of UODO mentioned', 2, 'Art. 13 ust. 2 lit. d and art. 14 ust. 2 lit. e RODO', text('UODO|Prezes(a)? Urzędu Ochrony Danych', 'privacy'),
    'Name the President of UODO as the supervisory authority for complaints.', { missing: 'partial', note: 'GDPR requires the right to lodge a complaint with a supervisory authority, not the authority\'s name: a notice that mentions the right without naming UODO is PARTIAL, not FAIL.' }),
  R('PL-09', 'Omnibus: lowest price of the last 30 days next to promotions', 3, 'Art. 4 ust. 2 ustawy z 9.05.2014 o informowaniu o cenach towarów i usług (t.j. Dz.U. 2023 poz. 168)',
    text('najni(ż|z)sza cena( z (ostatnich )?30 dni| (w ciągu|z) 30| przed obniżk|[^.]{0,80}cena regularna)'), 'Show "Najniższa cena z 30 dni przed obniżką" next to each promotional price.',
    {
      applies: 'shop', trigger: P.discount, source: [S.ceny, S.dozik10, S.dozik9], checked: CHECKED,
      note: 'UOKiK decisions of 31.12.2025 (announced 12-14.01.2026, not final): Zalando SE, DOZIK 10/2025, PLN 30,945,000 for two practices, of which PLN 15,143,000 for not showing the lowest price of the 30 days before a reduction (PLN 15,802,000 for misleading "Okazje"); Whaleco Technology Ltd (Temu), DOZIK-9/2025, about PLN 5.91M.',
    }),
  R('PL-10', 'Withdrawal function ("Odstąp od umowy"), not yet required in Poland', 1, 'Directive (EU) 2023/2673 (art. 11a of Directive 2011/83/EU), applies from 19 Jun 2026; not transposed in Poland as of 7 Dec 2026 (government draft UC169)',
    link('odstąp od umowy', 'odstąpienie od umowy', 'formularz odstąpienia'), 'Add an online withdrawal function if you sell to consumers in EU states that have transposed the directive; in Poland it becomes mandatory only once the law is amended.',
    {
      applies: 'shop', missing: 'manual', withdrawal: 'form', source: S.upk, checked: CHECKED,
      penalty: 'No Polish penalty until the directive is transposed; in cross-border sales the law (and penalties) of the consumer\'s state applies.',
      note: 'Information only for shops selling in Poland. Shops targeting states that have transposed the directive should treat a missing function as PARTIAL (not detected automatically). Re-check the transposition status before every release.',
    }),
  R('PL-11', 'Accessibility information for the e-commerce service (EAA)', 2, 'Art. 32 ust. 2 pkt 1 lit. c ustawy z 26.04.2024 o zapewnianiu spełniania wymagań dostępności niektórych produktów i usług przez podmioty gospodarcze (Dz.U. 2024 poz. 731); scope art. 3 ust. 2 pkt 6; microenterprises exempt (art. 4 pkt 1); from 28.06.2025 (art. 88)',
    link('dostępność', 'dostepnosc', 'informacja o dostępności', 'deklaracja dostępności', 'accessibility'), 'Publish information on how the e-commerce service meets the accessibility requirements (in the terms or on a separate page). Microenterprises providing services are exempt. This is not the public-sector "deklaracja dostępności".',
    { applies: 'shop', missing: 'partial', source: S.dostepnosc, checked: CHECKED, note: 'The information may also sit inside the regulamin; check it there when no link is found.' }),
  R('PL-13', 'Pre-contract information in the shop', 2, 'Art. 12 ust. 1 ustawy o prawach konsumenta (t.j. Dz.U. 2026 poz. 1244)', manual('Go through the shop before the order: check the information of art. 12 ust. 1 UPK (trader identity and contact, main characteristics, total price and delivery costs, payment and delivery, complaint procedure, right of withdrawal).'),
    'Give consumers the art. 12 ust. 1 UPK information clearly before they are bound by the order.', { applies: 'shop', source: S.upk, checked: CHECKED }),
  R('PL-14', 'Newsletter and e-mail marketing: prior consent, business recipients included', 2, 'Art. 398 ustawy z 12.07.2024 Prawo komunikacji elektronicznej (Dz.U. 2024 poz. 1221); sending without consent is also an act of unfair competition (art. 398 ust. 4)',
    manual('Check the newsletter sign-up: a separate, unticked consent to commercial information by e-mail, also when the recipient is a business.'), 'Collect prior consent before sending commercial e-mails or SMS, to consumers and businesses alike.',
    { trigger: P.newsletter, source: [S.pke, S.pkeEli], checked: CHECKED }),
];

export const DE = [
  R('DE-01', 'Impressum easily recognisable, directly reachable and permanently available', 3, '§ 5 Abs. 1 DDG (Digitale-Dienste-Gesetz)', link('impressum'),
    'Add an "Impressum" link in the footer of every page, easily recognisable and directly reachable.', { source: S.ddg5, checked: CHECKED, note: 'Purely private, non-commercial sites are not covered by § 5 DDG.' }),
  R('DE-02', 'Register court and number', 2, '§ 5 Abs. 1 Nr. 4 DDG', text('Amtsgericht|Registergericht|Regist(er|ration|ry) court|Commercial regist(er|ry)|\\b(HR[AB]|VR|PR|GnR)\\s?\\d+', 'legal'),
    'State the register court and the register number (HRB/HRA, VR, PR or GnR).', { trigger: '(?c)\\bGmbH\\b|\\bAG\\b|\\bUG\\b|\\bKG\\b|\\bOHG\\b|\\be\\.K\\.|\\be\\.V\\.|\\bPartG\\b|\\beG\\b', source: S.ddg5, checked: CHECKED }),
  R('DE-03', 'USt-IdNr. or Wirtschafts-Identifikationsnummer shown', 2, '§ 5 Abs. 1 Nr. 6 DDG (USt-IdNr. or Wirtschafts-Identifikationsnummer, if one exists)', text('USt-?Id(Nr|\\.-Nr)?|Umsatzsteuer-Identifikationsnummer|Wirtschafts-Identifikationsnummer|W-IdNr|\\bDE\\s?\\d{9}\\b'),
    'Show the VAT ID (USt-IdNr.) or the Wirtschafts-Identifikationsnummer if one has been issued.', { missing: 'partial', source: S.ddg5, checked: CHECKED }),
  R('DE-04', 'Authorised representatives named', 2, '§ 5 Abs. 1 Nr. 1 DDG', text('(?c)(Geschäftsführ\\w*|[Vv]ertreten durch|Vertretungsberechtigt\\w*|Vorstand|Inhaber\\w*|Managing [Dd]irectors?|[Rr]epresented by|Board of Management|Executive Board|CEO)[:\\s]+(Herr |Frau |Dr\\. |Mr\\.? |Ms\\.? )?\\p{Lu}\\p{Ll}+ \\p{Lu}\\p{Ll}+', 'legal'), 'Name the managing directors / authorised representatives.',
    { trigger: '(?c)\\bGmbH\\b|\\bAG\\b|\\bUG\\b|\\bKG\\b|\\bOHG\\b|\\be\\.K\\.|\\be\\.V\\.|\\bPartG\\b|\\beG\\b', source: S.ddg5, checked: CHECKED }),
  R('DE-05', 'Cookies: consent per § 25 TDDDG', 3, '§ 25 Abs. 1 TDDDG', signal('trackers-before-consent'), 'Obtain consent before storing or accessing non-essential information on the device.', { source: S.tddg28, checked: CHECKED }),
  R('DE-06', 'Privacy notice in the language of the target users (German for German-language sites)', 2, 'Art. 12 Abs. 1 DSGVO (clear and plain language; no statute requiring German was found)', lang('de', 'privacy'),
    'Provide the privacy notice in German when the site addresses German-speaking users.', { missing: 'partial', source: S.gdpr }),
  R('DE-07', 'Google Fonts loaded from Google servers (risk; legal position pending at the CJEU)', 1, 'Art. 6 Abs. 1 DSGVO; LG München I, 20.01.2022, 3 O 17493/20 (EUR 100 to one plaintiff); mass claims held abusive by LG München I, 4 O 13063/22; questions pending at the CJEU after BGH, 28.08.2025, VI ZR 258/24',
    inventory('googleFonts', false), 'Self-host Google Fonts (or load them only after consent) so that visitors\' IP addresses are not sent to Google.',
    { missing: 'partial', source: [S.lgm2022, S.lgm2023, S.bghFonts], checked: CHECKED }),
  R('DE-08', 'Order button "zahlungspflichtig bestellen"', 3, '§ 312j Abs. 3 Satz 2 BGB', manual('Go to the last checkout step: the button must read "zahlungspflichtig bestellen" or an equally unambiguous wording.'),
    'Label the final button "zahlungspflichtig bestellen" or an equally unambiguous wording.', { applies: 'shop', source: S.bgb312j, checked: CHECKED }),
  R('DE-09', 'Cancellation button "Verträge hier kündigen"', 3, '§ 312k Abs. 1-2 BGB ("Verträge hier kündigen", then "jetzt kündigen"); financial services excluded', link('verträge hier kündigen', 'vertrag kündigen', 'kündigungsbutton', 'kündigen'),
    'Add a permanently available "Verträge hier kündigen" button leading to a confirmation page with a "jetzt kündigen" button.', { applies: ['shop', 'saas'], trigger: `${P.subscription}|laufzeit|monatlich kündbar|kündigungsfrist`, source: S.bgb312k, checked: CHECKED }),
  R('DE-10', 'Withdrawal function "Vertrag widerrufen" leading to "Widerruf bestätigen"', 3, '§ 356a Abs. 1 and 3 BGB as amended by the Act of 3 Feb 2026 (BGBl. 2026 I Nr. 28), from 19 Jun 2026', link(...WITHDRAWAL_FUNCTION),
    'Add a "Vertrag widerrufen" function leading to a "Widerruf bestätigen" step.',
    { applies: ['shop', 'saas'], withdrawal: 'form', effectiveFrom: '2026-06-19', source: [S.bgb356a, S.bgbl2026, S.brDrs726], checked: CHECKED, note: 'Consumer (B2C) contracts only. A function that is only reachable after login should be PARTIAL; check it manually.' }),
  R('DE-11', 'Widerrufsbelehrung (updated for the online withdrawal function) and Muster-Widerrufsformular', 3, 'Art. 246a § 1 Abs. 2 Satz 1 Nr. 1 EGBGB; Anlage 2 (model form, unchanged); Anlage 1 amended (Gestaltungshinweise 3 and 6 replaced from 19 Jun 2026)',
    count({ groups: [['Widerrufsbelehrung', 'widerrufsbelehrung|widerrufsrecht'], ['Muster-Widerrufsformular', 'muster-widerrufsformular|widerrufsformular'], ['online withdrawal function', 'widerrufsfunktion|vertrag widerrufen|widerruf bestätigen|online widerrufen']] }),
    'Publish the statutory Widerrufsbelehrung, updated to mention the online withdrawal function, and the model withdrawal form.', { applies: 'shop', withdrawal: 'form', source: S.brDrs726, checked: CHECKED }),
  R('DE-12', 'Barrierefreiheit (BFSG) information', 2, '§ 14 Abs. 1 Nr. 2 BFSG and Anlage 3; § 2 Nr. 26 (B2C e-commerce); microenterprises exempt (§ 3 Abs. 3 with § 2 Nr. 17: fewer than 10 employees and turnover or balance sheet up to EUR 2M)', link('barrierefreiheit', 'erklärung zur barrierefreiheit'),
    'Publish accessibility information for the B2C shop (microenterprises exempt).', { applies: 'shop', missing: 'partial', source: [S.bfsg14, S.bfsg3], checked: CHECKED, note: 'Company size cannot be seen passively, so a missing statement is PARTIAL.' }),
];

export const AT = [
  R('AT-01', 'Impressum (§ 5 ECG) and Offenlegung (§ 25 MedienG)', 3, '§ 5 Abs. 1 ECG; § 25 Abs. 1, 2, 5 MedienG (every website, private ones included)', link('impressum', 'offenlegung'),
    'Publish an Impressum including the Offenlegung under § 25 MedienG.', { source: [S.ecg, S.medienG25], checked: CHECKED, note: 'Small websites may give the simplified Offenlegung of § 25 Abs. 5 MedienG.' }),
  R('AT-02', 'Firma, Rechtsform, Sitz, Firmenbuchnummer and Firmenbuchgericht', 2, '§ 14 Abs. 1 UGB; § 5 Abs. 1 Z 4 ECG', text('\\bFN\\s?\\d{5,6}\\s?[a-z]\\b|Firmenbuch|Compan(y|ies) regist(er|ry)|Commercial regist(er|ry)'),
    'State the company name, legal form, registered office, company register number (FN) and register court.', { trigger: '(?c)\\bGmbH\\b|\\bAG\\b|\\bKG\\b|\\bOG\\b|\\be\\.U\\.', source: [S.ugb14, S.ecg], checked: CHECKED }),
  R('AT-03', 'UID-Nummer', 2, '§ 5 Abs. 1 Z 7 ECG', text('\\bATU\\s?\\d{8}\\b'), 'Show the UID (VAT) number if one has been issued.', { missing: 'partial', source: S.ecg, checked: CHECKED }),
  R('AT-04', 'Cookies consent', 3, '§ 165 Abs. 3 TKG 2021', signal('trackers-before-consent'), 'Collect consent before non-essential cookies.', { source: S.tkg165, checked: CHECKED }),
  R('AT-05', 'Chamber / supervisory authority', 1, '§ 5 Abs. 1 Z 5 (supervisory authority) and Z 6 (chamber, professional title, professional rules) ECG', text('Wirtschaftskammer|\\bWKO\\b|Aufsichtsbehörde|Gewerbebehörde|Bezirkshauptmannschaft|Magistrat', 'imprint'),
    'Name the competent supervisory authority and, where applicable, the chamber membership, professional title and professional rules.', { missing: 'partial', source: S.ecg, checked: CHECKED }),
  R('AT-06', 'Withdrawal function "Vertrag widerrufen" leading to "Widerruf bestätigen"', 3, '§ 13a FAGG (BGBl. I Nr. 59/2026), from 1 Oct 2026 for contracts concluded after 30 Sep 2026', link(...WITHDRAWAL_FUNCTION),
    'Add a "Vertrag widerrufen" function leading to a "Widerruf bestätigen" step for consumer contracts concluded online.',
    { applies: ['shop', 'saas'], withdrawal: 'form', effectiveFrom: '2026-10-01', source: S.fagg, checked: CHECKED, note: 'Consumer (B2C) contracts only.' }),
];

export const FR = [
  R('FR-01', 'Publisher identification (mentions légales)', 3, 'LCEN art. 1-1 I (inserted by loi 2024-449 art. 48; formerly art. 6 III-1); penalty art. 1-2', link('mentions légales', 'mentions legales', 'mentions-legales'),
    'Publish the publisher identification ("Mentions légales") and keep it directly accessible from every page.',
    { missing: 'partial', source: S.lcen, checked: CHECKED, note: 'The law requires the data to be accessible, not a page with this title: the data itself is checked by FR-02 to FR-05. Non-professional publishers may give only the host (art. 1-1 II).' }),
  R('FR-02', 'RCS / SIREN number', 2, 'LCEN art. 1-1 I 1°-2°; Code de commerce R123-237 (1°, 2° and last paragraph: website)', text('\\bRCS\\b|\\bSIREN\\b|\\bSIRET\\b|\\bRM\\b|\\bRNE\\b|Registre du commerce|Trade and Companies Regist(er|ry)'), 'Show the RCS (or RM / RNE) registration and SIREN.',
    { source: [S.lcen, S.r123237], checked: CHECKED }),
  R('FR-03', 'Share capital', 1, 'LCEN art. 1-1 I 2° (capital social)', text('capital( social)?\\s*(de|:)?\\s*\\d|capital social|au capital de|share capital (of )?(EUR|euros?|€)?\\s?\\d'), 'State the share capital of the company.', { trigger: '(?c)\\bSASU?\\b|\\bSARL\\b|\\bEURL\\b|\\bS\\.?A\\.?(?![\\p{L}])|[Ss]oci\u00e9t\u00e9 (anonyme|par actions simplifi\u00e9e|\u00e0 responsabilit\u00e9 limit\u00e9e)|simplified stock corporation', source: S.lcen, checked: CHECKED }),
  R('FR-04', 'Directeur de la publication', 2, 'LCEN art. 1-1 I 3°', text('direct(eur|rice) de (la )?publication|responsable (de )?(la )?publication|director of (the )?publication|publication director|publishing director'), 'Name the publication director.',
    { source: S.lcen, checked: CHECKED, note: 'Not applicable to non-professional publishers (art. 1-1 II).' }),
  R('FR-05', 'Hosting provider name, address and phone number', 2, 'LCEN art. 1-1 I 4°', text('hébergeur|hébergé par|hebergeur|hébergement|hosting provider|hosted by|hosting company'), 'Name the hosting provider with its address and phone number.', { source: S.lcen, checked: CHECKED }),
  R('FR-06', 'Refusing cookies as easy as accepting (CNIL)', 3, 'Loi 78-17 art. 82; CNIL délibérations 2020-091 (guidelines) and 2020-092 (recommendation) of 17.09.2020', browserReject(),
    'Offer "Tout refuser" on the first layer with the same prominence as "Tout accepter".',
    {
      kind: 'guidance', source: S.cnil2025, checked: CHECKED,
      note: 'Enforced CNIL position. The 2025 CNIL fines are not examples of a missing reject button: Google (EUR 325M) concerned mainly ads in Gmail (CPCE L34-5); Shein (EUR 150M) had a "Tout refuser" button that did not work. Confirm the deliberation numbers in Légifrance.',
    }),
  R('FR-07', 'Consumer offer and legal information in French', 2, 'Loi n° 94-665 (Loi Toubon) art. 2 (offer and presentation of goods and services, online included); GDPR art. 12(1) for the privacy notice', lang('fr', 'privacy'),
    'Provide the consumer offer and legal information in French.', { applies: ['shop', 'saas'], source: S.toubon, checked: CHECKED, note: 'Only B2C offers targeting France; a B2B-only service is not covered.' }),
  R('FR-08', 'Order button "Commande avec obligation de paiement"', 3, 'Code de la consommation L221-14', manual('Check the final checkout button wording.'), 'Label the final button "Commande avec obligation de paiement".',
    // Wording checked only in a secondary source: https://french-business-law.com/rench-legislation-art/article-l221-14-of-the-french-consumer-code
    { applies: 'shop' }),
  R('FR-09', 'Online termination function ("résilier votre contrat")', 3, 'Code de la consommation L215-1-1; D215-1 to D215-3 (décret 2023-417)', link('résilier votre contrat', 'notification de la résiliation', 'résilier', 'résiliation', 'resilier'),
    'Provide a "résilier votre contrat" function for contracts concluded online.', { applies: ['shop', 'saas'], trigger: P.subscription, source: S.dgccrfResiliation, checked: CHECKED }),
  R('FR-10', 'Consumer mediator named', 2, 'Code de la consommation L612-1, L616-1, R616-1; penalty L641-1', text('médiat(eur|ion) de la consommation|médiateur'), 'Name the consumer mediator and its contact details.',
    { applies: ['shop', 'saas'], source: S.f33338, checked: CHECKED }),
];

export const IT = [
  R('IT-01', 'Partita IVA on the homepage', 3, 'Art. 35 c. 1 DPR 633/1972 ("nella home-page dell\'eventuale sito web")', text('(P\\.?\\s?IVA|Partita IVA|P\\.\\s?I\\.|C\\.F\\. e P\\.\\s?IVA)[\\s:.]*(IT)?\\s?\\d{11}', 'home'), 'Show the Partita IVA on the homepage (usually the footer).',
    // Text read in a mirror of the official text: https://www.brocardi.it/testo-unico-iva/titolo-ii/art35.html
    { note: 'Applies to operators registered for VAT in Italy, not to every Italian-language site.' }),
  R('IT-02', 'Cookie banner: an X that closes it without consent, or "Rifiuta"', 3, 'D.Lgs. 196/2003 art. 122; Garante, Linee guida cookie 10.06.2021 (doc. web 9677876) §7.1',
    manual('Open the site in a fresh browser: the first layer needs an X (as visible as the other buttons) that closes the banner without consent, or a "Rifiuta" button; after using it no trackers may load.'),
    'Add an X that closes the banner without consent (or a "Rifiuta" button) on the first layer, as visible as the other buttons.',
    { kind: 'guidance', source: S.garante, checked: CHECKED, note: 'A separate "Rifiuta" button is not mandatory: the Garante accepts an X that closes the banner without consent. The browser test does not recognise such an X, so this row is checked manually.' }),
  R('IT-03', 'Footer link to change cookie choices', 2, 'Garante, Linee guida cookie §7.1 (footer link); GDPR art. 7(3)', { type: 'link', keywords: ['cookie', 'preferenze', 'impostazioni'], orCmp: true }, 'Add a footer link that reopens cookie preferences.',
    { kind: 'guidance', source: S.garante, checked: CHECKED, note: 'A floating CMP icon alone is PARTIAL, not a pass.' }),
  R('IT-04', 'Privacy notice in Italian (when targeting Italy)', 2, 'GDPR art. 12(1) (clear and plain language)', lang('it', 'privacy'), 'Provide the privacy notice in Italian.', { missing: 'partial', source: S.gdpr }),
  R('IT-05', 'Registro delle imprese (office and number) and paid-up capital', 1, 'Art. 2250 c.c.: registered office, register office and number, paid-up share capital; the REA number is not required',
    text('Registro (delle )?Imprese|(n\\.|numero|nr\\.?) (di )?iscrizione|capitale sociale|\\bREA\\b|Compan(y|ies) Regist(er|ry)|Register of Companies|share capital'), 'State the registered office, the Registro delle imprese office and number and, for companies, the paid-up share capital.',
    // Secondary source only: https://www.fisco7.it/2013/09/corrispondenza-e-siti-web-quali-indicazioni-obbligatorie/
    // Art. 2250 binds companies: a ditta individuale is not asked for a capital or a register office.
    { missing: 'partial', verify: true, trigger: '(?c)\\bS\\.r\\.l\\.|\\bS\\.p\\.A\\.|\\bS\\.a\\.s\\.|\\bS\\.n\\.c\\.|\\bS\\.R\\.L\\.|\\bS\\.P\\.A\\.|\\bSRL\\b|\\bSPA\\b|\\bS\\.r\\.l\\.s\\.' }),
];

export const ES = [
  R('ES-01', 'Aviso legal', 3, 'LSSI-CE art. 10.1', link('aviso legal', 'aviso-legal', 'información legal'), 'Publish an "Aviso legal" page with the operator data.',
    // LSSI read in a copy of the BOE consolidated text: https://www.dominios.es/sites/dominios/files/files/%5B5%5D%20BOE-A-2002-13758-consolidado.pdf
    { missing: 'partial', note: 'The law requires the data, not a page with this title: the data is checked by ES-02 and ES-03.' }),
  R('ES-02', 'NIF / CIF shown', 2, 'LSSI-CE art. 10.1.e)', text('(?c)\\bNIF\\b|\\bCIF\\b|\\bNIE\\b|N\\.I\\.F|\\b[ABCDEFGHJNPQRSUVW]-?\\d{7}[0-9A-J]\\b'), 'Show the NIF/CIF (or NIE).'),
  R('ES-03', 'Registro Mercantil data', 1, 'LSSI-CE art. 10.1.b)', text('Registro Mercantil|\\bTomo\\b|\\bFolio\\b|\\bHoja\\b|(Commercial|Mercantile) Regist(er|ry)'), 'State the Registro Mercantil entry (tomo, folio, hoja).',
    { missing: 'partial', trigger: '(?c)\\bS\\.\\s?L\\.|\\bS\\.\\s?A\\.|\\bSLU?\\b|\\bSAU?\\b|Sociedad (Limitada|Anónima)' }),
  R('ES-04', '"Rechazar" on the first layer (AEPD)', 3, 'LSSI-CE art. 22.2; AEPD Guía sobre el uso de las cookies (July 2023; applies from 11 Jan 2024 at the latest)', browserReject(),
    'Offer "Rechazar todo" on the first layer with equal prominence.', { kind: 'guidance', source: S.aepd, checked: CHECKED, note: 'Enforced AEPD position. The AEPD accepts a paid alternative to consent.' }),
  R('ES-05', 'Order button "pedido con obligación de pago"', 2, 'RDL 1/2007 (TRLGDCU) art. 98.2', manual('Check the final checkout button wording.'), 'Label the final button "pedido con obligación de pago".', { applies: 'shop', verify: true }),
  R('ES-06', 'Information in Castilian', 2, 'GDPR art. 12(1); TRLGDCU (language provision to confirm)', lang('es', 'privacy'), 'Provide consumer and legal information in Castilian.', { missing: 'partial', verify: true }),
  R('ES-07', 'Hojas de reclamaciones availability', 1, 'Regional consumer law', manual('Check the regional rules on complaint forms that apply to the business (they depend on the region and the type of establishment).'),
    'State that complaint forms are available where the regional rules require it.', { applies: 'shop', trigger: 'hojas? de reclamaci', verify: true }),
  R('ES-08', 'Customer service channels (large companies)', 1, 'Ley 10/2025 (BOE 27.12.2025): customer service duties of large companies, from 28 Dec 2026', manual('If the business is a large company, check its customer service channels against Ley 10/2025.'),
    'Large companies: set up the customer service channels Ley 10/2025 requires.', { effectiveFrom: '2026-12-28', source: S.ley10_2025, checked: CHECKED }),
  R('ES-09', 'Renewal information for subscriptions', 1, 'TRLGDCU art. 97.1.p (15-day period)', manual('Check the renewal information and the 15-day period of TRLGDCU art. 97.1.p in the sign-up flow and the terms.'),
    'Give the renewal information TRLGDCU art. 97.1.p requires.', { applies: ['shop', 'saas'], trigger: P.subscription, verify: true }),
  R('ES-10', 'Consumer reviews', 1, 'TRLGDCU art. 20.4', manual('If the site shows consumer reviews, check the information on how they are collected and verified.'),
    'Say whether and how published reviews are checked.', { trigger: P.reviews, verify: true }),
];

export const NL = [
  R('NL-01', 'No cookie wall', 2, 'Telecommunicatiewet art. 11.7a; AVG art. 4(11), 7(4); AP and EDPB guidance', manual('Check that the site remains usable when cookies are refused.'), 'Do not block access when cookies are refused.',
    { kind: 'guidance', verify: true, source: S.acm }),
  R('NL-02', 'KvK number shown', 2, 'Handelsregisterbesluit 2008 art. 49; BW art. 3:15d (verify)', text('\\bKvK\\b|Kamer van Koophandel|Chamber of Commerce'), 'Show the KvK registration number.', { missing: 'partial', verify: true }),
  R('NL-03', 'BTW number', 1, 'Directive 2000/31/EC art. 5(1)(g); BW art. 3:15d (verify)', text('\\bBTW\\b|\\bNL\\d{9}B\\d{2}\\b'), 'Show the BTW (VAT) number.', { missing: 'partial', verify: true, source: S.eCommerceDir }),
  R('NL-04', 'Consent before tracking', 3, 'Telecommunicatiewet art. 11.7a', signal('trackers-before-consent'), 'Obtain consent before tracking cookies.', { verify: true, source: S.acm }),
];

export const BE = [
  R('BE-01', 'Consent before non-essential cookies', 3, 'Art. 129 Law of 13.06.2005 / art. 10/2 Law of 30.07.2018 (verify)', signal('trackers-before-consent'), 'Obtain consent before non-essential cookies.', { verify: true, source: S.gba }),
  R('BE-02', 'Enterprise number (KBO/BCE)', 2, 'Code of Economic Law art. III.25; Code of Companies and Associations art. 2:20 (verify)', text('\\bKBO\\b|\\bBCE\\b|ondernemingsnummer|numéro d\'entreprise|\\bBE\\s?0\\d{3}[.\\s]?\\d{3}[.\\s]?\\d{3}|(?<![\\d.])0\\d{3}\\.\\d{3}\\.\\d{3}(?![\\d.])'), 'Show the enterprise number.',
    { missing: 'partial', verify: true }),
  R('BE-03', 'Age of digital consent 13 handled', 1, 'Art. 7 Law of 30.07.2018; GDPR art. 8', manual('If children may use the service, check parental-consent flow below 13.'), 'Collect parental consent below 13.', { applies: 'saas', verify: true }),
  R('BE-04', 'Language of the region (FR/NL/DE)', 1, 'Language legislation for consumer information (no specific provision identified yet)', manual('Check the consumer-facing languages match the targeted region.'), 'Provide information in the language of the consumer\'s region.',
    { applies: 'shop', verify: true }),
];

export const IE = [
  R('IE-01', 'Consent before cookies', 3, 'S.I. 336/2011 reg. 5(3)-(4)', signal('trackers-before-consent'), 'Obtain consent before non-essential cookies.', { source: S.ieSi336, checked: CHECKED }),
  R('IE-02', 'Name, legal form, place of registration, number and registered office', 2, 'Companies Act 2014 s. 151(2), (4)',
    count({ groups: [['company number', '(\\bCRO\\b|Companies Registration Office|company (no\\.?|number)|registered (in Ireland|number))[\\s:#.]*\\d{5,6}'], ['registered office', 'registered office']] }),
    // s. 151 binds companies: a sole trader or partnership has no CRO number.
    'Show the company name, legal form, place of registration, CRO number and registered office.', { source: S.ieS151, checked: CHECKED, trigger: '(?c)\\bLtd\\b|\\bLimited\\b|\\bLIMITED\\b|\\bDAC\\b|\\bCLG\\b|\\bPLC\\b|\\bplc\\b|\\bTeoranta\\b|\\bUC\\b' }),
  R('IE-03', 'Marketing e-mail consent (criminal offence)', 2, 'S.I. 336/2011 reg. 13(1), (11), (12) (each message is a separate offence, reg. 13(13)(b))', manual('Check newsletter sign-up for opt-in consent and unsubscribe.'),
    'Use opt-in consent and an unsubscribe link in every message.', { trigger: P.newsletter, source: S.ieSi336, checked: CHECKED }),
  R('IE-04', 'Paid-up share capital when share capital is mentioned', 1, 'Companies Act 2014 s. 151(3)-(4)', text('paid[- ]up'), 'If the website mentions the share capital, state the paid-up share capital.',
    { trigger: 'share capital', missing: 'partial', source: S.ieS151, checked: CHECKED }),
];

export const PT = [
  R('PT-01', 'Livro de Reclamações Eletrónico link', 3, 'Decreto-Lei 156/2005 (as amended by DL 74/2017)', link('livro de reclamações', 'livro de reclamacoes', 'livroreclamacoes'), 'Show the Livro de Reclamações link/logo on the website.',
    { verify: true, note: 'Applies to B2C traders established in Portugal.' }),
  R('PT-02', 'NIPC / NIF', 1, 'Directive 2000/31/EC art. 5(1)(g); DL 7/2004 (verify)', text('\\bNIPC\\b|\\bNIF\\b|contribuinte'), 'Show the tax number.', { missing: 'partial', verify: true, source: S.eCommerceDir }),
];

export const CZ = [
  R('CZ-01', 'Name, registered office, register entry and IČO', 2, '§ 435 odst. 1 zákona č. 89/2012 Sb. (občanský zákoník); § 7 zákona č. 90/2012 Sb. (ZOK)',
    count({ groups: [['IČO', '(?<![\\p{L}])IČO?:?\\s*\\d{8}|identifikační číslo'], ['register entry', 'obchodním rejstříku|spisová značka|oddíl|vložk']] }),
    'Show the company name, registered office, register entry (court, oddíl, vložka) and IČO.'),
  // § 435 OZ read in a secondary source: https://www.mesec.cz/zakony/obcansky-zakonik-2014/f4580257/ (official text: https://www.zakonyprolidi.cz/cs/2012-89)
  R('CZ-02', 'Strict opt-in for cookies', 3, '§ 89 odst. 3 zákona č. 127/2005 Sb. (o elektronických komunikacích), since 1 Jan 2022', signal('trackers-before-consent'), 'Obtain opt-in before non-essential cookies.', { source: S.uoou, checked: CHECKED }),
];

export const SK = [
  R('SK-01', 'IČO and commercial register entry', 2, '§ 3a ods. 1 and 3 Obchodného zákonníka (513/1991 Zb.)', text('\\bIČO\\b|Obchodn(ý|ého|om) regist|Okresn(ý|ého|om) súd|oddiel|vložk|Živnostensk(ý|ého|om) regist'), 'Show IČO and the register entry (Obchodný register: court, oddiel, vložka; or Živnostenský register).'),
  // Official text located but not read: https://static.slov-lex.sk/pdf/SK/ZZ/1991/513/ZZ_1991_513_20260110.pdf ; secondary: https://www.podnikajte.sk/zakonne-povinnosti-podnikatela/povinne-info-web-podnikatela
  R('SK-02', 'Closing the banner with X treated as refusal', 2, '§ 109 ods. 8 zákona č. 452/2021 Z. z.; Regulatory Authority (RÚ) position of 12.11.2025: closing the banner with X cannot be treated as consent', manual('Close the banner with X and check that no trackers load.'),
    'Treat closing the banner as refusal.', { kind: 'guidance', source: [S.sk452, S.skRu], checked: CHECKED }),
];

export const RO = [
  R('RO-01', 'ANPC SAL pictogram linking to reclamatiisal.anpc.ro', 2, 'Ordinul ANPC nr. 449/2022 as amended by Ordinul președintelui ANPC nr. 270/2026 (no SOL/ODR link)',
    text('reclamatiisal\\.anpc\\.ro|solu(ț|ţ|t)ionarea alternativ(ă|a) a litigiilor|\\bSAL\\b'), 'Display the ANPC SAL pictogram (250 x 50 px) linking to reclamatiisal.anpc.ro. Remove the SOL pictogram and any link to the closed EU ODR platform.',
    // Secondary source (summary of the ANPC announcement): https://financialintelligence.ro/anpc-actualizeaza-sistemul-de-solutionare-alternativa-a-litigiilor-in-acord-cu-noile-reguli-europene/
    { applies: 'shop', missing: 'partial', verify: true, note: 'The Monitorul Oficial number of Order 270/2026 is still to be confirmed. The scan reads page text, not link targets: a pictogram linking to reclamatiisal.anpc.ro without any text is not seen; an old anpc.ro/ce-este-sal link alone is PARTIAL.' }),
  R('RO-02', 'Company name, legal form, registered office, Trade Register number, CUI and share capital', 2, 'Legea nr. 31/1990 art. 74 alin. (1), (3), (5)',
    text('\\bCUI\\b|\\bJ\\d{2}/\\d+/\\d{4}|Registrul Comer(ț|ţ|t)ului|\\bONRC\\b'), 'Show the company name, legal form, registered office, Registrul Comerțului number, CUI and (SRL / SA) the share capital.',
    // Secondary source: https://legeaz.net/legea-31-1990/art-74
    { trigger: '(?c)\\bS\\.?R\\.?L\\b|\\bS\\.A\\.|\\bSA\\b', verify: true, note: 'Not applicable to PFA / II (sole traders). Only the old Trade Register number format (J40/123/2020) is recognised; check newer numbers manually.' }),
];

export const HU = [
  R('HU-01', 'Company registration number and tax number', 2, '2001. évi CVIII. tv. (Ektv.) 4. § a)-d), f)',
    count({ groups: [['cégjegyzékszám', 'cégjegyzékszám|Cg\\.\\s?\\d{2}-\\d{2}-\\d+|nyilvántartási szám'], ['adószám', 'adószám|\\b\\d{8}-\\d-\\d{2}\\b']] }),
    'Show the company registration number and the tax number (adószám).', { source: [S.ektv, S.ektvSztnh], checked: CHECKED }),
  R('HU-02', 'Hosting provider name and contact (tárhelyszolgáltató)', 1, 'Ektv. 4. § h)', text('tárhely'), 'Name the hosting provider (tárhelyszolgáltató) with its contact details.',
    { missing: 'partial', source: [S.ektv, S.ektvSztnh], checked: CHECKED }),
];

/** Nordic and Baltic national rules with a basis named in the 2026-12-07 verification (all PARTIAL or MANUAL). */
export const SE = [
  R('SE-01', 'Aktiebolag: company details on the website', 1, 'Aktiebolagslagen (2005:551) 28 kap. 5 §', text('organisationsnummer|org\\.?\\s?nr|\\b\\d{6}-\\d{4}\\b'),
    'State the company\'s organisationsnummer and registered office on the website.',
    // Read in an unofficial consolidation: https://lagen.nu/2005:551
    { trigger: '(?c)\\bAB\\b|Aktiebolag|\\(publ\\)', missing: 'partial', verify: true }),
  R('SE-02', 'Service provider information', 2, 'Lag (2002:562) om elektronisk handel 8 §', manual('Check that name, address, e-mail, registration number and VAT number of the service provider are easy to find.'),
    'Give the service provider information of 8 § e-handelslagen.', { source: S.seEhandel, checked: CHECKED }),
];

export const DK = [
  R('DK-01', 'CVR number shown', 1, 'E-handelsloven § 7', text('\\bCVR\\b'), 'Show the CVR number with the company data.', { missing: 'partial', verify: true }),
];

export const FI = [
  R('FI-01', 'Business ID (Y-tunnus) shown', 1, 'Laki sähköisen viestinnän palveluista (917/2014) 176 §', text('Y-tunnus|FO-nummer|business id|\\b\\d{7}-\\d\\b'), 'Show the business ID (Y-tunnus) with the company data.',
    { missing: 'partial', verify: true, source: S.fi917 }),
  R('FI-02', 'Reject on the first layer of the cookie banner', 2, 'Laki sähköisen viestinnän palveluista (917/2014) 205 §; Traficom guidance on web cookies (upheld in case law)', browserReject(),
    'Offer a reject option on the first layer of the banner, as easy to use as accepting.', { kind: 'guidance', source: [S.fiTraficom, S.fi917], checked: CHECKED }),
  R('FI-03', 'No pre-ticked consent toggles', 2, 'Laki sähköisen viestinnän palveluista (917/2014) 205 §; Traficom guidance on web cookies', manual('Open the banner settings: every non-essential category must be off until the user turns it on.'),
    'Leave every non-essential cookie category switched off by default.', { kind: 'guidance', source: [S.fiTraficom, S.fi917], checked: CHECKED }),
];

export const LV = [
  R('LV-01', 'Service provider information', 1, 'Informācijas sabiedrības pakalpojumu likums 4. pants', manual('Check that the service provider\'s name, address, registration number and e-mail are easy to find.'),
    'Give the service provider information of ISPL 4. pants.', { source: S.lvIspl, checked: CHECKED }),
];

/**
 * EU member states without a dedicated module still get local-language and baseline-consent checks. The language row
 * is PARTIAL at most: GDPR art. 12(1) asks for clear and plain language, not the national language, and most states
 * have no statutory language rule for websites. Countries with several official languages accept any of them.
 */
const L_DEFAULT = { basis: 'GDPR art. 12(1) (clear and plain language); national language rule not verified', verify: true };
const C_DEFAULT = { basis: 'National transposition of Directive 2002/58/EC art. 5(3) (national article not verified)', verify: true };
const OPT_OUT_WORDING = (law) => ({
  title: 'Consent before non-essential cookies (national law worded as opt-out)',
  basis: `${law}; consent is expected under Directive 2002/58/EC art. 5(3) as read in C-673/17 and GDPR art. 6-7`,
  check: manual('National wording is opt-out (information and a possibility to refuse). Check that non-essential cookies still wait for consent, as the directive (C-673/17) requires.'),
  fix: 'Collect opt-in consent before non-essential cookies: the directive as read by the CJEU requires it even though the national text speaks of refusal.',
});
const GENERIC = {
  AT: { lang: 'de', L: { title: 'Privacy notice in German (when targeting Austria)', basis: 'GDPR art. 12(1) (clear and plain language); no Austrian statute requiring German was identified', source: S.gdpr } },
  NL: { lang: 'nl', L: { basis: 'GDPR art. 12(1) (clear and plain language); no general duty to use Dutch was found', verify: true } },
  IE: { lang: 'en', L: { basis: 'GDPR art. 12(1)' } },
  PT: { lang: 'pt', C: { note: 'Candidate basis from background knowledge, not verified: Lei 41/2004 art. 5 as amended by Lei 46/2012.' } },
  FR: { C: { basis: 'Loi 78-17 art. 82', source: S.cnil2025, checked: CHECKED } },
  IT: { C: { basis: 'D.Lgs. 196/2003 art. 122' } },
  ES: { C: { basis: 'LSSI-CE art. 22.2' } },
  SE: {
    lang: 'sv',
    L: { title: 'Information in Swedish (expected when targeting Swedish consumers)', basis: 'GDPR art. 12(1); lag (2005:59) 2 kap. 2 § (clear and comprehensible information); no statutory language rule', source: S.seKonsumentverket, checked: CHECKED },
    C: { basis: 'Lag (2022:482) om elektronisk kommunikation 9 kap. 28 §; supervisor PTS (Digitaliseringsmyndigheten from 1 Jan 2027)', source: [S.seLek, S.seLekForordning], checked: CHECKED },
  },
  DK: {
    lang: 'da',
    L: { kind: 'guidance', basis: 'Forbrugerombudsmanden, Nettjek: information in Danish when goods are marketed in Danish; GDPR art. 12(1)', source: S.dkNettjek, checked: CHECKED, note: 'Only when the site markets in Danish.' },
    C: { basis: 'Cookiebekendtgørelsen (BEK nr. 1148 af 9.12.2011) § 3 (penalty § 5); supervisors Digitaliseringsstyrelsen (cookies) and Datatilsynet (GDPR)', source: S.dkCookie, checked: CHECKED },
  },
  FI: {
    lang: ['fi', 'sv'],
    L: { title: 'Information in Finnish or Swedish', basis: 'GDPR art. 12(1); KKV guidance (no statutory language rule)', source: S.fiKkv, checked: CHECKED },
    C: { basis: 'Laki sähköisen viestinnän palveluista (917/2014) 205 §; supervisor Traficom', source: S.fi917, checked: CHECKED, note: 'Checked in the English translation (amendments up to 1207/2020); confirm the section numbers in the current Finnish text.' },
  },
  EE: {
    lang: 'et',
    C: { ...OPT_OUT_WORDING('Elektroonilise side seadus § 102(3)-(4): information and a possibility to refuse'), source: S.eeEss, checked: CHECKED, note: 'A new version of the act applies from 14 Dec 2026: re-check the wording.' },
  },
  LV: {
    lang: 'lv',
    L: { basis: 'Valsts valodas likums 21. pants (limited scope: public bodies, labels, signs); GDPR art. 12(1)', source: S.lvVvl, checked: CHECKED, verify: true, note: 'Language rules of Latvian consumer law not verified.' },
    C: { basis: 'Informācijas sabiedrības pakalpojumu likums 7.1 pants; supervisors PTAC / DVI (12. pants)', source: S.lvIspl, checked: CHECKED },
  },
  LT: {
    lang: 'lt',
    // Opt-in confirmed only in a secondary source: https://www.dlapiperdataprotection.com/?t=online-privacy&c=LT
    C: { basis: 'Elektroninių ryšių įstatymas (article not verified); Directive 2002/58/EC art. 5(3)', verify: true },
  },
  BG: {
    lang: 'bg',
    // Secondary source: https://www.dlapiperdataprotection.com/?t=online-privacy&c=BG
    C: { ...OPT_OUT_WORDING('Закон за електронната търговия (opt-out wording per a secondary source; article to verify on lex.bg)'), verify: true },
  },
  GR: {
    lang: 'el',
    // Secondary source: https://www.dlapiperdataprotection.com/?t=online-privacy&c=GR
    C: { basis: 'ν. 3471/2006 άρθρο 4 παρ. 5 (explicit consent); supervisor ΑΠΔΠΧ', verify: true },
  },
  HR: {
    lang: 'hr',
    // Unofficial consolidation (in force from 07.05.2026): https://www.zakon.hr/z/182/Zakon-o-elektroni%C4%8Dkim-komunikacijama
    C: { basis: 'Zakon o elektroničkim komunikacijama (NN 76/22, 14/24, 45/26) čl. 43 st. 4; penalties čl. 170 st. 1 t. 12' },
  },
  SI: {
    lang: 'sl',
    // Secondary source: https://www.dlapiperdataprotection.com/?t=online-privacy&c=SI
    C: { basis: 'ZEKom-2 (Uradni list RS, št. 130/22), article to verify; supervisor Informacijski pooblaščenec', verify: true },
  },
  LU: { lang: ['fr', 'de', 'lb'], C: { note: 'Candidate basis from background knowledge, not verified: loi modifiée du 30 mai 2005, art. 4(3)(e).' } },
  MT: {
    lang: ['en', 'mt'],
    C: { basis: 'Processing of Personal Data (Electronic Communications Sector) Regulations (S.L. 586.01) reg. 5; enforcement by the IDPC (reg. 12)', source: S.mtSl586, checked: CHECKED },
  },
  CY: {
    lang: ['el', 'tr'],
    L: { note: 'Greek or Turkish expected; an English-only notice is PARTIAL, not FAIL.' },
    C: { basis: 'Ν. 112(Ι)/2004 άρθρο 99(5); complaints to the Commissioner for Personal Data Protection (άρθρο 107(2))', source: S.cyLaw, checked: CHECKED, note: 'Not confirmed that the law has not been replaced by a newer one.' },
  },
  CZ: { lang: 'cs', C: { basis: '§ 89 odst. 3 zákona č. 127/2005 Sb. (since 1 Jan 2022)', source: S.uoou, checked: CHECKED } },
  SK: { lang: 'sk', C: { basis: '§ 109 ods. 8 zákona č. 452/2021 Z. z. (since 1 Feb 2022)', source: S.sk452, checked: CHECKED } },
  RO: {
    lang: 'ro',
    L: { basis: 'GDPR art. 12(1) (clear and plain language); Romanian consumer law (verify)', verify: true },
    // Copy of the consolidated text: https://www.bcr.ro/content/dam/ro/bcr/www_bcr_ro/documente/LEGE-506-din-17-noiembrie-2004.pdf
    C: { basis: 'Legea 506/2004 art. 4 alin. (5) lit. a)-b); sanction art. 13 alin. (1) lit. i), alin. (2)', note: 'A draft amendment requiring "reject all" on the first layer is still a draft.' },
  },
  HU: {
    lang: 'hu',
    C: { basis: 'Eht. (2003. évi C. tv.) 155. § (4)', source: S.eht, verify: true, note: 'A new 155. § (5) added in 2026 (2026. évi XLVI. tv. 41. §) must be read before release.' },
  },
};

export function euGeneric(code) {
  const g = GENERIC[code] || {};
  // A national basis given above replaces the unverified default (and its verify flag) unless it says otherwise.
  const L = { ...L_DEFAULT, ...(g.L?.basis ? { verify: false } : {}), ...(g.L || {}) };
  const C = { ...C_DEFAULT, ...(g.C?.basis ? { verify: false } : {}), ...(g.C || {}) };
  const opts = (o, extra) => ({ ...extra, verify: !!o.verify, ...(o.kind ? { kind: o.kind } : {}), ...(o.source ? { source: o.source } : {}), ...(o.checked ? { checked: o.checked } : {}), ...(o.note ? { note: o.note } : {}) });
  return [
    g.lang && R(`${code}-L`, L.title || 'Consumer and privacy information in the local language', 2, L.basis, lang(g.lang, 'privacy'),
      'Provide legal and consumer information in the language of the users the site targets.', opts(L, { missing: 'partial' })),
    R(`${code}-C`, C.title || 'Consent before non-essential cookies (national ePrivacy law)', 3, C.basis, C.check || signal('trackers-before-consent'),
      C.fix || 'Obtain opt-in consent before non-essential cookies.', opts(C, {})),
  ].filter(Boolean);
}

export const GB = [
  R('GB-01', 'Company name, number, part of the UK where registered and registered office', 3, 'Company, Limited Liability Partnership and Business (Names and Trading Disclosures) Regulations 2015 (SI 2015/17) regs 24(2), 25(1)-(3); offence reg 28',
    text('(company (no\\.?|number|registration( number)?)|registered (in England( and Wales)?|in Scotland|in Northern Ireland|number)|\\breg(istration|istered)?\\.? ?(no\\.?|number))[\\s:#.]*(SC|NI|OC)?\\d{6,8}'),
    'Show the registered name, company number, part of the UK where it is registered and the registered office; if share capital is mentioned, state it as paid-up.',
    { trigger: '(?c)\\bLtd\\b|\\bLTD\\b|\\bLimited\\b|\\bLIMITED\\b|\\bPLC\\b|\\bplc\\b|\\bLLP\\b', source: S.gbSi2015, checked: CHECKED, note: 'Companies and LLPs only; not applicable to sole traders.' }),
  R('GB-02', 'Advertising cookies need opt-in', 3, 'PECR reg. 6 and Sch. A1 paras 4-7 (Data (Use and Access) Act 2025 s. 112, Sch. 12; from 5 Feb 2026)', signal('trackers-before-consent'),
    'Advertising cookies still need opt-in; first-party analytics may use the new exemption only with clear information and a simple, free way to object.',
    { source: [S.gbPecrA1, S.gbSi2026], checked: CHECKED, note: 'Analytics-only sites may qualify for the DUAA exemption (Sch. A1 para 5): review manually.' }),
  // UK GDPR requires the right to complain to the supervisory authority, not its name: naming the ICO is guidance.
  R('GB-03', 'Privacy notice names the ICO for complaints', 2, 'UK GDPR art. 13(2)(d)', text(['\\bICO\\b|Information Commissioner', '(complain|complaint)[^.]{0,120}(supervisory|data protection) authority|(supervisory|data protection) authority[^.]{0,120}complain'], 'privacy'), 'Name the ICO as the supervisory authority.', { missing: 'partial' }),
  R('GB-04', '14-day cancellation right explained', 2, 'Consumer Contracts Regulations 2013 regs 29-31 and Schedules 2-3', count({ groups: [['14 days', '14 days|fourteen days'], ['cancel', 'cancel']] }), 'Explain the 14-day cancellation right and the model form.',
    { applies: 'shop', source: S.gbCcr29, checked: CHECKED }),
  R('GB-05', 'No drip pricing (total price shown upfront)', 2, 'DMCCA 2024 s. 230(2)(b), (4), (9) (from 6 Apr 2025)', manual('Check that mandatory fees are included in the first price shown, not added in the basket.'), 'Include all mandatory fees in the headline price.',
    { applies: 'shop', source: S.gbDmcc230, checked: CHECKED }),
  R('GB-06', 'Reasonable steps against fake reviews', 1, 'DMCCA 2024 Sch. 20 para 13(1)-(3) (from 6 Apr 2025)', text('verified|genuine reviews|review policy|how we (check|moderate) reviews'), 'Take reasonable steps to prevent and remove fake reviews; publishing how reviews are checked is good evidence of it.',
    { trigger: P.reviews, missing: 'manual', source: S.gbDmccSch20, checked: CHECKED, note: 'A published review policy is evidence of the reasonable steps, not a legal requirement in itself.' }),
  R('GB-07', 'Online Safety Act duties (user-to-user services)', 1, 'Online Safety Act 2023 (penalties Sch. 13 para 4)', manual('If users can share content, check risk assessments, reporting tools and age assurance.'), 'Assess OSA duties for user-to-user features.',
    { applies: 'saas', trigger: P.ugc, source: S.gbOsa, checked: CHECKED }),
  R('GB-08', 'Data protection complaints procedure', 1, 'Data (Use and Access) Act 2025: complaints to the controller (in force from 19 Jun 2026 per the ICO; DSIT commencement list to be reconciled)', manual('Check that the privacy notice explains how to complain to the organisation and that complaints are acknowledged and handled.'),
    'Provide a way to make data protection complaints to you and explain it in the privacy notice.', { effectiveFrom: '2026-06-19', verify: true, source: [S.gbIcoDuaa, S.gbDsitDuaa] }),
];

export const CH = [
  R('CH-01', 'Privacy notice under the revised FADP', 2, 'Art. 19 Abs. 2 and 4 DSG (SR 235.1); naming the FADP or the FDPIC is not required',
    count({
      where: 'privacy',
      groups: [
        ['identity and contact', 'verantwortlich|responsable du traitement|titolare del trattamento|controller|kontakt|contact|contatt'],
        ['purposes', 'zweck|finalité|but du traitement|finalità|scopo|purpose'],
        ['recipients', 'empfänger|weitergabe|auftragsbearbeit|destinataire|sous-traitant|destinatari|recipient|third part|dritte'],
        ['countries and safeguards', 'ausland|drittstaat|übermittlung|standardvertragsklauseln|pays|étranger|clauses contractuelles|estero|paesi|garanzi|countr|transfer|safeguard'],
      ],
    }),
    'State the controller\'s identity and contact details, the purposes, the recipients and, for disclosure abroad, the countries and safeguards.', { missing: 'partial', source: S.dsg, checked: CHECKED }),
  R('CH-02', 'Identity and contact details for e-commerce (UWG)', 2, 'Art. 3 Abs. 1 lit. s Ziff. 1 UWG (SR 241), since 1 Apr 2012',
    count({ groups: [['postal address', 'strasse|straße|gasse|platz|postfach|rue |avenue|chemin|case postale|via |piazza|\\bCH-\\d{4}\\b'], ['e-mail', '[\\w.+-]+@[\\w-]+\\.[a-z]{2,}|e-?mail']] }),
    'Give clear identity and contact details, including the postal address and an e-mail address.', { applies: 'shop', source: S.uwg, checked: CHECKED }),
  R('CH-03', 'UID (CHE-) number', 1, 'UIDG; no provision requiring the UID on the website was found', text('CHE-?\\d{3}\\.\\d{3}\\.\\d{3}'), 'Showing the UID number helps customers identify the business.',
    { kind: 'practice', verify: true, source: S.uwg }),
  R('CH-04', 'Cookie information and right to refuse', 1, 'Art. 45c lit. b FMG (SR 784.10): information and a right to refuse (opt-out), not opt-in', signal('cookie-info'), 'Inform about cookies and offer a way to refuse them.',
    // FMG art. 45c read in an unofficial mirror: https://www.droit-bilingue.ch/de-en/7/78/784.10-45c-86.html
    { source: S.edoebCookies, checked: CHECKED }),
];

export const TR = [
  R('TR-01', 'KVKK clarification notice (aydınlatma metni)', 3, 'Law No. 6698 (KVKK) art. 10', text('ayd[ıi]nlatma metn[iİ]|\\bKVKK\\b|6698'), 'Publish the KVKK aydınlatma metni.'),
  R('TR-02', 'Explicit consent for non-essential cookies', 2, 'KVKK art. 5 (açık rıza) and art. 10; KVKK Çerez Uygulamaları Hakkında Rehber (guidance)', signal('trackers-before-consent'), 'Collect explicit consent before non-essential cookies.',
    { kind: 'guidance', verify: true }),
  R('TR-03', 'VERBIS registration (above thresholds)', 1, 'KVKK art. 16; Board decisions 2018/87, 2023/1154 and 2025/1572', manual('Check VERBIS registration: required at 50 or more employees or a balance-sheet total of TRY 100M or more, or when the main activity is processing special-category data (exempt below 10 employees and TRY 10M).'),
    'Register with VERBIS where the thresholds are met.',
    // Thresholds of the later decisions from a secondary source: https://www.alomaliye.com/2025/10/01/ozel-nitelikli-kisisel-veri-isleme-veri-sorumlularinin-verbise-kayit-yukumlulugune-iliskin-istisna-kriteri/
    { source: S.trVerbis, checked: CHECKED }),
  R('TR-04', 'Commercial messages registered in İYS', 1, 'Law 6563; İYS rules (articles not verified)', manual('Check that e-mail/SMS consents are recorded in İYS.'), 'Record commercial message consents in İYS.', { trigger: P.newsletter, verify: true }),
  R('TR-05', 'ETBİS registration before trading', 2, 'Law 6563; ETBİS ve Bildirim Yükümlülükleri Hakkında Tebliğ (from 11 Aug 2017)', manual('Check the ETBİS registration on eticaret.gov.tr; a missing "ETBİS" badge on the site is not a breach in itself.'),
    'Register with ETBİS before starting e-commerce activity.', { applies: 'shop', source: S.trTicaret, checked: CHECKED }),
  R('TR-06', 'Trade name, MERSİS number, registered office, KEP address, e-mail, phone and chamber', 2, 'Electronic Commerce Regulation (Official Gazette 29.12.2022, No. 32058) art. 5(1)(a)-(c), under Law 6563', text('MERS[İI]S'),
    'Show on the homepage (contact section) the trade name, MERSİS number, registered office, KEP address, e-mail, phone and chamber.',
    // Regulation text from a secondary source: https://www.lexpera.com.tr/mevzuat/yonetmelikler/YR801Y2022N32058P10
    { trigger: '(?c)A\\.Ş\\.|A\\.S\\.|Ltd\\.? Şti|LTD\\.? ŞTİ|Limited Şirketi|Anonim Şirketi|LİMİTED ŞİRKETİ|ANONİM ŞİRKETİ', source: S.trTicaret, checked: CHECKED, note: 'Merchants (companies) only; craftsmen (esnaf) without a MERSİS number should be PARTIAL.' }),
];

export const EUROPE = { PL, DE, AT, FR, IT, ES, NL, BE, IE, PT, CZ, SK, RO, HU, GB, CH, TR, SE, DK, FI, LV };
export const EU_MEMBERS = ['PL', 'DE', 'AT', 'FR', 'IT', 'ES', 'NL', 'BE', 'IE', 'PT', 'SE', 'DK', 'FI', 'CZ', 'SK', 'HU', 'RO', 'BG', 'GR', 'HR', 'SI', 'LT', 'LV', 'EE', 'LU', 'MT', 'CY'];
export { hasLang };
