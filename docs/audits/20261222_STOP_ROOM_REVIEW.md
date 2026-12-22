# Build review: room below the stop (beta task 5.4)

**Date:** 22 Dec 2026 (the review ran 21 to 22 Dec) · **Branch:** `claude/stop-room` · **First code reviewed:** `69c0b3452` · **Second:** `b1262a9f3` · **Final code:** `df53ca813`
**Report:** `20261222_STOP_ROOM.md` beside this file.

`BUILD_RULES` section 2 asks for a review at 10 files or 1,500 lines. This branch has more of both.

## In short

- **No blocker.** The reviewers reported 10 major findings. Three were about what the report said. The other seven were tests that could not fail.
- **Two findings changed a printed number.** Days with an unknown stop were counted as covered ("66 of 68", now 59 of 61). The worst loss by day under the first-window rule read $544, now $899.
- **One real crash was found and fixed.** The run would have stopped on a valid stop whose opening volume is unknown. No stop in either run has that.
- **The headline numbers were recounted from the raw saved files** by a reviewer who had not read this code. They came out the same.
- **250 of 251 planted bugs are caught** on the final code. The one left cannot change a result.

## Who looked at what

Each reviewer worked on a separate full `git archive` snapshot, read-only on git and on the working tree. Each was given the founder's two documents word for word.

| Reviewer | Job | Result |
|---|---|---|
| B, blind recount | Recompute the headline numbers from the raw saved files, before reading any of this code | Every headline number the same; 4 differences to settle |
| A, the letter | Definitions, the date fence, missing facts, labels, boundaries | 0 blockers, 3 major, 10 minor, 4 nits |
| Refuter 1 | Try to prove A's and B's findings wrong | None wrong on its basic fact; 7 partly refuted, 2 unreachable on this data |
| C, planted bugs | 202 planted in `69c0b3452` | 87 caught, 115 not. The prompt's six were all caught; the tables and counts were mostly untested |
| Refuter 2, on `b1262a9f3` | Try to prove C's findings wrong; attack the fixes; recount the new tables from the stop files with separate code | C: 12 confirmed, 1 partly. Fixes: 0 blockers, 0 major, 2 minor, 6 nits. Every recounted cell the same, except four range ends that differ by random draw |

## Findings and what was done

| Id | Finding | Verdict | Done |
|---|---|---|---|
| A-1, B-1 | The earlier run's stand-in reads "76 of 76"; the 132 stops left out have daily bars on disk, and the run's worst stop is among them | CONFIRMED, major | Said in the report with the fuller count, 207 of 208. Not computed in the code: the app's calendar holds no 2025 day |
| A-2 | Dollar losses were shown by trade only | CONFIRMED, major | Counted four ways, with ranges by day; the bands' losses too. The reviewer's own by-day count of 56 was wrong; it is 58 |
| A-3 | A day with an unknown stop counted as covered | CONFIRMED against the module's own header, major; PARTLY as a breach of rule 7 | Such a day is undecided and left out of the share. "66 of 68" became 59 of 61 |
| A-4, B-2 | The summary recorded the wrong random seed | CONFIRMED, minor | Whole numbers are no longer rounded |
| A-5, B-4 | A flat 1.50 covers 225 stops, not 226 | CONFIRMED, minor | The room is kept whole; the report says so |
| A-6 | "Entries each band accepts" were finished trades only | PARTLY | Relabelled: 116 finished of 131 |
| A-7 | Tables did not say they leave out selling cost | CONFIRMED, minor | Said in the titles and on the first page |
| A-8 | A missing average range or cost became "no room" | CONFIRMED in the code, unreachable on this data | Now Follow, with the reason |
| A-9 | "Most of the window" was false for 14 of 23 stops | PARTLY: the label was wrong, the cause right | Counted: 6 to 50 mornings, none after 12 June |
| A-10 | A cap that is not the tightest was not counted | PARTLY | Both counts are printed |
| A-11 | The 95% of the measured room is built in | Already said in the draft | Said under the table as well |
| A-12 | `plannedLossOf` answered for any basis | PARTLY, minor | It refuses all but Astra's two. The stored-open comparison is summed in the experiment |
| A-13 | A missing open read as "hid nothing" | CONFIRMED in the code, unreachable on this data | Counted apart |
| A-14 | "Stops at or past it" counted days in the by-day row | CONFIRMED, nit | "Rows at or past it" |
| A-15 | The table header promised more than it did | PARTLY, nit | Header corrected; no figure hidden |
| A-16 | The earlier run's `trades.json` is not on its hash list | PARTLY: disclosed already | The trades are now read from the listed file. No figure moved |
| A-17 | Two date and price edges had no test | CONFIRMED, nit | Two rows |
| B-3 | Some range ends move with the random draws | CONFIRMED, minor | 20,000 draws, and the report names the ends that still move |
| C-1 | The run's own cross-check stopped on a valid stop with an unknown volume | CONFIRMED, minor, a real defect | Both sides are now asked about the same stops |
| C-2 to C-8 | The tables' cells, the band counts, which measured room is which, the position and loss columns, the ranges, the run's folder checks and the known totals had no test that could fail | CONFIRMED, major (7) | Rows for each, worked by hand; the run's checks are open to tests; nine more given figures are printed beside this code's |
| C-9 to C-11 | The stop file, the reserved date's edge, the opening volume and `plannedLoss.js` edges were untested | CONFIRMED, minor (3) | Rows for each |
| C-12 | The importer row could time out on a busy machine | PARTLY | It reads the repo outside the row |
| C-13 | A rounding guard did nothing, and its comment was wrong | CONFIRMED, harmless | Removed |
| F-1 | By day, the worst loss left out known stops on a day that also held an unsized one | Minor | $544 is now $899, and a note under the table says who is counted where |
| F-2 | A test of "each trade has its own past" would pass if a trade saw a later fall | Minor; the code was right | The row now puts a fall between the two nights |
| F-3 | Four table sections and "independent" could be swapped unnoticed | Nit | Rows for each |
| F-4 | A sale exactly at the plan, or a measured room below zero, would stop the run | Nit; neither happens here | One rule on both sides |
| F-5 | Two of the given figures are the prompt's, printed as Astra's | Nit | Relabelled |
| F-6 | Three labels were unclear | Nit | Relabelled |
| F-7 | A setup with an unknown side counted as "taken out" | Nit; none here | It is counted as unknown |
| F-8 | In the summary file, "worst times the plan" by day was the largest loss's ratio | Nit | It is the worst ratio |

**One step short of the rule:** F-1 to F-8 came from the second refuter, with a repro for each, and were not handed to a third. I took all eight as right. Undoing any of the fixes for F-1 to F-4, F-7 or F-8 turns a test red (bugs H01 to H15 below). F-5 and F-6 are labels.

## Planted bugs, on the final code

251 bugs were planted one at a time in eight copies of the final code. Before and after the run, all 131 tests passed in every copy.

| File | Planted | Caught |
|---|---|---|
| `stops.mjs` | 37 | 37 |
| `views.mjs` | 37 | 37 |
| `sizes.mjs` | 53 | 52 |
| `band.mjs` | 26 | 26 |
| `render.mjs` | 23 | 23 |
| `run.mjs` | 51 | 51 |
| `plannedLoss.js` | 23 | 23 |
| `settlement.js` (an app file made to import `plannedLoss.js`) | 1 | 1 |

- **The prompt's six were all caught:** an adjusted close used as a trigger; a missing price read as zero shortfall; the deadline's settlement sale counted as a stop; days counted as trades (and the reverse); a later entry of the same stock counted as independent; a still-running trade finished.
- **The one left (Z18):** "at most the plan" became "under the plan". The limit sits a billionth past the plan, so only a sale exactly on that point would differ.
- **Two were caught by an error, not a failed comparison:** S19, where the test found a missing value, and F23, where the run's own cross-check stopped it.
- **Two got through this run and were closed after it:** H14 and H15, both labels in the tables. Two checks were added to the tests, no code changed, and both were planted again and caught.
- **An earlier round on `b1262a9f3`** planted 236 and missed three: R11, F20 and F30. Those have tests now and are among the 251.
- No run crashed or timed out.
- **What these runs hid:** they gave each test 60 seconds. The normal limit is 5. The first full suite, on `b07c75331`, failed for that reason alone: six of this task's own tests timed out while eight workers shared the machine, and all 48,237 others that ran passed. The same commit passed all 131 when run alone, the slowest in 3.4 seconds. The file now has a 30-second limit, as the 5 December experiment's tests do. No measuring code changed.

## What the review did not cover

- The December replays themselves, beyond the stops, fills and closes read here. The sector fund returns are taken as saved.
- One slip: the blind recounter printed one stock's daily row for 4 December while looking at a file's shape. It entered no number.
- One reviewer ran a single read-only `git diff` in the real folder, though told to touch no repository. It changed nothing.
