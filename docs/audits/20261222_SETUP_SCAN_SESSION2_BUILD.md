# Beta task 5.2, setups across the whole list: session 2, the 2026 measurement (build record)

Date: Tuesday 22 Dec 2026, US Central. Branch `claude/setup-scan-measure`, cut from `main` at `644f0cf08` (PR 1208, session 1). The
review record is `docs/audits/20261222_SETUP_SCAN_SESSION2_REVIEW.md`.

**This record is written before the live read.** It fixes how every number will be made while none is known. The
measurement's own report comes after the read, in a file of its own.

| Check | Result |
|---|---|
| Built as the go lists it | Yes: the snapshot, both stages from the local file, parallel runs, the parity count, the files. What was chosen where the go leaves room is in §4 |
| Live read | **None yet.** It waits for the founder's typed "go" |
| Tests of the measurement | 95 rows, all passing, on Windows and on Linux. With the 40 test files that guard the repository's imports and lists, on Linux: 2,451 passed, 2 skipped. **The full suite has not run yet**: the go asks for it once, before the pull request |
| Planted bugs | 181 planted on the final code (`cf0a7d8d7`), 181 caught, none crashed or timed out. Four of them never reached a test row: the run itself refused to go on |
| Review | Six fresh sessions on another model, two of them a second pass on the first four, and a short third look: 50 separate findings, 1 serious, none of which would have made the live read fail. 47 fixed, one in part, two kept with a reason |
| Full-size rehearsal on made-up prices | 599,967 rows in 11.7 minutes with 8 processes; 3.65 GB. The counts and tables were made again from those rows with the final code. The numbers mean nothing |
| Lint gate, production build | Both pass. Built on Linux from `main` and from this branch, the app's 66 output files are byte for byte the same (source maps left out) |
| The game untouched | No file of the game, `setupEvaluator/`, `setupEvidenceSweep/`, `compute-rankings*`, `marketCalendar.js` or any library's product code is changed. Four existing files change, all guard tests (§5) |
| Cost | $0. No model call, no search, no vendor call |

## 1. What was built

Everything is in `scripts/experiments/setup-scan-2026/`, run by hand.

| File | What it does |
|---|---|
| `source.mjs` | The one door: every function the measurement takes from the app, and the two read plans with their exact documents and fields |
| `live.mjs`, `read.mjs` | The one live read. Without `--go` it prints the plan and opens no database. The reader has one call, `getAll`, on documents named in the plan |
| `offline.mjs` | Reads the local file back as if it were the database. A document that was not in the plan throws |
| `compute.mjs`, `worker.mjs` | Stage A (every night planned in order by `night.js`, its store held in memory) and stage B (outcomes, through session 1's fence), over several processes |
| `formatters.mjs` | Reuses date formatters inside these processes only, which makes the run about six times faster (session 1's F-1). `marketCalendar.js` is not changed |
| `summary.mjs`, `ranges.mjs`, `steps.mjs`, `render.mjs` | The counts, the ranges, the price steps the scan cannot see, and the tables |
| `parity.mjs` | The parity count (R-13): causes D1 to D6 against the 228's stored records |
| `run.mjs` | The whole offline run, one command |
| `files.mjs` | Writing all of a text, and a file's hash |

## 2. What will be read

| | Collection | Documents |
|---|---|---|
| Snapshot | `dailyBars`, `{symbol}_2026` | 2,485 (2,469 stocks, the 11 sector funds, and SPY, QQQ, DIA, IWM and RSP) |
| | `dailyBarNights` | 243 |
| | `dailySplitFiles` | 243 |
| | **The snapshot** | **2,971** |
| Parity | `setupEvidence`, 228 stocks on 24 sessions, 16 Nov to 18 Dec | **5,472** |

- Project `tradeseven`, from the variable `FIREBASE_PROJECT_ID`. The read refuses to start if the variable names another project.
- **The last night is 18 Dec 2026.** A bar or a split dated later is dropped at the door, counted, and never written to the file.
- Every document is written to the local file as it arrives. A read that breaks off is finished by the same command, which asks
  only for what is not in the file yet. It may ask again for the batch that was on its way, at most 100 documents.
- The file is read back whole before it is given its name. A finished file is never read again.
- What the reader prints holds no key, no address and no text of the database's own errors.

## 3. How each number is made

- **Stage A.** `planNight` is called for each of the 243 nights in order, with what the nights before it wrote. The facts are task
  5.1's own functions, labelled `computed`. The first 54 nights have too short a history to judge anything, so 189 nights can be
  judged.
- **Stage B.** Setups found through 20 Aug, prices through 8 Sep. The stage is handed nothing later, and the summary refuses a
  case that shows an outcome outside the fence.
- **Parallel runs.** Facts are split by night, rows by stock. A test runs the same made-up market with one process and with three
  and compares every file byte for byte. A reviewer did the same with one, two, five and thirteen over all 243 nights.
- **Percentiles** are nearest-rank: always a value that happened.
- **Ranges** (Astra). The main one redraws blocks of 12 consecutive signal sessions with all stocks kept together, 10,000 times from a
  fixed seed; the middle 90% is printed. A block may begin before the first session or run past the last, so every session is
  equally likely; with whole blocks only, the first and last eleven nights would hardly be drawn. Whole stocks are resampled as
  the separate check. Both are descriptive. 105 signal nights are 8.75 blocks' worth, and the tables say so.
- **Ties** are counted for each comparison: the check at the close, the stop band, the check at the entry price, each close against the
  stop, and the closes that fell exactly on the target, the halfway mark or the 20-session high.
- **The parity count.** For each stock and night of the 228's stored records: did the evaluator say the same on the same rule, and if
  not, which bars or which split check made the difference. The record's own bars are judged again as well: a record that does not
  give its own answer again is named, whatever else is there. A difference no cause can make is `unexplained`, and named.

## 4. What was chosen where the go leaves room, before the read

1. **The parity window is 24 sessions, 16 Nov to 18 Dec**: every night the 228's sweep has stored, up to the last night.
2. **Independent cases are marked once, over the year.** A resampling keeps the marks as they are.
3. **The edge of a block.** Astra's words are "blocks of 12 consecutive signal sessions, all stocks kept together". They do not say what
   happens at the first and last nights. Here a block may begin before the first night or run past the last, and is cut short there. This
   is this session's reading, and Astra may want another. It can be changed after the read, on this machine, in minutes.
4. **"Daily-swing third"** is task 5.1's `swingRank` on the night, a rank from 0 to 100 within the list, cut at 33⅓ and 66⅔.
5. **"Result against the sector fund"** is the stock's move less its fund's over the same two moments, in percentage points.
6. **Price steps with no stored split** are counted beside the rows (`steps.mjs`). A spin-off or a special dividend moves a price with
   no split in the vendor's list, so the scan reads the fall as a fall. The 228's path refuses such a window. The count uses the
   evaluator's own 10% line on the vendor's adjusted close. It changes no row (see §7, question 1). A step after 8 Sep is given by its day
   alone, because its size would say how a price moved in months that are reserved.
7. **What is committed** is the summary, the tables and the parity count. The full row file (about 3.7 GB) stays outside git, in
   `C:\Users\fashr\pd-measurements\setup-scan-2026`, with its size and SHA-256 in the report.

## 5. The guard edits, whole

| File | Change |
|---|---|
| `api/_utils/dailyBars/dailyBarsImportGuard.test.js` | Added: `source.mjs`, in `ALLOWED_OUTSIDE` and in the exact list of `list.js`'s importers |
| `api/_utils/researchUniverse.boundary.test.js`, `DAILY_LIST_NAMERS` | Added: `source.mjs` |
| `api/_utils/setupEvidence/setupEvidenceImportGuard.test.js` | Added: `source.mjs` and the measurement's test. This guard sits in a folder kept byte for byte; it is the one file of it that changes, and no product file does |
| `api/_utils/setupScan/setupScanImportGuard.test.js` | **Two lines changed, not only added.** Session 1's guard said nothing outside the folder imports the scan (`toEqual([])`). The measurement is its first reader, so the list is now exactly that one file, and the row's title says so. An addition alone could not do it: an empty list has no line to add to |

## 6. For later tasks

**Task 6.2, sizing (from the founder's ruling).** The scan's stop band is decided in exact decimals, and `stopBand.side` is the
answer. The idea book's own check (`practiceField/contract.js`, `line_distance_out_of_band`) compares a raw number. At a tie the raw
`distance` can read just outside 3% or 8% on a setup whose side is `inside`. So at a tie the sizing task hands the book **the bound itself**,
and not `distance`: `stopBand.min` when `stopBand.tie.at` holds `band_min`, `stopBand.max` when it holds `band_max`.

**The offline setup lab** reads the row file's named readings as they are; the report counts how many are held and why the rest are
withheld.

**Session 3's go must rule** three things, which the report will show the size of: a night that is never completed, facts that are
never stored, and a stock whose sector changes while its case is open.

## 7. For the founder, at the run stop

1. **CTVA's spin-off.** CTVA (Corteva) spun off a company on 1 Oct 2026. The 228's check refuses it for that reason. The vendor states no
   split, so the scan does not see it, and it is not on the "not trusted" list. That list changes only by the founder's ruling. The
   measurement will print every such step in the list and how many rows, setups and outcomes hold one, so the ruling can be made on a
   count.
2. **CMCSA, HON and SPGI cannot show in the parity count.** Their dates are before the oldest session any of the 24 windows holds
   (31 Aug). Zero for them there means the window, not agreement.
3. **What the parity count measures.** All 243 nights' files were fetched on 21 Dec. So cause D1 is the record of that evening against a
   file fetched days or weeks later, not against the next morning's file the live job will read.

## 8. Known limits

- Dividends are in no return, the stock's or the fund's.
- The 228's stocks were already read on these dates in December, so nothing here confirms anything for them.
- A row in the file is about 6 KB as text, larger than the 4.9 KB Firestore would count.
