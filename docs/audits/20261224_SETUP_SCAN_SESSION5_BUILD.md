# Beta task 5.2, setups across the whole list: session 5's build record (the Contrarian's pattern, card 17)

Date: Wednesday 23 Dec 2026, US Central (the file carries the date the prompt gave it). Branch `claude/setup-scan-contrarian`, cut
from main at `6ccb7a14e` (the merge of pull request 1216), after pull requests 1217 (the switch) and 1218 (the Diversifier) were
checked as merged. Main moved during the build (pull request 1221, the archetype's read) and was merged in at `c267a74da`: the final
code is `78d4b51a9`, and every final check below was made on it. Built under the plan thread's prompt "Task 5.2, session 5" of 23 Dec 2026; its rules 1 to 11 are called R1 to
R11 here. The review of this build is `20261224_SETUP_SCAN_SESSION5_REVIEW.md`. The prompt names Opus 5.6 as the builder; this
session ran on Fable 5.2. The reviewers were fresh sessions on Sonnet 5.6, as asked.

$0: no model call, no vendor call, no read or write of the live database, no request to the live site, no deploy of rules or
indexes. **The scan is live on main. Merging this branch makes the third family run the next morning** (section 8 says what to look at).

## 1. The verdict first

| Check | Result |
|---|---|
| Built | Yes: the family `ct1`, the third entry in the register. The job catches it up from 21 Dec 2026 by itself |
| Store, Firestore rules, the job's handler, its schedule | **Not changed.** No new index setting: `firestore.indexes.json` is as on main, and the index test passes with three families (R10) |
| `run.js` | One change, the one R9 allows: the families fail apart |
| **The founder's count line** (`scripts/setup-scan-night.mjs`) | **Changed, after the review:** it now reads the families apart too, and each document apart. One that cannot be read is said in its place and everything else is printed as it is. It still only reads (section 3, R9; section 8) |
| Fenced files, the market calendar | None edited, none called anew. `marketCalendar.js` and `marketSchedule.js` are as on main |
| **`tf1` and `dv1` are untouched** | **VERIFIED.** Their five practice nights are byte for byte main's, live and catch-up: 12,345 rows each, 898 and 350 cases. Their whole 2026 year, made again on the final code, has the recorded sizes and hashes: 599,967 rows each (section 4) |
| **Parity with the count's card 17,** the game's 228 stocks | **727 of the count's 900 fires, stock by stock and night by night, and every one of the 727 has the same stop and target.** The scan found nothing the count did not. The other 173 are nights the scan would not judge: 171 because it asks for 55 sessions where the count asks for 21, and 2 for a stock split inside the count's own 21. On the count's 21 sessions the scan's own rule finds each of the 171, with the count's stop and target. All 8,144 differences have one of those two causes; none is unexplained (section 5) |
| The 2026 rows for the archetype's exam | Written: `run-contrarian/rows.ndjson`, 2,675,561,695 bytes, SHA-256 `c7041189cfaf954b237bf5385d64050c13ee105eef3c121672ee82cb7a35d44d` (section 5) |
| How often, the game's stocks | A median of **2 setups a night** (0 to 29); 2 a night that count as independent. 54% of the setups are in a downtrend, 45% where there is no trend, under 1% in an uptrend |
| The job with three families | On this PC, with other sessions' work running: 7.5 to 11.1 s a night, highest memory 1,006 MB; five nights in one run in 27.6 to 35.8 s, at most 1,520 MB. The third family adds about a third to a night. The time on Vercel is not known (section 6) |
| Sameness | The same night twice, the stocks in other orders, the families in the other order, and a run killed at any write and run again, all give the same bytes (`ct1.run.test.js`, on the made-up market). The whole 2026 run, made twice, too |
| Held-back dates (R8) | No outcome of any setup found after 20 Aug 2026 was computed, printed or stored |
| Planted bugs | 115 planted on the final code, one at a time: **115 caught.** The reviewers planted their own, the last lens 45; every one that passed has a row now, but two that the made-up market cannot show (review record, section 5) |
| Reviews | Seven fresh sessions on Sonnet 5.6 in four passes, each on a full copy of the commit. **No blocker.** Eight findings that should be fixed, all fixed; 24 notes, 18 fixed and 6 left and written down. The last commit of notes and the merge of main were read by no fresh session (review record) |
| The full suite (Linux, Node 20, UTC, 8 workers) | Run once, on the final code (`78d4b51a9`): **50,599 passed, 231 skipped, none failed** (1,959 files passed, 16 skipped), exit 0. The commit after it changes only these two records |
| The emulator suite (`npm run test:rules`) | 1,066 passed in 61 files, exit 0, on the final code |
| Lint, and the app's build | `lint:gate` over the whole repository: exit 0. `vite build`: exit 0. Both in Linux, Node 20, on the final code |
| **Not checked** | Anything on the live database or on Vercel. The time and memory there are not known |

## 2. The pattern, as built

"Today the stock dipped under its lowest low of the 20 sessions before, closed back above that floor, and did it on active volume."
The rules are in `api/_utils/setupScan/ct1.js`.

| Part | As built | Where the arithmetic comes from |
|---|---|---|
| Check 1, `undercut` | today's low < the floor: the lowest low of the 20 sessions before today, today left out | the evaluator's `computeTfFacts`, called on the adapter's window: its own low and its own prior low |
| Check 2, `reclaim` | today's close > that floor | the same facts |
| Check 3, `volume_floor` | today's volume >= 1.2 times the average volume of the 20 sessions before today | the evaluator's volume and its average. New: the 1.2, multiplied in exact decimals |
| Stop | today's low less a quarter of the 14-day average true range | `levels.js`, `breakdownLevelsFor`. The quarter is the Chart view's own fraction and the subtraction is the first family's own function, called |
| Target | the 20-session average of closes on the signal night, today included, when it is above today's close; else none, and `levels.targetWhy` says `average_not_above_close` | the evaluator's own average |
| Time limit | ten sessions. Both levels are fixed on the signal night | the scan's own schedule and walk |
| History | 55 completed sessions, `tf1`'s own window | the adapter |
| Trend | the evaluator's own word for these 55 sessions, kept as the reading `ct1/trend`. No check, no verdict and no level reads it | the evaluator's `deriveRegime` |

The checks are made in that order, each compared in exact decimals. A setup is found when all three hold.

**Judged, and nothing yet: three kinds,** in `row.failed`, named by the first check that failed:

| `row.failed` | Check 1 | Check 2 | Check 3 | In words |
|---|---|---|---|---|
| `no_undercut` | false | either | either | today's low did not go under the floor |
| `no_reclaim` | true | false | either | it went under the floor and did not close back above it |
| `quiet_volume` | true | true | false | it dipped and closed back, on volume under 1.2 times its average |

`row.failedChecks` lists every check that does not hold, not only the first. So a quiet day that also made no new low says both.

**Not judged is never nothing found.** `row.answer` is `not_judged` and `row.why` names it:

- **The scan's shared refusals, first and unchanged,** by the names `tf1` uses: `insufficient_history`, `missing_bar`, `basis_discontinuity` (a stored split of a tenth or more),
  `split_in_window`, `split_unverified`, `splits_unknown`, `not_trusted`.
- **`unusable_volume`:** today's volume or one of the twenty before cannot be used (zero, missing, not a count). `row.whyDetail` names which sessions and why.
  The row is not judged whatever the two price checks say: a row with no volume answer is no "nothing yet", and no setup. The name is the prompt's, and the count's own word for it.
  **A stored `tf1` row whose breakout needs a volume that cannot be used says `missing_fact`,** not `unusable_volume`: a reader that counts unusable volumes across the families asks for both names (section 9, limit 13).
- `missing_fact`: a price reading is missing though the window is whole. It did not happen once in 2026's 599,967 rows.

**A setup with no target** is kept as a row and as a case. The case fails the check at the close with `no_target`, is never followed, and `levels.targetWhy` says why.

## 3. Each rule, as built

| Rule | As built |
|---|---|
| R1, one more entry in the register | `families.js`: a third frozen entry, `ct1`, beside the two. Its rule set is `ct-setup-v1`, its levels rule `failed-breakdown-levels/v0.1`, its thirteen readings are `ct1/…` (section 7). `store.js`, `firestore.rules`, `api/cron/setup-scan.js` and `vercel.json` are as on main |
| R2, `tf1` and `dv1` untouched | Section 4 |
| R3, never copy a rule | The family's file has no loop, no `Math`, no slice and no sum of its own: a row of the import guard holds that (`setupScanImportGuard.test.js`). The low, the floor, the averages, the range and the volume's average are the evaluator's facts; the window, the splits and the "not trusted" days go through the scan's one gate; the sector fund, the fill check, the walk, independence and the stop band are the scan's own, reached through the register. New: the three checks, the 1.2, and the two levels |
| R4, the row keeps every number | Thirteen readings under fixed names, each with the dates it was worked out on, and the three checks with their two numbers and whether each holds (section 7). The three kinds of "nothing yet" are told apart by `row.failed`, or by the checks alone |
| R5, not judged is never nothing found | Section 2. A row that could not be judged has `answer: not_judged`, a `why`, no `failed` and no levels |
| R6, the first night | 21 Dec 2026, the same constant as `tf1`'s. The job starts the family there and catches it up night by night; a family added to a register whose other families are up to date catches itself up while they write nothing again (`ct1.run.test.js`). Its cases are followed: `outcomes: true` in its entry |
| R7, exact at a tie | A close exactly at the floor is no reclaim; a low exactly at the floor is no dip; a volume exactly at 1.2 times its average holds. The volume is compared with the exact product: 1.2 × 101 is 121.2, where floating point says 121.19999999999999 (`ct1.test.js`). In 2026, of 23,254 list rows whose two price checks held, none had its volume exactly at the floor |
| R8, the held-back dates | The fence of session 1 stands and is unchanged. The year's rows were planned with outcomes off; the outcome stage was handed setups through 20 Aug only, and the counts ask the fence before they count an ending. No case found after that date has a fill check, a "followed" or an ending in the files, and none was printed |
| R9, the families fail apart | `run.js`. What a family reads for itself alone, its series at the start of the run and its held rows and cases, is now read for that family alone. When that read fails the family is answered `failed` with the step (`read state`, `read held`), the error's name and its code, never its message; its error line is written; nothing of it is written; and the other families' nights are written in the same run. A failure inside a family's own night (a read of a later night's rows, a write, the finish) was already its own. The answer is then not ok and the handler answers 500, as before. Proven with a store that fails for one family at the very start of a run, for each family in turn, and at each later step (`ct1.run.test.js`, `api/cron/setup-scan.test.js`, `scripts/setup-scan-night.test.js`). The rows where a family's own writes fail hold session 3's older catch around a family's night, which R9 needs as much as the new one. The next clean run ends with exactly what one clean run writes. **The count line reads the families apart too** (`scripts/setup-scan-night.mjs`, `runCount`; the review found that one unreadable document ended the line for all three). Each document is read apart: a family whose series cannot be read is said in one line; a series that was read is said as it is, a stuck night with it, and a night's summary that cannot be read is said in a line of its own. Each by the error's name and code, never its message; the other families are printed as they are; the exit code is 1. What the families read together is in section 9, limit 7; what the count line cannot say is limit 8 |
| R10, no new index setting | `firestore.indexes.json` is not changed. `firestoreIndexes.test.js` runs the third family's world beside the two and passes: `ct1`'s rows and cases have the field names the others have, and it makes no query they do not |
| R11, the multi-day reclaim | Not built: closed below the floor, back above it within three sessions. Named as a later candidate in the family's file and in section 10 |

## 4. `tf1` and `dv1` are untouched: the proof

**Five practice nights, 14 to 18 Dec, the whole list of 2,469 stocks,** on a copy of the saved prices held in memory, in Linux, Node 20. The job was run on main (`c267a74da`, two families) and on this branch's final code (`78d4b51a9`, three), once as five mornings and once as one catch-up run. What it stored for `tf1` and for `dv1` is the same bytes on both:

| | Rows | Cases | SHA-256 of the rows | SHA-256 of the cases |
|---|---|---|---|---|
| `tf1`, five mornings | 12,345 | 898 | `5462cab8f29641bec6e4547e38d551232d6fd984cad168714527f76f03b8cdfb` | `d7f6ff233a8990ee07f8736088b23df0c2850257fdd1e2388b37a91d32ce075d` |
| `tf1`, one catch-up run | 12,345 | 898 | `c726f05e14e5d4b869435c28d4920b999777d7d955c024158c4a430c81faf895` | `8e47f8f27320ee3a85d57372bc4d2ab78f292884898f25bbeba92986ef1e78df` |
| `dv1`, five mornings | 12,345 | 350 | `2761747ce75760c3842a58041f9d597310f0c13b4a306467619b5db84a01fbfd` | `93b6d594d2180b2aa724202737bbf667367c3cd607919b0da979f02c272fde8f` |
| `dv1`, one catch-up run | 12,345 | 350 | `8f52eac150ea323180d4ae228e0a61c09f3226b8e9513525690cdb6cda998924` | `dbfbca7b3cdd16f1986c17570f38316033f2022243925b6518022ea89f860eee` |

`tf1`'s two five-morning hashes are the ones session 4's record gives. The catch-up hashes differ from the five-morning ones only because a night caught up later is marked as late.

`ct1` on the same nights: 12,345 rows and 539 cases (rows `b5adecb11c419ec34dc1d2853353c91bd4773a66192a7e22882a3ae3407b5291` as five mornings, `ecf4255cf85fc3e46a3790fe348dc2fae5f77f1492dce0dbb11e491e9bc37fb4` as one catch-up).

**The whole year too.** Each of the two families' 2026 runs was made again on the final code (`78d4b51a9`), into a scratch folder, with the time stamp of its recorded run. Every file has the recorded size and hash. The recorded folders were only read.

| | Rows | `rows.ndjson` | `cases.ndjson` | `briefs.ndjson` |
|---|---|---|---|---|
| `tf1` (`run/`) | 599,967 | 3,625,072,230 bytes, `fb79197dba16e0bd7b874797e38489830001c9304d313237b412d48f5bd65f70` | 114,359,800 bytes, `dda5da095cb6b030cc3a3e21ce6e38cb840ba20a548e78ebbdc8892c6d264796` | 258,245,575 bytes, `234dc13c37cae449bb6a09632f1dd6271c7f391dcf56571645d12683f1f90f8f` |
| `dv1` (`run-diversifier/`) | 599,967 | 2,621,322,210 bytes, `9f8370aa3603d4d95aba89e54c22102caaee856464a95ce640d7a2f75b86abcc` | 17,541,394 bytes, `654dd9ed86793fcc18c71ccb080dcfc39f18f6f7d80981c2b19d307aad3f7cf7` | 234,387,203 bytes, `6e0f76b21d172f74eeed2c817e29f0ba0878ea11def1f2acd76cd739081f97aa` |

On the made-up market the same is held by rows of the suite: the first two families' stored rows, cases, nights and state are the same bytes with the third family in the register and without it, on each of the three worlds (`ct1.run.test.js`).

## 5. Parity, the rows and the counts

**The run.** `node scripts/experiments/setup-scan-2026/run.mjs --family=ct1`, on the saved prices, read only. It writes
`<home>/pd-measurements/setup-scan-2026/run-contrarian/`, outside the repository, and never touches the other families' `run/` and `run-diversifier/`:

| File | Bytes | SHA-256 |
|---|---|---|
| `rows.ndjson`: 2,469 stocks × 243 nights = 599,967 rows | 2,675,561,695 | `c7041189cfaf954b237bf5385d64050c13ee105eef3c121672ee82cb7a35d44d` |
| `briefs.ndjson`: a line a row, for counting | 238,164,841 | `bd577f490a3c5f94e74b8c2bcb3494157d00823253e8a17f42537f8d0c1410bc` |
| `cases.ndjson` | 15,254,109 | `3300cdb8b835da517b2a2af5d8a2fa0a8c9b9e1f6e6b03be1d81f1187a9e2b8c` |

`manifest.json` and `contrarian.json` (the counts below) are beside them. The saved prices are `snapshot.ndjson`, 110,391,396 bytes, SHA-256 `b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c`, the file the first two families were run on.
The run was made twice with the same time stamp (`--computed-at=2026-12-23T22:00:00.000Z`), first on a copy in a scratch folder and then into the folder above: all five files are the same bytes both times (the three above, `manifest.json`, and `contrarian.json`: 2,566,195 bytes, SHA-256 `b33ad3a5f07eb4420937c3bceacbe0826b5777856f684254e4f995d822a3cea4`).
The scratch run was made on an earlier commit of this branch and counted again on the final code; the run into the folder was made on the final code (`78d4b51a9`), from a clean checkout. Every figure of this section was checked by a script against that `contrarian.json`.

**Parity.** The count's own functions are called on the same prices, for each of the 228 stocks on each of the 243 nights (`source.mjs`, `cardSeventeenOn`): nothing of the card is worked out again. First the count
must give its own record again, or the run stops: 50,800 readable stock-nights, 900 fires, a median of 2 a night, and its two controls at 2,696 and 1,796. It does.

| | The scan: found | The scan: nothing yet | The scan: not judged |
|---|---|---|---|
| **The count: found** | **727** | 0 | 173 |
| **The count: nothing** | 0 | 41,929 | 7,971 |
| **The count: could not read** | 0 | 0 | 4,604 |

**The two totals: the count 900, the scan 727.** Every one of the scan's 727 is a fire of the count. Where both judged, they never disagree.

**All 8,144 differences are stock-nights the scan did not judge and the count did.** Each has one of two causes, and each was checked, not assumed:

| Cause | Stock-nights | Fires among them | How it was checked |
|---|---|---|---|
| **The window alone:** the scan asks for 55 sessions, the count for 21 | **8,024** | 171 | The scan's own functions were asked again about the same night on the count's 21 sessions. They gave the count's answer every time, and for each of the 171 fires the count's stop and target |
| A stored split inside the count's own 21 sessions | 120 | 2 | Asked on 21 sessions the scan still refuses, for the split. The count restates the older prices across it. The split was looked for on the stock's own document, not taken from the row's word |
| Unexplained | 0 | 0 | |

A difference would be unexplained, and named in the file, if the scan had judged the row, if the scan on 21 sessions had not given the count's answer, or if it had found the count's fire there with another stop or target.

The 8,024 that come from the window alone, by the reason on the scan's row:

| The row's reason | Stock-nights | Fires | What it is |
|---|---|---|---|
| `insufficient_history` | 7,750 | 166 | Nights 21 to 54 of the saved prices: the file begins in January, so there are not yet 55 sessions. The live job reads further back and does not have this gap |
| `basis_discontinuity` | 204 | 3 | Sessions 21 to 54 after a stored split: out of the count's window, still inside the scan's |
| `not_trusted` | 70 | 2 | The same, after a day the policy does not trust |

By stock, for the splits and the days not trusted:

| Stock | From | Nights with the split inside the count's 21 (fires) | Nights more, from the window alone (fires) |
|---|---|---|---|
| BKNG | 6 Apr | 20 (0) | 34 (0) |
| FDX | 1 Jun | 20 (1) | 34 (0) |
| KLAC | 12 Jun | 20 (0) | 34 (0) |
| DD | 24 Jun | 20 (1) | 34 (2) |
| CRWD | 2 Jul | 20 (0) | 34 (0) |
| CTVA | 1 Oct | 20 (0) | 34 (1) |
| HON, not trusted | 29 Jul | | 34 (2) |
| SPGI, not trusted | 31 Jul | | 34 (0) |
| CMCSA, not trusted | 23 Mar | | 2 (0) |

**The same stop and target.** For the 727 found by both, the stop, the target (or that there is none), whether the levels are in order, whether the reward is at least the risk, and the side of the stop band were compared one by one. None differs. One that did would be named in the file with its stock, its night and both numbers (`parity.levelsApartAt`); the list is empty.
For the 171 fires the scan did not judge for its window, the family's own levels function was run on the count's 21 sessions and its stop and target compared with the count's: all 171 are the same (`parity.windowAlone`: 171 fires, 171 compared as each was made, 0 apart). The 2 fires inside a split have no levels to compare: the scan refuses those sessions at any length.
A level that differed would be told beside the 8,144 differences of the answers, never among them; on a fire of the window it would also turn that difference from the window's into an unexplained one.

**The two controls, beside the card, with nothing chosen between them.** The count's own outputs on its own 50,800 readable stock-nights of the game's stocks:

| | Fires | A night: median (10th to 90th percentile; highest) | With a target | Reward at least the risk | Stop inside the band | Both |
|---|---|---|---|---|---|---|
| **Card 17:** volume at or above 1.2 times its average | 900 | 2 (0 to 9; 29) | 886 | 742 | 339 | 224 |
| `17v`: no volume check | 2,696 | 9 (3 to 25; 69) | 2,680 | 2,321 | 813 | 571 |
| `17l`: volume at or under 1.2 times its average | 1,796 | 6 (1 to 16; 48) | 1,794 | 1,579 | 474 | 347 |

900 and 1,796 make 2,696: no volume was exactly at 1.2 times its average. On the scan's own rows the same split is 727 with the volume at or above the floor and 1,486 below it, of 2,213 game rows whose two price checks hold (the whole list: 8,148 and 15,068 of 23,254, and 38 more whose volume could not be used).

**The counts (frequency only).** 189 of the 243 nights can be judged; the first 54 of the file have too little history.

| | The game's 228 | The whole list, 2,469 |
|---|---|---|
| Stock-nights judged | 42,656 | 454,995 |
| **Setups** | **727** | 8,148 |
| **A night: median (range)** | **2 (0 to 29)** | 32 (3 to 316) |
| Independent, and a night: median (range) | 448; 2 (0 to 18) | 4,655; 20 (0 to 175) |
| Levels in order (a target above the close) | 716 (98%) | 7,980 (98%) |
| Reward at least the risk | 597 (82%) | 6,429 (79%) |
| Stop inside today's band (3% to 8%) | 250 (34%) | 3,670 (45%) |
| … too tight / too wide | 450 / 27 | 3,733 / 745 |
| **Reward at least the risk, and the stop inside the band** | **155 (21%)** | 2,612 (32%) |

Against the count's own table for the 228 (886 in order, 742 with the reward at least the risk, 339 inside the band, 224 with both), the gaps of 170, 145, 89 and 69 are the 173 fires the scan did not judge.

**By the trend's state** (a reading, never a gate):

| The game's 228 | Judged | Setups | A night: median (range) | Independent | With a target | Reward at least the risk | Stop inside the band | Both |
|---|---|---|---|---|---|---|---|---|
| Downtrend | 10,807 | 395 | 1 (0 to 21) | 243 | 395 | 341 | 119 | 82 |
| No trend | 20,532 | 326 | 1 (0 to 16) | 205 | 321 | 256 | 126 | 73 |
| Uptrend | 11,317 | 6 | 0 (0 to 2) | 0 | 0 | 0 | 5 | 0 |

| The whole list | Judged | Setups | A night: median (range) | Independent | With a target | Reward at least the risk | Stop inside the band | Both |
|---|---|---|---|---|---|---|---|---|
| Downtrend | 119,274 | 4,813 | 19 (1 to 208) | 2,697 | 4,813 | 4,007 | 2,140 | 1,635 |
| No trend | 210,192 | 3,262 | 14 (1 to 106) | 1,958 | 3,167 | 2,422 | 1,504 | 977 |
| Uptrend | 125,529 | 73 | 0 (0 to 7) | 0 | 0 | 0 | 26 | 0 |

A night here is one of the 189 that can be judged; a night with no setup in that state counts as 0.

No setup in an uptrend has a target: there the close is above its 20-session average. Every setup in a downtrend has one.

| Judged, nothing yet | The game's 228 | The whole list |
|---|---|---|
| `no_undercut` | 37,671 (90%) | 403,570 (90%) |
| `no_reclaim` | 2,772 (7%) | 28,209 (6%) |
| `quiet_volume` | 1,486 (4%) | 15,068 (3%) |

By every check that failed (the game's 228): the dip alone 7,100; the dip and the volume 30,571; the close back alone 1,357; the close back and the volume 1,415; the volume alone 1,486. On the whole list 41 rows failed both price checks at once: the low, the close and the floor were one price.

| Not judged | The game's 228 | The whole list |
|---|---|---|
| `insufficient_history` | 12,312 | 133,386 |
| `missing_bar` | 0 | 8,249 |
| `basis_discontinuity` | 324 | 1,878 |
| `unusable_volume` | 0 | 1,015 |
| `not_trusted` | 112 | 204 |
| `split_unverified` | 0 | 198 |
| `split_in_window` | 0 | 42 |

**The endings, setups found through 20 Aug only,** by the runner's own stage and its own counter. The whole list, for the 1,892 that count as independent, then for all 3,257:

| | Independent | All |
|---|---|---|
| Not followed: failed the check at the close | (none: a case counts as independent only if it passes) | 796 |
| Not followed: failed the check the next morning | 313 | 398 |
| … the reward under the risk at the open / at or under the stop / at or over the target | 248 / 40 / 25 | 306 / 58 / 34 |
| Followed | 1,579 | 2,063 |
| Ended at the stop | 733 | 949 |
| Ended at the time limit | 846 | 1,113 |
| Broken (a day not trusted during the hold) | 0 | 1 |
| Sessions held to a stop: median (range) | 2 (0 to 9) | 2 (0 to 9) |
| … stopped on the entry session itself | 189 | 245 |
| Sessions held to the time limit | 10 | 10 |

A close at the target ends nothing in this scan, for any family; it is only noted. No result in money or percent was counted for this family: it was not asked for.

## 6. Time and memory of the job

The whole job (read, plan, write) for the night of 18 Dec, and one run that catches up 14 to 18 Dec, on this computer in Linux, Node 20, on the final code (`78d4b51a9`). Three times each.

**The computer was not quiet.** Other sessions' work held the processor at 100% while these ran. So the times are slower and wider than they would be alone: session 4 measured the two families' night at 4.6 to 5.2 s on a quiet machine, and here the same two, storing the same bytes, took 5.2 to 13.3 s. The lowest of each three is the nearest to a quiet machine. The memory and the documents read do not depend on it.

| | One family (`tf1`) | Two (`tf1`, `dv1`) | **All three** | `ct1` alone |
|---|---|---|---|---|
| One night | 3.1 to 7.8 s | 5.2 to 13.3 s | **7.5 to 11.1 s** | 3.8 to 4.3 s |
| … highest memory | 698 to 701 MB | 878 to 898 MB | **993 to 1,006 MB** | 678 to 696 MB |
| … documents read | 5,142 | 7,618 | **10,094** | 5,142 |
| Five nights in one run | not measured here | 20.4 to 26.5 s | **27.6 to 35.8 s** | not measured |
| … highest memory | | 1,337 to 1,497 MB | **1,495 to 1,520 MB** | |
| … documents read | | 37,270 | **69,382** | |

- **The third family adds about a third to a night:** 2,476 more documents read, and about 110 MB.
- **In a catch-up run it adds more than a third:** 69,382 documents against 37,270. A family's held rows and cases come back with the other families' and are sorted out afterwards (section 9, limit 9), so each family more makes every family's read longer.
- **The memory includes the practice's own copy of the whole database,** about 640 to 670 MB before one night and 800 to 830 MB before five. The job on Vercel does not hold that.
- **The margin under Vercel's 2 GB is at least 528 MB** even so.
- **The database here answers at once.** On Vercel its reads and writes take time, and that time is not known.
- **Nights in one run.** A run has 250 s. A night after the run's first is begun only while 90 s are left, or a quarter more than the run's longest night took. Here the fifteen nights of the catch-up (five for each family) took 28 to 36 s, about 2 s a night. At that pace the 160 s before the reserve would hold some 65 to 85 nights of a family. That is arithmetic on this computer's pace, not a measurement, and it says nothing of Vercel: the `night` line of the count line gives the real seconds (section 8).
- **After the merge** `tf1` and `dv1` have one night a morning, and `ct1` has every night from 21 Dec to catch up: three if the merge is on 24 Dec. Section 9, limit 12, says what happens if a night is slow.

## 7. For the archetype's read, and for the plan page's

**The family's name is `ct1`,** in every id (`{night}_{symbol}_ct1`) and for the read door: `readRow(db, 'ct1', symbol)`, `readCases(db, 'ct1', symbol)`.

**Read `row.answer` first.** A row that could not be judged still carries `entry.checks`, some of them with an answer. They say nothing then. After `answer`:
`setup` → `levels`; `nothing_yet` → `failed`; `not_judged` → `why`.

**The numbers are in `row.readings`, by these names.** Each is `{ value, from, to }`, with the dates it was worked out on; an empty one has `value: null` and `why`. Use these and not `row.entry.facts`,
which keeps a number even where the row withholds it (a split in the window).

| Name | What it is |
|---|---|
| `ct1/close`, `ct1/low` | today's close and today's low |
| `ct1/low20_prior` | the floor: the lowest low of the 20 sessions before today |
| `ct1/undercut`, `ct1/undercut_share` | how far under the floor the low went: the floor less the low, in price and as a share of the floor (0.008 is 0.8%). Above zero is a dip under it |
| `ct1/reclaim`, `ct1/reclaim_share` | how far back above the floor the close is: the close less the floor, in price and as a share of the floor. Above zero is back above |
| `ct1/volume`, `ct1/volume_avg20_prior` | today's volume, and the average of the 20 sessions before today |
| `ct1/volume_floor` | 1.2 times that average. It is the exact product's nearest number: read the check's answer, never compare the two numbers again |
| `ct1/atr14` | the 14-day average true range |
| `ct1/sma20` | the 20-session average of closes, today included: the target when it is above the close |
| `ct1/trend` | the trend's state in one word: `uptrend`, `downtrend` or `no_trend`. A reading only |

The five `facts/…` readings every row has are there too.

**What tells the three kinds apart:** `row.failed` (`no_undercut`, `no_reclaim`, `quiet_volume`), or the three checks in `row.entry.checks` by the table in section 2. The checks' ids are
`undercut`, `reclaim` and `volume_floor`; each has `lhs`, `op`, `rhs` and `result`. `row.failedChecks` has every one that failed.

**The rule set is on every row,** in `row.scan`: `ruleSet.setupVersion` is `ct-setup-v1`, `ruleSet.volumeMultiple` is 1.2, `levelsRule` is `failed-breakdown-levels/v0.1`.

**The player's plans are not here.** The row is one per stock and knows no player. The rule that a strained or broken plan makes this setup "follow it only" is the archetype read's join.

**The archetype's read is on main now** (pull request 1221, merged while this was built, and merged into this branch). This session changes nothing in `api/_utils/archetypeRead/`, so after this merge a Contrarian still gets `no_family` there: the family is on main, and the read does not know it yet.

- Registering it is that task's: one more entry of `FAMILIES` in `api/_utils/archetypeRead/families.js`, with its codes in `lines.js`. The comment in `families.js` that says "The Contrarian's family is not on main" is out of date from this merge on.
- Its waiting step lines (`api/_utils/archetypeRead/lines.js`, `failed_breakdown_reclaim`) name the checks `undercut`, `reclaim` and `volume_floor`. Those are this family's check ids, in the same order.
- Where each placeholder of those lines is read on a `ct1` row:

| Placeholder | Read from |
|---|---|
| `{low}`, `{floor}`, `{close}` | `ct1/low`, `ct1/low20_prior`, `ct1/close` |
| `{volume_multiple}` | `ct1/volume` over `ct1/volume_avg20_prior`; whether it holds is the third check's `result`, never a second comparison |
| `{volume_floor}` | the rule's own number, `row.scan.ruleSet.volumeMultiple` (1.2). The stored `ct1/volume_floor` is in shares, not in times |
| `{stop}`, `{target}` | `levels.stop`, `levels.target` |
| `{average_20}` | `ct1/sma20` (it is `levels.average`) |

- The line for no target says "it already closed at or above its 20-session average". The row's word for it is `levels.targetWhy`: `average_not_above_close`. The scan's constant is `NO_AVERAGE_TARGET_WHY`; the read's door passes on only `NO_TARGET_WHY` today, which is the other family's word (`prior_high_not_above_close`).
- The source of the family's name: `CT1_FAMILY` in `api/_utils/setupScan/constants.js`.

**The plan page's steps, and the number each takes:**

| Step | Numbers |
|---|---|
| Did it dip under its floor today? | `ct1/low`, `ct1/low20_prior`; how far: `ct1/undercut`, `ct1/undercut_share`; the day of the floor is `row.entry.evidence.floorOn` |
| Did it close back above the floor? | `ct1/close`, `ct1/low20_prior`; how far: `ct1/reclaim`, `ct1/reclaim_share` |
| Was the volume active? | `ct1/volume`, `ct1/volume_avg20_prior`, `ct1/volume_floor`; the answer is the third check's `result` |
| The trend, as a note | `ct1/trend` |
| The stop | `levels.stop`; made of `levels.low` and `levels.atr` |
| The target | `levels.target` (it is `levels.average`), or `levels.targetWhy` when there is none |
| Risk and reward | `levels.risk`, `levels.reward`, `levels.ratio`; whether it passes is `closeCheck.passed`, on the case (`closeCheck.failed` has `no_target` when there is none) |
| The next morning | `fillCheck`, on the case |
| How long it can run | `entrySession` and `dueSession`, on the case |

## 8. After the merge: what to look at

- **Nothing has to be deployed.** No rule, no index, no setting. The switch is already on (pull request 1217).
- **The next morning's run starts `ct1` at 21 Dec 2026** and catches it up, night by night, in the same run, after `tf1` and `dv1` have done their own night. The nights before the newest are marked as late (`reconstruction`). Nothing is lost if the run stops in between: the next run goes on from the first night not finished.
- **The count line** (`node scripts/setup-scan-night.mjs`, the founder's own command) says each family in the register's order. On a healthy morning it has three blocks, each ending with `LOOK AT     nothing`, and exits with code 0. This is the made-up market of the tests (nine stocks), printed by the script's own function:

```
project     a-made-up-project
series      tf1: from 2026-12-21; last finished night 2026-12-21 (Dec 22, 5:35 AM Central); last changed Dec 22, 5:35 AM Central
night       2026-12-21: finished Dec 22, 5:35 AM Central, on its first morning; reading 0 s, planning 0 s, writing 0 s
rows        9 of 9 stocks handed in (0 left the list): setup 1, nothing yet 6, could not be judged 2
setups      pullback_resume 1
not judged  missing_bar 1, split_in_window 1
cases       made 1; fill checks 0 (none); endings 0 (none)
rules       setup-scan/v1, tf-setup-v1, pullback-resume-levels/v0.1, list b30e8feb106b
LOOK AT     nothing
series      dv1: from 2026-12-21; last finished night 2026-12-21 (Dec 22, 5:35 AM Central); last changed Dec 22, 5:35 AM Central
night       2026-12-21: finished Dec 22, 5:35 AM Central, on its first morning; reading 0 s, planning 0 s, writing 0 s
rows        9 of 9 stocks handed in (0 left the list): setup 0, nothing yet 7, could not be judged 2
setups      none
not judged  missing_bar 1, split_in_window 1
cases       made 0; fill checks 0 (none); endings 0 (none)
rules       setup-scan/v1, dv-setup-v1, first-close-above-levels/v0.1, list b30e8feb106b
LOOK AT     nothing
series      ct1: from 2026-12-21; last finished night 2026-12-21 (Dec 22, 5:35 AM Central); last changed Dec 22, 5:35 AM Central
night       2026-12-21: finished Dec 22, 5:35 AM Central, on its first morning; reading 0 s, planning 0 s, writing 0 s
rows        9 of 9 stocks handed in (0 left the list): setup 3, nothing yet 3, could not be judged 3
setups      failed_breakdown_reclaim 3
not judged  missing_bar 1, split_in_window 1, unusable_volume 1
cases       made 3; fill checks 0 (none); endings 0 (none)
rules       setup-scan/v1, ct-setup-v1, failed-breakdown-levels/v0.1, list b30e8feb106b
LOOK AT     nothing
```

- **What the third block should say on the real list:** the same last finished night as the other two; `rows` with every listed stock handed in (about 2,469); `setups failed_breakdown_reclaim` with a number that in 2026 was 3 to 316 a night, a median of 32; about 60 not judged a night, most of them `missing_bar`, a few `unusable_volume`; and its `rules` line as above. The `night` line gives the seconds its reading, planning and writing took: that is the time on Vercel this record could not measure.
- **Until `ct1`'s first night is finished** the line says for it that no night is finished yet and ends with exit code 3, though `tf1` and `dv1` are well.
- **If a family failed in a run,** its block shows it one night behind the others, with `LOOK AT     nights are due and not finished, through …`, and that line is in no other block. The run answered 500, and the job's log has one line `night failed` with the family, the step, the error's name and its code. The next run tries the family again; the other two lost nothing.
- **The count line cannot say "failed".** It says "behind". If a run fails for a family when none of its nights was due (the second run of a morning, at 6:35 AM Central after the 5:35 one, cannot read that family's own state), the count line shows three healthy blocks and exit code 0, though that run answered 500. Nothing is lost and nothing was due. The job's log is where a failure is said (section 9, limit 8).
- **If the count line itself cannot read a document** (the credentials, the network or the database, from the machine it is run on; the job knows nothing of it), it says so in that document's place and goes on. The exit code is then 1, and the other families' blocks are printed as they are.
  - A series: `series      ct1: COULD NOT BE READ (Error, code 14). Nothing is known of this family here; each other family has its own lines. Run this again: the name and code are those of the read that failed from this machine`.
  - A night's summary: the family's `series` line as it is, then `night       2026-12-22: ITS SUMMARY COULD NOT BE READ (Error, code 14). The series above was read; this night's counts are not known here. Run this again: …`.
  - A waiting night's summary: the wait is said `for a reason that COULD NOT BE READ (Error, code 14)`, in the `STUCK` line too, and also when the night asked for has no summary. A stuck night is still the first thing said.
  - Before this change the line stopped at the first document it could not read and printed nothing of any family.

## 9. Known limits

1. **The scan asks for 55 sessions, the count for 21.** After a stored split, or a day the policy does not trust, the stock is unjudged for 54 sessions, as it is for `tf1`. On the game's stocks in 2026 that cost 7 of the count's fires (5 after splits, 2 after a day not trusted). The other 166 are the first nights of the saved prices, which the live job does not have.
2. **An unusable volume leaves the row unjudged,** whatever the price checks say: 1,015 list rows in 2026, none on the game's stocks. In 38 of them both price checks held.
3. **A setup with no target is found, stored, and never followed:** 11 of the game's 727 (168 of the list's 8,148), every one in an uptrend or with no trend.
4. **Most stops are nearer than today's band allows.** 450 of the game's 727 have a stop less than 3% under the close; 250 are inside the band. The reward check and the band together leave 155 (21%).
5. **A quarter of the stops come on the entry session itself** (245 of 949, setups through 20 Aug): the stop sits a quarter of a range under a low the stock has just made.
6. **The average and the range are the evaluator's, rounded to four decimals** (R3: its numbers are called, never worked out again). The target is that rounded average, compared with the close as stored. With prices finer than a cent the rounding can then decide whether there is a target: a true average just above the close can round down to it. In 2026, of the list's 8,148 setups, 79 have a close finer than a cent and none finer than four decimals, and each of the 168 without a target has its rounded average under its close, none at it: the rounding decided no target. The count uses the same rounded average, so the comparison with it cannot see this.
7. **What the families read together still fails them together.** The prices are read once, by the first night that needs them. If that read fails, that family and every family after it that needs them is answered `failed` at the step `read`, each by name, and none reads again in that run. The nights' documents are read before any family: a failure there ends the run with nothing written. Both are as on main, and the next run tries again. R9 is about a family's own state, and that is what was built.
8. **The store keeps no word of a failure, so the count line cannot say "failed".** It shows a family whose night was due and failed as behind, with the line to look at. When nothing was due it shows nothing at all (section 8). That a family failed, at which step and with which code is in the job's log and in the run's answer. Saying it on the count line needs a word of it in the store, and R1 says nothing changes in the store: a question for the founder.
9. **More is read.** Each family's held rows and cases come back with the others' and are sorted out afterwards, and the stored facts are read once for each family. Section 6 has the numbers.
10. **One comment is behind,** as session 4 said: `api/cron/setup-scan.js:11` says that a run with nothing to do reads one document. It is one for each family, now three. The prompt keeps the handler as it is.
11. **The comparison with the count is over the game's 228,** as asked. The whole list has the counts of section 5 and no comparison.
12. **The families share one run's time,** 250 s, in the register's order. A night after the run's first is started only while 90 s are left, or a quarter more than the run's longest night took. A family that fails at once costs the others nothing. One that fails slowly (a write that hangs for minutes) can leave the families after it `out_of_time` in that run: they are not failed, they lose nothing, and the second run of the morning does them, since a family's first night of a run always starts. By the same arithmetic, if one family's night ever took more than about 77 s on Vercel, `ct1`, the last in the register, would get no turn in the first run of a morning and would be written by the second; from about 112 s it would get no turn at all on a morning when the other two each have a night due. Section 6 has the times measured here; the time on Vercel is not known.
13. **Two names for an unusable volume.** `ct1` says `unusable_volume`, as the prompt asks and as the count says. A stored `tf1` row says `missing_fact` for a breakout whose volume cannot be used. `tf1` is not changed (R2). A reader across families has to know both: a note for the founder.
14. **A stored summary of another shape still stops the count line,** with an error after the project's name, as on main: its lines are built outside the reads. R9 is about a read that fails. A summary the job itself wrote in another shape is a bug to be seen, not said around.

## 10. Later candidates, and what is not here

- **The multi-day reclaim** (R11): closed below the floor, back above it within three sessions. Not built. Here the dip and the close back are one session's.
- The two controls are counted and nothing is chosen between them (section 5): whether the volume check earns its place is Astra's to read.
- Not in this session: any line a player reads; the join with a player's plans and the rule that a strained or broken plan makes this setup "follow it only"; the switch; any deploy.

## 11. The files

| File | Change |
|---|---|
| `api/_utils/setupScan/ct1.js` | New: the family's rules |
| `api/_utils/setupScan/families.js` | The entry |
| `api/_utils/setupScan/levels.js` | The third levels rule; the first rule's stop arithmetic is now one function that both call |
| `api/_utils/setupScan/constants.js` | Two names |
| `api/_utils/setupScan/run.js` | R9 |
| `scripts/setup-scan-night.mjs` | The count line reads each family apart (R9, after the review). Read-only as before; no new import |
| `scripts/experiments/setup-scan-2026/contrarian.mjs` | New: the counts and the comparison |
| `run.mjs`, `source.mjs`, `diversifier.mjs` (same folder) | `--family=ct1`; the count's card 17 is called; four functions and one constant (`SIDES`) of `diversifier.mjs` are now exported |
| Tests: `ct1.test.js`, `ct1.run.test.js`, `contrarian.test.js`, `__fixtures__/ct1World.js` | New |
| `__fixtures__/scanRun.js` | A store that fails for one family |
| `dv1.run.test.js`, `summary.test.js`, `firestoreIndexes.test.js`, `api/cron/setup-scan.test.js`, `scripts/setup-scan-night.test.js`, `diversifier.test.js` | The rows about the register now run three families; rows for a family that failed |
| `setupScanImportGuard.test.js` | One line on its list of the folder's files, `ct1.js`, and one row that holds R3. The prompt names the family's file |
| `scripts/experiments/setup-scan-2026/setupScan2026.test.js` | The experiment's own count of its files, 15 to 16, as session 4 moved it for its file |
