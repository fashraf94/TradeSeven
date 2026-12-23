# The price-move wake: the review record (rule version `plan-wake/2`)

Date: 23 Dec 2026, US Central. Branch `claude/plan-wake-moves`. The build record is
`20261223_PLAN_WAKE_MOVES_BUILD.md`; its section numbers are used below. Cost: $0.

## 1. The verdict first

| | |
|---|---|
| The reviewer | One fresh session on Sonnet 5.6 (`claude-sonnet-5-6`), read-only. The builder was Fable 5.2: a different model, as the go asks |
| Its verdict | "Ready after fixes. No blocker." |
| Its findings | Ten, MV-1 to MV-10. Three fixed in the code (MV-3, MV-6, MV-9). One answered in comments and asked of the founder (MV-2). One answered by making the count write the table itself, and asked (MV-4). One pinned as a known limit by tests, and asked (MV-1). One was "the records do not exist yet" (MV-5): they do now. Three stated in the records (MV-7, MV-8, MV-10), one of them also a question (MV-8) |
| A second look, at the fixes only | A second fresh session on the same model read only what changed after the first review. Its verdict: "Ready after fixes; no blocker." Seven findings, MV-11 to MV-17: two fixed in the code (MV-12, MV-13), three in the wording (MV-11, MV-15, MV-16), two recorded as limits (MV-14, MV-17) |
| What no reviewer read | The fixes for MV-11 to MV-17 themselves (about 30 changed lines of code), and the three test rows added after the planted bugs. The fixes are checked by the rows named in sections 4 and 5 and by the planted bugs, all run on the final code |
| Planted bugs | 119 on the final code, run on Linux: the builder's 85, the first reviewer's 24, the second reviewer's 10. 116 were caught at first. Rows were added for two that got through, and both are now caught: **118 of 119**. The one that still gets through is in the count script's last step, which no test runs (section 6) |
| What the founder is asked | Four questions: build record, section 4 |

## 2. How the review ran

**The first session** was given the two pages word for word (the build prompt of 22 Dec 2026 and the go of 23 Dec 2026),
the whole diff of the build as it stood (36 files) and, as its own file, the whole diff of
`api/_utils/planWakes/rules.js`, which the prompt says it must read in full. It was told to check each ruling as built,
to judge whether each test would fail if the code were wrong, and to write planted bugs. It was not given the builder's
conclusions.

It changed nothing in the worktree. It left probe files only outside the repository. One of its probe commands was
refused by this PC's permission check; it did not retry it another way.

What it did, by its own account:

- Read all eight changed parts of `rules.js`.
- Ran the changed tests on Windows: green, but for one row of the nightly prices' guard that is red on Windows only
  (line endings; green on Linux). The two replays: 32 of 32.
- Confirmed the dark test's fixture is truly rule version 1's: it ran the dark row against main's own product code.
- Confirmed the replay of the number of record walks the real rule, and that its one stand-in for the market calendar is
  a cache of the real functions.
- Confirmed nothing forbidden was touched, and that no product file of the wake imports the nightly prices.

**The second session** was given the same two pages and the exact difference between the code the first session read
and the code after its findings were acted on (12 files, 311 lines added and 57 removed). It was told the builder's
claims about each fix and told to check them, not believe them. It also changed nothing in the worktree. It ran the six
changed test files on Windows (214 rows, green) and wrote its own probes outside the repository for three of its
findings.

## 3. The first review's findings, and what was done

| Finding | The reviewer's grade | What it found | What was done |
|---|---|---|---|
| MV-1 | Should fix, or get a ruling | Ruling 10's repair still depends on which run writes first when the two runs list different wakes: one read one more date and lists one more wake. Written second, that longer list is refused whole | **A ruling is asked** (build record, section 4, question 1). A fix was written (write only the missing part of a list) and taken out again: it is exactly what three accepted tests of task 3.1 forbid (`api/_utils/planWakes/store.test.js:125-140`), and they went red. The code is as the reviewer saw it. The limit is said in the code (`api/_utils/planWakes/store.js:200-208`) and pinned by seven rows (`api/_utils/planWakes/store.moves.test.js:210-279`). See MV-11 below: the first wording of this limit was too kind |
| MV-2 | Fix the comments; ask the founder | "A plan made after the night's session is not woken by that night's move" is a rule nobody asked for, and the comments described it wrongly: a plan made at 9 PM Eastern on the night's own day IS woken | The comments now say what the code does (`api/_utils/planWakes/rules.js:54-63`, `:125-131`, `:663`), and so does the row's title (`api/_utils/planWakes/rules.moves.test.js:368`). The rule itself is question 2 |
| MV-3 | Should fix | A stock read for a plan the rules then cannot judge, with no stored document, held the night `partial` while the summary said no stock was missing | Fixed: the run decides "waiting" from the rules' own count of the stocks a move was asked for (`api/_utils/planWakes/run.js:221`). Row `api/_utils/planWakes/run.moves.test.js:290`, with its control |
| MV-4 | Should fix, or ask | The table of move nights in the repository is a result of the count, and no committed code made it | The count now writes the table itself, as its third file (`scripts/experiments/plan-wake-moves/count.mjs:277-283`; row `scripts/experiments/plan-wake-moves/count.test.js:186`). The count was run again by hand: its `moves.json` is byte for byte Phase 0's, and the committed table equals the new file value for value. Whether the table may stay is question 3 |
| MV-5 | Expected | The two records did not exist yet | Written |
| MV-6 | Note | Run 1 makes a move wake; run 2's read of the stored facts fails; the night's record then said "0 woken by a move", and the night script said "no plan was woken by a move" | Fixed: a run whose read failed finds the stored move wake by id and counts it, up or down from the wake's own move (`api/_utils/planWakes/rules.js:668-669`). The night script's line no longer says no plan was woken (`scripts/plan-wake-night.mjs:66-69`). Rows `api/_utils/planWakes/rules.moves.test.js:215`, `api/_utils/planWakes/run.moves.test.js:355`, `scripts/plan-wake-night.test.js:164` |
| MV-7 | Note | After the switch is turned on and off again, a move wake still open puts `wokenBy.unusual_move` back on a night with no `moves` block | Stated (build record, section 5, item 7); the row now asserts it (`api/_utils/planWakes/rules.moves.test.js:529`) |
| MV-8 | Note; a question for the founder | The order of the stored dates decides which run's read the fact sheet takes; the store's order test sorts before it compares | Question 4. The order test also asserts the order itself: the later writer's entry is last (`api/_utils/planWakes/store.moves.test.js:142`) |
| MV-9 | Note | The summary's "out of how many" left out plans whose owner is not admitted and plans that cannot be judged, and the script called the number "followed plans" | Fixed to the letter of decision E: the summary counts every followed plan (`api/_utils/planWakes/rules.js:367`), the share is taken of that (`scripts/plan-wake-night.mjs:74-75`), and the script prints both numbers, each as itself (`scripts/plan-wake-night.mjs:54`). Rows `api/_utils/planWakes/rules.moves.test.js:426`, `scripts/plan-wake-night.test.js:157` |
| MV-10 | Note | The wake census gained two lines beside the row the go asked for | Named in the build record (section 10) and in the stop report |

## 4. The second review's findings, and what was done

| Finding | Its grade | What it found | What was done |
|---|---|---|---|
| MV-11 | Should fix | The pinned limit of MV-1 was described as better than it is. The comment, the test's header and the founder's question said the refused list is "counted" and that "the next run or the next night" makes it good. The night keeps one record: once the other run's record has completed the night, the refusal is in no document, in either order of the two records, and that night decides nothing again | The three texts now say so (`api/_utils/planWakes/store.js:200-208`; the build record's question 1, which also says plainly that two terms of the go are not met in this case). A row pins what the night's record keeps (`api/_utils/planWakes/store.moves.test.js:260`). The code is unchanged: the way the night's record is kept is task 3.1's |
| MV-12 | Should fix | A document the run could not use, sitting at the move wake's id, was counted as a plan "woken by a move" while the plan was not woken | Fixed: a stored document counts only when it is the plan's own move wake and stands, open or closed by its check (`api/_utils/planWakes/rules.js:652`, `:668-669`). On the path where the move is known and beyond the line, nothing is made over such a document, and the night counts it under a new reason, `wake_unusable` (`:676-685`, `api/_utils/planWakes/moves.js:30`). The night script says LOOK AT for it (`scripts/plan-wake-night.mjs:73`). Rows `api/_utils/planWakes/rules.moves.test.js:235`, `scripts/plan-wake-night.test.js:173` |
| MV-13 | Note | A failed read held the night `partial` even when no stock was asked for a move | Fixed: nothing waits unless a stock was asked (`api/_utils/planWakes/run.js:221`). Row `api/_utils/planWakes/run.moves.test.js:376`, with its control |
| MV-14 | Note | "Followed plans" leaves out a stored plan that cannot be read at all | Stated in the code (`api/_utils/planWakes/rules.js:366`) and in the build record (section 7). Such a plan is counted `plans.unreadable` on the same record |
| MV-15 | Note | The night script's line for a failed read said "it asked no stock for a move" under a line saying a move was asked for three plans | Reworded: "that run knew no stock's move"; the facts line now says "followed stocks a move was asked for" (`scripts/plan-wake-night.mjs:55`, `:69`). The rows that pin the lines were changed with them |
| MV-16 | Note | "Its two other files (which name stocks)" was wrong: only `moves.json` names stocks | Corrected in the table's header (`api/_utils/planWakes/__fixtures__/movePatterns.js:9`) and in the build record |
| MV-17 | Note | Two more ways a later run can under-report: its stored fact now says quiet or not known for a stock an earlier run woke a plan for; or the plan can no longer be judged | Recorded as a known limit (build record, section 7) and pinned (`api/_utils/planWakes/rules.moves.test.js:280`). The wake stands and the plan stays woken; only the night's `moves` counts follow the later read |

Its other answers: with the switch off nothing in the changes alters what the job reads, writes or reports; it found no
new row that would pass with its code wrong; and on MV-1 it said the pinned limit is "not to the letter" of the go, and
that stopping to ask is still reasonable because the fix collides with task 3.1's rule.

## 5. Test honesty

Both sessions asked of each test whether it would fail if the code were wrong. The gaps they named, and the rows added:

| Gap | Row added |
|---|---|
| No row for a plan whose check was answered and its date not moved, on a hard night | `api/_utils/planWakes/rules.moves.test.js:347` |
| Ruling 10's rows give both runs the same list but for the dates, and none has a request beside the dates | Beside a request: `api/_utils/planWakes/store.moves.test.js:281`. Different lists: the pinned limit, `:210-279` |
| The echo after a report: no row for a report wake that was withdrawn, none for a report dated on a closed day | `api/_utils/planWakes/rules.moves.test.js:462`, `:472` |
| No row for a stored document the nightly prices rebuilt later | `api/_utils/planWakes/moves.test.js:236` |
| The night script: no row for exactly one followed stock with no document | `scripts/plan-wake-night.test.js:115` |
| The rows for MV-1 pin the write alone, not the night's record | `api/_utils/planWakes/store.moves.test.js:260` |
| The echo after a report on a run whose read failed; a stored wake with no readable move | `api/_utils/planWakes/rules.moves.test.js:265` |
| A later run with another "not known" reason beside a stored wake | `api/_utils/planWakes/rules.moves.test.js:280` (the limit, pinned) |
| A failed read with no stock asked | `api/_utils/planWakes/run.moves.test.js:376` |
| A quiet night with a move down, or flat, asked of the rules (found by planted bug B-36) | `api/_utils/planWakes/rules.moves.test.js:115` |
| The echo after a report counted from the calendar's date alone, with no report wake beside it (found by planted bug P-04) | `api/_utils/planWakes/rules.moves.test.js:486` |

Two gaps stay open, and are said in the build record's known limits: no row for a stored plan with no usable id among
the followed plans (MV-14), and no row for the count script's last step, which reads the saved file and writes its three
files to disk (it was run by hand).

## 6. Planted bugs

A planted bug is one small wrong change, made to the code alone, with the tests then run on Linux. It counts as
**caught** when a test fails. It **got through** when every test passes. A run that crashed or timed out is neither: it
is run again, never counted.

All 119 were run on Linux (Node 20, UTC) on the code as committed at `52aa24d1f`: each bug first against the
tests of its own file, then, if those passed, against the wake's whole targeted set (762 rows, green with no bug
planted). None crashed or timed out. The 3 that got through were run again at `138cddf7f`, after rows were
added for 2 of them (test files only; the code did not change; 765 rows).

| List | Planted | Caught at first | Caught after the added rows | Still gets through |
|---|---|---|---|---|
| The builder's | 85 | 84 | 85 | 0 |
| The first reviewer's | 24 | 23 | 24 | 0 |
| The second reviewer's | 10 | 9 | 9 | 1 |
| **All** | **119** | **116** | **118** | **1** |

| File the bug was planted in | Planted | Caught |
|---|---|---|
| `api/_utils/planWakes/gate.js` | 1 | 1 |
| `api/_utils/planWakes/model.js` | 4 | 4 |
| `api/_utils/planWakes/moves.js` | 19 | 19 |
| `api/_utils/planWakes/rules.js` | 40 | 40 |
| `api/_utils/planWakes/run.js` | 16 | 16 |
| `api/_utils/planWakes/store.js` | 14 | 14 |
| `api/cron/plan-wake.js` | 2 | 2 |
| `scripts/experiments/plan-wake-moves/count.mjs` | 7 | 6 |
| `scripts/plan-wake-night.mjs` | 15 | 15 |
| `src/config/planWakeFlags.js` | 1 | 1 |

**The three that got through at first, each one:**

| Bug | Planted in | What it breaks | Why it got through | What was done | Run again |
|---|---|---|---|---|---|
| B-36 | `rules.js` | A quiet night with a move down, or flat, falls through and makes a wake | Every quiet fixture the rules were asked about moved up; the pure decision had the row, the rules did not | Row added: a quiet night down, and a flat one, are quiet (`api/_utils/planWakes/rules.moves.test.js:115`) | caught |
| P-04 | `rules.js` | The echo after a report: a report dated on a closed day is no longer counted on the session it falls due | In the closed-day row the same run also made the report's own wake, and the echo is counted from that wake as well, so the calendar's date was never the only source | Row added: a report dated on a closed day from before the plan was made, which makes no wake, so only the calendar's date can count it (`api/_utils/planWakes/rules.moves.test.js:486`) | caught |
| Q-09 | `count.mjs` | The count's run writes two of its three files: no table of move nights | The count's last step reads the saved 2026 file and writes to disk; no test runs it. The making of the three files is tested (`scripts/experiments/plan-wake-moves/count.test.js:186`); the loop that writes them is not | Left as it is, and said: build record, section 7. The step was run by hand, and the three files exist. The count is an offline experiment; the job never runs it | got through |

**Cut again (10).** These named a line a fix had changed; each is the same bug on the new line: B-23, B-26, B-53, B-58,
B-72, B-73, B-78, P-07, P-17, Q-04. All were caught.

**The reviewers' own guesses.** They marked 10 of their bugs "may survive". At first: P-03 caught, P-04 got through,
P-11 caught, P-13 caught, P-22 caught, Q-02 caught, Q-03 caught, Q-05 caught, Q-09 got through, Q-10 caught.

## 7. What was run again after the fixes

- The targeted tests on Linux (Node 20, UTC), on the final code with main merged in (`52aa24d1f`): 34 files, 1,009 rows,
  all green (the wake folder, the job's tests, the night script, the count, and the guard and census files the build
  touches or could trip).
- `eslint` on every changed file and the repo-wide lint gate: exit 0.
- Every planted bug of all three lists, on the final code. Some named lines the fixes had changed, and were cut again as
  the same bug on the new line; section 6 says which.
- After the planted bugs: three rows added in one test file (`138cddf7f`; no code changed). The wake's set ran green on
  Linux with them, 765 rows, and the three bugs that had got through were run again.
- The full suite, once, on the branch with main merged in and the three rows: build record, section 1.
