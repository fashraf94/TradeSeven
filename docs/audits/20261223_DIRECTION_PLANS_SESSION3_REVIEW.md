# Plans from a direction (server), session 3 (the job): the fresh review

Dec 23 to 24, 2026. Branch `claude/direction-plans-job`. The code this record describes is `b6f850395bf929b4a361fecdd8853fca7404f509`. The build record is
`docs/audits/20261223_DIRECTION_PLANS_SESSION3_BUILD.md`.

## 1. Verdict

**Six fresh readings of the code by ten readers, and a seventh, short read of the last two commits by an eleventh.
In the final code no reader found a way to pay for one step a fourth time, and
none found a leak. The sixth read the final code and asked for words only; the seventh read the two commits made for
those words and found nothing to fix.** Each of the first five readings
found real faults, and in each of the second to the fifth a fix of mine was itself found faulty; that is written
below as it happened.

| Reading | Readers | What it overturned |
|---|---|---|
| First (section 3) | Four, on the first build | Two blockers: a fourth payment of one step was still possible (JC-1), and a try that ended "paused" with paid research ON was never counted (JB-1). Seven more changes in the code, thirteen in tests and comments |
| Second (section 6) | Two, on the fixes | Two of my fixes, and a fault one fix had newly made: counting a thrown advance broke "waiting is not failing" (KB-1); the lease judged outside its transaction let two passes work at once (KB-2); the 35 seconds measured from the wrong moment left a run open after its third payment (KA-2) |
| Third (section 7) | One, on the fixes | The other half of KB-1: with no throw counted, a run whose plans cannot be opened was never given up (LA-1). The lease's end moved with a slow transaction (LA-3) |
| Fourth (section 8) | One, on the fixes | Four faults in my fix for LA-1: it counted a try while paid research was off, and while a player's step was running; it counted a try on a run it had just moved; and it went on to paid steps however late the pass was (MA-1 to MA-4) |
| Fifth (section 9) | One, on the fixes and the merge of `main` | One fault left in that block: the paid-calls switch was asked a moment too late (NA-1). One rare false line for a player, pinned and not fixed (NA-2). The merge lost nothing |
| Sixth (section 9) | One, on the fix | Nothing in the code. Five sentences corrected, one test row repaired, and one line of code offered and not taken (OA-2) |
| Seventh (section 9) | One, on the two commits made after the sixth | Nothing. Three notes on two comments' wording and on one test row's tidiness, none taken |

**What stands open, for the founder:** fifteen questions (build record, section 17), each with a default. Two of them
(13 and 15) have the default "close it before the job's switch goes on": both are in the write that counts a try, both
are rare, neither costs money, and one small change with one fresh read closes both.

**The honest limit of this review:** every reading used the tests' store double. Nothing here was run against the
live store, the emulator or Vercel's scheduler, and no reader could say how often a write is lost or late there. The
faults the last three readings found all begin with one store failure at one particular moment: the opening of a
run's plans throwing.

## 2. Who reviewed, and how

The builder was Fable 5.2. Every reader was a fresh session on another model (Opus), which had not seen the code. Each
got a full copy of the commit it read (a whole archive with Linux line endings, so the repo-wide guards could run) and
the letter's section 4 word for word, not a summary of it. Each worked read-only outside its own copy, planted bugs
one at a time inside it, and put every file back byte for byte. Each was asked for findings with a `file:line` and a
proof, and to say wherever the code does more, less or other than the letter.

| Reader | Read | Its questions |
|---|---|---|
| A (`JA-`) | The first build, `50d337a76` | The pass: the letter's items 1, 2 and 5 (the numbers, the lease, the switch, the count line, the scheduler's rules) |
| B (`JB-`) | The same | Items 3, 4 and 6 (waiting is not failing, still allowed in, the wait holds for the job) |
| C (`JC-`) | The same | Items 7 and 8 (three payments at most, the save and its note both lost, the older step) |
| D (`JD-`) | The same | The guard lists, whether each test checks what its title says, the route's one line, the leak scan |
| KA (`KA-`) | The fixes made for the first four, `19fba9f5f` | The tries and the payments: every fix in `advance.js`, `store.js` and `run.js`, and the largest number of payments for one step it could reach |
| KB (`KB-`) | The same | The pass (`job.js`), and whether each new test checks what its title says |
| LA (`LA-`) | The fixes made for the second reading, `7e3df8292` | Every change since the second reading; the five tries under lost and late writes; the order; the lease |
| MA (`MA-`) | The fixes made for the third reading, `535a7fef9` | The job's opening that throws, the lease's end, the count for a run closed meanwhile; whether each fix closes its finding or opens another |
| NA (`NA-`) | The fixes made for the fourth reading, `dd41d7d71`, and the merge of `main`, `b7eebe3bd` | The block after a throw, the pass's one reading of the paid-calls switch, and whether the merge kept every line of both builds in the ten guard files |
| OA (`OA-`) | The fix made for the fifth reading, `f1daa4ddf` | Whether asking the switch before the run is read again closes the fifth reader's cases and opens nothing; whether the written limits and comments are true |
| PA (`PA-`) | The two commits made after the sixth reading, `b6f850395` | Whether the product change is comments only, whether each corrected sentence is true, and whether the repaired test row still proves its title |

A code change that no reader had seen was read again by a fresh reader: the second reading (section 6) read the fixes
made for the first, the third (section 7) the fixes made for the second, the fourth (section 8) the fixes made for the
third, the fifth (section 9) the fixes made for the fourth and the merge of `main`, and the sixth (section 9) the fix
made for the fifth. After the sixth reading only comments and one test row changed; a seventh, short read (section 9)
read those two commits and asked for nothing. After it only the two records were written.

## 3. The first reading: the findings, and what was done

Severity is the reader's own. "Row" means a test that fails when the fault is put back; each was run that way
(section 10).

### Changed in the code

| Finding | What was wrong | What was done |
|---|---|---|
| JC-1 (blocker) | A fourth payment for one read was still possible with no lost settling: a request that stalls between its read and its step, while another request runs the step, fails and counts the third try, then begins the same step (a failed step that left its form where it stood keeps its id). The reader got 4 model calls and 4 reservations for 3 tries, twice. The first build's comment "never four" was false | `advance.js`: the step is handed an id maker for the form as this advance read it (`api/_utils/directionPlans/advance.js:170`); the route's step asks it about the stored session inside the transaction that begins a step, and refuses the late request as in flight. Rows for a stalled screen and a stalled job. The comment is rewritten |
| JB-1 (blocker), JA-1 | A try that ends "paused" was never counted, also when the paid-calls switch is ON. The step answers paused for every fault of the player's ledger too, so such a run was asked every minute until its seventh day, wrote the lease each time, and kept telling its player they could leave. The letter spares the try only "while it is off" | The pass tells the advance when it read the switch as on, and the settling then counts the try (`api/_utils/directionPlans/store.js:309`). Row through the real handler and step: a broken ledger with paid research on is given up at five |
| JA-2, JB-2 | Three runs that never move (the advance throws, or is busy, or the JB-1 case) kept the oldest move for ever, so with "oldest first" they held all three places against every other player's run for up to seven days. An advance that threw spent no try, so such a run was never given up | First fix: the whole order went round by the minute, and a try whose advance threw was counted by one more settling of the run. **Both were overturned by the second reading** (section 6, KB-3 and KB-1). As it stands: two places for the two runs that moved longest ago and the third going round (`api/_utils/directionPlans/job.js:266`); the closings go round whole (`api/_utils/directionPlans/job.js:255`); a throw spends no try. So the second half of this finding (a run whose advance always throws is never given up) is open again, as a written limit and question 9 |
| JA-3, JB-3 | A step refused for the day just before New York midnight, in a request whose run was settled just after it, stamped the wait with the NEW date: the job then skipped the run for that whole day | The wait carries the request's start (`api/_utils/directionPlans/store.js:311`). Rows for the job and for a screen |
| JC-4 | The new count of a failed run skipped the 35 seconds every other try keeps between two counts: a form could be given up after two paid tries in 36 seconds. Three comments said otherwise | A failed run is counted 35 seconds apart from the count before it, and while it is not counted the step is not asked again (`api/_utils/directionPlans/advance.js:240`). Rows; the comments are corrected |
| JA-4 | One lease document with a time far ahead (a hand's edit, a broken clock) stopped the job for good | First fix: a lease that read more than 50 seconds and a 10-second allowance ahead was taken. The second reading found a hole in that (section 6, KB-2). As it stands: the allowance is five minutes and the clock is read inside the transaction (`api/_utils/directionPlans/job.js:99`). Rows |
| JA-9 | A pass already past its five seconds still took the lease, and then did nothing | The five seconds are looked at before the lease (`api/_utils/directionPlans/job.js:310`). Row |
| JB-5, JC-6 | Opening a run's forms moves the run but left the job's count on it; "whatever moves the run takes the count off" was false | Both writes of the opening take the count off. Rows for both |
| JA-5 (in part) | A step that throws inside the advance was logged with its error's message, which can carry an id or a word | The advance prints the error's name and code. Row. The two older files that print a player's id are left (below) |

### Tests only (the code was right)

| Finding | What was missing | What was added |
|---|---|---|
| JD-1 | Flipping the switch also turned two rows red that the switch's comment did not name | Both suites pin the switch off with a mock; the comment says so. Dry run with a control in the build record, section 14 |
| JD-2 | No row proved that steps running side by side keep separate answers (a shared answer passed all 280 rows) | `api/_utils/directionPlans/job.test.js:851` |
| JD-3 | The leak scan's new row checked times on three answers only; a time leaked in a saved plan's answer or on a form read again passed | A row that walks every answer that holds a form (`api/forge/shared-research.invitedPlayers.route.test.js:1263`) |
| JD-5 | "The search's cost is in no answer, cut or not" was true of the raw figure only: after a paid search whose model call fails at no cost, the uncut answer holds it rounded | The comment says "as raw figures"; the rounded figure is in the scan's list; a row makes that answer |
| JD-6, JA-10 | "Has two readers and no other" looked at three named files; a new reader passed | First fix: the row walked every source file under `api/`, `src/`, `scripts/` and `test/`. The second reading slipped eight readers past that (section 6, KB-5). As it stands it walks the whole repository from its root and counts each naming |
| JD-7 | A row compared a value with itself | The settle double keeps the database it was handed, and the row compares that |
| JD-8 | A figure in another form (cents, whole seconds, inside a sentence) passes a value scan | Said in the file, with what stands against it. Not fixable by a value scan |
| JB-6 | No row held the job to "research switched off altogether" | `api/forge/shared-research.run.route.test.js:3508` |
| JB-8 | No row looked at who moved a run stopped for the month when its forms were opened | `api/forge/shared-research.run.route.test.js:3776` |
| JC-5 | Three rules of the new count with no row (a failed run named by its start; its count stamped now; its count naming the step) | Three rows (build record, section 8.2) |
| JC-2 | The pinned "worst case" of FU-2 was not the worst: the 28 seconds are looked at before the save, so the retake can come about 5 seconds after the failed save, not 7 | The row holds three cases (7,001 ms, 5,101 ms and, after the second reading's KA-5, 5,002 ms: the floor is 5,001 ms); the comment and the record are corrected |
| JA-10 | No row failed when the pass's start was taken after the database handle | `api/forge/shared-research.run.route.test.js:3432` |
| JB-9, JC-9, JA-12 | Comments that were false or loose (what counts toward the five; "stored exactly as before"; what `advanced` means; a record cited that was not yet in the commit) | Each corrected; the record is this commit's |

### Left as it is, and named in the stop report

| Finding | What it is | Why it is left |
|---|---|---|
| JB-4 | A run with one form whose step cannot be run is over at the job's third try (the form's own three), never its fifth. Nothing is paid | Two rulings meet. No code without a ruling: pinned by a row, question 7 |
| JC-3 | A narrower fix for FU-2 exists (the settling writes down when a step's failure was not saved) | It adds a stored field to screens' runs and leaves the worst case (a function killed before it settles). The founder's call, question 6 |
| JA-6 | "One count line a pass" does not hold for a pass that throws (it prints its failure instead) or one killed at 30 seconds (it prints nothing) | Said in the build record, section 6 |
| JA-7 | The read is capped at 200 with no order; every open run is a document read each minute, the given-up and waiting ones included | Said in the build record, section 11, with the numbers. The cap is not in the letter; `full` says when it bites |
| JA-8 | Slow allowed-in questions can use up a pass's five seconds | Left. With the order as it stands the players of the two runs that moved longest ago are asked first on every pass. A notice read that never answers still holds the pass until the function ends |
| JA-5 (rest) | Two older files print a player's id when a write of theirs fails | Not this change's files; the letter's rule is the count line. Named as seen outside the task |
| JA-11 | More than the letter: three closings a pass, extra counts, and the count of tries not behind the job's switch | Each is a numbered point in the build record, section 15, and a question where it is the founder's |
| JB-7 | The job cannot ask for a sign-in, and does not look at whether an account is disabled | Not in the letter's list of three; said as a limit in the build record, section 5 |
| JB-10 | A failed read counted by `main`'s code before the deploy is counted once more by the first settling after it | The form is dark: no player's run holds such a count. Said in the build record, section 16 |
| JC-7 | Two runs of a step can share the same starting millisecond | Covered by JC-1's fix for the case the reader ran; the second case was re-run in the second reading (section 6) |
| JC-8 | The older step's real bound: 42 paid reads a day of one form, the run's count at zero | The letter keeps it a written limit; said in the build record, section 9 |
| JD-4 | The build record the guard notes cite was not in the commit | It is now |
| JD-9 | Limits of three guards that were there before this change | Not this change's; named in the build record, section 13 |

## 4. The founder's to rule

The questions are in the build record, section 17, and in the stop report. Those that come from the review: 2 (the
first refusal of a run not yet marked), 6 (FU-2, with the reader's narrower fix), 7 (JB-4), 8 (the order), 9 (a throw
spends no try), 10 (the far-ahead lease), 11 (a step paid on a closed run, for a run's second and third form), 12
(the step that died, then lost reads).

## 5. The first readers' planted bugs

Each reader planted its own bugs in its own copy, against the first build.

| Reader | Planted | Caught | Survived, and what became of each |
|---|---|---|---|
| A | 25 | 21 | P07 (the pass's start taken after the database handle): a row now. P20 (another module reads the gate): the readers' row walks the sources now. P10 (the closings awaited before the advances): not a rule of the letter; left. P21 (an empty wait before each advance): the same behaviour; not a bug |
| B | 21 | 18 | M12 (admission without the research mode): a row now. M19 (the opening not told the job's name): a row now. M20: the same behaviour; not a bug |
| C | 16 | 11 | M4 (the 35 seconds): the code is changed and has rows. M8, M15, M16: a row each. M11 (the uncounted failure asked of the first form only): by the reader's own reading the real step cannot leave another form in that state; left |
| D | 75 | 62, and 1 not counted (the same behaviour) | G17 (a third reader): caught now. R11 (a shared answer): a row now. R1k: the row compares the right value now. L5, L13 (a time in a plan's answer, on a form read again): caught now. L3, L4, L6 (a figure in another form): a value scan's limit, said in the file. G4n, G14, G15, G18: limits of older guards (JD-9) |

Every survivor that became a row, and every fix, was planted again by the build on the final code (section 10).

## 6. The second reading of the fixes

Two fresh readers read commit `19fba9f5f`, the fixes of section 3, each with the letter word for word, the patch, and
the first reading's findings. **They overturned two of my fixes and found a fault that one fix had newly made.**

### What the second reading found

| Finding | What was wrong | What was done |
|---|---|---|
| KB-1 (blocker, against the letter's "spend no try") | My fix for JB-2 settled the run a second time after an advance threw, to count the try. But the advance throws most often because its LAST write, or that write's answer, was lost, and the second settling had lost what the advance knew. By the reader's probes through the real step: a run waiting for the day got a try counted, and five such losses gave it up for good, also the next day; the same with paid research switched off; a counted try whose answer was lost was counted twice in one pass. No payment was made in any of them | **The second settling is taken out.** A throw spends no try, and the pass writes nothing after it. The reader's own suggestion was to repeat the advance's last settling with the same arguments; I took the smaller way, because the pass cannot know those arguments once the advance has thrown without the advance handing them out, and whichever way it is counted the pass cannot tell whether the first settling landed. Five rows through the real step, one for each of the reader's cases that can be made there. What it leaves: a run whose advance throws every time is never given up by the job (question 9) |
| KB-2 | My fix for JA-4 judged the lease by a time read before the transaction, with 10 seconds allowed. With one machine's clock 7 seconds ahead and a transaction that waited, a second pass took a lease that was held, and both advanced three runs. The first build did not have this hole. By the reader's reading the step's own admission still stops a double payment | The clock is read inside the transaction, each time it runs, and the allowance is five minutes (`api/_utils/directionPlans/job.js:99`). Rows for 7 seconds, 10 seconds, four minutes and 4 minutes 58 seconds, and one through a pass |
| KB-3 | The full rotation gave no bound (the place is the minute divided by a length that changes: a contrived case took a healthy run in 0 of 720 passes), and with nothing stuck it made healthy runs wait longer than the first build (at 20 runs, 23 passes against 6) | The reader's own smallest fix: two places for the two runs that moved longest ago, one going round (`api/_utils/directionPlans/job.js:266`). The comments promise no bound, and two KNOWN rows hold what it does not do |
| KA-1 | A request that read an open run and stalled before its step still ran it, and was paid, after the run was closed meanwhile (by the job at seven days, by a stop for the month, by the third try of another request). Never a fourth payment. The first build did the same | The reader's own one line, for a run's first form (`api/_utils/directionPlans/advance.js:173`). Row through the real job and step. **Not closed** for a run's second and third form, which hold no run block: pinned as a KNOWN LIMIT row, question 11 |
| KA-2 (new in the fixes) | My fix for JC-4 measured the 35 seconds between two counts from the moment a count was written. A settling lost once, or late by 1 ms, left the count one behind: after the third payment the run was still open with a count of two, and a new start was refused meanwhile. The first build closed at 70 seconds; the fix at about 105 | The reader's own fix: a failed run's count is stamped with the moment it would have been counted on time (`api/_utils/directionPlans/run.js:231`). A row of five cases: closed at the third paid read, 70 seconds in, each time |
| KB-4, KB-8 | The header and a row said "oldest first" where it was no longer true; a comment said `idle` is always a counted try | Corrected |
| KB-5 | The readers' row let eight new readers through (a file in `tracer/`, one at the root, a `.mts` file, a second use in the run's file, the gate handed on under another name, a folder named `dist` under `src/`, a name built at run time, a test file) while its title said "no other" | The walk covers the whole repository and counts each naming. A test file and a name built at run time stay out of reach, and the title says what it does |
| KA-5 | The pinned FU-2 case of 5,101 ms was the case chosen, not the floor | A third case, 5,002 ms; the comment gives the floor, 5,001 ms |

### Left, and named in the stop report

| Finding | What it is |
|---|---|
| KA-3, KB-6 | With paid research ON and a broken ledger the job asks the step six times, not five: the first refusal of a run not yet marked is not counted. Six is not a ceiling either (a wait for the month overwrites the mark). Nothing is paid. Question 2 |
| KA-4 | An older file on the step's path, `api/_utils/sharedResearch/store.js`, prints the player's id and the error's message when a ledger read fails, and the job now reaches it with nobody watching. Not this change's file; named as seen outside the task |
| KA-6 | A count stamped in the future (another machine's clock) holds the form until 35 seconds after that stamp. It ends by itself |
| KB-7 | A pass cut at its 30 seconds prints no count line |
| KB-9 | A run document that cannot be read as a run stays open and keeps taking a place |

### What the second readers measured that stands

- **Three payments.** KA fuzzed 3,000 runs through the real route, job and step (screens and jobs interleaved, stalls,
  lost settlings, lost notes, the same millisecond, functions killed at 30 seconds): no step of a form was paid more
  than three times, and every run closed in the end. The first build on the same seeds: 19 runs over three.
- **The cost of FU-2**, by KA's table: three reservations of one step at their maximum are $0.136 for a read and
  between $0.80 and $0.87 for any other step; three plans side by side, each fill dying three times, are 9
  reservations, $2.56, which is more than the research line's $2.40 and reaches into the reserve. The outer bound for
  a month is the line and the reserve, $4.30.
- **The flip.** KB set the switch to true: of 5,685 rows, 4 turned red, the ones the switch's comment names.

### The second readers' planted bugs

| Reader | Planted | Caught | Survived |
|---|---|---|---|
| KA | 18 | 18 | none |
| KB | 20 in the pass and the switch, 12 readers, 6 leaks | 20, 4 and 6 | 8 readers (KB-5): caught now, but for the two kinds named above |

### One more thing, found by the builder while fixing KA-2

A step that DIED, then two reads that are lost: the counts come at 40, 75 and 110 seconds, so the run is closed 35
seconds after its third try, where the first build closed it at 75. It is the 35 seconds of JC-4 at work, not a late
settling, and nothing is paid in that time. Pinned by a KNOWN row; question 12.

## 7. The third reading

One fresh reader (`LA-`) read commit `7e3df8292`, the fixes of section 6, with the letter word for word, the patch and
the second readers' reports. Its baseline was 629 rows of 629 green. **It found no fourth payment of a step, and one
fault that my second fix had newly made.**

### What the third reading found

| Finding | What was wrong | What was done |
|---|---|---|
| LA-1 (against the letter's "anything else: your five tries"; no payment) | With the second settling taken out (KB-1), NO throw of an advance spent a try. A run whose forms cannot be opened (the id of its second form already taken) was taken on 30 passes of 30, and its player was told all the while that the run finishes alone | **One throw is counted**, by the advance itself and through its own one settling: the opening of a run's forms, for the job only (`api/_utils/directionPlans/advance.js:209`). A screen's request fails as before. **My first build of this catch had four faults of its own, which the fourth reading found** (section 8): what the code does now is written there. What it leaves: a run whose reads or settlings throw every time is still never given up (question 9) |
| LA-3 (new in the second fixes) | The lease ended 50 seconds after its transaction's own moment. A pass whose lease transaction waited 11 seconds wrote a lease ending 61 seconds after its start, took no run itself (it was past its five seconds), and held the next pass | The lease ends 50 seconds after the pass BEGAN (`api/_utils/directionPlans/job.js:163`). It is still judged by the clock inside the transaction. The reader's own fix was to refuse the lease past five seconds; I took the anchor, which also keeps a late pass from holding anything. Rows for waits of 4, 11 and 25 seconds |
| LA-9 | A run closed by another request while the job's advance stood before its step was counted `busy` | Counted `closed` (`api/_utils/directionPlans/job.js:211`). The count line only. Rows at the pass and through the real route |
| LA-6 | My comment said the closed-run check covers "its form was given up". It covers that only when it also closed the run: a form given up while the run stays open is still stepped once by a stalled request (one more reservation; not a fourth payment; the refusals in the probe were handed in, not produced by the real step) | The comment is corrected, and the case is named with question 11 |
| LA-8 | A comment said two passes "cannot work side by side". The allowance covers one direction of clock skew; a second call on a machine whose clock runs more than about 20 seconds ahead sees the lease as over. Not new | The comment is corrected; question 10 |
| LA-10 | The readers' row cannot see a function that hands on the run view's `finishesAlone`, which is the gate's answer under another name (the reader's one planted bug that survived) | The row's comment says so |

### Left, and named in the stop report

| Finding | What it is |
|---|---|
| LA-2 | With two or more runs that never move and are never given up, healthy runs wait longer than under the full rotation (8 healthy and 2 stuck: 22 passes against 12; the table is in the build record's section 2). The reader's advice was to close LA-1 first, so that such runs leave the queue. Done as far as LA-1 goes; the order is left. Question 8 |
| LA-4 | The store's library runs a transaction's function again when its commit fails with certain codes, also when the commit had landed. A settling then counts one try twice: by the reader's probe a run was given up after three counted passes. Nothing is paid. Older than the job. Pinned by a KNOWN row; question 13 |
| LA-5 | A run that only waits for the day loses tries when its step's begin fails on a store error, which reads as stuck: closed at the third pass, by the form's own three tries. Older; a store error is "anything else". Question 7 |
| LA-7 | Four tries, then a move whose settling is lost, then one more try: given up though it moved. It needs that exact order |

### What the third reader measured that stands

- **Three payments, all 27 orders.** Every order of three tries (a paid read lost, a step that died, a try refused),
  each with settlings on time, the first one six seconds late, the first one lost, and every one after a failure
  lost: 108 runs. Never more than three payments; every run closed; the stamps of any two counts at least 35 seconds
  apart, and no stamp later than its settling. The runs used the read step only.
- **The new stamp is never later than the old.** No run was closed later with `failedRunCountAt` than with the stamp
  it replaced, and some one to eight seconds sooner. One run was given up at 635 seconds where the old stamp gave 670:
  the old one was late, not this one early.
- **The pinned "closed 35 seconds after its third try"** is right, and is one of eight orders, not the only one.
- **A request refused on a closed run** answers 200 busy, and the run reads stopped: no reservation is left held, and
  the next request reads the closed run and takes no step.
- **One wrong lease** 350 seconds ahead held six passes and was then taken; one beyond that was taken at once.
- **For screens, with the job's switch off**, two things changed in the second fixes and nothing else: a failed
  run's count is stamped with the moment it was due, and a stalled request is refused on a run that closed meanwhile.

### The third reader's planted bugs

25 planted in the changed product lines, 25 caught. Seven more in the readers' row: six caught, one survived (LA-10).

## 8. The fourth reading

One fresh reader (`MA-`) read commit `535a7fef9`, the fixes of section 7, with the letter word for word, the patch and
the third reader's report. Its baseline was 640 rows of 640 green. **It found no fourth payment and no leak. It
confirmed two of the three fixes (the lease's end, the count for a run closed meanwhile) and found four faults in the
third, the job's opening that throws.**

### What the fourth reading found

| Finding | What was wrong | What was done |
|---|---|---|
| MA-1 (against the letter's "while it is off … spend no try") | With paid research off and the run not yet marked, an opening that threw was counted. By the reader's probe: five such passes gave the run up, and it stayed given up after the switch was on and the store well again. The switch's own read failing did the same. I had named this corner myself and left it | Before the throw is counted the paid-calls switch is asked (`api/_utils/directionPlans/advance.js:227`; the moment the switch is asked at was moved once more after the fifth reading, section 9). While it is not known to be on, the run is marked as waiting for paid research and no try is spent. The job hands the advance its pass's one reading, so the switch is still read at most once a pass. Rows through the real handler: the switch stopped; the switch unreadable; the switch on |
| MA-2 | A step in flight was asked for at the first read only. A player's own pick could begin between that read and the opening; when the opening then threw, the pass counted a try. It brought back one row of KB-1's table | After a throw the run read again is asked: a step in flight is busy, nothing counted (`api/_utils/directionPlans/advance.js:222`). Row |
| MA-3 | "No try is spent when the opening landed and its answer was lost" was true only when a step then moved. With the forms' steps refused, the pass counted a try on a run the job had just moved | The run read again shows the forms there: when that is this advance's own move it is no try, and when another request did it the pass is busy (`api/_utils/directionPlans/advance.js:225`). Rows |
| MA-4 | After a throw the advance went on to the forms' paid steps however late the pass was. By the reader's probe, with the opening ending 28.5 seconds in, each form reserved and searched, made no model call and was left with a failed step. Before my third fix a throw ended the advance | In the pass whose opening threw, no step is taken: the forms' steps are the next pass's. The row counts no model turn and no reservation in that pass, and three steps in the next. **Not changed:** an opening that SUCCEEDS equally late does the same, for the job and for a screen; that is older, and the step's own check of its time is in the route's file |
| MA-5 | My comment said a run whose settlings throw is taken "until its seven days close it". The closing is itself a settling: by the reader's probe such a run was still open at 90 days. The player's screen reads it as stopped, and their next start closes it | The comment is corrected |
| MA-6 | My words for LA-4's pinned row were wrong twice: it is not "every count a transaction adds to" (a form's own count of tries stayed 1), and "twice" is not the worst (the store's client makes up to five attempts: the job's count went to 2, 3 and 5) | The words are corrected, and the row now also runs the settling four more times: one pass spends all five tries. Not fixed in code; question 13 |
| MA-7 | Two rules of the new code had no row: a throw with no numeric code is counted too, and the log prints a code only when it is a number, with the name cut at 40 characters (three of the reader's planted bugs survived) | One row of three cases |
| MA-8 | "So a throw is a fault of the store or of the run's documents" was too strong: an opening that loses to other requests on every attempt throws too | The comment says so |

### What the fourth reader measured that stands

- **For a screen's request nothing changes.** With the opening throwing: 500, `server_error`, the route's own line in
  the log, the whole store unchanged.
- **The lease.** Waits of 4, 11, 25 and 29 seconds all end 50 seconds after the pass began. A second call one second
  after a late lease was held each time. At the writer's last millisecond a reader 20 seconds ahead is held and one
  21 seconds ahead takes it, whatever the wait (before, the margin was 20 seconds plus the wait: a small loss).
- **The count.** Every run lands in exactly one count; `closed` is given only for a run that is not open.
- **Runs the job can still never give up:** one whose reads throw every time; one whose settlings throw every time
  (also not closed at seven days); one that reads busy every time (a last step marked running with a start in the
  future: a broken clock or a hand's edit; closed at seven days). Two of these can still hold the two first places of
  the order (LA-2).

### The fourth reader's planted bugs

25 planted, 22 caught. The three that survived (MA-7) are caught by the new row.

## 9. The fifth and sixth readings, and the seventh read

One fresh reader (`NA-`) read commit `dd41d7d71` (the fixes of section 8) and the merge of `main` (`b7eebe3bd`), with
the letter word for word, the patch, the patch of the ten guard files the merge resolved, and the fourth reader's
report. Its baseline: 654 rows of 654 of the job's tests green, and 318 of 318 of the merge's seven guard test files.
**It found no blocker, no extra payment and no leak, and it would keep the catch. The merge lost nothing.** It found
one fault left in the block after a throw, one rare false line for a player, and tests and comments that did not hold
the new code.

### What the fifth reading found

| Finding | What was wrong | What was done |
|---|---|---|
| NA-1 (should fix) | After the job's opening throws, the run was read again and THEN the paid-calls switch was asked. Whatever landed while the switch was being read was not seen. By the reader's probes: the job's own opening landing then gave `advanced` with a counted try on the opened run; a screen's opening gave a counted try; a step beginning gave a counted try (MA-2 again); and with the switch unreadable, a healthy run with three open plans was marked as waiting for paid research | **Fixed, with the reader's own two lines**, which it had run against these cases and 648 rows: the switch is asked right after the throw, before the run is read again (`api/_utils/directionPlans/advance.js:215`). It costs one read of the switch when the run then turns out busy or moved. Five rows, each with the move landing while the switch is read. What stays is the gap between that read and the settling's own write; the header now says "anything that lands", not only the opening |
| NA-2 (should fix, rare) | A mark of waiting for paid research is taken off by a move only. By the reader's probe: one pass with the switch unreadable and the opening throwing, then the switch on and the opening still throwing: the tries go 1 to 5, the run is given up with the mark still on it, and on day 6 its player still reads the "research is paused" line. Before the catch that run showed no line. An older relative, by reading: a mark written while the switch really was off stays the same way | **Not changed; pinned by a row and written as a limit** (`api/forge/shared-research.run.route.test.js:4221`). Taking the mark off is the settling's work, in `store.js`, which the first three readings read and the last three fixes did not touch. Nothing is paid, and the player's own press takes it off. Build record, question 15: close it with question 13, in one change of the settling, before the job's switch goes on |
| NA-3 (note) | Tests that did not hold the new code: the default of `paidIsOn` (answering yes: every row passed); the two halves of "this advance's own move" (who moved it, and when: each could be dropped alone); and an ordinary opening counted as a move | The first two had rows in the commit after the one the reader was given (`7a3269de8`). The third has a row now: `api/forge/shared-research.run.route.test.js:4237`. Each was planted again on the final code (section 10) |
| NA-4 (note) | Comments that no longer fitted: when the pass reads the switch; what `busy` and `idle` count after a throw; "no step in this pass" where "in this advance" is meant (the pass's other runs still take their steps); and the older weakness of a late opening that succeeds was not named in the header | Corrected, and the weakness is named in the header as a limit |

### What the fifth reader measured that stands

- **The switch is read at most once a pass**, shared by every advance that asks, and not at all when nobody asks. An
  eager read failed 10 rows and a repeated read 4. A screen never reaches it. The pass's reading cannot reject: a
  failure answers "not known to be on".
- **For a screen's request nothing changed.** The same probe (the opening throwing) on this `advance.js`, on the one
  before the fix, and on `main`'s gave the same: 500, `server_error`, the whole store unchanged, one log line (the
  route's own), no read of the switch.
- **No paid step after a throw, on any path of that advance.**
- **Cases it ran through the real handler:** the second read throwing (`failed`, the run unchanged); the settling
  throwing on five passes (`failed` each time, no try); the run stopped for the month by this very opening with its
  answer lost (`advanced`, closed, no try); the player's first session abandoned meanwhile, or their own pick finished
  meanwhile (busy, no try, the next pass closes the run); a run with one form (a counted try with the switch on,
  nothing paid, the next pass opens it); the player's own pick run and failed meanwhile (one counted try, the next
  pass opens three).
- **A run cannot stay in the branch that returns without settling:** its second read then stands in the store, so the
  next pass no longer reaches the opening. A run that is over but not yet closed stays open one pass longer.
- **What the mark does on a later pass:** a marked run beside an unmarked one, with the switch off or unreadable,
  gives `waiting: 2` and no lease, where both would otherwise have been tried and ended waiting. That is the letter's
  "advance nothing". A short failure of the switch costs one minute.
- **The older weakness is still there** (not this change's): an opening that SUCCEEDS 28.5 seconds into a pass is
  followed by 3 reservations, 3 searches, no model call and one failed step on each of the three plans.
- **The merge.** Every line of both builds is in each of the ten files once. By the reader's own script: 52 schedules,
  no duplicates; 58 listed handlers, no duplicates; every scheduled path listed as scheduled and none listed that is
  not; `docs/BUILD_RULES.md` says 52/100. What `main` changed under the code the job's step runs through, by reading:
  the form's market file gained an option that is off unless asked, the idea-events model gained two kinds the run
  does not use, and the ledger changed in a test only.
- **The "not changed" list holds:** the route's file against `main` is the one line 1236; no examined file differs.

### The fifth reader's planted bugs

34 planted, one at a time: 24 caught, 10 not.

- Caught: all 6 in `job.js`, all 4 in the merge's guard files (a second copy of this job's schedule in place of the
  plan check's is caught by the census of handlers, not by the counts), and 14 of 24 in `advance.js`.
- Of the 10 not caught, seven are caught now. Four were already caught by rows of the commit after the one the reader
  was given (the default of `paidIsOn`; who made the move; when it was made; `paidOn` not used). Three have rows since
  (a reading that is not a plain yes taken as on; an ordinary opening not taken as a move; the return for a run no
  longer to be opened taken only for a run that takes steps). The build planted all seven again on the final code
  (section 10).
- Three are left without a row, each by the reader's own reading the same behaviour or nearly so: the test that the
  run is open dropped from the check for a step in flight (the next line answers busy, and the pass says `closed`
  either way); that check made on the run's first session only (the next line catches forms that were opened; only
  the count line could differ, `advanced` for `busy`); and the month's close not taken as a move (the run is already
  closed, so the settling writes nothing).

### The sixth reading: the fifth's fix, read once more

One fresh reader (`OA-`) read commit `f1daa4ddf`: the fix for NA-1, its rows and the corrected comments. Its baseline
was 662 rows of 662 green. **It found no blocker. The fix closes NA-1 as the fifth reader's table states it, and opens
nothing: no new try, no new mark, no step after a throw, the switch still read at most once a pass, and nothing
changed for a screen's request.** It would keep the two lines. What it asked for is words, and it offered one line
of code that this build did not take.

| Finding | What it is | What was done |
|---|---|---|
| OA-1 (should fix: the comment; rare) | The limit written for a move that lands between the run's second read and the settling said "the next move takes the count and the mark off". When that false try is the FIFTH, the job makes no next move. By the reader's probe: a run with four counted tries, the switch on, the opening throwing, and the player's own pick on the older form's screen landing in that moment: `idle`, five tries, and `gaveUp` on every later pass it ran (to minute 60). When that pick ended the run, the finished run stays open in the store until its week ends. No money. It needs four counted tries, a fifth throw, and the older screen's step, which no screen sends today, in that short moment. When forms are opened in the moment, the comment was right | The comment is corrected, and it is a written limit (build record, section 4). The reader's code fix (hand the settling what the second read saw) is not taken |
| OA-2 (should fix, rare; left on purpose) | NA-2 has a one-line fix: where the job counts its try, take an old mark of waiting for paid research off. The reader ran it as a planted change: of 662 rows only the KNOWN row for NA-2 fails, as it should. A marked run is advanced only when the pass read the switch as on, so taking the mark off there is truthful | **Not taken in this build.** It is a change to the settling, made after the last reading; every code change of this build has been read by a fresh reader after it, and this one would not be. Build record, question 15: take it together with question 13, in one change of the settling with one fresh read, before the job's switch goes on |
| OA-3 (note) | Four sentences that were not true or not exact: a mark is taken off "by a move only" (also by another wait written over it, and by the close); "the switch is read only when a run to advance is marked so" (also when an opening threw); "no step is taken in this pass" (in this advance); "the next pass closes it" (the next pass that takes it) | Corrected |
| OA-4 (note) | One existing row ran close to its five seconds (4.3 seconds in the reader's baseline, and it failed once without an assertion while a planted bug ran) | The row waits by the real clock now and has twenty seconds. The reader had seen the edge of a real fault: the full suite on Linux showed that row red (build record, section 14) |

**What the sixth reader measured that stands**

- All five rows "while the switch is being read" fail when the old order is put back, and when the two reads are made
  side by side.
- **What is left between the run's second read and the settling**, each case placed in that moment by the reader:
  the job's own opening landing late with the switch on (`advanced`, one try left on the run); the same with the
  switch unreadable (the "paused" line on three open plans); a screen's opening with the switch on (`idle`, one try);
  the same with the switch unreadable (`waiting`, the "paused" line); a player's own pick that ends the run
  (`closed`, one try on a closed run); a player's own pick that begins or lands unfinished (`idle`, one try, and
  OA-1 when it is the fifth). In the four opening cases the pass two minutes later cleared everything. No case costs
  money.
- **NA-2, measured:** the line is still shown on day 6. From seven days after the last move the player reads the
  week's line instead, and the next pass closes the run and takes the mark off. The five tries keep the job from the
  run, not the mark. Once the run is given up, the pass reads the switch no more for it. A player's press takes the
  mark and the count off if the opening then works; if it still throws, the player gets an error and the line stays.
  The same mark can stay on a run that is stuck for another reason (a step that cannot be run): the settling is the
  same.
- **When the switch's reading fails outright** (which the job's own never does: a failure answers "not known to be
  on"), the advance throws and the run is unchanged; it now throws also when the run had moved meanwhile.
- **The header's third limit is right**, by reading the route's file: the form's step reserves, then searches, and
  only then looks at its time.

**The sixth reader's planted bugs.** 15, one at a time, all caught, the fifth reader's survivors among them. One
more was the OA-2 line itself, which only the KNOWN row for NA-2 answers, as it should.

**After the sixth reading no code changed.** The two commits after it (`7fd5fc992` and `b6f850395`) change comments
in `advance.js` and `job.js`, and one test row: its time limit and how it waits. With comments stripped, the code of
`advance.js`, `job.js` and `store.js` is the same as in the commit the sixth reader read; the same comparison against
the commit before the fix says "differs", as it must.

### The seventh read: the two commits made after the sixth reading

After the sixth reading two commits were made (`7fd5fc992` and `b6f850395`): corrected comments in `advance.js` and
`job.js`, and one test row, how it waits and its time limit
(`api/forge/shared-research.run.route.test.js:4560`). The
letter asks for a second reader for any fix that changes code a reviewer did not see, so one fresh reader (PA) read
exactly those two commits, on a full copy of `b6f850395`. Its baseline: 661 of 661 rows on the run's route test and
the folder `api/_utils/directionPlans`.

**No blocker and nothing to fix. Three notes, none taken.** Each would be one more commit that no reader has read,
and none changes what the program does or what a test proves. They can be taken with the small change of questions 13
and 15, if the founder rules for it.

| Id | What | Why it is left |
|---|---|---|
| PA-1 (note) | When the row's first case fails at its waiting check, its stalled request is left running, and it turns the second case red too. Proved by cutting the first case's wait to two seconds: both cases fail, the second with four model turns where two are expected. It cannot make a wrong pass, because the count must be exactly two. The reader's fix, which it tried: a try/finally that lets the held step go | It matters only once the first case is already red |
| PA-2 (note) | `advance.js`'s KNOWN LIMIT (1) says "when that false try is the FIFTH" after a list of three events, and only one of them (a step beginning: the player's own pick) can lead there. An opening that lands in that moment takes the old count off first. The result the sentence describes is right | A comment: true, and less exact than it could be |
| PA-3 (note) | The row's last comment says the default five seconds "are too few". On the reader's machine both cases still pass without the longer limit, at about 4.06 seconds each. Five seconds leave too little room, and the longer limit is right | A comment's wording |

**What the seventh reader proved that stands**

- **The product change is comments only.** It read both versions of `advance.js` and `job.js` with a parser of its
  own, comments dropped, and compared every token: 1,389 against 1,389 and 1,810 against 1,810, all the same. The
  patch applied backwards gives the sixth reader's files byte for byte, and the two whole copies differ in those
  three files and in nothing else.
- **Every changed comment sentence is true to the code**, apart from the two notes on wording.
- **The row proves its title and cannot pass wrongly.** With its end condition made always true, with its wait taken
  out, and with its end condition made always false, both cases fail; the last at about twelve seconds, loudly, with
  no hang. With the check that refuses a step on a closed run taken out, the first case fails and the second passes,
  as it should. With the held step's four seconds set to none
  (`api/_utils/directionPlans/advance.js:110`), two rows of `rules.test.js`
  fail; this row passes, and it does not claim to test the hold.
- **No other row waits by a count of ticks for something that takes real time.** It named one older row of
  `rules.test.js` (a hold of 100 ms against holders of 80 ms) that leans on real timers with 20 ms of room: an older
  thing with another cause, not touched by this change.

**Its planted bugs and probes.** 8, one at a time: five planted bugs, all caught; one probe (the first case's wait cut
short) that showed PA-1; one (the row's twenty-second limit taken out) that survives on its machine, which is PA-3;
and its own fix for PA-1, tried.

**After the seventh read** only these two records were written. No code, comment or test changed.

## 10. The battery on the final code

Every fix of sections 3 to 9, and every reader's surviving bug that became a row, was planted again by the build on
the final commit, `b6f850395`: **208 bugs, one at a time, in WSL. 206 caught, 2 not caught, none crashed.** The two
not caught change nothing (build record, section 12, which also has the table by file).

The readers' own planted bugs, each in its own copy of the commit it read: 137 in the first reading, 56 in the
second, 32 in the third, 25 in the fourth, 34 in the fifth, 15 in the sixth and 8 in the seventh read; 307 in all. What became of each one
that survived is in the section of its reading.

## 11. Not checked by anybody

- The live store, the emulator, Vercel's scheduler (a call that comes late, twice, or is killed), and real timing: how
  often a stall long enough for JC-1 happens.
- Whether each fault of the ledger behind JB-1 can happen in production.
- `main` itself was not run by the readers; what they say of it is from the patch.
- The six raw figures in the answers of the older actions (frame, step, card, adopt, question): read, not logged.
- How often the opening of a run's plans throws, or a write lands late, on the live store. In the fourth, fifth and
  sixth readings every throw and every late write came from a wrapper round the tests' store double.
- That the store's library runs a transaction again up to five times after a commit that landed (MA-6): read in its
  code by two readers and imitated, not produced by the library.
- `main`'s other new code that the merge brought in (the plan check, trade sizing, the setup lab, the plan page),
  beyond what the job's step runs through.
- The readers ran no full suite, no lint gate, no build and nothing on Linux. The build ran the suite and the gate in
  WSL (build record, section 14); the suite's first run there found one of the build's own test rows red on Linux,
  which no reader on Windows could have seen.
- The seventh reader ran on Windows only, and did not run the sixth reader's probes again.
- The commits that hold these two records were read by no reader. They hold no code.

## 12. The follow-up of 24 Dec 2026: one fresh reading

The plan thread's page of 24 Dec 2026 asked for "one fresh reviewer on Sonnet 5.6, on a snapshot, with a file list
(no folder-wide compare, search or copy over `scripts/experiments`, and no file whose name holds "cases.",
"answer_key" or "KEY_SOURCES")". What the follow-up built is in the build record, section 19.

**Verdict.** No blocker. Six findings (prefix QA-): one for the founder's ruling, four notes taken in comments and
two rows, one note outside the change. No product code was changed for any of them.

### Who read, and how

One reader, Claude Sonnet 5.6, fresh (it wrote none of the code and made none of the earlier readings). It read
commit `4ecd92632` against main `7d0791646`: nine files, a patch of 649 lines. Its snapshot was a plain copy of that
commit made **without** `scripts/experiments`. Its brief carried the letter's section 3 word for word, the file
list (the nine changed files, and named files it could read to judge them), nine questions, and the rule above in
the founder's words. Its baseline with nothing planted: 9 files, 932 of 932 rows; the same after it put everything
back.

**Its commands, checked.** VERIFIED from the reader's own transcript, listed by the shape of every call and not by
its account: 15 searches, each on one named folder (`api/_utils/directionPlans`, `api/_utils/sharedResearch`,
`api/_utils/playerSpend`) or on one file; no search at a tree's root; no recursive shell command; nothing under
`scripts/experiments` and no exam-named file. The scan reads the commands' text: a search written inside a script
it ran would show only as that script's text; its one script (the planting script) holds no directory listing, search or
copy of a folder.
One thing outside its list: it compared the six examined files and the route's file with main's copy, byte for
byte and by name, to prove them untouched. They are not exam files, and it did not read them.

### What it found, and what was done

| Id | Severity | Finding | Done |
| --- | --- | --- | --- |
| QA-1 | SHOULD FIX, the founder's call on scope | Five other lines of `api/_utils/sharedResearch/store.js` still print an error's message (no player id in the line). A store's message can carry the ledger's path, which is the player's id. | **Not changed.** The letter named the lines that print a player's id, and "Nothing else". Put to the founder (build record, 19.9, item 4). |
| QA-2 | NOTE | No row said that only a counted try takes the mark off: a version that also took it off when the same settling ran again passed all 932 rows (its planted bug M10). | **Row added** (`api/forge/shared-research.run.route.test.js:3799`). M10 planted again on the final code: caught by that row, 1 red of 678. |
| QA-3 | NOTE | "A settling that finds its own pass on the block adds nothing" is true, but a move takes the pass off: a screen's move between the commit and the second run lets the second run count one, on a run that has just moved. Small, and as before the follow-up. | **Said in the code** (`api/_utils/directionPlans/store.js:304`) **and pinned as known** (`api/forge/shared-research.run.route.test.js:3815`). |
| QA-4 | NOTE | "Up to ten times, not six" leaves waits for the day out: a wait for the day is not counted and is written over the mark, so a run can be asked more than ten times. Bounded by the run's seven days; nothing is paid. | **Comment corrected** (`api/_utils/directionPlans/job.js:72`). VERIFIED by the builder by reading, and by the existing case "a try that waits for the day is not counted: the day is written over the mark". |
| QA-5 | NOTE | The header said the mark is "no longer true" when a counted try takes it off. The code knows only what the switch says: the mark is also written when the player's own ledger cannot be read. | **Comment corrected** (`api/_utils/directionPlans/store.js:310`). |
| QA-6 | NOTE, outside the change | The ledger's own lines in `api/_utils/playerSpend/store.js` and `api/_utils/playerSpend/refusals.js` print the player's id; two in the second print an error's message. The builder's account had not named the second file. | **Not changed.** Put to the founder (build record, 19.9, item 5). |

**It corrected the builder twice.** The builder's brief said 14 rows fail under main's code; the reader got 16, and
so did the builder's own run on Linux afterwards (the 14 was counted before the second commit added two rows). And
the builder's reason for leaving `api/_utils/playerSpend/store.js` ("pinned with the player's id by its own tests")
holds for the refusal line only; the build record now says so.

### What it measured that stands

- Question 13: one pass counts once when the settling is run again after a commit that landed (rows for one and
  four more runs), and after a commit that did not land the second run reads the old block and counts once (its
  reading). It could build no order in which a try that should count is dropped. The settling at the top of an
  advance and the closing settling never count, so handing them no pass is harmless. A screen's request, or the
  job's switch off, changes nothing.
- Question 15: the line is the sixth reader's, in the place it named. It found no paid step, no run the job never
  leaves or leaves too early, no loop, and no new untrue sentence shown to a player.
- The helper's change to one millisecond between tries is honest: real passes have distinct starts.
- The seventh reader's three notes are taken. It planted a failure in the stalled row's first case: that case
  failed and the second passed. It notes that the row's first wait (for the held step to be reached) sits outside
  the try/finally; a stall there holds nothing.
- The log lines: session and step remain in each line, and the session's document holds its player.
- The stale comment's figures are true (its own tally on Windows: 112, 77, 14, 14, 7).
- `api/forge/shared-research.js` and the six examined files are byte for byte main's.

### Its planted bugs

20, one at a time, against the five test paths: **19 caught, 1 survived** (M10, above: now caught). They covered
the pass check, the handed pass, the written pass, the mark (never, always, by any idle try), the two fields'
removal, the three log lines (the id, the message, the code, the cut of the name), and the job's settlings counting
with no idle try.

### Read by nobody

The commit made after this reading (`158a7d75a`: two rows and three comments) was not read by a reviewer. VERIFIED
by the builder: its two product files differ from the read commit in comment lines only (0 other changed lines),
and the planted bug it answers is caught.

### Not checked by the reader

Linux, the full suite, the lint gate, a build, the rules suite (the builder ran the first three: build record,
19.8). A real store or emulator, and the store library's real behaviour when it runs a transaction again. The
builder's 33 planted bugs. The whole build record, and this record beyond the seventh reader's notes.
