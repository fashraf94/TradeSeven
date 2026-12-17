# Phase 0 report: nightly prices and risk facts for the whole list (beta task 5.1)

**Date:** Wed 16 Dec 2026, about 8:30 PM Central. **Status:** Phase 0 done. **STOP:** waiting for the founder's "go" and rulings Q-1 to Q-13.

**Session opening (rule 1, BUILD_RULES §2 and §3).**
- `git fetch origin` ran first.
- The session is on its worktree branch `claude/gallant-gates-807cb3` at `6d0d9822d`, which equals `origin/main`. That is later than `f5afa46e`: it includes #1190 and #1191.
- The tree is clean.
- `claude/nightly-bars` does not exist yet. It is cut from `main` only after the go, as the prompt says.

**What Phase 0 did and did not do.**
- Nothing was written to the repo.
- No vendor call and no database read were made.
- One local file was read: an ignored output file that another worktree saved on 10 Dec (the research exam's market snapshot), used as evidence under Q1 and Q9. It was read only.

**Markers.**
- **VERIFIED** means I read that code at that line in this session.
- **ASSUMED** means the repo does not prove it. Each one says what would settle it.

---

## 1. Verdict table: one row per question

| # | Question | Short answer |
|---|---|---|
| 1 | The download today | The rankings job makes one whole-market download each weekday at 5:00 AM CST. It does not name a date, so it gets the last completed session, and it keeps only the closes of the 228. **The dated form works:** the research exam used it on 10 Dec and got closes for 2,455 of the 2,469. The splits form is never used in the repo (ASSUMED to exist). The cost of 100 calls a download is ASSUMED and has never been measured. The code assumes a plan of 100,000 calls a day. |
| 2 | The list of record | 228 game stocks plus 2,241 directory companies make **2,469**, with no overlap. Each stock's sector id is its sector fund's symbol (XLK and so on). The 11 funds are in `rankingConfig.js`. SPY, QQQ, IWM and RSP are already listed in `intraday/universe.js`, together with DIA. 17 share classes are spelled with a dash in both lists (BRK-B). |
| 3 | What exists for bars | **Nothing keeps daily bars for the wider list.** The row mapper and the setup's bar adapter can be called as they are. The rankings job's price history, the evidence sweep's store and the game jobs are not reused and not touched. |
| 4 | The store | **Both shapes.** "The day's file" keeps the 2,485 rows on our lists (about 270 KB), not the whole US file, which runs to several MB against a 1 MiB document limit (Q-13). Each stock gets one document of bars per year (about 28 KB). Facts are one document per stock per night. That is about 4,960 writes a night. |
| 5 | The nightly job | Its own cron, Tuesday to Saturday at 4:15 AM and 5:15 AM CST. It asks the vendor **for the session by date**, and the calendar decides holidays. A night is written once and never fetched twice. Each run looks back five sessions and repairs a missing night. It stops itself before the 300-second limit. |
| 6 | The risk facts | Five facts: the daily swing (the existing average-true-range code, on raw prices) with a rank across the whole list; tonight's move against the prior 120 days; the worst three overnight drops in 120 sessions; the 20-session average dollar volume, with provisional tiers; and the sector fund's bar. Complete facts need 122 sessions. |
| 7 | Splits | **The existing split check cannot see a split in bars kept night by night.** It needs a second source. That choice is founder question Q-2. |
| 8 | The backfill | 241 completed sessions so far (2 Jan to 16 Dec), one download each, about **24,100 calls** at 100 each (ASSUMED). Run on a weekend, or in batches spread across days, by a hand-run script that can stop and resume. |
| 9 | The morning count | Written by the job to the night's document and printed by a small read-only script. It gives the bars tonight, the complete facts, and the rest counted by reason. |
| 10 | The write list and overlap | 4 new collections, 4 explicit deny blocks with a denials test, and 1 new cron (47 to 48, two test pins and BUILD_RULES §6). It also needs a listing in the boundary test and in the flag guard. `claude/plan-file-store` is already merged. `claude/event-record` does not exist anywhere yet. **The shared registry files cannot be avoided.** |
| 11 | Going live | A code switch in its own flag module, the house pattern. Turning it on is a one-commit flip pull request. Crons do not run on preview deploys. The steps are in section 5. |
| 12 | Size | Two sessions, split after run stop 1: session 1 builds the store, the bars job, the reader, the switch, the rules and the cron; session 2 builds the facts, the count and the backfill. Each session crosses the 10-file review threshold, so each needs the full adversarial review. |

## 2. Vendor calls at each run stop (section 4)

| Run stop | As the prompt wrote it | What I add or propose |
|---|---|---|
| 1, one night, read only | **1 download**, about 100 calls (ASSUMED). Nothing written. | **Recommended (Q-3): also one dated download for 2 Jan 2026** (about 100 calls). It shows whether a past day's adjusted close comes back re-adjusted, which decides whether the backfill can find its own splits (next row). Two reads of the vendor's usage counter (`/api/user`), one before and one after, to measure the real cost. A past session measured this call at 0 calls. It returns account name and email, which are never printed. Optional: one splits download (cost unknown, ASSUMED 100). **With the recommendation: about 200 calls** (ASSUMED). |
| 2, the backfill | One download per completed session from 2 Jan to the last completed session before the run. That is 241 as of tonight, plus one for each session until it runs, about **24,100 to 24,500 calls** (ASSUMED 100 each). | **It depends on the 2 Jan check.** If a past day comes back re-adjusted, the existing split check works across the backfill and nothing is added. If it comes back with adjusted close equal to close, the backfill cannot see its own splits either and needs the split source for past days too: up to 241 more downloads (about 24,100 calls, ASSUMED), or one lookup per stock (2,469 lookups, cost unknown). **So run stop 2 is about 24,100 calls, or up to about 48,200.** |

---

## 3. Founder questions: rulings needed before "go"

**Q-1. Rule 3 conflicts with the research list's boundary test.**
- The job must read the 2,469. That means naming `researchUniverse.js` or `researchDirectory.js`.
- `api/_utils/researchUniverse.boundary.test.js:50-83` fails any file that names either one unless that file is on its `ALLOWED` list. VERIFIED.
- Rule 3 says the boundary tests "pass unchanged", so the two cannot both hold.
- Every earlier build added its readers to `ALLOWED` in their own commit, with a header paragraph (lines 16-39). VERIFIED.
- **This listing is a bigger step than the earlier ones.** The test's header says the boundary exists so that no "scheduled job" can reach the list (`:3-5`). VERIFIED. Every earlier listing was a route or a hand-run script, each behind its own switch. This job would be the first scheduled reader of the list.
- **Recommendation:** list exactly these, in one commit, with a header paragraph:
  - the new list module and its test;
  - the backfill script and its test;
  - the count script, if it names the list.
- The other route would be to go through an already-listed module such as `sharedResearch/sessionUniverse.js`. That passes the test's name scan but defeats its purpose, so I would not do it.

**Q-2. A second source for splits in nightly bars (details under Q7).** Options:
- **(a) Recommended:** one bulk splits download each night (`eod-bulk-last-day/US?type=splits&date=…`). It is ASSUMED to exist and its cost is unknown. Run stop 1 confirms both.
- **(b)** A per-stock split lookup, made only when a stock's open jumps sharply against its prior close.
- **(c) Not offered:** guessing a split from the price jump alone, which rule 7 forbids.
- For the backfill days, my recommendation needs no extra calls, but only if a past day comes back re-adjusted. Then the existing ratio check works across files fetched in one sitting. That is ASSUMED; the 2 Jan download at run stop 1 settles it (Q-3, section 2).

**Q-3. Run stop 1's scope.**
- As written: one download (about 100 calls, ASSUMED).
- **Recommended:** add the dated download for 2 Jan 2026 (about 200 calls in all). The backfill's cost and its split handling depend on what it shows (section 2).
- Optional: one splits download as well (up to about 300 calls in all).
- Either way, the two usage-counter reads.

**Q-4. The fact windows.** These are provisional, for Astra to rule:
- swing: 14 true ranges (15 bars), as the game uses;
- unusual move: tonight against the prior **120** days, not counting tonight. "About 59 of 60" then means larger than 118 of the 120, which is larger than the third-largest of them. This needs 122 bars;
- overnight drops: the worst 3 of the last **120** sessions;
- dollar volume: 20 sessions;
- liquidity tiers: named constants, marked provisional. My proposal: at or above $250M a day "deep", at or above $50M "liquid", at or above $10M "thin", below that "very thin".

**Q-5. The formula for the list-wide swing rank.**
- The game's rank is a formula written inline in the index job (`compute-index-intelligence.js:1278-1283`). It is not exported, and rule 11 forbids copying it.
- The exported helper `rankingHelpers.percentileRank` (`:32-41`) is a different formula. It returns 50 when it has one value or none (`:33`), which is a default number.
- **Recommendation:** use `percentileRank` with a guard: fewer than 2 values means the rank is missing.

**Q-6. Facts for backfilled nights.**
- All 241 nights: about 595,000 fact documents.
- **Recommended:** only the last 20 backfilled nights, about 49,000 documents, each marked as a later reconstruction. That covers run stop 2's four nights. Earlier nights keep their bars only.

**Q-7. Market funds.**
- **Recommended:** the four you named, SPY, QQQ, IWM and RSP, taken from the existing list in `intraday/universe.js:14` and filtered in the one place.
- Option: keep DIA too. It is on that list and costs nothing extra in the same download.

**Q-8. The cron count goes from 47 to 48.**
- It moves two test pins: `api/agent/research.dark.test.js:141` and `api/cron/agent-evaluate.measuredFollowup.test.js:191`.
- It also makes the budget line in BUILD_RULES §6 stale (`docs/BUILD_RULES.md:78`, "47/100"). That file changes only in founder-cited pull requests.
- May this pull request carry the §6 line, citing this prompt?

**Q-9. The allowlist.**
- Every write the protected-store scan cannot resolve goes on `compositionProtectedStoresAllowlist.json` with a reason.
- A write the scan resolves to a plain, unprotected collection name cannot be listed: an entry with no matching site fails as stale (`compositionProtectedStores.scan.test.js:84-86`). VERIFIED.
- Is it acceptable to name those writes in both reports instead?

**Q-10. The backfill script writes to production while the switch is off.**
- The switch gates the cron.
- The script is gated by its own `--go` and your go at run stop 2.
- Confirm.

**Q-11. What counts as a "difference" (rule 6).**
- A difference is measured on the raw open, high, low, close and volume.
- The vendor rewrites a past day's adjusted close after every dividend or split. Such a change is recorded on its own line, as expected, and is the split and dividend signal.
- Confirm.

**Q-12. Credentials at the two run stops (rule 10).**
- Run stop 1 needs the vendor key in the process.
- Run stop 2 also needs a Firebase admin credential. With Q-6's recommendation it makes about 82,000 writes to production (about 52,000 documents) from this machine.
- The exam's rule for this was "if that needs a production credential, stop and ask" (`fetchMarketSnapshot.mjs:4-5`). VERIFIED.
- The house way for a hand-run script is the project's `.env.local`, loaded by `scripts/loadLocalEnv.js`, then `getFirebaseAdmin()` (`scripts/research-stock.mjs:238-244`). VERIFIED. That file is shared with production jobs.
- Either way, no key value is printed, logged or committed.
- Which do you want: that `.env.local`, or a key you put in the process yourself for each run stop?

**Q-13. Keeping only our rows of the day's file changes your stated default.**
- Your default was "the day's file kept whole as the record of what was fetched".
- The whole US file is ASSUMED to be about 45,000 to 50,000 rows and a few MB. One database document holds at most 1 MiB. Run stop 1 measures the real size.
- **Recommended:** keep the 2,485 rows on our lists exactly as fetched, plus the whole file's row count, byte size and SHA-256, so the file that was fetched is still identified.
- Alternative 1: the whole file, split across about 5 to 8 chunk documents a night (about 1,500 to 2,000 documents a year).
- Alternative 2: the whole file kept outside the database, in file storage. Nothing under `api/` uses file storage today (grep), so that is new ground.

---

## 4. Answers in detail

### Q1. The download today

**The call.**
- `api/cron/compute-rankings.js:1092-1094`: `GET /eod-bulk-last-day/US?api_token=…&fmt=json`, with no date. VERIFIED.
- Its schedule is `0 11 * * 1-5` (`vercel.json:69-70`): **5:00 AM CST / 6:00 AM CDT, Monday to Friday**, so Monday's run reads Friday's file. VERIFIED.
- The handler has no trading-day check (`compute-rankings.js:1041-1099`). VERIFIED.

**What it keeps.**
- It reads only `code` (or `symbol`, with any `.US` removed) and `close` (`:199-200`, `:362-363`). VERIFIED.
- For the 228 it stores the close in `priceHistory/{sectorId}`, up to 200 days (`:187-330`), and the current price on the rankings (`:357-371`). VERIFIED.
- Nothing else in the file is kept.

**The fields of one row.**
- The code reads `code`, `close` and, in the exam's script, `date` (`scripts/experiments/agent-evals/e2-research-exam/fetchMarketSnapshot.mjs:74-77`). VERIFIED.
- The vendor's documented row is `code, exchange_short_name, date, open, high, low, close, adjusted_close, volume`. That is **ASSUMED**: `docs/audits/20260918_PHASE0_INTRADAY_ADDENDA.md:220` records it as ASSUMED, and no real row is saved anywhere in the repo.
- Run stop 1 settles it.

**A date (for past days).**
- Used in code at `fetchMarketSnapshot.mjs:71` (`?date=`) and tested at `formExam.test.js:604`. VERIFIED.
- **It worked against the vendor.** The exam's saved snapshot was fetched 10 Dec at 6:45 PM CST for the session of 9 Dec. It holds dated closes for 2,455 of the 2,469. This is a local measurement from an ignored output file in another worktree, not code.

**A type for splits.** **ASSUMED** (vendor documentation). Nothing in the repo uses `type=splits` (grep found nothing). VERIFIED.

**The cost of one download.**
- The census table gives it a weight of 100 (`docs/audits/20261007_EODHD_CALL_CENSUS.md:99`). That row's anchor, `:1489`, is stale; the call is at `:1092` today.
- The same census lists bulk billing among its unknowns (`:840`).
- The addenda says "100 units per request regardless of `symbols`" (`:220`), marked ASSUMED.
- **Never measured.** Run stop 1 can measure it with the usage counter.

**The daily limit the code assumes.**
- 100,000 calls a day (census `:14`, `:528`).
- A past session measured 100,000 plus 500 extra on 26 Nov. That is a session note, not repo; ASSUMED for today.
- The census put the weekday floor at about 31,700 calls with no battles and about 86,000 with seven battles (`:15`, `:861`). Those figures are from 7 Oct and are stale.
- The setup sweep has its own cap of 400 requests a session (`setupEvidenceSweep/constants.js:58`). VERIFIED.

### Q2. The list of record

**The game list.** `STOCK_UNIVERSE` (`api/_utils/rankingConfig.js:18-87`), with `ALL_TICKERS` at `:381`: **228**. VERIFIED by import.

**The directory.**
- `api/_utils/researchDirectory.js` holds **2,241** entries, generated 26 Nov 2026. Each entry is `[name, house sector id, industry]` (header `:9-10`, `:23`). VERIFIED.

**Together.**
- **2,469**, with no overlap. VERIFIED by import.
- The test `researchDirectory.test.js:73-88` pins that no game stock, fund or index symbol is in the directory.

**No exported list of 2,469 exists.**
- `researchUniverse.js` exports `has`, `isResearchStock`, `researchSectorOf`, `researchNameOf` and the count (`:31-57`). VERIFIED.
- The union is put together the way `fetchMarketSnapshot.mjs:46` does it.

**Sector id.**
- `researchSectorOf` (`researchUniverse.js:42-45`): a game stock takes `TICKER_TO_SECTOR` (`rankingConfig.js:453`, built from `STOCK_UNIVERSE`); a directory stock takes its entry's second field. VERIFIED.
- That second field is the screener's own sector words (Morningstar-style) mapped to a house id, so it can differ from GICS (header `:19`).
- **The id is the sector fund's symbol** (XLK … XLC, `rankingConfig.js:19-85`). VERIFIED.

**The 11 sector funds.** `SECTOR_ETFS`, `rankingConfig.js:384`. VERIFIED.

**Market funds.**
- `api/_utils/intraday/universe.js:14` exports SPY, QQQ, DIA, IWM, RSP, pinned against `compute-index-intelligence.js:80-86`. VERIFIED.
- `api/_utils/indexRegistry.js` holds SPY, QQQ, DIA, IWM, without RSP. VERIFIED.
- None of the funds is on the 2,469. VERIFIED.

**Spelling.**
- Our lists spell all 17 share classes with a dash: BRK-B, AGM-A, AKO-A, AKO-B, BF-A, BF-B, BH-A, BIO-B, CIG-C, GEF-B, HEI-A, MKC-V, MOG-A, MOG-B, TAP-A, UHAL-B, WSO-B. VERIFIED.
- Requests to the vendor use the dash too (`marketDataCache.js:90-94`, `formatEODHDSymbol`; `compute-rankings.js:120`, `:169`). VERIFIED.
- The spelling of `code` in a bulk row is **ASSUMED** to be the dash without `.US`. The rankings job defends against both forms (`:199-203`). The exam maps a dot to a dash (`:47`), so its 2,455 cannot tell which form the vendor used.
- The 9 Dec file lacked AGM-A and BIO-B among its 14 gaps. That could be spelling or no trade; run stop 1 settles it.

**The one place for the symbol map (rule 9).**
- `houseSpelling` (`scripts/build-research-directory.mjs:153`) cannot be imported: the boundary test fails any importer of the generator.
- The exam's `ourSymbolOf` (`:47`) is not exported.
- So the map from the vendor's code to ours is one new function. It sits beside the existing map from ours to the vendor's, `formatEODHDSymbol`, which is called, not copied.
- New file and helper names stay clear of the `researchMeasures` and `stockMeasures` stems the censuses scan for.

### Q3. What exists for bars today

| What | Can a wider reader call it as it is? | Notes (VERIFIED unless marked) |
|---|---|---|
| `marketDataCache.js` `fetchDailyOHLCV` (`:356`) | No: one call per stock (2,469 calls). Its cache serves the agents. Not touched. | 90 calendar days (`DAILY_WINDOW_CALENDAR_DAYS`, `:261`). Cached as `marketDataCache/{SYM}_daily` for 4 h (`:35`). |
| `marketDataCache.js` `mapDailyRows` (`:317-347`) | **Yes.** Pure. It can shape stored bars for the adapter, if bulk rows use the same field names (ASSUMED). | Its `close` takes the adjusted close first (`:322`); `rawClose` is raw. It drops a row with a non-finite close, high or low. |
| `eodhdDailyWindow.js` `fetchDailyPayload` (`:34`) | Yes, but one call per stock. Only useful later, for a newly added stock's history. | One stock over a date range; returns the payload unexamined. |
| `setupEvaluator/dailyBarsAdapter.js` `buildDailyEvidence` (`:139`), `attachAdjustedClose` (`:116`) | **Yes**, for 5.2, over this reader's rows. Never edited (rule 3). | Newest first; `minBars` is the caller's (`:141`), and the window is cut to it (`:196`). **The 55 belongs to the evaluator** (`thresholds.js:84`, `MIN_COMPLETED_BARS`), not to the adapter. |
| The evidence sweep's snapshots (`setupEvidence` store) | No: the 228 only, with an import guard (`setupEvidenceImportGuard.test.js`). Not touched. | Each request reaches back 130 calendar days (`setupEvidence/acquire.js:43`). |
| `priceHistory/{sectorId}` (rankings) | No: closes only, the 228 only, dated by the run day. Not touched. | `compute-rankings.js:187-330` |
| `compute-index-intelligence` | No bars are kept. | Fetches about a year of `/eod/` for the 228 each run and keeps only scores (`:144-147`). |

### Q4. The store

Firestore's limits are 1 MiB per document and about 40,000 index entries per document; a document should be written about once a second at most. These are vendor figures, ASSUMED. The repo uses the 1 MiB line at `compute-index-intelligence.js:1557`. VERIFIED.

**(a) One document per day: `dailyBarFiles/{session}`.**
- It holds the rows of the 2,485 symbols (2,469 stocks, 11 sector funds, 5 market funds) exactly as fetched, kept as one JSON text field. A map field per symbol would be indexed by default, about 17,000 entries.
- It also holds:
  - the fetch time and the source;
  - the request without its key;
  - the file's total row count, byte size and SHA-256;
  - the list's size and version;
  - the symbols the file lacked.
- Size: about 2,485 × 110 bytes, roughly **270 KB**.
- **The whole US file does not fit.** It is ASSUMED to be about 45,000 to 50,000 rows and a few MB. My proposal keeps our rows and the file's hash, and not the other rows (Q-13).
- One write a night.

**(b) One document per stock per year: `dailyBars/{symbol}_{yyyy}`.**
- A map from date to `{open, high, low, close, adjustedClose, volume, fetchedAt, source}`.
- About 252 × 110 bytes, roughly **28 KB a year**. Full depth is kept, with no cap.
- 2,485 writes a night.
- It is derived only from (a), so it cannot disagree with what was fetched.

**Facts: `dailyRiskFacts/{session}_{symbol}`.**
- About 1 to 1.5 KB each, 2,469 writes a night, each created once.
- One document holding a whole night's facts would be about 3 MB, over the limit.

**The night: `dailyBarNights/{session}`.** Its status, the morning count, the differences and the splits. One or two writes.

**Totals.**
- **About 4,960 writes a night.** At list price (ASSUMED), about $0.01 a night.
- The job computes the whole list's facts from the last 122 day documents (122 reads, about 33 MB). Reading the 2,485 stock documents instead would be about 70 MB.

**Reads for each consumer.**
- The fact sheet (5.3) and the room below a stop (5.4): one or two stock documents (this year and last).
- The setup scan over the whole list (5.2): 55 day documents, not 2,469 stock documents.
- The market and sector record (5.5): the 16 fund documents.

**Verdict: both.**
- (a) alone makes one stock's history cost 121 or more reads.
- (b) alone makes a whole-list scan cost 2,469 reads, and loses the record of what was fetched together.
- Both are written by the same job.

### Q5. The nightly job

**Its own cron.**
- BUILD_RULES §6 prefers branching inside an existing handler, but rule 3 rules out the rankings job and the sweep.
- Proposed path: `/api/cron/daily-bars`. No `setup-evidence` spelling: `setupEvidenceImportGuard.test.js:146-153` fails on one.
- Schedule: `15 10,11 * * 2-6` UTC. That is **4:15 AM and 5:15 AM CST (5:15 AM and 6:15 AM CDT), Tuesday to Saturday**, about 11 hours after the close.
- That the file is final by then is ASSUMED: the repo does not record when the vendor finishes the file. Asking by date means an early or late run can never stamp the wrong day.
- Rows dated anything other than the session are counted as stale and not kept as that night's bar.

**The calendar decides.**
- The target is the latest session whose close has passed (`getSessionForDate` and `getPreviousSessionDate`, `src/utils/marketCalendar.js:117`, `:151`). VERIFIED.
- **Holiday:** the target is already written, so there is no request.
- **Half day:** a session (`isTradingDay` true, early close; 27 Nov and 24 Dec 2026, 26 Nov 2027; `:38-41`, `:60-62`, `:129-133`). VERIFIED.
- **2028 onward:** the calendar holds only 2026 and 2027 (`:69`). The job then answers `calendar_missing` and makes no request; it never guesses. The calendar needs 2028 before January 2028.

**A second run the same night changes nothing.**
- A complete night means no request and no write.
- The day document is made with a create-once write, so a rerun never downloads again.
- A run that crashed resumes from the saved day document.

**The time limit.**
- 300 seconds, the most any function in the repo uses (`setup-evidence-sweep.js:22`). VERIFIED.
- A deadline guard stops starting new work near 240 seconds and marks the night partial. The 5:15 run finishes it.

**A failed night.**
- It is seen in the night's status, in a one-line log, and in the morning count.
- Every run looks back five sessions and fills any missing night, oldest first, at most two downloads a run.

**Switch off.** The job answers `{ skipped: true }` before it takes a database handle or makes a request, as `setup-evidence-sweep.js:32` does. VERIFIED.

**Its own download.** Agreed. The rankings job is not touched.

### Q6. The risk facts

**What exists for the 228.**
- **`calculateATR`** (`api/_utils/technicalCalculations.js:285-322`) takes the simple mean of the last 14 true ranges. It returns the value to 4 decimals, the percent to 2 decimals, and a label. VERIFIED.
- It returns a percent of **0** when the price is zero or below (`:310`). That is a default number, so our code checks the price first and calls it only on a positive raw close.
- **The game's swing rank** is written inline in `compute-index-intelligence.js:1274-1283`. VERIFIED.
  - It ranks the 228 stocks with at least 50 bars (`:899-901`) and a finite ATR percent.
  - It uses the adjusted close first, from `mapDailyRows` (`marketDataCache.js:322`).
  - It is stored as `atrPercentile` on `indexIntelligence/stockRankings` (`:1401`), and as `techRaw.atrPercent` (`:1413`) and `stockTechnicalScores/{sym}.atrPercent` (`:1106`, `:1245`).
  - A stock without one gets 0.5 (`:1365`).
- It is not exported. Rule 11 therefore covers `calculateATR` only, and the rank formula is Q-5.

**Proposed facts (all on raw prices, FD-P3-2, `setupEvaluator/thresholds.js:68`):**

| Fact | How | Window | A short or broken history gets |
|---|---|---|---|
| Daily swing | `calculateATR` on raw high, low and close, then ATR ÷ close | 15 bars (14 true ranges) | Missing, `too_few_sessions` {required, available} |
| List rank of the swing | Across tonight's whole list with a finite swing; stored only in our facts, never in the game's records | Tonight | Missing when fewer than 2 values |
| Tonight's move | Close ÷ prior close − 1, and that move ÷ the swing | 2 bars | Missing, `too_few_sessions` |
| Unusual move (Astra's stage 3) | How many of the prior 120 days' moves (by size) were smaller, the window size, and the line (the third-largest move of the 120: beating it means beating 118) | 122 bars (tonight, plus 120 prior moves, each needing its own prior close) | Missing, `too_few_sessions` |
| Worst overnight drops | Open ÷ prior close − 1: the worst 3 with dates, and the 120 sessions held | 121 bars | Missing, `too_few_sessions`. 2 Jan 2026 has no prior close (`getPreviousSessionDate('2026-01-02')` is null), so that gap is missing by rule. |
| 20-session dollar volume | Mean of raw close × volume, tonight included | 20 bars | Missing when any volume is unusable under the shared policy (`setupEvaluator/volumePolicy.js:22-28`: null, zero, negative or non-finite), with the dates listed. This is the setup's own rule (`thresholds.js:72`); no shorter average is taken. |
| Liquidity tier | From the dollar volume. The code has no cutoffs (grep found none), so named constants are marked provisional. | Same | Missing with the dollar volume |
| Sector fund | The stock's sector id is the fund symbol; the fund's bar and move tonight. The fund's full history is in the store under its own symbol. | Tonight | `no_bar_tonight` when the fund is missing |

**Rules every fact follows.**
- Each fact records its window: first date, last date and session count.
- A missing night inside a window makes the fact `gap_in_window` {dates}. A gap is never bridged.
- A split inside a window makes it `split_in_window` {date}.
- A stock with no bar tonight gets `no_bar_tonight` for every fact, never yesterday's values.
- **Complete facts need 122 sessions.** Volume in the opening minutes is not in the nightly file and waits.

**A warning about gaps.**
- One missing night inside a window blanks that stock's 120-session facts until the window moves past it, about six months.
- On 9 Dec, 14 of the list had no dated close, and some were ordinary listed names (AES, TECH).
- If the missing names change from night to night rather than staying the same few, the complete-facts count will wear down over time.
- So run stop 1 compares that night's missing names with the 9 Dec 14, and run stop 2 reports the gaps per stock.
- If gaps prove common, one remedy is a one-stock request for each missing name (one call each), stored under its own source. That would need your ruling and is not built now.

### Q7. Splits and restated days

**The existing check.**
- `dailyBarsAdapter.js:220-257` compares the ratio of adjusted close to raw close day over day. A step above 10% trips it, using exact decimals. VERIFIED.
- It works when one fetch carries the vendor's back-adjustment across the whole window, as one `/eod/` request does.

**Why that fails for bars kept night by night.**
- A row in a last-day file is fetched before anything has happened after its day, so its adjusted close should equal its raw close. ASSUMED. Run stop 1 checks it by counting rows where `adjusted_close ≠ close`.
- The ratio then stays near 1 every night, and **a 2-for-1 split never trips the check**.
- The raw swing and the overnight-drop facts would then read a split as a 50% crash, which rule 7 forbids.
- That is why Q-2 is needed.

**Within the backfill.** Every file is fetched in one sitting, so a past day's adjusted close should share one basis (ASSUMED; the optional dated download in Q-3 checks it). The existing check then works there, and the backfill calls it as it is.

**When a split happens.**
- The store keeps both days' bars as fetched, raw.
- The night records the split (date, ratio, source).
- Facts whose window holds the split date are missing (`split_in_window`) until the window moves past it. We never re-adjust prices ourselves.

**Restated days.**
- The day document is never rewritten.
- A later fetch of the same day (backfill overlap or a repair) is compared with it.
- A raw difference is recorded and counted. An adjusted-close-only difference is recorded apart as expected (Q-11).

### Q8. The backfill

**How many downloads.**
- **241 completed sessions** from 2 Jan to 16 Dec 2026, counted on the calendar of record, with the half day of 27 Nov included. VERIFIED.
- Add one download for each session until it runs.

**What it costs.**
- About **24,100 calls** (ASSUMED 100 each).
- Against 100,000 a day and a weekday floor near 31,700 (stale figure), run it on a **Saturday or Sunday** (the census puts a Sunday near 650 calls, `:861`).
- Or run it in batches of about 30 sessions (about 3,000 calls) across evenings.

**How long.** ASSUMED 3 to 10 seconds a download, so 15 to 40 minutes plus writes. Run stop 1 measures one.

**How it runs.**
- A script, `scripts/daily-bars-backfill.mjs`.
- Run by hand at run stop 2 only, and only with `--go`. Its parser accepts only known arguments and refuses anything else before it reads any credential.
- It works in batches of 20 sessions and resumes by skipping nights whose day document exists.
- It writes the same documents as the nightly job. Each stock's yearly document is written once per batch, not once per night (about 30,000 writes in all).
- It never reaches before 2026.

### Q9. The morning count

**What the job writes on `dailyBarNights/{session}`.**
- The list's size (2,469) and version.
- How many stocks have tonight's bar, and how many have complete facts.
- The rest, counted by reason:
  - `not_in_file`;
  - `stale_date` (the row's date is not the session's; the exam's test fixture plants exactly such a row, `formExam.test.js:597-599`);
  - `unusable_price`;
  - `too_few_sessions`;
  - `gap_in_window`;
  - `split_in_window`;
  - `unusable_volume`.
- The 16 fund bars.
- The differences, raw apart from adjusted-only.
- The file's row count and the fetch time.

**The script.** `scripts/daily-bars-count.mjs [session]` is read-only. It prints that count and the status of the last five nights.

**Precedent.**
- The 9 Dec file had dated closes for 2,455 of the 2,469 (a local measurement).
- The 14 without one: AES, AGM-A, AUPH, BIO-B, BIPC, BKH, BNT, BOW, DSGR, DV, HZO, PCRX, TECH, VAL.

### Q10. The write list and the overlap

**New write sites, all in one library module, called by the cron and the backfill script.**
1. The day document, created once.
2. The stock's yearly document, extended.
3. The facts document, created once.
4. The night document: its status and count.

**The allowlist.**
- Each site the scan cannot resolve gets its key and a human-review note, `_notes_daily_bars`, on the pattern of `compositionProtectedStoresAllowlist.json:680-682` and `:880-883`.
- Plainly resolved sites are covered by Q-9.
- The scan file joins the targeted test runs, because it fails only in the full suite (a lesson from past builds).

**The rules.**
- Four explicit deny blocks, placed before the default deny (`firestore.rules:1658`).
- A denials test, `test/rules/dailyBarsDenials.rules.mjs`, on the pattern of `ideaPlansDenials.rules.mjs`: a positive control, then the owner, another user, an admin claim and no sign-in, all denied.

**The cron.**
- One entry in `vercel.json` (47 to 48).
- The two count pins (Q-8) and BUILD_RULES §6 change with it.

**The other registries.**
- `researchUniverse.boundary.test.js` `ALLOWED` (Q-1).
- `src/config/flagPinGuard.test.js` `FLAG_SOURCE_MODULES` (`:45`) and `DARK_BY_DESIGN` (`:77`), for the new flag module.

**The overlap.**
- `claude/plan-file-store` merged as #1191. That merge is this HEAD, `6d0d9822`, so it no longer runs beside this task.
- `claude/event-record` is **not on origin and not local** (VERIFIED by `ls-remote` and the branch list), so it cannot be checked.
- The shared registries above (`vercel.json`, `firestore.rules`, the allowlist JSON, `flagPinGuard.test.js`, the two cron pins, BUILD_RULES §6, the boundary test) are touched by any build that adds a store or a cron. If the event record adds either, those files will conflict as text: additions only, and simple to resolve.
- So "shares no file" cannot hold for them. No code file is shared.

### Q11. Going live

**The switch.**
- `DAILY_BARS_ENABLED = false` in its own flag module, `src/config/dailyBarsFlags.js`, read when the job runs. This is the sweep's pattern (`src/config/setupEvidenceSweepFlags.js:1-32`, `setupEvidenceSweep/gate.js:11-16`). VERIFIED.
- It is not a line in `featureFlags.js`, which would change the bytes of the app's entry file.
- It is not an environment variable, which the house does not use for this and which a reviewer cannot see.

**Crons do not run on preview deploys** (BUILD_RULES §6).

**Steps after the merge, in order:**
1. Merge the dark pull request and deploy. The cron answers "skipped".
2. Deploy `firestore.rules` as before. The new blocks are explicit denials; the default rule already denies, so this changes nothing in effect.
3. Close any gap between the backfill's last night and the switch-on. Up to five sessions fill themselves through the job's look-back. A longer gap needs one more hand run of the backfill script, which needs your go.
4. A flip pull request: set `DAILY_BARS_ENABLED` to true and move its pin and its `DARK_BY_DESIGN` entry, all in one commit (BUILD_RULES §2). Merge and deploy.
5. The next weekday morning, the job runs at 4:15 AM CST. At about 6 AM Central, run `node scripts/daily-bars-count.mjs` (read only). Look for:
   - bars tonight at about 2,455 or more;
   - the complete-facts count and the reasons;
   - raw differences at 0;
   - the night's status "complete";
   - the job's log line in Vercel.

**Rollback:** revert the flip commit.

### Q12. Size

**Two sessions, split after run stop 1.**
- **Session 1:**
  - the symbol map and the list module;
  - the store library (day document, stock documents, night document) and the bar reader;
  - the job with its switch, bars only;
  - the rules and the denials test;
  - the cron and its pins, the boundary and flag-guard listings, the allowlist;
  - tests and planted bugs, the review, the full suite;
  - run stop 1 and a push.
- **Session 2:**
  - the risk facts and the facts reader;
  - the morning count and its script;
  - the backfill script;
  - tests and planted bugs, the review, the full suite;
  - run stop 2, the pull request and the final report.

Each session crosses the 10-file threshold, so each needs the full review: several independent lenses, a refute pass, `vite build`, mutation checks and a `docs/audits/` record.

---

## 5. Found outside this task: reported for separate tasking, not fixed

1. **The rankings job stamps its closes with the run's own date, not the session's date** (`compute-rankings.js:189`, `:288-291`).
   - On the morning after a holiday it appends the same closes again under a new date.
   - The comment at `:1199-1200` calls the run's date the "ET trading date". At 11:00 UTC the UTC date does equal the ET date, but that date is the run's, one session after the bars it stamps.
   - The census already recorded the stamp (`20261007_EODHD_CALL_CENSUS.md:758`).
   - Not touched (rule 3).
2. **Two places fill a default number.** `calculateATR` gives a percent of 0 for a non-positive price (`technicalCalculations.js:310`), and the game's swing rank gives 0.5 when the swing is missing (`compute-index-intelligence.js:1365`). This task guards against both and changes neither.
3. **A stale census anchor.** The census row for the whole-market download points at `compute-rankings.js:1489`; the call is at `:1092` today.

**STOP.** Nothing is built and nothing is fetched until your "go" and the rulings on Q-1 to Q-13.
