# Offered directions (pilot build S2): build record

- Date: December 23, 2026
- Branch: `claude/offered-directions`
- The code is final at `5c80ea907ed9f74844e9c2636c18b373bce4c3e5` (it holds `origin/main` at `3567ce1893868706e4df72032476c7a4c4b4a983`, pull requests 1228 to 1231 merged in). The full suite, the rules tests, the lint gate and the build comparison ran on it.
- One commit after it, `4adcdcea06a3b0703d2b2c993fa965be5881ebd1`, adds four test rows and changes no code. These two records were committed after that and change no code.
- The paid run was made once, on December 24, 2026, on `3b9c475634251d43e3aba3dadd1b374db11d6c16`, after the plan thread cleared the harness and the founder typed "go". What this record says of the run was added after it: two rows of the verdict table, one cell of rule 3's row, section 6's first lines and its counts, section 9 point 9, and the answers under section 13. Nothing else was changed.
- First cut from: `260ed463739f723cc74313138efc712f901a3c5c` (`origin/main` after pull request 1227)
- Letters followed: the build prompt of December 22, 2026 ("letter 1") and "Phase 0 accepted, rulings, and the go for the build" of December 23, 2026 ("letter 2")
- Review record: `docs/audits/20261223_OFFERED_DIRECTIONS_REVIEW.md`

Every claim marked VERIFIED was checked at `4adcdcea0`. ASSUMED means it was not checked, and why is said.

## 1. Verdict table

| Question | Answer |
|---|---|
| Is the build finished? | Yes. The paid run was made once, on December 24, 2026, after the plan thread cleared the harness and the founder typed "go": 72 of 72 forms ran whole, for $2.7531 of the $8.00 cap. Its counts are in `docs/audits/20261224_OFFERED_DIRECTIONS_RUN_COUNTS.md`. |
| Does product code call a model? | No. Code chooses the three from stored facts. VERIFIED by a test that reads every product file. |
| Is it off? | Yes. `OFFERED_DIRECTIONS_MODE` is `'off'`. With it off nothing is read and nothing is written. VERIFIED by tests. |
| Is it mounted on a route or a screen? | No. One function and one lookup are exported. Another chat mounts them later. |
| Is anything about a player stored? | No. VERIFIED by tests. The removal script's list needs no entry. |
| Are the 36 texts, the two reason lines and the footnote approved? | Yes. The founder approved them as written (card tap, December 23, 7:57 PM CT). They are built as final. |
| Did the tests pass? | Yes, with one note. On the final code (`5c80ea907`): 54,255 rows passed, 1 failed and 231 were skipped, in 2,041 files. The one red row belongs to another feature (`api/_utils/gemmaClient.test.js`, a file this build does not touch). It is a known timing flake under eight workers, and alone on Linux it passed three times out of three. The first full run, one commit earlier, had one red of this build's own, since fixed (section 7). |
| Planted bugs | 425 bugs were planted, one at a time, and all 425 were caught. None crashed. 418 were caught by the rows as they stood. 4 survived, and each got a row (tests only). 3 were planted in the rules file, on the emulator. Two more are controls that change nothing: both survived, as they should. |
| Review | Five read-only reads by fresh reviewers on Sonnet 5.6. Every finding that changed code has a test. See the review record. |
| Does the live site's bundle change? | No. The site built on Linux from `origin/main` (`3567ce189`) and from this branch (`5c80ea907`) is identical, byte for byte: 129 files each. |
| What the founder does next | Upload the file `for-exam-owner.md` from the run's folder to the exam owner's thread. Mark the pull request ready and merge it after the plan thread has read the new head and the exam owner's reading is in. Deploying the rules file is the founder's step. The new block equals the default deny, so deploying it changes nothing live. |

## 2. What was built

A folder, `api/_utils/offeredDirections/`, with eleven product files and seven test files.

| File | What it does |
|---|---|
| `lines.js` | The one constants file: the 36 catalogue entries, the two reason lines, the footnote, the sector names, the day and percent wording. |
| `model.js` | The numbers and codes: version, three offered, 20 market days, the floor of five, the rotation's step, spread and lanes, the states and the "missing" codes. |
| `mode.js` | The switch. `'off'`. |
| `source.js` | The one door to the nightly prices' pure files and the not-trusted list. |
| `catalogue.js` | The catalogue's version, the rotation order, the lookup from an id to its text, and the check that says what is wrong with a catalogue. |
| `rule2.js` | The plain checks of rule 2 on a text and on a reason line. |
| `words.js` | Fills the two reason lines from stored numbers, in percent only. |
| `basis.js` | Reads the stored facts into the two things the chooser takes: each sector fund's 20-day move, and the count of marked stocks by sector. |
| `chooser.js` | The pure chooser of three. |
| `night.js` | The stored night's shape and the answer's shape. |
| `reader.js` | The one function, and the only file that takes a database. |

Outside the folder: a rules block in `firestore.rules`, two rules tests under `test/rules/`, named lines in three existing guard tests (section 7), and the run stop's harness in `scripts/experiments/offered-directions-run/` (section 6). Against `origin/main`, before these two records: 38 files, 34 new and 4 changed, 6,700 lines added and 1 removed. VERIFIED (`git diff --shortstat`).

## 3. Each rule and ruling, as built

### Letter 1, section 2: the eleven rules

| Rule | As built | Where | Held by |
|---|---|---|---|
| 1. Code chooses. No model. The same night gives every player the same three. | The chooser is a pure function of the night, the catalogue and the stored facts. The reader takes no player. | `api/_utils/offeredDirections/chooser.js:75`, `reader.js:96` VERIFIED | `offeredDirectionsImportGuard.test.js` "rule 1: code chooses"; `reader.test.js` "the same stored facts give the same three" |
| 2. A statement of an area, never advice. The line states a stored fact, in percent only. | Every text and both lines pass a banned-word check: no advice word, no forecast, no price, no odds, no company or ticker, no figure with a unit, no event word. | `rule2.js:9`, `rule2.js:16`, `rule2.js:28` VERIFIED | `catalogue.test.js` "rule 2, the plain part"; `words.test.js` "rule 2" |
| 3. Every offered text must take the direction route. | The pure checks of `formRoute.js` and `form.js` run on all 36 texts in a test, for free. The model's own reading was put to the run stop on December 24, 2026: all 72 reads came out a direction (section 6). | `catalogue.test.js:105` VERIFIED | that row |
| 4. Do not touch the examined form. | No file under `api/forge/shared-research.js`, `api/_utils/sharedResearch/`, `api/_utils/directionPlans/`, `src/constants/sharedResearch.js` or any prompt is changed. | `git diff --stat` against main VERIFIED | the diff |
| 5. Never open an exam file. | None was opened, by this session or by any reviewer. The harness imports nothing from the exam's folder. | VERIFIED for the harness by `harness.test.js` "the harness is its own"; the sessions' own conduct is ASSUMED from their briefs and reports | that group |
| 6. Off by default. | `OFFERED_DIRECTIONS_MODE = 'off'`. The function answers `off` before it reads what it was handed. | `mode.js:9`, `reader.js:97` VERIFIED | `mode.test.js`; the guard's "rule 6: dark" |
| 7. Nothing about a player is stored. | The stored night holds catalogue ids, fund symbols, counts, moves, dates and versions. | `night.js:35` VERIFIED | `reader.test.js` "rule 7"; the guard's "rule 7"; `offeredDirectionsStore.rules.mjs` |
| 8. Reads are cheap: at most two document reads on a night already built. | One read on a built night. Two when the stored night cannot be read by this code. | `reader.js:110` VERIFIED | `reader.test.js` "rule 8: a night already built" |
| 9. "Not computed yet" is never "nothing found". | Every answer carries `missing`, a list of codes that name what was not in. | `model.js:61`, `reader.js:118-120` VERIFIED | `reader.test.js` "rule 9" and "the facts are not in yet" |
| 10. No deploy, no request to the live site, nothing written to the live database. Keys by name at the run stop only. | Nothing was deployed. No request was sent to the live site. The harness reads two keys by name in real mode only. One disclosure is in the review record (a keyless, empty request during a planted-bug run, fixed). | `scripts/experiments/offered-directions-run/offered.run.mjs:79` VERIFIED | `harness.test.js` "the keys, by name", "the two hosts" |
| 11. Every line a player can read is in one constants file. | `lines.js`. | `lines.js:23`, `:83`, `:89` VERIFIED | the guard's "rule 11" |

### Letter 1, section 4, and letter 2: the rulings

| Ruling | As built | Where |
|---|---|---|
| Folder and version `offered-directions/1` | Yes. | `model.js:7` VERIFIED |
| 36 entries `{ id, text, sectors }`, text at most 60 characters | 36 entries. The longest text is 41 characters. Every sector has three or four. | `lines.js:23`, `model.js:16` VERIFIED |
| Slot one: the sector whose fund moved furthest from the market fund over 20 market days, either direction (letter 2, ruling 4) | Yes, on the numbers as they are shown, in tenths of a percent. A sector that moved exactly as the market did is not "apart". | `chooser.js:95-104`, `basis.js:45` VERIFIED |
| Slot two reads unusual moves only (letter 2, ruling 1) | Yes. The stored three do not depend on the minute of the first request. | `chooser.js:107-116` VERIFIED |
| By share of the sector's stocks, with a floor of five (ruling 2) | Yes. With no sector at five, slot two takes its place in the rotation, has no line, and `missing` says `unusual_moves_below_floor`. Both numbers are in the line. | `model.js:24`, `chooser.js:110-115` VERIFIED |
| Three different sectors where possible (ruling 3) | Yes. | `chooser.js:84`, `:122` VERIFIED |
| The wording is the founder's (ruling 5) | Built with wording A and the texts as drafted. Approved as written on December 23. | `lines.js:83-89` VERIFIED |
| Leave the not-trusted stocks out, with the one guard line (ruling 6) | Yes. | `basis.js:79` VERIFIED; guard line in section 7 |
| `areas` is cut (ruling 7) | The answer keeps the field, always empty, and `missing` always names `areas`. No scan collection is queried. The two guard lines for it were not added. | `night.js:70-72` VERIFIED |
| The run stop (ruling 8) | Each form ends after the area step. The harness is its own. Before every send the real spend so far plus the largest charge the next call can make is checked against $8. The print says which texts did not run. | section 6 |
| Export both (ruling 9) | `offeredDirectionsFor` and `offeredTextOf`. | `reader.js:96`, `catalogue.js:19` VERIFIED |
| `offeredDirectionNights` and the `missing` field (ruling 10) | Yes. | `model.js:11`, `:61` VERIFIED |
| The early-morning hours (ruling 11) | Rotation only until the facts are in. Nothing stored until then. The offers change once that day. | `reader.js:116-120` VERIFIED |
| "None that was offered on the market night before unless fewer than three others qualify" | Yes: both sets a night can show are barred (section 4, point 9). | `chooser.js:79-80`, `reader.js:123` VERIFIED |
| Ties and the choice inside a sector by a hash of the night and the entry's id | Yes, with the rule's version in the hash too (section 4, point 8). | `chooser.js:32` VERIFIED |
| The stored night is created once; two requests at once make one document | Yes. | `reader.js:141-146` VERIFIED; `reader.test.js` "two requests at once"; `offeredDirectionsStore.rules.mjs` on the real emulator |
| No new scheduled job | None. The first request after the facts are in builds the night. | VERIFIED: no file under `api/cron/` is changed |

## 4. What differs from the letters, and why

1. **Slot two reads unusual moves only, by share, with a floor of five.** Letter 2's rulings 1 and 2 replaced letter 1's default.
2. **`areas` is cut and there is one switch.** Letter 2, ruling 7.
3. **The answer has one more field, `missing`.** Letter 2, ruling 10.
4. **The run stop ends each form after the area step, with a harness of its own.** Letter 2, ruling 8.
5. **The bar at the run stop is "fewer than two of the game's companies".** Letter 2, section 3.
6. **A second export, `offeredTextOf(id)`.** Letter 2, ruling 9.
7. **Off is answered before the argument is read.** Stricter than rule 6 asks ("before it takes a database handle"): with the switch off the function does not even look at what it was handed.
8. **The hash also holds the rule's version, and a tie between sectors goes by the sector's id.** A change of the rule then reshuffles ties on purpose, and a tie between two sectors has a name to hash. My choice. It changes nothing a player can see today.
9. **The night-before rule bars two sets, and the rotation has lanes.** A night can show two sets of three: the rotation's three before its facts are in, and the stored three after. Letter 1 says "none that was offered on the market night before". Both sets were offered, so both are barred. To make that exact from stored data alone, the rotation is cut into four lanes (`model.js:43-45`). A night's three rotation places are all in one lane. A rotation slot that must step past an entry steps along its lane. Two market nights running are never in the same lane (limit 1 in section 8). So what a night shows early steps past what the night before STORED and nothing else, and it can be worked out again on any later day from one stored night. The stored three of a night bar what the night before stored and what it showed early, told from two stored nights (`reader.js:123`). The catalogue must fill whole lanes and no lane may hold a sector twice; `catalogueProblemsOf` says so if a later catalogue breaks that (`catalogue.js:61`, `:68`).
10. **Only the night the clock names is ever chosen and stored.** Letter 1 gives the function a `night` argument. As built, `night` only READS. A night named after it passed answers its stored three, or, with nothing stored, what it showed, as `not_chosen` with `missing: night_passed`. A night named whose prices are not final yet is no night (`night_not_reached`). Without this, a night stored late could change what the next night had already shown (the fourth read's finding A). `reader.js:106`, `:112` VERIFIED.
11. **Read costs.** A built night costs one read (rule 8 allows two). Facts not in: three documents (two on the first night). Building a night: three offered-night documents, the night's own document, 21 nights' documents and 21 split files, the 12 funds' kept prices, one query that returns one document per marked stock, and one create. On the game's list of 2,469 stocks a usual night marks a small share of them. ASSUMED: I did not count a real night's marked stocks, because this build never reads the live database.
12. **A stored night this code cannot read.** It is said so (`stored_not_understood`), and the night shows what it shows with nothing chosen. Nothing is guessed from it and nothing is written over it.

## 5. The catalogue, the lines and the footnote, as they ended

Approved by the founder as written (card tap, December 23, 2026, 7:57 PM CT). Catalogue version `3cccf8117acf`. Lines version `offered-lines/1`. VERIFIED by printing them from the code.

| # | id | Text | Sector | Lane |
|---|---|---|---|---|
| 1 | `ai-data-center-chips` | Computer chips for AI and data centers | Technology | 1 |
| 2 | `chip-making-equipment` | Equipment used to make computer chips | Technology | 2 |
| 3 | `business-software` | Software that companies run their work on | Technology | 3 |
| 4 | `cybersecurity-software` | Cybersecurity software | Technology | 4 |
| 5 | `surgery-devices` | Medical devices used in surgery | Healthcare | 1 |
| 6 | `prescription-medicines` | Prescription medicines | Healthcare | 2 |
| 7 | `health-insurance` | Health insurance plans | Healthcare | 3 |
| 8 | `banking-and-lending` | Everyday banking and lending | Financials | 4 |
| 9 | `card-payments` | Card payments | Financials | 1 |
| 10 | `exchanges-and-brokerages` | Stock exchanges and brokerages | Financials | 2 |
| 11 | `oil-and-gas-production` | Oil and natural gas production | Energy | 3 |
| 12 | `oil-and-gas-pipelines` | Pipelines for oil and natural gas | Energy | 4 |
| 13 | `fuel-refining` | Refineries that make gasoline and diesel | Energy | 1 |
| 14 | `fast-food-and-coffee` | Fast food and coffee chains | Consumer Discretionary | 2 |
| 15 | `home-building-and-improvement` | Home building and home improvement | Consumer Discretionary | 3 |
| 16 | `online-shopping` | Online shopping | Consumer Discretionary | 4 |
| 17 | `cars-and-electric-vehicles` | Cars and electric vehicles | Consumer Discretionary | 1 |
| 18 | `supermarkets-and-discount-stores` | Supermarkets and discount stores | Consumer Staples | 2 |
| 19 | `packaged-food-and-snacks` | Packaged food and snacks | Consumer Staples | 3 |
| 20 | `household-goods` | Soap, toothpaste and household goods | Consumer Staples | 4 |
| 21 | `defense-systems` | Weapons and defense systems | Industrials | 1 |
| 22 | `railroads-and-delivery` | Railroads and package delivery | Industrials | 2 |
| 23 | `electric-grid-equipment` | Equipment for the electric grid | Industrials | 3 |
| 24 | `factory-automation` | Factory equipment and automation | Industrials | 4 |
| 25 | `industrial-gases-and-chemicals` | Industrial gases and chemicals | Materials | 1 |
| 26 | `fertilizer-and-crop-chemicals` | Fertilizer and crop chemicals | Materials | 2 |
| 27 | `copper-gold-and-steel` | Copper, gold and steel | Materials | 3 |
| 28 | `electric-utilities` | Electric power companies | Utilities | 4 |
| 29 | `data-center-electricity` | Electricity supply for data centers | Utilities | 1 |
| 30 | `nuclear-power` | Electricity from nuclear plants | Utilities | 2 |
| 31 | `data-centers-and-cell-towers` | Data center and cell tower owners | Real Estate | 3 |
| 32 | `warehouses-and-self-storage` | Warehouses and self-storage | Real Estate | 4 |
| 33 | `apartments-and-senior-housing` | Apartments and senior housing | Real Estate | 1 |
| 34 | `streaming-video` | Streaming video and movies | Communication Services | 2 |
| 35 | `mobile-and-home-internet` | Mobile phone and home internet service | Communication Services | 3 |
| 36 | `online-ads-and-social-media` | Online advertising and social media | Communication Services | 4 |

Entries by sector: Technology 4, Healthcare 3, Financials 3, Energy 3, Consumer Discretionary 4, Consumer Staples 3, Industrials 4, Materials 3, Utilities 3, Real Estate 3, Communication Services 3. Each lane holds nine entries from nine different sectors.

The game's list holds 2,469 stocks: Technology 372, Healthcare 364, Financials 398, Energy 154, Consumer Discretionary 264, Consumer Staples 112, Industrials 343, Materials 143, Utilities 81, Real Estate 129, Communication Services 109. These are the numbers slot two's share is taken of. VERIFIED from `basis.js:33`.

The catalogue was written from the stock list's own sectors and industries. No exam sentence was read (rule 5).

**Slot one's line (wording A):**

> The {sector} sector fund moved {sectorMove} over the 20 market days to {day}. The market fund moved {marketMove}.

**Slot two's line:**

> {count} of the {listed} {sector} stocks we follow made an unusually large move on {day}.

**The footnote** (a fixed line for the screen, shown where slot two's line is shown):

> Unusually large means larger, up or down, than all but two of that stock's daily moves over the 120 market days before. A stock with less history is not counted.

Slot three has no line. A slot that took its place in the rotation has no line.

A change of wording touches `lines.js` only (rule 11). It also changes two pinned test values: the catalogue's version and the worked example of each line.

## 6. The run stop

**It ran once, on December 24, 2026.** The order was letter 2, section 3: the plan thread read the harness on GitHub at `3b9c47563` and cleared it, and then the founder typed "go" in the build chat, with the dollar cap printed first. The rest of this section, down to the counts, stands as it was written before the run.

### The harness

Twelve files in `scripts/experiments/offered-directions-run/`:

| File | What it is |
|---|---|
| `offered.run.mjs` | The entry. Reads the settings, prints the cap first, and starts the run. |
| `run.mjs` | One run: the folder, the lock, the forms in order, the pages. |
| `drive.mjs` | Drives one form through the route's own handler in-process: open, read, area step, stop. |
| `seams.mjs` | The two pass-through seams (the model call and the search), the ledger, the cap check, the fetch guard and its two hosts. |
| `runtime.mjs` | The environment: which settings are cleared, where the keys are read by name, the runs' folder, what earlier real runs spent, the lock. |
| `mocks.mjs` | What replaces the live pieces: an in-memory store, a shadow log kept in memory, prices answered "not in this run". |
| `fakes.mjs` | The made-up model and search for a dry run. |
| `print.mjs` | The pages: the first paragraph, the counts page, the print for the exam's owner. |
| `vitest.offered.config.mjs` | The runner's configuration for the entry. |
| `harness.test.js`, `offeredRun.dry.test.js`, `offeredRun.real.test.js` | Its tests. The last one runs real mode on a stubbed network: nothing leaves the process. |

It imports nothing from the exam's folder and opens no exam file. VERIFIED by `harness.test.js` "the harness is its own".

- **The two hosts it allows:** `api.anthropic.com` and `api.exa.ai`, over https, with no redirects (`seams.mjs:44`). Every other request is refused and counted. A dry run allows none.
- **The keys:** `CLAUDE_API_KEY` and `EXA_API_KEY`, read by name from `C:/Users/fashr/portfolio-duel/.env.local` by the harness process, in real mode only (`runtime.mjs:23`, `offered.run.mjs:79`). No session opened that file. A key's value is taken out of every line the run prints, every file it writes and every error it throws.
- **The cap:** $8.00 over every real run together (`seams.mjs:47`). Before every send, what earlier real runs spent, plus what this run has spent, plus the largest charge the next call can make, must fit under the cap. If not, the call is not sent and the run stops. One real run at a time: a lock file in the runs' folder.
- **The worst case.** Phase 0's table said $5.40: 72 forms at the exam's own worst case of $0.075 a form. The harness's own bound is stricter and higher: if every one of the 144 model calls and 72 searches cost its largest possible charge, the run would cost $9.17, about $0.127 a form, and the cap would stop it after 62 whole forms. The expected cost is well under both, because a call's largest charge counts its whole output allowance. If the cap does stop the run, the first paragraph names every text that did not run.
- **Where it writes:** real runs only under `C:/Users/fashr/pd-measurements/offered-directions/runs`, outside the repository. A run's folder is made by the run and must not exist. Nothing is written to the live database, and no request goes to the live site: the route runs in-process on an in-memory store.
- **The run:** each of the 36 texts twice, the read and the area step, 72 forms.

### The exact commands

A dry run (made-up answers, no network, no key read), safe at any time:

```
OD_MODE=dry OD_OUT=<a new folder's name> OD_OUT_PARENT=<a scratch folder> node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config scripts/experiments/offered-directions-run/vitest.offered.config.mjs
```

The real run, only after the plan thread clears it and the founder's own typed "go":

```
OD_MODE=real OD_FOUNDER_SAID_GO=yes OD_OUT=<a new folder's name> node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config scripts/experiments/offered-directions-run/vitest.offered.config.mjs
```

A real run refuses to start without `OD_FOUNDER_SAID_GO=yes` (`run.mjs:76-77`).

### Counts for the committed record

The run's counts page is committed whole, byte for byte as the run wrote it: `docs/audits/20261224_OFFERED_DIRECTIONS_RUN_COUNTS.md`. For each text and each run it holds the route and how many companies of the game's list came back. It holds no company name and no model sentence.

| What | Count |
|---|---|
| Forms planned, and forms that ran whole | 72 and 72 |
| Reads read as a direction | 72 of 72 |
| Area steps with two or more of the game's companies proposed | 55 |
| Area steps with fewer than two | 17, in 10 texts |
| Model calls and searches sent | 144 and 72 |
| Calls not sent, and requests the guard refused | 0 and 0 |
| Spend | $2.7531 of the $8.00 cap: $2.2491 for the model, $0.5040 for the search |
| Charged for one search | $0.0070, against the assumed largest charge of $0.06 |

The run did not halt, and it gave the runs' folder's lock back.

The texts that brought back fewer than two of the game's companies in either run, by catalogue id: `prescription-medicines` (run 1, 2), `health-insurance` (run 1, 2), `banking-and-lending` (run 1, 2), `fast-food-and-coffee` (run 2), `supermarkets-and-discount-stores` (run 1, 2), `railroads-and-delivery` (run 1, 2), `nuclear-power` (run 1), `data-centers-and-cell-towers` (run 1), `warehouses-and-self-storage` (run 1, 2), `apartments-and-senior-housing` (run 1, 2).

This build does not judge the texts. The exam's owner reads the print against a key no session sees, and the founder approves any text that is reworded or swapped. The print for the exam's owner stayed in the run's folder, outside the repository. It was not pasted into the chat: by the plan thread's page of December 24, 2026, the founder uploads that file to the exam owner's thread.

A full dry run on the final code ran 72 of 72 forms, printed the $8.00 cap line first, read no key, and wrote the four pages and 72 records. Its answers are made up and say nothing about any text.

### The price check

The model the form calls is `claude-sonnet-5-5`. Its listed price, read from the vendor's own documentation on December 23, 2026, is $2 per million input tokens and $10 per million output tokens, which matches the table the form itself charges by (`api/_utils/sharedResearch/modelTurn.js:43-46`). The search's largest charge of $0.06 is ASSUMED (question 3 in section 13).

## 7. The guard diffs, whole

Rows 1, 2, 3 and 5 of the Phase 0 report's section 6. Each is a named addition and nothing is loosened. Row 4 (the scan's read door) was not added: `areas` is cut. The diff below is against `origin/main` at `3567ce189`.

```diff
diff --git a/api/_utils/dailyBars/dailyBarsImportGuard.test.js b/api/_utils/dailyBars/dailyBarsImportGuard.test.js
index 5f12fe9e2..dda40386b 100644
--- a/api/_utils/dailyBars/dailyBarsImportGuard.test.js
+++ b/api/_utils/dailyBars/dailyBarsImportGuard.test.js
@@ -74,6 +74,10 @@ const ALLOWED_OUTSIDE = new Set([
   'api/_utils/planPicture/source.js',
   'api/_utils/planPicture/reader.js',
   'api/_utils/planPicture/__fixtures__/worlds.js',
+  // Pilot build S2 (offered directions): its one door for the pure files (a window of sessions, the latest final night, the
+  // list's stocks and sectors) and its one reader (the nights' answers on splits, and the 12 funds' kept prices).
+  'api/_utils/offeredDirections/source.js',
+  'api/_utils/offeredDirections/reader.js',
 ]);
 /** The hand-run scripts: they print to the process's stdout, the library never does. */
 const SCRIPTS = ['scripts/daily-bars-probe.mjs', 'scripts/daily-bars-backfill.mjs', 'scripts/daily-bars-count.mjs'];
@@ -125,6 +129,7 @@ describe('the boundary: only this task\'s files import the library or its cron',
       `${LIB}__fixtures__/bulkFile.js`, `${LIB}facts.js`, `${LIB}factsReader.js`, `${LIB}factsRun.js`, `${LIB}file.js`, `${LIB}file.test.js`,
       `${LIB}list.test.js`, `${LIB}reader.js`, `${LIB}reader.test.js`, `${LIB}run.js`, `${LIB}run.test.js`,
       'api/_utils/factSheet/source.js',
+      'api/_utils/offeredDirections/source.js', // pilot build S2: the list's stocks, each one's sector, the funds and the list's version
       'api/_utils/setupScan/source.js',
       'api/_utils/setupScan/store.js',
       'scripts/daily-bars-backfill.mjs', 'scripts/daily-bars-count.mjs', 'scripts/daily-bars-probe.mjs', 'scripts/daily-bars-probe.test.js',
diff --git a/api/_utils/researchUniverse.boundary.test.js b/api/_utils/researchUniverse.boundary.test.js
index 413a1abb1..1f6f83a82 100644
--- a/api/_utils/researchUniverse.boundary.test.js
+++ b/api/_utils/researchUniverse.boundary.test.js
@@ -155,6 +155,7 @@ const DAILY_LIST_NAMERS = new Set([
   'api/_utils/setupScan/source.js', // beta task 5.2: the setup scan's one door to the nightly prices (each stock's sector and fund, the list's version)
   'api/_utils/factSheet/source.js', // beta task 5.3: the fact sheet's one door (what is listed, each stock's sector fund, the list's version)
   'api/_utils/setupScan/store.js', // beta task 5.2, session 3: the nightly job's list of stocks
+  'api/_utils/offeredDirections/source.js', // pilot build S2 (offered directions): its one door (the list's stocks, each one's sector, the funds, the list's version)
   'api/_utils/researchUniverse.boundary.test.js', // this file
 ]);
 const dailyListOffendersIn = (files) => files.filter((f) => (DAILY_LIST_NAMES.test(f.path) || DAILY_LIST_NAMES.test(f.text)) && !DAILY_LIST_NAMERS.has(f.path)).map((f) => f.path);
diff --git a/api/_utils/setupScan/setupScanImportGuard.test.js b/api/_utils/setupScan/setupScanImportGuard.test.js
index 4967e433d..0592f60a1 100644
--- a/api/_utils/setupScan/setupScanImportGuard.test.js
+++ b/api/_utils/setupScan/setupScanImportGuard.test.js
@@ -89,8 +89,9 @@ describe('the setup scan\'s boundary', () => {
     const stem = LIST.slice(0, -'.js'.length).toLowerCase();
     // the wake reads the list itself and says "not known" (the founder's go of 23 Dec 2026, decision B): its third reader
     // the plan page's picture asks whether the plan's stock is on it over the days it draws, and then draws nothing (pilot build S3)
+    // offered directions leave a stock on it out of the night's count of unusual moves, as the wake does (pilot build S2; the plan thread's ruling 6 of 23 Dec 2026)
     // the check on a followed plan asks it through its one door to the nightly prices (ruling 5 of 22 Dec 2026; the go of 23 Dec 2026, section 2 point 7)
-    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path).sort()).toEqual(['api/_utils/factSheet/source.js', 'api/_utils/planChecks/source.js', 'api/_utils/planPicture/source.js', 'api/_utils/planWakes/moves.js']);
+    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path).sort()).toEqual(['api/_utils/factSheet/source.js', 'api/_utils/offeredDirections/source.js', 'api/_utils/planChecks/source.js', 'api/_utils/planPicture/source.js', 'api/_utils/planWakes/moves.js']);
   });
   it('no store, network, clock, model, environment, log or timer in the product files; the store and the read door touch the database they are handed, and nothing else of these', () => {
     const banned = /firebase|firestore|getAdminDb|\bfetch\b|globalThis|https?:|\bprocess\b|import\.meta|Date\.now|new Date\s*\(\s*\)|new Date\b(?!\s*\()|(?<!new )\bDate\(|\bDate\s*\[|performance\.|Math\.random|console\.|setTimeout|setInterval|anthropic|gemini|\.collection\s*\(|\.doc\s*\(|\.batch\s*\(|\.create\s*\(|\.update\s*\(|\.runTransaction/i;
diff --git a/firestore.rules b/firestore.rules
index 45e215624..75efaf1e0 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -1558,6 +1558,19 @@ service cloud.firestore {
       allow read, write: if false;  // Admin SDK only
     }
 
+    // Pilot build S2, offered directions (build prompt of Dec 22, 2026; build
+    // record docs/audits/20261223_OFFERED_DIRECTIONS_BUILD.md):
+    // offeredDirectionNights/{night} is one market night's three offered
+    // directions, by catalogue id, with the stored facts they were chosen on.
+    // Prices and rules only: no player is named. It is written once per night
+    // by the server through the Admin SDK. SERVER-ONLY: nobody reads or writes
+    // it from a client, an admin claim included. This block equals the default
+    // deny below, so deploying it changes nothing live. Proven by
+    // test/rules/offeredDirectionsDenials.rules.mjs (npm run test:rules).
+    match /offeredDirectionNights/{night} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
     // Beta task 2.3, the player's monthly limit (session 1; build record
     // docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md): playerSpend/{uid} is one
     // player's monthly ledger, playerSpend/{uid}/ops/{opId} its reservations, and
```

Main had added lines to the same lists this week (the plan check's door). The merge kept every build's lines: the one conflict, in the list of readers of the not-trusted list, was resolved by keeping both.

New tests in the folder: `offeredDirectionsImportGuard.test.js` (who may import what, the dark section, one file takes a database, no model or clock or network, every readable line in `lines.js`, not mounted) and `mode.test.js`.

Rules: `test/rules/offeredDirectionsDenials.rules.mjs` (no client reads or writes the collection, an admin claim included) and `test/rules/offeredDirectionsStore.rules.mjs` (one night through the real function on the emulator: created once, the second request reads it).

**One list the full suite turned up, and it was not changed.** The spend ledger keeps a census of every file that may name one of its modules (`api/_utils/playerSpend/dark.test.js`). A harness test had read one constant from the ledger, to say that the harness's largest charge for a search is five times what the ledger sets aside. The census went red on the first full run. Letter 2 says any other list is a question first, so the list was left alone and the harness test stopped reading the ledger: it now pins the harness's own number, six cents (commit `5c80ea907`). The cost: "five times the ledger's number" is no longer held by a test. It is an assumption (limit 15, question 3).

No other list was touched.

## 8. Known limits

Product:

1. **The lanes' limit.** If the market were shut exactly three weekdays running (or seven), the nights on either side would stand in the same lane, and the "two stored nights tell all of it" promise would not hold across that gap. The calendar holds no such gap from January 2, 2026 through December 31, 2027: a test walks every market day it holds.
2. **A request under way as the night changes.** If nobody asked for a night all day, and one request is still choosing it in the moments after the next night became the one shown, the first night can be stored after the next night has shown its early three. An entry could then show on two nights running. It needs a night nobody opened until its last seconds. Closing it needs a check at the moment of the create.
3. **`now` must be the real time of the request.** A caller that passed an old `now` would choose an old night late. The reader takes no clock of its own, on purpose.
4. **A superset is barred.** The night before's early three are barred even when nobody asked that night before its facts came in.
5. **A deploy that changes the catalogue or the rule mid-day.** Stored nights made before it are "not understood" after it. They still bar every catalogue id they hold. What the screen shows for that night changes at the deploy.
6. **A stored document so damaged that no id can be read from it** bars nothing of its own.
7. **Slot two's share counts every listed stock of the sector** in the denominator, also a stock with too little history to be marked.
8. **Slot one's move is the price move.** Dividends are not in it.
9. **Ties on the shown number.** Two sectors that show the same distance from the market are ordered by the hash, not by hidden decimals.
10. **No index is declared.** The marked-stocks query has two equalities, which the database serves from its automatic single-field indexes. ASSUMED: it is the same query shape the price-move wake already runs; it was run on the emulator, which does not enforce indexes.
11. **Rule 11's guard misses a lone lower-case word** in a product file outside `lines.js`. It catches sentences and capitalised words.

The harness:

12. The fetch guard covers the process's `fetch`. A library that opened a socket by another way would not pass through it. The route's model client and search client both use `fetch`. ASSUMED for the rest of the route's imports.
13. The cap rests on nobody deleting, moving or editing a run's folder or ledger, and on the "go" setting being set honestly.
14. A real run that is killed leaves its lock file. It must be removed by hand: that one file, named in the error.
15. The search's largest charge ($0.06) is an assumption. It was chosen as five times what the app's own ledger sets aside for a search, and no test holds that link (section 7). A search the vendor reports above it stops the run.
16. A call the vendor refuses with a status is assumed not billed. A call that ends with no answer is charged its largest.
17. The made-up player the forms run as exists only in memory.
18. The ledger file is written whole on each change, not atomically.
19. A read that says "direction" with no area counts as not a direction.
20. A refused search's own words are dropped from the record. Its status is kept, and the word "timeout" when it was there.
21. If a vendor sent a key back inside a success answer that is not valid JSON, the runtime's error could quote up to about twenty characters around the fault, and a part of a key shorter than the whole would not be taken out. Neither vendor echoes keys. ASSUMED from the runtime's error wording.
22. If one page cannot be written, the pages written before it do not say so. The run still throws, and the entry prints the error.

## 9. For the route's owner

The mount is another chat's task, after this merges.

1. Check the invited-player gate first, as the route does for its other operations.
2. Check the switch: `offeredDirectionsIsOn()` from `api/_utils/offeredDirections/mode.js`. The function also answers `off` by itself.
3. Call:

```js
import { offeredDirectionsFor } from '../_utils/offeredDirections/reader.js';
import { offeredTextOf } from '../_utils/offeredDirections/catalogue.js';

const answer = await offeredDirectionsFor({ db, now: new Date() });
```

   - `db` is the Admin SDK's database.
   - `now` is the real time of the request. Never a stored or replayed time (limit 3).
   - Leave `night` out. It exists to read an earlier night and never builds one.
   - Hand in nothing about the player. The function takes none.
4. `offeredTextOf(id)` gives an id's text over the whole catalogue, or `null`. Use it to open a start by an id offered on an earlier night. It is pure and reads nothing.
5. Add the importing file to `IMPORTERS` in `api/_utils/offeredDirections/offeredDirectionsImportGuard.test.js:170`, with what it takes. The guard fails until it is there, on purpose.
6. The stand-in on main is `RUN_OFFERS` in `api/_utils/directionPlans/run.js:64-68`, an empty map with two readers. The mount replaces those readers.
7. The footnote is a fixed line for the screen: `UNUSUAL_MOVE_FOOTNOTE` in `lines.js:89`.
8. An error from the database is thrown on to the caller. The function never answers a guess.
9. A written limit, by the plan thread's ruling of December 24, 2026 (limit 2 in section 8). If nobody asked for a night all day, and one request is still choosing it in the moments after the next night became the one shown, that night can be stored late. An entry can then show on two nights running. The ruling: on a day nobody opened the app this harms nobody, and it stays a limit. The route has nothing to add for it. It must still pass the real time of the request as `now` (point 3).

## 10. For the screens

The answer:

```
{ night, state, offered: [{ id, text, why, whyCode }], areas, missing, version }
```

| Field | What it holds |
|---|---|
| `night` | The market night answered for, as `YYYY-MM-DD`, or `null`. |
| `state` | One of the states below. |
| `offered` | Up to three. `id` is the catalogue id. `text` is the direction's words. `why` is the reason line, or `null`. `whyCode` is `sector_move`, `unusual_moves` or `null`. |
| `areas` | Always `[]` in this build. |
| `missing` | Codes that name what was not in. `areas` is always there in this build. |
| `version` | `offered-directions/1`. |

| `state` | Meaning | What to show |
|---|---|---|
| `off` | The switch is off. Nothing was read. | Nothing. |
| `chosen` | The night's facts were in. The three are stored. | The three, each with its line where it has one. |
| `facts_not_in` | The night's facts are not in yet. Rotation only. Nothing is stored. | The three, with no line. Do not say "nothing found". |
| `stored_not_understood` | A stored night this code cannot read. Rotation only. | The three, with no line. |
| `not_chosen` | A night named after it passed, with nothing stored. What it showed. | The three, with no line. |
| `no_night` | No market night could be named. | Nothing. |

`missing` codes: `areas`, `calendar`, `night_not_complete`, `facts_not_computed`, `market_move`, `sector_moves`, `sector_moves_some_not_known`, `no_sector_apart`, `sector_move_no_entry`, `unusual_moves_unreadable`, `unusual_moves_below_floor`, `unusual_moves_only_slot_one`, `unusual_moves_no_entry`, `stored_night`, `night_passed`, `night_not_reached` (`model.js:61`).

Every line a player can read is in section 5. Show the footnote wherever an entry's `whyCode` is `unusual_moves`. The offers can change once in a day: from the rotation's three to the chosen three, when the night's facts come in.

## 11. For short plans

`areas` (setups by sector) is not built. The answer's `areas` is always `[]`, and `missing` always names `areas`. No file of this folder queries a scan collection. The scan's owner adds "cases of a night" to the scan's read door when the build that needs `areas` is written (letter 2, ruling 7). That build then also adds the two guard lines this build did not add.

## 12. Proof

| Check | Result |
|---|---|
| The folder's tests | 7 files, 206 rows, all passing, on Linux and on Windows. |
| The harness's tests | 3 files, 122 rows, all passing, on Linux and on Windows. |
| Planted bugs, one at a time | 425 bugs were planted, one at a time, and all 425 were caught. None crashed. 418 were caught by the rows as they stood. 4 survived, and each got a row (tests only). 3 were planted in the rules file, on the emulator. Two more are controls that change nothing: both survived, as they should. Details in the review record. |
| The full suite, once, in WSL (Node 20, `TZ=UTC`, 8 workers) | Yes, with one note. On the final code (`5c80ea907`): 54,255 rows passed, 1 failed and 231 were skipped, in 2,041 files. The one red row belongs to another feature (`api/_utils/gemmaClient.test.js`, a file this build does not touch). It is a known timing flake under eight workers, and alone on Linux it passed three times out of three. The first full run, one commit earlier, had one red of this build's own, since fixed (section 7). |
| The rules tests on the emulator, in WSL | 65 files, 1,097 rows passed, exit 0. This build's two files hold 12 of them. |
| The lint gate | Exit 0, no output. |
| The build, main against the head, in WSL | No. The site built on Linux from `origin/main` (`3567ce189`) and from this branch (`5c80ea907`) is identical, byte for byte: 129 files each. |
| Again on Linux at `4adcdcea0` (the four new rows): both folders, the three older guard tests, the ledger's census, the lint gate | 14 files, 425 rows passed. Lint gate exit 0. |
| A full dry run of the harness, on `5c80ea907` | 72 of 72 forms, exit 0, no key read, no request sent. |

On this Windows PC one row of the nightly prices' own import guard fails in this worktree for a line-ending reason (the file under test is checked out with Windows line endings). It is not a row of this build, and it passes on Linux. VERIFIED: the same file passed on Linux in the full suite, 30 rows of 30, and the planted-bug run compares every result with a control run, so that row counts for nothing there.

## 13. Questions for the plan thread

1. **The harness, to read before the run.** Is it clear to run? The files are in section 6.
2. **The worst case.** Phase 0 said $5.40. The call-by-call bound is $9.17, and the $8 cap would stop a run that really cost its largest on every call after 62 of 72 forms. I expect a real run far below both. Keep the cap at $8, as ruled?
3. **The search's largest charge.** $0.06 a search is my assumption. A search reported above it stops the run. Is that the right number?
4. **The lanes (section 4, point 9).** This is more than the letters asked for. It is what makes "none that was offered on the market night before" exact when a night shows two sets. Keep it?
5. **The `night` argument only reads (section 4, point 10).** Letter 1 names the argument and does not say what it may do. Keep it read-only?
6. **Limit 2 (a request under way as the night changes).** Accept it as a limit, or close it before the mount with a check at the create?
7. **Review shape.** The review followed letter 2's shape (one fresh reviewer, a second on the fixes, then narrow reads on each later fix round), not the multi-lens pass of `docs/BUILD_RULES.md`. Is that accepted for this build?

### The plan thread's answers (December 24, 2026)

| Question | Answer |
|---|---|
| 1. Is the harness clear to run? | Yes, as it stood at `3b9c47563`. |
| 2. The cap, with $9.17 beside $5.40 | Keep $8.00. If the cap stops the run, stop and report, and start no second run without the plan thread's word. |
| 3. Six cents as a search's largest charge | Keep. A search reported above six cents stops the run, and that is the right behaviour. |
| 4. The four lanes in the rotation | Keep. |
| 5. The `night` argument only reads | Keep. |
| 6. A night stored late just as the next takes over | A written limit. It is said in the notes for the route's owner (section 9, point 9). |
| 7. The review followed letter 2's shape | Accepted. The last two commits (the ledger fix and the four test rows) need no further read. |
