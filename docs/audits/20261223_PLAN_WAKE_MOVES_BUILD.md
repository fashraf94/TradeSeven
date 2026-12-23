# The price-move wake: the build record (rule version `plan-wake/2`)

Date: 23 Dec 2026, US Central. Branch `claude/plan-wake-moves`, cut from main at `6ccb7a14e` (the merge of pull request
1216); main was merged in again at `c267a74da` (the merge of pull request 1221, the archetype's read) before the final
checks, with no conflict. The build prompt is "The price-move wake: an unusual move in a followed stock wakes research
the next morning" (plan thread, 22 Dec 2026): its rulings 1 to 10 stand. The go is "The price-move wake: Phase 0
accepted, the rulings, and the go" (23 Dec 2026): decisions A to F, three corrections to the prompt, and six further
rulings. Where the two pages differ, the go rules. Phase 0's report is outside the repository
(`pd-measurements/plan-wake-moves/20261223_PLAN_WAKE_MOVES_PHASE0.md`). The review of this build is
`20261223_PLAN_WAKE_MOVES_REVIEW.md`.

No model call, no search, no vendor call, no read or write of the live database, no request to the live site, no rules
deploy, no switch turned on: $0. Every read of a stored fact in a test is a double's.

## 1. The verdict first

| Check | Result |
|---|---|
| The build of the prompt's section 3 | Built: the pure decision, the reason lifted under rule version 2 behind its own switch, the repair of ruling 10, the run's one read, the night script's lines, the count script with its test, the replay with the number of record |
| The switch | `PLAN_WAKE_MOVES_ENABLED = false` (`src/config/planWakeFlags.js:41` VERIFIED). Nothing was turned on |
| The dark test, on task 3.1's whole replay | VERIFIED: all 221 replayed nights decide exactly as rule version 1 decided them, but for the version stamp (`api/_utils/planWakes/replay.test.js:436-448`). The version 1 answers were made by version 1's own code before version 2 was written (`__fixtures__/replayV1Digests.js`); the reviewer checked that against main |
| The switch off reads nothing new | VERIFIED: zero reads of `dailyRiskFacts`, no `wokenBy.unusual_move` and no `moves` block, for six values that are not the literal `true` (`api/_utils/planWakes/run.moves.test.js:62`); the store ends exactly as it would with no stored fact at all (`:83`) |
| The number of record | **4.564 paid checks per plan per 21 sessions with no peers, 4.657 with three**, by the real rule. Phase 0's stand-in said 4.56 and 4.66: the same to the second decimal, inside the 0.05 line. Pinned (`api/_utils/planWakes/replay.moves.test.js:187`) |
| The full suite (Linux, Node 20, UTC, 8 workers) | **Green.** Run once, in WSL, at `13ddb4a0e` (the code, the three added rows and both records; only this line changed after it): 1,979 files, 1,963 passed and 16 skipped by design (browser, emulator and golden-capture files; none is this build's); 50,949 rows, 50,718 passed, 231 skipped, 0 failed; 567 s. This build's own test files and the guards it touches: 29 files, 788 rows, none failed, none skipped |
| Lint | `eslint` on every changed file and the repo-wide `lint:gate`: exit 0 |
| The fresh review, on another model | Done: one fresh session on Sonnet 5.6 (`claude-sonnet-5-6`), read-only. Its verdict: "Ready after fixes. No blocker." Ten findings (MV-1 to MV-10): six acted on in code, tests or records, four put to the founder as questions (section 4). A second fresh session on the same model then read only the fixes: "Ready after fixes; no blocker", seven findings (MV-11 to MV-17): two fixed in code, the others in the wording or recorded as limits. The review record has each one |
| Planted bugs | 119 on the final code, run on Linux: the builder's 85, the first reviewer's 24, the second reviewer's 10. 116 were caught at first. Rows were added for two that got through, and both are now caught: **118 of 119**. The one that still gets through is in the count script's last step, which no test runs (section 7). The review record, section 6, has each one |
| Fenced files, the market calendar, `firestore.rules`, `vercel.json`, task 3.2's folder, the nightly prices' product files, the fact sheet's product files | None touched. VERIFIED by the list of changed files (section 10) |
| The protected-store list | Unchanged: the repair adds no write line, and `compositionProtectedStores.scan.test.js` passes |

**Four questions wait for the founder (section 4).** None blocks the merge while the switch is off.

## 2. What was built

| File | What it does |
|---|---|
| `api/_utils/planWakes/moves.js` (new) | The pure decision. One stock, one night, one stored document in; out comes "a wake, with the move of record", "quiet", or "not known" with its reason. No clock, no store, no network. It imports the "not trusted" list and the model, and nothing of the nightly prices |
| `api/_utils/planWakes/model.js` | The version is `plan-wake/2`; `unusual_move` is no longer reserved; its key is the stock and the night |
| `api/_utils/planWakes/rules.js` | Step (4) of a followed plan's night: the plan's own stock is asked once; a move beyond the line makes one `open` wake keyed by the stock and the night, with `facts.move`. The night's counts gain `wokenBy.unusual_move` and a `moves` block. Without `moves` handed in, nothing of this is asked |
| `api/_utils/planWakes/store.js` | `readMoveFacts`: the one batched read by id. And the repair of ruling 10 in `applyPlanWrites` |
| `api/_utils/planWakes/run.js` | Reads the facts only when the switch is on, hands them to the rules, and holds the night `partial` while a stock's document is not there and a run is left |
| `api/_utils/planWakes/gate.js`, `api/cron/plan-wake.js`, `src/config/planWakeFlags.js` | The second switch, read only inside the job, after the job's own |
| `api/_utils/planWakes/reader.js` | Text only: what `facts.move` tells task 3.2 |
| `scripts/plan-wake-night.mjs` | The night's summary prints two move lines and its LOOK AT lines. Never run by this session |
| `scripts/experiments/plan-wake-moves/count.mjs` and its test | Phase 0's offline count, now asking the wake's own decision for every stock and night. It computes no return after any move |
| Tests and fixtures | `moves.test.js` (51 rows), `moves.stored.test.js` (16), `rules.moves.test.js` (59), `store.moves.test.js` (27), `run.moves.test.js` (36), `replay.moves.test.js` (7), `count.test.js` (18), 18 new rows in `scripts/plan-wake-night.test.js`, the dark test in `replay.test.js`; fixtures `__fixtures__/moveFacts.js`, `replayV1Digests.js`, `movePatterns.js` |

**The night, with the switch on.** After the earnings read, the run reads `dailyRiskFacts/{night}_{SYMBOL}` for the own
stock of every followed plan whose owner is admitted, plus `SPY`: one batched read by id, through a field mask
(`api/_utils/planWakes/store.js:152-159` VERIFIED). The rules ask `moves.js` for each stock once. A stored
`beyond: true` on a window that is known makes the wake. The wake is `open` on the night of the move, so task 3.2 reads it
with the plan's other open wakes as one check.

**What the wake holds (`facts.move`)**: the night and the stock; the two sessions the moves are between; the stock's
move, close and prior close; the sector fund's and SPY's move over the same two closes, or "not known" with a reason;
the measure by name (`unusualMove`) with the stored numbers (`tonight`, `size`, `smaller`, `of`, `line`, `lineRank`, the
window); and where each was read (the collection, each document's id, schema version and time, and the version of the
"not trusted" list). No judgement and no "because" (`api/_utils/planWakes/moves.js:158-175` VERIFIED).

## 3. Each ruling, as built

### The prompt's rulings

| Ruling | As built | Where |
|---|---|---|
| 1. Code decides from kept prices only; nothing dated after the night | To the letter. The decision reads one stored document a stock; a document of another session, or a window that does not end on the night, is refused | `api/_utils/planWakes/moves.js:85-95`; rows `api/_utils/planWakes/moves.test.js:257`, `api/_utils/planWakes/rules.moves.test.js:509` |
| 2. The plan's own stock only | To the letter: the first counted symbol, never a peer. The run does not read a peer's document | `api/_utils/planWakes/rules.js:645`, `api/_utils/planWakes/run.js:159`; rows `api/_utils/planWakes/rules.moves.test.js:139`, `api/_utils/planWakes/run.moves.test.js:103` |
| 3. Both directions | To the letter: `beyond` is read as stored, and it is stored for a move either way | `api/_utils/planWakes/moves.js:150`; rows `api/_utils/planWakes/moves.test.js:127`, `:152`, `api/_utils/planWakes/run.moves.test.js:157` |
| 4. One plan and one night is one paid check | To the letter: the move is one more open wake of the plan, and a plan's open wakes are one answer | `api/_utils/planWakes/rules.js:641-686`; rows `api/_utils/planWakes/rules.moves.test.js:157`, `:169`, `:174`, `api/_utils/planWakes/run.moves.test.js:184` |
| 5. Not known is no wake, counted with its reason; raw prices; adjust nothing | To the letter, as decision B rules it (below) | `api/_utils/planWakes/moves.js:141-149` |
| 6. The move recorded as facts on the wake | To the letter | `api/_utils/planWakes/moves.js:158-175`; row `api/_utils/planWakes/moves.test.js:127` |
| 7. Its own switch beside the job's; no new job, collection or rules change | To the letter | `src/config/planWakeFlags.js:41`, `api/_utils/planWakes/gate.js:19`, `api/cron/plan-wake.js:51` |
| 8. Version `plan-wake/2`; every version 1 wake stays readable | To the letter, with the go's reading: the stamp is on every document once this merges, switch on or off | `api/_utils/planWakes/model.js:34`; row `api/_utils/planWakes/rules.moves.test.js:521` |
| 9. The definition is the stored fact (`beyond`), never tuned on outcomes | To the letter: no line is drawn in the wake, and no outcome is computed anywhere in the build | `api/_utils/planWakes/moves.js:150`; row `api/_utils/planWakes/moves.test.js:162` |
| 10. Repair `store.js` | Built for the case the ruling names; see "ruling 10" below, and question 1 | `api/_utils/planWakes/store.js:172-240` |

### The go's decisions

| Decision | As built | Where |
|---|---|---|
| A. The wake's own store reads the stored documents by id | To the letter. No product file of the wake imports the nightly prices. One batched read, a mask of only what the wake uses, a schema version it does not know is refused as `fact_version_unknown`, and the decision is proved on facts made by the nightly prices' own function. The boundary row and the nightly prices' own import list of product files are unchanged; one row was added to the wake census; one test file was added to the nightly prices' import list (section 10) | `api/_utils/planWakes/store.js:152-159`, `api/_utils/planWakes/moves.js:89`, `api/_utils/planWakes/planWakes.census.test.js:100`, `api/_utils/planWakes/moves.stored.test.js:85` |
| B. Ruling 5 to the letter; the one guard line | To the letter. The wake reads the fact's `restated` list and the "not trusted" list itself and says "not known". `moves.js` is the list's third reader, by name, in the guard row, and the row's title says so | `api/_utils/planWakes/moves.js:148-149`, `api/_utils/setupScan/setupScanImportGuard.test.js:77-82` |
| C. No extra rule for nights in a row | To the letter: three hard nights make three wakes | rows `api/_utils/planWakes/rules.moves.test.js:388`, `:402`, `api/_utils/planWakes/run.moves.test.js:239` |
| D. The echo after a report wakes, and is counted | To the letter: `moves.afterOwnReport` on the night's summary. A report dated on a closed day counts on the session it falls due; a report wake that was withdrawn does not count | `api/_utils/planWakes/rules.js:659-661`; rows `api/_utils/planWakes/rules.moves.test.js:445`, `:455`, `:462`, `:472` |
| E. No market-wide rule; the summary's count; the LOOK AT line | To the letter: the summary says how many plans are followed (`moves.plans.followed`) and how many a move woke (`moves.plans.woken`). The night script says LOOK AT when a move woke at least 5 plans and at least a quarter of the followed plans | `api/_utils/planWakes/rules.js:367`, `:290`, `scripts/plan-wake-night.mjs:33`, `:74-75`; rows `api/_utils/planWakes/rules.moves.test.js:426`, `scripts/plan-wake-night.test.js:149`, `:157` |
| F. Files outside the wake folder | Section 10. No product file outside the folder, the job file and the flags file was touched | |

### The go's corrections and further rulings

| The go | As built | Where |
|---|---|---|
| Build on `beyond` exactly as stored; no stricter line | To the letter | `api/_utils/planWakes/moves.js:150` |
| One source for a move: `facts.move` holds everything the check's "moved" line uses | To the letter; the mapping is in section 9 | `api/_utils/planWakes/moves.js:160-165` |
| With the switch off, the job reads nothing new | To the letter | `api/_utils/planWakes/run.js:160`; rows `api/_utils/planWakes/run.moves.test.js:62`, `:83`, `api/cron/plan-wake.test.js:61` |
| A document that is not there yet | To the letter: no wake; `partial` for that reason only while a run is left; after the last run counted `facts_not_stored` and never made up; a document that says "not known" does not hold the night | `api/_utils/planWakes/run.js:220-225`; rows `api/_utils/planWakes/run.moves.test.js:251`, `:271`, `:302`, `:317` |
| The night script prints how many followed stocks had no document, and says the nightly prices did not finish when none had one | To the letter | `scripts/plan-wake-night.mjs:55`, `:70-71`; rows `scripts/plan-wake-night.test.js:115`, `:136` |
| Ruling 10's repair | Built for the two mixed cases, with a test for each and one for the order; one case beyond them is a question (section 4, question 1) | `api/_utils/planWakes/store.js:172-240`; rows `api/_utils/planWakes/store.moves.test.js:126`, `:142`, `:167` |
| The number of record, repeated with the real rule and pinned | 4.564 and 4.657, pinned | `api/_utils/planWakes/replay.moves.test.js:187` |
| A move wake first made by the 6:45 run | Written in section 9 | |
| `count.mjs` committed with its test; results outside the repo; no return after any move | The count's two other files stay outside (its summary, and its list of moves, which names stocks). A copy of its third file, the table of move nights, is in the repository: a question (section 4, question 3) | `scripts/experiments/plan-wake-moves/count.mjs:277-283` |

### Ruling 10, as built

`applyPlanWrites` applies one plan's writes in one transaction. It first asks whether everything this run wants is
already there; if so it writes nothing more than what is missing and says "already applied". Until now a write that only
adds the night's dates to a wake counted as "there" only when the stored dates were this run's own. Two runs in the same
minute can read the calendar differently. When the plan's writes also held a new wake or an opened one, the second run
was then judged "not there" and refused whole (`wake_exists`, or `wake_moved`), so its dates were lost.

Now, beside a write that makes a wake or changes its state, or beside a request, a dates-only write is judged by the
wake's state alone (`api/_utils/planWakes/store.js:187-190`, `:223` VERIFIED). The second run is not refused, and its
dates are added to what is stored. A stored date is never removed or changed: an entry is only ever appended
(`api/_utils/planWakes/store.js:172-176`). No write line was added, so the protected-store list did not change. A
dates-only write on its own behaves as before.

Rows: each of the two mixed cases (beside a new wake; beside an opened wake), each in both orders, with "a stored date
is never removed or changed" asked after every run; three runs; the same run delivered twice; beside a request another
run already answered; and what must still be refused (`api/_utils/planWakes/store.moves.test.js:93-313`).

## 4. Four questions for the founder

None of these blocks the merge: the switch is off, and each is built in the careful direction. Each needs a yes or a no
before the switch is turned on.

1. **Two runs in the same minute that also list different wakes (the review's MV-1).** Ruling 10 names two runs that
   disagree about the dates on a wake that only has its dates added. That is repaired. The reviewer found a case one step
   further. If the second run's read of the calendar also holds a date the first did not, the second run lists one wake
   more than the first. A plan's writes are written whole or not at all: task 3.1 decided that, and its review pinned it
   with tests ("one wake of the list is not there: refused as before", `api/_utils/planWakes/store.test.js:125-140`). So
   the longer list, written second, is still refused whole, its dates and its new wake with it. Written first, both runs
   are kept.
   **Two terms of the go are not met in this one case, and it should be said plainly.** "A date once read is never
   lost": the dates the refused run read are not stored that night. "The result is the same whichever of the two runs
   writes first": here it is not. Nothing already stored is removed or changed in either order.
   **And the refusal is normally not counted** (the second review's MV-11). The refused run counts it in its own record
   of the night, but the night keeps one record: once the other run's record has completed the night, the refused run's
   is not written (`api/_utils/planWakes/store.js:277`), and if the refused run's record was written first, the other
   run's replaces its count (`:281`). That night decides nothing again. A later night makes the missing wake only if the
   schedule still holds the date. This way of keeping the night's record is task 3.1's, on main today, and it does not
   hang on the moves switch.
   The repair for it was written and tried: write only the missing part of a list. It turned three of task 3.1's tests
   red, because it is exactly what they forbid. It was taken out again, and the case is pinned as a known limit by seven
   rows (`api/_utils/planWakes/store.moves.test.js:210-279`), the last on the night's record.
   **The question:** leave it as it is, or change task 3.1's "whole or not at all" so a run may write the missing part
   of its list? The second is about ten lines and changes three accepted tests. It needs two runs in the same minute
   that read the calendar differently, so it is rare; but when it happens it is silent.
2. **A plan made on a later day than the night is not woken by that night's move (the review's MV-2).** Ruling D-10 of
   task 3.1 says no check for a report from before the plan existed. The pages for this build do not say it for a move.
   It was built the same way (`api/_utils/planWakes/rules.js:664` VERIFIED). It touches only a plan made after midnight
   Eastern and before that morning's run, or made on a closed day after the night. A plan made on the night's own day,
   after the close included, is woken (`api/_utils/planWakes/rules.moves.test.js:368`). Such a night is counted
   (`moves.plans.beforePlan`) and nothing is stored. The reviewer found the comments said this wrongly; they are
   corrected. **The question:** keep it, or wake every followed plan whatever time it was made? Taking it out is one
   line and two rows.
3. **A small table of move nights is in the repository (the review's MV-4).** The go says the count's results stay
   outside the repository. The replay of the number of record cannot be a test without knowing on which nights real
   stocks moved. The table (`api/_utils/planWakes/__fixtures__/movePatterns.js`) holds only that: for two 63-session
   windows of the half year, which nights of the window had a move, and how many stock-windows share that pattern
   (1,554 patterns, 4,938 stock-windows). No stock is named; no price, size or direction; nothing of what any stock did
   after a move. After the review the count writes this table itself as a third file (`patterns.json`,
   `scripts/experiments/plan-wake-moves/count.mjs:277-283`), and the committed table was checked value for value against
   a fresh hand run. The count's two other files stay outside: `count.json` (the summary; it names no stock) and
   `moves.json` (which names them).
   **The question:** may the table stay? If not, the number is pinned only on this PC, and the test in the repository
   can no longer repeat the replay of record.
4. **Which of two runs' dates the fact sheet reads (the review's MV-8).** When two runs of one night read different
   dates, both are kept, in the order they were written. The fact sheet takes the last entry of a night
   (`api/_utils/factSheet/build.js:336-348`), so it reads the later writer's. That is an accepted rule of task 3.1's
   session 2 (of two reads of a night, the later is added last), and it was left as it is. So "the result is the same
   whichever run writes first" is built as: the same entries are stored either way, and none is lost; their order is the
   order of writing. **The question:** is that reading right? Storing them in one fixed order instead would change that
   accepted rule.

## 5. What else differs from the letter, and why

1. **Reasons the pages do not name.** `facts_not_read` (the read of the stored facts failed: no move is known, and the
   night waits for the next run while one is left); `fact_unreadable` (a document of a known version that is another
   night's or another symbol's, or whose fact is not in the stored shape: never guessed). Beside a wake, for the fund or
   the market only: `closes_differ` (its two closes are not the stock's) and the stored fact's own `not_a_stock`.
   And `wake_unusable` (the second review's MV-12): the move is known and beyond the line, but what is stored at the
   wake's own id is not the plan's standing move wake (a document the run could not use, or the plan's own wake in a
   state that is neither open nor closed). Nothing is made over it, the plan is not woken by the move, and the night
   counts it as not known and as a move beyond the line that made no wake (`api/_utils/planWakes/rules.js:676-685`; row
   `api/_utils/planWakes/rules.moves.test.js:235`). Before that fix it was counted as a plan woken by a move.
2. **More counts than asked.** The summary's `moves` block also says the plans a move was asked for (`plans.of`: followed,
   owner admitted, able to be judged), up and down, quiet, the moves withheld by reason (`withheld`: the stored fact said
   "beyond" but the wake said "not known"; this is the nightly count of `split_restated` that decision B asks for), the
   stocks asked for and stored, and whether the market's move was known.
3. **A move wake that is stored is never made again**, whatever its state: a second run of the night, or a run after its
   check closed it, finds it by id and writes nothing (`api/_utils/planWakes/rules.js:676-677`). It counts as woken by
   the move while it stands: open, or closed by its check (`:652`).
4. **A run whose read of the stored facts fails still counts the move wake an earlier run of the night made** (the
   review's MV-6). Before the fix the night's record said "0 woken by a move" beside a wake that was there. Now the
   failed run finds the stored wake by id and counts it, up or down from the wake's own move
   (`api/_utils/planWakes/rules.js:668-669`; rows `api/_utils/planWakes/rules.moves.test.js:215`, `:265`,
   `api/_utils/planWakes/run.moves.test.js:355`, `scripts/plan-wake-night.test.js:164`). The echo after a report is
   counted again on such a run, and a stored wake whose own move cannot be read is counted neither up nor down.
5. **The run reads the stock of a followed, admitted plan the rules then cannot judge.** The run works out which symbols
   to read before the rules judge a plan, as it does for the earnings read. Such a plan gets no wake, and since the
   review's MV-3 its stock no longer holds the night `partial` when its document is missing: the rules' own count of the
   stocks asked decides that (`api/_utils/planWakes/run.js:221`; row `api/_utils/planWakes/run.moves.test.js:290`). The
   read is "followed stocks plus one" in every other case. A failed read on a night no stock was asked for a move
   holds no night either (the second review's MV-13; row `api/_utils/planWakes/run.moves.test.js:376`).
6. **The market's document missing.** The wake is made at once, `market` says not known with `facts_not_stored`, and the
   night is not held for it: only a missing document of a stock a move was asked for, or a failed read, holds the night
   (row `api/_utils/planWakes/run.moves.test.js:221`).
7. **After the switch is turned on and then off again**, a move wake still open keeps its plan woken until its check
   answers it, and that night's `wokenBy` counts it under `unusual_move` with no `moves` block beside it (the review's
   MV-7; row `api/_utils/planWakes/rules.moves.test.js:529`). It is the one place a night decided with the switch off
   names a move, and it can only happen after the switch was once on.

## 6. The counts

**The offline count, repeated through the wake's own decision.** `count.mjs` was changed to ask `moveAnswerOf` for every
stock and night, on facts made by the nightly prices' own function, and run again by hand on the saved 2026 file
(offline, read-only), once during the build and once more after the review. Each time `moves.json` is byte for byte
Phase 0's, and `count.json` differs only in its run time: 301,218 stock-nights, 290,259 known, **7,248 wakes, 2.497% of
the known nights, one night in 40.0**; 3,992 up and 3,256 down. Not known: `too_few_sessions` 5,191, `split_restated`
3,004, `no_bar_tonight` 1,223, `gap_in_window` 942, `split_in_window` 341, `not_trusted` 258. Of the 7,321 nights the
stored fact called beyond, 73 were withheld: 68 for a restated split and 5 for the "not trusted" list. No stock-night was
`fact_unreadable` or `fact_version_unknown`.

**The judged window.** 29 Jun to 18 Dec 2026: 122 nights, 2,469 stocks. It is half a year and one market mood, and it
holds the week of 2 to 9 Nov, when the list moved together: 4 Nov woke 584 of 2,393 stocks, 5 Nov 417, 2 Nov 201,
9 Nov 157, 6 Nov 151. Twelve nights of the 122 hold 38.2% of all the wakes. A calmer half year would give a lower
number, a rougher one a higher.

**Nights in a row (decision C).** In the count: 6,307 single nights, 410 runs of two nights, 35 of three, 4 of four. For
one stock that is two or more nights running about once in 670 sessions, and three or more about once in 7,700. As
built, each night is its own wake and, if the plan is answered each morning, its own check: three hard nights make three
wakes and three checks (`api/_utils/planWakes/rules.moves.test.js:388` VERIFIED). Of the 4,938 stock-windows of the
replay, 440 hold two nights running and 38 hold three.

**The number of record.** Task 3.1's quarter (63 sessions; one plan with three peers, one with none; 13 checks each,
4.33 per 21 sessions) walked by the real rule, once for each of the 4,938 stock-windows
(`api/_utils/planWakes/replay.moves.test.js:187-203`):

| | No peers | Three peers |
|---|---|---|
| Paid checks per plan per 21 sessions | **4.564** | **4.657** |
| Phase 0's stand-in | 4.56 | 4.66 |
| Move wakes per plan per 21 sessions | 0.496 | 0.496 |
| of which joined a check already due (no added check) | 0.074 | 0.081 |
| of which asked for a check of their own | 0.422 | 0.415 |
| Net checks added per 21 sessions | 0.231 | 0.324 |
| Share of quarters with at least one added check | 54.5% | 63.6% |
| Checks in the quarter: 5th percentile, middle, 95th, highest | 13, 14, 15, 18 | 13, 14, 16, 19 |

A move's own check moves the plan's check date after it, so over a quarter a move adds less than one check: one move on
each of the 63 nights in turn adds 0.365 of a check with no peers and 0.587 with three.

## 7. Known limits

- **A stock is silent to move wakes for 121 sessions after a stored split.** The fact's window is 122 sessions, and
  ruling 5 says a window that crosses a split wakes nothing. In the count that withheld 68 of the 7,321 moves the stored
  fact called beyond. **Recorded and not built:** the narrower candidate, "not known" only when tonight's own two closes
  straddle the split. The night's `moves.plans.withheld.split_restated` is the count a later ruling can go by.
- **The same for the "not trusted" list**: a window that touches a listed span wakes nothing (5 of 7,321 in the count).
- **The market's move** is known only when `SPY` has a stored document for the night whose two closes are the stock's.
  `SPY` is on the nightly prices' list as a market fund (`api/_utils/dailyBars/list.js:4` VERIFIED), so it gets a
  document like any symbol; whether one is stored on a given night is only known on that night. No live read was made
  in this build. When it is not there, the wake says so and is made all the same.
- **A night the nightly prices did not finish** makes no move wake, and none is made up later (the go's ruling). The
  night script says so in words.
- **Two runs in the same minute that list different wakes** (section 4, question 1): the longer list, written second,
  is refused whole; the dates it read are not stored that night; the night's record normally keeps no count of it; a
  later night makes the missing wake only if the schedule still holds the date.
- **A later run of the night whose stored fact has changed** (the second review's MV-17). If the 6:45 run reads a
  document that now says quiet or not known for a stock the 5:45 run woke a plan for, the wake stands and the plan is
  still woken, but the night's `moves` counts follow the later read: that plan is counted quiet or not known, not
  woken, while `wokenBy.unusual_move` still counts it. Pinned (`api/_utils/planWakes/rules.moves.test.js:280`). The
  same when a plan woken at 5:45 can no longer be judged at 6:45. Only a failed read looks the stored wake up.
- **"Followed plans" leaves out a plan that cannot be read at all** (the second review's MV-14): a stored plan with no
  usable id has no status to go by. It is counted `plans.unreadable` on the same night's record, and is not among the
  followed plans the LOOK AT line's share is taken of.
- **The half year judged** (section 6).
- **The count script's last step is proved by hand.** Its counting is tested on a made-up market, and so is the making
  of its three files (`scripts/experiments/plan-wake-moves/count.test.js:186`). The few lines that read the saved file
  and write the files to disk cannot run in a test without that file; they were run by hand, and the three files exist.
  A bug planted in that step is the one of the 119 that still gets through (the review record, section 6).
- **Not asked of the database:** every row runs on doubles. The stored shape is proved against the nightly prices' own
  function (`api/_utils/planWakes/moves.stored.test.js:85`), not against the live store.

## 8. For later: one night in forty, or one in sixty (to Astra, before the switch is ever turned on)

The prompt said "about one session in sixty". As stored, `beyond` is true when tonight's move is larger than the third
largest of the 120 before it: tonight is then in the top 3 of 121, **3 chances in 121, one night in forty**. The count
agrees: 2.50% (7,248 of 290,259). The go rules: build on `beyond` exactly as stored, and add no stricter line. That is
what is built.

The stricter line needs no change to the nightly prices. The stored fact also holds `smaller` (how many of the earlier
moves tonight's beats) and `of` (120); the wake reads both and records both on every wake (`facts.move.measure`,
`api/_utils/planWakes/moves.js:166-169`). "Beats 119 of 120" is `smaller >= 119`: the top 2 of 121, **about one night in
sixty**. Which of the two lines wakes research is Astra's to say, before `PLAN_WAKE_MOVES_ENABLED` is turned on. It is
not settled here.

## 9. For task 3.2 (running the check)

- **The reason's name** is `unusual_move`. It arrives like any other: among the plan's `reasons` from `readWokenPlans`,
  one plan one check. Its wake's key is `{ symbol, date }`: the plan's own stock and the night of the move.
- **The facts on the wake** are in `facts.move` on the whole document (`readWake`; `api/_utils/planWakes/reader.js:77`).
  It is the move of record: use it, and do not work the move out again from prices. Field by field, for the check's
  "moved" line (`api/_utils/planChecks/check.js:410-416`, `api/_utils/planChecks/free.js:326-330`):

  | The check's field | From the wake |
  |---|---|
  | `day` | `facts.move.night` |
  | `move` | `facts.move.stock.move` |
  | `fundSymbol` | `facts.move.sectorFund.symbol` (null: the stock has no sector fund) |
  | `fundMove` | `facts.move.sectorFund.move` (null means "not stored"; `sectorFund.reason` says why) |
  | `marketSymbol` | `facts.move.market.symbol` (`SPY`) |
  | `marketMove` | `facts.move.market.move` (null means "not stored"; `market.reason` says why) |

  Also there: both closes of each (`close`, `priorClose`), the two sessions (`closes.from`, `closes.to`), and the measure
  (`measure.tonight`, `smaller`, `of`, `line`).
- **A check woken by a move must be able to answer "no public cause found".** The wake says that the stock moved, and
  how the fund and the market moved beside it. It never says why. Most hard nights will have no report and no news the
  check can name; that is an answer, not a failure.
- **A move's wake is never late and never a heads-up.** It is made `open` on the night of the move.
- **A move wake first made by the 6:45 run**, after that night's check already ran, gets no check of its own: task 3.2
  closes it under the check that ran, as it does for every reason today (`api/_utils/planWakes/reader.js:61-65`). This
  happens when a stock's document was not there at the 5:45 run. The founder will rule in task 3.2's go that its job
  runs after the wake's last run.
- **A move's check counts as a check since** for the earnings rules (R-7, whatever the reason): a report read late,
  after a move wake opened on or after its session, is not woken again (row
  `api/_utils/planWakes/rules.moves.test.js:539`).
- **Nights in a row** are each their own wake. If the first is not answered before the second, the plan still has one
  answer that names both (row `api/_utils/planWakes/rules.moves.test.js:402`).

## 10. Every file changed outside the wake folder

| File | Why | Named by |
|---|---|---|
| `src/config/planWakeFlags.js`, `src/config/planWakeFlags.test.js` | The new switch, off, and its pin | Decision F |
| `src/config/flagPinGuard.test.js` | One "off by design" entry for the new switch (`:556`) | Decision F |
| `api/cron/plan-wake.js`, `api/cron/plan-wake.test.js` | Hand the switch to the run; prove it off | Decision F |
| `api/_utils/factSheet/fence.test.js` | One pin of the version text (`:146`) | Decision F |
| `api/_utils/setupScan/setupScanImportGuard.test.js` | The wake's decision as the third reader of the "not trusted" list; the row's title | Decision B |
| `api/_utils/dailyBars/dailyBarsImportGuard.test.js` | One entry, **a test file only** (`api/_utils/planWakes/moves.stored.test.js`, listed at `api/_utils/dailyBars/dailyBarsImportGuard.test.js:67`), so the decision is proved on a fact made by the nightly prices' own function | Decision A |
| `scripts/plan-wake-night.mjs`, `scripts/plan-wake-night.test.js` | The night script's move lines | The prompt |
| `scripts/experiments/plan-wake-moves/count.mjs`, `count.test.js` | The count, committed with its test | The go, section 3 |
| `docs/audits/20261223_PLAN_WAKE_MOVES_BUILD.md`, `_REVIEW.md` | The records | The prompt |

Of the eight files Phase 0 named, one was not needed: `api/cron/plan-wake.dark.test.js` is unchanged. No other test or
pin file had to change for the version text or the new switch. Inside the wake folder, the census
(`api/_utils/planWakes/planWakes.census.test.js`) gained the row the go asked for (`:100`), and two lines for the new
file: who may import `moves.js` (`:57`) and that `store.js` may import it (`:147`).

## 11. The steps to switch it on later, in order

1. `PLAN_WAKE_ENABLED` is on, and task 3.2 is built and on, with its job after the wake's last run.
2. Astra has said which line wakes research: one night in forty as stored, or one in sixty (section 8).
3. The founder has answered section 4's four questions.
4. One pull request sets `PLAN_WAKE_MOVES_ENABLED` to true with its paragraph, moves its pin
   (`src/config/planWakeFlags.test.js`), and drops its "off by design" entry (`src/config/flagPinGuard.test.js`), in one
   commit.
5. The morning after: run the night script and read its two move lines and its LOOK AT lines.
