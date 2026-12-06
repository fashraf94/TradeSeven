# Build report: the nightly save's market searches

**Date:** 5 Dec 2026 · **Branch:** `claude/bench-market-searches` · **Code:** `65bbbcad` (two code commits on `main` `f0dd1f70`; this report is committed after them)

**Status:** built, tested, one real search run. Draft PR; the founder reads CI and merges.

## Verdict

| What | Result |
|---|---|
| Two market searches on every saved night, sent before any stock search | Built. M-1 asks what moved the market (from SPY's move); M-2 asks what moved the sector fund with the largest move. |
| Your rulings Q-1, Q-2, Q-3 | Built as recommended. |
| Your addition: no night file until M-1 has come back | Built. `LATEST.md` says why, and a later run saves the night (late, on a later day). |
| The caps | 32 searches and $0.50 a night. The market searches are never dropped by the fitting rule. |
| Friday 4 December's saved file | Untouched. It still holds its hash under the new code. |
| Tests | 35 rows in the bench file (10 new, 7 changed), all passing. Each planted fault turned its own row red: 33 of 33. |
| Lint gate, full suite | Lint gate clean. Full suite green under CI's Node 20: 1,775 files passed, 16 skipped, exit 0. (A first run by mistake under Node 22 had one red file that is not this branch's; it is red on `main` too. See below.) |
| One real search (Phase 2) | M-1 for Friday 4 December came back: 10 results, none undated, all with text, $0.007 with text extracts. The first real Exa search through this code. |
| Size | 4 code files with 380 changed lines (326 added, 54 removed, from `git diff --stat origin/main...HEAD`), plus this report. Under the review threshold (10 files, 1,500 lines). |

## Preamble

- `git fetch origin` ran first. `origin/main` was `f0dd1f70` at the start and is still `f0dd1f70`, so the branch is current with `main`.
- `claude/bench-market-searches` was cut fresh from `origin/main`. Commits: `df735262` (the build) and `65bbbcad` (three more test rows).
- Files changed: `night.mjs`, `sources.mjs`, `run.mjs` and `nightlySave.test.js`, all in `scripts/bench/nightly-save/`. `store.mjs` did not need a change. No other file changed, and no guard or census test went red.
- No model call, and no production read or write. The one real Exa search (Phase 2) is reported below.
- No fenced file (BUILD_RULES §1) was edited, and none of their functions is called by the new code.

## Your rulings, as built

- **Q-1.** When a move rounds to 0.0%, the query asks what moved it: `What moved Technology stocks on December 4, 2026` (`night.mjs:215-219`). M-1 does the same (`night.mjs:210-214`).
- **Q-2.** On a night that drops text, M-2 is the search whose price, without text, decides how many names fit. If M-2 fails there, no stock search is sent. The night is still saved, and the file says why: `M-2, the second search, did not come back (http_500)` (`sources.mjs:95`). On a night that keeps text, a failed M-2 stops nothing.
- **Q-3.** The sector funds are ranked on the move saved in the file, unrounded. An exact tie goes to the symbol that sorts first (`night.mjs:226-235`).
- **Your addition.** If M-1 does not come back, or reports no cost, that night's file is not written (`run.mjs:157`). `LATEST.md` reads, for example: `M-1, the first search, did not come back (http_500), so this night was not saved. A later run tries it again.` The 10:00 pm run and the catch-up on later runs try the night again. A night saved on a later day is marked late, as before.

## What changed, file by file

**`night.mjs`**
- `SCRIPT_VERSION` is `1.1.0` (`:24`) and `capSearches` is 32 (`:35`). The schema name stays `ft.bench-night.v1`.
- The wording: `marketQuery` (`:210`) and `sectorQuery` (`:215`).
- `largestSectorOf` (`:226`) picks the sector fund with the largest move by size. A fund with no bar, or a bar but no move, is left out.
- `marketPlanOf` (`:245`) builds M-1 (`kind: "market"`) and, when a fund has a move, M-2 (`kind: "sector"`).
  - Each records its fund, its move, and for M-2 its sector. The fund goes in a field named `fund`, never `symbol`, so no reader can take it for a stock.
  - When no fund has a move, it returns M-2's not-sent record, with the reason `no sector fund has a move for this night`.
- `namesThatFit` (`:286`) takes `fixed`, the number of market searches at the front of the plan.
  - With text, M-1's cost is multiplied over the whole plan, market searches included.
  - Without text, the market searches count as already paid.
  - When M-2 was the measuring search, every stock name may be dropped. When it was `S01-A` (no M-2 that night), that name is kept, because its search is already out (`:288`).
  - With `fixed` at 0 the arithmetic is exactly the old one.

**`sources.mjs`**
- `runSearches` (`:46`):
  - It counts the market searches at the front of the plan (`:77`) and counts names only after them (`:85`).
  - It cuts the kept and dropped searches after the market searches (`:101`, `:107`), so a market search can never be dropped.
  - When the first search fails or reports no cost, it sets `firstFailed` and sends nothing more (`:81-83`).
  - A plan holding only M-1 ends after M-1 (`:84`).
- The request records name a market search's fund, sector and move, and a stock search's symbol (`whoOf`, `:36`).
- A failed second search now names itself in the reason (`:95`).

**`run.mjs`**
- `saveNight` sends `[M-1, M-2, ...stock searches]` (`:151-153`).
- It returns without writing when M-1 failed (`:157`).
- When M-2 was not sent, it puts M-2's not-sent record second in `searches.requests` (`:158`).
- The night summary carries each market search's query, outcome, result count and cost (`:176`).
- `LATEST.md` adds one line under each saved night (`:201`), for example:
  `Market searches: M-1 "Why did the US stock market fall 1.5% on December 7, 2026" returned 10 results, $0.007; M-2 "Why did Technology stocks fall 3.8% on December 7, 2026" returned 10 results, $0.007.`
- A quiet night reads: `Picked: none of the 131 names, so no stock search was made. 2 market searches sent, $0.014.` (`:205`). On a night with picks, the searches line says the count includes the market searches (`:209`).

**Nights saved by 1.0.0.** Friday 4 December was saved by script 1.0.0. It has no market searches and records a cap of 30. Nights from 1.1.0 on record 32. `--verify` re-computes each file's hash from its own content only. A read-only check under the new code: Friday's file holds, `contentSha256` `459803040c65…`, file bytes unchanged (`38263398…`).

## Tests

The bench file (`scripts/bench/nightly-save/nightlySave.test.js`) has 35 rows, all passing on Windows. Every network call is a fake.

New rows:
- `:99` a quiet night sends exactly M-1 and M-2, no stock search (this row was changed from "makes no search").
- `:117` the market searches go out before any stock search, with the right labels, kinds, fund, sector and move, the same body as a stock search, and the `LATEST.md` line.
- `:140` the wording: fall, rise and the 0.0% wording for M-1 and M-2; the largest by size; the tie rule in either order; unrounded ranking; funds with no bar or no move left out; Friday's real moves give `Why did Technology stocks fall 3.8% on December 4, 2026`.
- `:159` no sector fund bar: M-1 only, M-2 recorded as not sent with the reason.
- `:174` your addition: M-1 fails (an error, then no cost), so no file; the next session's run saves the night one day late.
- `:291` M-1's cost is projected over all 32 searches: at $0.016 a search, text goes (30 alone would have fit).
- `:303` when not even one name fits, every name is dropped and both market searches still go.
- `:316` a plan of M-1 alone ends after M-1.
- `:349` no sector move: `S01-A` is the measure; five names fit; on a tight cap the name whose search went out is never listed as dropped, and no search is recorded twice.
- `:372` Q-2, both ways.
- `:439` a 1.0.0 night still holds under `--verify`, byte for byte, beside a 1.1.0 night.

Changed rows (new numbers): `:222` reads the stock search by label, version 1.1.0, $0.028 and 4 searches; `:246` 32 searches; `:260` the cap stops at 32; `:274` seven names keep their searches, not eight (still 16 searches, $0.49); `:326` 32 searches, $0.33; `:338` the market searches are among the 5 sent.

### Each row checked by planting its fault

How the check ran:
- Each fault was planted in the code, one at a time.
- The bench file was run with a JSON report, and the file was restored byte for byte after each run.
- Each fault was judged by the exit code and by which rows failed. A fault counts as caught only when every row named for it failed. A load failure would have counted as broken, not as caught; none happened.
- **33 of 33 were caught.** The tree was clean against the commit afterwards.

| Fault planted | Rows that caught it |
|---|---|
| A quiet night sends no market search | quiet night, no sector bar, your addition's row |
| Market searches sent after the stock searches | order, plus 8 more |
| M-2 filed as kind `market`, or a fund filed under `symbol` | quiet night, order |
| M-2's move, or its sector, not recorded | order |
| Fall and rise swapped, in M-1 or in M-2 | order, wording |
| No 0.0% wording: M-1 | quiet night, wording, no sector bar |
| No 0.0% wording: M-2 (Q-1) | quiet night, wording |
| M-2 ranked by signed move, not by size | order, wording |
| M-2: tie to the last symbol; ranked on the rounded size (Q-3); a fund with no bar counted; a fund with no move counted | wording (each) |
| M-2's not-sent record missing | no sector bar, the floor row |
| M-1 fails but the night is still written; no cost not treated as a failure; M-1 fails but the stock searches still go | your addition's row (each) |
| The cap left at 30 | twenty movers, the cap, the 32-search projection, text enough, Q-2, the 1.0.0 row |
| Market searches cut by position, so they can be dropped | 12 rows |
| The text projection leaves out the market searches | the 32-search projection |
| The plain-price fit leaves out the market searches | change 2, "not even one name fits", the floor row |
| The floor always 0 (a name with a search out could be dropped) | the floor row |
| The floor always 1 (a name kept that does not fit) | "not even one name fits" |
| A plan of M-1 alone does not end after M-1 | the M-1-alone row |
| M-2 failing on a text-dropped night does not stop the stock searches (Q-2) | Q-2 |
| `--verify` demands version 1.1.0, or demands market searches | the 1.0.0 row (each) |
| `SCRIPT_VERSION` left at 1.0.0 | kept-as-returned, the 1.0.0 row |
| `LATEST.md`: no market line; no result count | quiet night, order, no sector bar |
| `LATEST.md`: the old quiet-night wording | quiet night, no sector bar |

The spec and runner are `battery/spec.json` and `battery/battery.mjs` in the session scratchpad.

### Lint gate and the full suite

- **Lint gate:** clean at `65bbbcad` (exit 0, WSL, `npm run lint:gate`).
- **Full suite, of record:** WSL, CI's Node 20.20.2 first on the path (CI uses Node 20, `.github/workflows/tests.yml:76`), `TZ=UTC`, 8 workers, under the suite lock, at `65bbbcad`. Exit 0, in 575 s:
  `Test Files  1775 passed | 16 skipped (1791)`, `Tests  43234 passed | 229 skipped (43463)`. The bench file ran 35 of 35.
- **A first run, under the wrong Node (disclosed):** the same suite ran first under WSL's default Node, v22, by my mistake. Exit 1: `Test Files  1 failed | 1774 passed | 16 skipped (1791)`. The bench file ran 35 of 35.
  - The red file was `scripts/idea-page/build-sample-views.test.js`, the row "run from the command line … exits 2 with the usage line" (`:272-279`). It starts Node and expects the usage line alone on stderr, but Node 22 also prints a `punycode` deprecation warning there.
  - It fails the same way at `main` (`f0dd1f70`) under Node 22, and passes 66 of 66 at `65bbbcad` under Node 20. This branch touches nothing it reads.
  - Not fixed here: it is outside this task, and it does not fail under the Node CI uses.

## Limits found

- **A night whose M-1 keeps failing is retried for five sessions, not for ever.** The catch-up looks back five sessions from the current night (`catchUpSessions`, `run.mjs:97`). After that, the night is never saved, like any other missed night.
- **An empty library does not catch up a failed first night.** The catch-up never goes back before the first saved night (as built in 1.0.0). If the very first night's M-1 failed in an empty library, only that evening's 10:00 pm run would retry it. The real library starts on 4 December, so this cannot happen there.
- **"Never dropped" binds the fitting rule, not the $0.50 cap.** If M-1 alone cost more than about $0.45, the cap would refuse M-2. The one measured price is $0.007.
- **A failed M-1 is counted, but not in the month's total.** When M-1 fails without reporting a cost, the run counts it at its $0.05 reservation (`trial.mjs:193`); Exa probably charged nothing. That figure appears only in the run's line in `task.log`. The night file is not written, so the month's total in `LATEST.md` leaves it out.

## Phase 2: one real search

Run on your "run", 5 Dec 2026, about 10:20 pm Central, at `65bbbcad`. **It came back.**

**How it ran:**
- One search: M-1 for Friday 4 December 2026, with text extracts.
- It went through the bench's own `readKeys`, `marketPlanOf`, `windowOf` and `runSearches`, called from the session. No command was added to the script.
- SPY's Friday move was the one Phase 0 read from the saved night. Before sending, the script checked the exact query and the window: 3 December 00:00 to 4 December 23:59:59.999 Eastern.
- The result was written to a temporary folder outside the bench folder (35,779 bytes), which was then deleted.
- Nothing in `C:\Users\fashr\ft-bench` was read or written. Every file there keeps its earlier time, and Friday's file still holds its hash.

| | |
|---|---|
| Query | `Why did the US stock market fall 1.5% on December 4, 2026` |
| Came back | Yes: HTTP 200, in 585 ms, one attempt |
| Results | 10, every one with a text extract |
| Results with no date | 0 |
| Results dated outside the window | 0 |
| Cost, with text extracts | $0.007 (Exa reported `{"total":0.007,"search":{"neural":0.007}}`) |

The first three results, as returned (the dates are Exa's `publishedDate`):

| # | Title | Site | Date |
|---|---|---|---|
| 1 | Sharp drops for Nvidia and other AI stocks wipe out Wall Street's gain for the week | apnews.com | 2026-12-04T05:36:00Z |
| 2 | Dow Jones S&P 500 and Nasdaq market selloff: Why the S&P 500 sinks nearly 1.5% today as Nvidia (NVDA) stock crashes 12% amid 10-Q delay: US economy loses November jobs, Dow slips, Nasdaq in deep red - The Economic Times | economictimes.indiatimes.com | 2026-12-04T16:48:00Z |
| 3 | Stock market today: Dow, S&P 500, Nasdaq sink as AI sell-off deepens, bitcoin falls below $50K | finance.yahoo.com | 2026-12-04T09:04:32Z |

**What it means for the caps:**
- With text extracts, the search cost $0.007, the same as the highlights-only price measured in the Exa trial. So text adds nothing to the price at this measure.
- A full night of 32 searches would cost about $0.22, well inside $0.50, with text kept.
- A quiet night's two market searches would cost about $0.014.
- This is one search. The price of others, and of M-2, is not yet measured.
