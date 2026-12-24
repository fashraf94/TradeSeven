# Beta task 3.2, the check on a followed plan: session 2's build record (the store, the job, the switch)

Date: 23 Dec 2026, US Central. Branch `claude/plan-check-job`, cut from `origin/main` after pull request 1225.
`main` was merged in twice since, the last time at `260ed4637` (pull request 1227), after the product code was frozen.
The go: "Task 3.2, the check on a followed plan: the go for session 2 (the store, the job, the switch)", 23 Dec 2026.
The review record is `20261223_PLAN_CHECK_SESSION2_REVIEW.md`. Session 1's records are
`20261223_PLAN_CHECK_SESSION1_BUILD.md` and `20261223_PLAN_CHECK_SESSION1_RULINGS_BUILD.md`.

Nothing here is switched on. No deploy was made, no request went to the live site or a preview, the live database was
neither read nor written, no secret was read, and no model, search or vendor was called: every one of the three is a
stand-in in every test. Cost: $0.

## 1. The verdict first

| Check | Result |
|---|---|
| Build | Done: the two stores, the job, the switch, the readers, the two night scripts and the dashed-symbols script. One draft pull request, on Hold |
| Full suite, once, in Linux (WSL, Node 20, `TZ=UTC`, 8 workers) | **Exit code 0. The `Test Files` line: 2000 passed, 16 skipped, of 2016.** Tests: 52,708 passed, 231 skipped, of 52,939. Run once, on the final code (the two lines are quoted under this table) |
| Rules suite on the emulator (`npm run test:rules`) | Exit code 0. 63 files passed of 63; 1,085 tests passed. In Linux, Java 21, on the same commit |
| Lint gate, whole tree (`npm run lint:gate`) | Exit code 0, in Linux, on the same commit |
| The switch off | `PLAN_CHECK_ENABLED` ships `false`. With it off the job answers exactly `{ skipped: true }` before it takes a database handle, reads the key or the admission list, or makes a request, and prints nothing (`api/cron/plan-check.dark.test.js`, with nothing mocked; `api/cron/plan-check.test.js` "auth and the switch": only a literal `true` is on) |
| A call without the secret | Refused (401) before the switch is asked. The handler is on the guard's census (`api/_utils/cronSecretAuth.census.test.js`) and on the scheduler guard's list |
| Only code ends a plan | Held three ways: the pure check (`planChecks.guards.test.js` section 3), the store and the run, which apply the ending the check made and make none (section 3b; `store.test.js` "only code ends a plan, and only with the result that says so"), and the job end to end (`run.test.js` D: a model that claims the wrong-if leaves the plan strained and followed). No path lets a model's answer end a plan |
| One plan and one night, one paid check at most | `run.test.js` C: two overlapping runs pay once; a check run twice writes once; a crash between the reservation and the settlement is settled once and its call is not made again. The same on the real database library, against the emulator (`test/rules/planCheckStore.rules.mjs`) |
| The allowlist diff, whole | Section 10 |
| The rules diff, whole | Section 10 |
| The schedule entry | `{ "path": "/api/cron/plan-check", "schedule": "*/5 13 * * 2-6" }`: twelve runs, 7:00 to 7:55 AM Central standard time, Tuesday to Saturday, after the wake job's last run at 6:45. The file holds 51 schedules (`main` holds 50). `main` moved once more while the last checks ran (pull request 1227, a different build, none of this branch's files); it was merged in and the count did not change |
| How `replay.js` reads a case | **Not changed.** `replay.js`, `__fixtures__/replayCases.js` and `replay.test.js` are byte for byte what `main` holds |
| The replay's two numbers | The same: 32 of 51 checks paid nothing (62.7%); 31 paid steps, 0.61 a check (section 5) |
| Size | Product code: **2,520 lines added and 90 removed in 29 files** (1,468 lines of code, 928 of comments, 124 blank). The go says to split "if the diff passes about 2,500 lines of product code". It is at that line; it is kept as one pull request and the split is offered (section 4, question 5). Beside the product code: 22 lines added and 5 removed in the two JSON files (the write allowlist and `vercel.json`), about 7,850 lines of tests and fixtures in 53 files, one budget line in `docs/BUILD_RULES.md`, and these two records |
| Review | Six fresh reviewers on Opus (the builder ran on Fable), each finding that changes the code sent to a refuter, then five fresh readers of the fixes alone, one after each round of fixes. The last of those said: "The commit is sound. I found no defect that it made." No product code changed after it. A sixth reader read the three test rows the planted bugs led to: no must fix, no should fix. No finding in any round let a check pay twice, write twice, or let a model end a plan. The review record has every finding and what was done |
| **A gap the last reader found, older than this session** | **An invisible (zero-width) character inside a word hides it from the three rules on the model's one sentence.** Tried on the real code: it is real. Nothing can reach a player while the switch is off. Not changed here; the cure is one line. Section 4, question 6 |
| **A limit a reviewer broke** | **One reader's file-compare command opened seven exam case packs and one answer key**, byte for byte, without printing or reading them. Rule 13 says not to open them. The builder opened none. Review record, section 6 |
| Planted bugs on the final code | 241 planted, one at a time: **240 caught, 1 not caught, none crashed.** The first run missed four; three now have a row each (test files only), and the fourth cannot be seen by any row and is said. Every rule of the prompt's section 1 that code enforces has one or more (section 11) |
| The app's build | Byte for byte the same with and without this branch: 129 built files, the same names and the same bytes, built in Linux at `51b2ba84e` and at `main` (`260ed4637`). Expected: no file of the app imports anything of this branch; the one new file under `src/` is the switch, and only the server's job reads it |
| Lines a player reads | No approved line changed. One DRAFT line, for the founder's yes (section 4, question 3) |
| Pull request | Draft, on Hold, from branch `claude/plan-check-job`. Its link is in the stop report. The founder reads CI, marks ready and merges |

The full suite's own two lines, word for word (exit code 0; 23 Dec, 9:08 to 9:24 PM Central):

```
 Test Files  2000 passed | 16 skipped (2016)
      Tests  52708 passed | 231 skipped (52939)
```

It ran on commit `51b2ba84e`: the final code and these two records. The commit after it changes only these two
records' own lines (this result, the rules suite's, the build's and the pull request's).

## 2. What was built, by the go's section 2

**1. Two stores, written only by the job.**

- `ideaChecks/{checkId}`: the check's whole record, one document a plan and a night. Its id is made from the plan and
  the night, so two runs meet on one document. While the job works on it the document is `running` and holds the run's
  claim and each paid step's reservation. Finished, it is `done`: applied to the plan, or not applied, with why.
- `ideaUpdates/{updateId}`: what a player may read of a check. One a check at most, written once, never changed.
- Each is denied to every client by its own rules block (section 10), with a denials test on the emulator
  (`test/rules/ideaChecksDenials.rules.mjs`: an owner, another player and a signed-out visitor cannot get, list, query,
  create, update, merge or delete either). Every write site is on `compositionProtectedStoresAllowlist.json` with its
  reason. Both stores are on `playerRemoval/model.js` `STORES`, by `userId`: the removal finds and removes a made-up
  player's checks and updates and leaves another player's (`playerRemoval/firestore.test.js`; on the emulator,
  `test/rules/playerRemoval.rules.mjs`).
- The only writer is `api/_utils/planChecks/store.js`, and only the job's run calls it
  (`planChecks.guards.test.js` section 1).

**2. The job.** `api/cron/plan-check.js` at `/api/cron/plan-check`, on the schedule above. It checks the secret
(`isCronSecretValid`), then the switch, then hands the run its database handle, its clock, a new id for the run, the
vendor key, the network, the research form's own admission check, the form's own model turn and the form's one search.
Its failure answers carry an error's name and number only, never its message. `maxDuration` is 300 seconds.

**3. For each woken plan** (`readWokenPlans(db, { night })`, four at a time), in this order (`planChecks/run.js`
`checkOne`):

1. The plan is read again: the player's own, still followed. The player is still admitted.
2. The plan's open wakes are read in one query (`readOpenWakesOfPlan`). A wake opened on a night the plan's last check
   already answered is closed under that check's id, and nothing is paid (rule 5).
3. What the last check left is read. If it cannot be read the plan is not checked, and is counted.
4. The night's check is claimed: one document a plan and a night.
5. The free step: the stored prices, the calendar, the earnings read, the news read (`planChecks/readings.js`), and the
   fact sheet of the night, read to be stored beside the record.
6. The pure check runs (`check.js`, session 1's). It asks for a paid step only when something new could bear on the plan.
7. Each paid step is set aside on the player's `monitoring` line before it is made (`reservePlayerSpend`), in one
   transaction with the step's note on the check's document.
8. **The one transaction** (`store.js` `finishCheck`). It reads the check's document (still this run's), the plan (still
   followed, still the revision the check read), the wakes, the event entries and the update. Then it closes the last
   open reservation. Then it writes: the wakes' close (`closeWakesIn`), the plan, the `check_ran` entry, the check's
   record and the player's update. A plan ended by code leaves `ideaPlanIndex` in that same transaction. All or nothing.

**4. One plan and one night, one paid check at most.** By the claim (a second run finds the document claimed and leaves
it; a finished document is never run again) and by the step's own note (a step already on the document is never set
aside, and so never made, a second time). A paid call lost in a crash is not made again: the run that takes the check
over settles it at the amount set aside, marked cost unknown, and the result is `data_gap`. The ledger has the same rule
of its own for a reservation nobody closes (a later reservation's sweep charges it in full after ten minutes), and a
settlement that arrives after that sweep charges nothing twice; ruling 9 said to follow the ledger's rule where it has
one and say so.

**5. The plan after a check** (`ideaPlans/model.js` `checkedPlanOf`): its health (`state`, `reason`, the two counts,
and `at`, which is the night's close); `lastCheck` (`night`, `checkId`, `at`, `result`); its next check date, always
moved through `nextCheckAfterCheck`, with `nextCheck.setOn`, the night it was set for; its revision, raised by one;
and "what we know" with the entry a check added. `plan.later.researchSinceCheck` is filled by the fact sheet from
`lastCheck`: the last check's result, by its code, dated by its night (`factSheet/sinceCheck.test.js`). The fact
sheet's version is now `fact-sheet/2`, and it dates a plan's next check by the night the check stored for it. The slot
is on the whole sheet only, which code reads: it is shown to no reader, because its readers are not ruled yet. The
check's record stores the **whole** fact sheet (`run.test.js` A); its `setupRead` and `setupLevels` slots stay empty,
because the check does not call the archetype's read.

**6. Readers, each named in its census** (`planChecks/reader.js`; `planChecks.guards.test.js` section 4b lists who
names each, function by function):

- `readPlayerUpdates(db, { uid })`: one player's updates, newest first, 50 at most, for task 3.3. Nobody calls it
  yet; the route is task 3.3's.
- `readCheckOwed(db, { uid, planId })`: is a check owed for this plan, since when, why. For the archetype. Nobody
  calls it yet.
- `readNightChecks` and `readUnfinishedChecks`: the two reads the night scripts make. The go names two readers; these
  two more exist because the go's section 5 asks the night script to count from the store (section 4, "where the go
  was silent").
- In `planWakes/reader.js`: `readOpenWakesOfPlan(db, { planId })`, one query, not a read of every wake
  (`planWakes/reader.openWakes.test.js`; on the wake census).

**7. `planChecks/source.js` is the fourth reader of the "not trusted" list** in
`api/_utils/setupScan/setupScanImportGuard.test.js`, one commented line (section 10).

**Also built, by the go's sections 4 and 5:** `scripts/plan-check-night.mjs` (section 7 here),
`scripts/plan-wake-night.mjs`'s line for the checks, and `scripts/plan-check-dashed-symbols.mjs`, which asks the
earnings calendar about `GEF-B`, `MKC-V` and `HEI-A`, one request a symbol, and prints only whether a date came back.
**It was not run.** Its rows run it with a made-up vendor. The founder runs it at a later stop; it costs three vendor
requests and no money.

**The news reader and the earnings reader.** The news reader has one added option (`withText`: the vendor's own article
text, up to 50 headlines, and a flag when the list came back cut). The form's earnings read has one added option (the
two earnings-per-share figures). With the option absent each reader's answer is byte for byte what it was, held by a
test each (`evidence/eodhdNews.withText.test.js`, `sharedResearch/formMarket.figures.test.js`).

## 3. The check as built, result by result, and where the build differs from the go

Session 1's record (its section 3) says how the pure check decides each result. This is what the job writes for each.
Every applied check writes, in the one transaction: the wakes' close under this check's id; the plan (revision up by
one, health, `lastCheck`, the next check date and the night it was set for); one `check_ran` entry on the event record
("A check ran.", maker `monitor`); the check's record; and the ledger's last settlement.

| Result | What else the transaction writes | The player's update |
|---|---|---|
| `quiet` | Nothing more. A strained plan's fifth calm check returns it to `holding` | The quiet line; for a check woken by a move, one of the "moved" lines. None for a strained plan's quiet check with nothing to state |
| `read_through` | The entry in "what we know", and a `known_entry_added` entry ("A new item was added to what we know.") | The item, its quote, and the model's sentence when it passed every check, else code's line |
| `strained` | The health becomes `strained` | The item and code's line, or the model's sentence when it passed; a claimed wrong-if is always code's "It is not confirmed" line |
| `wrong_if` | **Code ends the plan**: status `ended`, `ended.by` `code` with the reason that names the price wrong-if, health `broken`, the story line "Ended by its wrong-if on {date}.", and the plan leaves `ideaPlanIndex`. No next check date | Code's line with the close and the level |
| `data_gap` | The health stays as it was. The next check is the next market day while the gap is brought forward | Code's line for the gap. A read-through found beside a gap is shown under it; nothing joins "what we know" (session 1's ruling 4a) |

A check woken by `unusual_move` is an ordinary check: "no public cause found" is the result `quiet` with the "moved"
line that ends "We found no public cause." (`check.session2.test.js` "a check woken for a move is an ordinary check").

**Where the build differs from the go, or says more than it, and why.**

1. **After a lost call, no paid step of either kind is made by the run that finishes the check.** The go says the lost
   call "is not made again". The review found that the finishing run could still make the *other* step, and the result
   could then be `quiet`. Now the result is a gap by name whatever is or is not new by then (review record, JM-1).
2. **A search that fails is a gap by name**, never "nothing found" (JC-2). If a flagged headline's own article is in
   hand, the model is still called on what is there, and the thing the search was for takes one failed reading (JF-1,
   JG-1). The failed search is settled at the amount set aside.
3. **A first paid step that a second follows is settled in its own transaction**, before the second is set aside. The
   go says the one transaction "settles the ledger". It settles the last open reservation. The ledger's own calling rule
   allows one ledger call a transaction, after the caller's last read and before its first write, so two steps cannot
   both be settled in one.
4. **A late wake is closed in its own small transaction**, under the last check's id, before the night's check is
   claimed. It belongs to the earlier check, as rule 5 says.
5. **A check whose plan changed under it is not applied** (`plan_changed`: the plan's revision moved, or the player
   stopped it, between the check's read and its transaction). Its money is settled, its wakes stay open, and the next
   night's check answers them. A paid reading can so be lost. It is counted by the night script.
6. **The check date is not moved in one case:** `nextCheckAfterCheck` could not give a date (the calendar ran out). The
   date stays as it is, and the night script counts it. Rule 11 says "always"; this is the one way it cannot.
7. **A flagged price move that had no place in the second paid step waits for the next check** (the step reads three
   things). It is stated alone, once, without "We found no public cause.", and the next check reads it (JH-1, JK-1).
   It raises no gap, so it does not bring the next check forward: the player may read what a reading found about it
   only at the plan's next ordinary check.

## 4. Questions for the founder, and where the go was silent

**Questions.**

1. **A fund's own split (JW-2).** When a sector fund or SPY itself splits, its stored closes on the two sides of the
   split are not on the same scale, so the fund's move beside the stock's can read as a large false move. The rulings
   forbid restating a number; they do not say whether the check may *withhold* the fund's side across the fund's own
   split. Left as it is. May the check withhold (never restate) a fund's side of the moves across that fund's own split?
2. **Daylight time (JD-6).** The schedule is fixed in UTC, as every schedule on the platform is. In standard time the
   runs are 7:00 to 7:55 AM Central, as the go says. In daylight time (March to November) they are 8:00 to 8:55 AM
   Central, across the market's open at 8:30. The wake job moves by the same hour, so the check still follows it, and
   the check reads the last completed night's stored closes, never a live price. Is that acceptable, or should the
   schedule be moved an hour each March and November?
3. **A DRAFT line: "date not stated".** A page the one search finds can carry no date. The approved item line has a
   date in it, so such an item read "…, {publication}, ." with nothing in the date's place. The words "date not stated"
   now stand there (`planChecks/lines.js` `DATE_NOT_STATED_WORDS`, marked DRAFT). Nothing marked DRAFT can reach a
   player while the switch is off. If the words are approved, the words version goes from 2 to 3 in the same change; it
   was left at 2 so that nothing is stamped as approved before it is.
4. **A read-through beside a failed search (JG-4).** When the one search fails and the model still finds a read-through
   in an article that was in hand, the result is the gap: the item is shown under the gap's line, the health stays, and
   nothing joins "what we know". That is session 1's ruling 4(a) to the letter, and rows hold it. It is also what
   happens when the read-through rests on the very headline the search was for, where nothing is then left unread. Is
   that wanted in that last case too, or should it count as an ordinary read-through?
5. **One pull request or two.** The go says: "If the diff passes about 2,500 lines of product code, split it: first the
   stores, rules and readers, then the job and the scripts, two draft pull requests." The product code is 2,520 added
   lines and 90 removed, in 29 files (1,468 lines of code, 928 of comments, 124 blank). That is at the line, not clearly
   past it, and it got there only in the review's fix rounds. It is kept as one pull request because the reviews, the
   planted bugs and the full suite all ran on the whole, and the first half alone would put write sites on the
   allowlist that nothing yet calls. If two are wanted, say so: the branch is then cut in two as the go describes, with
   no change to the code.
6. **Invisible characters in the model's one sentence** (found by the last fresh reader; older than this session). The
   model's sentence is held to three rules of this task: one sentence, no word about the plan, the wrong-if or the
   player, and reported figures named as such. A zero-width character inside a word hides the word from those rules.
   Tried on the real code: a sentence that reads "your plan has more cancelled orders", with such characters inside
   "your" and "plan", passes all three and would be kept as the check's line; so does a second sentence after a full
   stop and a zero-width space. A model writes such characters only if something leads it to, for example text planted
   in an article it reads. The form's own advice rule still removed the one advice sentence tried the same way. Nothing
   can reach a player while the switch is off. The cure is one line in `planChecks/paid.js` (read the three rules on
   the sentence with invisible format characters taken out), with a row and a planted bug. It was not made here: the
   code was frozen, the rule came with session 1 (pull requests 1211 and 1216), and a change to it wants its own fresh
   read. **The builder's advice: make it before the switch is turned on**, as a small follow-up or at the start of
   session 3. May it be made, and in which of the two?

**Where the go was silent, and what was built.**

- **Who is shown `researchSinceCheck`.** Nobody yet. The go says the slot is filled; it does not say which reader of
  the fact sheet sees it, so it is code-only until that is ruled (section 2 point 5).
- **Readers.** Four in `reader.js`, not two (section 2 point 6), and three small reads inside the store for the job's
  own use (`readRunningChecks`, `readAppliedCheck`, `readCheckDoc`).
- **What "paid nothing" means in the night script.** A check paid nothing only when no step on its document was called,
  lost or searched. A failed search with no model call is money spent, so it is not "nothing".
- **A plan whose earlier night's check is still unfinished is not started tonight.** Two checks would answer the same
  wakes, and both could pay. It keeps its wakes and is counted.
- **No limit on how often an unfinished check is taken up again.** A check that fails the same way on every run is taken
  up by every run and holds its plan's later nights. The night script names such plans ("held behind an earlier
  night's unfinished check") with "stays here until someone looks". A limit would not have cured the case the review
  found (JT-3).
- **Guard lists and shared files changed because the build needed them, beyond the ones the rulings name.** Listed whole
  in section 10 and by name in section 14: the fact sheet's import guard (the job reads the sheet), the event record's
  writers census (an eighth writer), the vendor-keys pin of the news reader (`content`, only when asked), the wake
  store's test database (a `nested` option), and two comment lines each in `planWakes/store.js` and
  `planWakes/intervals.js` that this branch made untrue and so made true. Four older reason texts on the write
  allowlist were made true for the same reason (the event record's writers, the ledger's callers, the removal, and
  the wakes' close, which said "nothing calls it yet"). Session 1's own files were changed too: `check.js`, `paid.js`, `lines.js`, `model.js`
  and `source.js`, and their tests were extended.

## 5. The replay

`replay.js`'s reading of a case did not change: the file, its cases and its test are byte for byte what `main` holds
(checked with `git diff` against `origin/main`, and by the last three fresh readers on the copies they read). The job
calls the same pure check the replay calls, and hands it two things the replay does not: `textInHand`, and a second
argument to the function that builds a paid request. The replay's own paid step passes neither, which the check reads
as "the search did not fail", so every case behaves as before.

**The two numbers, again** (`replay.test.js`, 75 rows, green):

- All 33 cases, 51 checks: **32 paid nothing, 62.7%**; **31 paid steps, 0.61 a check**.
- Session 1's first 29 cases, 42 checks: 28 paid nothing, 66.7%; 23 paid steps, 0.55 a check. The four cases added by
  the rulings follow-up are mostly about paid readings, which is why the share is lower on all 33.

**What they imply for a month at five plans.** A holding plan is checked every five market days, about 4.3 times a
month, so five plans are about 22 checks. At 0.55 paid steps a check that is about 12 paid steps and, at Phase 0's
estimates for the form's model (about 0.8 cents for step one, 2 cents for step two), about 16 cents a player-month; a
plan strained all month adds about 34 cents. At 0.61 a check it is about 13 paid steps, between 11 and 27 cents
whatever the mix of the two steps. All of it sits inside the 11 to 62 cents the go accepted. These are not a forecast:
the cases were chosen to cover the rules, and the costs are estimates. The first live week prints the real share and the
real costs (section 7).

## 6. What the price-move wake changes (the go's section 3)

| Point | As built | The row |
|---|---|---|
| 1. A check woken by `unusual_move` is an ordinary check | "No public cause found" is the result `quiet` with a "moved" line | `check.session2.test.js` "a check woken for a move is an ordinary check" |
| 2. The wake's `facts.move` is the move of record | The update's numbers are the wake's, digit for digit, though the stored fact read that night says otherwise. `nightMoveOf` is not reached when the wake holds `facts.move` | `run.test.js` F "the wake's move is the move of record: the update's numbers equal the wake's, digit for digit…"; `check.session2.test.js` "the line, the items and the list of moves answered hold the wake's numbers, digit for digit…" |
| 3. A part the wake says is not known stays not known | The shorter line, and no number for the part. Nothing is restated | `run.test.js` F "a part the wake says is not known stays not known" |
| 4. Two move nights in a row, the first not yet answered | One check, one update, and it names both nights | `run.test.js` F; `check.session2.test.js` "two move nights in a row" |
| 5. A move wake first made after its night's check ran | Closed under that check; nothing paid, no second update; counted by the run and by the night script | `run.test.js` F "a move wake first made after its night's check ran…" |

**Carry 6, every check raises the plan's revision.** The test of a wake run meeting a check is kept at the store's
level, and one more row has the wake's real run meet the real job and store (`wakeRunMeets.test.js`, section D).

## 7. The carries (the go's section 4), the night scripts, and the three numbers asked for

**1. The news read reaches back far enough for a thing that waits.** It starts no later than the day of the oldest
headline the last check left unread or waiting, and never later than the last check's night. A headline that waits
across two checks is handed in and shown on the third (`run.test.js` I; `check.session2.test.js` "a headline left
unread by a reading that failed…"). One known limit: section 13, point 3.

**2. `unread` holds 60. What happens to the oldest past that.** The oldest counts, by the order they were first added,
are dropped, and the check's record says how many went (`unread`, `oldest_dropped`). A thing whose count was dropped is
new again with no failed reading against it, so it can be read, and paid for, up to three more times before it is given
up. The night script prints full lists and lists that dropped their oldest as a LOOK AT line. Expected: never. **The
number today: none**, because nothing is live.

**3. Stored headlines that carry no publication.** The night script counts them on its `headlines` line: how many
headlines the night's checks stored, how many of those carry no publication, and how many items shown to a player carry
none. **The number today: none**, because nothing is live; the made-up headlines of the tests say nothing about the
vendor's real ones. The first live night's script gives task 3.3 its number.

**4. What one run can finish.**

- A run has 270 seconds of its own (the platform stops it at 300). It starts a check only while 110 seconds are left,
  because a check's waits on others, each at its limit, add up to 108 seconds (the vendor reads 20, the first paid step
  40, the one search 8, the second paid step 40). It works on four checks at once.
- **If every check takes its full 110 seconds, one run finishes 8** (two in each of four lanes), **and the twelve runs
  of a morning finish 96.** A quiet check makes no paid call and should take a few seconds, so a real run should
  finish many more. That has not been measured: the tests run against an in-memory database, which says nothing about
  real speed.
- **A woken plan the last run did not reach** keeps its wakes open. No check was claimed and nothing was paid for it. The
  next morning's run answers it, once, with the newer night's check. It cannot be paid twice, and it is not lost
  silently: the night script prints "woken plans no check was started for", and the next night's script counts the
  checks "that answered a wake opened on an earlier night" (`run.test.js` G; `run.faults.test.js` M).

**5. The three dashed symbols.** The script exists and was not run (section 2).

**6.** Section 6.

**The two night scripts (the go's section 5).**

`scripts/plan-wake-night.mjs` gains one line for the night's checks (stored, applied and by result, not applied, still
running, how many paid nothing) and, on its `changed` line, how many wakes only had dates added (ruling addition 8).

`scripts/plan-check-night.mjs` is new and read-only. It reads the night's stored checks, the checks still running of
any night, and the plans whose wakes are still open; it writes nothing, makes no vendor request and no model call, and
never reads a key. It prints, as counts, codes and dollar amounts only:

- `checks`: stored, applied, not applied, still running.
- `results`: by result, and plans ended by code.
- `woken by`: by reason, and moves of record.
- `paid`: of the applied checks, how many paid nothing and the share (**the first of the first live week's two
  numbers**); paid steps, first and second, and searches; paid steps a check; reservations the ledger refused; steps
  that failed, by code.
- `money`: every stored check, applied or not: paid steps, searches, the cost known, steps whose cost is not known.
- `gaps`: results that are a gap, by reason; every gap met.
- `updates`: written; not sent, by reason (`no_line_with_items` among them); items, and items a check (**the second of
  the two numbers**).
- `headlines`: stored, with no publication; shown with no publication; news reads cut at the vendor's limit.
- `wakes`: closed without a check of their own (move wakes among them); checks that answered a wake of an earlier night.
- `left woken`: plans no check was started for, held behind an earlier night's unfinished check, still running, not
  applied, woken again since their check.
- Then its LOOK AT lines, or "LOOK AT     nothing".

It prints no player, no plan, no stock, no line a player reads, no headline and no model's words. A code it does not
know by its shape is counted as "other" and never printed (`night.test.js`; on the emulator,
`test/rules/planCheckStore.rules.mjs` "the night script's summary reads the night from the real store…").

## 8. For task 3.3 (what the player sees)

**What an update holds.** As session 1's record lists it, field by field (its section 8), with these from session 2:

- `wokenMoves`: when move wakes woke the check, each night's move of record, newest first. The numbers are the wake's.
- A page the one search found can carry no date: its `publishedDate` is empty, and code's line says "date not stated"
  (DRAFT, section 4).
- An update is created once and never changed. `readPlayerUpdates` returns a player's own, newest first, 50 at most,
  with `more` when there are more. It is one equality query on `userId`, sorted in memory; an index and paging are
  task 3.3's to add when a player can have more than a few.

**Which lines are code's and which are the model's.** Unchanged from session 1. Only two can be the model's: the line
of a `read_through`, and the line of a `strained` result that came from the model's reading, and only when its one
sentence passed every check. `line.by` says which. Every other line is code's: all quiet and "moved" lines, every gap
line, the price ending, the passed date, and the "It is not confirmed" line. The quote under an item is the article's
own words, at most 200 characters, tested to be in the text.

**The refusal and fallback lines that still need words.** One: "date not stated" (DRAFT). Every update has a line
(ruling 8 on session 1's questions): if a check ever has items and no approved line, it sends **no update**, and its
record says so (`no_line_with_items`), so the night script counts it. Expected: never.

**When there is no update.** A check that did not run or was not applied; a strained plan's quiet check with nothing to
state (`strained_quiet`); a check with no line and no item (`no_line`).

**Three notes for the cards.**

- Every check raises the plan's revision. A card must read the plan again before a player's stop.
- A check finished a morning late (taken over after a crash) stores a next check date worked out from its own night,
  which can already be past. The wake job opens it as a late wake the next morning. A card should not print "next
  check: {a past date}" without thought (JT-4).
- A move that waited a check (section 3, point 7) is stated by the next check from the stored prices, not from the wake
  that first carried it, because that wake is closed by then (section 13, point 2).

## 9. For the archetype (stage 6)

**The health words** are session 1's four, unchanged: `not_checked`, `holding`, `strained`, `broken` (its section 9
says what moves a plan between them). The plan's `health.at` is the night's close, not the morning the check ran.
A first check that ended in a gap leaves `not_checked` with the gap's reason; `lastCheck` says a check ran.

**How to read "check pending".** `readCheckOwed(db, { uid, planId })` answers
`{ owed, since, reasons, wakes, unreadable }`:

- `owed` is true while the plan has an open wake.
- `since` is the earliest night an open wake was opened for: the plan's health and facts are as of the last check, and
  something since that night has not been looked at yet.
- `reasons` are the wakes' reasons (`check_date`, `earnings_own`, `earnings_peer`, `request`, `unusual_move`).
- `wakes` is how many open wakes the plan has.
- `unreadable` counts the open wakes stored under the plan id asked that cannot be used. A wake that cannot be read
  cannot say whose it is, so this is a count for whatever plan id is asked: the caller asks only for a plan it has
  already read as the player's.

So "check pending since {night}" means: a check is due and has not run or has not been applied. The archetype's read
should treat the plan's health as possibly stale from that night on, and never read a pending check as a result.

## 10. The diffs asked for whole

Every guard and shared-record edit this session made, whole, against `main`.

### `firestore.rules` (the two new stores, denied to every client): 19 lines added, 0 removed

```diff
@@ -1515,6 +1515,25 @@ service cloud.firestore {
       allow read, write: if false;  // Admin SDK only
     }
 
+    // Beta task 3.2, the check on a followed plan (the go for session 2 of
+    // Dec 23, 2026; build record
+    // docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md):
+    // ideaChecks/{checkId} is one check's whole record (what was read, what
+    // code decided, what each paid step was handed and what it cost);
+    // ideaUpdates/{updateId} is what a player may read of one check. Both are
+    // written only by the nightly job through the Admin SDK. SERVER-ONLY: a
+    // player reads an update through the server (task 3.3's route), never from
+    // a client, so nobody reads or writes either from a client, the plan's
+    // owner or an admin claim included. These blocks equal the default deny
+    // below, so deploying them changes nothing live. Proven by
+    // test/rules/ideaChecksDenials.rules.mjs (npm run test:rules).
+    match /ideaChecks/{checkId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+    match /ideaUpdates/{updateId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
     // Beta task 5.2, the setup scan (session 3's build prompt of Dec 22, 2026;
     // build record docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md):
     // setupScanRows/{night_symbol_family} is one stock's answer on one night,
```

### `api/_utils/compositionProtectedStoresAllowlist.json` (the write allowlist: every new write site, with its reason): 18 lines added, 5 removed

```diff
@@ -594,7 +594,15 @@
     "api/_utils/directionPlans/store.js::closeRunsIn::update::unresolved": 1,
     "api/_utils/directionPlans/store.js::openRunForms::update::unresolved": 2,
     "api/_utils/directionPlans/store.js::openRunForms::create::unresolved": 2,
-    "api/_utils/directionPlans/store.js::settleRun::update::unresolved": 1
+    "api/_utils/directionPlans/store.js::settleRun::update::unresolved": 1,
+    "api/_utils/planChecks/store.js::claimCheck::create::unresolved": 1,
+    "api/_utils/planChecks/store.js::claimCheck::update::unresolved": 1,
+    "api/_utils/planChecks/store.js::reserveStep::update::unresolved": 1,
+    "api/_utils/planChecks/store.js::settleStep::update::unresolved": 1,
+    "api/_utils/planChecks/store.js::closeLateWakes::update::unresolved": 1,
+    "api/_utils/planChecks/store.js::finishCheck::create::unresolved": 1,
+    "api/_utils/planChecks/store.js::finishCheck::set::unresolved": 3,
+    "api/_utils/planChecks/store.js::finishCheck::update::unresolved": 2
   },
   "_notes_spec1_phase3": {
     "api/_utils/mandateClosePass.js::closeBook (set/update)": "SPEC1 Phase 3 (this PR). The §3.6 daily-close transaction — TWO tx.set sites (the deferred-write loop: decisions/{id} expiry receipts + corporateActions/{actionId} logs + CORPORATE_CLOSE receipts; and the dailyRows/{date} row write, whose mandateRef-parameter-rooted chain the scanner cannot resolve even though the collection literal is visible) and one tx.update on the mandate doc (marks/peaks/scoring/health/execState under revision discipline). The atomic reads-before-writes structure must not be restructured to chase a literal. Same class as the Phase 2 executeDecision/writeTerminal entries. Verified targets: mandates/{id}, mandates/{id}/decisions, mandates/{id}/corporateActions, mandates/{id}/dailyRows — none protected. The pendingScoringAppends write (appendScoringWithRetry) resolves via its callee-base literal and needs no entry.",
@@ -924,7 +932,7 @@
     "api/_utils/ideaPlans/store.js::savePlan + stopPlan (create, set, update)": "Beta task 2.1, the plan file, session 2 (the founder's go of 16 Dec 2026; Phase 0 answer Q8, rulings R3 to R7; build review docs/audits/20261216_PLAN_FILE_SESSION2_BUILD_REVIEW.md). HUMAN REVIEW: ONE runTransaction per call, every read before every write. savePlan reads FOUR documents: the owner's form session (sharedResearchSessions/{sessionId}), its research record (researchWork/{researchWorkId}, which the builder takes, ruling R1), the plan (ideaPlans/{planId}, its id the session's id) and the player's counter (ideaPlanIndex/{uid}). It writes nothing when the plan exists (that plan is answered, replay: true), when the session is not the caller's or not a form, its record not its own, the form has no chosen stock or is not complete, or the player already follows PLAN_FOLLOW_MAX plans. Otherwise it writes ONE tx.create of the plan (model.js planOf's record, whole) and ONE tx.set of the counter (the plan id added). stopPlan reads the plan and the counter. It writes nothing unless the plan is the caller's (a missing plan and a stranger's answer alike), it is still followed (an ended plan is answered unchanged) and the rev sent is the plan's. Then it writes ONE tx.update of the plan (model.js stoppedPlanOf: status ended, rev + 1, one story line) and ONE tx.set of the counter (the plan id removed). Two create or update sites and two set sites, on ideaPlans and ideaPlanIndex only. NOT a composition-protected store: both are the plan file's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from planRefOf and planIndexRefOf inside a transaction, as recordStep's do. Reached only through the `plan` action of api/forge/shared-research.js, while SHARED_RESEARCH_FORM_MODE admits the player. Since beta task 2.2, session 2 (the event record), this transaction may also read and create its entries and count a gap on the session: see _notes_event_record."
   },
   "_notes_event_record": {
-    "api/_utils/ideaEvents/store.js::appendEventsIn (create)": "Beta task 2.2, the event record, session 2 (the founder's go and rulings of 17 Dec 2026; build record docs/audits/20261217_EVENT_RECORD_SESSION2_BUILD.md). HUMAN REVIEW: ONE tx.create site, reached only inside the transaction of one of six writers (sharedResearch/store.js openOwnWords, recordRead, recordStep and failStep; ideaPlans/store.js savePlan and stopPlan), and only when the route hands that writer a builder, which it does on the research form's own actions only, while SHARED_RESEARCH_FORM_MODE admits the player. appendEventsIn builds the entries (ideaEvents/model.js), after the writer's own reads and checks, then reads each entry's document (ideaEvents/{entryId}, its id the one model.js eventIdOf derives) before the writer's first write; the writer calls write() among its own writes, which creates each entry not yet there with tx.create. It never updates and never deletes an entry: append only, and a retried transaction builds the same ids, so each entry is written once. A builder that throws, or builds an entry that is not the writer's own player's and form's, the same entry twice, or an entry the store cannot keep (an undefined, a hole, an array in an array, a field name it refuses, a class instance, a function, or a value nested too deep), writes no entry: one log line (the session id, the step id, the kind and the error's message, never an entry or its removed text), and the writer counts the gap on the session (the next note). NOT a composition-protected store: ideaEvents is the event record's own server-only collection, which firestore.rules denies to every client, the owner included (test/rules/ideaEventsDenials.rules.mjs). Unresolved because the ref comes from eventRefOf inside a transaction the caller hands in, as the plan file's do.",
+    "api/_utils/ideaEvents/store.js::appendEventsIn (create)": "Beta task 2.2, the event record, session 2 (the founder's go and rulings of 17 Dec 2026; build record docs/audits/20261217_EVENT_RECORD_SESSION2_BUILD.md). HUMAN REVIEW: ONE tx.create site, reached only inside the transaction of one of eight writers. Six are the research form's (sharedResearch/store.js openOwnWords, recordRead, recordStep and failStep; ideaPlans/store.js savePlan and stopPlan), and only when the route hands that writer a builder, which it does on the research form's own actions only, while SHARED_RESEARCH_FORM_MODE admits the player. Two came later, each listed under its own keys here: directionPlans/store.js openRunForms (plans from a direction) and planChecks/store.js finishCheck (beta task 3.2: the check_ran entry, written by the nightly job only, behind PLAN_CHECK_ENABLED, off). appendEventsIn builds the entries (ideaEvents/model.js), after the writer's own reads and checks, then reads each entry's document (ideaEvents/{entryId}, its id the one model.js eventIdOf derives) before the writer's first write; the writer calls write() among its own writes, which creates each entry not yet there with tx.create. It never updates and never deletes an entry: append only, and a retried transaction builds the same ids, so each entry is written once. A builder that throws, or builds an entry that is not the writer's own player's and form's, the same entry twice, or an entry the store cannot keep (an undefined, a hole, an array in an array, a field name it refuses, a class instance, a function, or a value nested too deep), writes no entry: one log line (the session id, the step id, the kind and the error's message, never an entry or its removed text), and the writer counts the gap on the session (the next note). NOT a composition-protected store: ideaEvents is the event record's own server-only collection, which firestore.rules denies to every client, the owner included (test/rules/ideaEventsDenials.rules.mjs). Unresolved because the ref comes from eventRefOf inside a transaction the caller hands in, as the plan file's do.",
     "api/_utils/ideaPlans/store.js::savePlan + stopPlan (update: the gap count)": "Beta task 2.2, session 2 (ruling 5: a builder that throws is never silent). HUMAN REVIEW: savePlan gains ONE tx.update of the form session it already reads (sharedResearchSessions/{sessionId}): `eventGaps` + 1, written only when its builder threw. stopPlan gains ONE tx.update of the form session (`eventGaps` + 1), only when its builder threw: it reads that session then, after its own reads and before any write, and writes it only when it is the caller's own (otherwise it logs, and the stop goes on). The four research writers carry the same field in the session write they already make, so their counts do not move: recordStep's and recordRead's session update, failStep's update, openOwnWords's session set. With no builder, or one that builds, no writer writes the field. NOT a composition-protected store (the B1 note's reasons: sharedResearchSessions is Shared Research's own collection). Reached only while SHARED_RESEARCH_FORM_MODE admits the player."
   },
   "_notes_daily_bars": {
@@ -932,17 +940,22 @@
     "api/_utils/dailyBars/store.js::extendRunsMany (create, update) + recordSplits (create, update) + recordNightFacts (update) + recordRatioScan (update)": "Beta task 5.1, the nightly prices, session 2 (the founder's go of 17 Dec 2026: rulings 2, 4 and 5, and the backfill). HUMAN REVIEW: extendRuns now calls extendRunsMany, which keeps session 1's rules unchanged and also serves the backfill (several nights of ONE year a call): dailyBars/{symbol}_{year} in ONE runTransaction per chunk of WRITE_CHUNK (200) symbols, every read (one tx.getAll of the chunk's documents, field-masked to the batch's sessions) before every write. For a symbol with no document for the year: ONE tx.create holding all its bars of the batch. For a symbol with one: at most ONE tx.update carrying every field the batch adds (bars.{session} where no bar is held; differences.{session} or adjustedChanges.{session} appended where a held bar differs, once per fetch time; a held bar is NEVER written again) and updatedAt. For one night the writes are exactly session 1's; session 1's one create site and three update sites are these two sites now, and its three keys are replaced by these. recordSplits keeps each exact split on its stock's yearly document, dailyBars/{symbol}_{year}, in ONE runTransaction per chunk of 200 documents, every read first: ONE tx.update adding splits.{date} where none is kept (a kept split is NEVER overwritten; a later one that differs is appended to splitDifferences.{date}, once per source and fetch time), or, for a stock with no document for the year, ONE tx.create holding only the splits (no bars). recordNightFacts adds the night's facts count to dailyBarNights/{session} with ONE tx.update of the field facts, inside ONE runTransaction that reads the night first and writes nothing when the night is not complete or already carries a complete count. recordRatioScan adds the backfill's ratio scan to dailyBarNights/{session} with ONE tx.update of splits.scan, inside ONE runTransaction that reads the night first and writes nothing unless the night is complete, its splits answer is the ratio check with no file, and no scan is kept. NOT composition-protected stores: dailyBars and dailyBarNights are the nightly prices' own server-only collections, which firestore.rules denies to every client, an admin claim included (test/rules/dailyBarsDenials.rules.mjs). Unresolved because the writes are tx.* calls (the refs are built from a symbol, a year or a session inside the transaction). The two other new write sites are resolved by the scan to plain collections and need no entry: createSplitFile's ref.create of dailySplitFiles/{id} (a night's splits file or one stock's splits list as fetched; created once, never updated; denied to every client) and createFactsDocs' ref.create of dailyRiskFacts/{session}_{symbol} (created once, frozen as computed). Reached from api/cron/daily-bars.js through api/_utils/dailyBars/run.js, only while DAILY_BARS_ENABLED (src/config/dailyBarsFlags.js) is true (it ships false), and from scripts/daily-bars-backfill.mjs, run by hand with --go only after the founder's go at run stop 2."
   },
   "_notes_player_spend": {
-    "api/_utils/playerSpend/store.js::reservePlayerSpend + settlePlayerSpend + releasePlayerSpend (create, update, set)": "Beta task 2.3, the player's monthly limit, session 1 (the founder's go and rulings of 17 Dec 2026; build record docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md). WIRED IN SESSION 2 (build record docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md): one caller, api/_utils/sharedResearch/store.js (beginStep reserves; recordStep, recordRead and failStep settle or release), each in its own transaction, on the research form's step only, while SHARED_RESEARCH_FORM_MODE admits the player; nothing else imports these functions (pinned by api/_utils/playerSpend/dark.test.js). With the form's switch off none of these seven sites runs (the planOff golden's row). HUMAN REVIEW: each function runs inside the CALLER'S transaction and reads everything before it writes. reservePlayerSpend reads the master switch (playerSpendConfig/switch), the player's ledger (playerSpend/{uid}), this operation (playerSpend/{uid}/ops/{opId}) and each open operation old enough to be stale (limits.js STALE_AFTER_MS). It writes nothing when the switch is stopped or malformed (a failed read of it fails the whole transaction), when the operation already exists (an open one is answered as a replay, a closed one refused), when the model is not in the price table or the call states a cache use or server tool the table cannot price, the clock is behind the ledger's month, the ledger is not as written, the open list is full (OPEN_MAX) or the month's total, or the line and the reserve together, lack room for the call's maximum. Otherwise it writes ONE tx.update per stale operation (closed at its maximum, closedBy stale_sweep), ONE tx.create of the operation (ledger.js planReserve's record, whole) and ONE tx.set of the ledger (planReserve's ledger, whole). settlePlayerSpend and releasePlayerSpend each read the ledger and the operation, and write nothing unless the operation is the caller's, still open, and held open by the ledger; then ONE tx.update of the operation (how it closed: the charge, part by part) and ONE tx.set of the ledger. The one exception, a settlement only: an operation a later reservation's sweep already charged at its maximum, whose settlement says it cost more than that maximum. Then the same ONE tx.update of the operation and ONE tx.set of the ledger add only the difference, flagged, once; at or below the maximum nothing is written. A release is only for a step that made no model call and no search, and its caller must say so. Neither reads the switch: what a call cost is always recorded. Three update sites, one create site and three set sites, on playerSpend/{uid} and playerSpend/{uid}/ops/{opId} only. NOT a composition-protected store: both are the ledger's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from ledgerRefOf and opRefOf inside a transaction the caller hands in, as the plan file's do. The player's id is the route's verified uid, which the writer checks against the session's owner in the same transaction before its ledger call, never a body field (session 2's rows send another player's id in the body and find it ignored).",
+    "api/_utils/playerSpend/store.js::reservePlayerSpend + settlePlayerSpend + releasePlayerSpend (create, update, set)": "Beta task 2.3, the player's monthly limit, session 1 (the founder's go and rulings of 17 Dec 2026; build record docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md). WIRED IN SESSION 2 (build record docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md): the first caller, api/_utils/sharedResearch/store.js (beginStep reserves; recordStep, recordRead and failStep settle or release), each in its own transaction, on the research form's step only, while SHARED_RESEARCH_FORM_MODE admits the player. A SECOND CALLER since beta task 3.2, session 2 (the plan thread's ruling 20 of 22 Dec 2026; build record docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md): api/_utils/planChecks/store.js (reserveStep reserves on the monitoring line; settleStep and finishCheck settle or release), each in its own transaction, by the nightly job api/cron/plan-check.js only, behind PLAN_CHECK_ENABLED, off; there the player's id is the stored check's own userId, which the job wrote from the plan it read, and no request carries one. Nothing else imports these functions (pinned by api/_utils/playerSpend/dark.test.js). With the form's switch off and the check's switch off none of these seven sites runs (the planOff golden's row; api/cron/plan-check.dark.test.js). HUMAN REVIEW: each function runs inside the CALLER'S transaction and reads everything before it writes. reservePlayerSpend reads the master switch (playerSpendConfig/switch), the player's ledger (playerSpend/{uid}), this operation (playerSpend/{uid}/ops/{opId}) and each open operation old enough to be stale (limits.js STALE_AFTER_MS). It writes nothing when the switch is stopped or malformed (a failed read of it fails the whole transaction), when the operation already exists (an open one is answered as a replay, a closed one refused), when the model is not in the price table or the call states a cache use or server tool the table cannot price, the clock is behind the ledger's month, the ledger is not as written, the open list is full (OPEN_MAX) or the month's total, or the line and the reserve together, lack room for the call's maximum. Otherwise it writes ONE tx.update per stale operation (closed at its maximum, closedBy stale_sweep), ONE tx.create of the operation (ledger.js planReserve's record, whole) and ONE tx.set of the ledger (planReserve's ledger, whole). settlePlayerSpend and releasePlayerSpend each read the ledger and the operation, and write nothing unless the operation is the caller's, still open, and held open by the ledger; then ONE tx.update of the operation (how it closed: the charge, part by part) and ONE tx.set of the ledger. The one exception, a settlement only: an operation a later reservation's sweep already charged at its maximum, whose settlement says it cost more than that maximum. Then the same ONE tx.update of the operation and ONE tx.set of the ledger add only the difference, flagged, once; at or below the maximum nothing is written. A release is only for a step that made no model call and no search, and its caller must say so. Neither reads the switch: what a call cost is always recorded. Three update sites, one create site and three set sites, on playerSpend/{uid} and playerSpend/{uid}/ops/{opId} only. NOT a composition-protected store: both are the ledger's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from ledgerRefOf and opRefOf inside a transaction the caller hands in, as the plan file's do. The player's id is the route's verified uid, which the writer checks against the session's owner in the same transaction before its ledger call, never a body field (session 2's rows send another player's id in the body and find it ignored).",
     "api/_utils/playerSpend/refusals.js::countPlayerSpendRefusal (set)": "Beta task 2.3, session 2 (the founder's answer 1 to session 1's questions; build record docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md). HUMAN REVIEW: ONE set with merge, outside any transaction, on playerSpendRefusals/{month}_{uid} only: { v, uid, month, counts: { <code>: FieldValue.increment(1) }, updatedAt }. Called only by api/forge/shared-research.js, after beginStep's reservation was refused month_limit or paid_calls_stopped (never for another code, and never inside the refused transaction, which still writes nothing), one call with no retry of our own (the SDK may resend its commit after a transport error, so a count can run high, never low), waited for at most REFUSAL_COUNT_DEADLINE_MS, and handed to waitUntil where the runtime has it: it never changes or delays the player's answer, and its failure is logged only. The uid is the gate's verified uid. Listed by name: playerSpendRefusals joined PROTECTED_COLLECTIONS (compositionProtectedStoresScan.js) in session 2 so that this one site is counted, as the founder asked; a second writer fails the scan. Not one of the composition fence's stores: listed only so its one write site is counted; the ledger's own server-only collection, which firestore.rules denies to every client, the owner included (test/rules/playerSpendDenials.rules.mjs)."
   },
   "_notes_player_removal": {
-    "api/_utils/playerRemoval/firestore.js::deleteFound (delete)": "The by-hand removal of one invited player's data (ruling R7 of 17 Dec 2026, docs/audits/20261217_PHASE0_INVITED_PLAYERS.md; its build prompt of 18 Dec 2026; build record docs/audits/20261221_PLAYER_REMOVAL_BUILD.md). HUMAN REVIEW: ONE batch.delete, inside deleteFound's loop, and no other write anywhere in api/_utils/playerRemoval/. It deletes only what a plan (planFirestore, same file) found for one uid and proved that player's from the document's own owner field (the one store without an owner field, the day counter sharedResearchQuota/{uid}, by its id and a player's day's shape), and each delete carries the update time the plan read as a precondition (a document written since is not deleted; its batch fails whole and a rerun finishes the job). Refused whole, nothing deleted, while the plan holds an anomaly: a document found by the player's id whose owner is someone else, a session that is not a research form, a research record of another origin, a subcollection the removal does not know. The stores are model.js STORES: playerNotices, playerSpendRefusals, playerSpend/{uid}/ops, playerSpend, sharedResearchQuota, ideaWakes and ideaCheckRequests (beta task 3.1), ideaPlans, ideaPlanIndex, researchWork, the event record and sharedResearchSessions. Called only by scripts/remove-player-data.mjs, which the founder runs by hand with the uid typed twice; nothing in the app calls it (pinned by api/_utils/playerRemoval/importers.census.test.js: outside its folder only that command, its test, its emulator proof and the thesis census load the removal). The refs come from the plan's snapshots, so the scan cannot resolve their collection: listed as unresolved. So the notes on playerSpendRefusals and playerNotices that say a second writer fails the scan hold for a writer the scan resolves; this delete is the second writer of each, and the importer census, not the scan, keeps it to the founder's command. The shadow log's file deletes (shadow.js, cloud storage) are not Firestore writes."
+    "api/_utils/playerRemoval/firestore.js::deleteFound (delete)": "The by-hand removal of one invited player's data (ruling R7 of 17 Dec 2026, docs/audits/20261217_PHASE0_INVITED_PLAYERS.md; its build prompt of 18 Dec 2026; build record docs/audits/20261221_PLAYER_REMOVAL_BUILD.md). HUMAN REVIEW: ONE batch.delete, inside deleteFound's loop, and no other write anywhere in api/_utils/playerRemoval/. It deletes only what a plan (planFirestore, same file) found for one uid and proved that player's from the document's own owner field (the one store without an owner field, the day counter sharedResearchQuota/{uid}, by its id and a player's day's shape), and each delete carries the update time the plan read as a precondition (a document written since is not deleted; its batch fails whole and a rerun finishes the job). Refused whole, nothing deleted, while the plan holds an anomaly: a document found by the player's id whose owner is someone else, a session that is not a research form, a research record of another origin, a subcollection the removal does not know. The stores are model.js STORES: playerNotices, playerSpendRefusals, playerSpend/{uid}/ops, playerSpend, sharedResearchQuota, ideaWakes and ideaCheckRequests (beta task 3.1), ideaChecks and ideaUpdates (beta task 3.2, session 2), ideaPlans, ideaPlanIndex, researchWork, the event record and sharedResearchSessions. Called only by scripts/remove-player-data.mjs, which the founder runs by hand with the uid typed twice; nothing in the app calls it (pinned by api/_utils/playerRemoval/importers.census.test.js: outside its folder only that command, its test, its emulator proof and the thesis census load the removal). The refs come from the plan's snapshots, so the scan cannot resolve their collection: listed as unresolved. So the notes on playerSpendRefusals and playerNotices that say a second writer fails the scan hold for a writer the scan resolves; this delete is the second writer of each, and the importer census, not the scan, keeps it to the founder's command. The shadow log's file deletes (shadow.js, cloud storage) are not Firestore writes."
   },
   "_notes_plan_wakes": {
     "api/_utils/planWakes/store.js::applyPlanWrites (create, update, set) + recordNight (create, set)": "Beta task 3.1, what wakes research, session 2 (the founder's go of 21 Dec 2026; rulings R-5, R-9, R-10; build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md). HUMAN REVIEW: applyPlanWrites applies ONE plan's writes, as decideNight (rules.js) listed them, in ONE runTransaction, all of them or none. It first reads, in one tx.getAll, the plan, the plan's request record and every wake to be written, and writes nothing (answering the reason) when the plan is gone or its rev is not the one decided on, when a wake to be made exists, when a wake to be changed is not in the state the decision read, or when the open request is another; and, when another run of the same night left these writes there already, nothing but the dates this run read, added to the list as it is stored. Then: one tx.create per new wake (ideaWakes/{wakeId}, its id derived from the plan, the reason and the reason's key), one tx.update per changed wake (opened, withdrawn or reinstated, or only the night's dates read added), and at most ONE tx.set of ideaCheckRequests/{planId} (the plan's open request closed). THE PLAN IS ONLY READ: no write here names ideaPlans, and none writes the event record. recordNight writes the night's counts, ideaWakeNights/{night} (no player, plan or wake named; while a partial night has a run to come, also the earnings answers already read, under a hash of each symbol), in ONE runTransaction that reads the night and the newest night on record first: ONE tx.create for a night with no document, ONE tx.set over a partial one; nothing for a complete night, nothing for a night older than the newest on record, and nothing when this run's own record is already there. Reached only from api/cron/plan-wake.js through api/_utils/planWakes/run.js (planWakes.census.test.js), and only while PLAN_WAKE_ENABLED (src/config/planWakeFlags.js) is true; it ships false. NOT a composition-protected store: ideaWakes, ideaWakeNights and ideaCheckRequests are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaWakesDenials.rules.mjs). Unresolved because the writes are tx.* calls on refs built from an id.",
-    "api/_utils/planWakes/store.js::closeWakesIn (update)": "Beta task 3.1, what wakes research, session 2 (the founder's go of 21 Dec 2026; rulings R-5, R-9, R-10; build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md). HUMAN REVIEW: ONE tx.update site, for task 3.2, inside the caller's own transaction: it closes the wakes one check answered (ideaWakes/{wakeId}: state and closed only). It reads every wake first (tx.getAll) and answers a refusal, with nothing written, when any of them is missing, another plan's, not open, or opened on a later night; a wake the same check closed before is left as it is. NOTHING CALLS IT YET (planWakes.census.test.js holds the store's importers by name). NOT a composition-protected store: ideaWakes, ideaWakeNights and ideaCheckRequests are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaWakesDenials.rules.mjs). Unresolved because the writes are tx.* calls on refs built from an id.",
+    "api/_utils/planWakes/store.js::closeWakesIn (update)": "Beta task 3.1, what wakes research, session 2 (the founder's go of 21 Dec 2026; rulings R-5, R-9, R-10; build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md). HUMAN REVIEW: ONE tx.update site, for task 3.2, inside the caller's own transaction: it closes the wakes one check answered (ideaWakes/{wakeId}: state and closed only). It reads every wake first (tx.getAll) and answers a refusal, with nothing written, when any of them is missing, another plan's, not open, or opened on a later night; a wake the same check closed before is left as it is. CALLED since beta task 3.2, session 2 (build record docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md) by api/_utils/planChecks/store.js only: finishCheck (the check's one transaction) and closeLateWakes (a wake first made after its night's check ran), by the nightly job api/cron/plan-check.js, behind PLAN_CHECK_ENABLED, off (planWakes.census.test.js holds the store's importers by name). NOT a composition-protected store: ideaWakes, ideaWakeNights and ideaCheckRequests are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaWakesDenials.rules.mjs). Unresolved because the writes are tx.* calls on refs built from an id.",
     "api/_utils/planWakes/requestStore.js::requestCheck (set)": "Beta task 3.1, what wakes research, session 2 (the founder's go of 21 Dec 2026; rulings R-5, R-9, R-10; build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md). HUMAN REVIEW: ONE tx.set of ideaCheckRequests/{planId}, a player's own \"check now\" on one plan, inside ONE runTransaction that reads the plan and the record before it, so two requests at once cannot both pass. Written only when checkRequestOf (requests.js) admits it: the plan is the caller's own and followed, no request is open, and five sessions have passed since the last; a request already kept is answered as stored. The plan is only read. Refused before any read while PLAN_WAKE_ENABLED is false. NOTHING CALLS IT YET: its route action is task 3.3's. NOT a composition-protected store: ideaWakes, ideaWakeNights and ideaCheckRequests are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaWakesDenials.rules.mjs). Unresolved because the writes are tx.* calls on refs built from an id."
   },
+  "_notes_plan_checks": {
+    "api/_utils/planChecks/store.js::claimCheck (create, update) + reserveStep (update) + settleStep (update)": "Beta task 3.2, the check on a followed plan, session 2 (the founder's go of 23 Dec 2026; build record docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md). HUMAN REVIEW: three small transactions on ideaChecks/{checkId}, the check's own record, whose id is made from the plan and the night, so one plan and one night have one document. claimCheck reads the document and then makes ONE tx.create (no document yet: a running check with this run's claim) or ONE tx.update (the claim alone, and only when the claim it holds is older than CLAIM_STALE_MS); a document that is done, or claimed by a run still at work, is left as it is and nothing is written. reserveStep reads the document (still this run's, the step not yet on it), makes the ledger's one call (playerSpend/store.js reservePlayerSpend, on the monitoring line; the ledger's own writes are listed under its own keys) and then ONE tx.update that writes the step as reserved; a refused reservation writes nothing. settleStep reads the document (the step reserved), makes the ledger's one call (settlePlayerSpend or releasePlayerSpend) and then ONE tx.update that writes the step as settled. Each reads before the ledger call and writes after it, which is the ledger's calling rule. A step on the document is never reserved again, so a paid call is never made twice for one plan and one night. The one exception is not a second reservation: the database can save a commit and lose its answer, and the SDK then runs the function again; reserveStep meets its own step (reserved by this run at this same time), makes no ledger call and no write, and answers that the step is set aside, once. NOT a composition-protected store: ideaChecks and ideaUpdates are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaChecksDenials.rules.mjs). Called only by the nightly job api/cron/plan-check.js through run.js (planChecks.guards.test.js holds the importers by name), behind PLAN_CHECK_ENABLED, off. Unresolved because the writes are tx.* calls on refs built from an id.",
+    "api/_utils/planChecks/store.js::finishCheck (create, set, update)": "Beta task 3.2, the check on a followed plan, session 2 (the founder's go of 23 Dec 2026; build record docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md). HUMAN REVIEW: THE ONE TRANSACTION of a check (the build prompt's rule 11). It reads first: the check's document (still running, still this run's), the plan (the player's own, still followed, still the revision the check was made on), the wakes it answered (planWakes/store.js closeWakesIn), the player's counter when code ended the plan, the event entries (ideaEvents/store.js appendEventsIn), the form session only when an event gap must be counted, and the update's document. Before any of that it refuses, with no transaction at all, an answer whose ending and result do not agree (an ending without the result wrong_if, or the reverse). A document this same run already finished at this same time (a commit that landed with its answer lost, run again by the SDK) is answered from its stored fields, with no ledger call and no write. A paid step still held as reserved, other than the one this call closes, stops it before any write (step_left_reserved): the check stays unfinished and the next run settles that step first. Then the ledger's one call, which closes the last paid step's reservation. Then the writes, all of them or none: closeWakesIn's own update of each wake (listed under its own key); ONE tx.update of ideaPlans/{planId} with ideaPlans/model.js checkedPlanOf's answer (the health, the next check date and the night it was set for, what we know, lastCheck, the revision one more; ended, only when the price wrong-if that code tested was met); ONE tx.set of ideaPlanIndex/{uid}, only for a plan ended by code, which takes it out of the followed list; ONE tx.update of the form session's event-gap count, only when an entry could not be built; the check_ran entry through appendEventsIn (created once, listed under its own key); ONE tx.set of ideaChecks/{checkId} as done, with the record, the fact sheet the check acted on and the wakes closed; and ONE tx.create of ideaUpdates/{updateId}, only when the check has an update and none is stored yet. When the plan is gone, ended, at another revision, or has no wake left, it makes ONE tx.set of ideaChecks/{checkId} only (done, not applied, with why): the plan, the wakes and the event record are untouched. So the three tx.set sites are the check's document twice (applied, not applied) and the counter. A model's answer never ends a plan here: checkedPlanOf throws unless the maker is code, and the check hands it an ending only from the price test code ran. ideaPlans and ideaPlanIndex are written elsewhere only by ideaPlans/store.js (save, stop). NOT a composition-protected store: ideaChecks and ideaUpdates are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaChecksDenials.rules.mjs). Called only by the nightly job api/cron/plan-check.js through run.js (planChecks.guards.test.js holds the importers by name), behind PLAN_CHECK_ENABLED, off. Unresolved because the writes are tx.* calls on refs built from an id.",
+    "api/_utils/planChecks/store.js::closeLateWakes (update)": "Beta task 3.2, the check on a followed plan, session 2 (the founder's go of 23 Dec 2026, section 3 point 5; build record docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md). HUMAN REVIEW: ONE tx.update of ideaChecks/{checkId}. A wake opened on a night the plan's last check already answered is closed under THAT check's id and THAT night (closeWakesIn's own update, listed under its own key), and is added to that check's lateWakes list, so the night script can count a move wake closed without a check of its own. It reads the check's document first and writes nothing unless that is this plan's finished, applied check; a wake closed or withdrawn meanwhile is left as it is. Nothing is paid and the plan is not written. NOT a composition-protected store: ideaChecks and ideaUpdates are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaChecksDenials.rules.mjs). Called only by the nightly job api/cron/plan-check.js through run.js, behind PLAN_CHECK_ENABLED, off. Unresolved because the writes are tx.* calls on refs built from an id."
+  },
   "_notes_setup_scan": {
     "api/_utils/setupScan/store.js::addOnce (update)": "Beta task 5.2, the setup scan, session 3 (the build prompt of 22 Dec 2026, rulings 2 and 3; build record docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md). HUMAN REVIEW: ONE tx.update site, of setupScanCases/{caseId}, inside ONE runTransaction that reads the case first and writes nothing when it is missing or does not stand where the addition belongs. It has two callers in the same file: addFillChecks (followed, notFollowedWhy and fillCheck, only on a case still waiting for its fill check) and addEndings (ending, only on a case that is open), so each is added once and a second add is refused and counted. The rows and cases themselves are made with ref.create, never set. NOT a composition-protected store: setupScanRows, setupScanCases, setupScanNights and setupScanState are this task's own server-only collections, which firestore.rules denies to every client, an admin claim included (test/rules/setupScanDenials.rules.mjs), and none holds a player's data. Called only by the nightly job api/cron/setup-scan.js through run.js (setupScanImportGuard.test.js holds the importers by name), behind SETUP_SCAN_ENABLED, off. Unresolved because the writes are tx.* calls on refs built from an id.",
     "api/_utils/setupScan/store.js::writeNight (set)": "Beta task 5.2, the setup scan, session 3 (the build prompt of 22 Dec 2026, rulings 2 and 3; build record docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md). HUMAN REVIEW: TWO tx.set, setupScanNights/{night_family} (the night's counts; no stock named) and setupScanState/{family} (the series: its floor, last finished night, what it waits for, the versions), inside ONE runTransaction that reads both first and writes neither when the series' last finished night is not the one the run read, or when the night is already finished. It has two callers in the same file, finishNight and noteWaiting. NOT a composition-protected store: setupScanRows, setupScanCases, setupScanNights and setupScanState are this task's own server-only collections, which firestore.rules denies to every client, an admin claim included (test/rules/setupScanDenials.rules.mjs), and none holds a player's data. Called only by the nightly job api/cron/setup-scan.js through run.js (setupScanImportGuard.test.js holds the importers by name), behind SETUP_SCAN_ENABLED, off. Unresolved because the writes are tx.* calls on refs built from an id."
```

### `api/_utils/playerRemoval/model.js` (the removal list: the two stores): 6 lines added, 0 removed

```diff
@@ -15,6 +15,9 @@
 //   ideaWakes/{wakeId}                   why a plan is checked again         a query on `userId`
 //   ideaCheckRequests/{planId}           the player's "check now" requests   a query on `userId` (both before the plans
 //                                                                           they name; beta task 3.1)
+//   ideaChecks/{checkId}                 each check's whole record          a query on `userId`
+//   ideaUpdates/{updateId}               what the player may read of one    a query on `userId` (both before the plans
+//                                                                           they name; beta task 3.2)
 //   ideaPlans/{planId}                   the plans followed                 a query on `userId`
 //   ideaPlanIndex/{uid}                  the plans' counter                 id = uid, owner `userId` (deleted after the plans)
 //   researchWork/{researchWorkId}        the research records              a query on `userId`
@@ -48,6 +51,7 @@ import { RESEARCH_WORK_COLLECTION } from '../researchRecords/model.js';
 import { IDEA_PLANS_COLLECTION, IDEA_PLAN_INDEX_COLLECTION } from '../ideaPlans/model.js';
 import { IDEA_EVENTS_COLLECTION } from '../ideaEvents/model.js';
 import { IDEA_WAKES_COLLECTION, IDEA_CHECK_REQUESTS_COLLECTION } from '../planWakes/model.js';
+import { IDEA_CHECKS_COLLECTION, IDEA_UPDATES_COLLECTION } from '../planChecks/model.js';
 import { PLAYER_NOTICES_COLLECTION } from '../invitedPlayers/notice.js';
 import { PLAYER_SPEND_COLLECTION, PLAYER_SPEND_OPS_COLLECTION } from '../playerSpend/ledger.js';
 import { PLAYER_SPEND_REFUSALS_COLLECTION } from '../playerSpend/refusals.js';
@@ -90,6 +94,8 @@ export const STORES = Object.freeze([
   { key: 'quota', label: QUOTA_COLLECTION, collection: QUOTA_COLLECTION, find: FIND.BY_ID, owner: null, fields: ['etDate', 'investigationsOpened', 'steps', 'framings'], subcollections: [] },
   { key: 'wakes', label: IDEA_WAKES_COLLECTION, collection: IDEA_WAKES_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
   { key: 'checkRequests', label: IDEA_CHECK_REQUESTS_COLLECTION, collection: IDEA_CHECK_REQUESTS_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
+  { key: 'checks', label: IDEA_CHECKS_COLLECTION, collection: IDEA_CHECKS_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
+  { key: 'updates', label: IDEA_UPDATES_COLLECTION, collection: IDEA_UPDATES_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
   { key: 'plans', label: IDEA_PLANS_COLLECTION, collection: IDEA_PLANS_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
   { key: 'planIndex', label: IDEA_PLAN_INDEX_COLLECTION, collection: IDEA_PLAN_INDEX_COLLECTION, find: FIND.BY_ID, owner: 'userId', fields: ['userId'], subcollections: [] },
   { key: 'records', label: RESEARCH_WORK_COLLECTION, collection: RESEARCH_WORK_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId', 'origin'], subcollections: [] },
```

### `src/config/flagPinGuard.test.js` (the flag guard: the new switch, pinned off): 4 lines added, 0 removed

```diff
@@ -71,6 +71,8 @@ const FLAG_SOURCE_MODULES = [
   'src/config/planWakeFlags.js',
   // Beta task 5.2: the setup scan's nightly job, a module of its own (its header says why).
   'src/config/setupScanFlags.js',
+  // Beta task 3.2: the switch of the check on a followed plan, a module of its own (its header says why).
+  'src/config/planCheckFlags.js',
 ];
 
 // ── Deliberately-dark flags (founder ruling 2026-08-10: keep the loud tripwire) ─
@@ -555,6 +557,8 @@ const DARK_BY_DESIGN = {
     'What wakes research (beta task 3.1, build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md): with it off the nightly job answers skipped before it takes a Firestore handle, and a "check now" request is refused before any read. A wake asks for a paid check, which is task 3.2\'s: it turns on in its own pull request once 3.2 is ready, which drops this entry in the same commit.',
   PLAN_WAKE_MOVES_ENABLED:
     'The price-move wake (rule version plan-wake/2, build record docs/audits/20261223_PLAN_WAKE_MOVES_BUILD.md): with it off the nightly job makes no read of the stored price facts and decides every night exactly as rule version 1 did. The stored fact fires on about one night in forty for a stock; the line to wake on goes to Astra first. It turns on in its own pull request, after PLAN_WAKE_ENABLED and task 3.2 are on, which drops this entry in the same commit.',
+  PLAN_CHECK_ENABLED:
+    'The check on a followed plan (beta task 3.2, build record docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md): with it off the nightly job answers skipped before it takes a Firestore handle or makes a request. A check sets a player\'s money aside, may make up to two paid model steps, and changes a plan; Gate B (the paid sitting, session 3) has not been read. It turns on in its own pull request, after the wake job is on, the rules are deployed and the founder says so. The flip sets the literal to true with its paragraph in planCheckFlags.js, moves planCheckFlags.test.js and plan-check.dark.test.js, and drops this entry, in ONE commit (BUILD_RULES §2).',
   // SETUP_SCAN_ENABLED intentionally ABSENT: the setup scan's nightly job flipped
   // true in task 5.2's own pull request (the plan thread's prompt of 22 Dec 2026,
   // after #1212, #1214 and #1215 merged, the indexes were deployed and the nightly
```

### `vercel.json` (the schedule entry): 4 lines added, 0 removed

```diff
@@ -240,6 +240,10 @@
     {
       "path": "/api/cron/setup-scan",
       "schedule": "35 11,12 * * 2-6"
+    },
+    {
+      "path": "/api/cron/plan-check",
+      "schedule": "*/5 13 * * 2-6"
     }
   ]
 }
```

### `api/_utils/__fixtures__/scheduledJobHandlers.js` (the handler list): 2 lines added, 1 removed

```diff
@@ -15,7 +15,7 @@
 //
 // The 52 handlers of the founder's list (row F), plus film-room-debrief (DF-7's guard, the meaning the guard keeps) and
 // activate-training-pod (an internal route called by training-pick with the same bearer), so one form is left
-// (the founder's Q-2). plan-wake (beta task 3.1) and setup-scan (beta task 5.2) joined when they were built. api/agent/decide.js is fenced (BUILD_RULES §1) and keeps its own check: not listed.
+// (the founder's Q-2). plan-wake (beta task 3.1), setup-scan (beta task 5.2) and plan-check (beta task 3.2) joined when they were built. api/agent/decide.js is fenced (BUILD_RULES §1) and keeps its own check: not listed.
 
 export const GUARDED_HANDLERS = Object.freeze([
   Object.freeze({ file: 'api/cron/agent-batch-review.js', scheduled: true }),
@@ -39,6 +39,7 @@ export const GUARDED_HANDLERS = Object.freeze([
   Object.freeze({ file: 'api/cron/live-draft-fire.js', scheduled: true }),
   Object.freeze({ file: 'api/cron/mandate-evaluate.js', scheduled: true }),
   Object.freeze({ file: 'api/cron/mandate-rollover.js', scheduled: true }),
+  Object.freeze({ file: 'api/cron/plan-check.js', scheduled: true }),
   Object.freeze({ file: 'api/cron/plan-wake.js', scheduled: true }),
   Object.freeze({ file: 'api/cron/process-draft-claims.js', scheduled: true }),
   Object.freeze({ file: 'api/cron/process-pending-reflections.js', scheduled: true }),
```

### `api/_utils/cronSecretAuth.census.test.js` (the cron guard's census): 1 lines added, 1 removed

```diff
@@ -338,7 +338,7 @@ describe('the scheduler guard census', { timeout: 60_000 }, () => {
       expect(FILES, f).toContain(f);
     }
     expect(new Set(LISTED).size).toBe(LISTED.length);
-    expect(LISTED.length).toBe(56);
+    expect(LISTED.length).toBe(57); // 56 → 57: the check on a followed plan (api/cron/plan-check.js, beta task 3.2)
   });
 
   it('1. no code under api/ reads the x-vercel-cron header', () => {
```

### `api/cron/schedulerGuard.everyHandler.test.js` (the scheduler guard: every handler): 2 lines added, 2 removed

```diff
@@ -184,8 +184,8 @@ describe.each(GUARDED_HANDLERS)('$file', (entry) => {
 });
 
 describe('the matrix covers THE LIST, and its "no work" is not vacuous', () => {
-  it('has every listed handler, and the list has 56', () => {
-    expect(GUARDED_HANDLERS).toHaveLength(56);
+  it('has every listed handler, and the list has 57', () => {
+    expect(GUARDED_HANDLERS).toHaveLength(57); // 56 → 57: the check on a followed plan (api/cron/plan-check.js, beta task 3.2)
   });
   // The refusal rows say "before any work"; that means something only if the same counters see work once a call is
   // admitted. Every admitted call either started work (a Firestore handle, a request, a model call) or answered on its
```

### `api/cron/agent-evaluate.measuredFollowup.test.js` (a schedule-count pin (50 to 51)): 2 lines added, 1 removed

```diff
@@ -191,7 +191,8 @@ describe('F1 — the schedule: after agent-daily-scores, the same ET evening, bo
     // 47 → 48: the nightly prices (/api/cron/daily-bars — beta task 5.1, founder ruling Q-8 of Dec 16, 2026; BUILD_RULES §6).
     // 48 → 49: what wakes research (/api/cron/plan-wake — beta task 3.1, ruling R-5 of Dec 21, 2026; BUILD_RULES §6).
     // 49 → 50: the setup scan (/api/cron/setup-scan — beta task 5.2, the session 3 build prompt of Dec 22, 2026; BUILD_RULES §6).
-    expect(VERCEL.crons).toHaveLength(50);
+    // 50 → 51: the check on a followed plan (/api/cron/plan-check — beta task 3.2, the go for session 2 of Dec 23, 2026; BUILD_RULES §6).
+    expect(VERCEL.crons).toHaveLength(51);
   });
 
   it.each([...EDT_WEEK, ...EST_WEEK])('a battle created %s 10:00 ET settles that ET evening, after daily-scores and before the tape close', (day) => {
```

### `api/cron/compute-index-intelligence.axes.test.js` (a schedule-count pin (50 to 51)): 3 lines added, 2 removed

```diff
@@ -125,8 +125,9 @@ describe('compute-index-intelligence — Phase A axis block wiring', () => {
     // Room agent's words (/api/cron/film-room-debrief — spec FILM_ROOM_BUILD_D2_WORDS_SPEC_V1 §7, DW-7); 48 with the nightly prices
     // (/api/cron/daily-bars — beta task 5.1, founder ruling Q-8 of Dec 16, 2026; BUILD_RULES §6); 49 with what wakes
     // research (/api/cron/plan-wake — beta task 3.1, ruling R-5 of Dec 21, 2026; BUILD_RULES §6); 50 with the setup scan
-    // (/api/cron/setup-scan — beta task 5.2, the session 3 build prompt of Dec 22, 2026; BUILD_RULES §6). The axis block itself still adds none.
-    expect((vercel.match(/"schedule"/g) || []).length).toBe(50);
+    // (/api/cron/setup-scan — beta task 5.2, the session 3 build prompt of Dec 22, 2026; BUILD_RULES §6); 51 with the check on a
+    // followed plan (/api/cron/plan-check — beta task 3.2, the go for session 2 of Dec 23, 2026; BUILD_RULES §6). The axis block itself still adds none.
+    expect((vercel.match(/"schedule"/g) || []).length).toBe(51);
     expect(vercel).toMatch(/"\/api\/cron\/intraday-poll"/);
     expect(vercel).toMatch(/"\/api\/cron\/intraday-validate"/);
     expect(vercel).not.toMatch(/rankingSnapshots/);
```

### `api/agent/research.dark.test.js` (a schedule-count pin (50 to 51)): 2 lines added, 2 removed

```diff
@@ -136,9 +136,9 @@ describe('the grounded prompt does not move', () => {
 });
 
 describe('§6 — the cost and the cron budget', () => {
-  it('adds NO cron entry: vercel.json carries 50 entries (39 at this arc\'s landing + the two Intraday Data Build 1 crons — contract G10 — + the Film Room tape close and candle passes, spec FILM_ROOM_BUILD_A_TAPE_SPEC_V1_2 §5–§6 + the BaggerBomb evening settlement, ruling F1 + the Huddle S1 worker, spec V1.1 §5.3 / Amendment A §A10 + the chart evidence sweep, spec CHART_EVIDENCE_SPEC_V1 SW-1 + the Film Room debrief pass, spec FILM_ROOM_BUILD_D2_WORDS_SPEC_V1 §7 DW-7 + the nightly prices, beta task 5.1 ruling Q-8 + what wakes research, beta task 3.1 ruling R-5 + the setup scan, beta task 5.2 session 3, BUILD_RULES §6)', () => {
+  it('adds NO cron entry: vercel.json carries 51 entries (39 at this arc\'s landing + the two Intraday Data Build 1 crons — contract G10 — + the Film Room tape close and candle passes, spec FILM_ROOM_BUILD_A_TAPE_SPEC_V1_2 §5–§6 + the BaggerBomb evening settlement, ruling F1 + the Huddle S1 worker, spec V1.1 §5.3 / Amendment A §A10 + the chart evidence sweep, spec CHART_EVIDENCE_SPEC_V1 SW-1 + the Film Room debrief pass, spec FILM_ROOM_BUILD_D2_WORDS_SPEC_V1 §7 DW-7 + the nightly prices, beta task 5.1 ruling Q-8 + what wakes research, beta task 3.1 ruling R-5 + the setup scan, beta task 5.2 session 3 + the check on a followed plan, beta task 3.2 session 2, BUILD_RULES §6)', () => {
     const vercel = JSON.parse(read('vercel.json'));
-    expect(vercel.crons).toHaveLength(50);
+    expect(vercel.crons).toHaveLength(51);
     expect(vercel.crons.some((c) => /research/i.test(c.path))).toBe(false);
   });
```

### `docs/BUILD_RULES.md` (section 6: the budget line (51 of 100)): 1 lines added, 1 removed

```diff
@@ -75,7 +75,7 @@ Every catalog event (see `VISION_PROGRAM_POST_LAUNCH_PLACEMENT_ADDENDUM_A` §4 +
 
 ## 6. Cron constraints
 
-- **Budget:** **50/100** schedule entries used at HEAD (counted from the `crons` array in `vercel.json`; Film Room Build A1 added `film-tape-close` and `film-tape-candles`, taking the count 41 → 43 — founder-cited, Flash 2026-09-29; the BaggerBomb evening settlement, `agent-evaluate?mode=settle` at `0 2 * * 2-6`, took it 43 → 44 — founder ruling F1, Flash 2026-10-25; the Huddle S1 queue worker, `huddle-worker` at `*/2 12-21 * * 1-5`, took it 44 → 45 — Huddle S1 build prompt of Nov 7, 2026 and spec V1.1 §5.1 / Amendment A §A10, Flash 2026-11-07; it exits at once while `DRB_HUDDLE_ENABLED` is off; the chart evidence sweep, `setup-evidence-sweep` at `30 12,22,23 * * 1-5`, took it 45 → 46 — the chart-evidence build prompt of Nov 15, 2026 (V1.1), ruling SW-1, approved by the founder's Nov 15 "Yes to all", spec `CHART_EVIDENCE_SPEC_V1.md`; it answers `{ skipped: true }` at once while `SETUP_EVIDENCE_SWEEP_ENABLED` is off; the Film Room agent's words, `film-room-debrief` at `45 3 * * 2-6`, took it 46 → 47 — the Film Room D2 build prompt of Nov 21, 2026, spec `FILM_ROOM_BUILD_D2_WORDS_SPEC_V1_20261121.md` §7, ruling DW-7 (the founder's FD-4): its own entry so model calls never share the close pass's 300-second budget and a failure never touches the tape; it answers `{ skipped: true }` at once while `FILM_ROOM_DEBRIEF_MODE` is `'off'`; the nightly prices, `daily-bars` at `15 10,11 * * 2-6` (4:15 and 5:15 AM Central standard time, Tuesday to Saturday), took it 47 → 48 — beta task 5.1, the build prompt of Dec 16, 2026 and the founder's ruling Q-8 of the same day (Phase 0 report `docs/audits/20261216_PHASE0_NIGHTLY_BARS.md`): two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `DAILY_BARS_ENABLED` is off; what wakes research, `plan-wake` at `45 11,12 * * 2-6` (5:45 and 6:45 AM Central standard time, Tuesday to Saturday), took it 48 → 49 — beta task 3.1, the build prompt of Dec 21, 2026 and the founder's go for its session 2 of the same day (Phase 0 ruling R-5): after the nightly prices and before the open, two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `PLAN_WAKE_ENABLED` is off; the setup scan, `setup-scan` at `35 11,12 * * 2-6` (5:35 and 6:35 AM Central standard time, Tuesday to Saturday), took it 49 → 50 — beta task 5.2, the session 3 build prompt of Dec 22, 2026: after the nightly prices and before the wake job, two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `SETUP_SCAN_ENABLED` is off). **Vercel's per-project cron limit is 100 on all plans** — raised January 2026; verified by the founder's reviewer 2026-09-18, and the limit contract `INTRADAY_DATA_BUILD_1_CONTRACT_V1_1.md` G10 already recorded. *(Corrected Sep 19, 2026 — founder ruling carried in the Intraday Data Build 1 addendum. The previous text read "39/40 … assumed Pro ceiling … one slot remains", which was a stale assumption, never a measured limit; it would have forced a STOP on the two Intraday Data entries that took the count 39 → 41. The earlier "at most 2" tournament allowance is spent and stays spent.)* **Prefer branching inside existing handlers over new entries** — the preference survives the ceiling correction: entries are cheap now, but each one is another schedule to reason about under DST and another handler to keep idempotent.
+- **Budget:** **51/100** schedule entries used at HEAD (counted from the `crons` array in `vercel.json`; Film Room Build A1 added `film-tape-close` and `film-tape-candles`, taking the count 41 → 43 — founder-cited, Flash 2026-09-29; the BaggerBomb evening settlement, `agent-evaluate?mode=settle` at `0 2 * * 2-6`, took it 43 → 44 — founder ruling F1, Flash 2026-10-25; the Huddle S1 queue worker, `huddle-worker` at `*/2 12-21 * * 1-5`, took it 44 → 45 — Huddle S1 build prompt of Nov 7, 2026 and spec V1.1 §5.1 / Amendment A §A10, Flash 2026-11-07; it exits at once while `DRB_HUDDLE_ENABLED` is off; the chart evidence sweep, `setup-evidence-sweep` at `30 12,22,23 * * 1-5`, took it 45 → 46 — the chart-evidence build prompt of Nov 15, 2026 (V1.1), ruling SW-1, approved by the founder's Nov 15 "Yes to all", spec `CHART_EVIDENCE_SPEC_V1.md`; it answers `{ skipped: true }` at once while `SETUP_EVIDENCE_SWEEP_ENABLED` is off; the Film Room agent's words, `film-room-debrief` at `45 3 * * 2-6`, took it 46 → 47 — the Film Room D2 build prompt of Nov 21, 2026, spec `FILM_ROOM_BUILD_D2_WORDS_SPEC_V1_20261121.md` §7, ruling DW-7 (the founder's FD-4): its own entry so model calls never share the close pass's 300-second budget and a failure never touches the tape; it answers `{ skipped: true }` at once while `FILM_ROOM_DEBRIEF_MODE` is `'off'`; the nightly prices, `daily-bars` at `15 10,11 * * 2-6` (4:15 and 5:15 AM Central standard time, Tuesday to Saturday), took it 47 → 48 — beta task 5.1, the build prompt of Dec 16, 2026 and the founder's ruling Q-8 of the same day (Phase 0 report `docs/audits/20261216_PHASE0_NIGHTLY_BARS.md`): two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `DAILY_BARS_ENABLED` is off; what wakes research, `plan-wake` at `45 11,12 * * 2-6` (5:45 and 6:45 AM Central standard time, Tuesday to Saturday), took it 48 → 49 — beta task 3.1, the build prompt of Dec 21, 2026 and the founder's go for its session 2 of the same day (Phase 0 ruling R-5): after the nightly prices and before the open, two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `PLAN_WAKE_ENABLED` is off; the setup scan, `setup-scan` at `35 11,12 * * 2-6` (5:35 and 6:35 AM Central standard time, Tuesday to Saturday), took it 49 → 50 — beta task 5.2, the session 3 build prompt of Dec 22, 2026: after the nightly prices and before the wake job, two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `SETUP_SCAN_ENABLED` is off; the check on a followed plan, `plan-check` at `*/5 13 * * 2-6` (every five minutes from 7:00 to 7:55 AM Central standard time, Tuesday to Saturday), took it 50 → 51 — beta task 3.2, the go for session 2 of Dec 23, 2026: after the wake job's last run at 6:45, twelve short runs so a plan one run did not reach is found by the next; it answers `{ skipped: true }` at once while `PLAN_CHECK_ENABLED` is off). **Vercel's per-project cron limit is 100 on all plans** — raised January 2026; verified by the founder's reviewer 2026-09-18, and the limit contract `INTRADAY_DATA_BUILD_1_CONTRACT_V1_1.md` G10 already recorded. *(Corrected Sep 19, 2026 — founder ruling carried in the Intraday Data Build 1 addendum. The previous text read "39/40 … assumed Pro ceiling … one slot remains", which was a stale assumption, never a measured limit; it would have forced a STOP on the two Intraday Data entries that took the count 39 → 41. The earlier "at most 2" tournament allowance is spent and stays spent.)* **Prefer branching inside existing handlers over new entries** — the preference survives the ceiling correction: entries are cheap now, but each one is another schedule to reason about under DST and another handler to keep idempotent.
 - **Vercel crons are UTC-only.** Any job whose correctness depends on a specific Eastern-Time minute uses the DST pattern: dual-hour schedule entry + ET-aware guard (`Intl` with `America/New_York` — never hand-rolled offsets) + per-day idempotency. Template: `process-draft-claims.js` (`getClaimProcessingWindow`, `isAlreadyProcessedForDay` — exported, importable).
 - **Crons do not run on Vercel preview.** Verification = unit tests on guard logic + observation of the first production run. Say this in your PR rather than claiming preview-tested.
 - Cron auth = `Authorization: Bearer <CRON_SECRET>` only, through `api/_utils/cronSecretAuth.js`; the `x-vercel-cron` header admits nothing (scheduler guard, Dec 2026). Internal service-to-service calls send the same bearer.
```

### `api/_utils/setupScan/setupScanImportGuard.test.js` (the "not trusted" list's readers: the fourth (the go, section 2 point 7)): 3 lines added, 2 removed

```diff
@@ -80,12 +80,13 @@ describe('the setup scan\'s boundary', () => {
       'scripts/setup-scan-night.mjs', 'scripts/setup-scan-night.test.js', 'test/rules/setupScanStore.rules.mjs',
     ]);
   });
-  it('the "not trusted" list imports nothing, and only the scan, the fact sheet (beta task 5.3), the price-move wake\'s decision (rule version plan-wake/2) and the plan page\'s picture (pilot build S3) read it', () => {
+  it('the "not trusted" list imports nothing, and only the scan, the fact sheet (beta task 5.3), the price-move wake\'s decision (rule version plan-wake/2), the plan page\'s picture (pilot build S3) and the check on a followed plan (beta task 3.2) read it', () => {
     expect(importsOf(FILES.find((f) => f.path === LIST))).toEqual([]);
     const stem = LIST.slice(0, -'.js'.length).toLowerCase();
     // the wake reads the list itself and says "not known" (the founder's go of 23 Dec 2026, decision B): its third reader
     // the plan page's picture asks whether the plan's stock is on it over the days it draws, and then draws nothing (pilot build S3)
-    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path).sort()).toEqual(['api/_utils/factSheet/source.js', 'api/_utils/planPicture/source.js', 'api/_utils/planWakes/moves.js']);
+    // the check on a followed plan asks it through its one door to the nightly prices (ruling 5 of 22 Dec 2026; the go of 23 Dec 2026, section 2 point 7)
+    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path).sort()).toEqual(['api/_utils/factSheet/source.js', 'api/_utils/planChecks/source.js', 'api/_utils/planPicture/source.js', 'api/_utils/planWakes/moves.js']);
   });
   it('no store, network, clock, model, environment, log or timer in the product files; the store and the read door touch the database they are handed, and nothing else of these', () => {
     const banned = /firebase|firestore|getAdminDb|\bfetch\b|globalThis|https?:|\bprocess\b|import\.meta|Date\.now|new Date\s*\(\s*\)|new Date\b(?!\s*\()|(?<!new )\bDate\(|\bDate\s*\[|performance\.|Math\.random|console\.|setTimeout|setInterval|anthropic|gemini|\.collection\s*\(|\.doc\s*\(|\.batch\s*\(|\.create\s*\(|\.update\s*\(|\.runTransaction/i;
```

### `api/_utils/planWakes/planWakes.census.test.js` (the wake census (ruling 16, and the rows the job needs)): 16 lines added, 8 removed

```diff
@@ -46,18 +46,25 @@ describe('who imports the wakes\' modules, outside their folder and the tests: e
   });
   it.each([
     // beta task 5.3: the fact sheet reads a plan's wakes (its reader.js: by id, and a night's record); its source.js passes on pure rules
-    ['store.js', ['api/_utils/factSheet/reader.js', 'scripts/plan-wake-night.mjs']],
+    // beta task 3.2, session 2 (the plan thread's ruling 16 of 22 Dec 2026; the go of 23 Dec 2026): the check's job closes
+    // the wakes it answers through the store's own close (planChecks/store.js), reads the woken plans and one plan's open
+    // wakes through the reader (planChecks/run.js, planChecks/reader.js), and the night script reads the woken plans
+    ['store.js', ['api/_utils/factSheet/reader.js', 'api/_utils/planChecks/store.js', 'scripts/plan-wake-night.mjs']],
     ['run.js', ['api/cron/plan-wake.js']],
-    ['reader.js', ['api/_utils/factSheet/reader.js']],
+    ['reader.js', ['api/_utils/factSheet/reader.js', 'api/_utils/planChecks/reader.js', 'api/_utils/planChecks/run.js', 'scripts/plan-check-night.mjs']],
     ['requestStore.js', []],
     ['gate.js', ['api/cron/plan-wake.js']],
-    ['model.js', ['api/_utils/factSheet/source.js', 'api/_utils/playerRemoval/model.js', 'scripts/plan-wake-night.mjs']],
+    // (task 3.2, session 2: the night a run decides, `latestNightOf`, for the check's run, its night's counts and its script)
+    ['model.js', ['api/_utils/factSheet/source.js', 'api/_utils/planChecks/night.js', 'api/_utils/planChecks/run.js', 'api/_utils/playerRemoval/model.js', 'scripts/plan-check-night.mjs', 'scripts/plan-wake-night.mjs']],
     ['rules.js', ['api/_utils/factSheet/source.js']], ['requests.js', ['api/_utils/factSheet/source.js']], ['peers.js', []],
     // The price-move wake's pure decision (rule version plan-wake/2): the hand-run count of Phase 0 adds up its answers.
-    ['moves.js', ['scripts/experiments/plan-wake-moves/count.mjs']],
+    // Beta task 3.2, session 2: the check reads a stored price fact as the wake reads it (`moveAnswerOf`, called, never
+    // copied: one definition of an unusual move and of when one is not known), through its one door to the nightly prices.
+    ['moves.js', ['api/_utils/planChecks/source.js', 'scripts/experiments/plan-wake-moves/count.mjs']],
     // Beta task 3.2 (the check on a followed plan, the plan thread's ruling 16 of 22 Dec 2026): the pure check asks which
     // symbols the earnings calendar does not know, and moves the next check through the wakes' own function.
-    ['earnings.js', ['api/_utils/factSheet/source.js', 'api/_utils/planChecks/free.js']], ['intervals.js', ['api/_utils/planChecks/check.js']],
+    // Session 2: the job's own earnings read uses the wake job's window, batches and judgement (planChecks/readings.js).
+    ['earnings.js', ['api/_utils/factSheet/source.js', 'api/_utils/planChecks/free.js', 'api/_utils/planChecks/readings.js']], ['intervals.js', ['api/_utils/planChecks/check.js']],
   ])('%s', (module, importers) => {
     expect(importersOf(module)).toEqual(importers);
   });
@@ -76,13 +83,14 @@ describe('no route reaches them: only the nightly job does', () => {
     for (const f of seen) for (const t of importsOf(f)) { const hit = byTarget.get(t) ?? byTarget.get(`${t}/index`); if (hit) seen.add(hit); }
     return seen;
   };
-  it('of every handler under api/, the store, the run and the reader are reached by api/cron/plan-wake.js alone', { timeout: 120_000 }, () => {
+  it('of every handler under api/, the store is reached by the two nightly jobs alone (the wake\'s, and the check\'s since beta task 3.2), the run by the wake\'s job alone and the reader by the check\'s job alone', { timeout: 120_000 }, () => {
     const handlers = FILES.filter((f) => f.startsWith('api/') && !f.startsWith('api/_utils/') && !isTest(f));
     expect(handlers.length).toBeGreaterThan(100);
     const reach = (module) => handlers.filter((h) => closureOf(h).has(`${LIB}/${module}`));
-    expect(reach('store.js')).toEqual(['api/cron/plan-wake.js']);
+    expect(reach('store.js')).toEqual(['api/cron/plan-check.js', 'api/cron/plan-wake.js']);
     expect(reach('run.js')).toEqual(['api/cron/plan-wake.js']);
-    expect(reach('reader.js')).toEqual([]);
+    // the check's job reads the woken plans; no route does (task 3.3's route will read updates, never wakes)
+    expect(reach('reader.js')).toEqual(['api/cron/plan-check.js']);
     expect(reach('requestStore.js')).toEqual([]);
     // the control: the walk does follow a chain (the form's route reaches the plans' store through its imports)
     expect(closureOf('api/forge/shared-research.js').has('api/_utils/ideaPlans/store.js')).toBe(true);
```

### `api/_utils/playerSpend/dark.test.js` (the ledger's census of who may call it (ruling 20)): 9 lines added, 2 removed

```diff
@@ -38,6 +38,13 @@ const IMPORTERS = {
   // collection names, to find one player's documents and delete them; it calls neither module's functions
   'api/_utils/playerRemoval/model.js': ['ledger', 'refusals'],
   'test/rules/playerRemoval.rules.mjs': ['refusals'], // its emulator proof: a refusal count written by the ledger's own writer
+  // The check on a followed plan (beta task 3.2, session 2; the plan thread's ruling 20 of 22 Dec 2026): the ledger's
+  // second caller. Its store reserves on the `monitoring` line before each paid step and settles or releases after
+  // (reserveStep, settleStep, finishCheck); no other file of the check names the ledger.
+  'api/_utils/planChecks/store.js': ['store'],
+  'api/_utils/planChecks/spend.test.js': ['store'], // what the check hands the ledger, run through the ledger's own three functions
+  'api/_utils/planChecks/run.faults.test.js': ['limits', 'store'], // the job's fault rows: a player's open list filled to the ledger's own limit, through the ledger's own reservation; a test only
+  'api/_utils/planChecks/planChecks.guards.test.js': ['store'], // the check's own row: of its files, only store.js imports the ledger
 };
 
 function sourcesUnder(dir, out = []) {
@@ -50,8 +57,8 @@ function sourcesUnder(dir, out = []) {
   return out;
 }
 
-describe('the ledger\'s importers: the research form\'s caller only (session 2)', () => {
-  it('under api/, src/, scripts/ and test/, only the form\'s writers, its route and their tests name a module of the ledger, but the ledger\'s own', () => {
+describe('the ledger\'s importers: the research form\'s caller and the plan check\'s store, each by name (session 2; beta task 3.2)', () => {
+  it('under api/, src/, scripts/ and test/, only the form\'s writers, its route, the plan check\'s store and their tests name a module of the ledger, but the ledger\'s own', () => {
     const files = ['api', 'src', 'scripts', 'test'].flatMap((d) => sourcesUnder(join(ROOT, d)));
     expect(files.length).toBeGreaterThan(1000);
     const NAMES = /playerSpend\/(limits|money|switch|ledger|store|refusals)(\.js)?['"`]/g;
```

### `api/_utils/factSheet/factSheetImportGuard.test.js` (the fact sheet's boundary: the check's job reads the sheet): 12 lines added, 3 removed

```diff
@@ -99,12 +99,21 @@ describe('the fact sheet\'s boundary', () => {
   it('no price is restated and no vendor-adjusted close is read (rule 7)', () => {
     for (const f of product) expect(code(f.path.slice(LIB.length)), f.path).not.toMatch(/restateBars|adjustedClose|adjusted_close|\.ratio\s*[*/]|[*/]\s*\w*\.ratio/);
   });
-  it('nothing outside the folder names it but the guards\' lists and its own practice run, and only the practice run imports it', () => {
+  // Beta task 3.2, session 2 (the go of 23 Dec 2026, section 2 point 5: "The check's record stores the whole fact sheet
+  // it acted on"): the check's job reads the sheet through the fact sheet's own reader (planChecks/run.js), and its
+  // tests use the fact sheet's stored-night fixture.
+  it('nothing outside the folder names it but the guards\' lists, its own practice run and the check on a followed plan, and only the practice run and the check\'s job import it', () => {
     const naming = FILES.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('factsheet') && stripComments(f.text, f.path).toLowerCase().includes('factsheet'));
     expect(naming.map((f) => f.path).sort()).toEqual([
-      'api/_utils/dailyBars/dailyBarsImportGuard.test.js', 'api/_utils/planWakes/planWakes.census.test.js', 'api/_utils/researchUniverse.boundary.test.js',
+      'api/_utils/dailyBars/dailyBarsImportGuard.test.js',
+      'api/_utils/planChecks/__fixtures__/checkNight.js', 'api/_utils/planChecks/planChecks.guards.test.js', 'api/_utils/planChecks/readings.test.js',
+      'api/_utils/planChecks/run.js', 'api/_utils/planChecks/run.test.js',
+      'api/_utils/planWakes/planWakes.census.test.js', 'api/_utils/researchUniverse.boundary.test.js',
       'api/_utils/setupScan/setupScanImportGuard.test.js', 'scripts/experiments/fact-sheet-practice/practice.mjs',
     ]);
-    expect(naming.filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(LIB.toLowerCase()))).map((f) => f.path)).toEqual(['scripts/experiments/fact-sheet-practice/practice.mjs']);
+    const importing = naming.filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(LIB.toLowerCase()))).map((f) => f.path).sort();
+    // of the shipped files, the check's job alone; the rest are its tests, their fixture and the practice run
+    expect(importing.filter((p) => !/\.test\.|__fixtures__\//.test(p))).toEqual(['api/_utils/planChecks/run.js', 'scripts/experiments/fact-sheet-practice/practice.mjs']);
+    expect(importing.filter((p) => /\.test\.|__fixtures__\//.test(p))).toEqual(['api/_utils/planChecks/__fixtures__/checkNight.js', 'api/_utils/planChecks/readings.test.js', 'api/_utils/planChecks/run.test.js']);
   });
 });
```

### `api/_utils/ideaEvents/store.test.js` (the event log's writers: the eighth): 8 lines added, 4 removed

```diff
@@ -653,15 +653,19 @@ describe('the censuses', () => {
   // plans from a direction, session 2 (the founder's answer 10 of 22 Dec 2026): a seventh writer, the run's fan-out
   // (directionPlans/store.js openRunForms), which writes `forms_opened` for a direction and the research's own choice
   // for an idea, inside its one transaction
-  it('the seven writers each call it once, on their own transaction, and nothing else does', { timeout: 30_000 }, () => {
+  // the check on a followed plan (beta task 3.2, session 2; the plan thread's ruling 17 of 22 Dec 2026): an eighth
+  // writer, the check's one transaction (planChecks/store.js finishCheck), which writes `check_ran` and, when the check
+  // adds to what we know, `known_entry_added`
+  it('the eight writers each call it once, on their own transaction, and nothing else does', { timeout: 30_000 }, () => {
     const sr = callsIn(sourceOf('api/_utils/sharedResearch/store.js'), 'appendEventsIn');
     const plans = callsIn(sourceOf('api/_utils/ideaPlans/store.js'), 'appendEventsIn');
     const runs = callsIn(sourceOf('api/_utils/directionPlans/store.js'), 'appendEventsIn');
-    expect([...sr, ...plans, ...runs].map((c) => c.fn).sort()).toEqual(['failStep', 'openOwnWords', 'openRunForms', 'recordRead', 'recordStep', 'savePlan', 'stopPlan']);
-    expect([...sr, ...plans, ...runs].map((c) => c.first)).toEqual(Array(7).fill('tx'));
+    const checks = callsIn(sourceOf('api/_utils/planChecks/store.js'), 'appendEventsIn');
+    expect([...sr, ...plans, ...runs, ...checks].map((c) => c.fn).sort()).toEqual(['failStep', 'finishCheck', 'openOwnWords', 'openRunForms', 'recordRead', 'recordStep', 'savePlan', 'stopPlan']);
+    expect([...sr, ...plans, ...runs, ...checks].map((c) => c.first)).toEqual(Array(8).fill('tx'));
     // no other module under api/ calls it (a file that only names it in a comment is not a caller)
     const callers = execGrep('appendEventsIn').filter((f) => callsIn(sourceOf(f), 'appendEventsIn').length > 0);
-    expect(callers).toEqual(['api/_utils/directionPlans/store.js', 'api/_utils/ideaEvents/store.test.js', 'api/_utils/ideaPlans/store.js', 'api/_utils/sharedResearch/store.js']);
+    expect(callers).toEqual(['api/_utils/directionPlans/store.js', 'api/_utils/ideaEvents/store.test.js', 'api/_utils/ideaPlans/store.js', 'api/_utils/planChecks/store.js', 'api/_utils/sharedResearch/store.js']);
     // the walk is alive
     expect(callsIn('function f(tx) { appendEventsIn(db, 1); }', 'appendEventsIn')).toEqual([{ fn: 'f', first: 'db' }]);
   });
```

### `api/_utils/evidence/evidence.test.js` (the vendor keys the news reader reads: `content`, only when asked): 3 lines added, 1 removed

```diff
@@ -34,7 +34,9 @@ describe('EODHD /news against the committed capture (C §C13)', () => {
   it('the fetcher reads only keys the capture shows (no phantom field names)', () => {
     // every vendor item is named `raw` in the parser (isAboutSymbol's `item` is the same vendor item)
     const read = [...new Set([...NEWS_CODE.matchAll(/\braw\??\.(\w+)/g), ...NEWS_CODE.matchAll(/(?<![.\w])item\??\.(\w+)/g)].map((m) => m[1]))].sort();
-    expect(read).toEqual(['date', 'link', 'symbols', 'title']);
+    // `content` (the article's own text, on every captured item) is read only when a caller asks `withText`: the plan
+    // check's read (beta task 3.2, the plan thread's ruling 4 of 22 Dec 2026); every other caller's answer is as before
+    expect(read).toEqual(['content', 'date', 'link', 'symbols', 'title']);
     for (const key of read) expect(OBSERVED_KEYS, key).toContain(key);
     // no `source` key is read off a vendor item (the payload has none)
     expect(NEWS_CODE).not.toMatch(/\b(?:raw|item)\??\.source\b/);
```

### `api/_utils/ideaEvents/read.test.js` (the event record's readers (the tests that name it)): 1 lines added, 1 removed

```diff
@@ -91,7 +91,7 @@ describe('readIdeaEvents: one form\'s entries, the caller\'s own, in order', ()
     expect(await readIdeaEvents(db, { uid: B, sessionId: OTHER })).toEqual([]);
   });
   it('an entry of a kind this task does not write is read as stored, never dropped and never a throw', async () => {
-    const later = { ...stopped(A, SID, T(40)), kind: 'check_ran', detail: { outcome: 'quiet' }, extra: { note: 'a later stage' } };
+    const later = { ...stopped(A, SID, T(40)), kind: 'update_shown', detail: { updateId: 'u-1' }, extra: { note: 'a later stage' } };
     const { db } = recordedDb(seedOf([...entries, later]));
     const got = await readIdeaEvents(db, { uid: A, sessionId: SID });
     expect(got.at(-1)).toEqual(later);
```

### `api/_utils/planWakes/__fixtures__/wakeDb.js` (the wake store's test database: the `nested` option): 19 lines added, 6 removed

```diff
@@ -12,6 +12,11 @@
 // prove it, and neither can the emulator); `log.commits` every committed transaction's writes, in order.
 // LIMIT: a document that starts to match a transaction's query after it was read is not a conflict here; it is on the
 // real SDK. test/rules/planWakeStore.rules.mjs runs the same store on the emulator.
+//
+// `{ nested: true }` (beta task 3.2, the check's rows): a document may sit in a collection under a document, as the
+// player's ledger keeps its operations (playerSpend/{uid}/ops/{opId}), and a second write to one document in one
+// transaction is refused: the double beneath keeps only the last, where the real SDK applies both. Without the option
+// nothing changes: a path is two parts.
 
 import { makeMandateFakeDb } from '../../__testsupport__/mandateFakeFirestore.js';
 
@@ -56,7 +61,7 @@ const OPS = {
   'not-in': (a, b) => a !== undefined && a !== null && !b.includes(a),
 };
 
-export function makeWakeDb(seed = {}) {
+export function makeWakeDb(seed = {}, { nested = false } = {}) {
   const base = makeMandateFakeDb(seed);
   const log = { queries: [], commits: [], getAlls: [], attempts: 0 };
   const hooks = { failCommitOf: null };
@@ -66,10 +71,13 @@ export function makeWakeDb(seed = {}) {
     return { id: path.split('/').pop(), exists, ref: refOf(path), data: () => (exists ? (fields ? masked(data, fields) : structuredClone(data)) : undefined) };
   };
   const refOf = (path) => {
-    if (path.split('/').length !== 2 || path.split('/').some((p) => !p)) throw new Error(`fake db: not a document path: ${path}`);
-    return { path, id: path.split('/').pop(), get: async () => snapOf(path, base._get(path)) };
+    const parts = path.split('/');
+    if ((nested ? parts.length % 2 !== 0 : parts.length !== 2) || parts.some((p) => !p)) throw new Error(`fake db: not a document path: ${path}`);
+    return { path, id: parts.at(-1), get: async () => snapOf(path, base._get(path)), ...(nested ? { collection: (sub) => colOf(`${path}/${sub}`) } : {}) };
   };
-  const pathsIn = (col) => [...base._store.keys()].filter((p) => p.startsWith(`${col}/`));
+  // a collection's own documents: never those of a collection beneath one of them
+  const pathsIn = (col) => [...base._store.keys()].filter((p) => p.startsWith(`${col}/`) && (!nested || p.split('/').length === col.split('/').length + 1));
+  const colOf = (col) => ({ doc: (id) => refOf(`${col}/${id}`), ...queryOf(col, { where: [], orderBy: null, limit: null, select: null }) });
 
   const queryOf = (col, q) => {
     const next = (patch) => queryOf(col, { ...q, ...patch });
@@ -111,7 +119,12 @@ export function makeWakeDb(seed = {}) {
       const writes = [];
       committed = writes;
       const reading = () => { if (writes.length > 0) throw new Error('fake db: Firestore transactions require all reads to be executed before all writes.'); };
-      const write = (op, ref, data) => { assertStorable(data, ref.path); writes.push({ op, path: ref.path, data: structuredClone(data) }); tx[op](ref, data); };
+      const write = (op, ref, data) => {
+        assertStorable(data, ref.path);
+        if (nested && writes.some((w) => w.path === ref.path)) throw new Error(`fake db: a second write to ${ref.path} in one transaction`);
+        writes.push({ op, path: ref.path, data: structuredClone(data) });
+        tx[op](ref, data);
+      };
       const out = await fn({
         async get(target) {
           reading();
@@ -140,7 +153,7 @@ export function makeWakeDb(seed = {}) {
   return {
     log,
     hooks,
-    collection: (col) => ({ doc: (id) => refOf(`${col}/${id}`), ...queryOf(col, { where: [], orderBy: null, limit: null, select: null }) }),
+    collection: (col) => colOf(col),
     getAll: async (...args) => { const { refs, fields } = getAllArgs(args); return refs.map((r) => snapOf(r.path, base._get(r.path), fields)); },
     runTransaction,
     /** Run `fn` once after the next transaction's reads and writes, before its commit: a rival's write in between. */
```

### `api/_utils/playerRemoval/model.test.js` (the removal list's pins): 5 lines added, 0 removed

```diff
@@ -28,6 +28,8 @@ describe('the stores: Q10\'s list, found by the uid, in the order they are delet
       ['quota', 'sharedResearchQuota', FIND.BY_ID, null],
       ['wakes', 'ideaWakes', FIND.BY_OWNER, 'userId'],
       ['checkRequests', 'ideaCheckRequests', FIND.BY_OWNER, 'userId'],
+      ['checks', 'ideaChecks', FIND.BY_OWNER, 'userId'],
+      ['updates', 'ideaUpdates', FIND.BY_OWNER, 'userId'],
       ['plans', 'ideaPlans', FIND.BY_OWNER, 'userId'],
       ['planIndex', 'ideaPlanIndex', FIND.BY_ID, 'userId'],
       ['records', 'researchWork', FIND.BY_OWNER, 'userId'],
@@ -42,6 +44,9 @@ describe('the stores: Q10\'s list, found by the uid, in the order they are delet
     expect(at('ops')).toBeLessThan(at('ledger'));
     expect(at('wakes')).toBeLessThan(at('plans'));
     expect(at('checkRequests')).toBeLessThan(at('plans'));
+    // beta task 3.2: a check's record and a player's update name their plan, so they go before it
+    expect(at('checks')).toBeLessThan(at('plans'));
+    expect(at('updates')).toBeLessThan(at('plans'));
     expect(at('plans')).toBeLessThan(at('planIndex'));
     expect(STORES.slice(-2).map((s) => s.key)).toEqual(['events', 'sessions']);
   });
```

### `api/_utils/playerRemoval/firestore.test.js` (the removal list's count, in the store test): 2 lines added, 2 removed

```diff
@@ -50,7 +50,7 @@ describe('the plan: every store of the player\'s, nothing of anyone else\'s, and
     const plan = await planFirestore(db, A);
     expect(plan.anomalies).toEqual([]);
     expect(plan.stores.flatMap((s) => s.found.map((f) => f.path)).sort()).toEqual(EVERY_A);
-    expect(countsOf(plan)).toEqual({ notice: 1, refusals: 2, ops: 2, ledger: 1, quota: 1, wakes: 2, checkRequests: 1, plans: 2, planIndex: 1, records: 2, events: 2, sessions: 2 });
+    expect(countsOf(plan)).toEqual({ notice: 1, refusals: 2, ops: 2, ledger: 1, quota: 1, wakes: 2, checkRequests: 1, checks: 2, updates: 1, plans: 2, planIndex: 1, records: 2, events: 2, sessions: 2 });
     expect(plan.window).toEqual({ first: '2026-12-19T09:30:00.000Z', last: '2026-12-19T16:00:00.000Z' });
     expect(db.calls.commits).toEqual([]);
     expect(snapshotOf(db, db.paths())).toEqual(before);
@@ -181,7 +181,7 @@ describe('the delete: A\'s documents, in batches, store by store; B\'s untouched
     await deleteFound(db, await planFirestore(db, A));
     const firstOf = (prefix) => db.calls.deletes.findIndex((p) => p.startsWith(prefix));
     expect(firstOf(`playerSpend/${A}/ops/`)).toBeLessThan(db.calls.deletes.indexOf(`playerSpend/${A}`));
-    for (const child of ['ideaWakes/', 'ideaCheckRequests/']) {
+    for (const child of ['ideaWakes/', 'ideaCheckRequests/', 'ideaChecks/', 'ideaUpdates/']) {
       const last = db.calls.deletes.findLastIndex((p) => p.startsWith(child));
       expect(last, child).toBeGreaterThan(-1);
       expect(last, child).toBeLessThan(firstOf('ideaPlans/'));
```

### `scripts/remove-player-data.test.js` (the removal list's count, in the script test): 1 lines added, 1 removed

```diff
@@ -189,7 +189,7 @@ describe('the plan: it reads, prints a row per store and the shadow log, writes
     const t = w.text();
     expect(t).toContain('player removal: PLAN (nothing is deleted)');
     for (const s of STORES) expect(t).toMatch(new RegExp(`^${s.label.replace(/[{}/]/g, '\\$&')}\\s+\\d+$`, 'm'));
-    expect(t).toMatch(/^total\s+19$/m);
+    expect(t).toMatch(/^total\s+22$/m);
     expect(t).not.toContain('NOTHING FOUND');
     expect(t).toContain(`activity    first 2026-12-19T09:30:00.000Z, last 2026-12-19T16:00:00.000Z (from ${FROM_DB})`);
     expect(t).toContain(`shadow log  1 file(s) on 1 day(s), ${DAYS}`);
```

### `test/rules/playerRemoval.rules.mjs` (the removal's emulator proof: the two stores): 19 lines added, 1 removed

```diff
@@ -6,7 +6,8 @@
 // invitedPlayersIds.rules.mjs precedent). The players' data is written by the app's own code: the research route plays
 // each player's pilot (the notice, two forms, a step, a plan followed), and the ledger's own writer counts a refusal.
 // Then each player asks for a check on their plan, and the nightly job of "what wakes research" (beta task 3.1) decides
-// that night: a wake and a request record of each player's, by the job's own store.
+// that night: a wake and a request record of each player's, by the job's own store. The next morning the check on a
+// followed plan (beta task 3.2) answers each woken plan: a check's whole record and a player's update, by its own store.
 // The model, the search, the market reads and the shadow log's upload are seams; the stores, the ledger and the
 // transactions are the real code on the real SDK. The removal is the founder's command itself (runCli), handed the
 // emulator's database and a storage double built from the shadow lines the route really logged.
@@ -86,6 +87,7 @@ const { countPlayerSpendRefusal } = await import('../../api/_utils/playerSpend/r
 const { requestCheck } = await import('../../api/_utils/planWakes/requestStore.js');
 const { runPlanWake } = await import('../../api/_utils/planWakes/run.js');
 const { nightCloseIsoOf } = await import('../../api/_utils/planWakes/model.js');
+const { runPlanChecks } = await import('../../api/_utils/planChecks/run.js');
 const { STORES } = await import('../../api/_utils/playerRemoval/model.js');
 const { planFirestore, countsOf } = await import('../../api/_utils/playerRemoval/firestore.js');
 const { SHADOW_PREFIX } = await import('../../api/_utils/playerRemoval/shadow.js');
@@ -174,6 +176,21 @@ async function decideTheNight(uids) {
   expect(out).toMatchObject({ ok: true, night: requestSession, state: 'complete', wokenBy: { request: uids.length }, notApplied: {} });
 }
 
+/**
+ * The morning after, the check on a followed plan answers each woken plan (beta task 3.2): one check's record in
+ * ideaChecks and one update in ideaUpdates for each player, written by the check's own store in its one transaction.
+ * No price is stored for the night and the news read is a seam that fails, so each check is a gap and pays nothing: the
+ * model is never asked.
+ */
+async function checkTheNight(uids) {
+  const at = Date.parse(nightCloseIsoOf(requestSession)) + 16 * 3_600_000;
+  const out = await runPlanChecks({
+    db: state.db, now: () => at, handlerStartMs: at, runId: `prm-check-${RUN}`, apiKey: 'test-key', fetchImpl: async () => { throw new Error('the market read is a seam'); },
+    admissionOf: (uid) => (uids.includes(uid) ? 'invited' : null), turn: async () => { throw new Error('test: no paid step is expected'); }, search: null, log: { log() {}, error() {}, warn() {} },
+  });
+  expect(out).toMatchObject({ ok: true, night: requestSession, woken: uids.length, outcomes: { applied: uids.length }, updatesWritten: uids.length, paidSteps: 0 });
+}
+
 /** Every document in the emulator, every collection and subcollection (a parent with no document of its own included). */
 async function everyDoc(db) {
   const out = [];
@@ -277,6 +294,7 @@ describe('the removal on the emulator, the players\' data written by the app its
   it('A, B and C play the pilot: every store on the list holds each one\'s documents', { timeout: 120_000 }, async () => {
     for (const uid of [A, B, C]) await playThePilot(uid);
     await decideTheNight([A, B, C]);
+    await checkTheNight([A, B, C]);
     for (const uid of [A, B, C]) {
       const counts = countsOf(await planFirestore(state.db, uid));
       for (const s of STORES) expect(counts[s.key], `${uid} ${s.label}`).toBeGreaterThan(0);
```

### `api/_utils/factSheet/fence.test.js` (the fact sheet's fence: one line): 1 lines added, 1 removed

```diff
@@ -143,7 +143,7 @@ describe('the same documents, the same sheet (rule 4)', () => {
     const docs = await stored();
     const text = await textOf(docs);
     expect(await textOf(docs)).toBe(text);
-    expect(JSON.parse(text)).toMatchObject({ version: 'fact-sheet/1', symbol: 'DE', night: NIGHT, read: { stock: { prices: 1, notTrusted: 'not-trusted/1' }, plan: { schema: 'fantasytrades.plan/1', wakeNight: { schema: 'fantasytrades.planWakeNight/1', ruleVersion: 'plan-wake/2' } } } });
+    expect(JSON.parse(text)).toMatchObject({ version: 'fact-sheet/2', symbol: 'DE', night: NIGHT, read: { stock: { prices: 1, notTrusted: 'not-trusted/1' }, plan: { schema: 'fantasytrades.plan/1', wakeNight: { schema: 'fantasytrades.planWakeNight/1', ruleVersion: 'plan-wake/2' } } } });
   });
   it('the versions on it are the stored documents\' own, not this code\'s', async () => {
     const docs = await stored();
```

### `api/_utils/factSheet/forReader.test.js` (the fact sheet's reader rows: the since-check field): 10 lines added, 4 removed

```diff
@@ -10,8 +10,11 @@ import { forReader } from './forReader.js';
 import { readFactSheet } from './reader.js';
 import { NIGHT, followedPlan, priceDocs, riskFactsDoc, wakeDocsAfter } from './__fixtures__/stored.js';
 
-/** The liquidity tier is for code, on the whole sheet: a printed label has become a model's decision before. */
-const CODE_ONLY = ['stock.risk.liquidityTier'];
+/**
+ * The liquidity tier is for code, on the whole sheet: a printed label has become a model's decision before. So is what
+ * research found at the plan's last check (task 3.2 filled the slot; its readers are not ruled yet, so it reaches none).
+ */
+const CODE_ONLY = ['stock.risk.liquidityTier', 'plan.later.researchSinceCheck'];
 const RESEARCH_AND_PLAYER_ONLY = ['plan.nextCheck.date', 'plan.nextCheck.rule', 'plan.nextCheck.waitsOn'];
 // the next check waits on a PEER's report, so nothing else on the sheet may give its date, its rule or its name away
 const plan = followedPlan({ form: { date: '2026-12-22', rule: 'earnings', earningsSymbol: 'CAT', earningsWithin15: [{ symbol: 'CAT', date: '2026-12-22' }] } });
@@ -35,7 +38,7 @@ function withoutTheRuledOut({ read, stock, plan: planPart, ...head }) {
 }
 
 describe('who may read what (rule 8)', () => {
-  it('every fact is marked for all three readers, but the plan\'s next check (research and the player) and the liquidity tier (code alone)', () => {
+  it('every fact is marked for all three readers, but the plan\'s next check (research and the player), and the liquidity tier and the last check\'s result (code alone)', () => {
     expect(READERS).toEqual(['research', 'archetype', 'player']);
     const markOf = (path) => (CODE_ONLY.includes(path) ? [] : RESEARCH_AND_PLAYER_ONLY.includes(path) ? ['research', 'player'] : READERS);
     for (const [path, readers] of Object.entries(FACT_READERS)) expect(readers, path).toEqual(markOf(path));
@@ -49,6 +52,7 @@ describe('who may read what (rule 8)', () => {
       ...in_('stock.range', 'highestClose lowestClose historyStart'), ...in_('stock.risk', 'swing swingRank move moveOverSwing unusualMove overnightDrops dollarVolume liquidityTier sectorFund'),
       ...in_('stock.notTrusted', 'splits splitAnswersUnknown datesNotTrusted sessionsMissing'),
       ...in_('plan.followed', 'day session close'), ...three('plan.moves'), 'plan.health.state', ...in_('plan.nextCheck', 'date rule waitsOn'), 'plan.check.owed', 'plan.report.nextDate',
+      'plan.later.researchSinceCheck',
     ].sort());
   });
   it('the marks and the empty slots are exactly the facts of a sheet with a plan, and no slot is marked', async () => {
@@ -86,9 +90,11 @@ describe('who may read what (rule 8)', () => {
   it('each empty slot is on the sheet, null, and names the task that fills it', async () => {
     const facts = new Map(factsOf(await sheetOf()));
     expect(Object.keys(EMPTY_SLOTS).sort()).toEqual([
-      'plan.later.researchSinceCheck', 'stock.later.character', 'stock.later.marketStamp', 'stock.later.reportDates', 'stock.later.sectorStamp', 'stock.later.setupCases', 'stock.later.setupLevels', 'stock.later.setupRead',
+      'stock.later.character', 'stock.later.marketStamp', 'stock.later.reportDates', 'stock.later.sectorStamp', 'stock.later.setupCases', 'stock.later.setupLevels', 'stock.later.setupRead',
     ]);
     for (const path of Object.keys(EMPTY_SLOTS)) expect(facts.get(path), path).toEqual({ value: null, why: 'not_built_yet' });
+    // the plan's one slot is filled (task 3.2): on a plan no check has answered it is an answer, "the plan holds none"
+    expect(facts.get('plan.later.researchSinceCheck')).toEqual({ value: null, why: 'not_on_the_plan' });
   });
 });
```

### `api/_utils/planWakes/store.js` (the wake store (task 3.1's file): two comment lines made true, no code): 2 lines added, 2 removed

```diff
@@ -20,7 +20,7 @@
 //   recordNight      the job: the night's document. A night is `partial` until every symbol was read and every plan's
 //                    writes were applied, then `complete`. A complete night is never written again, and neither is a
 //                    night older than the newest one on record (R-5: a past night is never rewritten).
-//   closeWakesIn     task 3.2, inside its own transaction; nothing calls it yet.
+//   closeWakesIn     task 3.2, inside its own transaction: called by planChecks/store.js (finishCheck, closeLateWakes).
 // No function here writes a plan or an event entry (rule 5): a plan is only read.
 //
 // THE READS are the read contract's, each on one field (or an equality), so the automatic single-field indexes answer
@@ -294,7 +294,7 @@ export async function recordNight(db, { night, nowIso, summary, changes, vendorR
 // ── task 3.2's one write ────────────────────────────────────────────────────────────────────────────────────────────
 
 /**
- * Close the wakes one check answered, inside the caller's transaction (task 3.2's; nothing calls it yet). Two steps, as
+ * Close the wakes one check answered, inside the caller's transaction (task 3.2's: planChecks/store.js). Two steps, as
  * ideaEvents/store.js appendEventsIn: this reads, so it comes before the transaction's first write; the answer's `write()`
  * is called among the writes, beside the plan's own update and its event entry.
  *   { ok: true, closing, already, write }   `closing`: the ids `write()` closes; `already`: ids this same check closed
```

### `api/_utils/planWakes/intervals.js` (the intervals (task 3.1's file): two comment lines made true, no code): 2 lines added, 2 removed

```diff
@@ -2,8 +2,8 @@
 //
 // HOW OFTEN A PLAN IS CHECKED, and THE NEXT CHECK AFTER A CHECK (beta task 3.1; the founder's ruling R-8 of 21 Dec 2026,
 // after the founder's ruling of 11 Dec 2026, Astra's second memo, "Accept all of them"): every plan is reviewed each
-// five sessions, whatever its option, and a strained plan is checked at the next completed session. Pure. Nothing calls
-// nextCheckAfterCheck in this task: task 3.2 calls it when it records a check's result.
+// five sessions, whatever its option, and a strained plan is checked at the next completed session. Pure. Task 3.2 calls
+// nextCheckAfterCheck when it records a check's result (planChecks/check.js).
 //
 // The table is this module's own. It does not import the form's FORM_REVIEW_SESSIONS (10) or FORM_FIRST_CHECK_SESSIONS
 // (5): the form's stored `reviewSessions` (10) is no longer the rule. The rule version stamps every answer, so the table
```

### `api/_utils/planChecks/lines.js` (session 1's lines: the DRAFT words "date not stated"): 7 lines added, 1 removed

```diff
@@ -33,7 +33,13 @@ export const percentWordsOf = (move) => {
 };
 export const dollarsOf = (n) => Number(n).toFixed(2);
 export const periodWordsOf = (period, night) => (planDateWordsOf(period, night) ? `the period ending ${planDateWordsOf(period, night)}` : 'its latest period');
-const itemWordsOf = ({ title, source, publishedDate }, night) => `${title}, ${publicationNameOf(source)}, ${dayWordsOf(publishedDate, night)}`;
+/**
+ * DRAFT (session 2; awaits the founder's yes): the words in a date's place when a found page states no date. A
+ * headline from the vendor always carries its date; a page the one search found may not. Without these words the
+ * item's line would end ", ." Nothing here reaches a player while PLAN_CHECK_ENABLED is off.
+ */
+export const DATE_NOT_STATED_WORDS = 'date not stated';
+const itemWordsOf = ({ title, source, publishedDate }, night) => `${title}, ${publicationNameOf(source)}, ${publishedDate === null || publishedDate === undefined || publishedDate === '' ? DATE_NOT_STATED_WORDS : dayWordsOf(publishedDate, night)}`;
 
 /** The key of each line, in the founder's table's order. A result's line is recorded with its key. */
 export const LINE_CODES = Object.freeze([
```

## 11. Planted bugs

**How.** Each bug is one exact change to one product file, planted alone in a full copy of the final code. The tests of
this build are then run against it (the check's folder, the handler's tests, the plan model, the event record's rows,
the wake reader's, the news and earnings options', the fact sheet's, the removal's, the write scan, the three scripts'
rows and the two flag files: 1,382 tests, 1,385 after the three rows below), and the file is put back byte for byte.
Caught means one or more rows went red on a wrong answer. Not caught means every row stayed green. A bug that crashes,
times out or only breaks the file's syntax is never counted: it is cut again and run again. A clean run comes before
the first bug and after the last; both were green every time.

**The count on the final code: 241 planted, 240 caught, 1 not caught, none crashed.**

- **Session 1's check** (the pure check, its lines and words, the replay's case shape): 129 planted, 129 caught.
- **This session** (the store, the job, the money, the readers, the night scripts, the switch): 112 planted. The first
  run caught 108, but one of those did not count: the planted change broke the file's syntax, so the tests failed to
  load and no row had judged anything (R3-1a, a flagged move with no place in the second step marked as answered). It
  was cut again in valid code and five rows caught it. Four were not caught:

| Bug | What it changes | Why no row saw it | What was done |
|---|---|---|---|
| G3-a | The check uses the night's own stored figure for a move though a wake carries one | Since the review's fixes a wake's move reaches the line through the list of moves, and other rows and bugs hold that. The older fallback this bug removes is reached only for a wake's move that three readings had already failed on, and no run of the job can hand that in: a wake handed to a check was opened after the last check's night | A row for that state (`check.session2.test.js`, "a wake's move that three readings already failed on…"). Caught |
| J9-d | The sentence's own rules read only the folded sentence, not also the sentence as the model wrote it | The two readings differ only for an invisible character | A row: a space, then a soft hyphen, after the full stop (`paid.test.js`). Caught. What the row does not hold is section 4, question 6 |
| R2-3d | A step an earlier run paid for is always said to have made a search | The check reads that value only for the second step, and no run leaves a second step closed and not lost on a check that is taken over | A row that makes that document through the store's own functions (`run.faults.test.js`, "a second step an earlier run made with no search…"). Caught |
| F1-b | The turn made after a failed search no longer says the search failed | The check learns of a failed search three ways and any one is enough (`check.js`: "One of the three is enough"). Wherever the run adds this flag it had already said so when it had the request built | **Left as not caught.** Nothing stored and no line changes, so no row can see it from outside. A fresh reader was told to find a path where only this flag speaks, and found none (review record, section 4f). Each of the other two ways has its own row |

The three rows are test files only (`44ff5a3ae`; two comments and one title made exact in `14dc1bbfd`). Each was
planted again and went red on its bug.

**After `main` was merged in** (`260ed4637`, none of this branch's files), nine bugs were planted once more on the
merged code: the four of the switch and the secret, because the handler imports a file `main` changed; the four above;
and the one cut again. Eight caught, F1-b not, as before. The other 232 were not planted again: the merge changed no
file they are planted in, and of this branch's files only the handler imports a file the merge changed. The same tests
were green on the merged code before and after.

**By the rule each of this session's 112 breaks** (the prompt: "at least one for each rule of section 1 that code
enforces"):

| Rule | Planted | Caught |
|---|---|---|
| 4: dark (the switch, the secret) | 4 | 4 |
| 5: one plan and one night, one paid check at most | 14 | 14 |
| 6: money set aside first, settled or released, the time limits | 18 | 18 |
| 7 and 8: only code ends a plan | 3 | 3 |
| 9: what the model wrote | 4 | 4 |
| 10: the replayable record | 10 | 10 |
| 11: one transaction; the check date always moved | 5 | 5 |
| 12: call existing functions | 1 | 1 |
| Section 0: a check never guesses | 5 | 4 (F1-b) |
| The rulings of 22 Dec (4, 11), the news read, failed readings | 10 | 10 |
| The go's own points (2.3 to 2.6, 3.1 to 3.5, 4.1 to 4.6, 5, 7) | 38 | 38 |

Rules 1 to 3, 13 and 14 are about how the session works, not about code.

## 12. The steps to switch it on later, in order, with task 3.1's and the price-move wake's

1. This pull request merges, dark. Session 3 (Gate B's paid sitting) has its own go, and Gate B is read with Astra.
2. The founder publishes the rules file in the Firebase console, as after any change to it. The two new blocks equal
   the default deny, so nothing live changes. No new index is needed: every new query is equality filters only.
3. The founder answers section 4's questions; questions 3 and 6 before a player can see an update.
4. The founder runs `node scripts/plan-check-dashed-symbols.mjs` once, at a stop of their choosing.
5. Task 3.1's steps (its build record, section 8): the research form is open to someone (its switch is `'off'` today,
   so nobody is admitted and no plan is woken); the nightly prices run; one small pull request sets
   `PLAN_WAKE_ENABLED` to true and turns round its pins. Switched on before the check, the wake job is harmless but
   idle: wakes open and nothing closes them.
6. One small pull request sets `PLAN_CHECK_ENABLED` to true, with its pin (`src/config/planCheckFlags.test.js`), its
   dark test (`api/cron/plan-check.dark.test.js`) and its "off by design" entry in `src/config/flagPinGuard.test.js`,
   in one commit. The master switch that stops every paid call stops the check's paid steps too.
7. The morning after, past 8:00 AM Central (9:00 in daylight time): `node scripts/plan-check-night.mjs`, then
   `node scripts/plan-wake-night.mjs`. Read the LOOK AT lines. Schedules do not run on previews, so the first
   production morning is the proof.
8. The first live week: read the two numbers (the share that paid nothing; items a check) and the three counts of
   section 7 from the night script, each morning.
9. Task 3.3 (what the player sees) merges before a player is shown an update.
10. The price-move wake (its build record, section 11), after the check is on: Astra has said which line wakes research
    (one night in forty as stored, or one in sixty); the founder has answered that record's four questions; one pull
    request sets `PLAN_WAKE_MOVES_ENABLED` to true with its pin and its guard entry; the morning after, read the night
    script's two move lines.

## 13. Left as it is, and why

1. **A fund's own split** (section 4, question 1): the letter does not decide it.
2. **A wake's move that had to wait for a later check is stated by that check from the stored prices**, not from the
   wake (JW-5, JK-4, and section 3 point 7). It needs a failed or crowded reading on a move night; the wake is closed
   by then. Both numbers come from the same stored fact, so they agree unless the stored fact changed in between.
3. **A waiting headline that does not come back in a list the vendor cut at 50** is said once on the record
   (`cut_while_owed`, counted by the night script) and is not reached back for again (JG-6, JH-6). If the vendor leaves
   a waiting headline out of a list that was not cut, nothing says so.
4. **After a failed search, an article standing fourth behind two moves waits a night** (JH-2): the step reads the first
   two moves and the headline the search was for, finds nothing with its own text, and makes no call. The article is
   not lost; it is read by the next check.
5. **When a search fails and the model turn then fails too**, the gap on the record carries the turn's reason; the
   paid step's own entry still says the search failed (JH-5).

   Four more of the same kind, all old, all found by the last two fresh readers, all in what the second paid step
   does with price moves. Each needs several rare things on one plan at once. None was made by a fix, none is a must
   fix, and none is a one-line change, so by the review's rule (review record, section 2) they are said, not changed:

   - **A move a paid step did read can be read, and paid for, again at the next check** (JK-2, JL-1): when an older
     move was given up after three failed readings and its notice is waiting behind a finding, or when step one read
     the move without flagging it and step two then failed. The second reading is another night's, so "one paid check
     a plan and a night" holds; the prompt's "a model is paid only when something new could bear on the plan" is
     strained, because the move is no longer new.
   - **On a first check on the very day the plan was made, a move that had to wait is not found again** (JK-3): the
     next check reads only the days after that night. The record names the move.
   - **A move left out at three checks, with a second move stated in between, can be stated alone twice in the same
     words** (JL-2): the check remembers only the last day it stated a move for.
   - **On a night where a move waited and nothing was found, the record's reason reads "nothing flagged"** though
     step one did flag things (JL-3). The player's line is not affected.
6. **No limit on taking an unfinished check up again** (section 4).
7. **A check finished a morning late can store a past next-check date** (section 8).
8. **"Is a check owed" answers `unreadable` for any plan id asked** (section 9).
9. **Nothing pins who may import the new switch's file** (JD-10). The sibling switches have the same gap.
10. **The request's "moves over the same closes" line carries no days** (JW-8).
11. **No end-to-end row for some refusal codes** (JC-8): each has its row on the pure check.
12. **The database's own reads and writes have no time limit of the job's.** Every wait on a vendor, the search and
    the model has one.
13. **A call lost with an earlier run counts one failed reading against each thing handed to the run that finishes the
    check**, one it first meets that night included: what the lost call was handed is not known.
14. **The run's own answer does not count the paid steps of a check that lost its claim or failed.** The night script
    counts money from the stored documents, which hold them.
15. **The ledger's own log line prints a player id when it refuses a reservation** (`playerSpend/store.js`). It is not
    this task's line, and was left.
16. **The fact sheet's reader still reads every wake** to say what is pending; it was not moved to the one-plan reader.
17. **The peer map census, the market calendar and the universe boundary were not touched.**
18. **Invisible characters in the model's one sentence** (section 4, question 6): real, older than this session, and not
    changed after the code was frozen.
19. **One planted bug is caught by no row** (F1-b, section 11): the check learns of a failed search three ways and any
    one is enough, so removing one of them changes nothing stored.
20. **The older reading of the sentence as the model wrote it also removes a harmless sentence** in which a soft hyphen
    splits a word so that it reads as a plan word ("you" + soft hyphen + "ng"). Code's own line is shown instead (the
    last reader's JM-4).
21. **Three test rows hold states no run of the job can make today** (section 11). They are there so that the lines
    they cover cannot change unseen; each says so in its comment, with the reason.

## 14. Every file changed outside `api/_utils/planChecks/`, by name

**New.**

- `api/cron/plan-check.js`, `api/cron/plan-check.test.js`, `api/cron/plan-check.dark.test.js`: the job's handler.
- `src/config/planCheckFlags.js`, `src/config/planCheckFlags.test.js`: the switch, off.
- `scripts/plan-check-night.mjs`, `scripts/plan-check-night.test.js`: the night's checks, counted.
- `scripts/plan-check-dashed-symbols.mjs`, `scripts/plan-check-dashed-symbols.test.js`: the three dashed symbols. Not run.
- `test/rules/ideaChecksDenials.rules.mjs`: the two stores denied to every client.
- `test/rules/planCheckStore.rules.mjs`: a morning on the real database library, against the emulator.
- `api/_utils/evidence/eodhdNews.withText.test.js`, `api/_utils/sharedResearch/formMarket.figures.test.js`: each
  reader's default answer byte for byte the same.
- `api/_utils/factSheet/sinceCheck.test.js`, `api/_utils/ideaEvents/model.checkEvents.test.js`,
  `api/_utils/ideaPlans/model.checked.test.js`, `api/_utils/planWakes/reader.openWakes.test.js`.

**Changed: product code.**

- `firestore.rules`: two deny blocks.
- `vercel.json`: the schedule entry.
- `api/_utils/evidence/eodhdNews.js`: the `withText` option.
- `api/_utils/sharedResearch/formMarket.js`: the figures option.
- `api/_utils/factSheet/build.js`, `api/_utils/factSheet/model.js`: `researchSinceCheck`, filled from the plan's last check.
- `api/_utils/ideaEvents/model.js`, `api/_utils/ideaEvents/words.js`: the two event kinds and the maker `monitor`.
- `api/_utils/ideaPlans/model.js`: the plan after a check; the health words; who can end a plan.
- `api/_utils/planWakes/reader.js`: `readOpenWakesOfPlan`.
- `api/_utils/planWakes/store.js`, `api/_utils/planWakes/intervals.js`: two comment lines each; no code.
- `api/_utils/playerRemoval/model.js`: the two stores.
- `scripts/plan-wake-night.mjs`: the line for the checks; "only dates added".

**Changed: guards, censuses, pins, fixtures and tests.**

- `api/_utils/compositionProtectedStoresAllowlist.json`: eight new keys (eleven write sites), three new reasons, and
  four older reasons made true.
- `src/config/flagPinGuard.test.js`: the new switch, off by design.
- `api/_utils/cronSecretAuth.census.test.js`, `api/cron/schedulerGuard.everyHandler.test.js`,
  `api/_utils/__fixtures__/scheduledJobHandlers.js`: the handler, on each list.
- `api/cron/agent-evaluate.measuredFollowup.test.js`, `api/cron/compute-index-intelligence.axes.test.js`,
  `api/agent/research.dark.test.js`: the schedule count.
- `docs/BUILD_RULES.md`: section 6's budget line.
- `api/_utils/setupScan/setupScanImportGuard.test.js`: the "not trusted" list's fourth reader.
- `api/_utils/planWakes/planWakes.census.test.js`, `api/_utils/planWakes/__fixtures__/wakeDb.js`.
- `api/_utils/playerSpend/dark.test.js`: the ledger's census of who may call it.
- `api/_utils/factSheet/factSheetImportGuard.test.js`, `api/_utils/factSheet/fence.test.js`,
  `api/_utils/factSheet/forReader.test.js`.
- `api/_utils/ideaEvents/model.test.js`, `api/_utils/ideaEvents/read.test.js`, `api/_utils/ideaEvents/store.test.js`.
- `api/_utils/evidence/evidence.test.js`.
- `api/_utils/playerRemoval/model.test.js`, `api/_utils/playerRemoval/firestore.test.js`,
  `api/_utils/playerRemoval/__fixtures__/removalDoubles.js`, `scripts/remove-player-data.test.js`,
  `test/rules/playerRemoval.rules.mjs`.
- `scripts/plan-wake-night.test.js`.

None of the eleven fenced files of `BUILD_RULES` section 1 is touched.
