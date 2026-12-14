# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/). Legal rule updates also bump the rules version shown in every report (`RULES_VERSION` in `src/version.js`).

## [1.1.3] - 2026-12-15

A check of three React sites by hand (a Polish ranking site, a Polish web agency and a SaaS), every row compared with the live site, then a regression run on the 62-site corpus: no row got worse, FAIL rows 156 to 147. Rules version 2026.12.3.

### Sites rendered by JavaScript
- With `--browser`, the links and buttons of the rendered homepage count, and legal pages linked only there are read in the browser (a React footer with "Polityka prywatności" and "Regulamin" was invisible before, even with `--browser`). SEO-03 reads the rendered H1.
- Legal pages listed in the sitemap are found when the homepage HTML has no links; their HTML is the app shell, so rules that read them are MANUAL without `--browser`, not FAIL.
- Without `--browser`, rules that look for a link on a homepage rendered by JavaScript are MANUAL ("Regulamin" was reported missing although the footer links it). C-02 is MANUAL instead of "found but not linked".
- A page drawn on a `<canvas>` (most of the screen, almost no text) is reported as unreadable by the audit, crawlers and screen readers.

### Legal pages
- A legal page sent as a file (`application/octet-stream`, `Content-Disposition: attachment`) is reported: browsers download it instead of showing it (C-03 for the privacy policy, C-11 for the terms).
- Text saved with a broken encoding (UTF-8 read as Windows-1250/1252 and saved again, "Ĺ›" for "ś") is repaired before the rules read it, so the UODO complaint, the sole trader and the register data are found; C-03 still reports the garbled text, with the right fix (convert it back; re-saving keeps it garbled). The terms are checked too.
- A policy or terms that say they are not final ("Pre-launch version", "will be published here on 10 December") cannot pass C-04 and make C-11 PARTIAL.
- C-04 and EU-A2b read plain English: "complain to your data protection authority", "who processes data for us", "service providers".
- EU-A3e: a "Cookie settings" `<button>` inside the page footer counts (it failed on every site that used a button instead of a link).
- A short link keyword is a whole word ("owu" matched inside a long card link), and the most specific keyword is tried first.
- A legal form must be a whole word: a garbled "USŁUG" no longer contains a German "UG".
- C-06 without a browser: a banner found only in the JavaScript bundles with no reject label next to it is MANUAL, not PARTIAL (short labels are not in the bundle strings).

### Security, SEO and reports
- Every report states what the security score covers: a passive outside view, not login, sessions, access control, APIs or business logic.
- A Google browser key (Maps) gets "restrict it by referrer and API" instead of "move it server-side"; a weak CSP lists only the changes that policy needs. "No security headers at all" no longer counts HSTS, which has its own finding.
- DKIM: 20 more selectors (Hostinger hostingermail-a/b/c, Resend, Brevo, MailerLite, Mailgun, Amazon SES and others).
- SEO-03 joins letters split into spans ("B u i l t" was "Built") and no longer takes an H1 inside `<noscript>` for the page's H1. SEO-19 ignores `nomodule` scripts. SEO-22 grades CLS as well as LCP.

## [1.1.2] - 2026-12-12

An accuracy pass. Two user reports (a Polish operator on a multilingual Astro site, a US SaaS shown UK rules) were followed by a check of every FAIL and PARTIAL on 12 real sites in the US, UK, Poland, Germany, France and Estonia, and then on 50 more: 10 online shops, 10 large companies and 30 small businesses in 25 countries in Europe, the Americas, Asia, Africa and Australia, audited three times. Each false result was traced to its cause and fixed, with a regression test. Rules version 2026.12.2.

### From the 50-site check
- Addresses are found by a new scorer that knows street and postcode formats of about 30 countries (Swedish "753 22 Uppsala", UK "LS1 4AF", Portuguese "1100-053", "Calea ... nr. 43", US "FL 33131") and needs capital letters where a format has them. Legal pages are searched first; on the homepage only a street next to a postcode counts, so a product ("11386 Bob", "5070 Ti", "971 Harley Benton") or a phone number is no longer an address.
- Register and tax numbers are recognised in more languages (UID-Nr., P.I., IČO, Y-tunnus, org.nr, CVR, CUI, ΑΦΜ, KvK-nummer, ondernemingsnummer, ACN, UEN) and on their own (DE123456789, ATU12345678, "883 452 443 RCS Lyon").
- The operator's legal form: "Spółka Akcyjna" and "SA z siedzibą", Spanish S.L., Belgian and Dutch BV/NV, Romanian SRL. The site's own name is not a provider ("ING Bank Śląski" on ing.pl). "Działalność gospodarcza" in a bank's menu no longer makes the operator a sole trader; it needs a NIP next to it. The imprint is read first. Sole-trader words in eight more languages.
- Jurisdiction: a region in the language tag names that country (es-MX is Mexico, pt-BR Brazil), German on a .at or .ch site is Austria or Switzerland, and a GmbH there is not German. Currency codes count only next to an amount ("CAD drawings" is not Canada), and "zł" and "Kč" are read again. Register numbers of Belgium, Czechia, Denmark, Sweden, Norway, Finland, Romania, Greece, Ireland, Portugal, Israel, Singapore, Mexico, Japan and India, a Canadian address, the address country in the site's structured data, and phone numbers on the legal notice count. Norway, Iceland and Liechtenstein are in the EEA: the GDPR and EU consumer rules apply to them.
- Legal links: keywords must start a word ("dostępność" is not in "niedostępność", "voorwaarden" not in "actievoorwaarden", "rodo" not in "ogrodowe") and the query string is ignored. A link inside a script, a JSON blob or a `<template>` is not a link (thomann.de). The homepage and links with more than 150 characters of text are never a legal page. More keywords: "ochrona danych", "OWU", "informations légales", "Geschäftsbedingungen", accessibility and returns pages in ten more languages. Shopify policy paths are tried, and policies hosted by iubenda, Termly and similar services are read.
- A privacy "hub" that links to the full statement is not taken for the policy: up to three candidates are read and the most complete one is kept.
- The links the law rules read now include the last 300 on the page (the footer of a shop with hundreds of product links).
- Text: accented letters written as entities (`l&eacute;gales`), soft hyphens and zero-width characters, and tags with kilobytes of attributes (Astro props) are handled.
- An app shell with almost no text ("power.no": 3 words) counts as client-rendered.
- C-06: without a browser run, trackers with signs of a banner rendered by script (a cookie-settings control, an element named "cookie-banner", a cookie policy) are MANUAL, not "no banner"; C-07 then gives PARTIAL. More accept and reject words ("Geht klar", "Accepteren", "Avvisa"...).
- C-04, C-06 and C-07 are PARTIAL with a GDPR art. 3(2) note, not FAIL, for an operator clearly established outside the EU/EEA.
- EU-A3e: a footer "link" that runs a script (`<a href="#">Dostosuj zgody</a>`) is the consent control; more wordings in eight languages.
- Withdrawal period in words ("vierzehn Tage", "quatorze jours", "14 dni kalendarzowych"); Dutch delivery, payment and complaint words for SHOP-07 and SHOP-08; "najniższa cena ... cena regularna" for PL-09 and SHOP-05; "kapitale zakładowym" for PL-05; "Capital social : 10 000 €" for FR-03.
- National rows: IT-01 needs the 11-digit number, AT-03 an ATU number, CZ-01 the IČO digits; AT-02 no longer fires on "kg"; IT-05 and IE-02 apply to companies only; GB-03 accepts the right to complain to "the supervisory authority" (naming the ICO is advice, PARTIAL). The Polish consumer-rights act is cited only for Polish sites.
- Rules are triggered by the site's own links only: an idealo price-comparison badge does not make a shop a marketplace. A shop offering insurance or leasing is not a fintech unless it advertises credit with an APR.
- Security: a private-key header without key material (a library checking for it) is not a leaked key; CSS selectors and CSS-module class names are not passwords; keys that vendors publish by design (Algolia search, Amplitude, Shopify storefront) are info; a Google Maps browser key is low with the right fix; jQuery's version is read from its own banner only ("requires at least jQuery v1.9.1" is a plugin).

### Second and third pass over the same sites
- A privacy page that is a hub ("choose the area you want to read about") is followed one level to the full statement it links to; iubenda's short policy page is read in its full "/legal" version. A privacy section inside the legal notice (French "Mentions légales" with "Données personnelles") counts as the privacy notice when there is no separate page.
- A server that answers a burst of requests with "200 OK" and an empty page is read again after a pause.
- A 429 or 503 is retried twice, the second time after at least 4 s (thomann.de's rate limit outlasted the 1-second pause). A legal page that still answers 429, 403 or 5xx is MANUAL ("not read, check it in a browser"), not a FAIL for a missing legal notice; a 404 is still a finding.
- The operator's address is not the data-protection authority's ("Datenschutzbehörde, Hohenstaufengasse 3, Wien"), a processor's ("YouTube LLC, 901 Cherry Ave.") or a youth-protection body's named in the legal notice; the legal notice and contact page are read before the privacy policy. Hyphenated streets ("Werner-Otto-Straße 1-7"), postcodes with a country prefix ("A-6300 Wörgl") and an Australian state after a town are recognised; "2024, Law", "Act, SA 2003", "Money-Back-Garantie 3" and "9661 Bookings" are not addresses.
- Jurisdiction: a town in the page title ("Restaurant in Miami Beach, FL", "Pizza in Toronto") counts for a local business; an en-US tag alone does not select US law. "Limited" counts only in the site's own copyright line ("© 2026 Gymshark Limited"). Register words count only with a number after them ("SIREN", "REGON", "KvK" in a list of data categories name no company). The audited company's own US address counts even when its name is on the processor list (stripe.com). A language path chosen for the visitor (/pl/ on ovhcloud.com) and a market page's structured data do not name the operator's country. Pages reached through a privacy hub (a group policy) are not used.
- The cancellation-button rows (DE-09, FR-09 and the other subscription rules) look for a subscription in what the site offers (homepage, terms, links), not in a privacy policy's "newsletter subscription", nor in the standard withdrawal exception "newspapers, with the exception of subscription contracts".
- Company-form rows (register court, share capital, managing directors) are triggered by the operator's own legal form in the homepage, legal notice, terms or the opening of the privacy policy, not by "GmbH" or "AG" of a processor further down: a sole trader is no longer asked for a register court. FR-03 no longer fires on the French word "sa".
- French, German, Austrian, Dutch, Spanish and Italian publisher details written in English count ("Trade and Companies Registry", "share capital of", "Director of Publication", "hosting provider", "Managing Director", "Chamber of Commerce").
- GDPR art. 13 items in Dutch, Danish, Norwegian, Swedish, Finnish, Estonian, Czech, Slovak, Romanian, Greek and Hungarian ("verantwoordelijk", "klacht", "dataansvarlig", "Datatilsynet", "správce údajů"...), shared by C-04, the EU-A2 rows and the hub detection.
- C-02, C-03 and C-04 are MANUAL, not FAIL, when the homepage is an app shell whose HTML has no links to read (spotify.com).
- "Dostępność według regionów" (availability by region) is not an accessibility statement; a group domain such as groupe-ldlc.com is the brand's.
- ZA-02: a PAIA manual not linked from the homepage is PARTIAL (it may be linked from another page).
- A legal notice whose HTML holds only the menu (the content is loaded by JavaScript, volkswagen.de) is MANUAL ("no address, e-mail or register number in the HTML"), not a FAIL for each missing item. A privacy summary that links the full statement as a PDF is MANUAL too.
- A company named once as a third party (a photo credit, a hosting provider) stays a third party everywhere on the page: "Kitzbüheler Alpen Marketing GmbH" in a hotel's picture credits no longer asks the family-run hotel for a register number.
- More wordings: "Reg No 08130873" (UK company number), "Updated July 7, 2026" (CCPA effective date), a footer "Ustawienia cookie" button (EU-A3e), French "aux fins de", "vous avez le droit", "qui a accès" (privacy items).
- C-01 is PARTIAL with a note, not FAIL, for an operator clearly outside the EU.

### Jurisdiction
- With no country signals no national law is guessed: a US company was getting FAILs from the UK module (Companies House, ICO). The EU/GDPR baseline applies and the note says to add `--include`.
- A US postal address ("Foster City, CA 94404") with a US corporate form ("Replit, Inc.") identifies a US operator; an Estonian OÜ and registry code identify Estonia.
- Addresses and company forms of others no longer decide the country: a German shop's policy that lists "Google LLC, Mountain View, CA" stays German, a US company with a German subsidiary ("PostHog GmbH") stays American, and "InPost Italia S.r.l." in a list of documents does not add Italian law.
- A long hreflang list (Stripe has dozens of markets) is not counted; "US$" is no longer read as Singapore dollars; a homepage that redirected to a market path (/en-pl/) does not make its prices and region tag the operator's country.
- The EU checklist applies when only weak signals exist; the shop, SaaS and fintech checklists, which cite EU law (CRD, DSA, CCD2), apply only together with it (not to a UK-only bank).
- C-01 does not ask a clearly non-EU operator for an EU register or VAT number (the e-Commerce Directive binds EEA providers).

### Reading the right pages
- Legal pages hosted on another domain of the same brand are read (doctolib.fr links to doctolib.legal, inpost.pl to terms.inpost-group.com).
- Links are ranked: "Privacy" or /privacy beats a marketing page titled "Privacy-focused web analytics", and a cookie or privacy settings page is never taken for the policy. When the first candidate fails or is empty, the next two are tried; /terms is guessed like /privacy when no link is found.
- Short keywords match whole words only: "rodo" inside "międzynarodowe" is not a privacy link.
- Legal pages are read up to 300,000 characters (was 60,000): the complaint right, GPC statement and contact e-mails sit at the end of long policies.
- Legal and consent links after the first 400 links are kept: a large shop's Impressum and "Cookie-Einstellungen" links are in the footer.
- A legal page served as PDF is not read; rows that depend on it are MANUAL instead of FAIL.
- E-mail addresses hidden by Cloudflare (`[email protected]`) are decoded.
- A link that only opens a dialog ("#") is not fetched as a page.

### Checks
- C-01 validates the check digits of a Polish NIP and REGON, a French SIREN/SIRET, an Italian Partita IVA and a German USt-IdNr: a typo is reported. A valid number is well-formed, not proof that it is registered.
- C-04 and EU-A2: a policy that defines "X, Inc." or "X Ltd" as "we" names the controller; "legal bases", "legitimate interests", "how long we keep", standard data protection clauses and binding corporate rules are recognised, and the German "Drittländer" and "Angemessenheitsbeschluss".
- C-04 lists trackers in use that the policy does not name (a note, since GDPR art. 13(1)(e) allows categories of recipients).
- C-06: a banner with "Got it" is recognised, also when the server renders it into the subpages but not the homepage; trackers injected only by JavaScript give MANUAL (run with --browser), as C-07 already did.
- EU-A3e is N/A when no trackers, embeds or consent manager are present.
- C-05 counts forms that collect an e-mail, phone, message or a person's name, not a search box or a parcel-tracking field.
- Shop detection recognises a cart control without a link (aria-label "Warenkorb").
- The audited company's own scripts are not third-party trackers (posthog.com loading its own files).
- Narrower triggers: "token" alone (AI usage billing) no longer triggers the MiCA row, nor "marketplace" plus "search" the ranking-transparency row, nor "reviews" (a code-review product) the consumer-reviews rows, nor "authorized by" the licensed-activity row.
- CalOPPA rows show the Unfair Competition Law penalty (Bus. & Prof. Code §17206), not CCPA amounts.

### From the first report
- C-04 and EU-A2d recognise rights written as a list ("Your rights: access, rectification, erasure...") and the usual headings in eight languages ("Ihre Rechte", "vos droits", "przysługuje Pani/Panu prawo").
- EU-A3e accepts a persistent consent button named only by `aria-label` or `title`, or with an id such as `cc-reopen`; the banner's own "Manage settings" button does not count.
- WooCommerce, PrestaShop, Magento and EmailJS are detected from their code (plugin paths, script variables), not from their names in the page text: an agency writing about WooCommerce is not running it. The same applies to the shop site-type signals.
- The operator's tax ID and postal address are read from the whole privacy policy, not only its first 20,000 characters; "(NIP): 1234567890" and a Polish postal code with a town ("81-356 Gdynia") count as Polish signals.
- Weak jurisdiction signals are hints: next to a medium or high country they are not listed (JSON `jurisdictions.hints`), and on a tie of weak signals (an en-US tag next to hreflang pl and de) no country's law is guessed.
- When the audited version is in another language and hreflang names a version in the module's language (the homepage redirected to /en/, a /pl/ version exists), national rows that would fail are MANUAL and point at that version.
- Addresses: English prose ("via pgvector. Redis 7") and CSS sizes ("2000px wide") are no longer taken for street names or postcodes.
- HTML entities such as `&middot;`, `&ndash;` and `&copy;` are decoded in page text.

## [1.1.1] - 2026-12-08

A review of every legal rule and penalty against primary sources, and fewer false FAILs. Rules version 2026.12.1. KagiCyber remains a deterministic checklist, not legal advice: when it cannot judge, it says MANUAL.

### Legal rules checked against primary sources
- Every rule set (EU baseline, EU checklist, shop, SaaS and fintech checklists, national modules) and the penalty table were checked against primary sources (EUR-Lex, national legal gazettes, regulators) on 2026-12-07. Legal bases now cite the exact article and paragraph; wrong or outdated citations were corrected (for example GDPR art. 28 removed where art. 13(1)(e) applies, the repealed Consumer Credit Directive 2008/48 replaced by 2023/2225, French LCEN art. 1-1 for the operator notice).
- Rules carry their sources and the date they were checked; the JSON output has `kind`, `source`, `checked` and `effectiveFrom` on each row. Rows whose source could not be confirmed are marked "(verify)".
- Each row says what it rests on: the law itself, regulator guidance (at most PARTIAL in the EU-wide checklists, for example the reject button on the first cookie layer) or good practice (security.txt, accessibility outside the European Accessibility Act: weight 0, no penalty, shown as "Recommended").
- Rules carry the date they apply from (for example AI Act art. 50, the withdrawal button of Directive 2023/2673, the new Consumer Credit Directive) and are MANUAL until then; rules not yet in force, such as Chile's new data protection law (15 October 2027) and India's DPDP obligations (13 May 2027), say so instead of failing the site today.
- Penalty texts name the sanction and its conditions and say "statutory maximums, not predictions". Rules the law attaches no penalty to show none. Penalty amounts were added or corrected for many countries; amounts not confirmed keep "(verify)".
- 310 rule definitions (was 274), 188 of them with a checked primary source and 88 marked "(verify)". New rules, most of which give MANUAL or PARTIAL rather than FAIL: supervisory authority and regulated professions (ECD art. 5(1)(e)-(f)), sponsored and affiliate content, ADR information, the harmonised guarantee notice, FTC reviews rule, California fees and data brokers, Québec privacy policy, and others.

### Fewer false FAILs
- Keyword checks in the EU-wide checklists cover eight languages. On a page in another language (for example Swedish, Czech, Japanese) a missing keyword is MANUAL with a note, not FAIL. Language detection now recognises 30 languages and scripts.
- C-01: a missing e-mail address or geographic address FAILs; a missing register or VAT number is PARTIAL (needed only where the business is registered). Obfuscated e-mail addresses ("name [at] example [dot] com") are recognised.
- C-11: terms are required of shops and of sites that conclude contracts online; a brochure site gets N/A at EU level (national rules such as the Polish UŚUDE art. 8 still apply).
- C-14: accessibility is a legal duty for shops under the European Accessibility Act and good practice elsewhere.
- C-10: Google Fonts loaded from Google are a note about German litigation risk, not an EU-wide failure.
- The EU representative row (GDPR art. 27) is MANUAL: where the operator is established is a guess, and art. 27(2) has an exemption.
- Rules for a region or a business type (Québec, health data in Washington, consumer credit, marketplaces) apply only when the site shows that trigger.
- Traditional Chinese (zh-Hant, zh-TW, zh-HK) no longer counts as a signal for mainland China; Taiwan, Hong Kong and more currencies and phone prefixes are recognised.
- National rules folded into a baseline row add their legal basis only where their trigger matches (for example Québec law is no longer added for an Ontario site).
- More company forms are recognised as the operator's own legal form (AB, Oy, ApS, A/S, ЕООД, Α.Ε., d.o.o. and others).

## [1.1.0] - 2026-12-07

Fixes for false positives reported from real sites. Rules version 2026.12.

### TLS
- A server that leaves out its intermediate certificate no longer stops the audit with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. Like a browser, KagiCyber downloads the intermediate from the certificate's AIA address, checks every signature up to a trusted root and continues with full certificate verification. The problem is reported as a MEDIUM finding ("Server does not send its intermediate certificate": browsers cope, Node.js, curl, apps, webhooks and crawlers do not) with the fix.
- Other certificate errors (expired, self-signed, wrong host name) no longer stop the audit either: the audited site's own pages are read without verification, the HIGH finding stays, and the limitations say so. Other hosts are never read without verification.
- "could not reach" errors now explain the code in plain language (DNS, refused connection, timeout, certificate).

### Compliance
- National rule sets apply only at medium or high confidence. A single weak signal (a template's `og:locale="en_US"`, one price in USD, one phone prefix) no longer adds the US, California and US state modules; a low-confidence country is used only when nothing stronger exists.
- Language tags count as audience hints, not operator location (2 points for the language, 1 for a region in the tag, each once).
- The EU representative rule (GDPR art. 27) applies only to an operator clearly outside the EU.
- Site types need real evidence, and the report shows it ("shop (cart link /koszyk, "do koszyka")"). A /checkout link, a Product schema or WooCommerce alone no longer make a shop; a customer login or a price list no longer make a shop a SaaS.
- The operator's own legal form is read from operator context ("Sprzedawcą jest", "Administratorem jest", "©", or a NIP, KRS or address right after the name). Companies the site only names, such as payment operators, couriers, hosting and shop software, no longer count.
- Sole traders: no KRS number, no share capital, no company form required (EU-A1a is MANUAL with the owner's-name requirement; PL-04 is N/A; the NIP identifies the CEIDG entry). REGON is never required. PL-04 now asks companies in the KRS for the KRS number and registry court; PL-05 (share capital) applies to the operator's own sp. z o.o. or S.A. only, not to a prosta spółka akcyjna.
- Withdrawal: when the site says the right of withdrawal does not apply (for example personalised goods, CRD art. 16(c), art. 38 ust. 1 pkt 3 ustawy o prawach konsumenta) and it sells such goods or grants no 14-day right, the information row passes and the withdrawal form and function rows are MANUAL ("confirm every product is excluded") instead of FAIL. The standard list of exceptions in ordinary terms does not trigger this.
- The terminal report ends with the other output formats (`--json`, `--md`, `--html`, `--sarif`, `--junit`).
- The Claude skill follows the same rules for site type, jurisdiction, the operator's legal form and withdrawal.

## [1.0.0] - 2026-11-25

First public release.

### Compliance
- A 14-check EU baseline (C-01 to C-14) plus 274 rule definitions: a 30-rule EU extended checklist, 58 jurisdiction modules and checklists for online shops (14), SaaS and platforms (6) and fintech (10).
- Jurisdictions detected from language, domain, currency, phone prefixes and company identifiers; `--include` adds more, `--type` forces a site-type checklist, `--country` sets the penalty jurisdiction.
- A maximum penalty on every row, from a national penalty table with area defaults as the fallback ("set by national law (verify)" where no amount is recorded).
- National rules that restate a baseline duty are folded into the baseline row.
- Checks whose input is missing (failed request, request budget, client rendering without `--browser`, a consent platform seen only in the code) are MANUAL, never PASS. An HTTP error page or a non-HTML response is not audited.
- Real-browser consent test with Playwright (`--browser`): requests and cookies before any click, banner buttons, client-rendered legal pages, LCP and CLS.

### Security (passive)
- 65 secret formats in HTML, first-party JavaScript and source maps, with a keyword prefilter and an entropy filter.
- TLS, HSTS and HTTPS redirects, browser hardening headers, cookie flags, components and CDNs, attack-surface signals, SPF, DMARC, CAA, DKIM, MTA-STS, TLS-RPT and DNSSEC.
- Optional certificate-transparency subdomain discovery (`--subdomains`).
- `kagicyber scan`: secrets in the working tree and git history, public environment variables, committed `.env` files, source-map settings, dependencies, code patterns, GitHub Actions, Dockerfiles, compose, Terraform and Kubernetes.

### SEO and GEO
- 22 SEO checks and 6 GEO checks, including AI crawler access, content readable without JavaScript, llms.txt and entity data.
- Technology fingerprinting (57 signatures) that steers the checks and the fix snippets.

### Reports and integrations
- Terminal, Markdown, HTML, JSON, SARIF 2.1.0 and JUnit XML output, plus a README badge.
- One fix prompt per report (`--prompt`) instead of a fix on every row.
- Stable fingerprints, baselines (`--baseline`), ignore rules (`--ignore`, `.kagicyberignore`, `kagicyber-ignore` comments) and CI exit codes (`--fail-on`, `--fail-under`).
- Request profiles `quiet`, `balanced` and `fast` with per-host limits, request merging and 429/503 backoff.
- GitHub Action with SARIF upload, self-hosted HTTP API (`kagicyber serve`) with a Docker image, rule catalog (`kagicyber rules`), library API.
- Claude Code plugin and the `/kagicyber-audit` skill, which runs the CLI bundled in the plugin, with a browser collector for sessions without a shell.

### Safety
- `kagicyber serve` only connects to public addresses (every request and redirect is checked), runs each audit in a worker thread with a time limit, and caps concurrent audits. The CLI applies the same guard automatically when the target is public (`--allow-private` to opt out).
- Secrets are masked in all outputs, including the JSON evidence; terminal output strips control characters.
- `scan` never runs programs from the scanned repository: npm is started without a shell and `npm audit` runs on copies of the manifest and lockfile; git runs with fsmonitor, textconv and signature display turned off; symlinks and junctions are not followed. `--no-repo-ignore` refuses the scanned project's own `.kagicyberignore`.
- Fix prompts mark site evidence as data, not instructions.
- HTML is scanned in linear time: unclosed or unterminated tags cannot stall an audit (a page of `<div id="root"` used to take minutes).
- Exit codes: 0 when the audit ran, 1 only when `--fail-on` or `--fail-under` is hit, 2 for every usage error (including no command) and for targets that cannot be audited. See [docs/json-output.md](docs/json-output.md).

### Distribution
- Installation guide for npx, a global install, the Claude Code project and personal skill and the plugin marketplace ([docs/install.md](docs/install.md)).
- The skill never invents findings, never calls a site secure or compliant, audits only the targets the user names and re-checks only after the user confirms a deploy.
- No telemetry. What the CLI sends to third parties during an audit, the public growth metrics (`npm run metrics`) and the rules for any future opt-in telemetry are in [docs/metrics.md](docs/metrics.md).
