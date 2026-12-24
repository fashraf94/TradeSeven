# Beta task 3.2, the check on a followed plan: session 2's review record

Date: 23 Dec 2026, US Central. Branch `claude/plan-check-job`. The build record is
`20261223_PLAN_CHECK_SESSION2_BUILD.md`; its section 4 holds the questions for the founder that this review raised.

## 1. The verdict first

| Check | Result |
|---|---|
| Fresh reviewers on a different model than the builder, read-only, at the final code | Yes: six on Opus (the builder ran on Fable), each with its own lens, on a full copy of commit `cd3261aa5` with no git history |
| What they found | 49 findings: 7 "must fix", 22 "should fix", 20 notes. Several are one defect seen through two or three lenses. None found a way to pay twice for one plan and one night, to write a check twice, or for a model's answer to end a plan |
| Each finding that changes what the code does, checked by a reader told to refute it | Yes: two refuters on Opus, on the same copy. 18 verdicts covering 24 findings: 10 stand (three of them narrowed in part), 7 narrowed, 1 real but not decided by the letter (JW-2); none thrown out. The findings that only asked for a missing test row or for a comment to be made true were not sent to a refuter (section 2 says why) |
| What was done | All 7 musts answered: 6 changed in code with rows, 1 (JW-2, a fund's own split) is a question for the plan thread because the letter does not decide it. Of the 22 shoulds: 19 changed, 1 changed in the narrower way its refuter proposed (JT-3), 2 left and said (JW-5, JT-4). Section 3 lists each |
| One more fresh reader for the fixes alone | Yes: one on Opus, on full copies before and after the fix commit (`cd3261aa5` and `69730a0bf`). No must fix; 4 should fix, 3 notes, 2 rows still missing. All answered in commit `41256f52c` (section 4) |
| A fresh reader after every later round of fixes, each for that round's commit alone | Yes: four more, each fresh and on Opus, each on full copies before and after one commit. Second read (of `41256f52c`): no must fix, 4 should fix, 4 notes. Third (of `8736d1276`): no must fix, 2 should fix, 4 notes. Fourth (of `a9b28cc51`): no must fix, 1 should fix, 5 notes. Fifth (of `bbaff9660`, a one-line change): "The commit is sound. I found no defect that it made"; three older things noted, one of them a should fix the fourth read had already named. The code was frozen there. Sections 4b to 4e |
| What the later reads found, in one line | Each round's cure for a rare case opened a smaller rare case beside it, all in one place: what the second paid step reads when its one search fails or its three places are full. None of it lets a check pay twice, write twice, end a plan, or store removed text. What is left is listed in the build record, section 13 |
| One more fresh reader, for the three test rows the planted bugs led to | Yes: one on Opus, on full copies before and after commit `44ff5a3ae` (test files only). No must fix, no should fix, 4 notes. It was also told to try to break three claims that a state cannot happen. All three hold, two of them for a better reason than the builder had written, so those comments were made exact (`14dc1bbfd`). **One of its notes is older than this session and matters: an invisible character inside a word hides it from the rules on the model's one sentence.** It is question 6 in the build record, section 4. Section 4f |
| Planted bugs on the final code | 241 planted, one at a time: 240 caught, 1 not caught, none crashed. The first run missed four; three now have a row each, and the fourth cannot be seen by any row (section 7; the build record, section 11) |
| The app's build is the same with and without this branch | Yes: 129 built files, the same names and the same bytes, at the final commit and at `main` (section 5) |
| Limits the reviewers broke | Six readers of fourteen each broke one or more, each reported by the reviewer that made it, none touching a file. **One matters:** the third fix reader's file-compare command opened seven exam case packs and one answer key, byte for byte, without printing or reading them (section 6) |

## 2. How the review was run

- **The copies.** Full archives of a commit (all 7,300-odd files) in a scratch folder, with no git history and no build
  record in them. A partial copy would redden the whole-repository guard tests. A copy was made of each commit a
  reader read: `cd3261aa5` (the code the six reviewers and the two refuters read), `69730a0bf` (after the first
  fixes), `41256f52c`, `8736d1276`, `a9b28cc51` and `bbaff9660` (after each later round), and `44ff5a3ae` (the three
  test rows). More copies were made for the planted bugs (two of `bbaff9660`, one of `44ff5a3ae`, one of the merged
  head `14dc1bbfd`), so that no bug was ever planted in a copy a reader was reading.
- **The briefs.** Each reviewer was handed the build prompt, the rulings of 22 Dec, the rulings on session 1's
  questions and the go for session 2, as files, word for word, with the sentences most often at stake quoted. A brief
  gave a lens and its questions and no summary of what the builder believed was right. The limits in every brief:
  read-only on the repository, no network, no database, no model, no git write, no production script run, no exam case
  pack and no answer key opened, and one command form for running an existing test file.
- **The six lenses.** JC: what a player can reach, and only code ends a plan. JM: the money. JW: what the check is
  handed (the wake's move, prices, earnings, news, the plan after). JQ: do the tests prove the letter, and do the night
  scripts count what the go asks. JD: dark, guarded, denied, removable. JT: the one transaction, one plan and one
  night, overlapping runs and crashes.
- **The refuters.** Two fresh readers on Opus, on the same copy, each told to refute a set of findings and to say for
  each: stands, narrowed, or wrong, with the smallest cure that keeps every old guarantee. One took the money and the
  transactions (JM-1, JT-1/JM-2, JM-3/JT-2, JM-4, JM-5/JQ-2, JT-3, JT-4, JT-5, JC-5), the other the readings and what
  a player can reach (JC-1, JC-2, JC-3, JW-1, JW-2, JW-3, JW-4, JW-5, JW-7).
- **What did not go to a refuter, and why.** `BUILD_RULES` asks for each finding to go to a refuter. The findings that
  ask only for a missing test row (JQ-5, JQ-6, JC-8, the test gaps of JM and JT), for a guard to see more (JD-2, JD-4),
  for a watched name (JD-3), or for a comment or an allowlist reason to be made true (JD-5) were checked by doing them:
  each new row had to go red on its planted bug, and section 7's battery plants those bugs again on the final code. A
  refuter's verdict would have added nothing a red row does not show. This is a departure from the letter of the rule,
  said here so it can be judged.
- **The fix readers.** One fresh reader on Opus for the first fix commit, with both copies, the two patch files, and
  the first review's findings as "the list of what was meant to be fixed, not proof and not the standard". Then one
  more after each later commit, each fresh, each on Opus, each handed only that commit's two copies, its patch files,
  the four letters and the finding it answered. The go asks for "one more fresh reader for the fixes alone"; a fix to
  a fix is a fix, so each got its own reader. After the third read the rule was: only a must fix changes product code
  again; a should fix changes it only when the cure is one small, local change; everything else is said in the
  records. From the fourth read on, each brief forbids any command that walks or compares whole folders. A sixth
  reader read the three test rows the planted bugs led to (section 4f).
- **The build check.** `vite build` of `origin/main` and of the branch head, in Linux, compared file by file.

## 3. The findings of the six reviewers

"Refuter" is the refuter's verdict where the finding was sent to one. Rows are named by their test file and section.

### Must fix (7)

| Id | What was wrong | Refuter | What was done |
|---|---|---|---|
| JC-1 | A page the one search found was sent to the model as a title only, while the code tested the model's quote against the page's passages. A move-only check paid for a search the model never read | Stands | The passages are in step two's request, cut to the same limit as an article; an undated page says "date not stated" in the request. `paid.test.js` "a page the one search found is read with the passages the search returned"; `run.faults.test.js` N |
| JC-2 | A search that failed was read as a search that found nothing: the result was `quiet` with "We found no public cause." | Stands | A failed search is a gap by name (`reading_not_finished`, `search_failed`), settled at its set-aside, and the "moved" lines are never said for it. `run.faults.test.js` K and K2. The first cure was too broad: section 4, JF-1 |
| JM-1 | After a lost call, the run that took the check over could call the model for the other step, and the result could be `quiet` | Stands on the result, narrowed on "calls again" (the lost call itself was never repeated) | Once a check's document holds any step from an earlier run, the run that finishes it makes no paid step of either kind, and the result is a gap whatever is or is not new. A met price wrong-if still outranks the gap. `run.faults.test.js` J; `check.session2.test.js` "after a lost call" |
| JT-1 (= JM-2) | A reservation whose commit landed while its answer was lost left the check finished with money still set aside | Stands (rare; money overstated, never doubled) | The step carries its run and time; the same call met again answers "yes, yours". As a second lock, no check finishes while a step it does not close is still set aside (`step_left_reserved`). `store.test.js` "reserveStep" and "finishCheck" |
| JW-1 | A first check whose news read failed moved the read's start to its own night: a headline between the follow and the first check was never read | Stands (news); narrowed (earnings) | With nothing read yet, the news read stays at the plan's start day and the earnings read at the session the plan was made. `check.session2.test.js` "a first check whose read failed" |
| JW-2 | A sector fund's or the market fund's own split shows as a false move beside the stock's | "The letter did not decide it": restating is forbidden; withholding is neither required nor against a sentence | Left as it is. One question for the plan thread (build record, section 4): may the check withhold, never restate, a fund's side across the fund's own split? |
| JW-3 | A stock with a dash in its symbol (17 on the nightly list) had nearly all its news dropped: the news reader wants the dotted form | Stands | The check hands the news reader the dotted form; the earnings read keeps the dashed form; the news reader itself is not touched. `readings.test.js` section 5 |

### Should fix (22)

| Id | What was wrong | Refuter | What was done |
|---|---|---|---|
| JC-3 | The check's own three word rules tested the sentence before its spaces and dashes were folded, so an unusual hyphen or a double space passed | Stands, wider | The rules read the sentence as it will be stored. `paid.test.js` "the task's own three rules read the sentence as it will be stored" |
| JC-4, JD-2 | The readers were listed by file, not by name, so a second reader in the same file passed unseen | not sent | A census of who names each reader, function by function, with the two the go names at "nobody yet". `planChecks.guards.test.js` section 4b |
| JC-5 | The store did not test that an ending and its result agree | Narrowed to hardening | The finish refuses, before any read or write, an ending that is missing, or one beside a result that is not the wrong-if, or the wrong-if with no ending. `store.test.js` "only code ends a plan, and only with the result that says so"; guards section 3b |
| JM-3, JQ-1, JD-1, JT-2, JW-6 | No time limit on the vendor reads; a paid step could begin with a second to live | Stands; narrowed on the one-second call | One limit around a check's vendor reads (20 s); no reservation without time for the step; no model call with under 5 s left; the turn is handed what is left of the run. A step not begun for lack of time is a gap and counts no failed reading. `run.faults.test.js` L |
| JM-4 | The record said a cost was known when the ledger had charged a part at its set-aside | Narrowed: the flag is the defect | The answer says "cost unknown" exactly when the ledger charged a part at its set-aside. `spend.test.js` "what the pure check is told" |
| JM-5, JQ-2 | The night script dropped the money of a check that was not applied, and counted steps from the record, which misses a lost call | Stands | A money line over every stored check, from each document's own steps. `night.test.js` "the night's money". Not fully cured at first: section 4, JF-2 |
| JW-4 | A headline left waiting could be lost silently when the vendor's list came back cut at 50 | Narrowed | A decision on the record (`news_owed`, `cut_while_owed`) and a count in the night script; no new line for a player. `check.session2.test.js` "the vendor's list cut at its limit". Widened later: section 4, JF-3 |
| JW-5 | A wake's move whose reading failed is stated again by the next check from the stored fact, not carried | Narrowed to rare cases | Left as it is (build record, section 13) |
| JQ-3 | Abnormal nights that ended in "LOOK AT nothing" | not sent | LOOK AT lines for: every paid call refused, a checked plan still woken, a result off the list, failed steps, a fact sheet not stored, the stock counted alone, news cut at the limit. `night.test.js` "the rest of what a night can hold" |
| JQ-4 | A plan not reached one morning was invisible once the next morning's run had answered it | not sent | The night script counts checks that answered a wake opened on an earlier night. `night.test.js` |
| JQ-5 | The step that settles a crashed check's money had no row: it could be removed with the tests green | not sent | `run.faults.test.js` J, "a crashed check that can no longer be applied" (three ways) |
| JQ-6 | Eight rows missing | not sent | All eight written: a lost call with a search set aside (J); a wake withdrawn while the check runs (M); the wake run meeting the real job and store (`wakeRunMeets.test.js` D); a plan no run reached, not paid twice the next morning (M); the time limits (L); an unreadable last check (M); the dark test's watched key (JD-3); a request larger than its ceiling (`run.tooLarge.test.js`, written after the fix reader asked again) |
| JD-3 | The dark test watched a key name the model turn does not read | not sent | It watches both names. `api/cron/plan-check.dark.test.js` |
| JT-3 | A check that fails the same way every time is taken up again every run and holds its plan's later nights | Narrowed: a limit on takeovers would not cure the case found | The night script names plans held behind an earlier night's unfinished check (`reader.js` `readUnfinishedChecks`; `night.test.js` "the plans still woken"). No limit on takeovers was added: left, and said (build record, section 13) |
| JT-4 | A check finished a morning late stores a next-check date already past | Narrowed to a note | Left: the code does what `nextCheckAfterCheck` promises; the wake job opens the past date as a late wake the next morning. A note for task 3.3 (build record, section 8) |

### Notes (20)

| Id | The note | What was done |
|---|---|---|
| JC-6, JD-8 | A log line inside the store printed the plan's id | Changed: the store prints no id |
| JC-7 | "Is a check owed" answers `unreadable` for any plan id asked | Left; the reader's header says so (build record, section 9) |
| JC-8 | No end-to-end row for some of the refusal codes | Left: each code has its row on the pure check (`paid.test.js`); the job's rows plant one refused quote and one removed line |
| JM-6, JT-7, JD-9 | The finish was stamped with the check's start time | Changed: each write carries the time it is made |
| JM-7, JT-6 | A crashed check's lost call was settled but counted as 0; a late wake that could not be closed was dropped silently | Changed: both are counted in the run's answer (`lostCalls`, `lateWakesLeftOpen`). `run.faults.test.js` J and M2 |
| JW-7 | A held move was dropped by a night whose stored prices were not read | Changed (the refuter called it a real silent loss). `check.session2.test.js` "a move held for a reading is not dropped" |
| JW-8 | The request's "moves over the same closes" line carries no days | Left |
| JQ-7 | A step after the deadline still called with one second | Changed with JM-3 |
| JQ-8 | Two LOOK AT sentences said more than the script knew | Changed: the "left woken" line splits its causes |
| JQ-9 | The night script printed any token shaped like a code | Changed: a code is known by its shape, anything else is counted as "other" and never printed. `night.test.js` "a code is known by its shape" |
| JD-4 | The guard's "touches the store" pattern missed some calls, and a file in a subfolder was invisible | Changed: the pattern is wider and the walk goes into subfolders. `planChecks.guards.test.js` section 2 |
| JD-5 | Four allowlist reasons and three comments were made untrue by this branch | Changed: all seven say what is true now (build record, section 10, shows each whole) |
| JD-6 | The schedule is fixed in UTC: in daylight time the runs are 8:00 to 8:55 AM Central, across the 8:30 open | A question for the plan thread (build record, section 4). `night.test.js` holds the daylight-time arithmetic |
| JD-7 | The build record is cited by four files and must exist before the pull request | It exists |
| JD-10 | Nothing pins who may import the new flag file | Left; the sibling flags have the same gap |
| JT-5 | A finish whose answer was lost answered "claim lost" on its second run | Changed: it answers from its own finished document. `store.test.js` (not applied); `run.faults.test.js` J2 (applied) |

## 4. The fresh reader of the fixes alone

One reader on Opus, read-only, with full copies before (`cd3261aa5`) and after (`69730a0bf`). Its verdict: no must
fix; four should fix; three notes. In its words: "Nothing I found lets a check pay twice, end a plan wrongly, or write
twice." It ran 17 existing test files in the copy, all passing. Every finding is answered in commit `41256f52c`.

| Id | Severity | What was wrong | What was done |
|---|---|---|---|
| JF-1 | should (made by the cure for JC-2) | A failed search stopped the step before the model was called, so a flagged headline whose article was already in hand was not read, and a failed reading was counted against it | The check tells the paid step whether a thing in hand carries its own text. With one, the turn is still made on what is there and its answer says the search failed: those things are read; the thing the search was for is not, has one failed reading, and the gap says so by name. With nothing to read, no call is made, as before. A search that throws is the same `search_failed`. `run.faults.test.js` K2; `check.session2.test.js` "the one search did not answer, and a headline in hand carries its own article" |
| JF-2 | should | "Paid nothing" counted a check that had paid for a failed search or lost a call | A check paid nothing only when no step on its document was called, lost or searched. `night.test.js` "the night's money" |
| JF-3 | should | "Cut while a headline was owed" missed a headline of the last check's own night | The check keeps a count of the headlines it left waiting (`carry.newsWaiting`); the next check uses it. `check.session2.test.js` "the vendor's list cut while a headline of the last check's OWN night was left unread" |
| JF-4 | should (old) | A found page with no date gave the player's line an empty date | DRAFT words "date not stated" in `lines.js`, for the founder's yes (build record, section 4). `lines.test.js` |
| JF-5 | note | The comment on what counts as a failed reading did not match the code | The rule is written once, case by case, above `readingFailedOf` |
| JF-6 | note | A LOOK AT line said "the plan got no result" of a check still at work | Reworded: "no result on the plan so far (a check still running may yet give one)" |
| JF-7 | note | The record said "searched" for a search that was not made | Each paid answer says whether its search was made. `check.session2.test.js` "the record says searched only for a search that was made"; `spend.test.js` |
| rows | | No end-to-end row for a request larger than its ceiling, nor for an applied finish met again | `run.tooLarge.test.js` (the size test alone is replaced; every other export is real); `run.faults.test.js` J2 |

## 4b. The second fresh read (of commit `41256f52c` alone)

One reader on Opus, read-only, copies before (`69730a0bf`) and after (`41256f52c`). No must fix; four should fix; four
notes. In its words: "I found no path in this commit that pays twice, leaves a reservation open, ends a plan wrongly,
or says quiet or no public cause after a failed search." It ran seven test files in the copy, all passing. Answered in
commit `8736d1276`.

| Id | Severity | What was wrong | What was done |
|---|---|---|---|
| JG-1 | should (JF-1 partly cured) | After a failed search the second step still kept one of its three places for what the search would have found, so an article standing third was not read | Once the search has failed, the step reads up to three of its own. `check.session2.test.js` "which things step two reads beside a search"; `run.faults.test.js` K2. One shape is still not cured: section 4c, JH-2 |
| JG-2 | should | The thing the failed search was for could stand outside the step's own things: it then took no failed reading, so its search could be paid for at every paying check and it was never given up | The search's thing is always one of the step's own, so its failed reading is always counted. Rows as JG-1. This cure had a side effect: section 4c, JH-1 |
| JG-3 | should (JF-2 partly cured) | The night script's `paid` line dropped a search whose model call was not made, and a lost step said "searched" though nobody knows | The `paid` line counts every search made; a lost step's answer says "not known" (`searched: null`). `night.test.js`; `spend.test.js` |
| JG-4 | should, or a question | A read-through found in an article in hand, beside a failed search, ends as the gap: the item is shown, the health stays, nothing joins "what we know" | Kept on purpose: it is session 1's ruling 4(a) to the letter. Two rows hold it. Whether it is wanted when the read-through rests on the very headline the search was for is question 4 of the build record's section 4 |
| JG-5 | note | The record's "the search failed" was false on two paths (no call made; the turn threw) | True on every path. `check.session2.test.js` "the record says the search failed whichever way"; `run.faults.test.js` K2 |
| JG-6 | note (mostly old) | The count of headlines left waiting could be 0 while one was owed: (a) a waiting headline left out of a cut list; (b) a first check on the plan's own start day whose news read failed | (b) cured: the count is "not known" after a failed news read, and the next check reads that as owed. `check.session2.test.js` "a first check on the plan's own start day whose news read failed". (a) left as a known limit (build record, section 13) |
| JG-7 | note | The comment that states the failed-reading rule left cases out | Rewritten, case by case |
| JG-8 | note | One arm of a condition cannot be reached by the real caller; the words version stays 2 | A row for the arm; the words version is in question 3 of the build record's section 4 |
| rows | | No end-to-end row for a failed search with an article in hand where the turn then fails, throws, is too large or runs out of time | All four written: `run.faults.test.js` K2; `run.tooLarge.test.js` |

## 4c. The third fresh read (of commit `8736d1276` alone)

One reader on Opus, read-only, copies before (`41256f52c`) and after (`8736d1276`). No must fix; two should fix; four
notes; one question. It ran seven test files in the copy, all passing, and found the replay's three files byte for
byte the same. **Its file-compare command opened exam packs and an answer key: section 6, point 4.** Answered in
commit `a9b28cc51`.

| Id | Severity | What was wrong | What was done |
|---|---|---|---|
| JH-1 | should (made by the cure for JG-2, widening an older hole) | A flagged price move could lose its place in the second step to the search's own headline, and was then marked as answered though nobody read it. The older form: two reports ahead of a move, and the line said "We found no public cause." of a move no reading looked at | A flagged move that had no place in the step is named on the record (`movesNotRead`), stays owed, and is handed to the next check; the moves that were read are not handed in again; and the move is stated alone, without "We found no public cause." `check.session2.test.js` "a flagged move that had no place in the second step" (five rows, two of them controls) |
| JH-2 | should, low (JG-1 not cured for one shape) | Two moves, an article and a title-only headline flagged; the search for the last fails: the step's three are the two moves and that headline, none has its own text, no call is made, and the article waits a night | Left: nothing is lost, the article is read by the next check, and a cure would add more code to the place every round has touched. The comment that states the rule was made true (build record, section 13) |
| JH-3 | note | Two of the last round's small changes cannot be proved by any row (another line already covers the same case) | Left, and said here |
| JH-4 | note | Three comments no longer true | Made true |
| JH-5 | note (old) | When the search fails and the model turn then fails too, the gap carries the turn's reason only | Left; the step's own entry still says the search failed. Comment made true (build record, section 13) |
| JH-6 | note (old) | JG-6 (a) remains | A known limit (build record, section 13) |
| question | | A read-through resting on the search's own headline, beside the failed search, is still a gap | Question 4 of the build record's section 4 |

The reader also said which of the last round's rows would pass on the code before it: they guard behaviour that
already held, and are not proof of that commit. They are the rows for a move beside a search, both JG-4 rows, K2's
"fails" row and the new too-large row.

## 4d. The fourth fresh read (of commit `a9b28cc51` alone)

One reader on Opus, read-only, copies before (`8736d1276`) and after (`a9b28cc51`). No must fix; one should fix; five
notes. It could write no probe, so every scenario is traced by reading. It ran four test files in the copy, all
passing, and found the replay's three files byte for byte the same. Answered in commit `bbaff9660`.

| Id | Severity | What was wrong | What was done |
|---|---|---|---|
| JK-1 | should (made by the cure for JH-1) | A move stated alone could be stated a second time in the same words: the guard against repeating a move looked only at checks that paid nothing, and a paid check that again had no place for the move said the sentence again | The guard asks whether the move was looked into, not whether anything was paid. On a night where no move waited nothing changes. `check.session2.test.js` "the same crowd ahead of the same move at the next check" |
| JK-2 | note (old, partly closed) | A move a paid step did read can be handed in, and paid for, again at the next check in two cases: another move was given up and waits to be shown; or step one read it without flagging it and step two then failed | Left (build record, section 13). One paid check a plan and a night still holds: the second reading is another night's |
| JK-3 | note (old) | On a first check on the plan's own start day, a move that had to wait (no place, or a failed reading) is not found again: the next check reads only the days after that night. The wake job does wake a plan for a move on the day it was made | Left (build record, section 13). The record names the move; the check's own result that night is the gap when the reading failed |
| JK-4 | note | A move that waited is stated by the next check from the stored prices, not from the wake; and a move that waits raises no gap, so it does not bring the next check forward | Left (build record, sections 8 and 13) |
| JK-5 | note | The last round's "out of time after a failed search" row would also pass on the code before it | True: it guards older behaviour |
| JK-6 | note | One comment not fully true | Made true |

## 4e. The fifth fresh read (of commit `bbaff9660` alone, a one-line change)

One reader on Opus, read-only, copies before (`a9b28cc51`) and after (`bbaff9660`). Its verdict: "The commit is sound.
I found no defect that it made. The three findings below were all there before it." It broke no limit. It ran three
test files in the copy, all passing, found the replay's three files byte for byte the same (one `cmp` each), and read
the replay's two numbers off its run: 51 checks, 62.7% paid nothing, 0.61 paid steps a check.

It answered the brief's six questions: the new guard is exactly the old one on every night where no move waited; a
move that waited is stated alone once, later checks that leave it out again say no "moved" line, and once a reading
covers it the line with "We found no public cause." can be said; a wake's move and the night's stored figure are not
touched; the new row would go red on the old guard; the changed comment is true; nothing else moved.

| Id | Severity | What it found | What was done |
|---|---|---|---|
| JL-1 | should (old; the fourth read's JK-2, first case) | A move a paid step read can be handed in and paid for again at the next check, and its finding said again, while an older move that was given up waits to be shown | Left, by the rule of section 2: not a must fix, not made by any fix, and not a one-line change. It needs a move whose reading failed three times beside a second move with a finding. Build record, section 13 |
| JL-2 | note (old) | The check remembers only the last day it stated a move for. A move left out at three checks, with a second move stated in between, can be stated alone twice in the same words | Left (build record, section 13) |
| JL-3 | note (old) | On a night where a move waited and nothing was found, the record's reason reads "nothing flagged" though step one did flag things. The player's line is not affected | Left (build record, section 13) |

No product code changed after this read. The planted bugs then led to three new test rows, and those got a reader of
their own (section 4f).

## 4f. The sixth fresh read (of commit `44ff5a3ae` alone: three test rows, no product file)

Why it was run. The planted bugs on the final code left four uncaught (section 7). Three got a row each. Two of those
rows hold a state the builder says no run of the job can make today, and the fourth bug was left with the claim that
no row can see it. A claim that something cannot happen is the kind a builder gets wrong, so a fresh reader was told to
try to break each one, and to say whether each new row would go red on its bug and is right by the letter.

One reader on Opus, read-only, copies before (`bbaff9660`) and after (`44ff5a3ae`). It ran the three changed test
files in the copy, all passing, and found `check.js`, `paid.js` and `run.js` byte for byte the same in both copies (one
`cmp` each). Its verdict: no must fix, no should fix, four notes. All three rows would go red on their bugs, and all
three are right by the letter.

| Claim it was told to break | Its answer |
|---|---|
| A. No run hands the check a wake whose move already has three failed readings against it | Holds. It tried five paths (a wake made late, two move nights in a row, a crashed check finished later, a check closed as not applied, the same day's move seen first from stored prices and then carried by a wake). The last is the closest, and the run's own filter stops it: a wake handed to a check was opened after the last check's night, and a move wake carries its own opening night's move. **The reason the builder had written in the row's comment was not the true one**; it was replaced by this one |
| B. No run leaves a second paid step closed and not lost on a check that is taken over | Holds, for "closed and not lost". The comment said "a second step's money is closed only inside the check's one transaction", which is too broad: a lost one is closed outside it. Made exact |
| C. Removing the flag the run adds after a failed search changes nothing stored (the bug with no row, F1-b) | Holds. Every place the run adds the flag comes after it had the request built with the same fact, and the check sets its own mark as the first thing the builder of the request does |

| Id | Severity | What it found | What was done |
|---|---|---|---|
| JM-1 | note | The reason given for claim A in the new row's comment is not what makes it true | The comment now gives the run's filter as the reason (`14dc1bbfd`) |
| JM-2 | note | The claim B comment is too broad | Made exact: "a second step that was NOT lost" (`14dc1bbfd`) |
| JM-3 | note (older than this session) | The new sentence row's title promised more than the code does. A zero-width character is not white space and is not folded away, so: a soft hyphen right after the full stop is kept; a second sentence after a full stop and a zero-width space gets through; a zero-width space inside "wrong-if" hides it | The row's title was narrowed to the one case it holds, and its comment says what it does not hold. **The gap itself was then tried on the real code by the builder and is real** (a sentence reading "your plan has…" with such characters inside passes). It came with session 1's rules, not with this session. No product code was changed for it after the freeze: it is question 6 in the build record, section 4, with a one-line cure and the builder's advice to make it before the switch is turned on |
| JM-4 | note | The older reading of the sentence as written also removes a harmless sentence in which a soft hyphen splits a word so that it reads as a plan word ("you" + soft hyphen + "ng"). Code's own line is shown instead; no sentence of the letter is broken | Left, and said (build record, section 13) |

The two comments and the one title are the only change after this read (test files only, no assertion changed), so
no further reader was run.

## 5. The app's build

`vite build` was run explicitly, in Linux (Node 20), on two full trees: `main` at `260ed4637`, and this branch at `51b2ba84e` (the final code and the two records). Each made 129 files. Every file has the same name and the same bytes in both.

That is expected. No file of the app imports anything this branch adds or changes. The one new file under `src/` is the switch (`src/config/planCheckFlags.js`), and only the server's job reads it (`api/_utils/planChecks/gate.js`). The same comparison at `cd3261aa5`, before the review's fixes, gave the same answer.

## 6. Limits the reviewers broke

Each was reported by the reviewer itself. None created, edited or deleted a file, and none touched the repository's
history, the network or a production script.

1. **JQ (the tests' reviewer)** ran planted bugs in memory through vitest's Node API, beyond the one command form its
   brief allowed. No source file was edited: the changes lived in the test run's memory only.
2. **The fix reader** used read-only `grep`, `sed` and `cat` and ran test files in a shell loop, one at a time, besides
   the single-file command its brief gave.

3. **The second fix reader** piped the allowed test command's output through `tail`.
4. **The third fix reader opened exam case packs and an answer key.** To see which files differed between its two
   copies it ran one recursive file-compare (`diff -rq`) over the folders `api`, `scripts`, `docs` and `src`. That
   command compares same-named files byte for byte, so it opened seven exam case packs
   (`scripts/experiments/agent-evals/e2-research-exam/cases.fresh-*.json`) and one answer key
   (`scripts/experiments/directions-paper-test-round3/fixtures/answer_key.json`), and source files with "fresh" in
   their names. It printed only which files differ; the two copies hold the same packs, so none of them was named, and
   no content of any pack or key was printed, read by the reader, or returned to the builder. Nothing was created or
   edited. The build prompt's rule 13 says: "If a path contains `fresh`, `blind-key`, `answer_key` or `directions-2`,
   do not open it." A tool did open them. The builder opened none, in this session or any earlier one, and the two
   later briefs forbid any command that walks or compares whole folders.
5. **The fourth fix reader** ran `cmp` on the replay's three named files in one small loop, listed the file names of
   the check's folder once, and **asked the harness's built-in advisor tool once**. That tool is another model that
   sees the reader's own conversation, so that one read was not wholly the reader's own. The fifth brief forbids it.

The fifth fix reader broke none.

6. **The sixth reader** listed the file names of the two folders it was allowed to read, once (`ls`, names only),
   where its brief said to open files by name.

## 7. Planted bugs on the final code

The build record's section 11 has the method, the table by rule, and each bug that was not caught. In short:

- **241 planted, one at a time, on full copies of the final code (`bbaff9660`): 240 caught, 1 not caught, none
  crashed.** Session 1's 129: all caught. This session's 112: 111 caught.
- The first run caught 237. One of those did not count, because the planted change broke the file's syntax and no row
  had judged anything; it was cut again in valid code and five rows caught it.
- Four were not caught. Three now have a row each (test files only, commit `44ff5a3ae`), and each row went red when its
  bug was planted again. Two of those rows hold a state no run of the job can make today; the sixth reader checked
  those claims (section 4f).
- The one left (F1-b) removes one of three ways the check learns that the one search failed. Any one is enough, so
  nothing stored changes and no row can see it. The sixth reader looked for a path where only that one speaks and
  found none.
- After `main` was merged in, nine were planted once more on the merged code: eight caught, F1-b not, as before.
- Every row a review finding added was required to go red on its own planted bug; those bugs are among the 112.
