# Build report: the nightly save picks any big move

**Date:** 9 Dec 2026 (build prompt of 6 Dec 2026) · **Branch:** `claude/bench-big-move-picks` · **Code:** `c21e9b83` (two commits on `main` `75d5e18a`; this report is committed after them)

**Status:** built and tested. Draft PR; the founder reads CI and merges.

## Verdict

| What | Result |
|---|---|
| A fourth reason to pick a stock | Built. A stock is also picked when its move that night is **6% or more**, up or down, whatever its rank. The size is the founder's ("Go with 6%", 9 Dec), chosen from the Phase 0 measurement below. |
| How the reason is recorded | `big_move`, beside any other reason (`move`, `volume`, results). A name is still picked once. |
| Its searches | The ordinary two: "why did it move", then its news. |
| Order, limits, market searches | Unchanged: most unusual first (rank, then size, then symbol), 15 names, 32 searches, $0.50, and the market searches first and never dropped. |
| `LATEST.md` | The "Why picked" column reads `moved 6.0% or more`. |
| The file | Script `1.2.0`. Schema still `ft.bench-night.v1`. The setting is saved with the other settings, so a reader can tell which rule picked a night's names. |
| The saved nights | Untouched. All three (4, 7 and 8 Dec) still hold under the new code, and their files are byte for byte as before. |
| Tests | 40 rows in the bench file, all passing. 5 are new and 3 changed. Each planted fault turned its own row red: **19 of 19**. |
| Lint gate, full suite | Lint gate clean. Full suite green under CI's Node 20: 1,786 files passed, 16 skipped, exit 0. |
| Size | 3 code files, 150 changed lines (129 added, 21 removed, from `git diff --numstat origin/main HEAD`), plus this report. Under the review threshold (10 files, 1,500 lines). |

## Preamble

- `git fetch origin` ran first, at the start of Phase 0 and again before the build. `origin/main` was `75d5e18a` both times. It held script `1.1.0` (`night.mjs:24` at `main`), so the market searches were in.
- `claude/bench-big-move-picks` was cut fresh from `origin/main`. Its commits:
  - `75921cb0`: the build.
  - `c21e9b83`: one more check in the old-files row (see Tests).
- Files changed: `night.mjs`, `run.mjs` and `nightlySave.test.js`, all in `scripts/bench/nightly-save/`. No other file changed, and no guard or census test went red.
- No model call, no Exa search, and no production read or write.
- The only network use was Phase 0's one price fetch: 143 EODHD requests, described below.
- No fenced file (BUILD_RULES §1) was edited, and the new code calls none of their functions.

## Friday 4 December, as saved

From `C:\Users\fashr\ft-bench\nights\2026-12-04\inputs.json`, read only. Script 1.0.0, saved 1 day late. Nothing was picked: the best ranks were 6th.

| # | Stock | Move | Move rank (of 250) | Volume ratio |
|---|---|---|---|---|
| 1 | ORCL | −9.44% | 9 | 1.87x |
| 2 | AMD | −8.01% | 22 | 0.77x |
| 3 | AVGO | −7.82% | 7 | 0.88x |
| 4 | NVDA | −7.81% | 6 | 0.90x |
| 5 | INTC | −7.22% | 36 | 0.85x |
| 6 | LRCX | −6.85% | 31 | 0.75x |
| 7 | AMAT | −6.53% | 28 | 0.76x |
| 8 | F | +5.83% | 6 | 1.55x |
| 9 | MU | −4.47% | 99 | 0.94x |
| 10 | NUE | +4.28% | 12 | 0.75x |

NVDA's saved move is −7.8103%. Reuters' figure is −7.81%, so the saved prices and the name list hold. At 6%, this night would have picked the first seven, in rank order: NVDA, AVGO, ORCL, AMD, AMAT, LRCX, INTC.

## The measurement, and the size chosen

**The fetch:**
- One price fetch through the save's own `fetchBars` (`sources.mjs:23`): SPY alone first, then the rest, one attempt each, the cap checked first, no request inside a session's hours.
- 143 requests, none failed, sent Wed 9 Dec 2026 between 3:05:24 and 3:05:30 pm Central, after the close.
- Just before it, the script checked three things: `nightly-save.lock` was not held, no experiment was fetching, and it was outside the timer's 7:15–10:30 pm window.
- The bars went to a scratch folder only. Nothing was written to `C:\Users\fashr\ft-bench`.

**The span:**
- Bars from 1 Dec 2023 to 8 Dec 2026, against the save's 400 days. It is the same 143 requests, one series per symbol.
- The save's 400 days would let only about 25 nights rank fully. The longer span covers **507 sessions, 29 Nov 2024 to 8 Dec 2026**.
- Every stock had all 250 moves on every covered night.
- Each night's rows and current picks come from the save's own `rowOf` and `picksOf`.

**A positive control.** The fresh bars, through the same `rowOf`, were checked against the three saved nights (429 rows):
- Status: the same on all 429.
- Move rank: the same on 428. HD on 7 Dec went from 102nd to 103rd.
- Move: the same to four decimals on 427. HON and LRCX moved by 0.003 points or less after a price adjustment.
- The current rules pick the same names on all three nights.
- Volumes differ a little: EODHD revises them after the first print.

**What the table counts:**
- **Crossing:** the move's size is at least the setting.
- **Already picked:** move rank 5 or better, or volume at least 3 times average. Results are left out, because the calendar was not fetched. So "already picked" is a little low, and "added" a little high.
- **Cost:** $0.007 a search, two a name, at most 15 names, 21 sessions a month. The two market searches ($0.29 a month) are not in it.

| Size | Nights with a name crossing (of 507) | Crossing: median / most in a night | Already picked | Added: median night / busiest night | Added: median night, last year / last 24 | Last year's nights adding 2 or fewer | Nights over 15 names (now) | Added cost a month |
|---|---|---|---|---|---|---|---|---|
| 4% | 485 | 5 / 104 (4 Apr 2025) | 1,395 of 3,567 | 3 / 13 | 5 / 7 | 27% | 52 (21) | $1.03 |
| 5% | 430 | 3 / 89 (9 Apr 2025) | 1,081 of 2,049 | 1 / 0 | 2 / 4 | 60% | 33 (21) | $0.48 |
| **6%** | 359 | 1 / 84 (9 Apr 2025) | 823 of 1,285 | **0 / 0** | **1 / 2** | **83%** | 28 (21) | **$0.23** |
| 7% | 282 | 1 / 73 (9 Apr 2025) | 601 of 812 | 0 / 0 | 0 / 1 | 94% | 22 (21) | $0.10 |

- On 9 April 2025 every crossing name already ranked in its own top 5, so the new reason added none.
- The added cost a month is over the two years. For the last year it was $0.32 at 6%, and for the last 24 sessions $0.66.
- Over two years, a month of stock searches costs $0.91 now and $1.13 at 6%.

**What the size does on real nights:**

| Night | Picked now | 6% adds |
|---|---|---|
| Fri 4 Dec | none | 7: NVDA, AVGO, ORCL, AMD, INTC, AMAT, LRCX |
| Mon 7 Dec | TSLA, FDX | 2: MU −6.7%, CHTR +6.5% |
| Tue 8 Dec | CHTR, CMCSA | 1: IBM +6.8% |

**The size chosen: 6% (the founder's "go", 9 Dec).**
- Friday keeps its seven largest moves.
- A median night adds 0 names (two years), 1 (last year) or 2 (last 24 sessions).
- 83% of last year's nights add two or fewer.

## What changed, file by file

**`scripts/bench/nightly-save/night.mjs`**
- `SCRIPT_VERSION` is `1.2.0` (`:24`).
- `SETTINGS.bigMovePct` is `6` (`:32`), placed beside `topMoves`. The night file saves `SETTINGS` whole (`run.mjs:163`), so the setting reaches every new night file with no more code.
- `picksOf` (`:180`) gains one line (`:187`):
  - It pushes `big_move` when the move is a number and its size, unrounded, is at least the setting. Equality picks.
  - It sits after the rank reason and before the volume one, so the reasons read `move`, `big_move`, `volume`, then results.
  - A bar with no move is never picked by size.
- The sort and the cut are untouched (`:195-196`).
- No search code changed. A size-only pick has a move, so `searchPlanOf` already gives it the "why" query (`:278`).

**`scripts/bench/nightly-save/run.mjs`**
- `WHY` (`:191`) gains `big_move: moved ${SETTINGS.bigMovePct.toFixed(1)}% or more`, which reads `moved 6.0% or more`.
- `WHY[r](p)` is called for every reason (`:208`), so without this entry `LATEST.md` would not be written. The battery's M16 shows it.

**`scripts/bench/nightly-save/nightlySave.test.js`**
- A helper, `wildYear` (`:45`). It gives named stocks ten earlier moves of about +9% inside their 250-session window, so a 6–8% move tonight ranks 11th: big by size, not by rank.
- Five new rows in "the big-move reason" (`:255-333`), and three rows changed (below).

## Tests

**The new rows (§2.4 of the prompt):**

| Row | What it checks |
|---|---|
| `:259` exactly at the setting | Calls `picksOf` directly with made-up rows: the fake market's arithmetic never lands exactly on 6.0. +6% and −6% (ranked 40th and 41st) are picked with `big_move` alone. A move just under 6% (it prints as 6.0), ranked 6th, is not picked. A bar with no move is not picked. The setting is 6. |
| `:271` a fall and a rise | MSFT −7% and AMZN +7% through a whole run, both ranked 11th: both picked, by `big_move` alone. The night file saves `bigMovePct: 6` and script `1.2.0`, and its hash holds. |
| `:285` rank and size | AAPL −9% with 4 times its volume: picked once, reasons `move`, `big_move`, `volume`, with one pair of searches. `LATEST.md` reads `move ranks 1 of its last 250; moved 6.0% or more; volume …x its 20-day average`. |
| `:295` the queries | A size-only MSFT gets `Why did Microsoft Corporation (MSFT) stock fall 7.0% on December 7, 2026`, then its news query. AMZN, which also reports after tonight's close, gets the "why" query too: it has moved already. `LATEST.md` reads `moved 6.0% or more` and `moved 6.0% or more; reports after this close`. |
| `:315` more than 15 names | 12 names ranked 1st (moves of 3.0–4.1%) and 8 size-only names (ranked 11th, moves of 6.2–7.8%, up and down). The 15 picks are the 12, larger first, then the three largest size-only moves. The other five are listed past the limit in size order, and `LATEST.md` lists them too. 32 searches. |

**The rows changed:**
- `:221`, the change-1 row: MSFT's +8% now also carries `big_move`. Its reasons read `move`, `big_move`, `results_after_close`.
- `:247`: the version pin is `1.2.0`.
- `:531`, the old-files row:
  - It now saves a 1.0.0 night (no searches, a cap of 30, no setting) and a 1.1.0 night (no setting) beside a 1.2.0 night.
  - All three hold under `--verify`, and the two old files stay byte for byte.
  - Commit `c21e9b83` adds a small 1.1.0-shaped file whose hash was taken with the code before this build (`:556`). The row's other old files are sealed by the code under test, so without this pin a change to the hash itself would pass the row while breaking every saved night. M19 below is caught only by this pin.

**Planted faults.**
- The method: each fault is planted in the working file (the code was committed first), the bench file is run, and the file's exact bytes are put back. The planting script checks that each fault's anchor text occurs exactly once.
- A fault counts as caught when the run fails and every row it names is red.
- The bench file was green before and after the battery: 40 of 40.

| # | Fault planted | Named row(s) | Result |
|---|---|---|---|
| M1 | Equality no longer picks (`>` for `>=`) | exactly at the setting | caught |
| M2 | The rounded move is compared, not the saved one | exactly at the setting | caught |
| M3 | Sign, not size: only rises count | exactly at; fall and rise; the queries | caught (5 rows red) |
| M4 | A name picked by rank does not also get the size reason | rank and size; change 1 | caught |
| M5 | A name with two reasons is picked twice | rank and size | caught (8 rows red) |
| M6 | A size-only pick gets the results query | the queries | caught |
| M7 | A big mover that reports after the close gets the results query | the queries | caught |
| M8 | The order puts size before rank | more than 15 | caught |
| M9 | The limit lets 16 through | more than 15; twenty movers | caught |
| M10 | The names past the limit are not listed | more than 15; twenty movers | caught |
| M11 | The size is 5, not 6 | exactly at; fall and rise; rank and size; the queries | caught (5 rows red) |
| M12 | The version is not raised | fall and rise; every result kept; old files | caught |
| M13 | The rank rule widened to 6th | exactly at (the just-under name) | caught |
| M14 | A bar with no move is picked by size | exactly at | caught |
| M15 | `LATEST.md` says `6%`, not `6.0%` | rank and size; the queries | caught |
| M16 | `LATEST.md` has no words for the reason | rank and size; the queries; more than 15 | caught (19 rows red: the run throws) |
| M17 | The setting is not saved in the night file | fall and rise; old files | caught |
| M18 | `--verify` demands the new setting, so 1.0.0 and 1.1.0 files fail | old files | caught |
| M19 | The hash itself changes, so every saved night would fail | old files (the pinned hash) | caught |

**The saved nights, under the new code.**
- `verifyAll` was called on `C:\Users\fashr\ft-bench`, read only, with the code at this branch. All three nights hold: `2026-12-04` (script 1.0.0), `2026-12-07` and `2026-12-08` (1.1.0).
- Their files' SHA-256 are unchanged from before Phase 0:
  - `38263398…`
  - `209d81e5…`
  - `d72e6077…`

**Lint gate and full suite.**
- Both ran in a private WSL worktree at `c21e9b83`, under CI's Node 20.20.2 with `TZ=UTC`. `main` has not moved, so the branch is the merged tree.
- `npm run lint:gate`: exit 0.
- The full suite, once:
  - Run with `--maxWorkers=8` under `flock`, with `node --version` written into the log.
  - Result: `Test Files  1786 passed | 16 skipped (1802)` and `Tests  43958 passed | 229 skipped (44187)`, exit code 0, 444 s.
  - The bench file ran 40 of 40.

## Limits found

1. **On a busy night, size-only names usually fall past the limit.** The order is rank first, and a size-only name ranks 6th or worse. On 4 Nov 2026, MU (−7.0%, ranked 34th) would have been the 42nd name: listed, not searched. The prompt keeps this order.
2. **A name that reports after tonight's close and also moves 6% now gets the "why" query, not the results query.** `onlyAfterClose` needs that report to be the only reason (`night.mjs:259`). This follows §2.1: its searches are the ordinary ones, and it has moved already.
3. **The measurement's own limits.**
   - It uses today's 131 names over the past two years.
   - It uses revised volumes, not the first print the save would have seen.
   - It leaves results out.
4. **The "exactly at the setting" row calls `picksOf` directly.** A whole run cannot land a move on exactly 6.0%.
5. **Phase 3 (after the merge).** A run from the main checkout makes no request only when the last completed night is already saved. I will run it only then, and otherwise say so and wait.
