# Plain plan ideas, Part B: the plain warning sign and the plain question. Build record

Branch `claude/plain-plan-lines`, code at `5e903f4b9`. Built Dec 27 and 28, 2026 (US Central), on the plan thread's written go of Dec 27, 2026, 3:46 PM CT (corrected 3:48 PM CT; section 5a added 10:11 PM CT). The review has [its own page](20261228_PLAIN_PLAN_IDEAS_PART_B_REVIEW.md).

Marks: **V** = verified by the test, run or script named beside it. **A** = assumed, not checked.

## 1. Verdict

| Question | Answer |
|---|---|
| Is it built? | Yes: the switch, the second call with its prompt and its pin, the checks, the two writers and the money, the plan's copy, the player's copy, the three screens and the Why tab, and the held-out tool. |
| Is anything live? | No. The switch is off (`src/config/plainLinesFlags.js:27`), pinned by the flag pin guard (`src/config/flagPinGuard.test.js:572`). With it off no call is made, nothing is stored and every screen shows today's words (V: `api/_utils/plainLines/plainLines.dark.test.js:38`, `api/forge/shared-research.plainLines.route.test.js:187`). No model call was made in this build. |
| Is the fill step changed? | No, not by one byte: its prompt, schema, parsing and words version (V: `api/_utils/sharedResearch/formPrompt.pin.test.js:241`, `api/forge/shared-research.plainLines.route.test.js:313`, `api/_utils/plainLines/plainLines.guards.test.js:142`). |
| Is anything stored today changed? | No. The plain lines are a new field beside the form, never inside it; the plan check reads what it reads today (V: `api/_utils/plainLines/copies.test.js:280`). |
| Tests | Full suite on Linux, once, on `5e903f4b9`: exit code 1. Test Files 2 failed, 2148 passed, 16 skipped (2166). Tests 3 failed, 64108 passed, 231 skipped (64342). **Two files are red, three tests in all, both understood and neither a fault of the new code:** the protected-write scan, which wants the founder's yes for the new writer, and the directions-3 exam harness's dry run, which sees Part B's switch file and does not know its name yet (section 12.1). |
| Lint gate, production build, rules suite | Exit code 0 each, on the final head (section 12) |
| Review | Eleven rounds, 31 fresh readers, 199 findings, 195 confirmed and 4 refuted by fresh checkers. The last round found no line wrongly passed. |
| Planted bugs | 469 run on the last commit that changes behaviour: 459 caught outright; of the other 10, five were test gaps (now closed and caught), four change nothing a test could see, one is caught by its row never finishing (section 11). |
| What waits | Two things before a merge can be green: the founder's yes on the protected-write list, and a word from the plan thread on the exam harness's file (section 13.1). Then the exam owner's questions (13.2), with one to settle **before** the held-out pass, and the held-out pass itself, which is the founder's typed go. And whichever of this and the monitoring screens' draft (pull request 1257) merges second has two small things to carry (section 12.2). |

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
| `figure` | The model | Case 1 or case 2, decided by code from the numbers (`api/_utils/plainLines/view.js:91`, `api/_utils/plainLines/numbers.js:1260`) |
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

The directions-3 harness keeps everything it knows of the plain wording in one committed file, `scripts/experiments/directions-exam-run/wording.mjs`, written before this build from the go's description. That file says what it needs once this build has merged. The real names:

| The harness's file | What it expects today | What this build has |
|---|---|---|
| `NAMES` (the switch) | Not known: null | The file `src/config/plainLinesFlags.js` exports `PLAIN_LINES_ENABLED`; on is `true` (`src/config/plainLinesFlags.js:27`). The server reads it in one place (`api/_utils/plainLines/gate.js:11`) |
| A line's `refused` | A code word | null, or `{ reason, category }` |
| A line's `trimmed` | A code word | The same: the trim's category, or null |
| A line's `by`, `written`, `shown` | As named | The same |
| `call.made`, `call.why`, `wordsVersion`, `route` | As named | The same |
| The row's three cases | Worked out by the harness's own `cardCaseOf` | Stored: `test.keeps` (true, false, or null with no line); the app's own rule is `api/_utils/plainLines/view.js:91`, with the case words `keeps_all`, `leaves_one_out`, `no_plain_line` (`api/_utils/plainLines/view.js:33`) |
| The call's answer (`isWordingCall`) | Two fields named `test` and `question`; at most 200 tokens | `plainTest`, `plainQuestion` and the closed field `end` with the value `done`; for a `price` test `plainQuestion` and `end`; at most 200 tokens (`api/_utils/plainLines/prompt.js:100`) |

Nothing under `scripts/experiments` was edited by this build.

## 4. The go's rulings and what holds each

| Ruling | Built as | Held by |
|---|---|---|
| Section 1: one form, a clause after "Wrong if" | The prompt asks for a clause; the shape rule refuses a sentence | `api/_utils/plainLines/prompt.js:87`, `api/_utils/plainLines/checks.js:215` |
| Section 1: the card's capital and full stop, the approved line, the small "watches for" line | As written | `src/components/CommandCenter/hub/planBoardModel.js:296`, `src/components/CommandCenter/sections/PlanSideCards.jsx:39` |
| Section 1: the row and the sheet show the clause only when it drops no number or day; values, not spelling | The number rule, one file, read by both doors | `api/_utils/plainLines/view.js:91`, `api/_utils/plainLines/numbers.js:1260` |
| Section 1: the three cases named in code | `keeps_all`, `leaves_one_out`, `no_plain_line` | `api/_utils/plainLines/view.js:33`, `src/components/CommandCenter/hub/planBoardModel.js:250` |
| Section 1: the draft, one named constant away, on the local page only | As written | `src/components/CommandCenter/hub/planBoardModel.js:266`, section 12 |
| Section 1 and D6: the `price` line is code's, a clause, `{date}` as month and day | As written | `api/_utils/plainLines/lines.js:101`, `api/_utils/plainLines/lines.js:90` |
| D7: the Why tab shows the plain question alone | As written | `src/components/CommandCenter/sections/PlanPage.jsx:102` |
| D9, B1: the smaller of 6 seconds and the time to second 26.5; under 2.5 seconds no call; one attempt | As written | `api/_utils/plainLines/call.js:31`, `api/_utils/plainLines/call.js:33`, `api/_utils/plainLines/call.js:35`, `api/_utils/plainLines/call.js:37`, `api/_utils/plainLines/call.js:50`; V `api/_utils/plainLines/call.test.js:30` |
| D10, B6: beside the form, never inside; shown lines copied when followed; hashes, trim category, route word | Section 3 | `api/_utils/plainLines/lines.js:139`, `api/_utils/plainLines/view.js:123` |
| D12: the flag pin guard's entry only | One entry. Another list is red: not touched, asked (section 13.1) | `src/config/flagPinGuard.test.js:572`, `src/config/flagPinGuard.test.js:81` |
| B2: a third word, `company`, treated as `area` | As written | `api/_utils/plainLines/lines.js:54`, `api/_utils/plainLines/checks.js:58` |
| B4: code writes `price`; the call writes the rest, and the question for every kind | As written | `api/_utils/plainLines/prompt.js:115`, `api/_utils/plainLines/prompt.js:123` |
| Section 3: a closed one-value field stands last | `end`, value `done`, last in both shapes | `api/_utils/plainLines/prompt.js:100`, `api/_utils/plainLines/prompt.js:97`; V `api/_utils/plainLines/prompt.test.js:137` |
| Section 3: the tail trim, before any check, counted per line | The plan check's rule, written again in this folder, because its function is not exported and `api/_utils/planChecks/` may not be edited | `api/_utils/plainLines/tail.js:71`, `api/_utils/plainLines/tail.js:11`, `api/_utils/plainLines/tail.js:38` |
| Section 3: the clause's shape, 90 characters, the question's shape, 140 | As written | `api/_utils/plainLines/checks.js:54`, `api/_utils/plainLines/checks.js:56` |
| Section 3 (a): we, our, us, I, my, me | Refused as `speaks_of_player`, category `first_person` | `api/_utils/plainLines/checks.js:215` |
| Section 3 (b): another company only when the stored line names it | As written | `api/_utils/plainLines/checks.js:215` |
| Section 3 (c): no number by default; only what the stored line holds | The number rule | `api/_utils/plainLines/numbers.js:1201`, `api/_utils/plainLines/numbers.js:237` |
| Section 3 (d): the closed list, one file, with a test | `api/_utils/plainLines/tradeWords.js` | `api/_utils/plainLines/tradeWords.js:101`, `api/_utils/plainLines/tradeWords.js:27`; V `api/_utils/plainLines/tradeWords.test.js:22` |
| Section 4, B9: the tool, 6 seconds, one attempt, $2 cap, never run by the build | Section 8 | `scripts/plain-lines/heldOutPass.js:54`, `scripts/plain-lines/heldOutPass.js:56` |
| Section 5a, answers 5 and 7 | The first commit of the branch, `0c3a97265` | 36 rows that fail on main's code |

## 5. The prompt's fifteen rules and what holds each

| Rule | Held by |
|---|---|
| 1. Part 0 read-only, a hard stop, nothing before the go | The first look stopped; Part B began on the go of Dec 27 |
| 2. No fixed sentence of the build's own | The card's small line is the words page's (`src/components/CommandCenter/hub/hubCopy.js:973`); the price line is the approved fixed words (`api/_utils/plainLines/lines.js:101`). Places with no approved words, where today's words stay: the price line of a company whose name itself ends in an apostrophe and an s (section 13.2, item 7) and the three places of section 13.3, item 1 |
| 3. The fill step byte for byte, pinned | V `api/_utils/sharedResearch/formPrompt.pin.test.js:241`, `api/forge/shared-research.plainLines.route.test.js:313` |
| 4. Stored fields untouched; the plan check reads what it reads today | V `api/_utils/plainLines/copies.test.js:280`, `api/_utils/plainLines/writers.test.js:173` |
| 5. An opening never reaches a prompt, a search, a log line or the event record; and here, neither does a plain line | V `api/_utils/plainLines/plainLines.guards.test.js:226`, `api/_utils/plainLines/plainLines.guards.test.js:122`, `api/forge/shared-research.plainLines.route.test.js:388` |
| 6. Part B dark: its own switch, off, in its own flag module, pinned | `src/config/plainLinesFlags.js:27`, `api/_utils/plainLines/gate.js:11`, `src/config/flagPinGuard.test.js:572`; V `api/_utils/plainLines/plainLines.guards.test.js:92`, `api/_utils/plainLines/plainLines.dark.test.js:38` |
| 7. Every call through the player's spend record, under the monthly cap, with a deadline; its failure never fails a form or a run | `api/_utils/plainLines/call.js:56`, `api/_utils/sharedResearch/store.js:809`, `api/_utils/sharedResearch/store.js:830`, `api/_utils/plainLines/call.js:106`; V `api/_utils/plainLines/writers.test.js:271`, `api/forge/shared-research.plainLines.route.test.js:334`, `api/forge/shared-research.plainLines.run.route.test.js:163` |
| 8. The exam stays blind | No example of a plain line in the prompt, a test, a commit or a record; tests use filler |
| 9. Stored forms: only the two shaping folders, by a script that prints numbers | Section 9. No sentence, company name or model line of a stored form is in any committed file |
| 10. Exam files by name only; `scripts/experiments` out of every search | Kept; reviewers' copies leave that folder out |
| 11. No fenced file, no live site, no live database, no deploy, no vendor call | None touched, none made |
| 12. A new stored field joins the player's copy and the removal | Section 3 |
| 13. Scripts by path, the full suite once in WSL after the last code edit | Section 12; the slips are in section 14 |
| 14. Blocked actions | None was worked around |
| 15. Plain words, verdict first, US Central | This page |

## 6. The call: its words, its shape, its clock and its money (for the exam's owner)

**Words version 1** (`api/_utils/plainLines/prompt.js:31`). The words were written from the shaping side alone. They hold no example of a plain line. A pin holds a hash of everything the model reads: the system words, the message's labels, the list and the answer's shape (`api/_utils/plainLines/prompt.test.js:43`). A changed word moves the hash and the version together.

**What the model is given, field by field, and nothing else** (`api/_utils/plainLines/prompt.js:123`; V `api/_utils/plainLines/prompt.test.js:63`, `api/_utils/plainLines/plainLines.guards.test.js:226`):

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

**The number rule** is one file, `api/_utils/plainLines/numbers.js`, read by both doors: the refusal (`api/_utils/plainLines/numbers.js:1201`) and the row's rule (`api/_utils/plainLines/numbers.js:1260`). Its head (lines 1 to 233) is the whole table in words. In short:

- Both compare values, never spelling: a stored 1.90 and a written $1.90 are the same; 1,121 is 1121; a stored day and the same day written as month and day are the same.
- A figure is one number with everything that makes it that number: its value, its sign, its unit, what is joined to its front, and its money when that is not the dollar.
- What the code knows it names one way however it is spelled. What it does not know it keeps as written, and such a figure is the same only as one written the same way. **So an unknown spelling can make a good line fall back to today's words; it cannot make two different numbers the same.**
- Numbers in words are the go's closed list (`api/_utils/plainLines/numbers.js:237`). A month counts only when written with a capital. A day of the week counts too (the build's addition, for "a number or a day").
- The refusal reads a number in words by the word alone, to the go's letter. The row's rule reads it with what is written against it.
- The stored test's figure field often says a number of the text again in another reading. That is one number: the refusal allows either reading, the row asks for it once, as the text writes it (`api/_utils/plainLines/numbers.js:1147`).

**Stated limits, each pinned by rows. Every one costs today's words on the row and the sheet (or a refused line); none lets a wrong line through:**

- After a dollar amount, three capitals the code does not know are read as written, because they may say which dollar ("$5 billion HKD"). The code cannot tell that from what is measured ("$1.2 billion ARR"), and the reading reaches as far as the reading of money does: behind "in" or "of", behind words with a capital, and past a point after the size (`api/_utils/plainLines/numbers.js:116`). After money that is no dollar none of these is read.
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
- It pins the rule files it ran with (`scripts/plain-lines/heldOutPass.js:71`), so a print says which rules wrote it.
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

After the last change of the number rule the stored tests, figure fields and questions of the shaping side were read again by the rule before and after: 55 of 55 stored tests, 47 of 47 figure fields and 55 of 55 stored questions read the same (one stored question keeps a money as a three-letter code, before and after). The stored tests that keep each number of their own text and field: 51, before and after.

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

Tests of the build: the new and changed test files of the branch all pass in the full suite; the two red files are not among them (section 12.1)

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

The five gaps were run again on the final code with the six new rows: each red. One more plant, for the order in which the money before a figure and the money read after it count (`api/_utils/plainLines/numbers.js:823`), was run on the final code: red.

Each of the prompt's rules and each refusal of B5 has at least one plant among the 469.

## 12. Checks run

| Check | Result |
|---|---|
| Full suite, Linux (WSL), Node 20, TZ=UTC, 8 workers, once, on `5e903f4b9` | exit code 1. Test Files 2 failed, 2148 passed, 16 skipped (2166). Tests 3 failed, 64108 passed, 231 skipped (64342). |
| Lint gate, Linux, Node 20, on `5e903f4b9` | Exit code 0 |
| Production build, Linux, Node 20, on `5e903f4b9` | Exit code 0. 63 built files. None holds the approved small line, the card's mark, a case word, the stored record's name or its field names, the call's words, the switch's name, the tool's file name, or the trade-word list as the prompt prints it or as a list: the Plans tab's code is left out of the build while the form's own switch is off. Single words of the list that the build does hold ("basis points" in one file, "selloff" in two) are in main's own source |
| Rules suite (the emulator), Linux, on `5e903f4b9` | Exit code 0. Test Files 68 passed (68). Tests 1115 passed (1115) |
| `origin/main` | Taken in at `35955c146` (pull requests 1253, 1255, 1256 and 1258). No conflict; the merge touched no file of the branch |
| Trial merges with the open drafts | No conflict with any of the four open drafts (1257, 1094, 1070, 980). No file in common with three of them. Five files in common with 1257: there both sides' tests were run on the merged tree, and two meeting points wait for whichever merges second (section 12.2) |
| Hidden characters and bad bytes | The 59 files this branch adds or changes against main, the two records among them: none |
| The local page | A single file outside the repository, drawn by the build's own screen code on made-up plans with filler lines: the three cases of the row and the sheet as built, the draft for case 2 as a second view, the card and the Why tab. Opened in a real browser at desktop and phone width: no request but the file itself, no script, nothing past the page's edge; the pictures were looked at |

### 12.1 The two red files of the full suite

Red files: `api/_utils/compositionProtectedStores.scan.test.js`, `scripts/experiments/directions-exam-run/dryRun.test.js`.

1. **`api/_utils/compositionProtectedStores.scan.test.js`, one test.** The scan lists every write to a protected store and wants each on its allowlist. The new writer that keeps the plain lines beside the form (`recordPlainLines`) is not on it. Adding it needs the founder's yes (the go's D12), so it was not added.
2. **`scripts/experiments/directions-exam-run/dryRun.test.js`, two tests.** The directions-3 exam harness, merged to main after this branch was cut, prints "not on this build" of the plain wording when the switch's file is not in the checkout. On this branch the file is there, and the harness's one file for the plain wording does not know the switch's name yet, so its dry run prints "not recognised" and the two rows that expect "not on this build" are red. The harness's file says this step is its own, "when that build has merged". This build edited nothing under `scripts/experiments`. Section 3.1 gives the names the harness needs.

Every other file passed. The 16 skipped files and 231 skipped tests are the same counts as in Part A's full suite.

### 12.2 Where this branch and the monitoring screens' draft (pull request 1257) meet

Git merges the two with no conflict; five files are changed by both. Both sides' tests were then run on the merged tree, in Linux: 236 test files of the screens, the plans and the plain lines; 232 passed, 2 skipped, 2 failed (3 tests of 14,274). The three red tests come from two meeting points that git cannot see. Neither shows a player anything untrue. Both are for whoever merges second.

1. **The followed rows.** Pull request 1257 draws a followed plan's row with a new part of its own (`src/components/CommandCenter/sections/FollowedRows.jsx`, its `RowTest`). It shows the stored test after its own "Wrong if" and does not read the row's plain test. Merged, a followed plan's row shows today's line in every case, so the go's ruling for the row is not met for followed plans until `RowTest` takes its line from `testLineOf(row)`. This branch's row "a followed plan's row is drawn by the same row" (phone and desktop) is red there, because the new part needs 1257's own context to mount. 1257's own comment says `RowTest` is a part of its own "because Plain plan ideas, Part B, changes what it says".
2. **Words typed in their own quote marks.** The plan thread's answer 5, the first commit of this branch, takes one typed pair of quote marks off before the sentence quotes the words. Pull request 1257 quotes the same words a second time on its slide, by its own path, which keeps the pair. Its row "the two quotes are one" is red on the merged tree for that one input, and its slide would show the two quotes differently until its second quote takes the same rule.

The lint gate on the merged tree: exit code 0.

## 13. Questions

### 13.1 Lists (the go's D12: "Another list turning red: stop and ask")

No entry was added to any list but the flag pin guard's. Six things wait; the first two keep the suite red:

1. **The protected-write scan is red** for the new writer: `api/_utils/compositionProtectedStores.scan.test.js` names `api/_utils/sharedResearch/store.js::recordPlainLines::update::unresolved`. It needs the founder's yes on `compositionProtectedStoresAllowlist.json`.
2. **The exam harness's dry run is red** (section 12.1). For the plan thread: is the harness's small commit in `scripts/experiments/directions-exam-run/wording.mjs` made by the harness's own chat right after this merges (main is red for that file in between), or does this pull request carry it, on the plan thread's word? This build may not edit the exam's files on its own.
3. **The invited players' list** (`api/_utils/invitedPlayers/playerView.js`) does not name the two new answer fields, `plain` and `plainTest`. With the switch off nothing is sent, so nothing fails today. An edit is ready and waits for a yes.
4. **Optional:** the hub's list of files outside the hub, for `src/constants/companyShortName.js`.
5. **The copy pin** `hubCopy.guard.test.js` was extended for the approved small line "watches for". It is the words page's line; said here because it is a list.
6. Whether any census lists the new test files by name: none was red in the full suite.

### 13.2 For the exam's owner

1. **To settle before the held-out pass:** after a dollar amount, should three capitals be told apart by a closed list of money codes (HKD, CAD and so on), so that "$1.2 billion ARR" keeps its plain line? Today the code reads all of them, which errs to today's words. A list would be a looser reading than the one built, so it is a question, and a change after the pass spends the held-out side.
2. Should a number in words be refused when its unit differs (a stored "two sheds" and a plain "two percent")? The go's letter asks for the word alone, and the build follows it at the refusal; the row's rule does read the unit.
3. "third" and other fraction words, "one", and thirteen to nineteen are not on the go's closed list of written-out numbers.
4. Relative day words ("next week", "by summer") are not refused: they are no number, month or weekday.
5. Whose money it is, written before a money sign ("Hong Kong $50"), is read as the dollar.
6. The verb forms "sells off", "pulls back", "breaks out" pass on purpose.
7. The price line for a company whose name itself ends in an apostrophe and an s has no approved form: it is `missing`, and today's words show.

### 13.3 For the plan thread

1. Three places still show the stored test or question (section 2, its last paragraph): the Dates tab's row for a test with a day, a row's idea line when it falls back to the stored question, and the update panel's line of the plan's test. The go names no words for them. Should any of them show a plain line?
2. The plain call is not in the shadow log, a refused plain call is not in the month's refusal count, and a run's room check does not count the plain call's set-aside. Each is small; each would be a change outside this build's files.
3. The route's test uses a real listed company as the plan's company, as Part A's own test does, with a made-up form, and holds code's approved price line about it. The go says no example of a plain line goes into a test. Does the approved fixed line, written by code, count as one? If it does, the test's company is swapped for a made-up one.
4. The clock's start is read after the gate and the sign-in check, so "second 26.5" is counted from a moment after the request's own start. The stage's deadline at second 28 bounds it.
5. A plan followed while the call is still running never gets its plain lines, and a form finished past second 27.75 has none and is not tried again (the go rules "no later pass by the job in this build"). Both show today's words.
6. **This branch and the monitoring screens' draft (pull request 1257) meet in two places git cannot see** (section 12.2). Which of the two merges second? That one carries both: a followed plan's row takes its line from `testLineOf(row)`, and 1257's second quote of the player's words takes answer 5's rule for a typed pair of quote marks. Nothing of 1257 was edited here, and its chat has not been told by this build.
7. The saved copy of the go began with three lines of a system notice about pull request 1254. They were not part of the go. From the seventh round on the reviewers' copies leave them out, with a marked note.

## 14. Not run, and known limits

- **The held-out pass.** Not run. No folder of the held-out side was opened or listed.
- **Any model call.** None was made. The prompt has never been answered by a model.
- **The live site, the live database, a deploy.** None.
- **The real app with the switch on in a browser.** The screens were drawn by their own tests and on the local page.
- **A comment's slip:** the head of `api/_utils/plainLines/prompt.js` names the pin's file as `prompt.pin.test.js`; the pin is in `prompt.test.js`. Left as it is: an edit to a rule file after the one full suite would call for the suite again.
- **Process slips in this build**, none of which touched the result: two uses of `node -e`; edit scripts and one empty script written by heredoc; several small `sed -i` edits through the shell; read-only `sed -n`, `grep`, `cat`, `head` and `tail` through the shell to print parts of files; one file overwritten with a placeholder and rebuilt by script; two stub lines appended to the tool's file for one old-code proof run and taken out again (checked by hash); older copies of one file put in place for proof runs and put back (checked by hash each time); the rules suite's first run stopped at once because Java was not on its path, and was run again; a few stray or failed shell calls that changed nothing.
- **A late find of the builder's own:** the go's section 1 asks for the draft "as a second view on the build's local page". The task list had missed it; the page was built during the closing checks, before the pull request was opened.

## 15. Files

New: `api/_utils/plainLines/` (`gate.js`, `tail.js`, `tradeWords.js`, `numbers.js`, `checks.js`, `prompt.js`, `call.js`, `lines.js`, `view.js`, `stage.js`, their tests, the guard, dark, copies and writers tests, and made-up forms), `api/forge/shared-research.plainLines.route.test.js`, `api/forge/shared-research.plainLines.run.route.test.js`, `scripts/plain-lines/` (the tool, its entry and its tests), `src/config/plainLinesFlags.js` and its test, `src/constants/companyShortName.js` and its test, the screens' three render tests, `src/components/CommandCenter/hub/planBoardModel.plain.test.js`, `src/services/directionPlansService.plain.test.js`.

Changed: `api/forge/shared-research.js`, `api/_utils/sharedResearch/store.js`, `api/_utils/ideaPlans/model.js`, `api/_utils/directionPlans/row.js`, `tab.js` and `pageCheckDay.js`, `api/_utils/playerExport/model.js` and its test, `api/_utils/playerRemoval/firestore.test.js`, `src/services/directionPlansService.js`, `src/components/CommandCenter/hub/hubCopy.js` and `planBoardModel.js`, `sections/PlanBoard.jsx`, `GuidePlanSheet.jsx`, `PlanPage.jsx` and `PlanSideCards.jsx`, `hubCopy.guard.test.js`, `src/config/flagPinGuard.test.js`, and Part A's two test files for answers 5 and 7.
