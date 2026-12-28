# The directions-3 exam's harness: the build record

Date: 27 Dec 2026, US Central. Branch `claude/directions-3-harness`, cut from `main` at `a18336d37`. The brief: "Build prompt:
the harness for the directions-3 exam", 2:30 PM Central, and the plan thread's written go, 4:07 PM Central. Where the two
differ, the go wins. The review is in `20261227_DIRECTIONS_3_HARNESS_REVIEW.md`.

**This build cost $0.** No model call, no search, no vendor call, no request to the live site or a preview, no live
database, no secret read. The builder has not seen, opened, looked for or asked for the sealed pack. No app code, no prompt
and no fenced file changed.

## 1. The verdict first

| Point | Result |
|---|---|
| The harness | Built, in `scripts/experiments/directions-exam-run/`: 15 modules and the made-up pack, 7 test files |
| The dry run on the made-up pack, on the final code | **Passed.** Exit 0; 43 of 43 sittings; no request sent (section 10) |
| The harness's own rows | 180 rows in 7 files, all green; and 45 in the older harness's test file, one of them new |
| Planted bugs on the final code | **58 of 58 caught.** None crashed, none timed out (section 11) |
| The reader's findings | 10: one P1, five P2, four P3. All 10 hold, and all are fixed with a row (the review record) |
| Lint gate, whole tree | Exit 0 |
| `vite build` | Exit 0. The same 129 files as `main`, byte for byte |
| Full suite, once, on Linux (WSL, Node 20, `TZ=UTC`, 8 workers) | **Exit 1, on one timeout, in a file this branch does not touch.** Test Files: 1 failed, 2,091 passed and 16 skipped, of 2,108. Tests: 1 failed, 58,717 passed and 231 skipped. The red row, in `src/config/backingBetaFlags.test.js`, went past its 5 seconds while another chat's tests ran on the same machine. Run again by itself: exit 0, 13 of 13. The suite was not run a second time |
| `main`, merged in | `main` moved once after the suite, at 6:02 PM Central: pull request 1249, the check on a followed plan. It touches none of these files. Merged in with no conflict; the checks on that merged head are in the pull request |
| Trial merges | No conflict with the five open drafts: 1248, 1247, 1094, 1070 and 980 |
| **Can the sitting run today?** | **No, by design.** A real run refuses to start until the plain wording's call is on `main` and `wording.mjs` holds its real names (section 8) |
| **One company** | A first look whose read names one company stops at the read. That is where that route stores the company it keeps (section 3) |

The suite, the planted bugs and the dry run were made on `b4fb07b37`, the last commit that changes this build's
code. The commits after it add this record and the review's, and merge `main`. The sentences in the harness's tests, comments and made-up pack are the
builder's own, and the companies in them are the builder's own picks: nothing there comes from the sealed pack.

## 2. What was built

| File | What it holds |
|---|---|
| `directionsExam.run.mjs`, `vitest.directions-exam.config.mjs` | The one entry, for a dry run and for the sitting. Not part of the default suite |
| `pack.mjs` | The pack's door, the order of the sittings, and the scrub of the pack's sentences |
| `seams.mjs` | This exam's own cap, its ledger, and the guard on every request |
| `drive.mjs` | One case, driven through the route's handler as a player's requests drive it |
| `run.mjs` | The run: the go, the lock, the ledger, the order, the once rule, the pages |
| `facts.mjs`, `print.mjs` | What a sitting shows; the exam owner's print and the counts page |
| `market.mjs`, `marketSnapshot.run.mjs` | The market snapshot and its command |
| `wording.mjs` | All this harness knows of the plain wording, in one file |
| `reach.mjs` | Can this process reach its two hosts at all, asked before a sitting is used |
| `app.mjs`, `mocks.mjs` | The app's own pieces, and what stands in for the outside |
| `fakes.mjs`, `__fixtures__/pack.made-up.json` | The dry run's made-up model, search, snapshot and pack |

Outside the folder, one change: `agent-evals/e2-research-exam/directionsA.mjs` `codeLineOf` reads the area step's older
closing sentence as well as today's (ruling H), with a row for the new words, the old words, and the old words with
something after them.

The offered directions' harness is not edited. Its unchanged pieces are imported by name, and a row lists them.

## 3. Where each part stops

`drive.mjs` `stopOf` for the runs, `tryAsForm` for a filled form.

| Part | Direction | Idea | One company | None |
|---|---|---|---|---|
| `read` | After the read | After the read | After the read | After the read |
| `first_look` | After the area step, or after the link step where names waited for a link | After the find step, or after the link step where names waited | **At the read** | At the read: no form |
| `whole_run` | When nothing more can move the run | The one form it opens, to its end | The one form it opens, to its end | At the read |
| `filled_form` | The first company kept is filled | The first company kept is filled | That company is filled | At the read |

**Words that are only one listed company's name or symbol.** The app makes no read of them: its code takes the
company, and the form opens with that choice stored. So a `read` case and a `first_look` case stop before any call, and the
pages say that no read was made. A `whole_run` or a `filled_form` fills that one company. Neither letter speaks of such words,
and the builder does not know whether the pack holds any.

**One company, in the go's words "driven until that form's candidates are stored, and stops there".** On this route the app
stores the company the read named as the form's own choice, at the read, and no later step ever stores a candidate. So the
company the form keeps is on the record at the read, and the case stops there. Driving it further would fill the form.

**The cut-off read.** Sent once more, on a fresh store, only when the read ran out of time and no reading came back
(`aborted`, `no_call`), and before anything else is sent. Both tries are printed and both are paid for. Any other failed
read goes on as the app does; it is marked "the read failed" and never "the model said idea".

## 4. The cap

- **$8 over every real run of this exam together.** A setting may lower it, never raise it. Before every send: what earlier
  runs spent, what this run spent, the largest charge of every open call, and the next call's largest charge.
- **A ticket for each call.** The guard on `fetch` lets a request pass only inside a call that holds its own unused ticket
  for that host. Two calls in flight never use each other's.
- **No call of another form is blocked** by a failed search. Only a halt stops calls, and it stops all of them.
- **A sitting is never sat twice.** Each one is written on the ledger as it starts, and a later run skips what an earlier
  real run started, even one that crashed. One that was stopped before its first call was sent is taken off again.
- **The pages are written after every sitting,** so a run that is killed leaves them for what it had sat.

| What halts a run by itself | Reads, first looks, filled forms | Whole runs, while the forms move side by side |
|---|---|---|
| Model errors in a row | 4 (the offered harness's number) | 12 |
| Search errors in a row | 3 (the offered harness's number) | 6 |

The numbers on the right are the builder's. One bad moment of three forms is already six model errors, because the app
tries a dropped call once more.

## 5. The pack's door

A real run takes a plain file outside every repository, and asks for its name, its size, its SHA-256 and its shape, in that
order. A dry run takes the made-up pack only: a name that holds "cases." is refused before the file is opened, and a file
with the sealed pack's hash is refused whatever its name. No refusal repeats anything a file holds.

## 6. The pages

- **The counts page** takes only whole numbers, dollars, days, hashes, case ids and words from one closed list. Any other
  word is printed as "other".
- **The exam owner's print** keeps every line as it was written. It is outside the repository, and no chat reads it back.
- The screen and the app's log have the pack's sentences and any key's value taken out.

## 7. The market snapshot

A command of its own, run just before the sitting on the founder's typed "go". Two read-only requests, one file in the
sitting's folder, its SHA-256 printed. It reads `EODHD_API_KEY` by name and never prints, logs or writes it. **It was tested
on stubs only and has never been run.** The sitting refuses to start without a snapshot of the same New York day. Its closes
are those of the session before, as a player's form would read them before that day's close is out.

It is not saved with closes for fewer than 1,850 of the wider list's 2,469 companies.

## 8. What the sitting waits for

1. This harness merged.
2. The plain wording's call merged, with its words version. **Then one small commit here:** its switch's real name, its
   stored fields' names, and the app's own code for the three row cases go into `wording.mjs`. Until then a real run
   refuses to start, whether that file is on `main` or not. The rows already speak the shape the go describes.
3. The founder's typed go, on the page the plan thread writes.

## 9. Choices the builder made

1. **A connection check before the first sitting.** This PC's virus scanner signs secure connections again with its own
   certificate. In a plain PowerShell window, Node then refuses the connection. Every read would have failed, and each
   failed read counts as sat. So both commands set `NODE_USE_SYSTEM_CA`, and a real run opens and closes one secure
   connection to each of its two hosts first. It sends no request on it.
2. **The halt numbers** of section 4.
3. **A run that passes midnight in New York stops** between two cases: the snapshot is of one day.
4. **A dry run's folder is made apart** from the real runs' folders, so that one stopped half made cannot block the sitting.
5. **The snapshot asks the app** whether a company may be chosen. It does not name the research list's own files, which only
   listed files may do.

## 10. The dry run

Through the entry, on the final code: exit 0, 24 made-up cases, 43 of 43 sittings, no request let through and none asked for,
95 made-up model calls and 51 made-up searches. Its $1.0412 is made up too.

| What section I of the first look asked for | The made-up cases that drive it |
|---|---|
| Every part | F1 to F8, S1 to S4, W1 to W7, D1 to D5 |
| A direction that keeps three companies, one, and none | F1 and W1; F6 and W6; F5 and D4 |
| An idea | F2, W2, D2; and F7, which code reads as an idea for an event word |
| One company | F3, W4, D3; and F8, S4, W7, D5, whose words are the name alone |
| None | F4, S3, W5 |
| A read cut off once | S1, W6 |
| A read cut off twice | S2, W3 |
| A failed step and a failed search | W1, the second form |
| A question refused, then passed | W1, the first form |
| A company that is not in the snapshot | W1, the third form |
| A name that waits for a link, and finds one or not | F2; F6 |
| **A refused plain line** | **Not driven.** The plain wording is not on this build. Rows hold it on made-up sessions |

## 11. The planted bugs

Planted in memory by the test runner, one at a time: no file on disk was changed. Each was checked to have been loaded.

| Id | The planted bug | The row that went red |
|---|---|---|
| cap-1 | money set aside is not added up | `realRun.test.js`: THE CAP HOLDS ON THE MONEY SET ASIDE: with room for one form's call at a time, a second is refused though what was spen… (and 3 more) |
| cap-2 | every call uses one shared ticket | `seams.test.js`: THREE CALLS IN FLIGHT, EACH ITS OWN TICKET: made side by side, asked for in another order, one of them a search; each p… |
| cap-3 | earlier runs' spend is ignored | `realRun.test.js`: a second real run sits only what no earlier one started, counts what they spent, and a third has nothing left (and 1 more) |
| cap-4 | a failed search stops the other forms' calls | `dryRun.test.js`: is sat once, run 1 of every case before run 2 of any, with no request and nothing left set aside (and 42 more) |
| cap-5 | one ticket opens the guard twice | `seams.test.js`: one cap check, one request: a second on the same ticket, one on the other host's, one with none, and one after its call… |
| cap-6 | a dropped model call is charged nothing | `realRun.test.js`: is cut by the app's own deadline, is known as cut off through the SDK's own error, and is sent once more on a fresh sto… (and 1 more) |
| lock-1 | a second real run starts while one is alive | `realRun.test.js`: ONE REAL RUN AT A TIME: while one is alive a second is refused and sends nothing; when it ends the folder is free (and 4 more) |
| once-1 | a case is sent again for its route (idea) | `drive.test.js`: a read that failed as model_error_529 (and 13 more) |
| once-2 | a cut-off read is sent a third time | `drive.test.js`: cut off twice: the second try goes on as the app does, and there is no third (and 3 more) |
| once-3 | the first try is the one counted | `drive.test.js`: a read that failed as aborted (and 10 more) |
| once-4 | run 2 of a case before run 1 of the next | `dryRun.test.js`: is sat once, run 1 of every case before run 2 of any, with no request and nothing left set aside (and 31 more) |
| once-5 | a second real run sits everything again | `realRun.test.js`: a second real run sits only what no earlier one started, counts what they spent, and a third has nothing left (and 2 more) |
| once-6 | any failed read is sent again | `drive.test.js`: a read that failed as model_error_529 (and 6 more) |
| door-1 | the hash is not checked | `pack.test.js`: each check alone is enough to refuse: the name, the size, the hash |
| door-2 | the size is not checked | `pack.test.js`: each check alone is enough to refuse: the name, the size, the hash |
| door-3 | the shape is not checked | `pack.test.js`: a pack that is one case short is refused, and the refusal holds nothing of it (and 1 more) |
| door-4 | a dry run takes the sealed hash | `pack.test.js`: refuses a file whose hash is the sealed pack's, whatever its name |
| door-5 | a refusal quotes the file | `pack.test.js`: a file that is no JSON is refused in this harness's own words: the reader's would quote it |
| counts-1 | a word that is not known is printed as it is | `dryRun.test.js`: A SENTENCE, A COMPANY OR A MODEL'S LINE PUT IN ANY FIELD OF THE FACTS NEVER REACHES IT: each field alone, and all at on… (and 2 more) |
| counts-2 | the companies kept, by symbol | `dryRun.test.js`: is what the run wrote, holds a line for every sitting and every form, and no company (and 1 more) |
| counts-3 | the read's own line | `dryRun.test.js`: A SENTENCE, A COMPANY OR A MODEL'S LINE PUT IN ANY FIELD OF THE FACTS NEVER REACHES IT: each field alone, and all at on… (and 1 more) |
| counts-4 | a refused question's own words | `dryRun.test.js`: is what the run wrote, holds a line for every sitting and every form, and no company (and 2 more) |
| print-1 | the first look is counted in every form | `dryRun.test.js`: the first look is counted once: a form lists the ids it still holds, and its own calls; together they are the case's |
| print-2 | every form shows the first form's refusals | `dryRun.test.js`: each form's failures, refusals and reads are its own |
| print-3 | a form's calls are not known as its own | `dryRun.test.js`: each form's failures, refusals and reads are its own (and 3 more) |
| print-4 | "not on this build" reads as nothing written | `dryRun.test.js`: gives each filled form its facts, its one fact, its wrong-if, its question, its next check and the plain wording's state (and 2 more) |
| print-5 | the pack's sentences are taken out of the owner's print | `dryRun.test.js`: words that are one company's name: no read is made; a read case and a first look make no call at all, and both pages sa… (and 1 more) |
| print-6 | a failed read is shown as the model saying idea | `dryRun.test.js`: a read cut off twice goes on as the app goes on, and is marked as failed, never as the model saying idea (and 4 more) |
| stop-1 | a read case is driven past its read | `drive.test.js`: a read: after its one move, whatever came back, and never before it (and 3 more) |
| stop-2 | a first look on an idea stops after its read | `drive.test.js`: a first look: only once the form's candidates are stored, on every route that opens a form (and 11 more) |
| stop-3 | a first look stops while a name waits for its link | `drive.test.js`: a first look: only once the form's candidates are stored, on every route that opens a form (and 2 more) |
| stop-4 | a first look goes on into its forms | `drive.test.js`: a first look: only once the form's candidates are stored, on every route that opens a form (and 15 more) |
| stop-5 | a call the cap refused is read as the case's own end | `drive.test.js`: the cap refusing a call is "cut short", never an end of the app's own |
| start-1 | a real run starts without the founder's go | `realRun.test.js`: without the founder's go, after 10:00 PM Central, without a snapshot of today, above the cap, outside its runs' folder,… |
| start-2 | a real run starts on yesterday's snapshot | `realRun.test.js`: without the founder's go, after 10:00 PM Central, without a snapshot of today, above the cap, outside its runs' folder,… (and 1 more) |
| start-3 | a real run starts after 10:00 PM Central | `realRun.test.js`: without the founder's go, after 10:00 PM Central, without a snapshot of today, above the cap, outside its runs' folder,… (and 1 more) |
| start-4 | the wider list is not checked | `drive.test.js`: a session that is not on the wider list halts the run before anything is sent |
| start-5 | the run goes on into the next New York day | `realRun.test.js`: and it stops between two sittings when the New York day changes: the rest are not sat, and are named |
| snap-1 | a company not in it reads as "no date" | `market.test.js`: report dates: those of the days asked; a company with none has none; one not covered is noted; days outside are refused… |
| snap-2 | an error of the vendor's request carries the address | `market.test.js`: is whole or not saved: a refusal, no answer, an answer that cannot be read, too few closes, no report date |
| snap-3 | the command asks without the go | `market.test.js`: without the founder's go nothing is asked: "yes" and no other word |
| print-7 | a direction with no company kept is said to be filled | `dryRun.test.js`: a filled form of a direction fills the first company kept, and a context company is never picked |
| print-8 | the player's words are listed as a new fact of a one-company form | `dryRun.test.js`: words that are one company's name: no read is made; a read case and a first look make no call at all, and both pages sa… (and 1 more) |
| once-7 | a sitting nothing was sent for is counted as sat | `realRun.test.js`: the cap counts the earlier runs, what a stopped one had set aside too |
| cap-7 | an outage uses up twelve reads before the run halts | `seams.test.js`: where one form moves at a time, an outage halts the run sooner: four model errors, three search errors, over as many ca… |
| start-6 | a real run starts before the plain wording is on main | `realRun.test.js`: without the founder's go, after 10:00 PM Central, without a snapshot of today, above the cap, outside its runs' folder,… |
| stops-6 | a read case or a first look whose words are one company's name is driven into the form's paid steps | `drive.test.js`: words that are one company's name: a read case and a first look stop before any call, since the app makes no read of th… (and 6 more) |
| stops-7 | a whole run ends at a wait though its other forms still move | `drive.test.js`: a run that waits goes on while its moves still make calls (a form the month could not take waits while the others move)… |
| once-8 | a sitting that was paid for is called not sat | `dryRun.test.js`: A SITTING THAT WAS PAID FOR IS NEVER CALLED "NOT SAT": an error after its calls names it as sat and not in the tables;… (and 1 more) |
| once-9 | a sitting cut short after its calls is taken off the ledger, and sat again | `realRun.test.js`: THE CAP HOLDS ON THE MONEY SET ASIDE: with room for one form's call at a time, a second is refused though what was spen… (and 1 more) |
| cap-8 | an answer that was paid for is lost, and charged its largest, when the ledger cannot be saved | `seams.test.js`: a ledger that cannot be saved AFTER an answer keeps what was paid for on the record, at its real charge, and halts the… |
| counts-5 | the pack's sentences are not taken out of the log and of an error | `dryRun.test.js`: A SITTING THAT WAS PAID FOR IS NEVER CALLED "NOT SAT": an error after its calls names it as sat and not in the tables;… (and 1 more) |
| print-9 | the pages are written at the end only | `dryRun.test.js`: THE PAGES ARE WRITTEN AFTER EVERY SITTING: a run that is killed leaves them for what it had sat, and they say it had no… (and 1 more) |
| print-10 | a run with the plain wording on says it is not on this build | `dryRun.test.js`: with the plain wording held on and no line stored by any form, both pages say that, and neither "other" nor "not on thi… |
| print-11 | a name taken out of a form's related companies is printed as the first look's | `dryRun.test.js`: each form's failures, refusals and reads are its own |
| print-12 | the first try's calls are left out | `dryRun.test.js`: prints the first try of a read that was cut off: what code read in the words, its calls, its cost and its failed call |
| print-13 | a next check says no report comes before it though the report dates are not known | `dryRun.test.js`: says "no report before it" of a next check only where the report dates were known |
| print-14 | a read whose route was lost is not said to have failed | `dryRun.test.js`: a read that was sent and left no route on the form is worked out as failed; one never sent is not |

## 12. The commands

In PowerShell. Each starts by going to the main checkout, which must hold the merged harness by then. The keys are read from
that folder's own file, by name; the builder did not check that `EODHD_API_KEY` is in it. If it is missing, the command says
so and asks nothing. **The first two are for the run stop only, each after the founder's own typed
"go".**

The market snapshot, on the day of the sitting:

```powershell
cd C:/Users/fashr/portfolio-duel; $env:NODE_USE_SYSTEM_CA = '1'; $env:D3_FOUNDER_SAID_GO = 'yes'; node scripts/experiments/directions-exam-run/marketSnapshot.run.mjs; $env:D3_FOUNDER_SAID_GO = $null
```

The sitting:

```powershell
cd C:/Users/fashr/portfolio-duel; $env:NODE_USE_SYSTEM_CA = '1'; $env:D3_MODE = 'real'; $env:D3_FOUNDER_SAID_GO = 'yes'; $env:D3_PACK = 'PASTE_THE_PATH_HERE'; $env:D3_OUT = 'sitting-1'; node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config scripts/experiments/directions-exam-run/vitest.directions-exam.config.mjs; $env:D3_FOUNDER_SAID_GO = $null
```

A dry run, at any time, at no cost:

```powershell
cd C:/Users/fashr/portfolio-duel; $env:D3_MODE = 'dry'; $env:D3_OUT = 'dry-1'; node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config scripts/experiments/directions-exam-run/vitest.directions-exam.config.mjs
```

## 13. The cost estimate

| Part | Sittings | A sitting | Together |
|---|---|---|---|
| First looks | 32 | 5.7 cents | $1.82 |
| Reads | 32 | 0.3 cents | $0.09 |
| Whole runs | 6 | 24 cents, 32 at most | $1.45 |
| Filled forms | 4 | 6 to 12 cents | $0.50 |
| **All** | **74** | | **about $3.90; $4.70 on the longest path** |

Worked out from the offered runs' own ledgers. The plain wording's call is not in it. A first look on an idea now costs a few
cents more, by the go's change. Expected time: 25 to 40 minutes.

## 14. Where the main claims rest

Each was read in the code on this branch: VERIFIED. The harness's files are in `scripts/experiments/directions-exam-run/`.

| The claim | Where |
|---|---|
| The cap is $8, and a call is refused when spent, set aside and its own largest charge pass it | `seams.mjs:46`, `seams.mjs:133` |
| Each call's ticket is its own | `seams.mjs:83` |
| The halt numbers | `seams.mjs:53` |
| Where a run-driven case stops | `drive.mjs:56` |
| Which failed reads are sent once more | `drive.mjs:44` |
| No real run after 10:00 PM Central, or before the plain wording is on `main` | `run.mjs:146`, `run.mjs:147` |
| What earlier real runs sat is skipped | `run.mjs:89`, `run.mjs:158` |
| The sealed pack's name and hash | `pack.mjs:22` |
| A word that is not on the counts page's list is "other" | `print.mjs:47` |
| The app takes words that are one company's name with no read | `api/_utils/sharedResearch/form.js:246`, `:254`, `:289` |
| One company named by the read is the form's choice at once | `api/_utils/sharedResearch/form.js:377` |
| The regrade reads both closing sentences | `scripts/experiments/agent-evals/e2-research-exam/directionsA.mjs:131`, `:141` |

## 15. What was not run

- The sitting, and any other paid call. The snapshot's command against the vendor.
- A **refused plain line**: the plain wording is not on this build, so the dry run cannot drive one. It is held by rows on
  made-up sessions only.
- The rules suite on the emulator: no rule and no `api/` file changed.
- A browser: no screen changed.
