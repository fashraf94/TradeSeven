# Beta task 5.2, setups across the whole list: session 4's build record (the Diversifier's pattern, card 5)

Date: Wednesday 23 Dec 2026, US Central (the file carries the date the prompt gave it). Branch `claude/setup-scan-diversifier`, cut
from main at `88e7d8da7` (the merge of pull request 1215). Built under the plan thread's prompt "Task 5.2, session 4" of 22 Dec
2026; its rules 1 to 9 are called R1 to R9 here. The review of this build is `20261224_SETUP_SCAN_SESSION4_REVIEW.md`.

$0: no model call, no vendor call, no read or write of the live database, no request to the live site, no deploy of rules or
indexes. The job's switch is as it is on main: off. Pull request 1217, a draft on this date, turns it on (section 7a).

## 1. The verdict first

| Check | Result |
|---|---|
| Built | Yes: the family `dv1`, one more entry in the register. The job catches it up from 21 Dec 2026 by itself |
| Store, Firestore rules, the job's handler, its schedule | **Not changed.** No new index exemption: `dv1`'s rows and cases have the field names `tf1`'s have |
| Fenced files, the market calendar | None edited, none called anew |
| **`tf1` is untouched** | **VERIFIED.** Its five practice nights are byte for byte main's (12,345 rows, 898 cases, live and catch-up). So is its whole 2026 year: 599,967 rows, the same three hashes session 2 recorded |
| **Parity with the count's card 5,** the game's 228 stocks | **992 of the count's 1,002 fires, stock by stock and night by night.** The other 10 are on stocks with a stock split inside the window, which the scan refuses to judge and the count restates. All 300 differences have that one cause; none is unexplained. Every level of the 992 is the same number |
| The same over the whole list (not asked for) | 9,693 of 9,728 fires. All 1,796 differences are stored splits; none is unexplained. Made with a scratch script that calls the same functions; the runner in the repository compares the 228 |
| The 2026 rows for the archetype's exam | Written: `run-diversifier/rows.ndjson`, 2,621,322,210 bytes, SHA-256 `9f8370aa3603d4d95aba89e54c22102caaee856464a95ce640d7a2f75b86abcc` (section 5) |
| How often, the game's stocks | A median of **4 setups a night** (0 to 31); 1 a night that counts as independent |
| The job with two families | **4.6 to 5.2 s** for one night (one family: 2.5 s), **21 to 22 s** for a catch-up of five (one family: 9 to 10 s), on this computer. Highest memory 879 MB and 1,338 to 1,513 MB, the practice's own copy of the database included (section 6) |
| Sameness | The same night twice, and with the stocks in three different orders, gives the same bytes (`dv1.run.test.js:92`, on the made-up market). The whole 2026 run, made twice, too |
| Held-back dates (R8) | No outcome of any setup found after 20 Aug 2026 was computed, printed or stored |
| Planted bugs | 64 planted one at a time, **64 caught** |
| Reviews | Four fresh reviewers in two rounds. **No blocker.** One thing that should be fixed, and it is |
| The full suite (Linux, Node 20, UTC, 8 workers) | **Green,** once, on the final code (`906336443`): 1,938 files passed and 16 skipped; 49,667 tests passed and 231 skipped |
| The emulator suite (`npm run test:rules`) | **Green,** on the same commit: 61 files, 1,066 tests. The scan's own seven run both families |
| Lint, and the app's build | Both exit 0, on the same commit |
| **Not checked** | Anything on the live database or on Vercel. The time and memory there are not known |

## 2. The pattern, as built

"The first close back above the 50-day average, by a stock that is ahead of its sector fund." The rules are in `api/_utils/setupScan/dv1.js`.

| Part | As built | Where the arithmetic comes from |
|---|---|---|
| Check 1, `close_above_average` | today's close > today's 50-day average | the evaluator's `computeTfFacts`, called on the adapter's window |
| Check 2, `prior_close_at_or_under_average` | yesterday's close <= yesterday's 50-day average | the same function, on the window without today |
| Check 3, `ahead_of_sector_fund` | the change of the stock-to-fund ratio over 20 sessions, today included, > 0 | new. The closes 20 sessions apart are multiplied across in exact decimals, never divided |
| Stop | today's average less one 14-day range | new, exact decimals (`levels.js`, `averageLevelsFor`) |
| Target | the high of the 20 sessions before today, when above today's close; else none, and `levels.targetWhy` says `prior_high_not_above_close` | the evaluator's own prior high |
| Time limit | ten sessions | the scan's own schedule |
| History | 51 completed sessions of the stock, 21 closes of its fund (today and the 20 before) | the adapter |

**Judged, and nothing yet: four kinds,** in `row.failed`. A reader can tell them from the three checks alone:

| `row.failed` | Check 1 | Check 2 | Check 3 | In words |
|---|---|---|---|---|
| `below_average` | false | either | true | under the average (or exactly at it), and ahead of its sector |
| `below_average_lagging` | false | either | false | under the average (or exactly at it), and behind |
| `already_above` | true | false | either | above it yesterday too, whatever the third check says |
| `lagging_sector` | true | true | false | the first close above it today, but behind its sector |

`row.failedChecks` lists every check that does not hold, not only the one that names the kind.

**Not judged is never nothing found.** `row.answer` is `not_judged` and `row.why` names it:

- **The stock's own window:** the same names `tf1` uses. `insufficient_history`, `missing_bar`, `basis_discontinuity` (a stored split of a tenth or more),
  `split_in_window`, `split_unverified`, `splits_unknown`, `not_trusted`.
- **The fund's closes:** `fund_not_held`, or `fund_` and the same names (`fund_missing_bar`, `fund_split_in_window`, and so on). `row.whyDetail.fund` names the fund.
  The stock's own numbers are good then and stay on the row; the fund's are empty, with the reason.
- The fund's closes are needed for every row, not only for a setup: without them it cannot be said which of the four kinds a stock is.

## 3. Each rule, as built

| Rule | As built |
|---|---|
| R1, one more entry | `families.js`: `{ family: 'dv1', firstNight, … }`. Store, rules, handler and schedule have no change. The index test now runs both families and names no new field |
| R2, `tf1` untouched | Section 4 |
| R3, never copy a rule | Called: the averages, the range, the prior high (`computeTfFacts`); the window, the splits and the "not trusted" days (the adapter and `gate.js`, for the stock and the fund alike); the sector fund; the fill check; the walk; independence; the stop band. New: three checks and two levels |
| R4, every number by a fixed name | `row.readings`, twelve names beginning `dv1/` (section 7); each check with its two numbers in `row.entry.checks` |
| R5, not judged by name | Section 2 |
| R6, the first night | `DV1_FIRST_NIGHT` is `TF1_FIRST_NIGHT`, 21 Dec 2026. `outcomes: true`: its cases are followed as `tf1`'s |
| R7, exact at a tie | A close at its average is not above it. Yesterday's close at its average is "at or under". An unchanged ratio is not ahead: 97.40 against 53.57, from 94 against 51.70, is exactly unchanged, and every way of dividing it in floating point says it rose. A high at the close is no target |
| R8, the held-back dates | The fence of session 1 stands and is unchanged. The year's rows were planned with outcomes off; the outcome stage was handed setups through 20 Aug only. No case found after that has a fill check, a "followed" or an ending in the file |
| R9, the intraday variant | Not built. **A later candidate:** card 5's variant in the count (`5v`), which asks the same of a price inside the day |

**What was changed in the shared code, and why.** A family's differences are one object, its rules (`row.js`, `TF1` and `DV1`): how to
judge, which checks failed, the levels, the readings, the versions. Everything else is one path for both.

- `row.js`, `night.js`: take the family's rules; `tf1`'s when none is said.
- `gate.js`: the first three of its four steps are now a function of their own, so that a fund's window goes through the same ones.
- `rows.js`: the adapter call takes the number of sessions, so that a window of 51 or 21 is asked for the same way as 55.
- `levels.js`: the second rule, `first-close-above-levels/v0.1`. A case's stop is worked out by the rule its own levels name.
- `ending.js`: follows a case of either rule. `night.js` still refuses a case whose levels are not its own family's.

## 4. `tf1` is untouched: the proof

The same five practice nights as session 3's (14 to 18 Dec), over the whole list, on an in-memory copy of the saved prices. Main's code first, then this
branch's with both families in the register. SHA-256 of what was stored, in the order it was written:

| | Rows (12,345) | Cases (898) |
|---|---|---|
| Five live mornings, main and branch | `5462cab8f29641bec6e4547e38d551232d6fd984cad168714527f76f03b8cdfb` | `d7f6ff233a8990ee07f8736088b23df0c2850257fdd1e2388b37a91d32ce075d` |
| One catch-up run, main and branch | `c726f05e14e5d4b869435c28d4920b999777d7d955c024158c4a430c81faf895` | `8e47f8f27320ee3a85d57372bc4d2ab78f292884898f25bbeba92986ef1e78df` |

And the whole measurement of session 2, run again on this branch into a scratch folder with session 2's own time stamp. All three files are the ones it recorded:

| File | Bytes | SHA-256, then and now |
|---|---|---|
| rows | 3,625,072,230 | `fb79197dba16e0bd7b874797e38489830001c9304d313237b412d48f5bd65f70` |
| briefs | 258,245,575 | `234dc13c37cae449bb6a09632f1dd6271c7f391dcf56571645d12683f1f90f8f` |
| cases | 114,359,800 | `dda5da095cb6b030cc3a3e21ce6e38cb840ba20a548e78ebbdc8892c6d264796` |

## 5. Parity, the rows and the counts

**The run.** `node scripts/experiments/setup-scan-2026/run.mjs --family=dv1`, on the saved prices, read only. It writes
`<home>/pd-measurements/setup-scan-2026/run-diversifier/`, outside the repository, and never touches the first family's `run/`:

| File | Bytes | SHA-256 |
|---|---|---|
| `rows.ndjson`: 2,469 stocks × 243 nights = 599,967 rows | 2,621,322,210 | `9f8370aa3603d4d95aba89e54c22102caaee856464a95ce640d7a2f75b86abcc` |
| `briefs.ndjson`: a line a row, for counting | 234,387,203 | `6e0f76b21d172f74eeed2c817e29f0ba0878ea11def1f2acd76cd739081f97aa` |
| `cases.ndjson` | 17,541,394 | `654dd9ed86793fcc18c71ccb080dcfc39f18f6f7d80981c2b19d307aad3f7cf7` |

`manifest.json` and `diversifier.json` (the counts below) are beside them. The run was made twice, on two commits of this branch: apart from the time stamp every row file is the same (SHA-256 `c5af58ef…` of both,
the stamp taken out), and every count is.

**Parity.** The count's own functions are called on the same prices, for each of the 228 stocks on each night (`source.mjs`, `cardFiveOn`). First the count
must give its own record again, or the run stops: 43,900 readable stock-nights, 1,002 fires, a median of 4. It does.

| | The scan: found | The scan: nothing yet | The scan: not judged |
|---|---|---|---|
| **The count: found** | **992** | 0 | 10 |
| **The count: nothing** | 0 | 42,608 | 290 |
| **The count: could not read** | 0 | 0 | 11,504 |

**All 300 differences have one cause: a stored split inside the 51-session window.** The count restates the older prices across it. The scan works on the raw prices and refuses, for `dv1` as for `tf1`.
The split was looked for on the stock's own document, not taken from the row's word.

| Stock | The split's date | Nights not judged | Fires among them |
|---|---|---|---|
| BKNG | 6 Apr | 50 | 3 |
| FDX | 1 Jun | 50 | 2 |
| KLAC | 12 Jun | 50 | 0 |
| DD | 24 Jun | 50 | 2 |
| CRWD | 2 Jul | 50 | 2 |
| CTVA | 1 Oct | 50 | 1 |

For the 992 found by both, the stop, the target, and whether the reward is at least the risk and the stop inside the band are the same in every one. A reviewer worked the three checks out again from the raw closes, with a program of their own, for all 55,404 stock-nights: no mismatch.

**The counts (frequency only).** 193 of the 243 nights can be judged; the first 50 of the year have too little history.

| | The game's 228 | The whole list, 2,469 |
|---|---|---|
| Stock-nights judged | 43,600 | 465,994 |
| **Setups** | **992** | 9,693 |
| **A night: median (range)** | **4 (0 to 31)** | 42 (3 to 304) |
| Independent, and a night: median (range) | 299; 1 (0 to 9) | 2,652; 12 (0 to 97) |
| Levels in order (a target above the close) | 780 (79%) | 7,411 (76%) |
| Reward at least the risk | 364 (37%) | 3,234 (33%) |
| Stop inside today's band (3% to 8%) | 652 (66%) | 6,371 (66%) |
| … too tight / too wide | 246 / 94 | 1,229 / 2,093 |
| Reward at least the risk, and the stop inside the band | 236 (24%) | 2,230 (23%) |

Against the count's own table for the 228 (786 in order, 367 with the reward at least the risk, 660 inside the band), the gaps of 6, 3 and 8 are the ten fires on split stocks.

| Judged, nothing yet | The game's 228 | The whole list |
|---|---|---|
| `already_above` | 20,086 (47%) | 215,438 (47%) |
| `below_average_lagging` | 16,464 (39%) | 183,838 (40%) |
| `below_average` | 5,299 (12%) | 49,329 (11%) |
| `lagging_sector` | 759 (2%) | 7,696 (2%) |

| Not judged | The game's 228 | The whole list |
|---|---|---|
| `insufficient_history` | 11,400 | 123,493 |
| `missing_bar` | 0 | 8,298 |
| `basis_discontinuity` | 300 | 1,754 |
| `not_trusted` | 104 | 196 |
| `split_unverified` | 0 | 190 |
| `split_in_window` | 0 | 42 |

No row was refused for its fund: no sector fund had a split, a gap or a listed date in 2026.

**The endings, setups found through 20 Aug only,** by the runner's own stage and its own counter. The whole list, for the 1,448 that count as independent, then for all 5,676:

| | Independent | All |
|---|---|---|
| Followed (passed the checks at the close and the next morning) | 1,183 | 1,423 |
| Ended at the stop | 437 | 526 |
| Ended at the time limit | 746 | 897 |
| Sessions held to a stop: median (range) | 3 (0 to 9) | 3 (0 to 9) |
| Sessions held to the time limit | 10 | 10 |

A close at the target ends nothing in this scan, for either family; it is only noted. No result in money or percent was counted for this family: it was not asked for.

## 6. Time and memory of the job

The whole job (read, plan, write) for the night of 18 Dec, and one run that catches up 14 to 18 Dec, on this computer in Linux, Node 20, with nothing else running. Three times each:

| | One family (`tf1`) | **Both** |
|---|---|---|
| One night | 2.5 to 2.6 s | **4.6 to 5.2 s** |
| … highest memory | 699 to 700 MB | **878 to 879 MB** |
| … documents read | 5,142 | 7,618 |
| Five nights in one run | 9.0 to 9.8 s | **21.1 to 22.3 s** |
| … highest memory | 1,306 to 1,308 MB | **1,338 to 1,513 MB** |
| … documents read | 15,034 | 37,270 |

- **The memory includes the practice's own copy of the whole database,** about 640 MB before one night and 800 to 890 MB before five. The job on Vercel does not hold that. Pull request 1215 measured in another way (449 to 474 MB for one family), so its figures cannot be set beside these; the one-family column can.
- **The margin under Vercel's 2 GB is at least 535 MB** even so.
- **The database here answers at once.** On Vercel its reads and writes take time, and that time is not known.
- The run stops cleanly at 250 seconds and goes on the next time. The second family's night begins only with 90 seconds left, or a quarter more than the night before it took. So if `tf1`'s night ever takes more than about 110 seconds,
  `dv1` waits for the second run of the morning. Worth a look at the count line after the switch.

## 7. For the archetype's read, and for the plan page's

**The family's name is `dv1`,** in every id (`{night}_{symbol}_dv1`) and for the read door: `readRow(db, 'dv1', symbol)`, `readCases(db, 'dv1', symbol)`.

**Read `row.answer` first.** A row that could not be judged still carries `entry.checks`, some of them with an answer. They say nothing then. After `answer`:
`setup` → `levels`; `nothing_yet` → `failed`; `not_judged` → `why`.

**The numbers are in `row.readings`, by these names.** Each is `{ value, from, to }`, with the dates it was worked out on; an empty one has `value: null` and `why`. Use these and not `row.entry.facts`,
which keeps a number even where the row withholds it (a split in the window).

| Name | What it is |
|---|---|
| `dv1/close`, `dv1/close_prior` | today's and yesterday's close |
| `dv1/sma50`, `dv1/sma50_prior` | today's and yesterday's 50-day average |
| `dv1/atr14` | the 14-day average true range |
| `dv1/high20_prior` | the high of the 20 sessions before today |
| `dv1/close_20ago`, `dv1/fund_close`, `dv1/fund_close_20ago` | the other three closes of the strength |
| `dv1/move20`, `dv1/fund_move20` | the stock's and the fund's own moves over the 20 sessions, as shares: 0.035 is 3.5% |
| `dv1/ratio_change20` | the change of the stock-to-fund ratio, as a share. Above zero is ahead |

The five `facts/…` readings every row has are there too. The fund is `row.sectorFund`.

**What tells the four kinds apart:** `row.failed`, or the three checks in `row.entry.checks` by the table in section 2. The checks' ids are
`close_above_average`, `prior_close_at_or_under_average` and `ahead_of_sector_fund`; each has `lhs`, `op`, `rhs` and `result`.

**The player's sectors are not here.** The row is one per stock and knows no player. "Not covered by the player" is the archetype read's join, on `row.sectorId`.

**The plan page's steps, and the number each takes:**

| Step | Numbers |
|---|---|
| Was it under the average yesterday? | `dv1/close_prior`, `dv1/sma50_prior` |
| Did it close above it today? | `dv1/close`, `dv1/sma50` |
| Is it ahead of its sector? | `dv1/move20`, `dv1/fund_move20`, `dv1/ratio_change20`; the fund's name in `row.sectorFund` |
| The stop | `levels.stop`; made of `levels.average` and `levels.atr` |
| The target | `levels.target`, or `levels.targetWhy` when there is none; the day of the high is `row.entry.evidence.highOn` |
| Risk and reward | `levels.risk`, `levels.reward`, `levels.ratio`; whether it passes is `closeCheck.passed`, on the case |
| The next morning | `fillCheck`, on the case |
| How long it can run | `entrySession` and `dueSession`, on the case |

## 7a. With the switch (pull request 1217)

- **Once both pull requests are merged, in either order, `dv1` runs every night.** This branch does not touch the switch.
- **Nothing has to be deployed for `dv1`.** Pull request 1217's report asks that the Diversifier's index settings be deployed before the second of the two merges. There are none.
- **The two fit together:** they merge without a conflict (this branch at `906336443`, the switch's at `b7ff503f1`), and the scan's tests pass on the two together, with the switch on.
- **If the switch goes first,** `dv1` begins at 21 Dec all the same when this branch lands. The nights before are marked as late (`reconstruction`), and nothing is lost.

## 8. Known limits

1. **A stock split leaves the stock unjudged for 50 sessions,** as it does for `tf1` (54). It cost 10 of 1,002 fires on the game's stocks in 2026.
2. **Most setups have no plan that passes.** Of the game's 992, 212 have no target at all: the stock is already above its 20-day high. Another 416 have a target nearer than the stop. They are found and stored, and not followed.
3. **The average is the evaluator's, to four decimals.** With prices finer than a cent the rounding could decide a check. In 2026's prices, 474,595 windows, it decided none (a scratch script, not kept in the repository).
4. **The fund's split is refused, never restated.** The day a sector fund splits, every stock of its sector goes unjudged for `dv1` for 20 sessions, by name. None did in 2026.
5. **The count rounds the ratio's change to a thousandth of a percent; the scan does not.** A stock ahead by less than that would be found here and not there. There was no such night.
6. **One family can stop the other at the very start of a run.** Before the first night the job reads each family's state and held rows. If the database fails on `dv1`'s, the run ends there and `tf1`'s night is not written; the second run of the
   morning tries again. The night's prices are read once for both, so a failure there also stops both. After that a family that fails stops only itself. The code (`run.js`) is session 3's and was not changed; section 9 asks whether it should be.
7. **More is read.** Each family's held rows and cases come back with the other's and are sorted out afterwards, and the stored facts are read once for each family. Section 6 has the numbers.
8. **Until `dv1`'s first night is finished,** the founder's count line says so for it and ends with exit code 3, though `tf1` is well. After that it counts about 2,469 rows a night for `dv1`. In 2026 the whole list gave 3 to 304 setups a night, a median of 42.
9. **One comment is a little behind:** `api/cron/setup-scan.js:11` says that a run with nothing to do reads one document. It is now one for each family. The prompt keeps the handler as it is.

## 9. A question, later candidates, and what is not here

- **A question for the plan thread:** should a database failure on one family's own state leave the other's night alone (limit 6)? It would be a small change to `run.js`, which rule 1 does not name. A second run comes an hour later. If both
  fail, the next morning catches the night up, marked as late. My advice: take it with session 5, when a third family makes it matter more.
- Card 5's intraday variant (R9).
- The Contrarian's pattern is session 5. The join with a player's plans, any line a player reads, the switch and any deploy are not in this session.

## 10. The files

| File | Change |
|---|---|
| `api/_utils/setupScan/dv1.js` | New: the family's rules |
| `api/_utils/setupScan/families.js` | The entry |
| `constants.js`, `row.js`, `rows.js`, `gate.js`, `levels.js`, `night.js`, `ending.js` (same folder) | Section 3 |
| `scripts/experiments/setup-scan-2026/diversifier.mjs` | New: the counts and the comparison |
| `run.mjs`, `compute.mjs`, `source.mjs`, `summary.mjs` (same folder) | `--family=dv1`; one function of `summary.mjs` is now exported |
| Tests: `dv1.test.js`, `dv1.run.test.js`, `diversifier.test.js`, `__fixtures__/dv1World.js` | New |
| `run.test.js` and its neighbours, through `__fixtures__/scanRun.js` | The rows about the run itself name the first family; the index test, the handler's, the emulator's and the new rows run both |
| `setupScanImportGuard.test.js` | One line on its list of the folder's files, `dv1.js`, and one row that holds R3 |
