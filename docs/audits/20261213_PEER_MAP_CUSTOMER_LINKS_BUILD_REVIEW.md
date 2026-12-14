# The peer map takes the Knowledge Base trial's customer links (beta task 1.7): the build's review

Date: 13 Dec 2026 (US Central). Branch `claude/peer-map-customer-links`, cut from `main` @ `bf2b0e46` (task 1.4
merged). Two founder messages bind it:
- the build prompt of 13 Dec 2026, "Build prompt: the peer map takes the Knowledge Base trial's customer links (beta
  task 1.7)", with its two files;
- the reply to its Phase 0 STOP, "Go, with these answers": 5a the words, 5b the names, 5c the alias rows, 6 the cap
  (R2), 8 General Mills and Walmart, the suite in WSL, and the unchanged items.

The commits:
- `3757a34d`: the two files, byte for byte, and `.gitattributes` (`scripts/peer-map/*.json` and `*.csv` are LF);
- `2c412a4c`: the build reads the customer links beside the connections file;
- `2820b2fb`: the reader shows both sources; the form's cap follows R2 (the head the review lenses read);
- `e1062da6`: the review's fixes;
- `26e01758`: rows for what the first planted-bug battery left alive;
- `5e912db5`: the refuters' fixes;
- `3086350a`: refuter RE's two rows (the final code);
- this record.

No model call and no search was made, in any test, review or measurement. No file named KEY_SOURCES.md was opened.

BUILD_RULES §2 applies: before this record, the branch changes 17 files (5,367 lines added, 292 removed; without the
generated module and the customer-links file, 15 files, 2,067 added, 274 removed). No fenced file (§1) is changed, and
the branch adds no import of one. Each claim carries a mark:
- VERIFIED: a row, a probe or a command shown here checked it;
- ASSUMED: it was read, not run.

## The verdict first

| | |
|---|---|
| Build | Done. The build reads the customer-links file beside the connections file. 14 of its 38 rows become pairs, each with a sentence written by code from the seller's side. The reader shows both sources. The form's cap follows R2. VERIFIED |
| The three rules | All hold. VERIFIED. **The model never sees the map:** the map is read by code after the model's last turn; differential route rows compare the model's inputs with the map full and empty, a customer link with a stored name included. **A share is the seller's:** every sentence reads "{seller} got ... of its ... revenue from {customer}"; no sentence says "of" the customer (a row reads all 14 from the built record, and another pins each against the fixture). **A floor is never exact:** "10% or more", "more than 10%"; the cap orders floors after stated shares and never by their number. |
| Dark | With `SHARED_RESEARCH_FORM_MODE` off, nothing reads the map and the route makes no earnings read; `form.route.test.js`, `questionsOff.golden` and `universeOff.golden` are byte for byte main's. VERIFIED |
| The 49 prompt pins | `formPrompt.pin.test.js` is byte for byte main's, and its 49 rows pass. `FORM_WORDS_VERSION` stays 3 (`src/constants/sharedResearch.js:283`); `FORM_COMPLETE_NEEDS_PEERS` stays `false` (:277). The branch changes nothing under `src/`. VERIFIED |
| Review | 5 lenses (KA to KE), 5 refuters (RA to RE) and a second battery round. Rated important: KA-1, KB-1, KB-3, KD-1, KD-3, KE-1 to KE-4, KE-7, refuter RC's RC-1 and the second round's KE2-1. All are fixed, each with a row shown to fail without its fix. The rest were nits, readings for the founder, or left as they are with a reason (below). VERIFIED |
| Planted bugs | Round 1 (on `2820b2fb`): 117 of 126 caught; every survivor but one now has a row. Round 2 (on `26e01758`): 75 of 80 caught; the 4 it missed were one gap, now closed. Refuter RE re-ran round 1's 126 on `26e01758`: 125 caught. The one survivor in every run, S05, is equivalent: it cannot change behaviour. Round 3 (on the refuters' fixes): 22 of 22. Round 4 (refuter RE's row): 2 of 2. VERIFIED |
| vite build | `3086350a` builds to 129 files, byte for byte main's (`bf2b0e46`), each from an LF `git archive` in the same tree. So did `26e01758`. VERIFIED |
| lint:gate | `npm run lint:gate` exits 0 on `3086350a`, in WSL. VERIFIED |
| Full suite | Exit 0 on `3086350a`, the final code. The `Test Files` line: 1,812 passed, 16 skipped (1,828). Tests: 45,402 passed, 231 skipped, 0 failed. Run in WSL: Node 20.20.2, `TZ=UTC`, `--maxWorkers=8`, under `flock /tmp/pd-suite.lock`, in a private worktree of the shared clone; 395 seconds. This record's commit changes only `docs/`, which no test lists. VERIFIED |
| Record | 77 links. Connections file: 39 links, 8 pairs, 4 with a relation. Customer-links file: 38 rows, 14 pairs, all 14 with a relation (8 from both sides, 6 from the seller's side only). One company pair is in both files (General Mills and Walmart): 21 pairs in all. The record is unchanged by every fix after `2c412a4c`: `--check` prints "peerMapData.js matches." VERIFIED |
| Measurement | The same 304 records; the control reproduces all 164 stored next checks (2 have none). Game list: complete forms that chose a stock in a pair go from 10 to 22; the map puts a peer on 14 complete forms (4 before); 7 complete forms gain a company. Research list: 2 to 12; 10 (2 before); 7. No next check date moves, on any form. 21 forms' peers change: listed below by sitting and case. VERIFIED |

## How it was reviewed

Each reviewer worked on its own `git archive` extraction under the session's scratchpad, with `node_modules` linked
and no `.git`, read-only on git and on the branch's worktree. Each was given the build prompt and the founder's answers
verbatim from files, and the Phase 0 report.

- **Lens KA, the record** (on `2820b2fb`): re-derived every row, pair, sentence and mark from the two files with the
  form's own name helpers, and fed the build broken and unusual inputs.
- **Lens KB, the reader and the form**: traced every path by which a customer link reaches the form, the cap, the
  names and the route's earnings reads.
- **Lens KC, the dark guarantee, the model's blindness, the pins and the import census**: ran the goldens and
  censuses, and planted readers to test the guards.
- **Lens KD, the measurement**: re-read the measurement script against the letter and re-ran it.
- **Lens KE, test integrity**: the planted-bug battery, and rows whose titles claim more than they test.
- **Refuters RA to RE**, one per lens, on the fixed head `26e01758`: each re-ran its lens's repros on the head before
  and after the fixes, gave a verdict per finding, and tried to break each fix.
- **KE round 2**, on `26e01758`: a battery aimed at the fixes' rows.
- **The planted-bug batteries**: each bug planted alone in an archive tree, then `build-peer-map.mjs --check`; where the
  check failed, `--write` and a second run. A bug counts as caught only when vitest exits non-zero and names a failed
  row. The tree is restored from its own bytes after each bug, checked by SHA-256.

## The findings

Severity is the lens's; the verdict is the refuter's. In brackets: the planted bug that removes the fix and is caught.

| Id | Severity | Verdict | What it was | What was done |
|---|---|---|---|---|
| KA-1 | important (the swap path) | CONFIRMED; fix completed after RA | An alias row was found only by a basis written exactly `alias: <name>`. Another spelling ("Alias: Google", "via alias") fell to the strict name test, and a basis that was not text passed it. | Any basis that mentions an alias is an alias row, read stripped, trimmed and without case; one that does not parse is `alias_not_approved`. A basis that is not text is `alias_not_approved` too, never the strict test (G01 to G05, R3-01). |
| KA-2 | nit (failed open) | CONFIRMED; fix completed after RA | A channel sign written in another case, with spaces or with an invisible character, or skeptic flags that were not a list, made a peer from both sides. | Each sign is read stripped, trimmed and without case. A `customer_kind` that is not text, or skeptic flags that are not a list of text, cannot be read: a peer from the seller's side only, its reason naming the field (G06 to G11b, R3-02 to R3-04). |
| KA-3 | nit | CONFIRMED, FIXED | The alias file's reader kept spaces and invisible characters, read the header with case, and refused blank lines. | The whole text is stripped of invisible characters before it is parsed; every field is trimmed; the header is read without case; a record of blank fields is skipped (G12 to G15, R3-09). |
| KA-4 / RA-1 | nit | CONFIRMED; fixed again after RA | The number printed as `0.30000000000000004%`. The first fix rounded to two decimals, which RA showed could print a floor higher than the file's ("more than 10%" from 9.996) and departs from the approved "as written". | The value is printed as the file writes it, never rounded. A value with more than two decimals gets the approved no-number sentence, and so does a floor at 100 or above. The period loses any run of full stops and spaces at its end (R3-11 to R3-15). |
| KA-5 | reading | AGREE | The words could be read as claiming more than the filing. | Left as they are: 5a approved them as written. |
| KA-6 | nit | CONFIRMED; fix completed after RA | Ids with spaces around them, or differing only in case or by an invisible character, were two ids; `quote_status` was trimmed. | A link_id with spaces or an invisible character in it is refused; ids are compared without case, in a file and across files. The quote word must be exactly the file's (G16 to G19b, R3-05). |
| KA-7 | reading | AGREE | A ticker on neither stock list makes a pair the form cannot show; tickers were not stripped of invisible characters. | Kept in the record, kept off the form (`offList`, `dropped`). Tickers, payee and payer are now stripped like every other text (R3-06 to R3-08). |
| KA-8 | reading | AGREE once written | The swap is not free of test edits. | The swap steps below list the rows that pin rev 1.1 and must be edited with a new file. |
| KB-1 | important | CONFIRMED, FIXED | A customer link's sentence named the chosen stock by its stored name, not the name the form shows. | The route hands the reader the chosen stock's name as the form shows it (`form.choice.name`) beside the names it read. Rows for an agent's pick renamed after the choice and for a player's pick (G31, H20, R3-18). |
| KB-2 | reading | AGREE that it is the founder's | Whether the companies both sources found count toward the map's places. RB: the letter of go.txt item 4 leans toward not counting them. | Built: they do, as under the prompt's R1, which Phase 0 offered R2 as an addition to. The other reading changes no saved form. A question for the founder (below). |
| KB-3 | important (latent) | CONFIRMED, FIXED | The map's peers were read in the step's own earnings request, so a failure caused by a map symbol could take the agent's own dates away and move the next check later. | The route reads the map's symbols in a second request; `earningsWithMapOf` (`form.js:1151`) adds their dates only when both reads succeed. A route fuzz of 300 cases: 15 later on the old head, 0 on the fixed (G26 to G30). |
| KB-4 | reading | AGREE (separate task) | GOOG and GOOGL count as two companies. | Left for a separate task. |
| KB-5 | nit | CONFIRMED, FIXED | A date that was not a calendar day could order a peer. | Kept only when it is a calendar day once trimmed, in both files (G20 to G22, R3-10). |
| KB-6 | reading | AGREE | A capped agent peer's dropped entry carries no line, so the stale-year scan does not read it. | Left as it is: the player does not read that line (go.txt item 7 reads "every agent line"). |
| KB-7 | nit | CONFIRMED, FIXED | The exam report labelled a map peer by the directory's name. | It uses the name its sentence uses (G33). |
| KB-8 | nit | CONFIRMED, FIXED | A dropped map entry did not say which file it came from. | It carries `source` (G32). |
| KC-1 to KC-3 | nit | CONFIRMED, FIXED | The census missed an import of the build script from beside it, a disk read of the record, and a source file swapped in under another name. | All three are caught. The source files' names come from the build's own list (G34 to G36). |
| RC-1 | important (a guard weakened) | (refuter RC) | The KC-2 fix put the record's name on the source files' row, so the reader, which imports the record, had to be allowed to name a source file. | The record has its own row; the reader may still never name a source file. A query or a fragment after a name is read too. |
| KE2-1 | important (a claim held by no row) | (KE round 2) | The pinned names were never tested where the census uses them: removing them from any of the three patterns failed no row. | The three patterns are built by one function; a row builds them from a swapped list, with a control list, in all three (G37b, G38 to G40 now fail; R3-19 to R3-22). |
| KC-4 | reading | AGREE | Folder listings and names built across strings slip past the census (on the base too). | `.mts` and `.cts` are walked now. The evasive class is left (below). |
| KC-5 | nit | CONFIRMED, FIXED | The blindness rows had no customer-link case. | A two-step case with UPS, Amazon's stored name the words the agent wrote (K1). |
| KC-6 | nit | CONFIRMED, FIXED | `form.js`'s header said every link sentence is the connections file's words. | It names both sources. |
| KC-7 | reading | AGREE | Existing test files change. | Every changed assertion is on a switch-on path; the switch-off goldens are main's. |
| KD-1 | important (report) | CONFIRMED, FIXED | "Peers added" counted peers the agent already had. | New companies are counted apart from credit-only peers. |
| KD-2 | reading | AGREE | Which stocks "the map holds". | Both counts are given below. |
| KD-3 | important | CONFIRMED, FIXED | The planted control could not tell the two cap paths that guard the date. | Single-symbol plants; under a bug, each names the form it moves (below). |
| KD-4, KD-5 | nit | CONFIRMED, FIXED | A missing date was not reported; one case of the other R2 reading was missed. | `noDate` listed (empty); the other reading computed directly (no form differs). |
| KD-6, KD-7 | reading | AGREE | Expiry wording; the sittings' day. | Wording below. |
| KE-1 to KE-12 | important (1 to 4, 7), the rest nits | CONFIRMED, FIXED | Each a planted bug no row caught, or a row that could not fail. | Rows added or rewritten in `26e01758`; each now fails under its bug. KE-11 (S05) is equivalent: a choice is only ever set together with pass 2. |
| RB-1 | nit | (refuter RB) | A failed map earnings read was silent. | It is logged; the date stays as with no map and nothing new is stored (R3-16, R3-17). |
| RB-2 | nit | (refuter RB) | Two comments still said the map's peers are read in the same request. | Reworded. |
| RB-3 | nit | (refuter RB) | The date fix stored a calendar day with spaces around it as none. | Trimmed first (R3-10). |
| RA-2 | reading | (refuter RA) | "name_match (no alias needed)" mentions an alias, so it is an alias row and makes no pair. | Left: it fails closed, never open. No row in either file has such a basis. |
| RA-3 | nit | (refuter RA) | The header said the connections file is read as task 1.4 built it. | It says the id and date rules apply to it too. The record is unchanged. |
| RD-1 to RD-3 | nit | (refuter RD) | Old measurement fields beside their replacements; plant fields that are not the plant's control; credit-only by subset. | Relabelled; only the plant's own control is cited; credit-only needs the same companies. No figure moves. |
| RE-1 | nit | (refuter RE) | The rewritten KE-7 row read both the sentence and the qualifier from the record, so a record wrong but consistent with itself passed. | A row pins each pair's qualifier as a literal and checks the record's sentence against the fixture's (RE-Q1, RE-Q2). |
| RE-2 | nit | (refuter RE) | A case title printed NaN as null. | Each case is named in words. |

## The 14 rows as stored

Each row's sentence is written by `customerSentenceOf` (`api/_utils/sharedResearch/mapLinkWords.js:72`) with the
listed names; the form writes the same sentence with the names it shows. The quote is the row's `source_passage`,
kept because its `quote_status` is exactly `exact`. VERIFIED (the build's rows, and the record).

Spaces and line breaks inside a quote are shown as one space here; the record keeps them as the file has them.

### 1. QCOM sells to AAPL (`QCOM/major_customer/apple/FY2026`)

- Sentence: Qualcomm Incorporated got 10% or more of its total revenue from Apple Inc. in fiscal year 2026.
- Quote (source_passage, quote_status exact): "In fiscal 2026, revenues from Apple and Samsung each comprised 10% or more of our consolidated revenues."
- Source: https://www.sec.gov/Archives/edgar/data/804328/000080432826000128/qcom-20260927.htm, first public 2026-11-04; expires 2027-12-04
- Figure: 10 at_least, base total_revenue, period fiscal year 2026; ticker_basis: name_match
- Shown as: with QCOM chosen, AAPL is shown as its customer; with AAPL chosen, QCOM is shown as its supplier

### 2. CRWV sells to MSFT (`CRWV/major_customer/microsoft/FY2025`)

- Sentence: CoreWeave, Inc. Class A Common Stock got about 67% of its total revenue from Microsoft Corporation in 2025.
- Quote (source_passage, quote_status exact): "We recognized an aggregate of approximately 67% of our revenue from our top customer, Microsoft, for the year ended December 31, 2025."
- Source: https://www.sec.gov/Archives/edgar/data/1769628/000176962826000104/crwv-20251231.htm, first public 2026-03-02; expires 2027-04-02
- Figure: 67 approximately, base total_revenue, period 2025; ticker_basis: name_match
- Shown as: with CRWV chosen, MSFT is shown as its customer; with MSFT chosen, CRWV is shown as its supplier

### 3. TTWO sells to AAPL (`TTWO/major_customer/apple/FY2026`)

- Sentence: Take-Two Interactive Software Inc got more than 10% of its total revenue from Apple Inc. in fiscal year 2026.
- Quote (source_passage, quote_status exact): "Sales to our five largest customers during the fiscal year ended March 31, 2026, accounted for 80.6% of our net revenue, with Apple, Sony, Google, and Microsoft each accounting for more than 10.0% of our net revenue."
- Source: https://www.sec.gov/Archives/edgar/data/946581/000162828026037434/ttwo-20260331.htm, first public 2026-05-22; expires 2027-06-22
- Figure: 10 more_than, base total_revenue, period fiscal year 2026; ticker_basis: name_match
- Shown as: with TTWO chosen, AAPL is shown as its customer; with AAPL chosen, nothing (seller's side only)

### 4. TTWO sells to SONY (`TTWO/major_customer/sony/FY2026`)

- Sentence: Take-Two Interactive Software Inc got more than 10% of its total revenue from Sony Group Corp in fiscal year 2026.
- Quote (source_passage, quote_status exact): "Sales to our five largest customers during the fiscal year ended March 31, 2026, accounted for 80.6% of our net revenue, with Apple, Sony, Google, and Microsoft each accounting for more than 10.0% of our net revenue."
- Source: https://www.sec.gov/Archives/edgar/data/946581/000162828026037434/ttwo-20260331.htm, first public 2026-05-22; expires 2027-06-22
- Figure: 10 more_than, base total_revenue, period fiscal year 2026; ticker_basis: name_match
- Shown as: with TTWO chosen, SONY is shown as its customer; with SONY chosen, nothing (seller's side only)

### 5. TTWO sells to GOOGL (`TTWO/major_customer/google/FY2026`)

- Sentence: Take-Two Interactive Software Inc got more than 10% of its total revenue from Alphabet Inc Class A (named in the filing as Google) in fiscal year 2026.
- Quote (source_passage, quote_status exact): "Sales to our five largest customers during the fiscal year ended March 31, 2026, accounted for 80.6% of our net revenue, with Apple, Sony, Google, and Microsoft each accounting for more than 10.0% of our net revenue."
- Source: https://www.sec.gov/Archives/edgar/data/946581/000162828026037434/ttwo-20260331.htm, first public 2026-05-22; expires 2027-06-22
- Figure: 10 more_than, base total_revenue, period fiscal year 2026; ticker_basis: alias: Google; named in the filing as Google
- Shown as: with TTWO chosen, GOOGL is shown as its customer; with GOOGL chosen, nothing (seller's side only)

### 6. TTWO sells to MSFT (`TTWO/major_customer/microsoft/FY2026`)

- Sentence: Take-Two Interactive Software Inc got more than 10% of its total revenue from Microsoft Corporation in fiscal year 2026.
- Quote (source_passage, quote_status exact): "Sales to our five largest customers during the fiscal year ended March 31, 2026, accounted for 80.6% of our net revenue, with Apple, Sony, Google, and Microsoft each accounting for more than 10.0% of our net revenue."
- Source: https://www.sec.gov/Archives/edgar/data/946581/000162828026037434/ttwo-20260331.htm, first public 2026-05-22; expires 2027-06-22
- Figure: 10 more_than, base total_revenue, period fiscal year 2026; ticker_basis: name_match
- Shown as: with TTWO chosen, MSFT is shown as its customer; with MSFT chosen, nothing (seller's side only)

### 7. VRTX sells to MCK (`VRTX/major_customer/mckesson-corporation/FY2025`)

- Sentence: Vertex Pharmaceuticals Inc got 22% of its product revenue from McKesson Corporation in 2025.
- Quote (source_passage, quote_status exact): "McKesson Corporation 22% 26% 26% 19% 17%"
- Source: https://www.sec.gov/Archives/edgar/data/875320/000087532026000056/vrtx-20251231.htm, first public 2026-02-13; expires 2027-03-13
- Figure: 22 exact, base product_revenue, period 2025; ticker_basis: name_match
- Shown as: with VRTX chosen, MCK is shown as its customer; with MCK chosen, nothing (seller's side only)

### 8. VRTX sells to CI (`VRTX/major_customer/accredo-health-group-inc/FY2025`)

- Sentence: Vertex Pharmaceuticals Inc got 12% of its product revenue from The Cigna Group (named in the filing as Accredo Health Group, Inc.) in 2025.
- Quote (source_passage, quote_status exact): "Accredo Health Group, Inc. 12% 11% 11% <10% <10%"
- Source: https://www.sec.gov/Archives/edgar/data/875320/000087532026000056/vrtx-20251231.htm, first public 2026-02-13; expires 2027-03-13
- Figure: 12 exact, base product_revenue, period 2025; ticker_basis: alias: Accredo Health Group, Inc.; named in the filing as Accredo Health Group, Inc.
- Shown as: with VRTX chosen, CI is shown as its customer; with CI chosen, nothing (seller's side only)

### 9. GIS sells to WMT (`GIS/major_customer/walmart/FY2026`)

- Sentence: General Mills Inc got 22% of its total revenue from Walmart Inc. in fiscal 2026.
- Quote (source_passage, quote_status exact): "During fiscal 2026, customer concentration was as follows: Percent of total Consolidated North America Retail North America Foodservice International North America Pet Walmart (a): Net sales 22% 31% 11% 3% 17%"
- Source: https://www.sec.gov/Archives/edgar/data/40704/000162828026046466/gis-20260531.htm, first public 2026-07-01; expires 2027-08-01
- Figure: 22 exact, base total_revenue, period fiscal 2026; ticker_basis: name_match
- Shown as: with GIS chosen, WMT is shown as its customer; with WMT chosen, GIS is shown as its supplier

### 10. PG sells to WMT (`PG/major_customer/walmart-inc/FY2026`)

- Sentence: Procter & Gamble Company got about 16% of its total revenue from Walmart Inc. in fiscal year 2026.
- Quote (source_passage, quote_status exact): "Our largest customer, Walmart Inc. and its affiliates, accounted for consolidated net sales of approximately 16% in 2026, 2025 and 2024."
- Source: https://www.sec.gov/Archives/edgar/data/80424/000008042426000103/pg-20260630.htm, first public 2026-08-04; expires 2027-09-04
- Figure: 16 approximately, base total_revenue, period fiscal year 2026; ticker_basis: name_match
- Shown as: with PG chosen, WMT is shown as its customer; with WMT chosen, PG is shown as its supplier

### 11. UPS sells to AMZN (`UPS/major_customer/amazon-com-inc/FY2025`)

- Sentence: United Parcel Service Inc got about 10.6% of its total revenue from Amazon.com Inc in 2025.
- Quote (source_passage, quote_status exact): "In 2025, one customer, Amazon.com, Inc. and its affiliates, represented approximately 10.6% of our consolidated revenues, substantially all of which was within our U.S. Domestic Package segment."
- Source: https://www.sec.gov/Archives/edgar/data/1090727/000162828026008432/ups-20251231.htm, first public 2026-02-17; expires 2027-03-17
- Figure: 10.6 approximately, base total_revenue, period 2025; ticker_basis: name_match
- Shown as: with UPS chosen, AMZN is shown as its customer; with AMZN chosen, UPS is shown as its supplier

### 12. CCI sells to TMUS (`CCI/major_customer/t-mobile/FY2025`)

- Sentence: Crown Castle got 40% of its total revenue from T-Mobile US Inc (named in the filing as T-Mobile) in 2025.
- Quote (source_passage, quote_status exact): "T-Mobile 40 % 42 % 42 %"
- Source: https://www.sec.gov/Archives/edgar/data/1051470/000105147026000016/cci-20251231.htm, first public 2026-02-23; expires 2027-03-23
- Figure: 40 exact, base total_revenue, period 2025; ticker_basis: alias: T-Mobile; named in the filing as T-Mobile
- Shown as: with CCI chosen, TMUS is shown as its customer; with TMUS chosen, CCI is shown as its supplier

### 13. CCI sells to T (`CCI/major_customer/at-t/FY2025`)

- Sentence: Crown Castle got 27% of its total revenue from AT&T Inc. in 2025.
- Quote (source_passage, quote_status exact): "AT&T 27 % 25 % 25 %"
- Source: https://www.sec.gov/Archives/edgar/data/1051470/000105147026000016/cci-20251231.htm, first public 2026-02-23; expires 2027-03-23
- Figure: 27 exact, base total_revenue, period 2025; ticker_basis: name_match
- Shown as: with CCI chosen, T is shown as its customer; with T chosen, CCI is shown as its supplier

### 14. CCI sells to VZ (`CCI/major_customer/verizon-wireless/FY2025`)

- Sentence: Crown Castle got 22% of its total revenue from Verizon Communications Inc (named in the filing as Verizon Wireless) in 2025.
- Quote (source_passage, quote_status exact): "Verizon Wireless 22 % 21 % 20 %"
- Source: https://www.sec.gov/Archives/edgar/data/1051470/000105147026000016/cci-20251231.htm, first public 2026-02-23; expires 2027-03-23
- Figure: 22 exact, base total_revenue, period 2025; ticker_basis: alias: Verizon Wireless; named in the filing as Verizon Wireless
- Shown as: with CCI chosen, VZ is shown as its customer; with VZ chosen, CCI is shown as its supplier

## The cap (R2) and what it changed

As built (`form.js` `mapOrderOf` :1191, `peersWithMapOf` :1218):
1. A company both the map and the agent found goes first, as one peer credited to both ("The peer map and this
   session's research confirmed ...").
2. The map's other peers take places while the form holds fewer than two peers, when the agent has a peer the map
   does not give, or fewer than three otherwise (`mapRoom`, :1231). Order: a stated share, larger first; then floors;
   then links with no figure; then the later public date; last, the symbol, A to Z. Take-Two gives Apple, Google,
   Microsoft, Sony.
3. The agent's own peers, up to three in all.
4. Everything the cap leaves out goes to `dropped` with its reason and its source; a company in both files keeps both
   link ids (`otherLinkIds`).
5. The next check date reads the chosen stock, the peers kept, and every agent peer on the field before the merge
   (`nextCheckSymbolsOf`, :1297), so it is never later than without the map.

What it changed against task 1.4's rule (R0), on the 166 saved forms that reached their last step: only the order on
fresh4 S8 (both cases) and research 5w S5 (both: CoreWeave's stated 67% now comes before Constellation's link with no
figure), and which peer the cap leaves out on research 4w S8. On S8-r1, R0 left out the agent's Microsoft; R2 keeps
it, credited to both, and leaves out the map's Google. On S8-r2, where the agent found no peer, R0 left out the map's
Microsoft and R2 leaves out Sony: Take-Two's four links tie, and the symbol orders them. On fresh3 B6-r1 both rules leave out the agent's NVIDIA
(three peers kept: Apple from the map, GM and Ford from the agent). VERIFIED

## The measurement

The same 304 saved records of 12 Dec (form-a4 64, fresh3 48, fresh4 48, fresh5 48, research 4w 48, research 5w 48;
fresh5's F3-r1 first try is set aside as before). 166 reached their last step: game 105 (98 complete), research 61
(58 complete). The control recomputes each stored next check from the agent's peers alone: 164 of 164 match; 2 have
none (form-a4 T2-r1, fresh3 S1-r1). Task 1.4's control: 208 records, 113 reached, 104 complete, 35 and 36 with two
or more peers, as before. The market snapshot pin is `1a515446` on all six. VERIFIED

"Before" is main's map with task 1.4's rule; "after" is this branch. Four game forms (form-a4 B2 and S4, Constellation)
already had Microsoft from main's map and are unchanged.

| | Game list | Research list |
|---|---|---|
| Complete forms that chose a stock in a pair | 10 to 22 | 2 to 12 |
| Complete forms where the map puts a peer on the form's list | 4 to 14 | 2 to 10 |
| Complete forms with two or more peers (no map, main, R0, R2) | 29, 30, 31, 31 | 19, 19, 23, 23 |
| Complete forms that gain a company | 7 | 7 |
| Forms whose change is credit only | 4 (one incomplete) | 3 |
| An agent peer the cap leaves out | fresh3 B6-r1 NVIDIA | none |
| A map peer the cap leaves out | none | 4w S8-r1 Google; 4w S8-r2 Sony |
| Next check dates that move | none | none |

Complete forms whose chosen stock is in a pair but which get no peer: game 8 (NVIDIA and Broadcom, both links
null from both sides; Meta, whose one partner Corning is off the list; Alphabet, whose one pair Take-Two gives from
the seller's side only), research 2 (Alphabet).

Each saved form whose peers changed, by sitting and case. `[map]` marks a peer from the map; `[map+research]` one both
found.

| Sitting, case | Chosen | Before | After |
|---|---|---|---|
| form-a4 T2-r1 (incomplete) | QCOM | AAPL AMZN | AAPL[map+research] AMZN |
| form-a4 T2-r2 | QCOM | AAPL AMZN | AAPL[map+research] AMZN |
| fresh3 B6-r1 | QCOM | GM F NVDA | AAPL[map] GM F; NVDA dropped: "Only three peers are kept." |
| fresh3 B6-r2 | QCOM | NVDA TXN | AAPL[map] NVDA TXN |
| fresh4 B6-r2 | AAPL | MTCH GOOGL | QCOM[map] MTCH GOOGL |
| fresh4 B8-r1 | AAPL | VZ TMUS | QCOM[map] VZ TMUS |
| fresh4 B8-r2 | AAPL | VZ TMUS | QCOM[map] VZ TMUS |
| fresh4 S8-r1 | TTWO | MSFT | MSFT[map+research] AAPL[map] GOOGL[map]; SONY dropped: off the list |
| fresh4 S8-r2 | TTWO | GOOGL MSFT | GOOGL[map+research] MSFT[map+research] AAPL[map]; SONY dropped: off the list |
| fresh5 B3-r1 | PG | IFF WMT | WMT[map+research] IFF |
| fresh5 B3-r2 | PG | WMT KR | WMT[map+research] KR |
| research 4w B6-r1 | AAPL | MTCH | QCOM[map] MTCH |
| research 4w B6-r2 | AAPL | (none) | QCOM[map] |
| research 4w B8-r1 | AAPL | (none) | QCOM[map] |
| research 4w B8-r2 | AAPL | VZ TMUS | QCOM[map] VZ TMUS |
| research 4w S8-r1 | TTWO | MSFT AAPL SONY | AAPL[map+research] MSFT[map+research] SONY[map+research]; GOOGL dropped: "Only three peers are kept." |
| research 4w S8-r2 | TTWO | (none) | AAPL[map] GOOGL[map] MSFT[map]; SONY dropped: "Only three peers are kept." |
| research 5w B3-r1 | PG | WMT KR | WMT[map+research] KR |
| research 5w B3-r2 | PG | WMT KR | WMT[map+research] KR |
| research 5w S5-r1 | MSFT | CEG[map] | CRWV[map] CEG[map] |
| research 5w S5-r2 | MSFT | CEG[map] | CRWV[map] CEG[map] |

The date guard, planted (KD-3). With no plant, no form's date moves. A plant gives one symbol an earnings date
inside the window, so that a bug in the date would show. Under every plant, no form's date is later than with no map
under the same plant. Where a wrong rule would give another date, the plant tells them apart:
- NVIDIA on 14 Dec, fresh3 B6-r1: R2 gives 14 Dec, as with no map; a date that read only the kept peers would give
  18 Dec.
- Google on 14 Dec, research 4w S8-r1: R2 gives 18 Dec; a date that read every map peer would give 14 Dec.
- Sony on 14 Dec, research 4w S8-r2: the same, 18 Dec against 14 Dec.
- Qualcomm on 15 Dec: the Apple forms move earlier, 18 Dec to 15 Dec. CoreWeave on 14 Dec: research 5w S5 moves
  earlier, 18 Dec to 14 Dec. The founder's rule allows earlier.

Refuter RD re-derived every figure above with a script of its own, written apart from the measurement's, which runs
each head's own last step; and planted the two date bugs in the code itself. Each plant names the form it moves.
VERIFIED. On the final code `3086350a` the measurement's rows hash `161fd158…`, the same as on `26e01758`, and all
six plants give the same rows as before. VERIFIED

Expiry (KD-6): 6 links are at or past 13 Dec, all from the connections file, none a pair. 20 more fall due before
16 Jan 2027, all on 8 Jan, 7 of them pairs (among them Constellation and Microsoft, and Corning and Meta). The earliest
customer-links row falls due 18 Jan 2027. The research sittings ran on 13 Dec and the game sittings on 12 Dec, both
weekend days, so every form's first check is Friday 18 Dec (KD-7).

## The swap steps

A later customer-links file (the 203-company file) goes in with no new code:
1. Commit the new file under `scripts/peer-map/`, byte for byte (`.gitattributes` keeps it LF).
2. In `scripts/peer-map/build-peer-map.mjs`, change the `kb-major-customers` line of `SOURCES` (:91): its `file` and
   its `sha256`. A new alias file changes `ALIASES` (:94) the same way. Do not keep the old file in `SOURCES` beside
   the new one: two sources that share a link_id stop the build, by design.
3. Run `node scripts/peer-map/build-peer-map.mjs --write`, then `--check`.
4. Edit the test rows that pin rev 1.1's contents. Refuter RA swapped a changed file in on `26e01758`: 22 rows failed
   (11 in `build-peer-map.test.js`: the 38 rows, the 14 pairs, the channel rows, the pins and counts, the two-source
   rows; 5 in `peerMap.test.js`: Walmart's peers, the map symbols, the written-out list of pairs, the sentences; 6 in
   `form.peerMap.test.js`: the cap and merge rows on Walmart and Take-Two). Refuter RE's row added since pins each
   pair's qualifier and fails the same way. Each is a row about rev 1.1's contents, not about the code.
5. Whichever of tasks 1.6 and 1.7 merges second reruns `--check`, then `--write` if names moved, and shows every
   changed sentence in its report (5b).

## For the founder: readings, left as built

1. **R2's room (KB-2).** go.txt item 4: "The map's other peers then take at most two places when the agent has a peer
   the map does not give, or three otherwise." Built: the companies both found count toward those places, so the
   form holds at most two map peers in all when the agent has a peer of its own. Why: the prompt's own default (R1,
   §6) gives the map "at most two of the three places", which counts a company both found, and the Phase 0 report
   offered R2 as R1 plus the credit to both ("On these forms R2 shows the same companies as R1"). Read alone, the
   letter of item 4 leans the other way, as refuter RB said: up to two map-only peers on top of those both found. On
   the 166 saved forms the two readings give the same peers, so the founder can rule either way at no cost to this
   record.
2. **The number as written (RA-1).** 5a approved the words "as written". The build now prints the file's own value
   and never rounds; a value with more than two decimals, or a floor at 100 or above, gets the approved no-number
   sentence. All 14 rows print as before.
3. **A basis that mentions an alias (RA-2).** Any `ticker_basis` that mentions an alias is read as an alias row, so a
   basis such as "name_match (no alias needed)" makes no pair. It fails closed. No row in either file has one.
4. **A second earnings request (RB).** A final step whose map adds a symbol now makes two EODHD requests instead of
   one. Not measured here (no network).

## Left as it is, and why

- **KB-4, GOOG and GOOGL**: a separate task (BUILD_RULES §3).
- **KC-4, the census's evasive class** (a folder listed from disk; a name built across strings; `import(new URL(...))`):
  on the base too; closing it needs a parser, not a pattern.
- **KA-5, KA-7, KB-6, KC-7**: as ruled or approved (above).
- **S05**: equivalent; no row can catch it without a hand-built pass-1 form that has a choice, which no code writes
  (`form.js:242`, :246, :300; sessions are server-write only).
- **A player's pick shows two names (RB, on the base too)**: pass 1's candidate shows UPS's stored name, the choice
  its listed name. The sentence follows the choice. Not from this task.
- **The stale-year scan** reads every agent line and never the sentence in `link` (go.txt item 7): a row pins it.
- **`FORM_COMPLETE_NEEDS_PEERS`** stays `false`.

## The planted-bug batteries

- **Round 1**, on `2820b2fb`: 126 bugs, 117 caught. The 9 left (W11, W17, B07, B13b, B13c, B14b, F10b, F24, S05)
  each got a row in `26e01758`, except S05 (equivalent). Refuter RE re-ran all 126 on `26e01758` (re-cutting three
  anchors the fixes moved): 125 caught; S05 left.
- **Round 2**, on `26e01758`, aimed at the fixes: 80 bugs, 75 caught. G37b and G38 to G40 were one gap (KE2-1),
  now closed; S05 left.
- **Round 3**, on the refuters' fixes (`5e912db5`'s code): 22 bugs, 22 caught, each on the row aimed at it.
- **Round 4**, refuter RE's row (`3086350a`): 2 bugs (a qualifier stored as another), 2 caught.
- Every tree was restored and checked by SHA-256 after each bug; `--check` matched after each run.

## Checks run

- `node scripts/peer-map/build-peer-map.mjs --check`: "peerMapData.js matches.", exit 0, after every change.
- Targeted vitest on Windows (`api/_utils/sharedResearch`, `api/forge/shared-research`, `scripts/peer-map`, the exam,
  the research universe): 77 files, 2,761 tests, exit 0 (on `5e912db5`'s code); the two files of `3086350a`: 262,
  exit 0.
- eslint, gate config, no warnings allowed: exit 0 on every changed file on Windows; `npm run lint:gate` exit 0 in WSL on `3086350a`.
- vite build of `3086350a` against main: 129 files, byte for byte the same.
- The measurement on `3086350a` (above), and the six plants.
- Added lines scanned for characters outside ASCII: only the em dash, the arrow and box-drawing characters already
  used in these files.
- The full suite in WSL on `3086350a`: exit 0; `Test Files` 1,812 passed, 16 skipped (1,828).
