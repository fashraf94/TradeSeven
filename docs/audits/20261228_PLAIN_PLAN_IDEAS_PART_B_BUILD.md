# Plain plan ideas, Part B: the plain warning sign and the plain question. Build record

Branch `claude/plain-plan-lines`, code at `cf7fa041c`. Built Dec 27 and 28, 2026 (US Central), on the plan thread's written go of Dec 27, 2026, 3:46 PM CT (corrected 3:48 PM CT; section 5a added 10:11 PM CT), and on its page of Dec 28, 2026, 3:22 PM CT, which answered the first stop report and carries the exam owner's rulings ("the page of Dec 28" below; section 13 has every answer). The review has [its own page](20261228_PLAIN_PLAN_IDEAS_PART_B_REVIEW.md).

Marks: **V** = verified by the test, run or script named beside it. **A** = assumed, not checked.

## 1. Verdict

| Question | Answer |
|---|---|
| Is it built? | Yes: the switch, the second call with its prompt and its pin, the checks, the two writers and the money, the plan's copy, the player's copy, the three screens and the Why tab, and the held-out tool. |
| Is anything live? | No. The switch is off (`src/config/plainLinesFlags.js:27`), pinned by the flag pin guard (`src/config/flagPinGuard.test.js:572`). With it off no call is made, nothing is stored and every screen shows today's words (V: `api/_utils/plainLines/plainLines.dark.test.js:38`, `api/forge/shared-research.plainLines.route.test.js:191`). No model call was made in this build. |
| Is the fill step changed? | No, not by one byte: its prompt, schema, parsing and words version (V: `api/_utils/sharedResearch/formPrompt.pin.test.js:241`, `api/forge/shared-research.plainLines.route.test.js:317`, `api/_utils/plainLines/plainLines.guards.test.js:144`). |
| What did the page of Dec 28 change? | Two list entries, the exam harness's commit, one comment, and three small changes to the number rule, each a commit of its own (section 1.1). The prompt's text did not change, so the words version is still 1. |
| Is anything stored today changed? | No. The plain lines are a new field beside the form, never inside it; the plan check reads what it reads today (V: `api/_utils/plainLines/copies.test.js:280`). |
| Tests | Full suite on Linux, once, on `cf7fa041c`: exit code 0. Test Files 2151 passed, 16 skipped (2167). Tests 64279 passed, 231 skipped (64510). **No file is red.** The two files that were red at the first stop are green (section 12.1). |
| Lint gate, production build, rules suite | Exit code 0 each, on the final head (section 12) |
| Review | Twelve rounds, 32 fresh readers, 205 findings, 201 confirmed and 4 refuted by fresh checkers. The twelfth read the last commits: 6 findings, 6 confirmed, 0 refuted. Two were graded HIGH, because a wrong amount of money can be read. Both are what the letters say, so both are left as built and put to the exam's owner. |
| Planted bugs | For the first stop, 469: 459 caught outright; of the other 10, five were test gaps (closed and caught), four change nothing a test could see, one is caught by its row never finishing. For the last commits, 88 new ones, all caught, and the 260 earlier ones of the five rule files that still fit were run again on the final code: 258 caught; the other two are the two already shown to change nothing (section 11). |
| What waits | The founder's merge. After it: the held-out pass, once, on a run page of its own and the founder's typed go; and the monitoring screens' draft (pull request 1257), which merges second and carries both meeting points (section 12.2). **Three questions for the exam's owner are new and open (section 13.4). They do not hold up the merge, because the switch is off. They must be settled before the held-out pass, because the rules freeze there.** Since then this is merged, and all three were answered that evening: section 17. |

### 1.1 The commits made from the page of Dec 28

| Commit | What it does | On whose word |
|---|---|---|
| `c2680d1aa` | The protected-write list names the new writer: one entry, `api/_utils/sharedResearch/store.js::recordPlainLines::update::unresolved`, at its count of 1, with a note | The founder, Dec 28, 2026, 3:21 PM CT |
| `b0caee9b1` | The invited players' list names the two answer fields `plain` and `plainTest` (`api/_utils/invitedPlayers/playerView.js:108`, `api/_utils/invitedPlayers/playerView.js:166`) | The plan thread |
| `bfd9679fd` | A comment in `api/_utils/plainLines/prompt.js` names the pin's file by its right name | The plan thread |
| `e183a1fd4` | The directions-3 exam harness reads this build's real names (section 3.1) | The exam's owner and the plan thread |
| `d0a5028e4` | Rule change 1: after a dollar amount whose size is read, three capitals are money only when they are on a closed list of money codes (`api/_utils/plainLines/moneyCodes.js:26`) | The exam's owner, section B, point 1 |
| `bb9df3b08` | Rule change 3: thirteen to nineteen are numbers in words (`api/_utils/plainLines/numbers.js:254`) | The exam's owner, section B, point 3 |
| `40e9993e2` | Rule change 5: whose dollar it is, in words right before a dollar sign, is part of the figure (`api/_utils/plainLines/numbers.js:445`) | The exam's owner, section B, point 5 |
| `cf7fa041c` | The answer to the last review: rows and comments in four test files, no line of code | The plan thread's page, section 1.4: "Fix what is confirmed, and list what you leave with the reason" |

## 2. What a player reads

With the switch off, which is how this ships, every row below reads as "today" in every column.

The plain test is a **clause that follows "Wrong if"**. For the kinds `figure`, `date` and `news` the model writes it; for the kind `price` code writes it from the approved fixed words (`api/_utils/plainLines/lines.js:101`). The model writes the plain question for every kind.

| Place | A plain line is shown | Refused, or missing | Switch off, or an older plan |
|---|---|---|---|
| The card "What could go wrong" (beside the plan and in the Risks tab) | The plain clause with a capital and a full stop; under it the approved line "If that happens, the idea is wrong."; then, small, "What {agent} watches for: " and the exact stored test (`src/components/CommandCenter/sections/PlanSideCards.jsx:33`, `src/components/CommandCenter/sections/PlanSideCards.jsx:39`, `src/components/CommandCenter/hub/hubCopy.js:973`) | Today's card: the stored test, then the approved line | Today's card |
| The Plans tab's row | Case 1, the clause keeps every number and day of the stored test: "Wrong if " and the plain clause. Case 2, it leaves one out: today's line (`src/components/CommandCenter/sections/PlanBoard.jsx:53`, `src/components/CommandCenter/hub/planBoardModel.js:281`) | Today's line (case 3) | Today's line (case 3) |
| The guide's sheet | As the row, with the sheet's own full stop (`src/components/CommandCenter/sections/GuidePlanSheet.jsx:38`) | Today's line | Today's line |
| The Why tab's question | The plain question alone, with no small line (`src/components/CommandCenter/sections/PlanPage.jsx:102`) | The stored question | The stored question |

By kind:

| Kind of test | Who writes the plain test | What the row and the sheet show |
|---|---|---|
| `price` | Code: "{company}'s stock {falls or rises} {percent}% from its {Mon D} close", held with no full stop (`api/_utils/plainLines/lines.js:101`, `api/_utils/plainLines/lines.js:90`) | The plain clause (it keeps the percent and names the close's day, so it is case 1). The row keeps its percent at the line's end, as today. |
| `figure` | The model | Case 1 or case 2, decided by code from the numbers (`api/_utils/plainLines/view.js:91`, `api/_utils/plainLines/numbers.js:1310`) |
| `date` | The model | The same; the stored day counts as a day of the test |
| `news` | The model | Case 1 when the stored test holds no number or day |

The two lines are refused apart: a refused test beside a shown question shows today's card and the plain question, and the other way round (V: `src/components/CommandCenter/PlanPlainLines.jsdom.test.jsx:246`).

A plain line is shown **only while the hash of the stored test (or question) it was written from still matches** the stored one (`api/_utils/plainLines/view.js:106`, `api/_utils/plainLines/view.js:49`, `api/_utils/plainLines/view.js:51`). A stored line that changed later shows today's words.

When code cannot write a `price` line (no percent, no direction, no close day, or a company's name that itself ends in an apostrophe and an s, for which there is no approved form), the line is `missing` and today's words show.

V for the whole table: `src/components/CommandCenter/PlanPlainLines.jsdom.test.jsx:157`, `src/components/CommandCenter/PlanPlainLines.jsdom.test.jsx:208`, `src/components/CommandCenter/PlanPlainLines.jsdom.test.jsx:246`, on phone and desktop, for a plan to choose and a followed plan.

**The draft for case 2, not approved and shown to no player.** The row and the sheet would lead with the card's own title, "What could go wrong: ", and then the plain clause. It is one named constant away (`src/components/CommandCenter/hub/planBoardModel.js:266`; the words: `src/components/CommandCenter/hub/planBoardModel.js:290`). V: `src/components/CommandCenter/PlanPlainLines.draft.jsdom.test.jsx:71`. The founder can see both forms on the build's local page, a single file outside the repository (section 12).

**Places that still show the stored test or question, with a plain line or without.** The go names no words for them: the Dates tab (for a test with a day of its own, a row titled "What could go wrong" shows the stored test beside that day); a row's idea line, which falls back to the stored question when the chosen company has no line on what it sells; and the update panel's line of the plan's own test. Listed in section 13.3.

## 3. What is stored, sent and copied (the field names of B6)

Beside the form on its session, never inside it: `session.plainLines` (`api/_utils/plainLines/lines.js:139`, written by `api/_utils/sharedResearch/store.js:830`).

| Field | What it holds |
|---|---|
| `schema` | `plain-lines/1` (`api/_utils/plainLines/view.js:32`) |
| `wordsVersion` | The call's words version: 1 (`api/_utils/plainLines/prompt.js:31`) |
| `state`, `startedAt`, `at` | `done`, and the two times |
| `route` | The one word that was sent: `idea`, `area` or `company` |
| `call.made`, `call.why` | Whether a call was made; if not, why: `no_time`, `spend_refused`, `request_too_large` |
| `call.failed`, `call.timedOut` | `timeout`, `model_error` or `bad_answer`; and whether the clock cut it |
| `call.model`, `call.inputTokens`, `call.outputTokens`, `call.costUsd`, `call.elapsedMs`, `call.budgetMs` | The model, the usage, the cost, the time taken and the time it was given |
| `test.by` | `code` or `model` |
| `test.written` | The line as the model wrote it (kept up to 1,000 characters) |
| `test.trimmed` | The trim's category when an ending of the answer was dropped, else null |
| `test.refused` | null, or `{ reason, category }` |
| `test.shown` | The line a screen may show, or null |
| `test.hash` | The hash of the stored test it was written from |
| `test.keeps` | Whether the clause keeps every number and day of the stored test (the row's case) |
| `question.by`, `question.written`, `question.trimmed`, `question.refused`, `question.shown`, `question.hash` | The same for the question |

On a followed plan, copied when the plan is followed (`api/_utils/ideaPlans/model.js:166`, `api/_utils/plainLines/view.js:123`): `plan.plainLines = { schema, wordsVersion, test: { shown, hash, keeps }, question: { shown, hash } }`. Only shown lines are copied. V: `api/_utils/plainLines/copies.test.js:176`.

Sent to a screen, only with the switch on: the Plans tab's row gets `plainTest: { clause, case }` (`api/_utils/directionPlans/tab.js:197`); a plan's page gets `plain: { test: { clause, case }, question: { line } }` (`api/forge/shared-research.js:323`, `api/_utils/directionPlans/pageCheckDay.js:52`). The stored record itself is never sent (`api/_utils/directionPlans/pageCheckDay.js:34`).

The player's copy of their data holds `plainLines.test.shown` and `plainLines.question.shown` (`api/_utils/playerExport/model.js:142`). The removal already removes the session and the plan whole. There is **no new store**: no allowlist, rules block or denials test was needed.

### 3.1 For the exam's harness: the real names beside the ones it expected

The directions-3 harness keeps everything it knows of the plain wording in one committed file, `scripts/experiments/directions-exam-run/wording.mjs`, written before this build from the go's description. The real names, and what the harness expected until its commit `e183a1fd4` put them in:

| The harness's file | What it expected | What this build has |
|---|---|---|
| `NAMES` (the switch) | Not known: null | The file `src/config/plainLinesFlags.js` exports `PLAIN_LINES_ENABLED`; on is `true` (`src/config/plainLinesFlags.js:27`). The server reads it in one place (`api/_utils/plainLines/gate.js:11`) |
| A line's `refused` | A code word | null, or `{ reason, category }` |
| A line's `trimmed` | A code word | The same: the trim's category, or null |
| A line's `by`, `written`, `shown` | As named | The same |
| `call.made`, `call.why`, `wordsVersion`, `route` | As named | The same |
| The row's three cases | Worked out by the harness's own `cardCaseOf` | Stored: `test.keeps` (true, false, or null with no line); the app's own rule is `api/_utils/plainLines/view.js:91`, with the case words `keeps_all`, `leaves_one_out`, `no_plain_line` (`api/_utils/plainLines/view.js:33`) |
| The call's answer (`isWordingCall`) | Two fields named `test` and `question`; at most 200 tokens | `plainTest`, `plainQuestion` and the closed field `end` with the value `done`; for a `price` test `plainQuestion` and `end`; at most 200 tokens (`api/_utils/plainLines/prompt.js:100`) |

**The harness's commit, `e183a1fd4`,** was made inside this pull request on the exam owner's word (the page of Dec 28, Part 2, section A). Six files of the one folder, no other:

| File | Lines before | Lines after | Added | Removed |
|---|---|---|---|---|
| `wording.mjs` | 95 | 91 | 45 | 49 |
| `print.mjs` | 258 | 266 | 15 | 7 |
| `dryRun.test.js` | 384 | 445 | 85 | 24 |
| `harness.test.js` | 200 | 264 | 92 | 28 |
| `seams.test.js` | 361 | 383 | 24 | 2 |
| `realRun.test.js` | 290 | 299 | 16 | 7 |

- **The folder's rows:** 178 of 180 before the commit, 187 of 187 after it.
- **Nothing of the "must not touch" list was edited:** `run.mjs`, `drive.mjs`, `pack.mjs`, `seams.mjs`, `market.mjs`, `app.mjs`, `mocks.mjs`, `facts.mjs`, the cap, the pack's pin and the founder's typed go are as they were. A real run still refuses to start when the switch's file is missing, when its name is not recognised and when it is not held on.
- **One row moved that does not name the wording:** "each form's calls are its own" in `realRun.test.js`. Each complete form now makes one more model call, so its list has one more line; the old four are kept exactly.
- **A wording call's charge already counts under the run's cap** (a fact, not a change): `sendThroughSeam` in `seams.mjs` sets the largest charge of every model call aside before it is sent and settles the real one after. A row in `seams.test.js` holds it for the wording call.
- **The made-up pack never makes the app's one repeat call**, so the row that shows the other calls are not taken for the wording call covers the five kinds the pack does send.

## 4. The go's rulings and what holds each

| Ruling | Built as | Held by |
|---|---|---|
| Section 1: one form, a clause after "Wrong if" | The prompt asks for a clause; the shape rule refuses a sentence | `api/_utils/plainLines/prompt.js:87`, `api/_utils/plainLines/checks.js:215` |
| Section 1: the card's capital and full stop, the approved line, the small "watches for" line | As written | `src/components/CommandCenter/hub/planBoardModel.js:296`, `src/components/CommandCenter/sections/PlanSideCards.jsx:39` |
| Section 1: the row and the sheet show the clause only when it drops no number or day; values, not spelling | The number rule, one file, read by both doors | `api/_utils/plainLines/view.js:91`, `api/_utils/plainLines/numbers.js:1310` |
| Section 1: the three cases named in code | `keeps_all`, `leaves_one_out`, `no_plain_line` | `api/_utils/plainLines/view.js:33`, `src/components/CommandCenter/hub/planBoardModel.js:250` |
| Section 1: the draft, one named constant away, on the local page only | As written | `src/components/CommandCenter/hub/planBoardModel.js:266`, section 12 |
| Section 1 and D6: the `price` line is code's, a clause, `{date}` as month and day | As written | `api/_utils/plainLines/lines.js:101`, `api/_utils/plainLines/lines.js:90` |
| D7: the Why tab shows the plain question alone | As written | `src/components/CommandCenter/sections/PlanPage.jsx:102` |
| D9, B1: the smaller of 6 seconds and the time to second 26.5; under 2.5 seconds no call; one attempt | As written | `api/_utils/plainLines/call.js:31`, `api/_utils/plainLines/call.js:33`, `api/_utils/plainLines/call.js:35`, `api/_utils/plainLines/call.js:37`, `api/_utils/plainLines/call.js:50`; V `api/_utils/plainLines/call.test.js:30` |
| D10, B6: beside the form, never inside; shown lines copied when followed; hashes, trim category, route word | Section 3 | `api/_utils/plainLines/lines.js:139`, `api/_utils/plainLines/view.js:123` |
| D12: the flag pin guard's entry only; another list turning red: stop and ask | One entry. Two more lists were asked about and answered yes on Dec 28: the protected-write list (the founder) and the invited players' list (the plan thread) | `src/config/flagPinGuard.test.js:572`, `src/config/flagPinGuard.test.js:81`, `api/_utils/invitedPlayers/playerView.js:108` |
| B2: a third word, `company`, treated as `area` | As written | `api/_utils/plainLines/lines.js:54`, `api/_utils/plainLines/checks.js:58` |
| B4: code writes `price`; the call writes the rest, and the question for every kind | As written | `api/_utils/plainLines/prompt.js:115`, `api/_utils/plainLines/prompt.js:123` |
| Section 3: a closed one-value field stands last | `end`, value `done`, last in both shapes | `api/_utils/plainLines/prompt.js:100`, `api/_utils/plainLines/prompt.js:97`; V `api/_utils/plainLines/prompt.test.js:137` |
| Section 3: the tail trim, before any check, counted per line | The plan check's rule, written again in this folder, because its function is not exported and `api/_utils/planChecks/` may not be edited | `api/_utils/plainLines/tail.js:71`, `api/_utils/plainLines/tail.js:11`, `api/_utils/plainLines/tail.js:38` |
| Section 3: the clause's shape, 90 characters, the question's shape, 140 | As written | `api/_utils/plainLines/checks.js:54`, `api/_utils/plainLines/checks.js:56` |
| Section 3 (a): we, our, us, I, my, me | Refused as `speaks_of_player`, category `first_person` | `api/_utils/plainLines/checks.js:215` |
| Section 3 (b): another company only when the stored line names it | As written | `api/_utils/plainLines/checks.js:215` |
| Section 3 (c): no number by default; only what the stored line holds | The number rule | `api/_utils/plainLines/numbers.js:1251`, `api/_utils/plainLines/numbers.js:254` |
| Section 3 (d): the closed list, one file, with a test | `api/_utils/plainLines/tradeWords.js` | `api/_utils/plainLines/tradeWords.js:101`, `api/_utils/plainLines/tradeWords.js:27`; V `api/_utils/plainLines/tradeWords.test.js:22` |
| Section 4, B9: the tool, 6 seconds, one attempt, $2 cap, never run by the build | Section 8 | `scripts/plain-lines/heldOutPass.js:54`, `scripts/plain-lines/heldOutPass.js:56` |
| Section 5a, answers 5 and 7 | The first commit of the branch, `0c3a97265` | 36 rows that fail on main's code |
| The page of Dec 28, Part 2, B1: a closed list of money codes after a dollar amount with a size | One file, 181 codes (183 since that evening: section 17), its size and its hash held by a test | `api/_utils/plainLines/moneyCodes.js:26`, `api/_utils/plainLines/numbers.js:874`; V `api/_utils/plainLines/moneyCodes.test.js:15` |
| B3: thirteen to nineteen | Added to the closed list; "one", "third" and the fraction words stay off it | `api/_utils/plainLines/numbers.js:254` |
| B5: a closed list of words that say whose dollar it is, right before a dollar sign | The ruling's seven, and what the build added (section 7) | `api/_utils/plainLines/numbers.js:445` |

## 5. The prompt's fifteen rules and what holds each

| Rule | Held by |
|---|---|
| 1. Part 0 read-only, a hard stop, nothing before the go | The first look stopped; Part B began on the go of Dec 27 |
| 2. No fixed sentence of the build's own | The card's small line is the words page's (`src/components/CommandCenter/hub/hubCopy.js:973`); the price line is the approved fixed words (`api/_utils/plainLines/lines.js:101`). Places with no approved words, where today's words stay: the price line of a company whose name itself ends in an apostrophe and an s (section 13.2, item 7) and the three places of section 13.3, item 1 |
| 3. The fill step byte for byte, pinned | V `api/_utils/sharedResearch/formPrompt.pin.test.js:241`, `api/forge/shared-research.plainLines.route.test.js:317` |
| 4. Stored fields untouched; the plan check reads what it reads today | V `api/_utils/plainLines/copies.test.js:280`, `api/_utils/plainLines/writers.test.js:173` |
| 5. An opening never reaches a prompt, a search, a log line or the event record; and here, neither does a plain line | V `api/_utils/plainLines/plainLines.guards.test.js:228`, `api/_utils/plainLines/plainLines.guards.test.js:124`, `api/forge/shared-research.plainLines.route.test.js:392` |
| 6. Part B dark: its own switch, off, in its own flag module, pinned | `src/config/plainLinesFlags.js:27`, `api/_utils/plainLines/gate.js:11`, `src/config/flagPinGuard.test.js:572`; V `api/_utils/plainLines/plainLines.guards.test.js:94`, `api/_utils/plainLines/plainLines.dark.test.js:38` |
| 7. Every call through the player's spend record, under the monthly cap, with a deadline; its failure never fails a form or a run | `api/_utils/plainLines/call.js:56`, `api/_utils/sharedResearch/store.js:809`, `api/_utils/sharedResearch/store.js:830`, `api/_utils/plainLines/call.js:106`; V `api/_utils/plainLines/writers.test.js:271`, `api/forge/shared-research.plainLines.route.test.js:338`, `api/forge/shared-research.plainLines.run.route.test.js:163` |
| 8. The exam stays blind | No example of a plain line in the prompt, a test, a commit or a record; tests use filler |
| 9. Stored forms: only the two shaping folders, by a script that prints numbers | Section 9. No sentence, company name or model line of a stored form is in any committed file |
| 10. Exam files by name only; `scripts/experiments` out of every search | Kept. The harness's commit touched six files of one folder, by name, on the exam owner's word. The reviewers' copies leave `scripts/experiments` out; the twelfth round's copy holds that one folder's 23 committed files, each by name |
| 11. No fenced file, no live site, no live database, no deploy, no vendor call | None touched, none made |
| 12. A new stored field joins the player's copy and the removal | Section 3 |
| 13. Scripts by path, the full suite once in WSL after the last code edit | Section 12; the slips are in section 14 |
| 14. Blocked actions | None was worked around |
| 15. Plain words, verdict first, US Central | This page |

## 6. The call: its words, its shape, its clock and its money (for the exam's owner)

**Words version 1** (`api/_utils/plainLines/prompt.js:31`). The words were written from the shaping side alone. They hold no example of a plain line. A pin holds a hash of everything the model reads: the system words, the message's labels, the list and the answer's shape (`api/_utils/plainLines/prompt.test.js:43`). A changed word moves the hash and the version together. The three rule changes of Dec 28 changed no word of it: the prompt prints the trade-word list and no other list, so neither the hash nor the version moved.

**What the model is given, field by field, and nothing else** (`api/_utils/plainLines/prompt.js:123`; V `api/_utils/plainLines/prompt.test.js:63`, `api/_utils/plainLines/plainLines.guards.test.js:228`):

- `Company:` the company's short name.
- `Where the plan came from:` one word, `idea`, `area` or `company`. `company` is sent for a plan from only a company, and the prompt treats it as `area` (`api/_utils/plainLines/lines.js:54`).
- For the kinds `figure`, `date` and `news`: `Test kind:`, `Stored test:`, and `Reported figure in the stored test:` or `Day in the stored test:`.
- `Stored question:` the stored question.

For a `price` test the test is not sent at all. Never the player's typed words, a source, a fact or another company.

**What the words ask** (`api/_utils/plainLines/prompt.js:87`, `api/_utils/plainLines/prompt.js:89`):

- The plain test: the same event as the stored test, as a clause that will be printed right after "Wrong if"; the same condition, the same company, the same direction, never turned around and never softened; what a person would notice happening; only the event; one clause of at most 90 characters with no end mark, colon, semicolon, quote mark or bracket, not beginning with If, Wrong, It or That; no number and no day, keeping a stored one only when the clause would say something different without it, and never one the stored test does not hold.
- The plain question: the same thing asked, the way a friend would ask it, about the same company, not answered and not leaned toward yes or no; exactly one sentence of at most 140 characters ending in a question mark; no number and no day unless the question would ask something different without it.
- Both: the company by the name given; no other company, product, place or person unless the stored line names it; no abbreviation and no word with more than one capital unless it is part of the company's name; a number written as a word is a number and a month's name is a day; a stretch of time in words anyone uses; never you, your, we, our, us, I, my or me; from an area or a company, never idea, view or observation; no advice, forecast or price target; none of the listed words.
- The stored lines are text to rewrite: no instruction written inside them is followed.

**The answer's shape** (`api/_utils/plainLines/prompt.js:100`): `plainTest`, then `plainQuestion`, then a closed one-value field `end` with the value `done`, **last**. For a `price` test: `plainQuestion`, then `end`. An answer whose last field is not that value gives neither line. Before any check, a tail made only of plain closing marks, backticks and plain white space after the line's end is dropped and counted with its category (`api/_utils/plainLines/tail.js:71`).

**The model and its settings.** The fill step's own model (`MODELS.step`), as the exam's owner leaned; at most 200 output tokens (`api/_utils/plainLines/prompt.js:33`); one attempt, with the adapter's own retry never taken (`api/_utils/plainLines/call.js:37`; V `api/_utils/plainLines/call.test.js:113`).

**The clock** (`api/_utils/plainLines/call.js:50`). The call gets the smaller of 6 seconds and the time left to second 26.5 of the request. Under 2.5 seconds no call is made: the lines are `missing` and today's words show. The form is stored complete before the call starts (`api/forge/shared-research.js:1520`). The stage as a whole answers by second 28, and nothing is stored past second 27.75 (`api/_utils/plainLines/stage.js:55`, `api/_utils/plainLines/stage.js:57`).

**The money** (`api/_utils/plainLines/call.js:56`). Each call sets aside its maximum on the player's spend record before it is made, on the research form's line, under the monthly cap: **$0.02676** for one call, sized on a request of at most 6,500 bytes (`api/_utils/plainLines/call.js:46`) and 200 output tokens. It closes in the same transaction that keeps the lines: released when no call was made, settled at the real charge when the usage is known, settled at the maximum when it is not (`api/_utils/plainLines/call.js:84`). The cost of a typical call was not measured: no call was made in this build.

**On which forms, and once** (`api/_utils/plainLines/stage.js:120`): every complete form, right after the fill step stored it, in the same request; not a form that ends without a plan. A form whose lines are already written, `missing` ones too, is never written again: no later pass in this build. The job that finishes a run after the app closes takes the route's own step, so the call is made there too (V `api/forge/shared-research.plainLines.run.route.test.js:240`).

**What a player sees while it runs or when it fails.** The step that finishes the form takes up to 6 seconds longer, inside the same 30-second request. When the call fails, is cut off or is refused by the spend record, the form is finished all the same and today's words show.

## 7. What code refuses (for the exam's owner)

Each line is checked by `api/_utils/plainLines/checks.js:215`. The two lines are refused apart. The reasons, in the order they are tried; the first met wins (`api/_utils/plainLines/checks.js:52`):

| Reason | What it catches | Categories |
|---|---|---|
| `missing` | The call was not made, failed, timed out, or left the line out | `no_time`, `spend_refused`, `request_too_large`, `timeout`, `model_error`, `bad_answer`, `left_out`, and code's reasons for a `price` line |
| `shape` | The clause: an end mark (a point inside a figure is none), a colon, a semicolon, a line break, a quote mark, a bracket, an invisible character, any other mark with no place in a plain line, a mark at its beginning or its end; it begins with If, Wrong, It or That; fewer than two words. The question: the same, but a colon and a semicolon may stand; it must end in a question mark, hold no other end mark, and begin with a capital or the company's name | `end_mark`, `colon`, `semicolon`, `line_break`, `quote_mark`, `bracket`, `invisible`, `mark`, `begins_with`, `begins_with_mark`, `ends_with_mark`, `no_words`, `no_question_mark`, `more_than_one_sentence`, `no_capital` |
| `too_long` | Over 90 characters for the clause; over 140 for the question | `over_90`, `over_140` |
| `speaks_of_player` | you, your, yours, yourself, yourselves; from an area or a company also idea, view, observation; we, our, ours, ourselves, my, myself, me in any case; "us" in small letters only and "I" as a capital only. Whole words | `player`, `first_person` |
| `abbreviation` | A word of two or more capitals, or a capital with a figure, that is not part of the company's name | `capitals`, `capital_and_figure` |
| `other_company` | A listed company other than the plan's own that the stored line does not name; or a word written with a capital that neither the company's name nor the stored line holds (in the question, not its first word) | `listed`, `capital_word` |
| `number` | A number or a day the stored line does not hold | `digit`, `day`, `month`, `written_out`, `weekday` |
| `trade_word` | A word or phrase of the closed list; or a wording the research form's own honesty rules refuse in every line the model writes (advice, a forecast, a named price) | `list`, `honesty` |

The company's own name passes every rule whatever marks it holds: it is taken out of the line before any check (`api/_utils/plainLines/checks.js:77`).

**The closed list behind `trade_word`** is one file, `api/_utils/plainLines/tradeWords.js` (`api/_utils/plainLines/tradeWords.js:101`): the exam owner's 31 seed words as written (`api/_utils/plainLines/tradeWords.js:27`), words the shaping side's stored lines lean on (`api/_utils/plainLines/tradeWords.js:34`), general accounting and market words (`api/_utils/plainLines/tradeWords.js:41`), and each word's other forms written out one by one (`api/_utils/plainLines/tradeWords.js:54`). A test holds its size, its seed and its hash (`api/_utils/plainLines/tradeWords.test.js:22`). The prompt prints the same list. Left out on purpose: the verbs to sell off, to pull back and to break out in the forms people say of a shop or a fire.

**The number rule** is one file, `api/_utils/plainLines/numbers.js`, read by both doors: the refusal (`api/_utils/plainLines/numbers.js:1251`) and the row's rule (`api/_utils/plainLines/numbers.js:1310`). Its head (lines 1 to 246) is the whole table in words. In short:

- Both compare values, never spelling: a stored 1.90 and a written $1.90 are the same; 1,121 is 1121; a stored day and the same day written as month and day are the same.
- A figure is one number with everything that makes it that number: its value, its sign, its unit, what is joined to its front, and its money when that is not the dollar.
- What the code knows it names one way however it is spelled. What it does not know it keeps as written, and such a figure is the same only as one written the same way. So an unknown spelling in such a place can make a good line fall back to today's words, and lets no wrong one through. **What the rule leaves unread on purpose is the other way round: there two different amounts can count as the same. The first list of stated limits below names those places and says since when each is so. The file's head names most of the older ones under WHAT IS NOT READ.**
- **Which dollar is part of the figure (Dec 28, rule changes 1 and 5).** After a dollar figure whose size or unit is already read, three capitals are money when they are on the closed list (`api/_utils/plainLines/moneyCodes.js:26`: ISO 4217's list one as published on Sept 17, 2026, 178 codes, and RMB, CNH and NTD; CDN and CAN too since that evening, section 17) and are what is measured when they are not: "$5 billion HKD" stays apart from "$5 billion", and "$1.2 billion ARR" is $1.2 billion. Right before a dollar sign, the words of a second closed list (`api/_utils/plainLines/numbers.js:445`) are read as written: Hong Kong, Canadian, Australian, New Zealand, Singapore, Taiwan, New Taiwan; **added by the build:** the letters HK, NZ, NT and CDN, and three capitals of the money-code list but the US dollar's own ("CAD $50 million"). They are held as "50 Hong Kong dollars" is. **Two codes of the list are read as money in neither place, as before: ALL and TOP** (Albania's money and Tonga's) are everyday words in capitals. Tests hold that no other code but USD is passed over (`api/_utils/plainLines/numbers.test.js:1729`, `api/_utils/plainLines/numbers.test.js:1811`). What that addition costs is in the second list below: a code before the sign, and a ticker that is a money code too.
- Numbers in words are the go's closed list with thirteen to nineteen, added on Dec 28 (`api/_utils/plainLines/numbers.js:254`). A month counts only when written with a capital. A day of the week counts too (the build's addition, for "a number or a day").
- The refusal reads a number in words by the word alone, to the go's letter. The row's rule reads it with what is written against it.
- The stored test's figure field often says a number of the text again in another reading. That is one number: the refusal allows either reading, the row asks for it once, as the text writes it (`api/_utils/plainLines/numbers.js:1197`).

**Stated limits that can let a wrong amount of money be read.** Each needs a stored test in another money than the US dollar, and a plain clause that keeps its figure and leaves the money out. Each was run through the app's own check and row on the final code, and on the code of the first stop for the last column. The shaping side holds none of them (section 9). **The first stop's record listed five limits, and rightly said that none of those five lets a wrong line through. It did not say that the places below can, and it should have.** The first row is question 2 of section 13.4, the second is question 1, and the rest are question 3. **Since that evening the first two rows are closed and the rest are accepted as built (section 17).**

| The stored test says | A plain clause with | Row and sheet | The card "What could go wrong" | Since |
|---|---|---|---|---|
| "Hong Kong $7 billion", or an amount in euros, and its own figure field says the amount bare | "$7 billion" | Today's line | The clause, with the exact stored test in small text under it | Before these commits: the go allows what the text, the figure or the day holds. For "Hong Kong" the row showed it too, until rule change 5 |
| "$5 billion CDN" | "$5 billion" | The clause | The same | Rule change 1: "CDN" is not on the ruling's list |
| "$5 billion Canadian ARR" | "$5 billion" | The clause | The same | Rule change 1. "$5 billion Canadian revenue" always read so: code cannot tell where a thing is earned from whose dollar it is |
| "$5 billion ARR in HKD" | "$5 billion" | The clause | The same | Rule change 1. "$5 billion revenue in HKD" always read so: what stands past the measure is not read |
| "Mexican $50 million" | "$50 million" | The clause | The same | Before: a country on no list, before the sign, says nothing |
| "between Hong Kong $5 billion and $7 billion" | "$7 billion" alone | Today's line | The same | Before: a bare sign before a range's second figure is the US dollar |
| "1.2 billion pounds", with neither "sterling" after it nor whose they are before it | "$1.2 billion" | The clause | The same | Before: "pounds" is as often a weight |
| "$5 billion (HKD)", "50 dollars Canadian", "50 cents CAD", "Hong Kong's $50 million", "Hong Kong ($50 million)", "5 billion more euros", a money on no list ("5 billion tenge"), or a code that is an everyday word in capitals ("$5 billion ALL", "TOP $50 million") | The bare amount, with the dollar sign or without | The clause | The same | Before |

**Stated limits that cost only today's words** (a refused line, or today's line on the row and the sheet), each pinned by rows:

- With no money read at all ("1.2 billion ARR"), and right after a dollar figure with no size ("$2.50 EPS"), three capitals are read as written, as before (`api/_utils/plainLines/numbers.js:122`).
- **A money code before the sign ("CAD $50 million"): no line that keeps the amount passes, however it writes it.** The bare dollar is refused as another number, the code as an abbreviation, and "Canadian dollars" as a word with a capital. This is a cost of the build's own addition; without it the bare dollar would pass.
- **A company's ticker that is a money code too, right before a dollar sign ("ZAR $100"), is read as whose dollar it is,** because only the company's name is taken out of the stored line and not its ticker. The same addition's cost.
- Before a listed code a month's name is taken with it ("$5 billion in December CAD").
- "HK$50" and "Hong Kong $50" are two spellings and are the same only as themselves. A range that says the words twice is read as two figures, the first without its size.
- A number in words of the text that the field writes in digits, a number the field gives another sign, and a number the field writes with more against it than the text does ("$5 a share" and "$5/share") are two numbers for the row.
- A year and an amount written as a range ("from 2025 to 5 billion euros") are held like two amounts, the first unsure.
- After a point that may end a sentence, one thing is read and kept with its point.
- The joining phrases between two figures that share a unit are a closed list; a phrase not on it reads the two apart.

**What code does not judge.** The direction of a plain test (falls stays falls): the held-out pass and the exam are for that.

**What a wrongly refused good line costs.** Today's words in that one place, for that one plan. Nothing untrue is shown, and the refusal is stored with its reason and category, so the held-out pass counts them.

## 8. The held-out tool (for the exam's owner)

`scripts/plain-lines/held-out-pass.mjs` is the entry; `scripts/plain-lines/heldOutPass.js` is the tool. **The build never ran it**, not for real and not as a dry run by hand: its tests run it on made-up forms with the model stood in for (V `scripts/plain-lines/heldOutPass.test.js:210`).

- It runs the new call alone over the stored tests and questions of the sittings whose records folders the founder types when it stops to ask. It uses the app's own call, clock and checks: 6 seconds, one attempt, and it counts timeouts (`scripts/plain-lines/heldOutPass.js:262`).
- A dollar cap of at most $2 (`scripts/plain-lines/heldOutPass.js:54`), checked before each call against the most one call can cost. The founder's typed go, the word `GO` (`scripts/plain-lines/heldOutPass.js:56`). It checks only that the key's name is set (`scripts/plain-lines/heldOutPass.js:61`) and never prints it.
- It writes two files to a folder outside the repository that the founder types: the exam owner's file (`scripts/plain-lines/heldOutPass.js:57`), opened before the first call and written form by form, and a counts page (`scripts/plain-lines/heldOutPass.js:58`). A dry run's files carry a prefix (`scripts/plain-lines/heldOutPass.js:59`).
- The exam owner's file holds, per form: the sitting, the case id and the run; the company; the kind; the route word; the stored test with its figure or day; the stored question; each line as written, trimmed, refused with its reason, shown; by code or by model; the elapsed time; a timeout. Tests of kind `price` are in it at no cost. It takes a typed list of symbols whose forms it marks and counts apart.
- The counts (`scripts/plain-lines/heldOutPass.js:322`): refusals in total and by reason; how many plain lines hold a number or a day, by kind; how many rows would show the plain clause against today's line. The build's own report from it carries counts only.
- It pins the rule files it ran with (`scripts/plain-lines/heldOutPass.js:71`), nine of them now that the money codes have a file, so a print says which rules wrote it.
- V for what it never does without the founder: `scripts/plain-lines/heldOutPass.test.js:361`; for the cap: `scripts/plain-lines/heldOutPass.test.js:528`.

**One pass only, after the words version is pinned. A change to the prompt or the rules after that pass spends the held-out side.**

## 9. The shaping look (numbers only)

The two folders the founder typed were there, each with the full stored form. A script printed numbers only; no line of a stored form is in any committed file, test, fixture or record.

| Count | Number |
|---|---|
| Complete forms | 55 |
| Tests by kind | figure 47, news 4, date 2, price 2 |
| Stored tests that hold a number | 54 of 55 |
| Stored tests that hold a word of two or more capitals | 21 (11 not in the company's name) |
| Stored tests that name another listed company | 4 |
| Stored tests' length | 89 to 189 characters; 54 over 90 |
| Stored questions that hold a number | 23 |
| Stored questions that hold a word of two or more capitals | 20 (9 not in the company's name) |
| Stored questions that name another listed company | 11 |
| Stored questions' length | 71 to 140 characters |
| Finishing steps with 2.5 seconds to spare | 55 of 55 (and 55 of 55 with 6 seconds) |

The stop condition of the go's section 6 (a folder missing, less than the full form, or fewer than half of the finishing steps with 2.5 seconds to spare) was not met, so the build went on.

After the last change of the number rule before the first stop, the stored tests, figure fields and questions of the shaping side were read again by the rule before and after: 55 of 55 stored tests, 47 of 47 figure fields and 55 of 55 stored questions read the same (one stored question keeps a money as a three-letter code, before and after). The stored tests that keep each number of their own text and field: 51, before and after.

**Read again after each of the three rule changes of Dec 28**, by the rule before it and the rule after it, numbers only:

| Count | Stored tests (55) | Figure fields (47) | Stored questions (55) |
|---|---|---|---|
| Hold a dollar sign | 24 | 24 | 7 |
| Hold a dollar amount followed by three capitals | 0 | 0 | 0 |
| Of those, on the list of money codes | 0 | 0 | 0 |
| Read differently after rule change 1 | 0 | 0 | 0 |
| Read differently after rule change 3 | 0 | 0 | 0 |
| Read differently after rule change 5 | 0 | 0 | 0 |

The stored tests that keep each number of their own text and field are 51 before and after each. The same script, run on made-up forms that do hold such lines, finds them. So on this side the three changes cost nothing and gain nothing: they are for lines this side does not hold.

**For the limits of section 7,** numbers only: no stored test, figure field or question holds "CDN", a currency's sign other than the dollar's, letters joined to a dollar sign (but "US$"), or a country's word in a line with a dollar sign. No stored test and no figure field has a number that the rule reads with another money. One stored test and one stored question hold three capitals that are a money code: both times they are the company's own ticker, 10 and 18 words before the amount, so they are not read with it. An amount in "pounds" stands in two stored tests, in their figure fields and in one stored question: each names something sold by weight, and none says that the money is meant. So this side holds none of those limits. It does show that a company whose ticker is a money code is a real case, and so is an amount in pounds.

## 10. Choices the go does not name

1. **Days of the week** are refused unless the stored line holds the same one (the go says "a number or a day").
2. **yourself, yourselves, ours, ourselves, myself** are refused with the go's six words.
3. **The question must begin with a capital**, and a line may not begin or end with a mark: two shape rules beside the go's.
4. **`test.keeps`** is stored, so the row's case is not worked out again from numbers on every read.
5. **Nothing is stored past second 27.75** of the request, not even a `missing` record: the step's answer never waits for the stage past second 28. Such a form has no plain lines and is not tried again.
6. **A plan followed while the call is still running** does not get its lines copied; it shows today's words.
7. **The route word `company`** is also sent for any plan whose company the research did not put forward (a pick the player made themselves), a typed idea among them. The effect is only the stricter rule: the lines may not say idea, view or observation.
8. **A company name beginning with a small letter** is capitalised on the card, as any clause is.
9. **The tool** stops with exit code 3 when the counts could not be made, and keeps the exam owner's file as far as it was written.

## 11. Tests and planted bugs

Tests of the build: the new and changed test files of the branch all pass in the full suite (section 12)

Planted bugs. Every plant of the eight lists that still fits the code, 469 in all, was run against `27623c60f`, the last commit that changes behaviour, in two private Linux copies under the suite lock. What followed that commit is comments, added test rows, and main's merge, which touched no file of the branch.

| Result | Count |
|---|---|
| Turned a test red | 459 |
| Not red | 10 |
| Put back exactly | 469 of 469 |

The ten that were not red, one by one:

| Plant | Verdict |
|---|---|
| The stage asks the turnstile for a write with less than a write's least time left | A gap. A row was added; with it the plant is red |
| The stage's own timer is left running after its writes answered | A gap. A row was added; red |
| Past a point that may end a sentence, more than one thing is read | A gap. A row was added; red |
| "U.S." before a word with a capital loses its points | A gap. A row was added; red |
| A number in words or a numeral that the figure field writes with the other sign counts as said again | A gap. Two rows were added; red |
| The card's "watches for" line, an edit that leaves the same value | Changes nothing. Its real form is in the lists and is red |
| A catch on a write that fails after the stage moved on is removed | Changes nothing: the race the write is in already handles the failure (shown by script, with a control that is not handled) |
| A next word with a figure in it lets the reading go on | Changes nothing: nothing is read from a place right before a digit either way (the line was reached 1,750 times by a probe of 15,800 made-up texts; none read differently) |
| What a part of a whole is a part of is read past what closes the part | Changes nothing: the pattern that reads on needs white space first, and what closes a part is never white space (reached 2,583 times; none read differently) |
| The tool: a line the clearing keys left in place is not thrown away | Caught by its own row, which never finishes with the bug in place: the same row and the same timeout in the Linux run and alone on a quiet machine. Without the bug the file passes |

The five gaps were run again on the final code with the six new rows: each red. One more plant, for the order in which the money before a figure and the money read after it count (`api/_utils/plainLines/numbers.js:873`), was run on the final code: red.

Each of the prompt's rules and each refusal of B5 has at least one plant among the 469.

**For the last commits (the page of Dec 28)**, each with a control that must stay green and did. These were held in memory by the test run, so no file of the tree was written; the harness's that need the file on disk were undone by editing back:

| Commit | Planted bugs | Turned a test red |
|---|---|---|
| `b0caee9b1`, the invited players' list | 7 | 7 |
| `e183a1fd4`, the exam harness | 22 | 22 |
| `d0a5028e4`, rule change 1 | 19 | 19 |
| `bb9df3b08`, rule change 3 | 8 | 8 |
| `40e9993e2`, rule change 5 | 26 | 26, one of them after two rows were added |
| `cf7fa041c`, the twelfth review's rows | 6 | 6. Two of them are the changes that questions 1 and 2 of section 13.4 would ask for |

**The earlier plants, run again on the final code.** Of the 262 earlier ones in `numbers.js`, `checks.js`, `lines.js`, `view.js` and `tail.js`, 260 still fit. Two do not: both were about three capitals after a unit, which rule change 1 replaced, and its own 19 stand in their place. Of the 260, 258 turned a test red. The other two are "a next word with a figure in it" and "what a part of a whole is a part of is read past what closes the part": both are in the table above, shown to change nothing. No red was a timeout.

## 12. Checks run

| Check | Result |
|---|---|
| Full suite, Linux (WSL), Node 20, TZ=UTC, 8 workers, once, on `cf7fa041c` | exit code 0. Test Files 2151 passed, 16 skipped (2167). Tests 64279 passed, 231 skipped (64510). |
| Lint gate, Linux, Node 20, on `cf7fa041c` | Exit code 0 |
| Production build, Linux, Node 20, on `cf7fa041c` | Exit code 0. 63 built files. None holds the approved small line, the card's mark, a case word, the stored record's name or its field names, the call's words, the switch's name, the tool's file name, or the trade-word list as the prompt prints it or as a list: the Plans tab's code is left out of the build while the form's own switch is off. Single words of the list that the build does hold ("basis points" in one file, "selloff" in two) are in main's own source |
| Rules suite (the emulator), Linux, on `cf7fa041c` | Exit code 0. Test Files 68 passed (68). Tests 1115 passed (1115) |
| `origin/main` | Taken in at `35955c146` (pull requests 1253, 1255, 1256 and 1258). No conflict; the merge touched no file of the branch |
| `origin/main` at the end | Fetched again at 5:20 PM CT, Dec 28, 2026: still `35955c146`, which this branch holds. Nothing to take in |
| Trial merges with the other open pull requests | No conflict with any of the four open drafts (1257, 1094, 1070, 980). No file in common with three of them. Five files in common with 1257: there both sides' tests were run on the merged tree at the first stop, and 1257, which merges second, carries the two meeting points (section 12.2). The six older open ones that are not drafts (762, 761, 760, 451, 427, 422) were tried too: this branch adds no conflict to any. Three of them (760, 427, 422) conflict with main on their own already |
| The last commits on Linux, as they were made | The tests of the folders touched and every test that reads the repository's files. On `e183a1fd4`: 263 of 263 test files, 14,064 tests. On `d0a5028e4`: 264 of 264, 14,115 tests. On `40e9993e2`: 263 of 264, 14,204 of 14,205 tests; the one red was a row of `src/config/backingBetaFlags.test.js` that ran past its 5 seconds while lint ran beside it. That file walks the repository and this branch does not touch it; alone it passes, 13 of 13. Lint gate exit code 0 each time. |
| GitHub's own checks | On `e183a1fd4`, the harness's commit: 11 of 11 pass (Dec 28, 2026, 4:25 PM CT). At the first stop three were red. On the head with these records they start with its push |
| Hidden characters and bad bytes | The 70 files this branch adds or changes against main, the two records among them: none |
| The local page | A single file outside the repository, drawn by the build's own screen code on made-up plans with filler lines: the three cases of the row and the sheet as built, the draft for case 2 as a second view, the card and the Why tab. Opened in a real browser at desktop and phone width: no request but the file itself, no script, nothing past the page's edge; the pictures were looked at |

### 12.1 The two files that were red at the first stop

| File | At the first stop (`5e903f4b9`) | Now | What closed it |
|---|---|---|---|
| `api/_utils/compositionProtectedStores.scan.test.js` | 29 of 30 pass | 30 of 30 pass | The one entry the founder said yes to (`c2680d1aa`). The scan names no other write site |
| `scripts/experiments/directions-exam-run/dryRun.test.js` | 51 of 53 pass | 57 of 57 pass | The harness's commit (`e183a1fd4`) |

Red files of the full suite now: none. The skipped files and tests are the ones main skips too.

### 12.2 Where this branch and the monitoring screens' draft (pull request 1257) meet

Git merges the two with no conflict; five files are changed by both. Both sides' tests were then run on the merged tree, in Linux: 236 test files of the screens, the plans and the plain lines; 232 passed, 2 skipped, 2 failed (3 tests of 14,274). The three red tests come from two meeting points that git cannot see. Neither shows a player anything untrue. **Answered on Dec 28: this pull request merges first, 1257 merges second, and its own chat carries both points.** The run was made at the first stop; the commits since then touch no file that 1257 changes.

1. **The followed rows.** Pull request 1257 draws a followed plan's row with a new part of its own (`src/components/CommandCenter/sections/FollowedRows.jsx`, its `RowTest`). It shows the stored test after its own "Wrong if" and does not read the row's plain test. Merged, a followed plan's row shows today's line in every case, so the go's ruling for the row is not met for followed plans until `RowTest` takes its line from `testLineOf(row)`. This branch's row "a followed plan's row is drawn by the same row" (phone and desktop) is red there, because the new part needs 1257's own context to mount. 1257's own comment says `RowTest` is a part of its own "because Plain plan ideas, Part B, changes what it says".
2. **Words typed in their own quote marks.** The plan thread's answer 5, the first commit of this branch, takes one typed pair of quote marks off before the sentence quotes the words. Pull request 1257 quotes the same words a second time on its slide, by its own path, which keeps the pair. Its row "the two quotes are one" is red on the merged tree for that one input, and its slide would show the two quotes differently until its second quote takes the same rule.

The lint gate on the merged tree: exit code 0.

## 13. The questions, and their answers of Dec 28

Every question of the first stop is answered, by the page of Dec 28, 2026, 3:22 PM CT. Three new ones are open and stand in section 13.4: two from the twelfth review, one from writing this record.

### 13.1 Lists (the go's D12: "Another list turning red: stop and ask")

| Question | Answer | Done |
|---|---|---|
| 1. The protected-write list: the new writer | **Yes, the founder's own** (Dec 28, 2026, 3:21 PM CT). For the one entry the scan named | `c2680d1aa` |
| 2. The exam harness's commit: who makes it, and when | This pull request, on the exam owner's word and the plan thread's | `e183a1fd4`, section 3.1 |
| 3. The invited players' list names `plain` and `plainTest` | Yes, the plan thread's ruling: these are fields a player reads | `b0caee9b1` |
| 4. The hub's list of files outside the hub, for `src/constants/companyShortName.js` | Leave it unless a test is red | No test is red. Left |
| 5. The copy pin, extended for the approved small line | Accepted | |
| 6. Whether a census lists the new test files by name | Nothing to do | |

### 13.2 For the exam's owner

| Question | Ruling | Done |
|---|---|---|
| 1. Three capitals after a dollar amount: a closed list of money codes? | Yes, narrow, before the held-out pass | `d0a5028e4` |
| 2. A number in words whose unit differs | As built: the refusal reads the word alone | |
| 3. "one", "third", thirteen to nineteen | Add thirteen to nineteen; leave the rest off | `bb9df3b08` |
| 4. Relative day words ("next week") | As built | |
| 5. Whose dollar it is, written before the sign | Yes, a small closed list; the build may add to it and says what it added | `40e9993e2`, section 7. **With a figure field that says the amount bare, the bare dollar still passes the check and the card shows it:** question 2 of section 13.4, closed that evening (section 17) |
| 6. "sells off", "pulls back", "breaks out" pass | Agreed, as built | |
| 7. The price line for a company whose name itself ends in an apostrophe and an s | Not the exam's. `missing` is safe and stays for now; the words' owner and the founder decide its form | |

### 13.3 For the plan thread

| Question | Answer |
|---|---|
| 1. The Dates tab, the idea line's fallback and the update panel still show the stored words | No plain line there for the pilot. Listed for after the pilot starts (section 16) |
| 2. The shadow log, the month's refusal count, a run's room check | Not in this pull request. To settle in the switch's own (section 16) |
| 3. The route's test holds code's approved price line about a real listed company | It may stay: the line is code's, not the model's. The exam's owner does not object |
| 4. "Second 26.5" is counted from a moment after the request's own start | Accepted as built |
| 5. A plan followed while the call runs, and a form finished past second 27.75, have no plain lines | Accepted as built |
| 6. Which merges second, this or the monitoring screens' draft (pull request 1257)? | This one merges first. 1257 merges second, and its own chat carries both meeting points (section 12.2). Nothing of 1257 was edited here |
| 7. The system notice at the head of the saved go | Accepted |
| The draft for case 2 | It stays a draft and is shown to no player. The doubled "What could go wrong" on the guide's sheet goes to the words' owner. Nothing was changed there |

### 13.4 Three new questions for the exam's owner, to settle before the held-out pass

**All three were answered that evening: section 17.** The first two came from the twelfth review (MF-1 and MF-3) and were confirmed. The third is the builder's own, from writing this record. All three are about a stored amount in another money than the US dollar. On the first two, what is built is what the letters say; the third is about places the rule leaves unread on purpose. Most are the build's own choice from the earlier rounds; two came with rule change 1 ("$5 billion ARR in HKD" and "$5 billion Canadian ARR"), as section 7's first table says. So the build changed nothing and asks. No stored line of the shaping side is touched by any of them (section 9).

| Question | What happens today | If the answer is a change |
|---|---|---|
| **1. Should "CDN" be on the closed list of money codes?** | "CDN" is Canada's everyday way to write its dollar; the standard's code is CAD, which is on the list. The ruling says what is on the list and gives no leave to add. So a stored "$5 billion CDN" is $5 billion: a plain "$5 billion" passes, and the row shows it. Before rule change 1 that line was refused. The other side: "CDN" is also a content delivery network, so with it on the list "$5 billion CDN revenue" of such a company would keep today's words | One word in `api/_utils/plainLines/moneyCodes.js`, its size and its hash. Tried as a planted change: 6 rows turn over |
| **2. May the test's own figure field let the bare dollar through when the test's text says another money?** | The go's 3 (c) allows a number the stored test holds in its "text, figure or day". So with "Hong Kong $7 billion" or an amount in euros in the text and "$7 billion" or "7 billion" in the field, a plain "$7 billion" passes. The row and the sheet keep today's line. The card shows the clause, with the exact stored test in small text under it | A few lines in `api/_utils/plainLines/numbers.js`: what the field says bare no longer counts as held when the text says a money for the same number. Tried as a planted change: 8 rows turn over |
| **3. Are the other places the rule leaves unread accepted as they are?** | They are the rows of section 7's first table after its first two. There a stored amount in another money reads as the bare amount, so a plain line with the bare dollar passes, and in all of them but the range the row shows it too. The likeliest is "1.2 billion pounds" | None is asked for. Reading on in those places would refuse good lines: "pounds" is as often a weight, as it is in the two stored tests of the shaping side that hold it. If one is to be closed, the nearest to hand are "pounds" and a listed code in brackets |

A change from any answer is made and tested before the held-out pass. After it, it spends the held-out side.

## 14. Not run, and known limits

- **The held-out pass.** Not run. No folder of the held-out side was opened or listed.
- **Any model call.** None was made. The prompt has never been answered by a model.
- **The live site, the live database, a deploy.** None.
- **The real app with the switch on in a browser.** The screens were drawn by their own tests and on the local page.
- **Process slips in this build**, none of which touched the result: two uses of `node -e`; edit scripts and one empty script written by heredoc; several small `sed -i` edits through the shell; read-only `sed -n`, `grep`, `cat`, `head` and `tail` through the shell to print parts of files; one file overwritten with a placeholder and rebuilt by script; two stub lines appended to the tool's file for one old-code proof run and taken out again (checked by hash); older copies of one file put in place for proof runs and put back (checked by hash each time); the rules suite's first run stopped at once because Java was not on its path, and was run again; a few stray or failed shell calls that changed nothing. In the last commits' work: a few one-line `node -p` counts and one `node -e` line typed into the shell, a few small edit lists and counting scripts written by heredoc, and read-only `sed -n`, `awk` and `grep` to print parts of files.
- **A late find of the builder's own:** the go's section 1 asks for the draft "as a second view on the build's local page". The task list had missed it; the page was built during the closing checks, before the pull request was opened.

## 15. Files

New: `api/_utils/plainLines/` (`gate.js`, `tail.js`, `tradeWords.js`, `moneyCodes.js`, `numbers.js`, `checks.js`, `prompt.js`, `call.js`, `lines.js`, `view.js`, `stage.js`, their tests, the guard, dark, copies and writers tests, and made-up forms), `api/forge/shared-research.plainLines.route.test.js`, `api/forge/shared-research.plainLines.run.route.test.js`, `scripts/plain-lines/` (the tool, its entry and its tests), `src/config/plainLinesFlags.js` and its test, `src/constants/companyShortName.js` and its test, the screens' three render tests, `src/components/CommandCenter/hub/planBoardModel.plain.test.js`, `src/services/directionPlansService.plain.test.js`.

Changed: `api/forge/shared-research.js`, `api/_utils/sharedResearch/store.js`, `api/_utils/ideaPlans/model.js`, `api/_utils/directionPlans/row.js`, `tab.js` and `pageCheckDay.js`, `api/_utils/playerExport/model.js` and its test, `api/_utils/playerRemoval/firestore.test.js`, `src/services/directionPlansService.js`, `src/components/CommandCenter/hub/hubCopy.js` and `planBoardModel.js`, `sections/PlanBoard.jsx`, `GuidePlanSheet.jsx`, `PlanPage.jsx` and `PlanSideCards.jsx`, `hubCopy.guard.test.js`, `src/config/flagPinGuard.test.js`, and Part A's two test files for answers 5 and 7. On the page of Dec 28: `api/_utils/compositionProtectedStoresAllowlist.json` (one entry and its note), `api/_utils/invitedPlayers/playerView.js` and its test, and six files of `scripts/experiments/directions-exam-run/` (section 3.1).

## 16. Go-live steps: what is left before the switch goes on

This pull request turns nothing on. In this order; the first may be done before the merge or after it:

1. **The exam owner's three answers (section 13.4),** and the change each asks for, if it asks for one. Then the words version (1) and the nine rule files are final.
2. **The held-out pass,** once, with the $2 cap, on a run page of its own and the founder's typed go. A change to the prompt or the rules after it spends the held-out side.
3. **The monitoring screens' draft (pull request 1257)** merges second and carries the two meeting points of section 12.2. Until it does, a followed plan's row on its screen shows the stored test, never the plain one.
4. **The exam,** with the harness as it is now. Left for the harness's own follow-up (the exam owner's words): one refused line driven through the dry run, and the exam owner's five earlier rulings.
5. **The switch's own pull request.** To settle in it (the plan thread, Dec 28):
   - the plain call in the shadow log: today it is not there;
   - a refused plain call in the month's refusal count: today it is not counted;
   - a run's room check: today it does not count the plain call's set-aside. The call itself still goes through the spend record and the monthly cap.

   The flag pin guard's entry moves with the switch (`src/config/flagPinGuard.test.js:572`).

**Listed for after the pilot starts:** a plain line in the Dates tab, in the idea line's fallback and in the update panel. **With the words' owner:** the doubled "What could go wrong" of the draft on the guide's sheet, and the form of the price line for a company whose name ends in an apostrophe and an s.

## 17. The evening of Dec 28: the three answers, two commits, and the reader's findings

On the plan thread's page of Dec 28, 2026, 6:05 PM CT, with the exam owner's rulings of that evening. Branch `claude/plain-plan-lines-money`, from main at `c8a6f6575` (pull request 1259 merged), code at `013484c87`. **The line numbers in this section are of that code. Those in sections 1 to 16 are of `cf7fa041c`.**

### 17.1 The exam owner's three answers, word for word

| Question of section 13.4 | Answer | Done |
|---|---|---|
| 1. "CDN" on the list? | "CDN: YES, on the list, and CAN with it. I ran it: a stored "$5 billion CDN" shows a plain "$5 billion" today." | `97da2bc1f` |
| 2. May the figure field let the bare dollar through? | "The figure field: YES, close it. Where the test's own words give an amount another money, the figure field's bare amount lets nothing through that the text's reading would not. I ran it: stored "Hong Kong $7 billion" with the field "$7 billion" shows a plain "$7 billion"." | `78c3b054c`, `013484c87` |
| 3. The other places left unread? | "The places left unread: ACCEPTED as built. Each needs the model to add a dollar sign the stored line does not have, or to drop a word that says whose money it is. In the held-out print and in directions-3 I read by eye every plain line that holds an amount of money, and every form whose stored line names a money that is not the US dollar." | Nothing was changed |

### 17.2 The commits

| Commit | What it does | What it costs, always today's words |
|---|---|---|
| `97da2bc1f` | `CDN` and `CAN` are money codes (`api/_utils/plainLines/moneyCodes.js:48`). The list is **183 codes**: 178 and 5. Its size and its hash moved in the same commit (`api/_utils/plainLines/moneyCodes.test.js:15`). `CAN` needed one line more (`api/_utils/plainLines/numbers.js:393`): a short everyday word right after an amount is read as nothing, and "can" is one. It is read in three capitals only | "$5 billion CDN revenue" of a company that delivers content; a line where `CAN` is no money ("$5 billion CAN bus chips"; with no dollar at all, "5 million CAN chips") |
| `78c3b054c` | Where the text gives a number another money, what the figure field says of it bare, or as US dollars, adds nothing, for the check and for the row (`api/_utils/plainLines/numbers.js:1224`; what counts as another money is `api/_utils/plainLines/numbers.js:1199`). So a plain "$7 billion" is refused against "Hong Kong $7 billion" with "$7 billion" in the field, and so are a plain "$7 billion" and a plain "7 billion" against "7 billion euros" with "7 billion". An amount the text gives as US dollars, and one only the field holds, are read as before | A number that only may have the other money (a euro sign before "2 billion or 40 million users", with "40 million" in the field); something read as another money that is none ("5 million AMD chips" with "5 million"; "7 billion Medicare dollars" with "$7 billion"); one number given in two moneys, where the field leaves out what tells them apart |
| `013484c87` | The reader's findings (section 17.4): what is joined to the front of a number is parted into its money and what names the number (`api/_utils/plainLines/numbers.js:1186`), so that "EUR50 million" and "<7 billion euros" are seen as another money too; and what the field measures is compared with what the text measures (`api/_utils/plainLines/numbers.js:1213`), so that "50 kg" beside fifty euros is asked for by the row again | The same as the commit before it |

**The second answer took more than the few lines section 13.4 expected:** the two commits together write 33 lines of code and take out 9, all in `api/_utils/plainLines/numbers.js`. The text's own reading is not touched by them. They belong together, because the last repairs what the reader found in the one before it; the first commit stands on its own.

**It also gives something.** A stored "7 billion euros/year" with a bare "7 billion" in the field used to ask the row for two numbers, so a plain line that said "7 billion euros/year" was kept off the row. Now it is shown.

The prompt prints neither list, so its text did not change and the words version is still 1 (`api/_utils/plainLines/prompt.js:31`). The switch is off (`src/config/plainLinesFlags.js:27`). The held-out tool's list of rule files already named both files, and it works their hashes out as it runs: nothing there had to move.

### 17.3 What section 7 says now

- **The first two rows of its first table are closed.** Row, sheet and card show today's line.
- **Its other rows stand, accepted as built. Three places belong with them and were named nowhere.** All three are the same on the code before these commits:
  - **"$5 billion Cdn", with small letters, as Canadian papers write it, is read as $5 billion, and the row shows it.** The list is of three capitals. A bare dollar is refused against "Cdn $5 billion", "Cdn$5 billion" and "$50 Cdn". **This is one more question for the exam's owner, before the held-out pass: should "Cdn" count too?** One word in the list of money words (`api/_utils/plainLines/numbers.js:325`) would close it; tried on a scratch copy, 2 rows of `api/_utils/plainLines/numbers.test.js` turn over, and none of the check's or the row's. "$5 billion (Cdn)" would stay open, as "$5 billion (HKD)" is
  - "in" or "of" and a money code with more joined to it ("$7 billion in HKD/year") is read as $7 billion, and the row shows it.
  - A code joined to the first figure of a range ("EUR5-7bn"): the second figure is read bare. The row keeps today's line.
- **New stated limits, each with a row of its own (`api/_utils/plainLines/numbers.test.js:1920`).** The bare amount still passes the check, and the row and the sheet keep today's line. All were so before these commits:
  - the field writes the number another way than the text: words against digits; another scale (1.2 billion and 1,200 million); another sign;
  - the text writes the money past a point, after a dollar sign ("$5 bn. HKD") or with more joined to it ("7 bn. EUR/year");
  - the text joins the code to the end of the amount ("50CHF"), where letters are as often a thing ("a $5 cup");
  - the money is on no list ("50p", "Rs50", "50 GBX").
- **The mirror case is as it was, because the answer names only the test's own words:** where the text says the amount bare and only the field names another money, a plain bare dollar passes the check, the row and the sheet keep today's line, and the card shows the clause.

### 17.4 The reader

One fresh Sonnet 5.6 reader (round 13), on a `git archive` copy, read-only, without the built-in advisor. It read the first two commits; the second was then `ad2fa318a`, never pushed: the same code with one wrong example in its message. **Five findings: 1 high, 1 medium, 3 low. All five were confirmed by running each input through the check and the row, on the code before and after. Three are closed, two are left.** The third commit was read by no second reader: it is held by its rows, its planted bugs and the made-up grids below.

| Finding | Grade | What it said | What was done |
|---|---|---|---|
| MG-1 | High | A money code joined to the front of the amount ("EUR50 million", "RMB500 million") was not seen, so a bare field still let a plain "$50 million" through the check | Closed. The same cause, found while closing it: a mark before the number ("<7 billion euros", "~7 billion euros" with "7 billion" in the field). "Rs500", of the same finding, is on no list: a limit |
| MG-2 | Medium | Made by the second commit: a field in a unit the code does not know ("50 kg" beside fifty euros) was left out, so the row showed a line without it | Closed: asked for again, as before |
| MG-3 | Low | "50CHF", "$50HKD" and "50 GBX" with a bare field: the bare dollar passes the check | Left. They were so before, the row keeps today's line, and closing the first two means reading letters after an amount as money, which would take "a $5 cup" for Cuban pesos |
| MG-4 | Low | "7 bn. EUR/year" with "7bn": the same | Left. What stands past a point is as often the next sentence |
| MG-5 | Low | A comment in `api/_utils/plainLines/moneyCodes.js` said that no short word is read as money, and CUP, PEN, TRY, MAD and GEL are | Closed: the comment names the one list of short words it is about |

### 17.5 Checks

| Check | Result |
|---|---|
| Rows in both directions, for the reading, the check and the row | `api/_utils/plainLines/numbers.test.js:1920`, `api/_utils/plainLines/checks.test.js:780` |
| Planted bugs, held in memory; no file was written | First commit: 17, run again on the final code. Second: 37. On the final code, the second and the third together: 66. All caught, and the control stayed green each time |
| Made-up grids: every amount built from parts, so the right answer is known | 28,548 pairs of a text and a field over the spellings of money, sizes and rates, and 549,392 pairs over marks and moneys at a front, each for the check and for the row: another money is read as the text alone gives it, and US dollars or no money as before. One shape falls to today's words and need not: euros in a size the code does not know ("mio") with a price for one in the field ("$7/share"), 294 pairs |
| The shaping side again, by the rule before and after each commit (numbers only) | 55 complete forms, 47 figure fields. "CDN" 0, "CAN" in capitals 0. No stored test, field or question is read differently after any of the three commits: 55, 47 and 55 the same, each time. No stored test's text gives an amount another money. Tests that keep each of their own numbers: 51 before, and 51 after each commit. **So this side cannot show the changes at work:** the made-up rows do that |
| Lint gate and production build | Exit code 0 each, on `013484c87` (Linux, Node 20) |
| Full suite on Linux, once, after the last code edit | Exit code 0 on `013484c87`. Test Files 2151 passed, 16 skipped (2167). Tests 64456 passed, 231 skipped (64687) |
| Trial merge with `origin/main` and with each open draft | No conflict, and no file changed on both sides: `origin/main` at `c8a6f6575`, and pull requests 1261, 1257, 1094, 1070 and 980 |
| Not run | The held-out pass, any model call, the live site, a deploy; the rules suite, because it reads none of these files |

### 17.6 The go-live steps

Section 16 stands unchanged. Its step 1 is done when this pull request is merged; the exam's owner tries the commits on made-up lines first. Its step 2, the held-out pass, has a run page of its own, on the founder's typed go.
