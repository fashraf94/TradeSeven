# The bench's nightly save: build report

**Build prompt:** "the bench's nightly save", 4 December 2026. Built after the founder's "go" of 5 December, which came with four changes.

**Branch:** `claude/bench-nightly-save`, cut from `origin/main` at `7aef303f`.
- `git fetch origin` ran first and again before the push. `origin/main` was still `7aef303f`.
- The tree was clean apart from this build's new files.

**Commits:** `b8cd5df3` (the build), `2d8a9d28` (the search window pinned), `ac2accd6` (the key reading pinned, and the run record), `ef1d949e` (this report), `17afe0af` (test runs no longer count as a running experiment: the founder's answer to Q-1), plus this report's update.

## Verdict

| Question | Answer |
|---|---|
| Built as the prompt asked? | Yes. One script saves each weekday night into `C:\Users\fashr\ft-bench`. It saves the night's numbers, results timing, the picked names and their raw Exa results, and later `outcome.json` ten sessions on. |
| New files only? | Yes. Five files under `scripts/bench/nightly-save/`, plus this report. No existing file was edited, and no guard or census test went red. |
| Model calls, production writes, production reads? | None, none, none. The stock list comes from code. |
| The founder's four changes? | All four are in (see "The four changes"). The timer is registered in Phase 4, after the merge. |
| Tests? | 25 rows, with fakes for every network call. All 60 mutants were killed, each by the row meant for it. The lint gate is clean. |
| Q-1 (does a test run count as a running experiment)? | Ruled 5 December: no. Built in `17afe0af`, with its own row, and checked for real (see "Question ruled"). |
| Full suite (Linux, 8 workers, UTC)? | Green on the exact code being pushed (`17afe0af`): exit 0, **1,775 test files passed, 16 skipped**, 43,224 tests passed. The bench's file ran 25 of 25. |
| First real night? | Friday 4 December, saved 5 December, one day late (the founder chose "run today"). 143 price requests and 1 calendar request were made. No name was picked, so no search ran and the cost was **$0**. The file holds its hash. |
| Review needed (BUILD_RULES §2)? | No. With this report the branch is 6 files and 1,470 lines; the threshold is 10 files or 1,500 lines. |

## What was built

Each weekday evening the script does the following.

1. **Checks that it may run.** It stops, and says why in `LATEST.md`, if:
   - the market is open;
   - the night's bar is not final (the close plus 120 minutes);
   - another run of the save holds the lock;
   - another experiment is running (a test run of one does not count);
   - the process list cannot be read.

   When it stops it sends no request.
2. **Names the night.** The night is the last completed session on the calendar of record. The run also catches up nights missed in the last 5 sessions, but never one before the first saved night. A saved night is never fetched again, and its file is never written again.
3. **Fetches the bars.** One series per symbol: the 131 Ideas names, SPY and the 11 sector funds, 143 requests in all (cap 200). SPY goes first, alone. If SPY has no bar for the night, nothing else is sent.
4. **Builds one row per stock, SPY and fund, from bars dated on or before the night only.** Each row holds:
   - the close, with adjusted and raw kept apart;
   - the move;
   - the volume and its 20-session average, tonight left out;
   - the move's rank and the volume's rank among the last 250.
5. **Reads the results calendar.** One request covers the prior session and the night. A listed company is marked if it reported after the prior close, before this open, or after this close.
6. **Picks names.** A name is picked when any of these holds:
   - its move is among its 5 largest of the last 250;
   - its volume is at least 3 times its average;
   - it reported in the window.

   Picks are ordered by how unusual the move is, at most 15. A quiet night picks none and searches nothing.
7. **Searches.** Each pick gets two Exa searches, windowed from 00:00 Eastern on the prior session to 23:59:59.999 Eastern on the night:
   - a "why did it move" query, or for a name picked only for a report after tonight's close, a results query;
   - a plain news query.

   Every result is saved exactly as returned. An undated result is kept and marked. Each search records its exact body, its time and its cost.
8. **Keeps to the caps.** At most 30 searches and $0.50 per night. If the first search's cost projects the night past $0.50, text extracts are dropped for that night and the file says so. Only if that is still not enough do the least unusual names lose their searches.
9. **Writes the night file once.** It writes `nights/<date>/inputs.json`, schema `ft.bench-night.v1`, with a SHA-256 over its content. Its run record holds:
   - the commit, the branch, and whether the bench files ran exactly as committed;
   - the Node and script versions;
   - the request counts and the cost.

   Ten sessions later it writes `nights/<date>/outcome.json`: the closes of every stock, SPY and fund. It is never written early, and never inside `inputs.json`.
10. **Rewrites `LATEST.md` in plain words.** It holds:
    - tonight's market and results;
    - the picks and why each was picked;
    - the searches and their cost;
    - the month's cost;
    - the next outcome due.

**Commands**
- `node scripts/bench/nightly-save/run.mjs`: the run.
- `--dry`: a made-up market in a temporary folder. It sends nothing, reads no key, and prints what it would save.
- `--verify`: re-checks every saved file's hash.
- `--out <folder>`, or the `FT_BENCH_DIR` setting: chooses the bench folder. A folder inside a git working tree is refused.

## The four changes (founder, 5 December)

| Change | Where | Test row |
|---|---|---|
| 1. A name picked only for a report after tonight's close gets a results query ("Broadcom Inc (AVGO) earnings results December 7, 2026"). Its news query is unchanged. | `night.mjs` `onlyAfterClose`, `searchPlanOf` | "change 1: …" |
| 2. Past $0.50, text goes first and the file says so. Then the least unusual names lose their searches. | `night.mjs` `namesThatFit`; `sources.mjs` `runSearches` | "change 2: …" (two rows) |
| 3. The timer fires at 7:30 pm and 10:00 pm Central, and the second run is a retry. A saved night writes no night file. | Phase 4 (Task Scheduler); `run.mjs` (a saved night means nothing to do) | "never overwrites: …" |
| 4. Phase 4 needs main and a fast-forward pull that touches no modified file, not a clean tree. | Phase 4 | (no code) |

## The first night

| | |
|---|---|
| Night | Friday 4 December 2026 (prior session Thursday 3 December) |
| Saved | Saturday 5 December, 6:14 pm Central: `capture: late`, `daysLate: 1` |
| Waited first | About 6 minutes, while another session's test run of the base-cards experiment finished. That code stepped aside for any running experiment, tests included. After the founder's answer to Q-1, a test run like that one no longer counts. |
| Price requests | 143 of the 200 cap. All 143 returned rows; none failed. |
| Rows | 131 of 131 stocks, SPY and 11 funds, all dated 4 December, each from 250 moves |
| Market | SPY −1.50% (its 27th-largest move of the last 250). XLK −3.76%, XLV +1.57%, XLRE +1.07%, XLP +1.00%. |
| Results | The calendar returned 63 rows for 3–4 December; none was one of the 131 names. |
| Picks | None. The closest moves ranked 6th, just outside the top 5. The highest volume was 1.87 times its average, under 3. |
| Searches, cost | 0 searches, **$0** |
| File | `nights/2026-12-04/inputs.json`, 60,029 bytes, SHA-256 `459803040c65…`. `--verify`: 1 of 1 files hold their hash. |

**Why no results row is plausible:** of the companies that usually report in early December, only AVGO, ORCL, COST and ADBE are on the list, and they report in the second week. The ones reporting around 3–4 December (CRWD, SNOW, LULU, DG and others) are not on the list. This is plausible, not proven: the night file keeps only the listed names' rows.

## Every first setting

| Setting | Value | Where (`night.mjs` `SETTINGS` unless named) |
|---|---|---|
| Move rank, volume rank | among the stock's last 250 sessions, tonight included | `lookbackMoves` |
| Picked by move | rank 5 or better by size | `topMoves` |
| Picked by volume | at least 3 times the 20-session average, tonight left out | `volumeMultiple`, `volumeAvgSessions` |
| Picked by results | after the prior close, before this open, after this close. A report with no time is kept but never picks. | `resultsOf` |
| Most picks | 15, most unusual move first (rank, then size, then symbol) | `maxPicks` |
| Searches | 2 per name; at most 30 and $0.50 per night saved | `capSearches`, `capUsd` |
| Search body | type auto, 10 results, highlights; text up to 1,000 characters unless dropped | `numResults`, `textChars` |
| Search window | 00:00 Eastern on the prior session to 23:59:59.999 Eastern on the night | `windowOf` |
| Price requests | at most 200 per run (143 used) | `capPriceRequests` |
| Bars fetched | from 400 calendar days before the earliest night (about 275 sessions) | `historyDays` |
| Bar final | not before the night's close plus 120 minutes | `settleMinutes` |
| Catch-up | up to 5 sessions back, never before the first saved night | `catchUpSessions` |
| Outcome | the night's close and the next 10 sessions' | `outcomeSessions` |
| Search timeout | 60 s, one attempt | `searchTimeoutMs` |
| Bench folder | `C:\Users\fashr\ft-bench`, or `--out`, or `FT_BENCH_DIR` | `store.mjs` |
| Timer | weekdays, 7:30 pm and 10:00 pm Central | Phase 4 |

## Every existing function called (none of these files was edited)

| Function | Where | Used for |
|---|---|---|
| `getSessionForDate` | `src/utils/marketCalendar.js:117`, through `api/_utils/marketSchedule.js` | sessions, closes, the prior session |
| `etWallClockToMs` | `src/utils/marketCalendar.js:87` | the search window, in Eastern time |
| `nextSessionDateOf` | `api/_utils/huddle/records.js:64` | the ten sessions after a night |
| `expectedCompletedSession` | `api/_utils/setupEvaluator/dailyBarsAdapter.js:91` | which night the run saves (in place of `sessionAt.js`, which trips the setupEvidence import guard) |
| `attachAdjustedClose` | `api/_utils/setupEvaluator/dailyBarsAdapter.js:116` | the adjusted close beside the raw one |
| `mapDailyRows`, `toEtParts` | `api/_utils/marketDataCache.js:317, 1082` | reading the vendor's bars; today's Eastern date |
| `CANDIDATE_UNIVERSE`, `isUniverseStock` | `api/_utils/mandateCandidateUniverse.js:80`, `api/_utils/practiceField/symbols.js:33` | the 131 names |
| `PRACTICE_FIELD_FUNDS`, `…_BROAD_MARKET`, `…_BENCHMARK_SYMBOL` | `src/data/practiceFieldFunds.js:34, 29, 32` | SPY and the 11 sector funds |
| `companyOf` | `scripts/experiments/exa-decisions-trial/trial.mjs:56` | company names in the queries |
| `canonicalContentHash` | `api/_utils/canonicalHash.js:42` | each file's SHA-256 |
| `fetchSeries`, `insideMarketHours` | `scripts/experiments/observation-first-paper-test/bars.mjs:37, 25` | the bars (see below) |
| `fetchDailyPayload` | `api/_utils/eodhdDailyWindow.js:34`, called by `fetchSeries` | the EODHD request |
| `fetchTodaysEarnings`, `parseEarningsRows` | `api/_utils/huddle/sharedLayer.js:47`, `api/_utils/evidence/earnings.js:60` | results timing |
| `queryExa` | `api/helpers/exaClient.js:21` | the Exa request |
| `tappedFetch`, `RESERVE_USD`, `EXA_SEARCH_URL`, `MAIN_CHECKOUT` | `scripts/experiments/exa-decisions-trial/trial.mjs:157, 25, 19, 21` | each search's caps, its leak scan, and its exact request and response text |
| `parsedOf` | `scripts/experiments/exa-decisions-trial/counts.mjs:30` | reading each response |
| `hostOf` | `api/_utils/exaCatalystFetch.js:47` | each result's site |
| `parseEnv` | Node's built-in `node:util` | the two keys (see the limits) |
| Test only: `importSpecifiersOf`, `opaqueImportsOf`, `resolveImport`, `writeVerbGrep` | `api/_utils/filmRoom/__fixtures__/jsSource.js:145, 150, 195`; `scripts/experiments/directions-paper-test/lib.mjs:49` | the import check |

What `fetchSeries` enforces for the bars:
- the cap is checked before any request;
- no request is made in market hours;
- each request is logged before it is sent;
- one attempt per symbol;
- a lock.

## Every limit found

1. **The calendar of record ends in 2027.** From 2 January 2028 every run will skip and say so. An outcome for a late-2027 night cannot come due; `LATEST.md` notes it.
2. **A Saturday report is not seen.** The calendar is asked for the prior session and the night only (Berkshire is the usual case).
3. **Adjusted closes on a late capture are as of the capture day.** A later split or dividend changes the vendor's adjusted series. Raw closes are kept beside them.
4. **The Exa path has not run for real yet.** The first night had no picks. The search path, the text price and change 2 have run only against fakes. The only measured price is $0.007 per search with highlights (the Exa trial); the price with text is not yet measured. The first night with a pick will show it in `LATEST.md`.
5. **The dollar cap can be passed by one search's excess, and only one way.** While a search is open, the cap holds back the dearest cost seen so far that night. So it is passed only when a search costs more than every search before it, and then by at most that search's excess.
6. **The bench loads Firebase without starting it.** `marketDataCache.js` imports `firebase-admin/app` and `/firestore` when it loads. No app is ever started; a row checks this after a whole run.
7. **Company names pull in the knowledge base's data.** `companyOf` reaches the KB's JSON files through this chain: `trial.mjs` → `sharedResearch/companies.js` → `session.js` → `method.js` → `kb/loader.js` → `kb/packages/index.js`. It is a data load, not a model client.
8. **The "another experiment is running" check reads the Windows process list.** It has run for real, with planted processes:
   - it finds backslash, forward-slash and absolute paths, and not the bench itself;
   - it misses a script started from inside its own folder (`node run.mjs`), and anything run in WSL or on another machine;
   - it ignores a *test run* of an experiment (vitest, or a `.test` or `.spec` file), as the founder ruled on Q-1, because such a run fetches nothing. The first night's blocker named its `.test.js` file, so it is now ignored;
   - a test run started through `npx vitest` or `npm run` with only an experiment's folder (no test file named) still counts, because the wrapper's command line names neither vitest's folder nor a test file. That run skips, and the 10 pm run retries;
   - if the list cannot be read, the run skips (the 10 pm run retries).
9. **The keys are read with Node's own `parseEnv`, not the experiments' (`lib.mjs`).** The Phase 0 plan named `lib.mjs`, but it loads the agent config. On the real `.env.local` both give the same two keys (checked by printing yes/no answers only). A row covers a CRLF file with a comment and quotes.
10. **The timer runs whatever is on disk in the shared main checkout.** The run record keeps the commit, the branch, and whether the bench files are exactly as committed. A change by another session to a non-bench file the bench imports is not recorded.
11. **`work/<run>/requests.json` builds up.** About 16 KB per run that fetches, about 4 MB a year. The fetched series are deleted after each run.
12. **Only the last 5 sessions are caught up.** A night missed for longer is lost.
13. **If SPY's bar is not out at 7:30 pm**, the run skips and the 10:00 pm run retries.
14. **The stock list comes from code only:** no pricing filter and no held names (accepted at the go).
15. **The library starts on Friday 4 December, saved late.** Catch-up never reaches before it (accepted: "run today").

## Tests

- **Rows.** 25 rows in `nightlySave.test.js`, with fakes for bars, the calendar and Exa. They cover the prompt's list:
  - a planted future bar never reaches the file;
  - `outcome.json` only after ten sessions, and never inside `inputs.json`;
  - a quiet night writes a file with no picks and no search;
  - the caps stop at 30 searches and at $0.50, including a price that rises after the first search;
  - no overwrite;
  - a late capture is marked late;
  - a git-tree folder is refused;
  - the import check, which walks every import with the repo's parser and finds no model client, no package but the read cache's Firebase, and no write verb; planted imports and writes are caught.

  They also cover:
  - both changes;
  - the exact window and body;
  - the ranks, the 20-session average, and raw against adjusted closes;
  - catch-up and its floor;
  - `--verify` finding a changed file;
  - the lock;
  - the running-experiment skip, and the process check (an experiment script counts; a test run of one, and this run, do not);
  - SPY with no bar;
  - market hours;
  - the keys;
  - the arguments.
- **Mutation battery.** 60 mutants (48, then 6 for `ac2accd6`, then 6 for `17afe0af`), each applied to the committed file, run, and restored from HEAD. All 60 were killed, each by the row meant for it. None was broken or failed to load, and the tree was clean after.
- **Full suite.** In WSL, in a private worktree at `17afe0af`, with the install matching the lockfile (`6d01297094c2`), Node 20.20.2, `TZ=UTC`, `--maxWorkers=8`, under the shared suite lock. Exit 0; **Test Files 1,775 passed, 16 skipped (1,791)**; 655 s. The bench's file was collected and ran 25 of 25. Earlier runs at `2d8a9d28` and `ac2accd6` were also green.
- **Also:** the lint gate (`eslint . --config eslint.gate.config.js --max-warnings 0`) is clean at `17afe0af`. `--dry` runs clean there and removes its temporary folder.

## Requests made by this build

- **Production:** no reads and no writes.
- **Vendors, the first night only:** 143 EODHD daily-bar requests and 1 EODHD calendar request. No Exa request, $0.
- **Tests and `--dry`:** fakes only.

## Question ruled

**Q-1. Should a test run count as "another experiment running"?** On the first night the save waited for another session's `candidates.test.js` run, which fetches nothing.

**Ruled 5 December: no** ("ignore tests"). Built in `17afe0af`, in `store.mjs` only:
- A node process under `scripts/experiments/` no longer counts when its command line runs vitest, or a `.test` or `.spec` file.
- An experiment's own scripts still count, and this run never does.
- One new row covers it. Six mutants were each killed by that row: test runs counted again; any "test" in the line ignored; vitest not recognised; `.test` and `.spec` not recognised; this run counted; the experiments folder not required.
- **Checked for real**, on the Windows process list, with planted idle processes:
  - an experiment script, with backslashes or forward slashes, was listed;
  - a vitest run of an experiment's test, a bare `.test.js` file and the bench itself were not;
  - the one other process listed was a real run of an experiment script by another session (`base-cards-v0-2-candidates/run.mjs`). It was left alone.

No question is open.

## Phase 4 (after the merge)

**Before registering:** check that the main checkout is on main and that a fast-forward pull would touch no modified file, then pull. The other session's files are left exactly as they are. If the pull cannot be done that way, stop and say so.

**The task:** one Windows Task Scheduler task, "FT bench nightly save".
- Triggers: weekdays at 7:30 pm and 10:00 pm local time (the PC runs on Central).
- Action: `node scripts\bench\nightly-save\run.mjs`, appended to `C:\Users\fashr\ft-bench\task.log`.
- Working folder: `C:\Users\fashr\portfolio-duel`.
- It starts when available, runs on battery, stops after 30 minutes, and never runs twice at once.

**Then:** run it once through the task, to show that a repeat run writes no night file.

**To turn it off:** `Disable-ScheduledTask -TaskName "FT bench nightly save"`.
