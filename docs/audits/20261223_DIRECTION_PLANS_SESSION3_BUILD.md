# Plans from a direction (server), session 3: the job that finishes a run after the app closes. Build record

Dec 23 to 24, 2026. Branch `claude/direction-plans-job`, cut from `main` at `260ed463739f723cc74313138efc712f901a3c5c`, the
merge of pull request 1227 (the follow-up). The merged flag was read on GitHub before any work
(`gh api repos/fashraf94/TradeSeven/pulls/1227`: merged, into `main`, merge commit `260ed4637`), and `origin/main` stood
on that commit when the branch was cut. **`main` then moved**: pull requests 1228 (the setup lab), 1229 (the plan
check's job), 1230 (the plan page) and 1231 (trade sizing) merged, to `3567ce1893868706e4df72032476c7a4c4b4a983`. This
branch merged that `main` in (`b7eebe3bd`), as the go's section 5 orders for whichever job merges second, and every
final check ran on the merged tree (section 13 says what the merge did). The code this record describes is
`b6f850395bf929b4a361fecdd8853fca7404f509`; the commits after it add the records only. Draft pull request on Hold:
fashraf94/TradeSeven#1234. Nothing is merged, deployed or switched on. No request went to the live site or a preview;
no model, search or vendor call was made outside tests with fakes; the live database was neither read nor written; $0.

The letter this build answers: the page "Plans from a direction (server): the follow-up is accepted, and the go for
session 3 (the job)" (the plan thread, Dec 23, 2026, 7:47 PM CT). Its section 4 is the whole scope: eight items and one
test-only addition. Everything stays dark: the job's own switch ships off, and the form is behind
`SHARED_RESEARCH_FORM_MODE` as before.

Every claim below is marked VERIFIED (read in the code at the line given, or run) or ASSUMED (not checked, with why).
The review is its own record: `docs/audits/20261223_DIRECTION_PLANS_SESSION3_REVIEW.md`. Six fresh readings of the code by ten readers on another model: four readers on the first build, two on the fixes, then one after each further round of fixes. The sixth read the final code and asked for words only. A seventh, short read by an eleventh reader then read the two commits made for those words (comments and one test row) and found nothing to fix. Each of the first
five found real faults; what they found is in the code described here, and sections 2, 4 and 8 and the review record say
which of my own sentences and fixes were wrong.

## 1. What was built, by the letter's item

| Item | What it asked | What is built | Evidence |
|---|---|---|---|
| 1 | A pass every minute, all day. One query on `run.open`. Stalled at two minutes. Three runs a pass, side by side. No new run after five seconds of the pass. A lease of 50 seconds. Closed at seven days. The step exported from the route's file, nothing else there changed. The function's limit 30 seconds | Built, each number as written | Section 2. VERIFIED |
| 2 | One switch, off. `finishesAlone` true only with it on. With it off the job reads nothing and answers at once | Built. One thing beyond the letter: with the switch on, `finishesAlone` is false for a run the job has given up (question 1) | Section 3. VERIFIED |
| 3 | Waiting is not failing: `day` skipped with no try until the New York date changes; `paused`: the paid-calls switch read once a pass, nothing advanced and no try spent while it is off; anything else: five tries | Built. Two cases the letter's words leave open are put as questions 2 and 7 | Section 4. VERIFIED |
| 4 | Before each advance the job asks what the route asks: the form's switch, the invited list, the notice. A player taken off the list gets no more paid steps. A test plants it | Built; the test plants it at the pass and at the handler | Section 5. VERIFIED |
| 5 | One count line a pass, with no player id and nothing a player typed | Built: the six counts of the letter, and five more so that every open run is in exactly one count (question 4) | Section 6. VERIFIED |
| 6 | The wait holds for the job too; a test goes through the real step | Built: the job has no step of its own, and a row goes through the real step | Section 7. VERIFIED |
| 7 | Three tries, three payments at most (FX-5); the save and its note both lost (FU-2). Not to be forced | FX-5: FIXED, in the run's own three files; two holes the first review found in the fix are closed, and two the second reading found (one of them closed for a run's first form only). FU-2: NOT fixed, pinned with a row; the worst case is in section 8.4 | Section 8. VERIFIED |
| 8 | The older screen's own step (FX-6) stays a written limit; say whether the Plans tab's client can reach it | Unchanged. The Plans tab's client cannot reach it, and no screen in the client sends it today | Section 9. VERIFIED |
| Also | The leak scan's planted figures, only as a test-only change | Done, test only: one file | Section 10. VERIFIED |

## 2. The job (item 1)

The handler is `api/cron/direction-plans-job.js:30`; the pass is
`api/_utils/directionPlans/job.js:275`.

One pass, in order:

1. **The scheduler's secret**, through `api/_utils/cronSecretAuth.js` and nothing else, with no step before it
   (`api/cron/direction-plans-job.js:31`; BUILD_RULES section 6).
2. **The switch** (`api/cron/direction-plans-job.js:34`). Off: the answer
   is `{ skipped: true }` and nothing else happens. The moment the pass started, `t0`, is taken on the next line, before
   the database handle (`api/cron/direction-plans-job.js:36`): every deadline of every step counts
   from it. Row: `api/forge/shared-research.run.route.test.js:3432`.
3. **One query**: research sessions where `run.open == true`, at most 200
   (`api/_utils/directionPlans/job.js:277`). Only a run's first session
   holds that field, so the answer is one document for each open run. The field is a single-field equality, which the
   store indexes by itself: no index is deployed, and `firestore.indexes.json` has no override for the collection.
   (ASSUMED for the live store, not run there. The same field is already asked for, with the player's id beside it,
   where a run is started, `api/_utils/directionPlans/store.js:148`, and by the tab's read.)
4. **Each run's turn**, from its stored block and the time alone
   (`api/_utils/directionPlans/job.js:136`), in this order: closed when nothing
   moved it for seven days; left alone when something moved it less than two minutes ago; left alone when the job has
   given it up; skipped when it waits for the day and the New York date has not changed; advanced otherwise.
5. **Paid research** (section 4).
6. With nothing to close and nothing to advance the pass ends here. It has made one query and written nothing.
7. **The five seconds, a first time.** A pass that gets here with its five seconds already gone (a slow read) would
   take no run, so it takes no lease either and ends (`api/_utils/directionPlans/job.js:310`). Row:
   `api/_utils/directionPlans/job.test.js:424`.
8. **The lease**: one document, `directionPlansJob/lease`, taken in a transaction until 50 seconds after the pass
   began (`api/_utils/directionPlans/job.js:155`). It holds two times and nothing
   of a player. A pass that finds it held does nothing more. It is not given back: a pass comes every 60 seconds and a
   function lives 30, so a held lease always means a pass that is still inside its function or has just ended. A lease
   that reads further ahead than a pass could have written it (50 seconds, and five minutes allowed for two machines'
   clocks) is nobody's and is taken, so a bad document cannot stop the job for good
   (`api/_utils/directionPlans/job.js:99`; the first review's JA-4). My
   first fix of JA-4 allowed 10 seconds and judged the lease by a time read BEFORE the transaction. The second
   reading showed what that let through (KB-2): with one machine's clock 7 seconds ahead, a pass whose transaction
   waited took a lease another pass had just written, and both advanced three runs. Now the clock is read inside the
   transaction, each time it runs, and the allowance is minutes. The price: a wrong lease that reads less than five
   minutes and 50 seconds ahead stops the job for that long, once (question 10). Rows:
   `api/_utils/directionPlans/job.test.js:481`,
   `api/_utils/directionPlans/job.test.js:528`.
   That second fix had a fault of its own, which the third reading found (LA-3): the lease ended 50 seconds after the
   transaction's own moment, so a pass whose lease transaction waited more than ten seconds held the lease past the
   start of the next pass, though it was past its own five seconds and took no run. The lease now ends 50 seconds
   after the PASS began (the function lives 30 seconds from its start, so that covers its whole life), and is still
   judged by the clock inside the transaction. Row:
   `api/_utils/directionPlans/job.test.js:548`.
   What the lease does not promise (LA-8, not new): it compares its end with the reader's own clock, so a second call
   made while a pass still works, on a machine whose clock runs more than about 20 seconds ahead, sees the lease as
   over. The five minutes of allowance cover the other direction only.
9. **The closings**: at most three runs past their seven days, one after another, by the same settling a screen's
   advance ends with, and no step. The allowed-in question is not asked for a closing: it takes no step and costs the
   player nothing.
10. **The advances**: at most three, side by side. Before each one the allowed-in question (section 5). No run is taken
    once five seconds of the pass have gone, and the five seconds are looked at again after the allowed-in question,
    which can take a read.
11. **One count line** (section 6), and the same counts as the answer.

**The order runs are taken in.** The letter names none. This was built three times.

1. The first build took the three runs that moved longest ago, on every pass. The first review showed what that costs
   (JA-2, JB-2): a run that never moves keeps the oldest move for ever, so three such runs held all three places
   against every other player's run for up to seven days.
2. The first fix began the whole list at a place that moves on by one each pass and goes round. The second reading
   showed two things about it (KB-3). It promises nothing: the place is the minute's number divided by the length of
   the list, and the length changes, so a run can be passed over pass after pass (the reader built a case where a
   healthy run was taken in 0 of 720 passes; the case is contrived). And with nothing stuck it makes healthy runs wait
   longer than the first build did: at 20 runs the worst wait was 23 passes against 6.
3. What is built now is the second reader's own smallest fix: **two places go to the two runs that moved longest ago,
   and the third goes round among the others** (`api/_utils/directionPlans/job.js:266`,
   `api/_utils/directionPlans/job.js:85`, with
   `api/_utils/directionPlans/job.js:321`). The closings go round whole, as before
   (`api/_utils/directionPlans/job.js:255`).

**What this order does not promise, and the rows say so.** Two runs that never move hold the two first places on every
pass, and every other run shares the one place that goes round
(`api/_utils/directionPlans/job.test.js:285`).
And there is still no bound on how long one run waits when the number of waiting runs changes between passes
(`api/_utils/directionPlans/job.test.js:300`).
A run whose tries move nothing is given up at the job's five tries, and that frees its place. So is a run whose forms
cannot be opened (section 4). A run whose reads or settlings THROW every time is not given up (section 4, question 9),
so two such runs would hold the two first places until a screen moves them or their seven days run out, with every
other run sharing the third place.

**What the third reading measured about this order (LA-2).** A model of 2,000 passes over the real ordering code,
with healthy runs (advanced, then fresh for two minutes) and stuck runs that never move and are never given up. The
worst wait of a healthy run, in passes:

| Healthy / stuck | As built | All three places go round (the first fix) | Oldest first (the first build) |
|---|---|---|---|
| 8 / 0 | 3 | 5 | 3 |
| 20 / 0 | 9 | 30 | 7 |
| 8 / 2 | 22 | 12 | 8 |
| 12 / 2 | 41 | 25 | 12 |
| 8 / 3 | 82 | 22 | never taken |
| 12 / 3 | 177 | 33 | never taken |

With nothing stuck the order as built is better than the first fix. With two or more runs stuck for good it is worse,
and with two stuck the job does about a third of its work. Such runs are the ones named above: after the third
reading's LA-1 the only runs the job can never give up are those whose reads or settlings throw every time. The order
is left as built, and this table is in question 8. Other rows:
`api/_utils/directionPlans/job.test.js:233`,
`api/_utils/directionPlans/job.test.js:745`.
This is my choice, not the letter's (question 8).

The numbers, each a named constant with a row that fails when it changes:

| The letter | The constant | Where |
|---|---|---|
| A pass every minute, all day | `"schedule": "* * * * *"` | `vercel.json:249` |
| Stalled at two minutes | `JOB_STALLED_MS` | `api/_utils/directionPlans/job.js:81` |
| Three runs a pass | `JOB_RUNS_A_PASS` | `api/_utils/directionPlans/job.js:83` |
| No new run after five seconds | `JOB_TAKE_BY_MS` | `api/_utils/directionPlans/job.js:89` |
| A lease of 50 seconds | `JOB_LEASE_MS` | `api/_utils/directionPlans/job.js:91` |
| Closed at seven days | `RUN_IDLE_MS` (session 1's, unchanged) | `api/_utils/directionPlans/job.js:139` |
| The function's limit, 30 seconds | `config.maxDuration` | `api/cron/direction-plans-job.js:28` |

The rows: `api/_utils/directionPlans/job.test.js:103`,
`api/_utils/directionPlans/job.test.js:110`, and the handler's limit
against the route's own in `api/cron/direction-plans-job.dark.test.js:42`. VERIFIED.

**The step.** The job has no step of its own. It hands the run's advance the route's own form step, wrapped the way
the route's own advance wraps it (`api/cron/direction-plans-job.js:43`,
`api/_utils/directionPlans/job.js:189`), and calls the same
advance with the job's name on it
(`api/_utils/directionPlans/job.js:207`). Steps that
run side by side each keep their own answer
(`api/_utils/directionPlans/job.test.js:851`).

**The route's file.** One line changed, and nothing else: `api/forge/shared-research.js:1236`
gained the word `export`. `git diff origin/main b6f850395 -- api/forge/shared-research.js`: 1 insertion, 1 deletion,
at line 1236. `main` did not change this file between the branch point and the merge (the plan page's read, which the
go's section 5 expected in it, is not in it yet). VERIFIED.

**How fast the job moves a run.** The letter's rule, "stalled when nothing moved it for two minutes", counts the job's
own moves too, as written. So after the job advances a run, that run is left alone until two minutes have passed since
that move was written. A step's result is written some seconds into its pass, so the pass two minutes later finds the
run a few seconds short of stalled, and the run is taken by the pass after that: about one advance of a run every
three minutes, not every minute. In the tests the clock stands still inside a pass, so there it is every second pass.
A direction with three companies takes three advances (question 5). VERIFIED by the row
`api/forge/shared-research.run.route.test.js:3330`
for the tests' clock; the three minutes are reasoned from the rule, not run (ASSUMED).

## 3. The switch (item 2)

`DIRECTION_PLANS_JOB_ENABLED`, in a module of its own, shipped `false`
(`src/config/directionPlansFlags.js:26`). It has one reader,
`api/_utils/directionPlans/jobGate.js:14`, which answers yes only for exactly `true` (the word
"true", the number 1, nothing, and a switch that cannot be read are all a no), and that reader has two callers:

- the handler (section 2, step 2): off, it answers before it takes a database handle;
- the run as the screens read it: `api/_utils/directionPlans/run.js:402`.

Rows: the switch off on the real, unmocked modules (importing the job takes no database handle, makes no request, reads
no key and prints nothing; the scheduler's call answers exactly `{ skipped: true }`):
`api/cron/direction-plans-job.dark.test.js:24`;
the pin, and the readers found by a walk of every source file of the repository from its root
(`src/config/directionPlansFlags.test.js:36`).
The first build's walk covered four folders, and the second reading slipped eight readers past it (KB-5: a file in
`tracer/`, a file at the root, a `.mts` file, a second use inside the run's file, the gate handed on under another
name). The walk is whole now and counts each naming. Two kinds of reader it still cannot see, and the row's title no
longer says otherwise: a test file, and a name built while the program runs;
through the route, with runs open:
`api/forge/shared-research.run.route.test.js:3278`
and `api/forge/shared-research.run.route.test.js:3307`.
VERIFIED.

**What the flip moves.** The switch's own test, the dark test, and the entry in the flag guard, in one commit
(BUILD_RULES section 2). Two other suites read a run's `finishesAlone`; each now pins the switch off with a mock, so
the flip does not move them (the first review's JD-1). Dry run in section 14.

**What is not behind the switch.** These run with the job's switch off, on purpose. All sit behind
`SHARED_RESEARCH_FORM_MODE` like the rest of the run, which is off in production:

1. The count of tries (section 8). The letter asks for it "before the form's switch goes on", and it is about every
   run, a screen's too. A screen's advance now counts a failed paid step by the moment it began, refuses a request that
   read the form before another request ran its step, and does not ask for a step whose failed run is not counted yet.
2. A wait is stamped with the start of the request that met it, not with the moment the run is settled (section 4).
   For a screen this changes only the stamp.
3. A step that throws is logged by its session, its error's name and its code, no longer by its message.
4. The schedule. Once this is merged and deployed the scheduler calls the job every minute, 1,440 times a day, and
   each call answers `{ skipped: true }` at once until the switch is turned on (section 11).

**What a stored run holds with the switch off.** The job's own count, `jobTries`, is never written: only a try of the
job's writes it. One thing does differ from what `main` stores, and it is item 7's doing: after a paid step that failed
and left its form where it stood, the form's entry in `tries` holds the moment that run began (`seen`), where `main`
stored nothing, and its count can rise one request earlier. The first build's comment said a run "is stored exactly as
before the job existed"; that was true of `jobTries` only, and the comment is corrected (the first review's JC-9).

## 4. Waiting is not failing (item 3)

**The day.** A run whose stored wait is `day` is skipped, with nothing read beyond the pass's one query and no try
spent, while the New York date of the wait is the New York date of now
(`api/_utils/directionPlans/job.js:142`).
The date is the form's own (`etDateOf`, `Intl` with `America/New_York`). Rows: the turn's table, in winter and in
summer time (`api/_utils/directionPlans/job.test.js:120`),
and through the real step
(`api/forge/shared-research.run.route.test.js:3589`).

The wait carries the START of the request that met it
(`api/_utils/directionPlans/store.js:311`): that is the moment
the step judged the day at. The first build stamped it when the run was settled, up to about 30 seconds later, so a
step refused just before New York midnight and settled just after it made the job skip the whole next day (the first
review's JA-3, JB-3). Row:
`api/forge/shared-research.run.route.test.js:3722`. VERIFIED.

**Paid research.** When a run the pass would advance is marked `paused`, the paid-calls switch is read, once
(`api/_utils/directionPlans/job.js:301`). While it is off, or malformed, or cannot be
read, the pass advances NOTHING: every run it would have advanced is counted as waiting, the lease is not taken, and no
try is spent. A run not yet marked is marked by its first advance after the switch went off: that advance is refused
by the step itself before any model call, the run is written as `paused`, and no try is counted. From then on a pass
costs the query and one read of the switch. Rows:
`api/_utils/directionPlans/job.test.js:573` and, through the
real step, `api/forge/shared-research.run.route.test.js:3557`. VERIFIED.

**Paused, and the switch is ON.** The step answers "paused" for the switch and also for every fault of the player's
own ledger (a ledger that cannot be read, a model with no price). The letter spends no try "while it is off". So when
the pass read the switch as on, a try that ends paused all the same is one of the five
(`api/_utils/directionPlans/store.js:309`). The first
build never counted it: such a run was asked every minute for seven days and told its player they could leave (the
first review's JA-1, JB-1). Row:
`api/forge/shared-research.run.route.test.js:3691`. VERIFIED. One edge is
left, and is question 2: the switch is read only for a run already marked, so the first refusal of a run not yet
marked is not counted, and that run gets six tries, not five.

**Anything else: five tries.** A try of the job's that moved nothing, for any other reason, adds one to `jobTries` on
the run's stored block. At five (`api/_utils/directionPlans/run.js:61`) the job leaves the run
alone (`api/_utils/directionPlans/job.js:141`) and the run says `finishesAlone: false`,
until a screen moves it or its seven days run out. Any move, by a screen or by the job, takes the count off the block:
the settling of a move (`api/_utils/directionPlans/store.js:304`) and the opening of a run's forms
(`api/forge/shared-research.run.route.test.js:2162`; the first review's JB-5,
JC-6). `jobTries` is a new field of the stored run, present only once the job has counted a try (question 3).

What counts and what does not:

| A try of the job's that | Counted? |
|---|---|
| moved nothing, and the run does not wait | yes |
| ended paused, the switch read as on | yes |
| threw while opening the run's forms | yes, by the advance's own settling (`api/forge/shared-research.run.route.test.js:3980`) |
| threw anywhere else (the advance's reads, its settlings) | no (`api/_utils/directionPlans/job.test.js:361`; question 9) |
| ended waiting for the day | no |
| ended paused, the switch not read (the run was not marked yet) | no (question 2) |
| found a step already in flight (busy) | no |
| was not made: the player is not allowed in | no |

A screen's own try that moves nothing never counts toward the five. VERIFIED by the rows named and by
`api/forge/shared-research.run.route.test.js:3637`.

**A try whose advance threw: counted by my first fix, not counted now.** The first review asked that a throw be one of
the five (JB-2), and I added a second settling of the run after a throw, to count it. The second reading showed that
this broke the letter (KB-1, a blocker): the advance throws most often because its LAST write, the settling, was lost
or its answer was lost, and then the second settling counted a try for a run that was waiting for the day, or for
paid research with the switch off, which the letter says spends no try; and a counted try whose answer was lost was
counted twice in one pass. The second settling is taken out. The pass now writes nothing itself after a throw. Rows,
through the real step:
`api/forge/shared-research.run.route.test.js:3837`,
`api/forge/shared-research.run.route.test.js:3856`,
`api/forge/shared-research.run.route.test.js:3875`,
`api/forge/shared-research.run.route.test.js:3905`.
**Then the third reading said the other half** (LA-1): with no throw counted at all, a run whose advance throws every
time is never given up, and the letter says "anything else: your five tries". Its probe: a run whose forms cannot be
opened (the id of its second form is already taken) was taken on 30 passes of 30 and its player was told all the
while that the run finishes alone. **One throw is counted now**, by the advance itself and through its own one
settling: the opening of a run's forms, for the job only
(`api/_utils/directionPlans/advance.js:209`). A screen's request whose opening throws
fails as before
(`api/forge/shared-research.run.route.test.js:4013`).

**My first build of that catch had four faults, which the fourth reading found** (MA-1 to MA-4): it counted the
throw while paid research was off; it counted it while a player's own step was running; when the opening had in fact
landed it went on to the forms' steps, and counted a try on a run it had just moved when those could not run; and it
went on to those paid steps however late the pass was. **What the job does now after its opening throws**: it reads
the run again, and takes NO step in that pass, whatever the run reads as.

| The run, read again | What the pass does | Row |
|---|---|---|
| A step is in flight (a player's own pick began meanwhile) | Busy. Nothing counted, nothing written (`api/_utils/directionPlans/advance.js:222`) | `api/forge/shared-research.run.route.test.js:4136` |
| Its forms are there, opened by this very advance (the opening landed and only its answer was lost) | The job's own move. No try, no step: the forms' steps are the next pass's (`api/_utils/directionPlans/advance.js:225`) | `api/forge/shared-research.run.route.test.js:4248` |
| Its forms are there, or it is over, by another request | Busy. No try, no step | `api/forge/shared-research.run.route.test.js:4148`, `api/forge/shared-research.run.route.test.js:4166` |
| Still to be opened, and paid research is not known to be on | The run is marked as waiting for paid research. No try (`api/_utils/directionPlans/advance.js:227`) | `api/forge/shared-research.run.route.test.js:4073`, `api/forge/shared-research.run.route.test.js:4094` |
| Still to be opened, and paid research is on | One of the job's five tries | `api/forge/shared-research.run.route.test.js:4108`, and the row in the table above |

To know whether paid research is on, the advance asks the pass's one reading of the paid-calls switch
(`api/_utils/directionPlans/job.js:294`): the switch is still read at most once a pass, and not at
all when nobody asks
(`api/_utils/directionPlans/job.test.js:641`).
**It asks right after the throw, before it reads the run again**
(`api/_utils/directionPlans/advance.js:215`).
My first order was the other way round, and the fifth reading found what that left (NA-1): whatever landed while the
switch was being read (a screen opening the forms, the job's own opening landing late, a step beginning) was not
seen, and was settled as a try, or as a wait for paid research, on a run that had moved. The fix is the fifth
reader's own two lines. Rows, each with the move landing while the switch is read:
`api/forge/shared-research.run.route.test.js:4208`.
The throw need not carry a store's code, and the log says its name and a numeric code, never its message
(`api/forge/shared-research.run.route.test.js:4124`).

**Three limits of this, all written in the code's header.**

1. Anything that lands between the run's second read and the settling's own write (the job's own opening, late; a
   screen's opening; a step beginning) is settled as a try that moved nothing, or as a wait for paid research, on a
   run that did move. The next move takes the count and the mark off. When that false try is the FIFTH, the job
   leaves the run alone until a screen moves it or its week ends, and a player's own pick on the older form's screen
   does not take the count off (the sixth reading's OA-1, by its probe; that step is sent by no screen today).
2. **A mark of waiting for paid research is taken off by a move, by another wait written over it, or by the close;
   a counted try that met no wait leaves it (NA-2, pinned, question 15).** A run marked
   while the switch could not be read, whose opening then throws five times with the switch on, is given up with the
   mark still on it: its player reads that research is paused when it is not, until they move the run themselves or
   its seven days run out. The same is true, and older, of a mark written while the switch really was off. The
   settling that would take the mark off is `store.js`'s, which three readings read; it is not changed here. The
   sixth reader ran a one-line change there that takes the mark off when the job counts a try: of 662 rows only the
   row below then fails. It is not taken in this build, because no reader would have read it after it (OA-2). Row:
   `api/forge/shared-research.run.route.test.js:4221`.
3. The older weakness the fourth reader named stays: an opening that SUCCEEDS late in a pass still goes on to the
   forms' steps in that pass, as a screen's does (section 16).

An opening that opened the forms is a move whatever their first steps then do, so it spends no try
(`api/forge/shared-research.run.route.test.js:4237`).

**The limit this leaves** (question 9): a run whose READS or SETTLINGS throw on every pass is never given up by the
job. It is taken again every pass it has a place, until a screen moves it. One whose reads throw is closed at its
seven days. One whose settlings throw is not closed by the job either, because the closing is a settling (the fourth
reader ran passes at 7, 8, 30 and 90 days: still open); the player's screen reads it as stopped, and their next start
closes it
(`api/_utils/directionPlans/job.test.js:373`).
Each such pass prints one line with the error's name and code. What a step PAID for is still bounded, by the form's own
three tries (section 8).

**Three more things the third reading found about the five tries, none changed** (questions 13 and 7):

- **One try counted more than once (LA-4 and MA-6, pinned).** The server's store runs a transaction's function again
  when its commit fails with certain codes. When the commit had in fact landed and only its answer was lost, the
  settling reads the block it has just written and adds one more, to the job's count and to the run's count of idle
  tries. A form's own count of tries is not added to twice (it is kept by the step's start; the fourth reader ran it).
  By the third reader's probe a run was given up after three counted passes, not five. By the fourth reader's reading
  of the store's client it makes up to five attempts, so one pass can in principle spend all five. Nothing is paid.
  Both readers read this in the library's code and imitated it; it was not produced by the library. My first words
  for it ("true of every count a transaction adds to", "counted twice") were wrong on both points. Row, with the
  settling run one more time and four more times:
  `api/forge/shared-research.run.route.test.js:3931`.
- **A step's begin that fails on a store error is a try (LA-5).** When the day's steps are used up and the run is not
  yet marked, and the read of the day's count fails on each pass, the step reads as stuck, not as a wait: the job's
  count went 1, 2, 3 and the run was closed at the third pass, by the form's own three tries (the same meeting of two
  rulings as question 7). Older than this change; a store error is "anything else".
- **Four tries, a move whose settling is lost, one more try: given up though it moved (LA-7).** It needs that exact
  order. Not changed.

**Two rulings meet (pinned, question 7).** A run with one form whose step cannot be run never reaches the job's five
tries: the form's own three tries, 35 seconds apart, end it at the job's third pass. Nothing is paid. The row holds
what happens today, so a ruling either way is seen:
`api/forge/shared-research.run.route.test.js:3759`.

## 5. The player must still be allowed in (item 4)

Before each advance the pass asks what the route asks for that player
(`api/_utils/directionPlans/job.js:240`), with the route's own
two functions handed in by the handler: the form's switch and the lists
(`api/cron/direction-plans-job.js:44`) and, for an invited player, the notice
accepted (`api/cron/direction-plans-job.js:46`).
A player who is on no list, an invited player who has not accepted the notice, research switched off altogether, and a
question that cannot be answered (a read that fails) all get no step. Such a run is counted `notAllowed`; it takes
none of the three places, and no try is counted against it. It stays open until it is closed at seven days.

**The planted test.** `api/forge/shared-research.run.route.test.js:3481`:
a run is started by a player, the player is taken off the list, and the passes that follow make no model call and no
reservation, and leave the run as it was. The same bug was then planted in the product twice, at the pass (the
question not asked) and at the handler (every player taken as allowed in): both are caught (section 12, J32 and H04).
VERIFIED.

**What the route asks that the job cannot.** The route needs a valid sign-in. The job has none to ask for, and does
not look at whether an account is disabled or deleted: such a player who is still on a list keeps getting steps for a
run that is open. The letter names the switch, the list and the notice, so this is not against it; it is a limit to
know (the first review's JB-7). The lists are environment values: taking a player off needs a redeploy, after which
the next pass sees it.

## 6. One count line a pass (item 5)

One line a pass that worked or looked: `[direction-plans] job {...}`
(`api/_utils/directionPlans/job.js:348`, printed at
`api/cron/direction-plans-job.js:48`), and the same counts as the HTTP answer. A pass with the
switch off prints nothing.

| Count | Meaning |
|---|---|
| `open` | open runs the pass read (the letter's "runs open") |
| `advanced` | this pass moved it: a step that ran, a paid step that ran and failed, the forms opened, or a run this pass's advance ended |
| `busy` | a step of it was already in flight, or a form of it is held after a lost save: nothing taken |
| `waiting` | it waits for the day or for paid research |
| `closed` | this pass closed it at seven days, or found it over; also a run another request closed while this pass stood before its step (the third reading's LA-9: it was counted `busy` before) |
| `gaveUp` | the job's five tries are spent |
| `fresh` | something moved it in the last two minutes |
| `idle` | the advance ran and moved nothing: a counted try (also one whose opening of the forms threw). One `idle` is no try: a closing that found its run moved meanwhile and left it open |
| `notAllowed` | its player is no longer allowed in: no step |
| `later` | not taken this pass: over three, after five seconds, or the lease was held |
| `failed` | the advance or the closing threw (the log has the error's name and code, never its message) |
| `lease` | `none`, `taken` or `held` |
| `full` | the read came back at its cap of 200: there may be open runs this pass did not see |

The first six are the letter's. The other five counts are there so that every open run is in exactly one count and
they add up to `open` (question 4). No count is an id, and nothing in the line is read from a player's document except
how many there are. A failure prints the error's name and a numeric code, never its message, which can carry an id
(`api/_utils/directionPlans/job.js:196`). Rows:
`api/_utils/directionPlans/job.test.js:775`; through the real route the lines
are searched for the run's id, the player's id, the player's words and a symbol
(`api/forge/shared-research.run.route.test.js:3376`); a pass that fails
answers 500 with a name and a code only
(`api/forge/shared-research.run.route.test.js:3466`). VERIFIED.

**Where "one line a pass" does not hold.** A pass whose query or lease throws prints its failure (a name and a code)
in place of the count line. A function killed at its 30 seconds prints nothing: the line waits for every advance. With
the switch off there is no line, as the letter asks.

**What else reaches the log on the job's path.** The job's own prints are clean. A step that throws inside the advance
is printed by the advance with its session's id (for a run's first form that is the run's id), its error's name and a
code, never the message
(`api/_utils/directionPlans/advance.js:160`; the first build
printed the message; row `api/forge/shared-research.run.route.test.js:2271`).
Two older files the step reaches print the player's id when a write of theirs fails
(`api/_utils/sharedResearch/store.js`, `api/_utils/playerSpend/store.js`). They are not this change's files and are
left as they are (the first review's JA-5): the letter's rule is about the count line.

## 7. The wait holds for the job too (item 6)

There is nothing to build: the job moves a run through the same advance, so the rule of ruling 7 (a form whose save
was lost is not asked again for 35 seconds) is asked where it always was. The row goes through the real step:
`api/forge/shared-research.run.route.test.js:4284`. A save is lost; passes of the job
1 ms and 34,999 ms after the failed save find the form held and write nothing; passes at 35,000 ms and later ask the
step again. VERIFIED.

## 8. Three tries, three payments at most (item 7)

### 8.1 FX-5: fixed

**What was wrong.** A step that ran, was paid, failed and left its form where it stood was counted as a try by the
request that settled the run, 35 seconds apart at most once. When that settling came late, or was lost, a paid retake
could go uncounted: the review of the follow-up got four paid reads for three tries with one settling six seconds
late. On `main`, by run: four payments with one late settling, five with every other settling late, and no bound at
all while every settling was lost.

**What is built.** Each failed run of a step is named by the moment it began, which the store already holds
(`lastStep.startedAt`), and is counted once, by that name:

- `api/_utils/directionPlans/run.js:215`: the failed run of the step the form still stands at, or
  nothing;
- `api/_utils/directionPlans/store.js:335`: the settling counts it when it has
  not seen that run before, however late it comes. The old rule stays beside it as the fall-through, for a step that
  is refused before it begins (it never starts, so it has no moment of its own);
- `api/_utils/directionPlans/advance.js:198`: an advance that finds a failed
  run nobody counted settles the run FIRST, and only then asks the step again. So a lost settling cannot hide a
  payment from the next request.

It is in the run's own three files (`run.js`, `store.js`, `advance.js`). No examined file is touched and the route's
file is not touched for it. It changes no stored field's shape: `tries[id].seen` already held a moment (a dead step's).

**Proof.** `api/forge/shared-research.run.route.test.js:4322`: a read whose save is lost
every time, with the settlings on time, six seconds late once, six seconds late every other time, 34 seconds late
every time, and later and later: three paid reads each time, three reservations, then the first look is given up. The
settling lost every time: still three. Each paid try counted once however many advances find it, and an advance that
finds it already counted makes one transaction and no write. A failed run followed by retakes that are refused before
they begin: counted 35 seconds apart as before, and given up (the form never stays at one for ever). Every row of the
run that was green before is green. VERIFIED.

### 8.2 Two holes the first review found in that fix, both closed

**A fourth payment by a request that stalls (the first review's JC-1).** The first build's comment said "three tries
are three runs of the step, never four". The review broke it: two requests read the run while a step is free to run;
one stalls between its read and its step; the other runs the step, which fails, and counts the third try; the stalled
one then begins the SAME step, because a failed step that left its form where it stood keeps its step id, and is paid
a fourth time. It needed a stall longer than the other request's whole step, and `main` has the same hole.

Closed in `advance.js` alone: the step is handed an id maker for the form AS THIS ADVANCE READ IT
(`api/_utils/directionPlans/advance.js:170`). The route's step already asks
that maker about the STORED session inside the transaction that begins a step. Once the stored session's last step is
another one than the one read, or ended since, the maker answers nothing and the step refuses the request as in
flight, before anything is counted or reserved. Rows, through the real route and step, for a stalled screen and a
stalled job: `api/forge/shared-research.run.route.test.js:4454`
and `api/forge/shared-research.run.route.test.js:4511`.
VERIFIED.

**A form given up too soon (the first review's JC-4).** The new count skipped the 35 seconds every other try keeps
between two counts: a try refused at 0 seconds, then paid reads lost at 1 and 36 seconds, gave the form up after two
paid reads and 36 seconds. Now a failed run is counted 35 seconds apart from the count before it, as every try is
(`api/_utils/directionPlans/store.js:339`), and while a failed run
is still not counted the step is not asked again
(`api/_utils/directionPlans/advance.js:240`), so no run of the step can
slip by uncounted. Rows:
`api/forge/shared-research.run.route.test.js:4678`,
`api/forge/shared-research.run.route.test.js:4713`,
`api/forge/shared-research.run.route.test.js:4738`,
`api/forge/shared-research.run.route.test.js:4760`. VERIFIED.

### 8.3 What the second reading found in those two fixes

The second reader of this part fuzzed 3,000 runs with lost and late writes: no step was paid more than three times
(the first build, on the same seeds: 19 runs over three). It found two faults all the same, and I found a third while
fixing the second.

**A step paid on a run that closed meanwhile (KA-1).** A request reads an open run and stalls before its step; the
run's seven days run out and the job closes it, or a screen stops it; the stalled request then runs its step and is
paid, on a closed run. The first build did the same. Closed for a run's first form in one line: the id maker answers
nothing once the STORED session says the run is closed
(`api/_utils/directionPlans/advance.js:173`), so the step refuses the request
before anything is counted or reserved. Row:
`api/forge/shared-research.run.route.test.js:4537`.
**The limit that stays:** only a run's first form holds the run's block. The second and the third stock's forms
cannot see the close, so a request that stalled before THEIR step still runs it once, and it is paid, on the closed
run. It is never a fourth payment of that step. Seeing the close from those forms needs one more read inside the
step's transaction, which is the route's file (question 11). Pinned:
`api/forge/shared-research.run.route.test.js:4560`.
The third reading added one more case the check does not see (LA-6): a form given up while the run stays OPEN (its
other forms go on). A request that stalled before that form's step still runs it once. By the reader's probe it took
one more reservation and completed the form; the refusals that gave the form up were handed in, not produced by the
real step, and it is not a fourth payment. My comment had said "its form was given up" was covered; it is covered
only when that also closed the run, and the comment is corrected.

**A late count pushed the next one back (KA-2; new in my first fix).** The 35 seconds between two counts were measured
from the moment a count was WRITTEN. A settling that came late, or was lost once, wrote its count late, so the next
failed run could not be counted yet: after its third payment the run stayed open with a count of two, and a new start
was refused meanwhile. Now a failed run's count is stamped with the moment it would have been counted on time: the
later of the step's own end and 35 seconds after the count before it, and never later than now
(`api/_utils/directionPlans/run.js:231`). Row, five cases:
`api/forge/shared-research.run.route.test.js:4600`.

**A step that died, then reads that are lost (mine, pinned, not changed).** A dead step is counted when it is found
dead, 35 seconds after it began. The two lost reads after it are then each counted 35 seconds after the count before:
the counts come at 40, 75 and 110 seconds, and the run is closed 35 seconds after its third try, where the first build
closed it at 75. Nothing more is paid in those 35 seconds: the form is held. It is the rule of JC-4 at work, and I
kept that rule over the earlier close (question 12). The third reader ran all 27 orders of three tries (a paid read
lost, a step that died, a try refused), each with settlings on time, late and lost: 108 runs, never more than three
payments, every run closed, the stamps of any two counts at least 35 seconds apart. It confirmed the case and showed it is one of
eight orders: whenever the third try is a paid read that fails, begun less than 35 seconds after the count before it,
the run is closed about 35 seconds after that try. Row:
`api/forge/shared-research.run.route.test.js:4649`.

**A count stamped in the future (KA-6, not changed).** A count written by a machine whose clock is ahead holds the
form until 35 seconds after that stamp. It ends by itself.

**What the count still does not cover.** A step sent by a request of its own with the caller's step id (section 9) is
not named by the run's step id, so this count does not see it.

### 8.4 FU-2: not fixed, pinned

**What it is.** A step ran and was paid; the write that saves it is lost, and the write that notes the failure is lost
too. The store still says the step is running and nothing says when it ended. Ruling 3.7 (session 1) finds such a step
dead once it BEGAN more than 35 seconds ago, and it is taken again then. Ruling 7 asked for 35 seconds after the
FAILED SAVE. When the step ran long, the retake comes sooner than that.

**The worst case, by run** (`api/forge/shared-research.run.route.test.js:4786`).
The first build's record said the retake comes 7 seconds after the failed save at the soonest. That was too kind, and
the first review corrected it (JC-2): the step's 28-second deadline
(`api/forge/shared-research.js:139`) is looked at right after the model's turn, and the save
comes after that. The row now holds three cases:

| The model answers at | The save fails at | The retake is paid at | After the failed save |
|---|---|---|---|
| 28,000 ms | 28,000 ms | 35,001 ms | 7,001 ms |
| 28,000 ms | 29,900 ms | 35,001 ms | 5,101 ms |
| 28,000 ms | 29,999 ms | 35,001 ms | 5,002 ms |

The floor is 5,001 ms, set by the function's limit of 30 seconds: a save cannot fail later than that. (My first fix
commit said 5,101 was the floor; the second reading corrected it, KA-5.)

- **It is never a fourth payment.** Each dead step is one try: three tries, three payments, then the plan is given up.
- **What it can cost a player's month.** Three paid steps and no plan. Because no save ever recorded what they cost,
  each stays reserved at its maximum, $0.284676 for a plan's step in the row, $0.854028 for the three, against the
  $2.40 a month of the research line. A reservation whose settlement never came is charged at that maximum by the
  player's next reservation once it is ten minutes old (the ledger's own rule, unchanged). This is what ANY three lost
  steps cost, with or without this limit: the limit changes only how soon the second and third are tried.
- **How slow the store has to be.** Not slow: broken in one particular way. Two writes to the session, one after the
  other at the same moment, must both fail (the save, then the note of the failure), while the write that reserved the
  step moments before succeeded, and this three times over about 70 seconds. A store that is simply down refuses the
  reservation, and then no step runs and nothing is paid.

**Why it is not fixed here, and two ways it could be** (question 6):

1. Hold every dead step until 65 seconds after it began (30 seconds of the function's life, then ruling 7's 35). Five
   small edits in `run.js`, kept as a ready patch. It changes ruling 3.7's number, 35 seconds, to 65 for EVERY dead
   step, and eleven existing rows that pin the 35 seconds moved when it was tried.
2. The first review's narrower way (JC-3), tried by the reviewer, not by me: when a step answered as failed but the
   store still says running, the settling writes down when (`lost: { began, at }` in the form's `tries` entry), and the
   advance holds the form 35 seconds from then. One row moved. Its limits: the request must live long enough to settle
   (a function killed near 30 seconds leaves today's behaviour); it adds a stored field to screens' runs too; as
   written it also holds a step that failed for another reason whose note was lost.

The letter says not to force a change that "grows past a small change". Both change what an earlier ruling or the
stored run says, so both are the founder's call. The row holds what happens today, so a change is seen.

## 9. The older screen's own step (item 8)

Unchanged, a written limit: the form's `step` operation called by a request of its own (`action: 'form'`, `op: 'step'`,
with a step id the caller sends) is not held by the wait and is not counted by the run's three tries.

**What bounds it.** The form's own rules (the second noted failure of a step ends the form), the day's 42 step calls,
the month's money and the app's daily ceiling, as before the run existed. For a read whose save is lost every time,
which notes no failure, the first review measured the day's limit as the bound: 42 paid reads of one run's form, the
43rd refused, the run's own count still at zero (reviewer C's probe on the real route and step; not a row of the
suite, so ASSUMED here).

**Can the Plans tab's client reach it? No.** The route has two callers in the client, and neither sends
`action: 'form'`:

- the Plans tab's client, `src/services/directionPlansService.js`: the notice accepted
  (`src/services/directionPlansService.js:290`), a run started and advanced
  (`src/services/directionPlansService.js:313`, `src/services/directionPlansService.js:318`),
  a plan read, saved and stopped (`src/services/directionPlansService.js:344`,
  `src/services/directionPlansService.js:349`,
  `src/services/directionPlansService.js:354`), and three reads;
- the older Shared Research screens' client, `src/services/sharedResearchService.js`: `frame`, `open`, `step`, `close`,
  `adopt`, `card` and `question` (`src/services/sharedResearchService.js:82`).
  Its `step` is the older investigation's own action, a different one, which the route refuses on a form.

So today NO screen sends the form's own step. It can be reached only by a request made by hand by a signed-in player
who is allowed in, by the tests, and by the exam's scripts, which call the handler in their own process. VERIFIED by
search of `src/` at `b6f850395` for every caller of the route and every `action` they send; the first review
searched again and found the same. The earlier records of this build called it "the older form's screen": there is no
such screen in the client today. That wording was mine and it was loose.

## 10. The leak scan (test only)

One file: `api/forge/shared-research.invitedPlayers.route.test.js`. No product file is changed for it.

**The note it answers.** The scan fails when a planted figure appears anywhere in an answer to an invited player. Six
of its seven figures (the model call's own cost, the search's own cost, the two token counts and the two times) are,
AS THE RAW FIGURES PLANTED, in no answer the route builds, cut or not: they go to the research record and the ledger.
So for those six the scan proves the route does not send them, and not that the cut removes them.

**What an uncut answer does hold**, by run (the cut taken out in a scratch copy, every leaf of every answer written
down): what the form keeps of each step. A step's cost rounded to the millionth; a read's cost the same way; the
form's running total; the time each took by the route's own clock; and, in one case the first review found (JD-5), the
search's cost alone, rounded: after a paid search whose model call fails at no cost of its own.

**What is added.**

1. Three figures in the scan's list, so every answer to an invited player in the file is searched for them: a read's
   cost as the form stores it, a read and a step together, and a search's cost alone
   (`api/forge/shared-research.invitedPlayers.route.test.js:155`,
   `api/forge/shared-research.invitedPlayers.route.test.js:156`,
   `api/forge/shared-research.invitedPlayers.route.test.js:157`). The list is ten long now.
2. A row that derives the four stored costs from the planted ones, so they cannot drift
   (`api/forge/shared-research.invitedPlayers.route.test.js:1178`).
3. Three rows that plant figures where the uncut answer holds them
   (`api/forge/shared-research.invitedPlayers.route.test.js:1190`),
   each with the founder (whose answer is not cut) beside an invited player, and real times (the model's fake moves
   the clock, and the route measures by its own clock):
   - a read and a step: the founder's answer and the invited player's own stored form hold all five figures where the
     form keeps them; no answer to the invited player holds one, as text or as a value;
   - a finished form, followed as a plan
     (`api/forge/shared-research.invitedPlayers.route.test.js:1263`):
     the step's answer, the form read again, the plan saved and the plan read hold the step's time and cost for the
     founder; the plans' list and the tab's read hold neither; none of the six holds either for the invited player.
     The first build's row looked at three answers only, and a time leaked in a plan's answer or on a form read again
     passed it (the first review's JD-3);
   - a paid search whose model call fails at no cost
     (`api/forge/shared-research.invitedPlayers.route.test.js:1281`).

**The scan's limit, now said in the file** (the first review's JD-8): it finds a figure as it is stored. A figure sent
in another form (a cost in cents, a time in whole seconds, either one inside a sentence) is not found by its value.
What stands against that is the list of fields an invited answer may hold and the list of our own key names.

**The control.** Run once more on a scratch copy of the final commit (`b6f850395`), for each of the scan's ten figures in turn: the
product sends an invited player the WHOLE answer (the cut taken out), and the scan looks for that one figure and
nothing else. The file has 105 rows.

| Figure | With the cut taken out, rows that find it |
|---|---|
| A step's cost, as the form stores it (`0.030324`) | 22 |
| A read's cost, as the form stores it (`0.027183`) | 3 |
| A read and a step together, the form's running total (`0.057507`) | 2 |
| A search's cost alone (`0.003142`) | 1 |
| The six raw figures of the letter's note (the model call's own cost, the search's own cost, two token counts, two times) | 0: no uncut answer holds them, as the note says |

With the scan looking for nothing at all, 8 rows still fail: they are the rows that look at an answer themselves (the
three new ones among them). No row timed out, and both files were put back byte for byte. VERIFIED (run; the earlier
run of this control, before the last figure and two rows were added, gave the same picture with 103 rows).

One correction to the follow-up's record: its control put the one figure's check first and kept the rest of the scan,
so a test stopped at the first answer any other check refused, and a figure that only a later answer holds was not
looked for. Its count for the step's cost, "in four tests", was low for that reason. Its conclusion about the six
figures stands, with the first review's one exception above.

The diff is whole in the stop report and in the pull request's files.

## 11. What the job costs to run

Measured on the tests' store double, which keeps the bill of every read (VERIFIED by run; ASSUMED for the live store,
which was not touched).

| A pass | Documents read | Writes |
|---|---|---|
| The switch off | 0 | 0 |
| On, nothing open | 1 (a query that finds nothing is billed one read) | 0 |
| On, runs open, nothing to do (a screen is on them, they wait for the day, or the job gave them up) | 1 for each open run | 0 |
| On, a run waits for paid research and the switch is off | 1 for each open run, and 1 (the switch) | 0 |
| On, a run to advance or to close | 1 for each open run, 1 (the lease), 1 for each invited player asked about (the notice), then what the advance itself reads | 1 (the lease), then what the advance itself writes |

A pass that advances one run costs what a screen's advance of the same step costs, and two documents and one write
more: 17 documents and 12 writes against 15 and 11 for the first look; 25 and 13 against 23 and 12 for opening the
forms; 99 and 46 against 97 and 45 for three plans' steps side by side
(`api/forge/shared-research.run.route.test.js:3391`).

**In a day.** The scheduler calls the function 1,440 times a day, switch on or off. With the switch on and nothing
open that is 1,440 document reads a day and no write. EVERY open run is one whole session document read on every pass
while it is open, whatever its state: 1,440 reads a day for each open run, the ones the job has given up and the ones
that wait included. A run that sits open for its whole seven days adds about 10,000 reads over the week. A run whose
player is no longer allowed in also costs the lease's read and write every pass until it is closed at seven days:
about 10,000 writes over the week. At the read's cap of 200 open runs that is 288,000 reads a day. At Firestore's list
prices these are cents at the pilot's size; the cap, and the `full` mark in the count line, are what to watch if the
number of open runs grows (the letter's own mark for looking at a queue is about 20 open at once).

**The model calls** are the run's own, the same steps a screen would have run, charged to the player's month by the
same ledger. The job adds none. What changes is that they are taken with nobody watching, which is why the switch is
the founder's.

**Not measured:** the function's start-up time. The handler imports the route's module, the largest in `api/`, on
every call, also with the switch off.

## 12. Planted bugs

**208 bugs, each planted alone in a scratch copy of the final commit (`b6f850395`), in WSL (Node 20, `TZ=UTC`), under
the machine's suite lock. For each, the tests named for it were run: the folder `api/_utils/directionPlans` and the
run's route test for most, and a guard's own test for a guard's line. 206 caught, 2 not caught, none crashed.**
VERIFIED (run)

| File | Planted | Caught | Not caught |
|---|---|---|---|
| `api/_utils/directionPlans/job.js` | 98 | 97 | J16 |
| `api/_utils/directionPlans/advance.js` | 40 | 39 | A04 |
| `api/_utils/directionPlans/store.js` | 21 | 21 | none |
| `api/_utils/directionPlans/run.js` | 17 | 17 | none |
| `api/cron/direction-plans-job.js` | 13 | 13 | none |
| `api/_utils/directionPlans/jobGate.js` | 3 | 3 | none |
| `api/_utils/invitedPlayers/playerView.js` (a leak planted: a step's time, or the search's cost, under an allowed name) | 3 | 3 | none |
| `api/forge/shared-research.js` (the export taken away; a step's time leaked on a form read again) | 2 | 2 | none |
| `vercel.json` | 2 | 2 | none |
| The guard lists and the flag (`scheduledJobHandlers.js`, the protected-store allowlist, `playerSpend/dark.test.js`, `flagPinGuard.test.js`, `directionPlansFlags.js`) | 5 | 5 | none |
| A second reader of the switch or of its gate, planted in `api/_utils/directionPlans/money.js` (2), `tracer/run.js` and `vite.config.js` | 4 | 4 | none |
| **All** | **208** | **206** | **2** |

**The two not caught change nothing, so no test can catch them.**

- J16, `job.js`: the job takes the paid-calls switch as on when the ledger's reader says `running === true`; the
  planted bug took anything but `false`. The reader answers true or false and nothing else
  (`api/_utils/playerSpend/switch.js:30`), so the two are the same. What the
  job does with a switch that is malformed or cannot be read is held by rows of its own.
- A04, `advance.js`: the advance's first settling, the one that counts a step that died, is not told who made it. That
  settling neither moves the run nor counts an idle try, and the settling uses the name for those two only
  (`api/_utils/directionPlans/store.js:304`).

Three of the 206 named one timed-out row beside their failed rows (J01 and J02: five rows failed, one of them by
time; H11: 37, one by time). Each is caught by the rows that failed on an assertion; a bug whose only red row was a
timeout would have been run again, and there was none.

**How the list grew.** It began with the first build's list. After every reading, each fix and each reader's
surviving bug that became a row was added, every bug whose line had changed was cut again on the new code, and three
were removed when their code went away. The newest 25 are for the block after an opening that throws and for the
pass's one reading of the paid-calls switch (the fourth to the sixth readings). The same list was also run in parts
after each round of fixes: 21 of 21 after the third reading's fixes; 29 of 30 after the fourth's, and the one not
caught got a row; 20 of 20 after the fifth's.

## 13. Guard and census additions, whole

Each line below is the whole change to its guard. The go names them ("lines to guard lists"); none loosens a guard for
anything but this job. The first review took each one out again and tried to slip a second handler, a second write and
a second reader past each guard: every one was caught, and it found each addition to be the smallest that works.

| Guard | The addition |
|---|---|
| The list of scheduled handlers, `api/_utils/__fixtures__/scheduledJobHandlers.js:33` | One entry: `Object.freeze({ file: 'api/cron/direction-plans-job.js', scheduled: true }),` and its name in the header's sentence of who joined |
| Its two counts | `api/cron/schedulerGuard.everyHandler.test.js:188` and `api/_utils/cronSecretAuth.census.test.js:341`: 57 to 58 (56 to 57 was the plan check's) |
| The three counts of schedules | 51 to 52, each with its line of why after the plan check's: `api/cron/agent-evaluate.measuredFollowup.test.js:196`, `api/cron/compute-index-intelligence.axes.test.js:132`, `api/agent/research.dark.test.js:141` |
| `docs/BUILD_RULES.md` section 6 | The budget line: 52/100, and the job's clause in its trail, after the plan check's |
| The protected-store allowlist, `api/_utils/compositionProtectedStoresAllowlist.json` | One entry, `"api/_utils/directionPlans/job.js::takeJobLease::set::unresolved": 1` (`api/_utils/compositionProtectedStoresAllowlist.json:606`), its HUMAN REVIEW note, and five words added to the existing note of `settleRun` for `jobTries` |
| The ledger's importers, `api/_utils/playerSpend/dark.test.js:43` | One entry: the job reads the paid-calls switch, and only the switch |
| The flag guard, `src/config/flagPinGuard.test.js` | The switch's module in the list of flag modules (`src/config/flagPinGuard.test.js:77`) and the switch in the list of flags that are dark by design, with its note (`src/config/flagPinGuard.test.js:564`) |

`vercel.json` ends with **52 schedules** of 100: 50 before both jobs, 51 with the plan check's, 52 with this one.

**The merge of `main`.** The plan check's job merged first (pull request 1229), so this branch merged `main` and kept
every build's lines. Ten files conflicted, every one a guard list or a count, and no product file: the list of
scheduled handlers (its header sentence), the allowlist, the two counts of handlers, the three counts of schedules,
the budget line of `docs/BUILD_RULES.md`, the flag guard (both lists) and `vercel.json`. In each, `main`'s line comes
first and keeps its number, and this branch's follows. The budget line was checked to be `main`'s line with this
branch's one clause put in and nothing else changed. After the merge `git diff origin/main` holds the same 25 files
as before it. The guard tests of both builds were run on the merged tree, and the full suite in WSL (section 14).

Each addition was taken out again, one at a time, on the final code, and its guard went red (section 12, V01 to V07).

**Limits of these guards that were there before this change** (the first review's JD-9; not changed here): no test
reads the count written in `docs/BUILD_RULES.md`; the allowlist's note for a human is not checked by a test; the flag
guard does not catch a second, unpinned flag added to a module it already knows.

## 14. Checks run

| Check | On | Result |
|---|---|---|
| The full suite in WSL (Node 20.20.2, `TZ=UTC`, 8 workers, under the machine's suite lock), **first run** | `7fd5fc992` | **Not green: 54,161 tests passed, 3 failed, 231 skipped; exit 1, 904 seconds.** Two of the three were the two cases of one row of this build, `api/forge/shared-research.run.route.test.js:4560`: it waited for two steps by a count of 400 timer ticks of 5 ms, which is about six seconds on Windows and about two on Linux, and the steps end after four (the held step keeps its turn for `api/_utils/directionPlans/advance.js:110`). Green in every run on Windows and for all six readers; red on Linux. The third was a row of another area, `api/_utils/filmTape/tapeAstraReview.test.js` ("F9: the scanner's census of the tape's write sites…"), which timed out; that run took 904 seconds where the suite usually takes about 600, so the machine was under load. VERIFIED |
| The repair | `b6f850395` | A test only: the row waits by the real clock, up to twelve seconds, and has twenty seconds in all. VERIFIED |
| The two files that were red, each alone in WSL, before anything else ran | `b6f850395` | 267 of 267 and 50 of 50. VERIFIED |
| The full suite in WSL, **second run** | `b6f850395` | **2,018 test files passed, 16 skipped; 54,164 tests passed, 231 skipped; none failed.** Exit 0, 616 seconds. VERIFIED |
| The lint gate, in WSL | `f1daa4ddf`, `7fd5fc992` and `b6f850395` | Exit 0 each time, no warning. VERIFIED |
| The files near the change, on Windows (`api/_utils/directionPlans`, the two route tests, the handler's dark test, the flag's test) | `7fd5fc992` | 9 files, 772 of 772. VERIFIED |
| eslint on every changed file | the final code | Clean. VERIFIED |
| A scan of every changed file for mangled characters and stray line endings | the final code | Clean. VERIFIED |
| The code of `advance.js`, `job.js` and `store.js`, comments stripped, against the commit the sixth reader read (`f1daa4ddf`) | `b6f850395` | The same. The same comparison against the commit before the fix (`dd41d7d71`) says "differs", as it must. The seventh reader then proved the same with a parser of its own, token for token (review record, section 9). VERIFIED |
| The switch's flip, tried in a scratch copy with a control (the first review's JD-1) | `b6f850395`, on Windows | 1,327 rows near the switch. As shipped (off): 3 red, all in `src/services/agentReadCensus.guard.test.js`, which is red on this Windows PC on `main` too and green on Linux (8 of 8 in the suite above). The switch set to true: 4 more red, in the three files that pin it (`api/cron/direction-plans-job.dark.test.js`, `src/config/directionPlansFlags.test.js`, `src/config/flagPinGuard.test.js`) and nowhere else. The control (true, and the two mocks that pin it off taken out): 2 more red, in `api/_utils/directionPlans/rules.test.js` and the invited players' route test, which shows the mocks are what hold those suites. Every file put back. VERIFIED |
| The leak scan's control, ten figures | `b6f850395`, on Windows | Section 10. VERIFIED |
| Planted bugs, the whole list, one at a time | `b6f850395`, in WSL | Section 12. VERIFIED |
| `vercel.json` | `b6f850395` | Parses; 52 schedules, no two the same; this job's is `* * * * *`. VERIFIED |
| The route's file against `main` | `b6f850395` | Line 1236 only, one line out and one in. VERIFIED |
| GitHub's checks | the pushed head | In the stop report: they run after the push |

`main` was fetched again before the final checks: still `3567ce189`, and it is in the branch (the merge is `b7eebe3bd`).
Every check above ran on the merged tree.

**The full suite ran twice, where the letter says once.** The first run found a real fault in one of this build's own
test rows that could be seen on Linux only, so a second run on the repaired commit was needed to say "green".

## 15. Built beyond the letter, or read one way where two were open

1. `finishesAlone` is false, with the switch on, for a run the job has given up. The letter says "true only with it
   on", which this keeps; it does not say true ALWAYS with it on. A run the job has stopped trying will not finish
   alone, so the screen should not tell the player it will. Question 1.
2. The paid-calls switch is read only when a run the pass would advance is marked `paused`, and while it is off the
   pass advances nothing at all, marked or not. Question 2.
3. `jobTries`, a new field on the stored run. Question 3.
4. Five counts beyond the letter's six, and `lease` and `full`. Question 4.
5. Closing a run at seven days does not ask whether the player is allowed in, takes at most three a pass, and is
   under the same five seconds.
6. The lease is taken only when there is something to do and the five seconds have not gone, and is never given back.
   It ends 50 seconds after the pass began. One that reads more than five minutes and 50 seconds ahead is taken.
   Question 10.
7. The read is capped at 200 open runs, in the store's own order. Above 200 the same 200 are read every pass and
   `full` says so in the count line.
8. The order: two places for the two runs that moved longest ago, the third going round by the minute. Question 8.
9. A try whose advance threw spends no try, and the pass writes nothing after it; but for the opening of a run's
   forms, whose throw the advance counts for the job once it has read the run again and found no step in flight,
   the forms still to be opened, and paid research on. In the pass whose opening threw no step is taken. Question 9.
10. A row for what a pass costs, and rows for a switch that is anything but a plain yes.
11. Three changes that also run for a screen's advance with the job's switch off (all behind the form's switch): the
    step is refused for a request that read the form before another request ran its step, or whose run closed
    meanwhile (JC-1, KA-1); a failed run is counted 35 seconds after the count before it and stamped with the moment
    it would have been counted on time (JC-4, KA-2); a wait is stamped with the start of the request that met it.

## 16. Not checked

- Nothing was run against the live store, the live site or a preview. Vercel does not run schedules on a preview:
  the proof is the tests on the pass and the handler, and the founder's observation of the first production pass
  after the switch goes on (BUILD_RULES section 6).
- The query on `run.open` on the live store, and that it needs no index there (section 2, step 3).
- Two machines' clocks. The lease compares its end with the clock of the function that reads it. Functions' clocks
  are kept close; a pass on a clock 10 seconds ahead would see a 50-second lease as 40, and one on a clock more than
  five minutes behind the writer's would take a lease that is held. Tested with a planted clock, not with two
  machines.
- A pass that Vercel kills at its 30 seconds prints no count line and leaves its advances where their last write
  put them (the second reading's KB-7). Read, not run: the tests cannot kill a function.
- An opening that SUCCEEDS late in a pass goes on to the forms' steps in that same pass, for the job as for a
  screen. The fourth reader ran it: with the opening ending 28.5 seconds into the pass, each of the three forms
  reserved and searched, made no model call, and was left with a failed step (a plan ends after two). The step
  looks at its time only after it has reserved and searched, and that is the route's file. Older than this change
  and not changed by it; only the path through a THROWN opening is closed (section 4). How often an opening takes
  that long on the live store is not known.
- A run's first document that cannot be read as a run (a broken block) is refused by the advance and by the closing
  alike, so it stays open: it takes a place, a lease write and one log line on each pass it is taken, and with the
  order as built it would keep one of the two first places (KB-9, and section 2). By reading, no code writes such a
  document.
- The function's start-up time with the route's module imported (section 11), and what Vercel does with a call that
  comes late, twice, or is killed.
- The Firestore emulator's rules suite was not run: no rule changed. The lease's collection is closed to clients by
  the last rule of `firestore.rules` (every document no rule names: no read, no write), read in the file, not run.
- A browser. No screen changed.
- Whether each fault of the ledger that makes a step answer "paused" can happen in production. What the job does when
  one does is tested.
- Tries stored by `main`'s code before this is deployed: a failed read counted the old way has no moment beside it, so
  the first settling after the deploy counts it once more, and that form could be given up one try early. Read, not
  run. The form is dark, so no player's run holds such a count (the first review's JB-10).

## 17. For the founder to rule

Each has a default. If nothing is ruled, the default is what is built.

1. **What a screen is told about a run the job has given up.** With the switch on, `finishesAlone` is false for a run
   whose five tries are spent. The letter says "true only with it on". *Default: keep.* The other way: true whenever
   the switch is on, and the screen tells a player they can leave a run the job will not touch again.
2. **The first refusal for paid research is free.** The paid-calls switch is read only when a run the pass would
   advance is already marked as waiting for it. So a run not yet marked is refused once without a try, and with the
   switch ON and a broken ledger that makes six askings, not five; a stop for the month in between can make it more.
   Nothing is paid in any of them. *Default: keep.* The other way: read the switch on every pass that has a run to
   advance, one more document read on each such pass.
3. **`jobTries`, a new field of the stored run**, present only once the job has counted a try, taken off by any move.
   *Default: keep.*
4. **Seven more words in the count line** than the letter's six (`fresh`, `idle`, `notAllowed`, `later`, `failed`,
   `lease`, `full`), so that every open run is in exactly one count. *Default: keep.*
5. **How fast the job moves a run.** "Stalled when nothing moved it for two minutes" counts the job's own moves, as
   written, so the job advances one run about every three minutes (reasoned from the rule; in the tests, where the
   clock stands still inside a pass, it is every second pass). *Default: keep, as the letter says.* The other way: the
   two minutes count a screen's moves only, and the job advances a run on every pass.
6. **The save and its note both lost (FU-2): not fixed.** The retake can come 5,001 ms after the failed save at the
   soonest, not 35 seconds. It is three payments, never four. *Default: leave it pinned.* Two ways to close it, both
   change an earlier ruling or the stored run: hold every dead step 65 seconds (eleven rows that pin 35 seconds move),
   or write down when a failure was not saved (a new stored field, and it does not cover a function killed before it
   settles).
7. **A run with one form whose step cannot be run** is over at the job's third try (the form's own three, 35 seconds
   apart), not its fifth. Nothing is paid. The same happens when a step cannot begin because a read of the store
   fails on each pass. *Default: leave it; the row holds what happens.*
8. **The order runs are taken in**: two places for the two runs that moved longest ago, the third going round. No
   bound is promised on how long one run waits. With nothing stuck it is better than every place going round (at 20
   runs the worst wait is 9 passes against 30). With two runs stuck for good it is worse (at 8 healthy runs, 22
   passes against 12), and the job then does about a third of its work. The only runs that can stay stuck for good
   are those of question 9. *Default: keep.* The other ways: every place goes round (worse when nothing is stuck), or
   one fixed place and two going round (not measured). The letter names no order.
9. **An advance that throws spends no try, but for one case.** When the job's opening of a run's forms throws, the
   job reads the run again, takes no step in that pass, and counts the throw as a try only when no step is running,
   the forms are still to be opened, and paid research is on (five such tries, then the job leaves the run). A run
   whose reads or settlings throw on every pass is never given up by the job: it is taken again whenever it has a
   place, until a screen moves it. One whose settlings throw is not closed at its seven days either; the player's
   screen reads it as stopped and their next start closes it. *Default: keep*, because counting those throws broke
   "waiting is not failing" (the second reading's blocker): when a settling throws, nobody can tell whether it landed.
10. **The lease.** It ends 50 seconds after the pass began. One that reads more than five minutes and 50 seconds ahead
    is nobody's, and taken. Inside that it is held, so one wrong lease document stops the job for at most that long,
    once. Two machines whose clocks differ by more than about 20 seconds could work side by side for one pass.
    *Default: keep.*
11. **A step paid on a run that closed meanwhile**, for a run's second and third form only: a request that read the
    open run and stalled before that form's step still runs it once, and it is paid, on the closed run. The same for
    a form given up while its run stays open. Never a fourth payment of a step. Closing it needs one read inside the
    step's own transaction, which is the route's file, where this session may change one line. *Default: leave it a
    written limit, and close it after the plan page's change to that file has landed.*
12. **A step that died, then two reads that are lost**: the run is closed 35 seconds after its third try (110 seconds
    in), where the first build closed it at 75. Nothing is paid in that time. It is the price of keeping 35 seconds
    between any two counts, and it is one of eight such orders. *Default: keep.*
13. **One try counted more than once when the store repeats a write.** When a settling's write lands and only its
    answer is lost, the store's library runs the settling again, and it adds one more try each time. By two readers'
    reading of the library it makes up to five attempts, so one pass could in principle spend all five tries and the
    job would leave the run after that one pass. Nothing is paid, any move takes the count off, and the player can
    still finish the run from the app. Read in the library's code and imitated in a test, not produced on the live
    store. *Default: leave it pinned now, and close it before the job's switch goes on.* Closing it needs one more
    stored field beside the count (which pass counted last), and one more read by a fresh reader.
14. **A pass that opens a run's plans very late still starts their steps.** When the opening itself takes until
    about 28 seconds into the pass, each plan's first step still begins, reserves and searches, finds its time gone,
    and is left failed with no model call. A plan ends after two failed steps, so one such pass spends one of the two
    on every plan of the run. A screen's request does the same today. The job begins its work in the first five
    seconds of a pass, so the opening would have to take more than 20 seconds. *Default: leave it; say so.* Closing
    it means the step looks at its time before it reserves, which is in the route's file, where this session may
    change one line.
15. **A "research is paused" line that can stay after research is back.** The mark that a run waits for paid
    research is taken off when the run moves, waits for something else, or is closed. If the job marks a run while the paid-calls switch could not be
    read, and that run's plans then cannot be opened five times with the switch on, the job leaves the run with the
    mark still on it. Its player then reads "Research is paused right now. This direction is kept and can go on
    later." though research is on, until they press on in the app or the run's seven days end. The same can happen,
    and could before this session, to a run marked while research really was off. Nothing is paid. *Default: leave
    it pinned now, and close it together with question 13 before the job's switch goes on.* The sixth reader wrote
    and ran a one-line fix: with it, only the test that pins this behaviour fails. I did not take it, because it
    would be the one code change of this build that no fresh reader read after it was made. Both questions are in
    the same place (the write that counts a try); one small change there, with one fresh read, closes both.

## 18. Seen outside the task, not fixed

1. `api/cron/schedulerGuard.everyHandler.test.js` has a comment that says "75 of the 104 admitted calls". The list
   holds more calls than that on `main` today, and more again with this change. The comment was already out of date;
   it is left as `main` has it.
2. On this Windows machine one row of `src/config/shadowCpuQuoteIntegrityFlags.test.js` is red in the working tree,
   on `main` too: it matches a line break as `\n` in a file the Windows checkout holds with `\r\n`. It is green on
   Linux and in CI.
3. Under a loaded machine three rows of `api/forge/parse-signal.test.js` and one of `src/config/backingBetaFlags.test.js`
   timed out once; alone they pass. Not this change.
4. Two older files print a player's id to the log when a write of theirs fails
   (`api/_utils/sharedResearch/store.js`, `api/_utils/playerSpend/store.js`). The job now reaches them with nobody
   watching. Not changed here (section 6).
5. In the first full run in WSL one row of `api/_utils/filmTape/tapeAstraReview.test.js` ("F9: the scanner's census of
   the tape's write sites") timed out. That file's 50 rows take about 27 seconds alone on Linux; it passed alone and
   in the second full run (section 14). Not this change.
6. On Windows, under a loaded machine, one row of `api/_utils/planChecks/planChecks.guards.test.js` timed out once
   after the merge of `main`; alone it passes, 53 of 53, and it is green on Linux. Not this change.

## 19. The follow-up of 24 Dec 2026: questions 13 and 15, and four small things

The plan thread's page of 24 Dec 2026 (11:55 AM CT) accepted session 3 as built, answered the fifteen questions of
section 17, and asked for one small follow-up: close questions 13 and 15, take the seventh reader's three notes, two
log lines, one stale comment, "Nothing else". This section is that follow-up's record. Sections 1 to 18 stand as
written for the code of pull request 1234; where this section says otherwise, this one is the later. Branch
`claude/direction-plans-job-2`, cut from main `7d0791646` once pull request 1234 was read as merged on GitHub (merge
commit `8134c9797`). Commits: `7b899560f` (the change and its rows), `4ecd92632` (two more rows), `2cbc7263e` (main
`0d64b1a60` merged in: pull request 1232, which touches none of these files), `158a7d75a` (the fresh review's notes: two rows and three comments, no product code), and the commit that
adds this section. Nine files changed. The
route's file `api/forge/shared-research.js` is not touched, nor any of the six examined files, nor a guard list. No
line a player reads is added or changed. The job's switch stays off.

### 19.1 Question 13: one pass, one try

**Before.** The settling added one to the job's count each time its function ran. The store's library runs the
function again when a commit's answer is lost, so one pass could count several tries (section 17, question 13).

**Now.** The run's block holds one more field beside `jobTries`: `jobTryPass`, the moment the pass that counted last
began. A settling that finds its own pass on the block adds nothing: `api/_utils/directionPlans/store.js:336`
and the line under it. The advance hands the start of its request as the pass
(`api/_utils/directionPlans/advance.js:259`); for the job that is the start of the pass's
function, the same for every run of that pass and different for the next pass a minute later. Handed no pass, the
settling's own moment stands for it, and that moment is one value for every run of the function inside one call.
Whatever moves the run takes both fields off (`api/_utils/directionPlans/run.js:150`).
VERIFIED by rows: `api/forge/shared-research.run.route.test.js:3721`,
`api/forge/shared-research.run.route.test.js:3753`,
`api/forge/shared-research.run.route.test.js:4093` (the store
runs every settling one and four more times: five passes still make five tries, and the job leaves the run at the
fifth pass, not the first), `api/forge/shared-research.run.route.test.js:4373`,
and `api/_utils/directionPlans/job.test.js:174`.

**Left as it was, and said in the code.** The run's older count `idleTries` is still added to by each run of the
function. Nothing reads it (VERIFIED by the follow-up's reviewer for the folder `api/_utils/directionPlans` and the
route's file; the row above pins its value as known). The letter asked for the job's count.

**KNOWN, pinned (review QA-3).** Whatever moves the run takes the pass off with the count. So when a screen's move
lands between a settling's commit and the store running that settling again, the second run counts one try anew, on
a run that has just moved. The count stands at one, as it did before the follow-up
(`api/_utils/directionPlans/store.js:304`;
`api/forge/shared-research.run.route.test.js:3815`).

### 19.2 Question 15: the mark of waiting for paid research

**Before.** A run marked as waiting for paid research while the switch could not be read, then given up by the job
after five openings that threw with the switch on, kept the mark. Its player read "Research is paused right now."
while research was on (reviews NA-2 and OA-2).

**Now.** The sixth reader's line, as it wrote it, in the place it named: where the job counts a try, an old `paused`
mark is taken off (`api/_utils/directionPlans/store.js:337`); a wait this very
try met is written just after, as before. The row that pinned the old behaviour moved with it
(`api/forge/shared-research.run.route.test.js:4396`, two cases: the switch could not
be read, and the switch was off): the job gives the run up without the mark, and the player's view carries no line.
Eight more cases say when the mark goes and when it stays
(`api/forge/shared-research.run.route.test.js:3788`): it stays on a try
that is not counted (a screen's, a try that waits for the day, a first paused try with the switch not read as on),
and a month's or a day's wait is never taken off this way. Only a counted try takes the mark off: the same settling
run again leaves a mark another request wrote meanwhile
(`api/forge/shared-research.run.route.test.js:3799`,
added for review QA-2, whose planted bug had passed every row).

**What the code does not know (review QA-5).** The mark is also written when the player's own ledger cannot be
read. If that fault lasts and a counted try ends another way (an opening that throws), the mark goes although
research is still paused for that player. It changes the line the player reads only: nothing is paid, and the next
request that meets the pause writes the mark again. Said in `api/_utils/directionPlans/store.js:310`.

**What the line changes besides (found by the builder, pinned, for the founder to know).** The pass reads the
paid-calls switch only when a run to advance carries the mark
(`api/_utils/directionPlans/job.js:307`). A counted try now takes the
mark off, so the next try that ends paused is a first one again, and free. A run whose tries end paused (the
player's ledger cannot be read, the switch on) and otherwise (an opening that throws) in turn is asked **ten** times
before the job leaves it, where it was six. No step runs in any of them and nothing is paid. Pinned:
`api/forge/shared-research.run.route.test.js:4435`; said in
`api/_utils/directionPlans/job.js:72`. Both figures leave waits for the day out
(review QA-4): a wait for the day is not counted and is written over the mark, so the next try that ends paused, on
a later New York day, is free again; at most one such a day, inside the run's seven days, and it was so before the
follow-up too (`api/_utils/directionPlans/job.js:72`). KNOWN besides: a mark another request
writes between the pass's read and the settling is taken off the same way, with no reading of the switch behind it;
the next request that meets the pause writes it again.

### 19.3 The seventh reader's three notes

- **PA-1** (a failed first case left its stalled request running into the second): the row's body is in a
  try/finally that lets the held step go and ends the stalled request
  (`api/forge/shared-research.run.route.test.js:4792`). VERIFIED
  on Linux by a probe on a scratch copy of the file: with the first case's wait cut to 50 ms, the first case is red
  and the second green; with the finally's two lines taken out as well, both are red.
- **PA-2** (KNOWN LIMITS (1) said "when that false try is the FIFTH" after three events, and only one can lead
  there): rewritten (`api/_utils/directionPlans/advance.js:82`).
- **PA-3** (the comment said the default five seconds "are too few"): now "leave too little room", with the
  reader's figure.

### 19.4 The log lines

The letter named one line in each of two files. `api/_utils/sharedResearch/store.js` held **three** lines that
printed a player's id, two of them with the failure's message. All three now print the session, the step where there
is one, and the failure's name (cut at 40 characters) and code, by one small private helper
(`api/_utils/sharedResearch/store.js:108`;
`api/_utils/sharedResearch/store.js:652`,
`api/_utils/sharedResearch/store.js:706`,
`api/_utils/sharedResearch/store.js:960`). The session's document holds its
player, so the reservation can still be found from the line. The file is not one of the six examined files.

`api/_utils/playerSpend/store.js` is **left as it is**, by the letter's own condition ("Only if the change is the log
line alone"). Its lines are the ledger's own refusal and alarm lines (`api/_utils/playerSpend/store.js:64`,
`api/_utils/playerSpend/store.js:71`): they print a refusal's code and the player by design, not a thrown error's
message; the functions have no session in hand, only the operation's id; and two rows of its own test pin the
player's id in the refusal line (`api/_utils/playerSpend/store.test.js:213`,
`api/_utils/playerSpend/store.test.js:244`; the reviewer found no row that pins it in the file's two other lines).
A change there is a change to the ledger's log format and its tests, not a log line alone.

Seen, not changed, for the founder (19.9): other lines of `api/_utils/sharedResearch/store.js` print an error's
message, with no player id in the line itself (review QA-1); and the ledger's own lines in
`api/_utils/playerSpend/store.js` and `api/_utils/playerSpend/refusals.js` print the player's id, two of the latter
with an error's message (review QA-6). They are outside the letter's item.

### 19.5 The stale comment

"75 of the 104 admitted calls" is now the measured figure, with what the others do
(`api/cron/schedulerGuard.everyHandler.test.js:197`): 112 admitted calls over the list's 58
handlers, 77 start work, 35 answer first (a switch that is off or a time window: 14; a missing parameter: 14; a
method served only after the guard: 7). VERIFIED by a count on Windows and the same count on Linux (Node 20.20.2,
TZ=UTC), each on a scratch copy of the test that states its tally.

### 19.6 Rows that fail under today's code

The letter asked for "Tests that fail under today's code". VERIFIED on Linux (Node 20.20.2, TZ=UTC): the branch's
three changed test files, run against main's product code (`0d64b1a60`) from scratch copies beside the originals:
434 rows, **16 fail**, 418 pass. With the change, all 434 pass.

| Test file | Rows that fail under main's code |
| --- | --- |
| `api/forge/shared-research.run.route.test.js` | 11: one pass, one try; the settling counts by the pass it is handed; the store runs every settling again (two cases); a slow store; the mark is taken off by a counted try that met no wait; the job gives the run up without the mark (two cases); the settling run again for a try that took the mark off; the ten askings; the refused step's log line |
| `api/_utils/directionPlans/job.test.js` | 1: the job's count is taken off whole, the pass with it |
| `api/_utils/sharedResearch/store.spend.test.js` | 4: the three log lines, word for word (the failed read with a code and without one, the closer handed no attempt, the failed close) |

The other rows of the eight cases on the mark, and the rows on a try that is not counted, pass under both: they say
what did not change.

### 19.7 Planted bugs on the changed lines

33 bugs, planted one at a time on the changed product lines of commit `4ecd92632`, each run against the folder
`api/_utils/directionPlans` and the run's route test (F01 to F31) or the two spend tests and the run's route test
(F40 to F49). **33 of 33 caught**; none crashed, none timed out. Every planted file was put back and checked equal
to the commit, byte for byte.

| Bugs | File | What was planted |
| --- | --- | --- |
| F01 to F06, F17, F18 | `api/_utils/directionPlans/store.js` | the pass never looked at; not written; the check turned round; the handed pass ignored; nothing standing for a pass not handed; the block given the settling's moment; a counted try adds two; the first pass's name kept for ever |
| F07 to F10, F12 | the same | a counted try leaves the mark; takes any wait off; takes the month's wait off and leaves the mark; a screen's try takes the mark off; the mark taken off only when this try met the pause |
| F13 to F16 | the same | a screen's try counts as the job's; a try that waits for the day counts; a paused try never counts; a paused try always counts |
| F20 to F23 | `api/_utils/directionPlans/run.js` | a move takes one of the two fields off and leaves the other (both ways); a block holding only one field is handed back as it is (both ways) |
| F30, F31 | `api/_utils/directionPlans/advance.js` | the advance hands no pass; it hands the settling's moment as the pass |
| F40 to F49 | `api/_utils/sharedResearch/store.js` | each of the three lines names the player again; two carry the message again; the code not printed; the message in the name's place; a stray space when there is no code; the name not cut at 40 characters; the session not named |

The ids F11 and F19 were never used: the list holds 33 bugs.

After the review, the one bug of the reviewer's that had passed every row (its M10: the mark also taken off when the
same settling runs again) was planted on the final code `158a7d75a`: caught by the row added for it, 1 red of 678,
and the file put back equal to the commit. The two product files that changed after the battery's commit differ from
it in comment lines only (0 other changed lines), so the 33 stand for the final code.

### 19.8 Checks run on the final code

The code was frozen at `158a7d75a` before these ran. The commit after it adds this section and the review record's
section 12: two files under `docs/audits`, nothing else.

- **The full suite, once, in WSL** (Node 20.20.2, TZ=UTC, 8 workers, under the suite lock, nothing else running) at
  `158a7d75a`: **exit code 0**. Its lines, as printed:

  ```
   Test Files  2035 passed | 16 skipped (2051)
        Tests  55650 passed | 231 skipped (55881)
  ```

- **The lint gate** in WSL at `158a7d75a`: exit code 0, no line printed.
- **The follow-up's own test files** (the folder `api/_utils/directionPlans`, the run's route test, the two spend
  tests, the scheduler guard's test: 9 files): 934 of 934 on Windows at `158a7d75a`; 932 of 932 on Linux at
  `2cbc7263e`, before the review's two rows, which then ran on Linux inside the full suite.
- **Planted bugs:** 19.7. **Rows that fail under main's code:** 19.6. **The stale comment's count, the probe of the
  stalled row:** 19.5 and 19.3, both on Linux.
- **The merge:** main moved by one merge after the branch was cut (pull request 1232). It is merged in (`2cbc7263e`)
  and touches none of the nine files; every check above ran on the merged tree.

**Not run:** the rules suite (the follow-up changes no rule and no rule test), a build, the full suite on Windows,
and anything against a real store: that the store's library runs a settling again after a lost answer is the
earlier readers' reading of it, imitated in the rows, not seen live.

### 19.9 For the founder

1. **The human note in the guard list.** `api/_utils/compositionProtectedStoresAllowlist.json:971` describes what
   the settling writes. It names `jobTries`; it does not name `jobTryPass`, nor that a counted try of the job's can
   take a pause mark off. The builder did not edit a guard list without leave. Proposed, a note only, no entry added
   or removed: after "`jobTries`" add ", and from the follow-up of 24 Dec 2026 the pass that counted last,
   `jobTryPass`", and after "why it waits (the day's steps, a pause, the month)" add "; a counted try of the job's
   takes an old pause mark off".
2. **Ten askings, not six** (19.2): a consequence of the sixth reader's line. Nothing is paid.
3. **`api/_utils/playerSpend/store.js` left** (19.4).
4. **Review QA-1: the other message-carrying lines of `api/_utils/sharedResearch/store.js`.** Five lines there
   still print an error's message, one of them cut to 200 characters (VERIFIED by reading:
   `api/_utils/sharedResearch/store.js:459`, `api/_utils/sharedResearch/store.js:767`,
   `api/_utils/sharedResearch/store.js:920`, `api/_utils/sharedResearch/store.js:925`,
   `api/_utils/sharedResearch/store.js:955`). None prints a player's id itself, but a store's message can carry the
   path of the player's ledger, which holds the id. By the reviewer's reading three of them (920, 925, 955) are on
   the failure of a write that touches a quota or a ledger document (ASSUMED: the builder did not trace it). The
   reviewer's fix is the same small helper on those three lines. Not done: the letter named the lines that print a
   player's id, and "Nothing else". A yes makes it one more small change.
5. **Review QA-6: the ledger's own log lines** in `api/_utils/playerSpend/store.js` and
   `api/_utils/playerSpend/refusals.js` print the player's id by design. Whether the ledger's log should name the
   player at all is the ledger's owner's to rule; nothing was changed.

### 19.10 A rule the builder broke, and what was done

The standing rule of 23 Dec 2026 allows no folder-wide copy over `scripts/experiments`. The builder's scratch
snapshot tool, carried over from session 1, archived the whole tree. Over the three days of this build it made 89
such copies in the session's scratch folder (84 in sessions 1 to 3, five in this follow-up: four for the planted
bugs and one of main). Found on 24 Dec 2026 during this follow-up. The folder was removed from all 89, the tool now
leaves it out and stops if it finds it, and the one reviewer of this follow-up worked on a copy made without it.
In this follow-up no command of the builder's searched, compared or printed anything in those copies. What the
readers of sessions 1 to 3 did on theirs is in those sessions' records and was not checked again here.

### 19.11 After the plan thread's reading (24 Dec 2026, 2:02 PM CT): accepted, two adds

One commit, `a0b75b39d`, nothing else changed. (1) The two clauses of 19.9 item 1 are in the guard list's note, word for word (`api/_utils/compositionProtectedStoresAllowlist.json:971`; a note only, no entry added, removed or renamed). (2) Of the five lines of 19.9 item 4, the three that sit on a write touching the player's count or closing the ledger's step now print the failure's name and code by the same helper (`api/_utils/sharedResearch/store.js:920`, `api/_utils/sharedResearch/store.js:925`, `api/_utils/sharedResearch/store.js:955`), with a row each (`api/_utils/sharedResearch/store.spend.test.js:580`, `api/_utils/sharedResearch/store.spend.test.js:588`, `api/_utils/sharedResearch/store.spend.test.js:648`); the two other lines (`api/_utils/sharedResearch/store.js:459`, `api/_utils/sharedResearch/store.js:767`) and the ledger's own lines stay, as ruled. Items 2 and 5 of 19.9 are accepted as written limits. So this section's opening "nor a guard list" holds up to `84cc477ee`: from this commit one guard list's note is changed, on the plan thread's word.

Checks at `a0b75b39d`, VERIFIED: the three rows fail under the lines as they were (3 red of 52) and pass now; the touched tests on Windows (the spend test, the composition guard's scan test and the follow-up's other files: 10 files, 967 of 967); on Linux (Node 20.20.2, TZ=UTC) the same 10 files, 967 of 967, then every test folder that reads the two changed files: 273 files, 9,090 of 9,090; the lint gate on Linux: exit code 0. No second full suite and no second reviewer, as ruled: the full suite's result of 19.8 is for `158a7d75a`.
