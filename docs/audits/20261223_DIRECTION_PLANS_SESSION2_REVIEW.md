# Plans from a direction (server), session 2: the fresh review

Dec 23, 2026. Branch `claude/direction-plans-2`. The code this record describes is `5d460593c`. The build record is
`docs/audits/20261223_DIRECTION_PLANS_SESSION2_BUILD.md`.

## 1. Verdict

Six fresh readers read this build, where the founder asked for three. Every finding is either changed in the code, held
by a new test, or left as it is and named in the stop report, with a question where it is the founder's to rule. None is
open.

The finding that mattered most came from the reader the founder asked for by name (session 1's late fixes, the give-up
rule and the busy rule): the busy rule stands, and the give-up rule did not hold in three cases. It is rewritten, and
the rewrite was read twice more.

364 planted bugs were run against the final code. All are caught on the final commit. One of them survived its first
run and got the test row it lacked (section 6).

What no reader read: the last code change (the order of the tab's two lookups for runs) and the last test row.

## 2. Who reviewed, and how

Six fresh readers on Sonnet 5.6, none of whom had seen the code. Each got a full copy of the commit it read (a whole
archive, so the repo-wide guards could run) and the founder's pages word for word, not a summary of them. Each was
asked for findings with a `file:line` and a concrete case, and for planted bugs it believed no test would catch. The
readers named their planted bugs; the build planted and ran every one, on scratch copies, never in the working tree.

| Reader | Read | Its questions |
|---|---|---|
| A | The first commit, `ebc5657b8` | The tab's one read: what it reads, what it costs, what it can miss, who can see what |
| B | The first commit | The stored row, the evidence level, the dates and the row's words |
| C | The first commit | The lines, the log, the record of events; and session 1's late fixes |
| D | Session 1 from its first commit to `17424a137` (the founder's point 5) | The give-up rule and the busy rule |
| E | The review's fixes, `ebc5657b8` to `fc685054b` | The give-up rule as rewritten, the tab's run, the row's dates, the lines |
| F | The last fixes, `fc685054b` to `bf73b5b17` | The give-up rule as it stands, the run's day, the row, and whether the new rows bite |

**A mistake of the build, and how it was put right.** The founder asked that one reviewer be given "the diff of
session 1 from its first commit to `17424a137`". Reader C was handed the diff of session 1's first commit by mistake,
which is the code before the late fixes, not the late fixes. When the build saw it, a fourth fresh reader, D, was given
the right diff with the same two questions. Its findings are the ones that changed the give-up rule.

**A fifth and a sixth reader, beyond the three asked for.** The fixes rewrote the give-up rule, which is session 1's
merged code, and no reader had seen the rule in its new form. Reader E read the fixes alone, and found four things to
change. Those changes were again unread, so reader F read them alone. It found one corner case, which this build's own
last change had opened, and two rows the tests lacked. After F the code changed in one place (the order of two lookups
in `tab.js`), and that change is held by a row and by planted bugs; one test row was added after it. No seventh reader
read either.

## 3. The findings, and what was done

### Changed in the code

| Id | What the reader found | What was done |
|---|---|---|
| P2A-2 | The tab's `run` missed a run still open that began before the days the tab asks for, though a start is refused on it | A third query asks for the open run by its mark, whatever day it began |
| P2A-5, P2B-4 | A row is stored once, so its "next check" and "next report" could be days in the past; a followed row named the day its form set, not its plan's own | A day already gone is not said; a followed row names its plan's own next check |
| P2A-6 | In the week the clocks go forward, seven times 24 hours reaches the eighth calendar day back: a row was dropped for its last half hour | The store is asked for today and the eight days before it |
| P2B-1 | "Whether a report falls inside the span" (the build prompt's ruling 9) was not stored | Stored as `risk.report`, with why when it is not known |
| P2B-5 | A date a year away showed no year | The year is written outside the twelve months around the read |
| P2B-6 | A test date or a report that had already passed when the form finished was taken as the end date | A date that is not ahead on the finish day is no end date |
| P2B-7 | A night with the stock's move and no rank showed neither | The move is shown beside "Not known yet" |
| P2B-8 | The read of the nightly facts had no deadline, so a slow store could hold a finishing step | A deadline of 1.5 seconds; the row is then stored with no risk word |
| P2C-1 | The month's new line was also said when the month ran out in the first look | Built to the letter: only "when the plans would open". The stop report asks whether the first look should say it too |
| P2C-2 | Lines written by this session carried no DRAFT mark | Marked: the span's three words and the four health words |
| P2C-5 | A store error's message could reach the log from the nightly facts' read | The log holds the error's code or kind only |
| P2C-6 | Another form of a direction inherited the first session's count of gaps in the record | It starts with none |
| P2C-8, P2C-9, P2D-1 to P2D-4 | The give-up rule: a failure whose note was never written, a paid read whose save was lost, and a dead step whose retakes were refused each left a plan neither moving nor given up; a count could also outlive a move | The count belongs to the step the form stands at (the build record, section 7) |
| P2E-1 | A run that took longer than the days the tab asks for read as null at the moment it ended, which is when the screen reads the tab | A closed run's `day` moves to the Eastern day it ended |
| P2E-2 | An ended plan's row still named a next check, though ended plans are checked no more | It names none; its test's date and the company's report stay |
| P2E-3 | A dead step already counted was counted again against a step that never ran, when the form was moved with no step taken | It is counted once |
| P2E-7 | A report on the very day the form finished was left out of "inside the span" | It is inside; one before that day is not |
| P2F-1 | The tab sent its two lookups for runs side by side (the open run; the runs by the day they ended). A close moves a run from the first to the second in one write, so a close landing between the two could hide the run from both for that one read. The build's own change of the same day (a new run has no day) had opened it | The two lookups are made one after the other, the open one first: the run is in at least one of them. No more documents are read. A route row lands a close just before each lookup |

### Tests only (the code was right)

| Id | What the reader found | What was done |
|---|---|---|
| P2A-1 | The tab's test double threw outside any promise, leaving an unhandled error that the build's own sweep had hidden (its filter looked for failed tests only) | The double fails a read when it is sent; the sweeps now look for unhandled errors too |
| P2F-2 | A closed run's day taken from the moment the close was written, not from when the run ended, passed every test | A row: a run the week stopped, closed a week later, has the day it ended |
| P2F-3 | A new death of a step, after the form had moved on from a death already counted, could be marked as seen and never counted, and every test passed | A row: the new death is counted, once |
| The readers' planted bugs | 31 planted bugs the readers believed no test would catch. Two of reader F's were run by the reader and did pass every test (P2F-2, P2F-3, above) | A row for each (section 5) |
| P2A, planted bug 4, its second place | With the owner check taken off the read of a run's other plans, every test passed. Found by the battery, late: the build had written a row for the first place only | A route row plants the fault (a session listed by the run that is not the player's own) and holds the check. The last commit; tests only |

### Left as it is, and named in the stop report

| Id | What the reader found | Why it stays |
|---|---|---|
| P2A-3, P2A-4 | `blocked` says "paused for today" in two cases where a start would be let in | Saying it before the tap saves the player one of the day's two. The comments now say what a start does, and two route rows pin it. A question for the founder |
| P2A-7 | `usedToday` before the note is accepted has no give-back | Before the note no run can exist |
| P2B-2 | A fact's second cited finding is counted as a source | Phase 0 counted it and the founder accepted the count; no form of the 350 changes level without it. A question |
| P2B-3 | The "does not state" pattern misses some wordings and can hit others | It is the Phase 0 pattern the founder accepted. Every word of it is now pinned. A question |
| P2C-3 | The address limiter's own line is not in `lines.js` | It is the shared older line, sent before the route is reached; it does not end with "Try again" |
| P2C-4 | Two closes leave no log line under the run's own id | Said in the founder's note on the log |
| P2C-7 | The founder's own raw answer for a ticker off the list still carries `word` and `reason` beside the fixed line | An invited player's does not; the older form reads those fields |
| P2D-5 | Any `invalid_intent` reads as busy; an open that keeps answering "not now" is never counted | Session 1's rule, accepted; no case found that reaches it |
| P2E-4 | A count written before counts named their step can be carried to a new step | Only a run open at the deploy with a count on it; none can exist unless session 1 ran live |
| P2E-5 | A step whose save is lost is run, and paid, on every advance inside the 35 seconds of one try | The founder accepted tries counted 35 seconds apart; bounded by the day's steps and the month. A question: should such a plan wait 35 seconds before its next try |
| P2E-6 | A span that ran to a report still says "Up to three months" after that report | The span is set once, when the form finishes (the build prompt's ruling 9) |
| P2F-4 | A step that began one second after a refused try and then died is counted as a second try when it is found dead, 36 seconds on: the two counts are 35 seconds apart, the two attempts were not | A death is a real attempt of its own, and giving up still takes more than a minute. Session 1's rule, unchanged |
| P2F-5 | A run that session 1's code closed has no `day`, so the tab never shows it as the last run that ended; on the day of the deploy such a run, if it finished nothing, is also missing from the tab's give-back (the start's own rule still counts it) | Only runs made on session 1's code before this is deployed. Said in the stop report |

## 4. The founder's to rule

Each is a question in the stop report, with a default.

## 5. The readers' planted bugs

Each reader was asked for planted bugs it believed no test would catch on the code it read. Readers A to E named theirs
by reading the tests; reader F ran its twelve, and two of them passed every test (P2F-2 and P2F-3). The build cut every
one again as a planted bug of the final battery. All 31 are caught on the final code. The ids are the battery's.

| Reader | The planted bug it named | Its id in the battery | On the final code |
|---|---|---|---|
| A | The tab asks for today's runs only, so yesterday's last run is gone | Y41 | Caught |
| A | An invited player over the request limit reads the older line, which ends "try again" | Y46 | Caught |
| A | The slower road (no index) does not keep to the days asked for | T04 | Caught |
| A | A read by id takes a session that is not the player's own | Y42, Z09 | Caught |
| A | A followed row's end day and leaving day are London's, not New York's | Y35, Y36 | Caught |
| B | The sources' ages are counted back from London's day | Y26 | Caught |
| B | The span is counted from London's day | Y27 | Caught |
| B | Another night's facts are taken as this night's | Y14 | Caught |
| B | A word is dropped from the "does not state" pattern | Y52 | Caught |
| B | The searches' own dates never reach the evidence rule | X04 | Caught |
| C | The log never says busy | Y50 | Caught |
| C | The log never says how many plans were left out | Y51 | Caught |
| D | Only the other plans are looked at for a step in flight | Y47 | Caught |
| D | Only the first plan's dead step is counted before a retake | Y48 | Caught |
| D | A step that threw before it began reads as busy and is never counted | Y49 | Caught |
| E | A refused retake forgets the death it follows | Y65 | Caught |
| E | A count is set back by an answer that left the plan where it stood | Y66 | Caught |
| E | A first failure after a move is swallowed by the old step's time | Y67 | Caught |
| E | A try is stamped when the request began, not when its step ended | Y68 | Caught |
| F | The company's reports are not put in order | Z01 | Caught |
| F | A report on the finish day is taken as the next report | Z02 | Caught |
| F | A report on the span's last day is outside it | Z03 | Caught |
| F | A report before the finish day is inside the span | Y60 | Caught |
| F | A followed plan with no check of its own does not fall back to its stored row's | Z04 | Caught |
| F | A followed plan with no stored row throws | Z05 | Caught |
| F | An ended plan falls back to the stored row's check | Z06 | Caught |
| F | A closed run keeps the day it started | Z07 | Caught |
| F | A closed run takes the day its close was written | Y72 | Caught |
| F | A new death after the plan moved on is marked as seen and never counted | Y73 | Caught |
| F | The death the count had seen is forgotten when the plan moves | Y69 | Caught |
| F | The count is kept though no step is dead | Z08 | Caught |

Reader A's fourth names two places. Y42 was caught in the battery's run. Z09 survived that run and is caught on the
last commit, which adds its row (section 6).

Readers C and D also named, as a thing no test held, a failure whose note was never written. That is not one planted
bug but the gap in the give-up rule itself; the rule was rewritten for it (section 3), and the rows under "the count is
read from the form, not from the answer" hold the new rule.

## 6. The battery on the final code

Each planted bug is one small wrong change, made alone in a scratch copy of the code (never in the working tree). The
tests named for it are run, the file is put back and checked byte for byte, and the result is one of three: caught (a
test failed), survived (every test passed), or timed out (never counted; run again alone).

**The run, on `b2c0aca7d`, the commit of the last code change.** 355 planted bugs, on six scratch copies side by side, under the machine's
suite lock so no other session's suite ran beside it. 131 are session 1's own battery, cut again against this code; 224
are session 2's.

| Result | Planted bugs |
|---|---|
| Caught by a failing test | 352 |
| Survived | 0 |
| Could only time out | 3 |

**The three that could only time out.** Each makes the code wait: a deadline ten times longer (Y15), a read that hangs
(Y18), a turnstile that never lets a stalled holder go (S1-A12). The row that holds each can only fail by running out
of time, and the battery does not take a timeout as a catch, because a loaded machine can time a healthy test out too.
So each was run alone, twice, under the lock: both times exactly one row failed, by timeout, and it is the row written
for that bug (`tab.test.js` "a read that does not answer within the deadline…" for Y15 and Y18; `rules.test.js` "a
holder that never ends is waited for no longer than the hold…" for S1-A12). Without the planted bug the same tests
pass (48 of 48, 48 of 48, 196 of 196). They are caught.

**Nine more, and one survivor.** Eight of reader F's planted bugs and one of reader A's were cut after the run had
started, and run on the same code: eight were caught, **one survived**. With the owner check taken off the read of a run's other
plans, every test passed. The code was right; the row was missing. (Reader A had named two places for this bug; the
build wrote a row for one.) The last commit, `5d460593c`, adds the row and nothing else: a run's other plan whose
session is not the player's own is not in the tab's run. Every code file is the same blob in both commits. That planted
bug, run again on `5d460593c`, is caught by the new row.

**All told:** 364 planted bugs, all caught on the final commit: 361 by a failed assertion, 3 by a row that runs out of
time. After the runs every scratch copy was compared with the commit, file by file: none differed.

**Earlier runs of this session, for the history.** The run on `423e5bac6` had two survivors. Both showed code that did
nothing: a new run's start day that no reader read once the tab found an open run by its mark (the run now carries no
day until it ends), and one condition in the give-up rule that could never be false (taken out). The run on `bf73b5b17`
had none. One earlier run was started while another session's suite was running; it was stopped and its results thrown
away.

## 7. Not checked by anybody

- **A real store.** No emulator and no live store ran. The tab's reads, their cost and the "no index" road were run
  against a store double; that Firestore needs no index of its own making for the three lookups, and bills one read for
  each document returned, is ASSUMED.
- **A real screen.** No screen has read the tab's read. The contract is held field by field by tests; the screens'
  page of names was compared by reading the page, not the client's file.
- **The last code change and the last test row.** After reader F, the tab's two lookups for runs were put one after
  the other, and one test row was added for an owner check. No reader read either; a row and planted bugs hold the
  first, and the planted bug it was written for holds the second.
- **The limiter by internet address under the screen's rhythm.** Found by reading and run in a scratch test (not
  committed). The route tests replace the security middleware with a stand-in, so no committed test runs it.
- **The rules suite** (`npm run test:rules`): not run; no rules file and no index file is changed.
