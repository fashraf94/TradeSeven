# Beta task 3.1, what wakes research: the review of session 2's build

Dates: 21 and 22 Dec 2026, US Central. The build record is `20261221_PLAN_WAKE_SESSION2_BUILD.md`. Reviewed at `20c359f3a` (47 files, about
3,000 lines added: over the threshold of `BUILD_RULES` section 2).

**The verdict: no blocker.** The review's worthwhile findings are fixed, each with a row that fails without the fix; the rest are listed
below with why they were left.

**The review by a fresh session on a different model, which the founder's go asked for, ran on 22 Dec: its own heading is at the end.** The
reviewers in between were subagents of the building session, on its own model.

## How the review ran

- Three independent lenses, each on its own full `git archive` snapshot, read-only on git and the shared tree, each given the founder's three
  pages word for word: A, the rulings and the domain; B, the store, races and failures (with the database emulator); C, the fences, privacy
  and darkness.
- Two refuters, each on fresh snapshots of the reviewed commit and of the fixes. Each tried to disprove every finding, then to break every fix.
- Planted bugs last, on the final code (the build record, section 1, and below).
- An explicit `vite build`, lint, the emulator suite and the full suite on the final code.

## The findings, and what was done

| Id | Severity | Finding | Verdict | What was done |
|---|---|---|---|---|
| A-1, C-4 | Should fix | The night's record was not counts only: a partial night kept the first run's answers, and kept them for good when both runs ended partial | Confirmed | Fixed: the last run scheduled for the night keeps none, and the texts say what is held until then. The founder accepted it on 22 Dec (build record, section 4, item 1) |
| A-2, B-4 | Should fix | A plan followed or stopped between the two runs made the second run ask for every symbol again; a symbol already read could end the night as failed | Confirmed | Fixed: answers are held by symbol |
| A-3 | Should fix | The second run of a partial night forgot an ended plan, so the finished record contradicted itself | Confirmed | Fixed for a plan with wakes |
| A-4 | Should fix | A reinstated heads-up loses the other date it had read | Confirmed | Reported at first, as session 1's accepted rule. Fixed on the founder's answer of 22 Dec: every date read is kept with its night (build record, section 4, item 3) |
| A-5 | Should fix | A wake keeps the failed read of the run that made it, though the second run read the symbol | The behaviour confirmed; arguably no defect | The texts corrected; task 3.2 is told to make its own read |
| A-6 | Minor | A stored wake with no state is never found | Partly: it is seen when the history or its id leads to it | Said in the code and the build record: the database cannot answer for a missing field |
| A-7, B-1 | Should fix before the switch | A check that runs between the two runs can be paid for twice | Confirmed | The reader's text tells task 3.2 never to pay twice for one plan and night, and how. The rule itself is session 1's |
| A-8, B-6 | Minor | An open request with no plan of that player's was counted nowhere; wakes of missing plans were not printed | Confirmed (the wakes were counted, not printed) | Fixed: both counted, stored and printed |
| A-9 | Minor | The summary promised a later run when none was left | Confirmed | Fixed. One damaged plan with an open wake is still counted unreadable twice |
| A-10 | Minor | A re-check's document names the first wake but not its night | Confirmed | Reported at first. Fixed on the founder's answer of 22 Dec (build record, section 4, item 4) |
| A-11, C-7 | Minor | Two stale comments, one untrue sentence in the allowlist | Confirmed, by reading | Fixed |
| B-2 | Should fix | Two overlapping runs, or a saved commit whose answer was lost, left a finished night `partial` | Confirmed, on the emulator | Fixed: what is there already, from the same night and `rev`, is no failure |
| B-3 | Should fix | The night's record counted one run twice after a lost answer; one plan retried for minutes could cost the whole record | Confirmed | Fixed. After a run cut off before its record, "wakes made" counts only the finished runs: said, not fixed |
| B-5 | Minor | A damaged document in a wake's place held back all of its plan's writes, every night | Confirmed | Fixed: its place is taken, the rest is written, and it is counted and logged |
| B-7 | Minor | The decision takes about 35 seconds of computing at 5,000 plans | Confirmed (37 seconds on this machine) | Left: the pilot has a handful. To be looked at before thousands of plans |
| C-1 | Should fix | The census row "no model call is reachable" could not see one of the repo's paid search clients | Confirmed | Fixed: the row now lists the hosts and the files that may make a request |
| C-2 | Should fix | A route naming the collections itself was seen by no guard | Confirmed | Fixed: a row names every shipped file that names them |
| C-3 | Minor | A write by a plan document's own method was not seen | Confirmed | Fixed: every write call is listed |
| C-5 | Minor | A database failure logged only "Error" | Confirmed | Fixed: its number as well, never its message |
| C-6 | Minor | The build record was cited before it existed | True | This pull request adds it |

## What the refuters found in the fixes, and what was done

| Id | Severity | Finding | What was done |
|---|---|---|---|
| V-1 | Should fix | The new census row for C-3 still passed with the reviewer's own bug planted | Fixed: any argument is seen, and five planted lines hold it |
| V-2, W-1 | Should fix | "The morning's last run" was a time of day. A night before a holiday has two mornings (11 nights to the end of 2027, the first 24 Dec 2026), so its answers were dropped a day early | Fixed: worked out from the calendar (`model.js`, `runLeftFor`), checked against a list of every run for a year |
| V-3, W-2 | Should fix, text | "Start after the second run" is wrong on those nights, and a wake that is only refused comes back the next night | Fixed: close the later wakes under the first check's id |
| V-4 | Minor | Two gaps in the job's lists of hosts and requests | Fixed: one file is left out of the host list only, and each request call is listed |
| V-5 | Minor | Two wrong labels in the night's summary; a request with no id counted twice | Fixed |
| V-6, W-7 | Minor | Seven planted bugs in the fixes that no row caught | Rows added for six; the seventh (a timer left running) harms nothing |
| W-3 | Minor | A damaged document in the place of a request's own wake used the request up with no check | Fixed: the request stays open and is counted |
| W-4 | Minor | "Wakes made" can read too low after an overlap or a lost answer | Said, not fixed (build record, section 9) |
| W-5 | Minor | One wake with an impossible plan id stopped the whole night | Fixed |
| W-6 | Minor | Two runs in the same millisecond could drop the second's record | Fixed |

A last short pass by the second refuter over those fixes found two more, both fixed:

| Id | Severity | Finding | What was done |
|---|---|---|---|
| X-1 | Should fix | The fix for W-3 stopped the whole night when a plan and a request were both stored under another's id | Fixed, with a row that holds both |
| X-2 | Should fix, text | Task 3.2 must close such a wake under the first check's night too, or a report that moves is never checked | Fixed in `reader.js` and the build record, section 5: wake by wake, because a plan can also hold a newer wake that is still owed its check. A row of `run.test.js` walks it |

The same pass compared `runLeftFor` with a list of every scheduled run at 72,424 moments to the end of 2027: none wrong. X-1 and X-2's
fixes were not sent back to a refuter; their rows and the planted bug for X-1 cover them.

## What the lenses found right

- **A**: every scheduled run of 2026 and 2027 decides the session before its day, in both seasons, holidays and half days included; D-10's
  edges; 51 made-up partial nights end with the same wakes and requests as one full run; what the job hands the rules matches the read contract.
- **B**: 110 made-up worlds of 14 nights, with first runs killed, failed or doubled, end with the same wakes as one good run; no query needs a
  composite index; a plan, wake or request that moved after the read is refused inside the transaction.
- **C**: the switch comes before the database handle; no key, player, plan or symbol in an answer or a log line; no rule above or below opens
  the three collections; the removal finds a wake whose plan is gone; nothing of the nightly prices, the event record or the plan store is
  reachable from the job.

## The planted bugs

Run last, on the final code. Each plant changes one thing, runs the rows that should notice, and is put back.

| Set | Planted | Caught |
|---|---|---|
| The store, the run, the reader, the request, the job file, the calendar, the script (run again on 22 Dec, on the changed code) | 96 | 96 |
| The founder's three changes of 22 Dec: 5 in the first, 14 in the second, 8 in the third | 27 | 27 |
| The fresh review's fixes, F-1 to F-4 (F-5's is among the fences) | 19 | 19 |
| The fences: real files edited in a snapshot tree (the schedule, the guard's list, the switch, the peer map's terms, the nightly prices, the event record, the routes, the removal, the write allowlist; run again on 22 Dec with main merged in) | 27 | 27 |
| `firestore.rules`: each of the three blocks opened to signed-in players, on the emulator | 3 | 3 |

The first run of the 96 let 2 through (a late failure changing the night's counts; a request with no id counted twice). Both got a row, and
both were then caught. One of the fences' was at first a bad plant: it removed a comment, not the job's line on the guard's list. Re-cut, it was
caught. The go's own list is covered: the switch off takes no database handle; no secret, nothing done; a write after the plan's `rev`
moved; a past night rewritten; a failed earnings batch read as "nobody reports"; the map read from elsewhere; a late wake paid for a report
from before the plan existed.

## The fresh review: a session of its own, on a different model (`claude-sonnet-5-6`), 22 Dec 2026

It reviewed `1da01ae6a`, read only, with the founder's four pages word for word and both records. It changed nothing and pushed nothing. It ran
690 made-up worlds of 28 nights through the real job, store and reader (about 4,400 paid checks), with task 3.2 played as the reader's text
tells it. **Its verdict: no blocker.** Five findings. The building session (`claude-opus-5-6`) ran each example again on the reviewed code;
all five held, and all five are fixed.

| Id | Severity | Finding | What was done |
|---|---|---|---|
| F-1 | Should fix (founder's call) | One report could be paid for twice: a check that ran after the report did not count when it had been asked for before the report's day | Fixed in `rules.js` (`ranSince`). It changes what session 1's record, section 4, item 6 calls "a check since": see the build record, section 4, item 7 |
| F-2 | Should fix | R-4 dated a first check by the night it was asked for, not the night it ran, when another check had answered the report | Fixed in `rules.js` (`checkNightOf`): the night it ran; while it is owed, still to come |
| F-3 | Minor | On a night a plan could not be judged, the dates its waiting wakes read were not kept | Fixed. The texts now say what a night with no entry means, players not admitted included |
| F-4 | Minor | Two runs at the same moment with two different answers: the dates of the one that saved second were lost, unsaid | Fixed in `store.js`: they are added to the list as it is stored, so both stay. This also replaces a refusal in this session's own earlier change |
| F-5 | Minor | The peer map's fence did not see the job passing a map reader on in one line. The job never did | Fixed in `peerMap.test.js`: the map named anywhere but in an import line is seen; four planted lines hold it |

**The founder confirmed F-1's rule on 22 Dec 2026.** The reviewer had marked it the founder's call, and says that F-1 and F-2 both come from session 1's
rules, which the go accepted as built. The building session fixed both, because the page says to fix what the review confirms and R-7's own words
are "no check since". The rule confirmed: a check that ran on or after the report's session counts as "a check since", even if it was asked for earlier.

**The rows came first.** On the reviewed code the 16 rows written for these findings failed, and the two that were meant to hold passed (a
check that ran before the report; an older check still owed). Every older row passes unchanged, but four of this morning's on F-4, which had
expected a refusal where both answers are now kept.

**What the reviewer's own trial fix would have missed.** A check asked for more than five sessions before the report was read from the
database and then left out by the rules. The rules now use the whole quarter that is read; a row holds it.

**The reviewer's own scripts, run again on the fixed code:** each of its examples pays once and keeps every date. In 120 of its
made-up worlds, the very same ones, the reviewed code paid twice for one report 3 times; the fixed code never did. One line of its output is the same on both: in one world a stock
reported a third time with no fiscal period given, and got no earnings check of its own (session 1's record, section 4, item 8).

**What it could not break:** any write to a plan or the event record (none in any world); a due check date without its wake; a due request left
open by a finished run; a wake for a report from before the plan; the switch, the scheduler's secret, the closed collections and the removal
(by reading). **What it did not reach:** the full and emulator suites (run by the building session: the build record, section 1), the real
database library, runs cut off part way through a plan's writes, a plan whose making cannot be read. The older rows cover the last two.

The fixes were not sent back to a reviewer. Their rows, 20 planted bugs and the reviewer's own scripts cover them.

One row of the emulator suite failed on its first run after the fixes, while other work was running on the machine: the emulator had closed one of
two transactions that met, with a message of its own that the database library does not retry (by the library's own source, it does retry the live
database's message for a transaction that expired). Four runs of that file alone then passed. The two rows that run a whole night twice at
once now make such a run again, once, and say so. Were it ever to happen live, that run stops with `[planWake] run failed` before the night's
record, and the next run finishes the night.
