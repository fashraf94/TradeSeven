# Plans from a direction (server), session 1: the fresh review

Dec 23, 2026. Branch `claude/direction-plans`. The review read commit `2a5ad4713`; its fixes are commit `c35f20ab2`
(the code) and `307d97cd5` (two notes in a guard list). A line reference is the line in `307d97cd5`.
The build record is `docs/audits/20261223_DIRECTION_PLANS_SESSION1_BUILD.md`.

## 1. Verdict

| Question | Answer | How it is known |
|---|---|---|
| A double charge, or two steps for one | None found | Three reviewers, each with planted bugs. VERIFIED by their rows and by the rows added since (section 3) |
| A break of the older form beyond what the rulings changed | None found | Reviewer C swapped main's six changed files into the snapshot and compared status, body, reads, writes and stored documents. VERIFIED for the form's paths; ASSUMED for the older flow's `step` and `frame` (its requests were refused at validation the same way on both sides) |
| A leak between players, or a way past the switch | None found | Reviewer C, with the switch off and with a player the switch does not admit. VERIFIED |
| Blockers | None | All three reports |
| Findings that asked for a change | Every one put right before the suite ran | Section 3, each with the row that now holds it |
| Findings that are the founder's to rule | 7 | In the stop report, each with a default (section 4) |
| Planted bugs, by the reviewers, on the commit they read | 77: 53 caught, 19 survived as real gaps, 5 judged redundant | Section 5 |
| Planted bugs, on the final code | 131: 131 killed, none survived | Section 6 |
| The fixes were read by a second fresh reviewer | **No** | They are held by the new rows and the second battery only. Said plainly so it is not assumed |

## 2. Who reviewed, and how

Three fresh reviewers on Sonnet 5.6, started together, none seeing another's work or the build's own notes. Each got the
founder's pages word for word (the build prompt, the Phase 0 report, the rulings and the go, the contract), the whole
diff of the commit, and its own full copy of the tree at that commit. A reviewer could run any test and plant any bug in
its own copy; none could touch the branch.

| Reviewer | Its lens | Baseline it ran | Bugs it planted |
|---|---|---|---|
| A | The rulings and the contract, line by line | 244 of 244 | 27 |
| B | The store, races, money and failures | 448 of 448 | 27 |
| C | The fences, the switch, privacy, the older behaviour, the guard lists | 3,673 of 3,673 | 23 |

One thing two of them saw and that is not this build's: under load, one row of the invited players' route test
("GET ?sessionId=: A's finished form…") went red once and passed on every rerun. It is watched in the full suite.

## 3. The findings, and what was done

"Row" names the test that now holds the behaviour. `RT` is `api/forge/shared-research.run.route.test.js`; `RULES` is
`api/_utils/directionPlans/rules.test.js`.

### Changed in the code

| Id | What the reviewer found | What was done | Row |
|---|---|---|---|
| A-2 | With three forms and one step in flight, a second advance stepped the other two and sent no `busy`. The contract: "A request that finds a step already in flight answers at once with `busy: true` and the run as it is, and charges nothing." | An advance that finds any step of the run in flight takes no step, writes nothing and answers busy `api/_utils/directionPlans/advance.js:105` | `api/forge/shared-research.run.route.test.js:899` |
| B-1 | One form threw while it held room; the other two were refused by the month only for that; the run was stopped for good. Rulings 3.5 and 3.4 | The month stops a run only when every step the request asked for was refused by the month `api/_utils/directionPlans/advance.js:135` | `api/forge/shared-research.run.route.test.js:1096`, and the table at `api/forge/shared-research.run.route.test.js:959` |
| B-4, T-2 | Nothing tested a month refusal beside a step held by another request | No code change beyond B-1 | `api/forge/shared-research.run.route.test.js:942` |
| B-3, T-1, C-1 | Nothing tested the late advance after a step that **failed**: the one case only the server's step id stops. Ruling 3.6: "The test plants both." | No code change. The row holds one request before its first write, lets the other fail its step a second later, then lets the first go | `api/forge/shared-research.run.route.test.js:920` |
| B-2 | The older form's step with a choice, racing an advance, made two plans for one company | Opening the forms answers busy while a step is in flight on the first session `api/_utils/directionPlans/store.js:182`, and A-2's rule stops the advance before it gets there | `api/forge/shared-research.run.route.test.js:1136` and `api/forge/shared-research.run.route.test.js:1160` |
| B-5, A-5 | A step that throws every time was taken again and reserved again without end; a step the store refuses left the run blocking new starts for a week with no line. The contract: "The server decides \"stuck\" and says it with a line" | A plan whose next step could not be run three times in a row, each try at least 35 seconds after the last, is given up: the run steps it no more, it reads `not_finished` with its line, and a run with nothing left to move is `done`. **Built without a ruling; question 1 of the stop report** `api/_utils/directionPlans/run.js:45` `api/_utils/directionPlans/run.js:47` `api/_utils/directionPlans/store.js:246` | `api/forge/shared-research.run.route.test.js:1048`, `api/forge/shared-research.run.route.test.js:1081`, `api/forge/shared-research.run.route.test.js:1071`, `api/forge/shared-research.run.route.test.js:1019`, `api/_utils/directionPlans/rules.test.js:275`, `api/_utils/directionPlans/rules.test.js:298` |
| A-3 | A start refused as paused said "This direction is kept", and nothing had been kept | A line of its own for the refused start (DRAFT) `api/_utils/directionPlans/lines.js:51` | `api/forge/shared-research.run.route.test.js:1216` |
| A-4 | With the month covering no form, no company was named as left out | Every company found is named, each with its line `api/_utils/directionPlans/store.js:194` | `api/forge/shared-research.run.route.test.js:562` |
| A-6, B-9 | A plan the player closed said "a part of it could not be verified"; a direction closed at the choice said the research found no company | Two lines of their own (DRAFT) `api/_utils/directionPlans/run.js:226` `api/_utils/directionPlans/run.js:253` | `api/_utils/directionPlans/rules.test.js:250` and `api/forge/shared-research.run.route.test.js:1303` |
| A-6, B-7, B-8 | Whether a run "ended with no finished plan" was read from a number stored when the run closed: wrong when a plan finished later, and unknown when nothing had closed the run yet | It is read from the run's forms as they stand, for a start and for the older form's open alike `api/_utils/directionPlans/run.js:205` `api/_utils/directionPlans/store.js:88` | `api/forge/shared-research.run.route.test.js:1320`, `api/forge/shared-research.run.route.test.js:1303`, `api/forge/shared-research.run.route.test.js:1292` |
| B-10 | The turnstile's four seconds were counted from when work was queued, so a slow first holder let the third start beside the second | Counted from the moment a holder's own work starts `api/_utils/directionPlans/advance.js:56` | `api/_utils/directionPlans/rules.test.js:486` |
| B-11 | Twelve newer research records of the player pushed today's empty run out of the give-back | The day's read is 30 records `api/_utils/directionPlans/store.js:43` | `api/forge/shared-research.run.route.test.js:1341` |
| A-10 | "…finishing the first 1 and left 2 out" | With one plan it says "the first" (DRAFT) `api/_utils/directionPlans/lines.js:84` | `api/_utils/directionPlans/rules.test.js:560` |
| A-11, C-10 | A comment named a test file that does not exist | Corrected `api/_utils/directionPlans/fanOut.js:10` | none needed |
| C-9 | The guard list's note said a new record holds the first look's verified findings; it holds all of them, the player's own words among them | The note says so `api/_utils/compositionProtectedStoresAllowlist.json:956` | the scan itself |
| C-11 | A one-line helper had been put between a function and its comment | Moved above the comment `api/forge/shared-research.js:1221` | none needed |

### Found by the build while it put the findings right (no reviewer saw these)

| What | What was done | Row |
|---|---|---|
| The give-up counted a try on every failing request. A screen that asked again at once could have given a healthy plan up over a blip of a few seconds | Tries are counted at least 35 seconds apart (the time a step takes to be found dead), so giving a plan up takes more than a minute of failing `api/_utils/directionPlans/run.js:144` | `api/forge/shared-research.run.route.test.js:1019` |
| The second run of planted bugs left one alive: the month covering no plan at the forms did not have to record when and by whom the run moved | No code change; the row reads those fields now | `api/forge/shared-research.run.route.test.js:562` |

### Tests only (the code was right)

| Id | What was missing | Row |
|---|---|---|
| T-3, C-2, B P26 | The ruled figures were read from their constants, so none was pinned: two a day, one given back, 42 step calls, seven days, 12 cents, 10 cents | `api/_utils/directionPlans/rules.test.js:57` and `api/forge/shared-research.run.route.test.js:1364` |
| T-4, B P24 | Nothing switched paid research off during a run | `api/forge/shared-research.run.route.test.js:1215`, three rows |
| C-3 | The older form's open getting the give-back | `api/forge/shared-research.run.route.test.js:1292` |
| C-4 | Nothing would notice the run's block appearing on the older form's answers | `api/forge/shared-research.run.route.test.js:1184` reads the older step's answer and `GET ?sessionId=` |
| C-5 | Nothing would notice a log of what the player typed | `api/forge/shared-research.run.route.test.js:1445` |
| B P8 | An advance of a closed run could write and nothing would notice | `api/forge/shared-research.run.route.test.js:1399` |
| A, proof 1 | The planted bad candidate tested "a fact about another company" only, not the seller check | `api/forge/shared-research.run.route.test.js:1419`, for candidates one, two and three |
| A, proof 3 | Only the shortest paths were driven | `api/forge/shared-research.run.route.test.js:1467` (five POSTs). The longest path by reading is in the build record |
| A, the prompt's list | "All three not finished, the count given back" used two companies | `api/forge/shared-research.run.route.test.js:1270` |
| The build's own first battery | An older form open's request id sent to a start; the first start's message; who moved the run when the forms open; another form's first step | `api/forge/shared-research.run.route.test.js:1409`, `api/forge/shared-research.run.route.test.js:1262`, `api/forge/shared-research.run.route.test.js:1381` |

### Left as it is, by a ruling

| Id | What the reviewer found | Why it stays |
|---|---|---|
| A-1, B-6 | The older form's step with a choice, sent on a run's first session at the choice, is accepted. The run is then that one plan; the other companies get none | Phase 0 question 13 asked this and the answer is "Leave it": the server still accepts a player's pick. What changed: the race is closed (B-2), and no line now says "the research found one company" for it `api/_utils/directionPlans/run.js:271`. Rows: `api/forge/shared-research.run.route.test.js:1184`, `api/forge/shared-research.run.route.test.js:1200`. It is question 4 of the stop report, because its effect on a run was not in front of the founder when the answer was given |

## 4. The founder's to rule (each is a question in the stop report)

| Id | The question |
|---|---|
| B-5, A-5 | The give-up after three tries: built without a ruling |
| A-7, C-8 | The older form's answers still say three a day and 30 steps a day, while two and 42 are enforced. They were left "byte for byte" |
| A-8 | The start reads `offerId`, and a replayed start carries `replay: true`: two names the contract does not have |
| A-9 | `message` is sent in more states than the contract's one line names |
| C-6 | A typed ticker the list does not hold is echoed in the line, to an invited player too. On Dec 18 the older form's open was ruled "no `word`, no `reason`" |
| C-7 | The day's counters are shared with the older investigation flow, on the one account that uses both |
| A (verdicts) | An off-list ticker typed while a run is in flight is refused for the ticker (400), not with the run in flight (409) |

## 5. The reviewers' planted bugs, on the commit they read

| Reviewer | Planted | Caught | Survived, a real gap | Survived, judged redundant or equivalent |
|---|---|---|---|---|
| A | 27 | 20 | 7 | 0 |
| B | 27 | 16 | 7 | 4 |
| C | 23 | 17 | 5 | 1 |

The 19 real gaps, and the row that closes each:

| Reviewer | The bug that survived | Closed by |
|---|---|---|
| A, B (P11), C (P14) | The server's step id is not checked | `api/forge/shared-research.run.route.test.js:920` |
| A, B (P1) | The month stops a run while another request holds a step | `api/forge/shared-research.run.route.test.js:959` |
| A | A form's other steps at nothing | `api/_utils/directionPlans/rules.test.js:66` |
| A, B (P26), C (P22) | The form's day at the older 30 step calls | `api/forge/shared-research.run.route.test.js:1364` |
| A, B (P9) | Eight days idle | `api/_utils/directionPlans/rules.test.js:57` |
| A | The paused wait never written; the forms' pause answered as "not now" | `api/forge/shared-research.run.route.test.js:1215` |
| B (P8) | A closed run written again | `api/forge/shared-research.run.route.test.js:1399` |
| B (P12) | The runs being closed not counted at a start | The code it changed is gone: emptiness is read from the forms `api/_utils/directionPlans/run.js:205` |
| B (P24) | Paid research off at the forms read as the month covering none | `api/forge/shared-research.run.route.test.js:1225` |
| C (P9) | The older form's open given a flat two | `api/forge/shared-research.run.route.test.js:1292` |
| C (P12) | A log of the player's words | `api/forge/shared-research.run.route.test.js:1445` |
| C (P13) | The run's block on the older answers | `api/forge/shared-research.run.route.test.js:1184` |

The five judged redundant (B: the "forms already open" check, the other-day filter, the record's state at the forms, the
sibling's owner check; C: an invited refusal's run sent around the view) are each a second lock behind a first one. They
are named so nobody takes them for tested.

## 6. The second battery, on the final code

After the fixes the build's own planted bugs were brought to the final code (commit `c35f20ab2`; the commit after it
changes notes only) and run again, one at a time, each against the run's route test and the rules test (and, where the
bug is elsewhere, that file's own tests). A result is one of three: killed, survived, or crashed (run again, never
counted). They ran in three copies of the commit at once, each copy its own folder, so no two bugs were ever planted in
one tree.

| File | Planted | Killed | Survived |
|---|---|---|---|
| `api/_utils/directionPlans/run.js` | 33 | 33 | 0 |
| `api/_utils/directionPlans/fanOut.js` | 10 | 10 | 0 |
| `api/_utils/directionPlans/store.js` | 32 | 32 | 0 |
| `api/_utils/directionPlans/advance.js` | 19 | 19 | 0 |
| `api/forge/shared-research.js` | 16 | 16 | 0 |
| `src/constants/sharedResearch.js` | 3 | 3 | 0 |
| `api/_utils/directionPlans/money.js` | 5 | 5 | 0 |
| `api/_utils/playerSpend/ledger.js` | 4 | 4 | 0 |
| `api/_utils/playerSpend/store.js` | 1 | 1 | 0 |
| `api/_utils/sharedResearch/store.js` | 4 | 4 | 0 |
| `api/_utils/invitedPlayers/playerView.js` | 2 | 2 | 0 |
| `api/_utils/directionPlans/lines.js` | 1 | 1 | 0 |
| `api/_utils/sharedResearch/session.js` | 1 | 1 | 0 |
| **All** | **131** | **131** | **0** |

The three runs, in order:

| Run | On | Planted | Killed | Survived |
|---|---|---|---|---|
| The build's first | The commit the reviewers read | 97 | 75 | 21, and one whose text no longer matched the code |
| The second | The code with the review's fixes, before tries were spaced | 127 | 126 | 1: the month covering no plan did not have to record when and by whom the run moved. The row reads it now |
| The last | The final code | 131 | 131 | 0 |

The last run holds every bug of the first two that still has a place in the code, brought to the final lines, and four
more for the spacing of tries. A bug that only the reviewers planted is in section 5 with the row that closes it.

## 7. Not checked by anybody

- Real Firestore: contention, the 30-second kill, the automatic index for `run.open`. Only the test double ran.
- The client screens.
- A second review of the fixes (section 1).
