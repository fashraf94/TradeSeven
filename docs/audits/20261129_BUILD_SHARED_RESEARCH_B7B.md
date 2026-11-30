**Smoke preview:** https://trade-seven-rldoqmx0b-fais-projects-bc179554.vercel.app · walk 1 (own words): https://trade-seven-rldoqmx0b-fais-projects-bc179554.vercel.app/?srFixture=walk-own · walk 2 (a story): https://trade-seven-rldoqmx0b-fais-projects-bc179554.vercel.app/?srFixture=walk-story

# Build report: Shared Research "Work an idea" B7b, the five questions (the screen, dark)

**Date:** Sun Nov 29, 2026
**Session:** local Claude Code (Opus 5.5), in its own worktree, no advisor
**Branch:** `claude/shared-research-b7b`
**PR:** [#1136](https://github.com/fashraf94/TradeSeven/pull/1136) (draft)
**Base:** `main` `df65ffcb` (B7a merged)
**Main merged in:** `e51c4f0c` (PR #1134)
**Code head:** `1161b929`. The pushed head is the commit that adds this report, which is docs only.

**Smoke branch:** `claude/shared-research-b7b-smoke`. It is never merged.
- Its commit `9955595e` is `1161b929` plus three smoke files:
  - `src/smoke/SharedResearchSmokeScreen.jsx`;
  - the `?srFixture=` loader in `src/main.jsx`;
  - a per-scenario override in `builderMode.js`.
- It was made by git plumbing, as B4's was.
- `?srFixture=index` lists every scenario.
- The preview opens with no Vercel login. Its bundle carries `SharedResearchSmokeScreen`.

**The switch:** `SHARED_RESEARCH_QUESTIONS_MODE` stays `'off'` (`src/config/sharedResearchFlags.js:137`). No answer carries `thesis.questions`, so every screen draws as today. Nothing changes for anyone when this merges.

---

## For the founder's phone walk

Open the smoke preview on your phone. It needs no Vercel login. Every answer comes from saved fixtures, so nothing is read from or written to the app. The agent is called "Atlas" here.

### Walk 1 · own words → a saved thesis (`?srFixture=walk-own`)

1. **Start.** Under *Bring your own starting point*, type **I think Corning glass matters for AI data centers**, then tap **Start my thesis**.
   - You should see the sheet open on **five rows**, under a question at the top.
   - For a moment the top shows your own words. Then it changes to Atlas's proposed question ("How does Corning's glass technology factor into…").
   - **Edit** sits beside the question, with **10 of 10 steps left** and ten pips under it.
   - Question 1, *Is it real?*, is open.
2. **Edit the question.** Tap **Edit**, replace the text with **Does AI data-center building lift Corning's fiber sales?**, then tap **Save the question**.
   - You should see your question at the top.
3. **The claim check (it finds nothing).** Inside Question 1 there is a purpose line: "I'll look for an original source for what you wrote, so everything after stands on a checked claim." Below it is a tinted button with a small pip. Tap it.
   - You should see Question 1's row read "No original source found yet".
   - Question 2, *Who earns from it?*, opens by itself, because the server now suggests it.
4. **Check again (it finds a source).** Tap **Question 1's row**, then the claim-check button again.
   - Question 1 gets a check mark.
   - Its report reads **Added:** "Corning said sales of its optical fiber… · and 1 more", and **Still open:** "Nothing on this question."
   - Question 1 stays open, because you tapped it and the server's suggestion is still Question 2.
   - The theme suggestion sits in Question 1, with *Use it* and *Write your own*.
5. **The map.** Tap **Question 2's row**, then **Map the segments**.
   - You should see three segments, with Atlas's pick marked and its reason.
6. **The segment.** Tap Atlas's pick, **Optical fiber and cable**.
7. **The names.** Tap **Find the listed companies**.
   - Corning (GLW) is listed.
   - A private fiber maker is shown as a lead that can't be picked.
   - Question 2's row carries a second, quiet line: **"Research company · can't be equipped for a game"**.
8. Tap **Use Atlas's pick · GLW**, or tick GLW and build it.
   - Question 2 is answered ("Corning Incorporated (GLW)"), and Question 3, *Why would it pay off?*, opens.
9. **The why.** Tap **Find the reasons**, then **Confirm these reasons**.
   - Question 3 is answered, and Question 4, *What could break it?*, opens.
10. **The point against.** Tap **Look for the evidence against**.
    - The point against appears inside Question 4, with two ways it could be proved wrong. Atlas's pick is marked.
11. **Wrong if.** Tap Atlas's pick, the other option, or type your own: **Corning's data-center fiber sales stop rising**.
    - Question 4 is answered.
    - Question 5 opens with "The checkpoint · Corning Incorporated's next quarterly results". There is no date.
12. **Time frame.** Tap any of the three.
    - All five rows have check marks.
    - **Conclude** at the bottom turns into the filled, primary button. Nothing moves to another screen by itself.
13. **Conclude.** Tap **Conclude**. You should see:
    - **"Ready to save?"**;
    - the five answers, two lines each, and no cost lines;
    - the full sentence, with *Edit the sentence · it's yours*;
    - **Save thesis**, pinned at the bottom.
14. **Save thesis.** You should see **"Thesis saved"**.
    - Above the sentence are the five answers, each under its question, with "The point against · …" under answer 4.
    - Below that are today's lines: the research-only line, the honest line, the idea-book line, and Done.

If you skip step 2, the walk still works from step 3 with Atlas's question. Any tap the walk doesn't cover gets a line naming the taps it does.

### Walk 2 · a story → a saved thesis (`?srFixture=walk-story`)

1. Tap **Investigate this** on the story preview.
   - You should see the five rows under the story's question. There is no *Edit*, because a story keeps its question.
   - Question 1 is open with "I'll check the story against its original source…".
2. Tap **Check the story against its source**.
   - Question 1 is answered, and Question 2 opens.
3. Tap **Skip the segment**, then **Find the listed companies**, then **Use Atlas's pick · NVDA and AMD** (or **Build it on NVDA**).
4. Tap **Find the reasons**, then **Confirm these reasons**.
   - Question 4 opens. No point against was found on this step.
5. Tap the wrong-if option. Then tap **Question 5's row** and tap a time frame.
   - You need to tap the row because the server still suggests Question 4: *Look for the evidence against* is on offer.
6. Tap **Conclude**.
   - You should see one cost line, "No point against was found. You can save, but the thesis shows no case against itself.", and Save enabled.
7. Tap **Save thesis**.
   - You should see "Thesis saved", with the five answers and no point-against line.

### Single states (`?srFixture=index`, the `q-…` rows)

- The proposal at the framing limit: the player's words stay, with no error.
- An edit the server refuses.
- The claim check out of steps.
- A stale segment.
- An incomplete why.
- `find_against` finding nothing.
- A typed direction that landed nothing. Its report sits in *The whole conversation*.
- The why cleared with its point against kept. The point against is not drawn.
- Save refused, for not ready or for `card_stale`.
- An interrupted save → **Check the record** → found.
- A 20-second step.
- `&sheet=960` on a computer shows the two columns.
- The `builder-…` and ledger rows are B4's and B2's: today's screens, unchanged.

### On the live app

Nothing changes. The switch is off, so no answer carries the five questions, and every screen draws as today.

---

## 1. Base SHA and the preamble

- **Fetched `origin/main`:** `df65ffcb71406840badf2295a4cc08e611a13045`. B7a (PR #1133) is merged.
  - `SHARED_RESEARCH_QUESTIONS_MODE = 'off'`: `src/config/sharedResearchFlags.js:137`.
  - The branch was cut at `df65ffcb`. Main later moved to `e51c4f0c` (PR #1134, the portfolio hub), which was merged in at `1161b929`.
  - The two mains have no difference under `api/`, `src/components/SharedResearch/` or `src/services/`. Every citation below holds at the head.
- **Every builder answer carries `thesis.questions`, `answered` and `nextQuestion` only while the switch is on:**
  - `api/_utils/sharedResearch/thesis.js:800` `thesisViewOf`;
  - `:802` `if (ctx.frame !== true) return view;`;
  - `:811` `return { ...view, questions, answered, nextQuestion }`.
  - The frame comes from `api/forge/shared-research.js:1031`: `frame: sharedResearchQuestionsMode() === 'on'`, through `thesisFor(…, frame)` at `:667`.
- **`session.question` and an exchange's `report` are on the session view when stored:**
  - `api/_utils/sharedResearch/session.js:383`: `if (ex.report) v.report = ex.report`;
  - `:397`: `question: { text, by, at }` only when stored.
- **The `question` action answers as B7a §2.7 says:** `api/forge/shared-research.js:963` `handleQuestion`.
  - `:964` refuses 400 `invalid_request` while the frame is off.
  - `:975` refuses 400 `invalid_working_question` on empty text.
  - `propose` and `set` answer `{ session }`, or `{ question: null }` when nothing can be proposed.
- **`holdsResearchOnlyIn` exists:** `src/components/SharedResearch/sharedResearchView.js:218`.
- **Baseline counts at `df65ffcb`** (Windows, TZ=UTC): 16 Shared Research client files, 602 passed, 0 failed, 55 skipped. The two browser files are skipped without a page.

| File | Baseline (passed / failed / skipped) |
|---|---|
| `SharedResearchSheetBody.b6a.jsdom.test.jsx` | 27 / 0 / 0 |
| `SharedResearchSheetBody.b6c.jsdom.test.jsx` | 17 / 0 / 0 |
| `SharedResearchSheetBody.builder.jsdom.test.jsx` | 156 / 0 / 0 |
| `SharedResearchSheetBody.flows.jsdom.test.jsx` | 37 / 0 / 0 |
| `SharedResearchSheetBody.research.jsdom.test.jsx` | 5 / 0 / 0 |
| `SharedResearchSheetBody.review.jsdom.test.jsx` | 34 / 0 / 0 |
| `SharedResearchSheetBody.states.jsdom.test.jsx` | 38 / 0 / 0 |
| `__fixtures__/srAnswers.test.js` | 2 / 0 / 0 |
| `__fixtures__/thesisAnswers.test.js` | 13 / 0 / 0 |
| `sharedResearch.boundary.test.js` | 59 / 0 / 0 |
| `sharedResearchCopy.guard.test.js` | 28 / 0 / 0 |
| `sharedResearchView.test.js` | 20 / 0 / 0 |
| `thesisView.test.js` | 164 / 0 / 0 |
| `useSharedResearch.uncertain.jsdom.test.jsx` | 2 / 0 / 0 |
| `thesisBuilder.browser.test.js` | 0 / 0 / 44 (skipped without a page) |
| `sheetLayer.browser.test.js` | 0 / 0 / 11 (skipped without a page) |

**No STOP condition was met.**
- What an answer without `thesis.questions` draws is pinned byte for byte (§4).
- No existing Shared Research client test file was edited, except the copy guard's file list.
- The only server change is K-1.
- The client decides no state, next question, readiness or label.
- Nothing under `src/components/CommandCenter/` or `src/components/Explore/` changed.

## 2. The build, K-row by K-row

The new files:
- `screens/Questions.jsx` (the frame);
- `questionParts.jsx` (its parts);
- `questionsView.js` (pure: reads the server's shapes and picks words, decides nothing);
- `frameContext.js` (two contexts whose defaults are today's render);
- `screens/builderChoices.jsx` (`FreeChoices`, `AskedPick` and `SaveOutcome`, moved unchanged from `Builder.jsx`, which re-exports them).

All rows below are new files. "jsdom" is `SharedResearchSheetBody.questions.jsdom.test.jsx` (86 rows), "pure" is `questionsView.test.js` (65 rows), and "browser" is `questionsFrame.browser.test.js` (17 rows).

| ID | Built | Rows |
|---|---|---|
| **K-1** | `api/_utils/sharedResearch/questions.js:199`: `frameOf`'s free check adds `c?.input !== 'priceLines'`, with its note at `:190`. B7a's switch-off goldens (`api/forge/shared-research.questionsOff.golden.test.js` 4/4 and `…universeOff.golden.test.js` 4/4) pass unedited. | `questions.k1.test.js` (2): on the card where the price-line choice was the only offer for `breaks`, `nextQuestion` is null, and every other free wrong-if choice still counts. With the switch off, the view carries no frame keys. Mutant M12. |
| **K-2** | `screens/Builder.jsx:383`: `if (hasQuestions(thesis)) return kept(<QuestionsFrame …/>)`. It sits after the saved branch and before today's automatic ready view. `hasQuestions` is `Array.isArray(thesis?.questions)` (`questionsView.js:33`). No file in `src/components` reads the switch. | jsdom "K-2" (3 rows). The `it.each` covers three of B4's answers without `questions` (mid-way, ready, an own-words open): each draws today's screen, no frame, and sends no `question`. Pure "K-2". Today's draws are pinned by the golden (§4). Mutant M1. |
| **K-3** | `questionParts.jsx:77` `TopQuestion`, `questionsView.js:217` `topQuestionOf`:<br>• own words: `session.question.text` with Edit, or `session.entry.observation` until one exists;<br>• a story or a drop: `record.question`, no Edit.<br>One `StepsCount` (`:60`) sits under it. The top is sticky. Its Cover band shows only while it is stuck, so it never covers the sheet's title. | jsdom "K-3" (2), pure "K-3". Browser: the open question in view under the pinned top after each answer. |
| **K-4** | `useSharedResearch.js:556` `askQuestion` goes through the single `run`. `:574–577`: one `propose` per sheet open; `proposedRef` is per hook instance and keyed by session. It is released only when the request was never sent (something else was in flight), so a failed propose is not sent again in that open. No error is drawn for `{ question: null }` or a failure. Edit sends `set` (1–140 characters, `QUESTION_TEXT_MAX`). The server's refusal line is drawn under the box, and the box keeps focus. `src/services/sharedResearchService.js:94` `setInvestigationQuestion`. | jsdom "K-4" (7 incl. `it.each`): once per open; never twice across a null answer, re-renders and later answers; a new open sends again; a failed propose shows nothing and is not re-sent; no propose for a session that holds its question, a story, or a saved investigation (K-2's rows add answers without `questions`); Edit sends `set`; a refused edit draws the server's line; Save the question held for empty and over-140. Mutants M9, M15, M19. |
| **K-5** | `questionParts.jsx:163` `QuestionRow`, `questionsView.js:73` `answerLineOf`. One row is open; every other row is one line (its question and its answer, cut short). The state mark is from `q.state`. Only question 2 takes a second line (K-11). Answer lines follow the table: `held` is `'set'` only (A15). | jsdom "K-5" (3 incl. `it.each` over every state); pure "K-5: a row's answer line, from the card (the build prompt's table, every row)". Mutants M2b, M29. |
| **K-6** | `questionsView.js:46` `openQuestionOf(next, tapped)`, `Questions.jsx:416`. A tap is kept as `{ id, atNext }` and gives way when `nextQuestion` changes; the effect clears a spent tap, so it never revives (A1). `nextQuestion` null opens nothing. | jsdom "K-6" (4), "A1"; pure "K-6". Mutants M2, M13, M21. |
| **K-7** | `Questions.jsx:60–250` (`PartBlock`, `AnswerBlocks`, `Offers`, `QuestionWork`), in order:<br>• the last report;<br>• that step's reply (two lines with More);<br>• the answer as today's part panel draws it;<br>• the offers (research choices whose `question` is this id, each with its purpose line, and free choices by part, drawn with today's controls);<br>• "Or tap another row to work on it instead."<br>The point against sits under answer 4 only on a set or stale why (`Questions.jsx:140`). It is never drawn on an unset why that kept one (B7a §2.9). | jsdom "K-7" (5 incl. `it.each` over 6 answers): the order; each question's research choices and no other; question 2's segment and names and question 5's checkpoint and time frame; the point against only under answer 4 on a set why, never in question 3, never on a kept one (C7 R-6); a free choice sent as offered with the rev seen, and Change asking first. Mutant M6. |
| **K-8** | `questionsView.js:142` `addedLineOf`, `:109` `stillOpenOf`, `:156` `lastReportOf`; `questionParts.jsx:235` `ReportLines`.<br>• "Added:" is the lead finding's fact plus "· and {n} more" from `sourceBacked − 1`, else the landed phrases, else "Nothing new this step."<br>• "Still open:" is the report's question's first `missing` as it stands now, or "Nothing on this question."<br>• A `direction` report whose question is null shows only in the conversation (`thesisView.js:288` carries `report` on stored 'said' rows).<br>• A corrected lead finding carries the Superseded mark (A13). | jsdom "K-8" (5), "A13"; pure "K-8" and the second table's "Still open" column, every code. Mutants M5, M27. |
| **K-9** | `questionsView.js:166` `purposeOf` (by goal, filled from the card: theme, segment, names, part in plain words); `questionParts.jsx:217` `PurposeOffer` draws "Question {n} · {question}" and the line, then the step (`StepButton`, tinted, with the pip). Free actions are plain outlines. The research label is today's `researchLabelOf`. No button carries a cost label: `CostLabels` is false inside the frame only (`frameContext.js`), and `FreeButton`'s `trail`, `ThemeLine`'s "· free" and the Composer's cost spans read it. | jsdom "K-9" (3 incl. `it.each` over 5 answers); pure "K-9: the purpose line, by goal, from the card" (every goal, own words and story). Mutants M3, M4, M17, M24. |
| **K-10** | Question 1's panel draws the theme's suggestion with *Use it* and *Write your own*. *Use it* sends the server's confirm, as offered. | jsdom "K-10, K-11, K-12" first row. |
| **K-11** | `questionsView.js:229` `researchMarkOf` = `holdsResearchOnlyIn` over the names or the supported companies. It is drawn as question 2's second quiet line, and inside the readiness row's accessible name (B15). | jsdom second row (a story on game-list companies has no marker), "B13, B15, B16"; pure "K-7, K-11". Mutants M14, M36. |
| **K-12** | `Questions.jsx:250` `Conversation`: "The whole conversation · {n}", a disclosure holding today's `conversationOf` log, every line kept. The composer stays pinned and a typed direction runs as today. Its Send carries the step's pip and no cost label (A8). | jsdom third row, "A8". Mutant M24. |
| **K-13** | `Questions.jsx:573–577`: the foot's Conclude is a plain outline until `thesis.ready`, then the primary button. The frame never jumps: the K-2 branch returns before today's automatic ready view. Conclude opens the check. "End without saving" inside the check is `sr.close('concluded')` (`:371`). | jsdom "K-13" (3). Mutant M7. |
| **K-14** | `Questions.jsx:298` `ReadinessCheck`. ThesisReady's save behaviour is kept whole: `rev`, the statement edit, every refusal, `card_stale`, uncertain, and "Check the record". Only the layout is Round 4b's: "Ready to save?", the five rows with two-line answers, a cost line per question not answered (`costLinesOf`, copper when it blocks), the sentence (or the sentence so far with its gaps) and its edit, and Save pinned in `data-sr-foot="q-ready"`. Save is enabled only on `thesis.ready` with a null `saveIssue`. The costs are a live region (B6). The save's outcome sits in the pinned foot (B3, B5). Nothing says "measured against". | jsdom "K-14" (9 incl. `it.each` over every refusal); "A7", "B3, B5", "B6", "B9", "B16 (refuter)". Pure: the second table's cost column, every code. Mutants M8, M10, M16, M22, M23, M31, M32, M35. |
| **K-15** | `screens/ThesisSaved.jsx:74`: `{hasQuestions(thesis) && <FiveAnswers …/>}` above the statement. Each answer is under its question's name, with the point against under answer 4 when the saved why has one. Everything else is unchanged. | jsdom "K-15" (2). Mutant M20. |
| **K-16** | `Questions.jsx:586–603`: at today's `useWideEnough` (880 px of sheet), the left column holds the open question's work, the conversation and the composer; the right column holds the five questions. The right column scrolls with the page and is not sticky (B2). | jsdom "K-16"; browser 1280×800: one column in the hub's 720 px sheet, two at 960. Browser mutant B2. |
| **K-17** | `sharedResearchCopy.js:208` `QUESTIONS`, at `SR_COPY.questions` (`:590`). Every new string is there. The copy guard's list adds `questionParts.jsx`, `screens/Questions.jsx` and `screens/builderChoices.jsx`, its only edit. No "Shadow", "validated", "proven", "supported", "winner", "best", "exit" or price in any new string. | `sharedResearchCopy.guard.test.js` 28 → 31 (the list edit); pure "K-17: the five questions' words". Mutant M11. |
| **K-18** | `docs/design/shared-research/WORK_AN_IDEA_ROUND4.html` and `WORK_AN_IDEA_ROUND4B.html`, byte-identical to the attachments (SHA-256 `5c1f9e5d…` and `fab19a7f…`). Round 4's way-in-two screens are not built (B8). | n/a |

**Today's controls inside the frame.** Two contexts carry the frame's rules into today's controls and change nothing outside it:
- `CostLabels` defaults to `true`; the frame sets it to `false`.
- `TextFloor` defaults to `0`; the frame sets it to 15 px.

`builderParts.jsx` and `parts.jsx` read them through `useCostLabels`, `useTextSize` and `useInFrame`. With the defaults, today's render is byte-identical (§4).

Other changes to today's controls:
- **Inside the frame:**
  - `PartPanel` with `onClose={null}` hides its ×.
  - `Sentence`, `Slot` and `InlinePart` with `readOnly` draw set, stale and suggested parts as plain text; gaps keep their dotted line (B16).
  - `Mine` breaks long words anywhere (B13).
  - The source link in `Finding` is 44 px.
- **Unused by today's builder:** `conversationOf` adds a stored `report` to 'said' rows.

**One request at a time.** jsdom "one request at a time": while a step is in flight, every control of the frame is held, and a second tap sends nothing.

## 3. The fixtures, made by the server

`src/components/SharedResearch/__fixtures__/questionsAnswers.json` (67 keys) is composed by `__fixtures__/questionsAnswers.test.js` from the server's own functions, with the switch on:
- `cardContextOf`, `thesisViewOf` and `validateBuildTurn` (with `frame` and `universe`);
- `applyProposals`, `stepReportOf` and `steeringGoalsOf`;
- `proposedQuestionOf` and `playerQuestionOf`;
- `RESEARCH_SESSION_UNIVERSE`.

No `thesis` object is typed by hand. Every run compares the file with a fresh composition, so a server change that moves a shape reds the row. Regenerate with `GENERATE_SR_QUESTIONS_FIXTURES=1`.

**Walk 1 (own words, Corning-like).**
- Fresh, with the observation "I think Corning glass matters for AI data centers".
- The working question proposed (B7a's recorded proposal), then edited to "Does AI data-center building lift Corning's fiber sales?".
- The claim check, first finding nothing, then finding a source.
- The map, the segment, and the names: GLW, plus the private lead "Vessa Fiberworks" (a research company).
- The why proposal and its confirm, then `find_against`.
- The wrong-if ("Corning's data-center fiber sales stop rising"), the time frame, the readiness check, and the save.

**Walk 2 (a story).** The B4 story:
- the source check first;
- skip the segment;
- the names: NVDA and AMD, or NVDA alone;
- the why, with no point against;
- the wrong-if, the time frame, and the save.

**The extra states:**
- the claim check out of steps;
- a stale segment and a stale why;
- an incomplete why;
- no point against found;
- a typed direction that landed nothing;
- a step that failed;
- the why cleared with its point against kept;
- a pick for the time frame;
- concluded with a proposal, and concluded with a pick;
- the propose at its limit;
- a refused `set`;
- a save refused for each blocker (`notReady`: names, why, wrongIf, timeFrame, staleWhy, staleSegment);
- each adopt refusal (`unsupported_assertion`, `names_not_supported`, `card_stale`, `server_error`);
- an uncertain save, which the smoke page answers with a network failure and then a record read that finds the save.

**The 4 rows:**
- the file equals today's composition;
- the own-words walk holds what the rows rely on, state by state;
- the story walk and every other state hold what theirs rely on;
- the walks as trees (`walkRoute.js`): every tap a person will try is answered, every path ends saved, and a route plays each.

## 4. Today's screens, unchanged

`SharedResearchSheetBody.questionsOff.golden.jsdom.test.jsx` (73 rows) and `__fixtures__/questionsOff.golden.json` (686 draws).
- **What the golden holds:** every B4 builder answer and every B2 ledger answer that opens an investigation, drawn on the phone and on the desktop, with each builder part's panel opened. React's `useId` values are renumbered before hashing.
- **Who wrote it:** main's client code, at commit `35b246a9`, before any client change.
- **On every run:** one row per case, plus "the golden holds exactly the draws above, no more and no fewer".
- **When to regenerate:** only at a main-equal client tree (`GENERATE_SR_QUESTIONS_OFF_GOLDEN=1`).

**The unchanged suite.** Every existing Shared Research client file passes unedited at its baseline count. The only exceptions:
- `sharedResearch.boundary.test.js` goes from 59 to 69. The file is unedited; its own walk over the directory picks up the five new source files.
- `sharedResearchCopy.guard.test.js` goes from 28 to 31: its file list gained the three new component files.

| File | Baseline | Head `1161b929` (Linux, 8 workers, TZ=UTC) |
|---|---|---|
| `…b6a.jsdom` | 27 / 0 / 0 | 27 / 0 / 0 |
| `…b6c.jsdom` | 17 / 0 / 0 | 17 / 0 / 0 |
| `…builder.jsdom` | 156 / 0 / 0 | 156 / 0 / 0 |
| `…flows.jsdom` | 37 / 0 / 0 | 37 / 0 / 0 |
| `…research.jsdom` | 5 / 0 / 0 | 5 / 0 / 0 |
| `…review.jsdom` | 34 / 0 / 0 | 34 / 0 / 0 |
| `…states.jsdom` | 38 / 0 / 0 | 38 / 0 / 0 |
| `srAnswers.test` | 2 / 0 / 0 | 2 / 0 / 0 |
| `thesisAnswers.test` | 13 / 0 / 0 | 13 / 0 / 0 |
| `sharedResearchView.test` | 20 / 0 / 0 | 20 / 0 / 0 |
| `thesisView.test` | 164 / 0 / 0 | 164 / 0 / 0 |
| `useSharedResearch.uncertain.jsdom` | 2 / 0 / 0 | 2 / 0 / 0 |
| `thesisBuilder.browser` | 0 / 0 / 44 | 0 / 0 / 44 (on the page: 44 / 0 / 0) |
| `sheetLayer.browser` | 0 / 0 / 11 | 0 / 0 / 11 (on the page: 11 / 0 / 0) |
| `sharedResearch.boundary.test` | 59 / 0 / 0 | 69 / 0 / 0 (unedited) |
| `sharedResearchCopy.guard.test` | 28 / 0 / 0 | 31 / 0 / 0 (list edit) |
| **new:** `…questions.jsdom` | — | 86 / 0 / 0 |
| **new:** `…questionsOff.golden.jsdom` | — | 73 / 0 / 0 |
| **new:** `questionsView.test` | — | 65 / 0 / 0 |
| **new:** `__fixtures__/questionsAnswers.test` | — | 4 / 0 / 0 |
| **new:** `questionsFrame.browser` | — | 0 / 0 / 17 (on the page: 17 / 0 / 0) |
| **new:** `api/…/questions.k1.test` | — | 2 / 0 / 0 |

The client files plus K-1's server row total 845 passed, 0 failed, 72 skipped. The baseline was 602 / 0 / 55.

## 5. The real browser, and the renders

**On the deployed smoke preview** (`9955595e` = the head `1161b929` + the smoke files):
- headless Edge (playwright-core), `deviceScaleFactor` 2;
- touch on below 768 px; reduced motion; animations off.

| File | Rows | Result |
|---|---|---|
| `questionsFrame.browser.test.js` (new) | 17 | **17 passed**, 0 failed (222 s) |
| `thesisBuilder.browser.test.js` (B4's, unedited) | 44 | **44 passed**, 0 failed (134 s) |
| `sheetLayer.browser.test.js` (B4's, unedited) | 11 | **11 passed**, 0 failed (58 s) |

**The 17 new rows.** Five rows run at each of 390×844, 320×700 and 1280×800:
- **Fit, with every question open and the conversation open:**
  - no horizontal scroll;
  - body text 15 px or more (uppercase labels and `aria-hidden` marks aside);
  - every control 44 px or more, measured by its box or by its label for a checkbox.
- **The readiness check fits:** Save is pinned, on screen and under its tap (an `elementFromPoint` hit-test), both at the top and scrolled.
- **Focus:** it stays on a tapped row and is back on it after its panel closes. After a step, it is on the open question.
- **Walk 1 (own words), end to end:** after each answer the open question is in view, below the pinned top and above the pinned foot, and under its own tap.
- **Walk 2 (a story), end to end:** the same. The readiness check names the missing point against.

Then:
- **The lens-B row:**
  - B1: Escape in the edit box keeps the sheet;
  - B4: "Thesis saved" is in view after Save;
  - B11: the edit box grows with 140 characters;
  - N1: the focused Back is in view and under its tap;
  - N3: a 140-character pinned question holds each of four scroll positions, with at most 3 scroll events;
  - B2: in two columns, the right column is never stuck under the pinned top, and every row in view is under its tap.
- **K-16 at 1280×800:** one column in the hub's 720 px sheet; two columns once the sheet is 960 px wide.

**Renders:** 103 screenshots, one per state per size: the `q-…` scenarios, each walk's states, the readiness checks and the two-column view.
- They were copied to `C:/Users/fashr/Documents/FantasyTrades/SharedResearch/B7b/renders/`, in `390x844/` (34), `320x700/` (34) and `1280x800/` (35).
- I looked at them myself. Walk 1 at 320×700 has the open question under the pinned top, with Conclude and the composer pinned. The check has Save pinned. "Thesis saved" opens in view. The desktop draws two columns.
- One reading the renders raised is now Q-2's second half: on `q-against-two-columns`, the open head says "Partly answered" while its row says "· Open".

**Earlier runs:** before the merge with main, the same 71 rows passed in the local smoke tree (vite on 127.0.0.1). The 17th new row was added in the refuter round and passed alone there.

## 6. The mutants

**40 jsdom mutants: 40 killed, on a snapshot of the frozen head `1161b929`** (an LF archive; `scripts/battery.mjs`).
- **The rules for each mutant:**
  - its anchor must occur exactly once in its file; otherwise it is BROKEN;
  - it is KILLED only when every named row fails, no file fails to load, and tests ran;
  - the file is restored from its original bytes after each run.
- **Control and after-run:** both green (257 tests, 0 failed).
- **The 12 mutants the prompt names** are in bold: M1–M12, with M2 split into M2 (the next question) and M2b (a question's state).
- **The other 28** guard the review's fixes and the frame's two contexts.

| ID | Mutant | File | Its row(s) | Result |
|---|---|---|---|---|
| **M1** | the frame drawn without questions | `SharedResearch/questionsView.js` | "draws today's screen, no frame" | KILLED (4/86 failed) |
| **M2** | the client recomputing the next question | `screens/Questions.jsx` | "a fresh draw opens the server's nextQuestion" | KILLED (6/86 failed) |
| **M2b** | the client recomputing a question's state (from its answer line) | `screens/Questions.jsx` | "each row's mark is the server's state" | KILLED (5/86 failed) |
| **M3** | a cost label left on a step button | `SharedResearch/questionParts.jsx` | "no button carries a cost label" | KILLED (6/86 failed) |
| **M4** | the purpose line taken from the model's reply | `screens/Questions.jsx` | "each step draws "Question {n} · {question}" and its line from the card" | KILLED (1/86 failed) |
| **M5** | "Added" from a finding that is not Source-backed | `SharedResearch/questionsView.js` | "a step that added only an unsourced finding names none of it"; "Added never draws a finding the report does not name" | KILLED (2/151 failed) |
| **M6** | the point against drawn on an unset why | `screens/Questions.jsx` | "never on an unset why" | KILLED (1/86 failed) |
| **M7** | the frame jumping to the readiness check by itself | `screens/Questions.jsx` | "the frame stays on the questions"; "a ready card read from the record opens on the questions too" | KILLED (23/86 failed) |
| **M8** | Save enabled while ready is false | `screens/Questions.jsx` | "Save is held while ready is false" | KILLED (2/86 failed) |
| **M9** | a propose sent twice in one open | `SharedResearch/useSharedResearch.js` | "never twice in one open" | KILLED (2/86 failed) |
| **M10** | a "measured against" line drawn | `SharedResearch/questionParts.jsx` | "says "measured against"" | KILLED (1/86 failed) |
| **M11** | "Shadow" in a new string | `SharedResearch/sharedResearchCopy.js` | "every new string avoids the words the build prompt bans"; "no string matches a banned claim" | KILLED (3/96 failed) |
| **M12** | K-1: the price-line choice moving breaks | `sharedResearch/questions.js` | "on the card where it was the only offer for `breaks`" | KILLED (1/2 failed) |
| M13 | a tapped row kept after nextQuestion changes (openQuestionOf; the frame also clears a spent tap — M21) | `SharedResearch/questionsView.js` | "a changed nextQuestion spends it" | KILLED (1/65 failed) |
| M14 | the research company's marker never drawn | `screens/Questions.jsx` | "only question 2 takes a second line" | KILLED (2/86 failed) |
| M15 | a propose sent for a story | `SharedResearch/useSharedResearch.js` | "no propose for a story"; "a story: the record's question, no Edit" | KILLED (2/86 failed) |
| M16 | the readiness check names only the first missing item | `SharedResearch/questionsView.js` | "Save is held while ready is false"; "each line once" | KILLED (2/151 failed) |
| M17 | today's screens losing their cost labels (`CostLabels` default false) | `SharedResearch/frameContext.js` | "thesis:walkGetMap: every draw" | KILLED (44/73 failed) |
| M18 | the frame's text floor leaking onto today's screens (`TextFloor` default 15) | `SharedResearch/frameContext.js` | "thesis:walkGetReady: every draw"; "ledger:getStepped: every draw" | KILLED (71/73 failed) |
| M19 | an edit refusal not shown | `SharedResearch/useSharedResearch.js` | "a refused edit draws the server's line" | KILLED (2/86 failed) |
| M20 | the saved screen's five answers dropped | `screens/ThesisSaved.jsx` | "each answer under its question's name" | KILLED (4/86 failed) |
| M21 | A1: a spent tap revives (the tap is never cleared when nextQuestion moves) | `screens/Questions.jsx` | "A1 (K-6): a tap spent when nextQuestion moved never revives" | KILLED (1/86 failed) |
| M22 | A7: an unconfirmed save reopens on the work view | `screens/Questions.jsx` | "A7: an unconfirmed save survives a trip to Discard and back" | KILLED (1/86 failed) |
| M23 | A7: the readiness check offers Discard | `screens/Questions.jsx` | "A7: an unconfirmed save survives a trip to Discard and back" | KILLED (1/86 failed) |
| M24 | A8: the direction Send without its pip | `SharedResearch/builderParts.jsx` | "A8: the composer's direction Send carries the step's pip" | KILLED (1/86 failed) |
| M25 | A9: Change's confirm stays armed | `screens/Questions.jsx` | "A9: Change's confirm is retired" | KILLED (1/86 failed) |
| M26 | A10: a refused edit's line survives Cancel | `SharedResearch/questionParts.jsx` | "A10: a refused edit's line goes with Cancel" | KILLED (1/86 failed) |
| M27 | A13: a corrected lead finding unmarked | `SharedResearch/questionParts.jsx` | "A13: a lead finding corrected since its step carries the Superseded mark" | KILLED (1/86 failed) |
| M28 | A14: a concluded investigation draws its asked pick | `screens/Questions.jsx` | "A14: a concluded investigation draws no an asked pick" | KILLED (1/86 failed) |
| M28b | A14: a concluded investigation draws its waiting proposal | `screens/Questions.jsx` | "A14: a concluded investigation draws no a waiting why proposal" | KILLED (1/86 failed) |
| M29 | A15: a stale part drawn as an answer line | `SharedResearch/questionsView.js` | "A15 (K-5): a stale segment is not drawn"; "who · partly under a stale segment" | KILLED (2/151 failed) |
| M30 | B1: Escape in the edit box reaches the sheet | `SharedResearch/questionParts.jsx` | "B1: Escape in the question's edit box closes the edit, never the sheet" | KILLED (1/86 failed) |
| M31 | B3: the uncertain save's Check the record not in the pinned foot | `screens/Questions.jsx` | "B3, B5: a save's outcome sits in the pinned foot" | KILLED (3/86 failed) |
| M32 | B6: the costs not a live region | `screens/Questions.jsx` | "B6: the readiness check's costs are a live region" | KILLED (1/86 failed) |
| M33 | B7: the readiness check focuses its title (outside the sheet's Tab order), not Back | `screens/Questions.jsx` | "Conclude opens the readiness check; End without saving is today's conclude" | KILLED (1/86 failed) |
| M34 | B8: the edit box disabled while the request runs | `SharedResearch/questionParts.jsx` | "B8: a refused edit keeps focus in the box" | KILLED (1/86 failed) |
| M35 | B9: a readiness row returns focus to Conclude | `screens/Questions.jsx` | "B9: a readiness row goes back to its question with focus on that question's row" | KILLED (1/86 failed) |
| M36 | B15: the research mark not in the check row's name | `screens/Questions.jsx` | "B13, B15, B16" | KILLED (1/86 failed) |
| M37 | B16: the read-only sentence underlined | `SharedResearch/builderParts.jsx` | "B13, B15, B16" | KILLED (1/86 failed) |
| M38 | B13: a long word in a bubble does not break inside the frame | `SharedResearch/builderParts.jsx` | "B13, B15, B16" | KILLED (1/86 failed) |

**Notes:**
- **M13 (a tapped row kept after `nextQuestion` changes):** this is recorded against its pure row in `questionsView.test.js`. In the frame, the A1 effect also clears a spent tap. So with `openQuestionOf` mutated, the jsdom row still passes: the effect hides the mutant. M21 kills the effect itself. Each of the two guards has its own mutant and row.
- **M33 was BROKEN in the full run, then re-cut and killed:** its anchor was written before the refuter round (`1ae6c202`), which rewrote the focus code around Back. Re-cut on the final code (`back?.focus(…)` → the title's focus), it is KILLED (1 of 86), with control and after-run green.
- **Two browser mutants** were run in the local smoke tree (vite on 127.0.0.1) on the refuter-round code, with a green control. Both are killed by `questionsFrame.browser.test.js`:
  - **N3:** the pin-dependent three-line clamp restored. Killed by the lens-B row's "N3" scroll-hold checks.
  - **B2:** the right column made sticky again. Killed by the lens-B row's check that the right column is never stuck under the pinned top.

## 7. The review (BUILD_RULES §2)

The diff passes §2's threshold. Two lenses reviewed `133fbeb7`:
- **honesty:** what the screen claims;
- **the phone:** fit, focus, and the 15 px and 44 px rules, measured in headless Edge with real touches.

One refuter then reviewed the fix commits on `2feaab98`. There was one round. Fixes: `953b3509` (lens A), `2feaab98` (lens B) and `1ae6c202` (the refuter's three).

**Lens A (honesty): 18 findings.**

| # | Finding | Outcome |
|---|---|---|
| A1 | A tapped row that the server has already moved past comes back when `nextQuestion` returns to it (K-6). | **Fixed:** the effect on `[next]` clears a spent tap. Row "A1"; mutant M21. |
| A2 | On own words, the claim-check step reads "Check the story against its source". | **Kept, a question (Q-1):** K-9 says the label is today's `researchLabelOf`, which today's builder shows too. |
| A3 | An open "know" row shows "Next quarterly results". | **Refuted:** the server sends `checkpoint` only when the names are set (`questions.js:105`), so this is K-5's "Partly or open" column. |
| A4 | The cost lines say "Question N is open" for a question the server marks `partly`. | **Kept, a question (Q-2):** this is the prompt's table, verbatim. |
| A5 | "Confirm {agent}'s reason, or write your own.", but no why text input is offered. | **Kept, a question (Q-3):** verbatim. |
| A6 | "No point against was found…" when `find_against` never ran. | **Kept, a question (Q-4):** verbatim. |
| A7 | An uncertain save is lost when the frame remounts, and Discard stays reachable during it. | **Fixed:** the frame reopens on the check while the save is uncertain or checking, and the check offers no ⋯ menu. Row "A7"; mutants M22, M23. |
| A8 | A typed direction spends a step, but nothing marks it. | **Fixed (the design is silent):** the direction Send carries the step's pip and no cost label (§C4.6). Row "A8"; mutant M24. |
| A9 | Change's confirm stays armed while hidden, then fires on a later card. | **Fixed:** it is cleared on `[openId, thesis.rev]`. Row "A9"; mutant M25. |
| A10 | A refused edit's line survives Cancel. | **Fixed.** Row "A10"; mutant M26. |
| A11 | "Nothing new this step." for a step that added only an unsourced finding. | **Kept, a question (Q-5):** this is K-8's letter. |
| A12 | The research mark shows when only a supported company, not a name, is research-only. | **Kept, a question (Q-6):** this is K-11's letter ("names or the supported companies"). |
| A13 | A corrected (superseded) lead finding is shown with no mark. | **Fixed:** it carries the Superseded tag. Row "A13"; mutant M27. |
| A14 | A closed investigation still draws the agent's pick and a suggested why. | **Fixed:** both are gated on `open`. Rows "A14"; mutants M28, M28b. |
| A15 | A stale segment shows as question 2's answer. | **Fixed:** `held` is `'set'` only. Row "A15"; mutant M29. |
| A16 | An unknown `missing` code or goal falls through silently. | **Note:** the code lists are closed today (`QUESTION_MISSING`, `STEP_LANDED`). |
| A17 | The partner's proposed working question carries no "suggested" mark. | **Kept, a question (Q-7).** |
| A18 | The frame draws the player's own price lines ("a daily close below $X"). | **Note:** they are the player's input, and today's ThesisReady draws them too. |

**Lens B (the phone): 18 findings.**

| # | Finding | Outcome |
|---|---|---|
| B1 | Escape in the question's edit box closes the whole sheet. | **Fixed:** the event stops in the box. Row "B1"; browser lens-B row; mutant M30. |
| B2 | In two columns, rows 1–2 stick under the pinned top and cannot be tapped. | **Fixed:** the right column is not sticky. Browser row, which asserts the column is never stuck under the top; browser mutant killed. |
| B3 | After an interrupted save, Check the record is off-screen and the pinned foot is empty. | **Fixed:** the outcome and Check the record sit in the pinned foot, and Check the record is focused. Row "B3, B5"; mutant M31. |
| B4 | After Save, the saved screen opens scrolled, with "Thesis saved" above the view. | **Fixed:** the sheet goes to the top when the check unmounts on a save. Browser lens-B row. |
| B5 | A `card_stale` refusal lands below the pinned foot. | **Fixed:** it is in the foot. Row "B3, B5". |
| B6 | A "not ready" refusal is silent for a screen reader. | **Fixed:** the costs are a `role="status"` live region. Row "B6"; mutant M32. |
| B7 | Focus lands on targets that HubSheet's Tab trap treats as outside it. | **Fixed:** focus goes to the check's Back link (scrolled into view) and to Edit after the edit closes. Mutant M33. |
| B8 | A refused edit drops focus out of the box. | **Fixed:** the box is read-only, not disabled, while the request runs, and is refocused on a refusal. Row "B8"; mutant M34. |
| B9 | A readiness-check row opens its question, but focus goes to Conclude. | **Fixed:** focus goes to that question's head. Row "B9"; mutant M35. |
| B10 | The sentence edit box can open under the pinned top. | **Fixed:** it is scrolled into the room between the bands. |
| B11 | The top's edit box does not grow. | **Fixed:** it grows with its text. |
| B12 | A tall top leaves little room at 320×480. | **Fix reverted (the refuter's N3), now a note:** the three-line clamp caused a scroll oscillation. |
| B13 | A pasted URL in a player bubble is clipped off the left edge. | **Fixed inside the frame** (`overflowWrap: 'anywhere'`). Today's builder has the same clip; see §10. Mutant M38. |
| B14 | On the saved screen, everything outside the five answers draws at 12.5–14.5 px. | **Kept, a question (Q-8):** K-15 says "everything else unchanged", and ThesisSaved draws outside the frame's 15 px floor. |
| B15 | On the readiness check, the research mark is never read aloud. | **Fixed:** the mark is in the row's accessible name. Row "B13, B15, B16"; mutant M36. |
| B16 | The read-only sentence draws teal underlines. | **Fixed:** set, stale and suggested parts are plain, and gaps keep their line. Rows "B13, B15, B16" and "B16 (refuter)"; mutant M37. |
| B17 | Test method: Playwright's `page.click` scrolls the sheet before clicking foot controls. | **Note:** the new rows tap with `page.click` too. Their in-view and under-its-tap checks are hit-tests (`elementFromPoint`) made before each click, so they do not depend on the click's scroll. The phone lens's walk with real touches at 320×480 found the open head in view and under its tap after every answer. |
| B18 | Escape closes the sheet from the check's sentence box and the composer. | **Note:** this is B4's pattern; today's ThesisReady does the same. |

**The refuter, on the fix commits.**
- **Confirmed:** A1, A7–A10, A13–A15, B1–B6, B8–B11, B13 and B15. A2, A4–A6, A11, A12, A17 and B14 are confirmed as questions; A16, A18, B17 and B18 as notes.
- **A3:** the refutation stands.
- **B7, disputed (medium), fixed in `1ae6c202` (N1):** the check focused its Back link, but Back sat under the pinned top. Back is now scrolled into view before it is focused. Browser lens-B row "N1 Back in view".
- **B12, disputed (high), fixed in `1ae6c202` (N3):** the clamp made the pinned question's height depend on whether it was stuck. Chromium's scroll anchoring turned that into a loop: `scrollTop` flipped 90↔43 at 390×664, and 15 px wheel steps snapped back to 0. The clamp is gone. Browser lens-B row "N3": a 140-character pinned question holds each of four scroll positions with at most 3 scroll events. Browser mutant (the clamp restored) killed.
- **B16, disputed (low), fixed in `1ae6c202`:** on a card that was not ready, the sentence drawn slot by slot still underlined suggested and stale parts. Row "B16 (refuter)".
- **N2 (new, low), fixed in `1ae6c202`:** the edit box's `overflow: hidden` clipped it after a width change. The `overflow` is removed.

**Left as a note after the round:** with B12 reverted, a 140-character question at 320×480 pins a tall top (about 209 px), leaving little room between the top and the foot. The open question is still in view after each answer at that size (the phone lens measured it). There is no clamp, because a clamp needs a height that does not depend on the pinned state; that design is the founder's call.

## 8. The checks

All checks ran on the frozen head `1161b929`. The exit codes were read directly.

| Check | Result |
|---|---|
| Full suite | Linux (WSL `~/pd-ci-b7b`), `flock /tmp/pd-suite.lock`, TZ=UTC, `--maxWorkers=8`: **exit 0**. 1,745 files, 41,220 tests: 41,000 passed, 0 failed, 220 skipped. |
| `lint:gate` | **exit 0** (`--max-warnings 0`). |
| `test:rules` | **exit 0**: 48 files, 889 tests passed (Java 21, the emulators). |
| Minified build | `vite build` of main `e51c4f0c` and of the head, in the same WSL tree so the maps name one tree: **main exit 0, head exit 0**. 125 files each; none is unpaired. |
| Interim checks on `133fbeb7` | Suite exit 0 (40,904 passed, 0 failed, 219 skipped); `test:rules` 48 files / 889 rows. |

## 9. The bundle diff, with reasons

Main `e51c4f0c` against the head `1161b929`, with the content hashes in file names masked. 9 of 125 files differ.

| File | Main → head (bytes) | Reason |
|---|---|---|
| `SharedResearchSheetBody-*.js` (the lazy Shared Research chunk) | 152,590 → 198,380 | **The build.** The frame (`Questions.jsx`, `questionParts.jsx`, `questionsView.js`, `frameContext.js`, `builderChoices.jsx`) and the `questions` copy block. It imports the same six index locals as before. |
| its `.map` | 477,854 → 626,547 | The same. |
| `sharedResearchService-*.js` | 1,821 → 1,861 | **The build.** `setInvestigationQuestion` (K-4). Its imports from the index are unchanged. |
| its `.map` | 8,641 → 9,184 | The same. |
| `index-*.js` (the 5 MB shared chunk) | 5,086,981 → 5,086,981 | **Alias letters only.** With hashes masked, everything before the final `export{…}` is byte-identical. Both builds export 653 names, of the same set of locals. Only the letters Rollup gives the exports change. |
| `AgentBattleScreen-*.js` | 288,479 → 288,479 | **Alias letters only.** Byte-identical once each import from the index is translated to the index's local name. |
| `CommandCenterHub-*.js` | 245,551 → 245,551 | **Alias letters only**, as above. No source under `src/components/CommandCenter/` changed. |
| `FilmRoomScreenV2-*.js` | 151,312 → 151,312 | **Alias letters only**, as above. |
| `StonkOptionsArenaV2-*.js` | 98,157 → 98,157 | **Alias letters only**, as above. |

**Unchanged, with the same file names:**
- the 615,045-byte entry chunk `index-R9EL0u_5.js`;
- the CSS `index-DXxojBT9.css` (36,972 bytes), so Tailwind minted no new class;
- every other JS chunk (53).

**How it was checked.** `bundle-diff.js` compares every pair with hashes masked. `alias-check.js` then checks three things:
- the index body is identical;
- both indexes export the same set of locals;
- each importer is identical after alias translation.

## 10. Found outside the task (reported, not fixed)

- **Today's builder clips a pasted URL in the player's bubble** (`builderParts.jsx`, `Mine`). The bubble uses `overflowWrap: break-word`, which does not shrink its minimum width. Under `align-items: flex-end`, the bubble is pushed off the left edge, and the disclosure's `overflow: hidden` clips it.
  - At 320 px a SEC URL's bubble spans −365..286.
  - The frame breaks long words anywhere (B13). Today's builder is unchanged, as STOP condition 1 requires.
- **Today's ThesisReady puts Check the record off-screen after an interrupted save:** B4's `builder-uncertain` at 320×700 has it at 1272..1316. The frame puts it in the pinned foot (B3); today's screen is unchanged.
- **Escape in ThesisReady's sentence box, in the composer, or with the ⋯ menu open closes the whole sheet** (B4's pattern; B18).
- **B4's browser rows click foot controls with Playwright's `page.click`**, which scrolls the sheet first. Their "Save under its tap" does not model a real tap (the phone lens, note 17).
- **`sheetLayer.browser.test.js`'s framing row assumes the builder mode is off.** Main now ships it on, so the smoke branch carries B4's per-scenario `builderMode.js` override. With it, the row passes 11/11. Without it, the row reds against any preview of main.
- **A Windows-only failure:** `agentReadCensus.guard` fails on Windows path separators. It is known, and it passes on Linux.

## 11. Questions for the founder

Each is built to the prompt's letter. A ruling changes words or a rule, not the structure.

- **Q-1 (A2):** On own words, the claim-check step reads "Check the story against its source". This is today's `researchLabelOf`, which K-9 keeps. Round 4 labels it "Check the claim against Corning's report". Keep today's label, or add an own-words label?
- **Q-2 (A4, and a render):** Two places put "open" words beside a question the server marks *Partly answered*.
  - The cost lines say "Question N is open", two lines below the row that says *Partly answered*.
  - A row's answer line reads "Open" when the part it names is not set: K-5's "else 'Open'". The render `1280x800/q-against-two-columns.png` shows question 4's open head as "Partly answered" beside its row's "What could break it? · Open".

  Keep the tables' words, or use a "partly" variant (for example "Not set yet")?
- **Q-3 (A5):** "Confirm Atlas's reason, or write your own." The server offers no text input for the why. Keep it, or drop "or write your own"?
- **Q-4 (A6):** "No point against was found…" also shows when `find_against` never ran. The code means "no point against stands". Keep it, or use "No point against yet…"?
- **Q-5 (A11):** "Added: Nothing new this step." shows for a step that added only an unsourced finding (K-8's letter). Keep?
- **Q-6 (A12):** The research-company mark shows when a supported company is research-only, even if no chosen name is (K-11's "names or the supported companies"). Names only?
- **Q-7 (A17):** Atlas's proposed working question reads exactly like the player's own, with no "suggested" mark (`session.question.by` is not drawn). Mark it?
- **Q-8 (B14):** On the saved screen, the lines outside the five answers stay at today's 12.5–14.5 px (K-15: "everything else unchanged"). Bring them to 15 px in the frame's saved screen?
- **Q-9 (the K-6 reading):** A row the player tapped stays open after it is answered, while the server's `nextQuestion` stands; walk 1 step 4 shows this. It gives way only when `nextQuestion` changes. Is that the intended reading?
- **Q-10 (B12, after the revert):** With a 140-character question at 320×480, the pinned top is about 209 px tall. Shorten the pinned question by a rule that does not depend on the scroll (for example, a fixed three-line clamp whether pinned or not)?

## 12. The PR description

As opened on PR #1136, titled "Shared Research B7b: the five questions' screen (dark)":

**Smoke preview:** https://trade-seven-rldoqmx0b-fais-projects-bc179554.vercel.app
- Walk 1: [`?srFixture=walk-own`](https://trade-seven-rldoqmx0b-fais-projects-bc179554.vercel.app/?srFixture=walk-own)
- Walk 2: [`?srFixture=walk-story`](https://trade-seven-rldoqmx0b-fais-projects-bc179554.vercel.app/?srFixture=walk-story)
- Every scenario: [`?srFixture=index`](https://trade-seven-rldoqmx0b-fais-projects-bc179554.vercel.app/?srFixture=index)
- It is branch `claude/shared-research-b7b-smoke`, which is never merged.

#### What this does

B7a's five questions, drawn as Round 4b's screen on the phone and Round 4's two columns at 880 px. The design files are committed as `docs/design/shared-research/WORK_AN_IDEA_ROUND4.html` and `…ROUND4B.html`.
- Every step says which question it serves before it runs, and what it added after.
- One question is open at a time, and the rest are one line each.
- Conclude checks the five before saving.

**Dark.** `SHARED_RESEARCH_QUESTIONS_MODE` stays `'off'` (`src/config/sharedResearchFlags.js:137`), so no answer carries `thesis.questions` and every screen draws as today. Nothing changes for anyone when this merges. The switch is its own PR, after the founder's phone walk.

Report: `docs/audits/20261129_BUILD_SHARED_RESEARCH_B7B.md`. It has the walk, each K-row with its rows, the review, the checks, the bundle diff and the founder's questions.

#### Changes (file:line)

- **K-1, the one server change:** `api/_utils/sharedResearch/questions.js:199`. In `frameOf`, a free choice with `input: 'priceLines'` never makes a question movable. Row: `questions.k1.test.js` (2). B7a's switch-off goldens pass unedited.
- **K-2:** `screens/Builder.jsx:383`. `if (hasQuestions(thesis))` draws `QuestionsFrame`, after the saved branch and before today's automatic ready view. The client never reads the switch.
- **The frame:**
  - `screens/Questions.jsx`: `QuestionsFrame` :49, `ReadinessCheck` :298, `Frame` :393, the foot's Conclude :573, two columns :586.
  - `questionParts.jsx`: `TopQuestion` :77, `QuestionRow` :163, `PurposeOffer` :217, `ReportLines` :235, `FiveAnswers` :257.
  - `questionsView.js`: pure. It reads the server's shapes and picks words; it decides no state, next question, readiness or label.
- **Today's controls inside the frame:** `frameContext.js` holds `CostLabels` (default `true`) and `TextFloor` (default `0`). `builderParts.jsx` and `parts.jsx` read them. With the defaults, today's render is byte-identical: the golden of 686 draws written by main's client code.
- **K-4:**
  - `useSharedResearch.js:556` `askQuestion` (through the single `run`).
  - `:574–577`: one `propose` per sheet open.
  - `src/services/sharedResearchService.js:94`: `setInvestigationQuestion`.
- **K-12:** `thesisView.js:288`. A stored `report` rides on its 'said' row.
- **K-15:** `screens/ThesisSaved.jsx:74`. The five answers sit above the sentence, only when `thesis.questions` is present.
- **K-17:** `sharedResearchCopy.js:208`, the `QUESTIONS` block (`SR_COPY.questions`). The copy guard's file list gains the three new component files; that list is its only edit.
- **Moved unchanged:** `FreeChoices`, `AskedPick` and `SaveOutcome` move to `screens/builderChoices.jsx`. `Builder.jsx` re-exports them.

#### Tests

New rows go in new files:
- `SharedResearchSheetBody.questions.jsdom.test.jsx` (86);
- `SharedResearchSheetBody.questionsOff.golden.jsdom.test.jsx` (73, with `__fixtures__/questionsOff.golden.json`);
- `questionsView.test.js` (65);
- `__fixtures__/questionsAnswers.test.js` (4). It composes `questionsAnswers.json` from the server's own functions with the switch on, and compares it on every run.
- `questionsFrame.browser.test.js` (17; skipped without `SR_LAYER_URL`).

Every existing Shared Research client file passes unedited at its baseline count. The two exceptions:
- the boundary test, 59 → 69: its own directory walk picks up the new files; the file is unedited;
- the copy guard, 28 → 31: the list edit.

#### Checks (head `1161b929`)

- **Full suite** (Linux, flock, TZ=UTC, 8 workers): exit 0. 1,745 files; 41,000 passed, 0 failed, 220 skipped.
- **`lint:gate`:** exit 0.
- **`test:rules`:** exit 0, 48 files / 889 tests.
- **The minified build:** main and head both exit 0. 9 of 125 files differ:
  - the Shared Research chunk, 152,590 → 198,380 bytes;
  - `sharedResearchService`, 1,821 → 1,861 bytes (+`setInvestigationQuestion`);
  - those two chunks' maps;
  - the 5 MB index chunk: same size, body byte-identical, 653 exports with the same locals, only the export alias letters changed;
  - four importers (AgentBattleScreen, CommandCenterHub, FilmRoomScreenV2, StonkOptionsArenaV2): identical once each alias is translated to the index's local name.
  - The entry chunk and the CSS are unchanged.
- **Mutants:** 40 / 40 killed on the frozen head. That includes the prompt's 12, and M33, which was re-cut after the refuter round moved its anchor. Two browser mutants (N3, B2) were also killed.
- **Browser:** all 72 rows pass on the deployed smoke preview: the new 17 at 390×844, 320×700 and 1280×800, plus B4's 44 and 11, unedited. 103 renders.
- **Review (BUILD_RULES §2):** two lenses (honesty; the phone) and one refuter, one round. Fixed: A1, A7–A10, A13–A15, B1–B11, B13, B15, B16, and the refuter's N1–N3 (B12's clamp reverted for N3).

#### Fence

No §1 fenced file is edited, and no fenced function is called. The server change is in `api/_utils/sharedResearch/questions.js`, which is not fenced.
Nothing under `src/components/CommandCenter/` or `src/components/Explore/` is edited. The CommandCenterHub chunk changes only by Rollup's alias letters.

#### Questions for the founder (report §11)

- **Q-1:** the own-words claim-check label.
- **Q-2:** "open" words on a partly-answered question (the cost line, and a row's "· Open").
- **Q-3:** "or write your own" for the why.
- **Q-4:** "No point against was found" when no search ran.
- **Q-5:** "Nothing new" for an unsourced finding.
- **Q-6:** the research mark for supported companies.
- **Q-7:** Atlas's proposed question has no mark.
- **Q-8:** the saved screen's other lines under 15 px.
- **Q-9:** the K-6 reading of a tapped row.
- **Q-10:** the tall pinned top at 320×480.

Ready for the founder's phone walk · dark: `SHARED_RESEARCH_QUESTIONS_MODE` is 'off' · the switch is its own PR after the walk.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

---

## Fix round (Nov 30)

**The founder's rulings on §11 (Q-1 to Q-10), built.** They are Amendment C §C8, W-1 to W-10. They are appended to `docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md` as written.

**Session:** local Claude Code (Opus 5.5), in its own worktree, no advisor.
**Branch:** `claude/shared-research-b7b-rulings`, cut from `main` `360fc8d7`. That `main` holds B7b (#1136) and the Explore switch (#1137), and it had not moved at the final fetch.
**PR:** [#1139](https://github.com/fashraf94/TradeSeven/pull/1139) (draft).
**The switch:** a separate PR, [#1138](https://github.com/fashraf94/TradeSeven/pull/1138) (`SHARED_RESEARCH_QUESTIONS_MODE` `'off'` → `'on'`), on its own branch. Neither PR waits for the other.

**Commits:**
- `73f82db1`: W-1 to W-10 and their rows;
- `7ccc12e9`: the spec's §C8;
- `ae7058ce`: the new browser row, fixed;
- `d2f3564c`: the A1 row, re-cut for W-9;
- `3aa1ce36`: the refuter round's fixes;
- `71e5771e`: one lost space;
- `fa5517d1`: More moved onto the steps line (N3). This is the code head.
- Then this report, which is docs only.

**Smoke branch:** `claude/shared-research-b7b-smoke` @ `0ff71e5a`, never merged.
- It is `fa5517d1` plus B7b's three smoke files, unchanged: the smoke page, the `?srFixture=` loader in `src/main.jsx`, and `builderMode.js`'s per-scenario override.
- It was made by git plumbing, as before.
- **Preview:** https://trade-seven-bvt5j6o9p-fais-projects-bc179554.vercel.app
  - walk 1: https://trade-seven-bvt5j6o9p-fais-projects-bc179554.vercel.app/?srFixture=walk-own
  - walk 2: https://trade-seven-bvt5j6o9p-fais-projects-bc179554.vercel.app/?srFixture=walk-story
  - every scenario: https://trade-seven-bvt5j6o9p-fais-projects-bc179554.vercel.app/?srFixture=index

| Ruling | Built as written | Its rows (new) | Its mutants |
|---|---|---|---|
| **W-1** | Yes. The own-words claim check reads "Check what you wrote against a source": the step, its retry, and its echo in the conversation (reading 1). A story keeps today's label. | pure 1; jsdom 1 | W1, W1b, W1c |
| **W-2** | Yes. "Open" shows only for `open`; a partly row with nothing to show reads "Not set yet". Each "Question {n} is open." cost line now reads "Question {n} isn’t answered yet." | pure 3; jsdom 2 | W2, W2b |
| **W-3** | Yes. "Confirm {agent}’s reason before saving." | pure 1; jsdom 1 | W3 |
| **W-4** | Yes. "No point against yet. You can save, but the thesis shows no case against itself." | pure 1; jsdom 1 | W4 |
| **W-5** | Yes. "Nothing Source-backed this step." when findings were added and none was Source-backed. "Nothing new this step." only when none were added. | pure 2; jsdom 1 | W5 |
| **W-6** | Yes. The research company line shows only for the card's names; the readiness row's name follows. | pure 1; jsdom 1 | W6 |
| **W-7** | Yes. "{agent}’s wording" beside Edit (on its own line under it, reading 3) while `by` is `partner_proposed`; it is gone after the edit. | pure 1; jsdom 3 | W7, W7b, R8b |
| **W-8** | Yes. With the five answers, every line on the saved screen is 15 px or more, "optional" included (reading 4). Today's saved screen is unchanged. | jsdom 2; browser 1 | W8, W8b, W8c, R11, S1 |
| **W-9** | Yes. A tapped row gives way when its question turns answered, and "Question {n} is answered, so this one opened next." shows whenever the frame moves on. | pure 3; jsdom 6 | W9, W9b, W9c, R1, M21 (re-cut) |
| **W-10** | Yes. The pinned question shows at most three lines, pinned or not, with More (and Less, reading 6). N3 passes, unedited. | jsdom 3; browser 1, plus N3 | W10, W10b, R8a, R9 |

### What changes on your phone walk

The walk in §"For the founder's phone walk" still works. These steps now look different:

- **The top (walk 1, step 1).** Atlas's proposed question shows at most three lines. **More** sits at the right end of the steps line ("10 of 10 steps left … More"). **Atlas’s wording** sits under Edit. After you save your own question (step 2), the mark is gone.
- **Walk 1, step 3.** The claim-check button reads **Check what you wrote against a source**.
- **Walk 1, step 4.** When the second check finds a source, Question 1 is answered, so it gives way. Question 2 opens by itself, with **"Question 1 is answered, so this one opened next."** under its name. In step 5, skip the tap on Question 2's row; it is already open. Tapping it would close it.
- **Walk 1, steps 7–8.** The research company line on Question 2 shows only once GLW is chosen (step 8). It does not show when the names are first offered (step 7).
- **The same line after each answer.** Each time the frame moves on after an answer, the new question says which one was answered: Question 2 → 3, 3 → 4, 4 → 5.
- **Rows.** A question that is partly answered, with nothing to show yet, reads **"Not set yet"**. "Open" means untouched.
- **The readiness check.** The cost lines read "Question {n} isn’t answered yet. …", "Confirm Atlas’s reason before saving.", and "No point against yet. …" (walk 2, step 6).
- **Walk 2, step 5.** After you tap Question 5 and choose a time frame, Question 5 is answered, so the frame goes back to Question 4 with "Question 5 is answered, so this one opened next."
- **The saved screen.** Every line is 15 px or more. "optional" is a line under "Use it in my next game", and at 320 px the date sits under "Thesis saved".
- **One smoke label is now stale.** The index still describes `q-names` as "a research company (the marker on question 2)". Under W-6 the marker now first shows on `q-why` and `q-against`, where GLW is a name. The smoke page is B7b's file, unchanged.

### Each ruling, built (file:line at the code head `fa5517d1`)

- **W-1:** `questionsView.js:77` `claimCheckLabelOf` returns the new words for `verify_source` on own words (`entry.kind === 'observation'`) and null otherwise. `screens/Questions.jsx` uses it in three places: `:49` `stepLabelOf` for the step (`:223`) and the conversation's echo of the tapped step (`:276`), and `:180` for the retry. Today's builder still calls `researchLabelOf`; the golden pins it.
- **W-2:** `questionsView.js:70` `emptyLineOf` returns "Open" for `open`, the state's own word for `answered`, and "Not set yet" otherwise. It is used by the row (`questionParts.jsx:204`), the readiness row (`Questions.jsx:297`) and the saved answers (`questionParts.jsx:306`). The cost lines are in `sharedResearchCopy.js:281–293`.
- **W-3, W-4:** `sharedResearchCopy.js:289`, `:290`.
- **W-5:** `questionsView.js:193`, from the server's `report.added.findings` and `sourceBacked` (`api/_utils/sharedResearch/questions.js:179`).
- **W-6:** `questionsView.js:273` `researchMarkOf` checks `holdsResearchOnlyIn` over the names only. The readiness row's accessible name uses the same mark.
- **W-7:** `questionsView.js:85` `wordingMarkOf`. Drawn at `questionParts.jsx:177`, on its own line under Edit, while Edit is drawn.
- **W-8:** `screens/ThesisSaved.jsx`:
  - `:75`: each of its own lines is lifted to 15 px;
  - `:117`: a `TextFloor` of 15 covers today's Notice, Running and FreeButton;
  - `:78`: the header may wrap;
  - `:79`: "optional" is a line under its button.

  All of it applies only when `hasQuestions(thesis)`. Otherwise every style is today's object, untouched.
- **W-9:**
  - `questionsView.js:48` `openQuestionOf(next, tapped, stateNow)` and `:55` `answeredSince`: a tap is `{ id, atNext, seen }`, and it is spent when its question turns answered since it was last seen.
  - `Questions.jsx:432` spends it, or remembers the new state.
  - `Questions.jsx:443` and `questionsView.js:61` `movedOnFrom` set the line when the open question was answered and another opened.
  - `Questions.jsx:238` draws the line only while that question is still answered.
- **W-10:** `questionParts.jsx:32` `THREE_LINES`, which applies unless More is open, pinned or not.
  - `:122` measures before the first paint whether three lines hold the question.
  - `:184–189` is the steps line, with More (and Less) at its end. It has `aria-expanded`, and its name starts with its visible word. Its 44 px box uses -11 px margins, so the line's 22 px height never changes when More comes or goes.

### Readings (where the letter needed one)

1. **W-1, the retry and the echo.** The ruling names the button. The frame's "Try again · …" for a failed check, and the conversation's echo of the tapped step, use the same words, so the log never names a button the player never saw. Rows: jsdom W-1; mutants W1b, W1c.
2. **W-2, an answered row with nothing to show.** It reads "Answered" (the state's own word), never "Open". The ruling constrains only when "Open" may show. No fixture reaches this case today.
3. **W-7, "beside Edit".** The mark sits on its own line, right under Edit, so the question keeps its width at 320 px. It is drawn only while Edit is.
4. **W-8, "every line".** This includes today's 10.5 px uppercase "OPTIONAL" tag on "Use it in my next game" (refuter R11). It is now a 15 px "optional" line under the button, on this screen only. The frame's own phone rows still set uppercase labels aside.
5. **W-9, when no question is suggested.** If an answer leaves `nextQuestion` null, nothing opens and no line shows. The line stays until another question opens. It is never drawn once the question it names is no longer answered (refuter R1).
6. **W-10, where More sits.** It is offered only when three lines do not hold the question (measured), and it toggles to **Less**, a word the ruling does not name. It sits at the end of the steps line, not under the question, so its coming and going never changes the pinned top's height (see S2 below).
7. **The words** use the typographic apostrophe (’), as every line of the questions' copy block does.

### B7b's rows edited to the rulings

Each edit moves an old word to the ruling's word; no guarantee is dropped.
- **`questionsView.test.js`:**
  - the cost table (W-2, W-3, W-4): 8 of its `it.each` rows;
  - "Added never draws a finding the report does not name" (W-5);
  - "the marker…" (W-6: `ownGetNames`, a supported research company that is not yet a name, is now `false`);
  - the agent-fallback row (W-3, plus W-7's fallback).
- **`SharedResearchSheetBody.questions.jsdom.test.jsx`:** "a step that added only an unsourced finding names none of it" (W-5), and A15 (W-2: "Not set yet").
- **`questionsFrame.browser.test.js`:** walk 1 (W-9). After the second claim check, Question 2 opens by itself. The walk no longer taps it, and it checks the line. N3 is unedited.

The golden `SharedResearchSheetBody.questionsOff.golden.jsdom.test.jsx` and the fixtures are unedited.

**New rows:**
- `questionsView.c8.test.js`: 14 pure rows.
- `SharedResearchSheetBody.questionsC8.jsdom.test.jsx`: 21 jsdom rows, one describe per ruling, plus the A1 re-cut and the refuter's rows.
- One browser row: "C8 W-8, W-10 measured".

The Shared Research client files plus K-1's server row now total 880 passed, 0 failed, 73 skipped (the browser files, without a page). At B7b they were 845 / 0 / 72.

### The mutants

**65 mutants on a snapshot of the code head `fa5517d1`** (an LF archive; B7b's `battery.mjs`): **65 killed.**
- Control and after-run are both green: 292 tests, 0 failed.
- None is BROKEN or SKIPPED: defined 65, ran 65.
- No kill came from a timeout (every failure message read).
- The rules are B7b's: an anchor must occur exactly once; KILLED only when every named row fails, nothing fails to load and tests ran; the file is restored after each run.

**B7b's 40, re-run: 40 killed.** Three anchors moved where the rulings touched their lines, and were re-cut on the new code (M10, M13, M20). One kept its anchor but lost its row (M21): W-9 now also spends the tap on the path B7b's A1 row takes, so with the A1 effect removed that row still passed. In the first run on `7ccc12e9` it SURVIVED. It was re-cut to a new row, where the tapped question stays answered throughout, so only A1 can spend it.

| ID | Mutant | File | Its row(s) | Result |
|---|---|---|---|---|
| M10 | a "measured against" line drawn | `SharedResearch/questionParts.jsx` | "says "measured against"" | KILLED (1/86 failed) |
| M13 | a tapped row kept after nextQuestion changes (openQuestionOf; the frame also clears a spent tap — M21) | `SharedResearch/questionsView.js` | "a changed nextQuestion spends it" | KILLED (1/65 failed) |
| M20 | the saved screen's five answers dropped | `SharedResearch/screens/ThesisSaved.jsx` | "each answer under its question's name" | KILLED (4/86 failed) |
| M21 | A1: a spent tap revives (the tap is never cleared when nextQuestion moves) | `SharedResearch/screens/Questions.jsx` | "A1 (re-cut for W-9): a tap on a question that stays answered" | KILLED (1/21 failed) |

The other 36 were killed unchanged.

**This round's 25: 25 killed** (at least one per ruling, and one per refuter fix).

| ID | Mutant | File | Its row(s) | Result |
|---|---|---|---|---|
| W1 | W-1: the claim check's step keeps today's label on own words | `SharedResearch/screens/Questions.jsx` | "the step in question 1, its echo in the conversation and its retry" | KILLED (1/21 failed) |
| W1b | W-1: the conversation's echo keeps today's label | `SharedResearch/screens/Questions.jsx` | "the step in question 1, its echo in the conversation and its retry" | KILLED (1/21 failed) |
| W1c | W-1: the retry keeps today's label | `SharedResearch/screens/Questions.jsx` | "the step in question 1, its echo in the conversation and its retry" | KILLED (1/21 failed) |
| W2 | W-2: a partly row with nothing to show reads "Open" | `SharedResearch/questionsView.js` | "a partly row with nothing to show reads "Not set yet""; "on every answer the server composed: a row reads "Open" only when its …" | KILLED (4/35 failed) |
| W2b | W-2: a cost line says "Question 4 is open." | `SharedResearch/sharedResearchCopy.js` | "each cost line says "Question {n} isn't answered yet.""; "every cost line that said "Question {n} is open."" | KILLED (2/35 failed) |
| W3 | W-3: confirm_why's old line | `SharedResearch/sharedResearchCopy.js` | "W-3: confirm_why's cost line"; "confirm_why: "Confirm {agent}'s reason before saving."" | KILLED (2/35 failed) |
| W4 | W-4: point_against's old line | `SharedResearch/sharedResearchCopy.js` | "W-4: point_against's cost line"; "point_against: "No point against yet." | KILLED (2/35 failed) |
| W5 | W-5: "Nothing new this step." for a step that added only unsourced findings | `SharedResearch/questionsView.js` | "W-5: "Added:" when the step added nothing Source-backed"; "findings added, none Source-backed, nothing landed" | KILLED (3/35 failed) |
| W6 | W-6: the marker for a supported research company not chosen | `SharedResearch/questionsView.js` | "W-6: the research company's line follows the card's names"; "W-6: the research company's marker follows the names only" | KILLED (2/35 failed) |
| W7 | W-7: the agent's wording never drawn | `SharedResearch/screens/Questions.jsx` | "while the question is the agent's proposal; gone after the player's ed…" | KILLED (1/21 failed) |
| W7b | W-7: the agent's wording kept after the player's edit | `SharedResearch/questionsView.js` | "while the question is the agent's proposal; gone after the player's ed…"; ""{agent}'s wording" while session.question.by is partner_proposed" | KILLED (3/35 failed) |
| W8 | W-8: the saved screen's own lines at today's sizes with the five answers | `SharedResearch/screens/ThesisSaved.jsx` | "the saved screen that draws the five answers: every line 15 px or more" | KILLED (1/21 failed) |
| W8b | W-8: today's controls on the saved screen not floored (no TextFloor) | `SharedResearch/screens/ThesisSaved.jsx` | "the saved screen that draws the five answers: every line 15 px or more" | KILLED (1/21 failed) |
| W8c | W-8: the floor leaks onto today's saved screen | `SharedResearch/screens/ThesisSaved.jsx` | "today's saved screen (no five answers) is unchanged"; "thesis:walkGetSaved: every draw" | KILLED (2/94 failed) |
| W9 | W-9: openQuestionOf keeps a tap whose question turned answered | `SharedResearch/questionsView.js` | "spent when a step or a choice turns its question answered"; "on the walk: question 1, tapped while partly" | KILLED (2/14 failed) |
| W9b | W-9: the frame never spends a tap whose question turned answered (only remembers its state) | `SharedResearch/screens/Questions.jsx` | "a step: question 1, tapped while partly, answered by the claim check"; "a choice: question 5, tapped while partly, answered by a time frame" | KILLED (3/21 failed) |
| W9c | W-9: the moved-on line never drawn | `SharedResearch/screens/Questions.jsx` | "a step: question 1, tapped while partly, answered by the claim check"; "the same line whenever the frame moves on after an answer" | KILLED (4/21 failed) |
| W10 | W-10: the three-line cut only while pinned (the N3 hazard) | `SharedResearch/questionParts.jsx` | "three lines, pinned or not" | KILLED (2/21 failed) |
| W10b | W-10: no More | `SharedResearch/questionParts.jsx` | "three lines, pinned or not" | KILLED (2/21 failed) |
| R1 | review R1: the moved-on line drawn after its question is no longer answered | `SharedResearch/screens/Questions.jsx` | "review R1: the line never outlives its answer" | KILLED (1/21 failed) |
| R8a (run as R4) | review R8: More offered without measuring | `SharedResearch/questionParts.jsx` | "review R8: More is offered only when three lines do not hold the quest…" | KILLED (1/21 failed) |
| R8b (run as R8) | review R8: the wording mark drawn without Edit | `SharedResearch/questionParts.jsx` | "review R8: the mark sits beside Edit" | KILLED (1/21 failed) |
| R9 | review R9: More's name without its visible word | `SharedResearch/sharedResearchCopy.js` | "three lines, pinned or not" | KILLED (1/21 failed) |
| R11 | review R11: "optional" as today's 10.5 px tag on the saved screen with the five answers | `SharedResearch/screens/ThesisSaved.jsx` | "the saved screen that draws the five answers: every line 15 px or more" | KILLED (1/21 failed) |
| S1 | own: the saved header never wraps with the five answers ("Thesis saved" squeezed at 320 px) | `SharedResearch/screens/ThesisSaved.jsx` | "the saved screen that draws the five answers: every line 15 px or more" | KILLED (1/21 failed) |

**Earlier runs:**
- **`7ccc12e9`** (59 mutants): 56 KILLED and 3 reported SURVIVED.
  - M21: real; re-cut above.
  - W3 and W4: their named rows both failed, but the row names in the mutant spec used " > ", which vitest's full names never contain. Fixed in the spec.
- **`3aa1ce36`** (65 mutants): 65 killed.
- **`fa5517d1`** moved More onto the steps line, so W10b and R8b were re-cut and the whole battery ran again (above).

### The browser rows (the deployed preview of `fa5517d1`, smoke `0ff71e5a`)

Headless Edge (playwright-core), `deviceScaleFactor` 2, touch below 768 px, reduced motion, animations off.

| File | Rows | Result |
|---|---|---|
| `questionsFrame.browser.test.js` (B7b's 17, plus the new C8 row) | 18 | **18 passed**, 0 failed (293 s). The lens-B row with N3 passed 3 more times on its own. |
| `thesisBuilder.browser.test.js` (B4's, unedited) | 44 | **44 passed**, 0 failed (213 s) |
| `sheetLayer.browser.test.js` (B4's, unedited) | 11 | **11 passed**, 0 failed (45 s) |

**Measurements on the same preview:**
- **The pinned top, every frame (90 frames at each of 6 scroll positions, on `q-fresh` and `q-map` at 320×480 and 390×844):** one height per page, the same pinned or not, with no oscillation.
  - 137.4 px at both sizes for the agent's 92-character proposal, with More and the wording mark; 184.2 px (320) and 160.8 px (390) with the whole question shown.
  - 117.2 px (320) and 93.8 px (390) for a question that fits.
  - B7b's top was about 209 px for a 140-character question at 320×480.
- **First paint:** More is never drawn for a question that fits; the top keeps one height from its first frame (`q-map`, `q-ready-story`, `q-names`).
- **S2's mechanism:** a long question written in while the sheet is scrolled.
  - Before the fix, the top grew 45.4 px: its third line, plus the 22 px More line arriving a moment later.
  - Now it grows 23.4 px: the third line alone (18 px × 1.3), which any longer question adds, as on `main`. More adds nothing.

**Before this preview:**
- On the preview of `82bed453` (code `7ccc12e9`), B7b's 17, B4's 44 and B4's 11 all passed. The new row failed at More (refuter R7): it wrote the question into the page outside React, at a size that did not change. It was rewritten in `ae7058ce` and then passed.
- On the preview of `fdcf2f4d` (code `71e5771e`), N3 failed once at 390 px (S2 below). Every other row passed.

**Renders:** 109 screenshots in the final run, in the session scratchpad. I looked at the walk's top at 320 (three lines, More, the wording mark), the moved-on line under Question 2, and the saved screen at 320×480 ("Thesis saved" on one line, the date under it).

### The review: one refuter, honesty and the phone together

One refuter reviewed `7ccc12e9`, with:
- its own snapshot;
- jsdom rows it planted;
- headless Edge on the preview.

It made 12 findings. The fixes are in `3aa1ce36`; S2's is in `fa5517d1`.

| # | Finding | Outcome |
|---|---|---|
| R1 | W-9: the line could outlive its answer. A superseded check finding turns question 1 partly with `nextQuestion` standing, so the open question never changes. | **Fixed:** drawn only while that question is answered. Row "review R1"; mutant R1. |
| R2 | W-2: a partly row whose part is held but stale reads "Not set yet" (row 2 on `q-stale-segment`, where the names are set; row 3 on `getStaleWhy`). | **The ruling's letter; a question (Q-C8-1).** |
| R3 | W-9: a row tapped while answered, then un-answered by Change and answered again, gives way. That follows the ruling's first sentence, and its second sentence reads otherwise. | **The ruling's letter; a question (Q-C8-2).** |
| R4 | W-10: More was drawn for a frame or two on mount, then removed (a 22 px jump). | **Fixed:** measured before the first paint (`useLayoutEffect`). Measured on the preview: see above. |
| R5 | W-2: at 320 px "Not set yet" cuts the question's words on row 4 (127 of 140 px). | **Note:** as for "Open" today (row 5 is cut the same way at 320). A row's state word is never cut. |
| R6 | W-9: the line comes in one render after the new question opens, so the panel's content moves down by its height. The head stays in view, with focus. | **Note.** |
| R7 | The new browser row failed: it wrote the question into the page outside React, at a size that did not change, so More was never measured. | **Fixed** (`ae7058ce`): More is checked on the agent's proposal as the server sends it. Product side: SUSPECTED low, no trigger found. |
| R8 | Two claims had no row: More only on overflow, and the mark only while Edit is drawn. | **Fixed:** two rows; mutants R8a (More unmeasured) and R8b. |
| R9 | More's accessible name did not contain "More". | **Fixed:** "More of the question" / "Less of the question". Mutant R9. |
| R10 | Default `eslint` showed two new items (an unused exported constant, an effect's dependencies). `lint:gate` passed either way. | **Fixed.** What remains under default `eslint` in these files was already on `main`. |
| R11 | W-8: the 10.5 px "OPTIONAL" tag. | **Fixed (the letter):** a 15 px "optional" line, framed saved screen only. Mutant R11. |
| R12 | W-7: the mark sits under Edit, not on its line. | **A reading** (above, 3), and a question (Q-C8-3). |

**Found after the review (mine):**
- **S1 (phone):** at 320 px the 15 px date squeezed "Thesis saved" onto two lines. **Fixed** in `3aa1ce36`: the framed saved header may wrap. Mutant S1.
- **S2 (phone, N3):** on the preview of `71e5771e`, B7b's N3 row failed once at 390 px. It asked for scroll position 43 and got 65, with one scroll event.
  - Cause: More then had its own line. When a long question was measured after the sheet had scrolled, that 22 px line arrived late, and Chromium's scroll anchoring moved the sheet once. It was not an oscillation, but the top's height followed the measure.
  - **Fixed** in `fa5517d1`: More sits at the end of the steps line, whose height it never changes. N3 is unedited and passed 4 times out of 4 afterwards. This change was made after the one review round, so it was not reviewed by the refuter; the battery, the browser rows and the measurements above cover it.

**What the refuter tried and could not break** (at `7ccc12e9`):
- the fences;
- N3 and the pinned height: the same height pinned and unpinned, 90 frames at 6 positions, no oscillation;
- More's 44 px box;
- no ResizeObserver loop;
- W-9 in both walks and in two columns: no wrong row for even one render; nothing moves after a failed step, after Back from the readiness check, or on a reread with the same states; with two answers in one step, the line names the question that was open;
- W-1, W-3 to W-6;
- no console errors.

### The checks

All checks ran on the frozen code head `fa5517d1`, after a fresh fetch (`main` still `360fc8d7`). The exit codes were read directly.

| Check | Result |
|---|---|
| Full suite | Linux (WSL `~/pd-ci-q2`), `flock /tmp/pd-suite.lock`, `TZ=UTC`, `--maxWorkers=8`: **exit 0**. 1,747 files (1,732 passed, 15 skipped); 41,258 tests: **41,037 passed, 0 failed**, 221 skipped (470 s). |
| `lint:gate` | **exit 0** (`--max-warnings 0`). |
| `test:rules` | **exit 0**: 48 files, 889 tests passed (Java 21, the emulators). |
| Minified build | `vite build` of `main` `360fc8d7` and of the head, in the same WSL tree: **main exit 0, head exit 0**. 125 files each; none is unpaired. |
| The pushed head | This report is docs only. `lint:gate` and the build were run again on the pushed head (see the PR). |
| PR 1 (the switch, #1138) | Its own checks at `a51d3ccd`: suite exit 0 (41,002 passed, 0 failed), `lint:gate` 0, `test:rules` 889, build 0. |

### The bundle diff, with reasons

`main` `360fc8d7` against the head `fa5517d1`, both built in the same WSL tree, with content hashes in names masked: **2 of 125 files differ.**

| File | Main → head (bytes) | Reason |
|---|---|---|
| `SharedResearchSheetBody-*.js` (the lazy Shared Research chunk) | 198,662 → 201,928 | **The rulings**: the frame, its parts, the saved screen and the questions' words. |
| its `.map` | 632,863 → 647,756 | The same. |

**Unchanged** (identical once hashes are masked):
- the 5 MB index chunk: its body is identical, with 654 exports of the same locals;
- `sharedResearchService`;
- every other chunk.

The entry chunk `index-R9EL0u_5.js` and the CSS `index-DXxojBT9.css` keep their file names, so Tailwind minted no new class.

### Fences

- Every change is inside the five questions' frame, or in words only the frame uses. Today's screens are byte-identical: the off golden (73 rows, 686 draws) passes unedited.
- No server change, flag, rule or index: nothing under `api/`, `src/config/`, `firestore.*` or `vercel.json` changed.
- Nothing under `src/components/CommandCenter/` or `src/components/Explore/` changed.
- The client decides no state, next question, readiness or label. W-9 opens the server's `nextQuestion`, and its line names a question the server marked answered.
- No §1 fenced file is edited and no fenced function is called.

### Questions for the founder (from this round)

- **Q-C8-1 (R2):** A partly row whose part is set but has gone stale reads "Not set yet". Examples: question 2 when the segment's source changed under chosen names, and question 3 when the why went stale. Keep it, or use a stale word such as "Needs a fresh look"? (Today's A15 does not draw a stale part as an answer.)
- **Q-C8-2 (R3):** A row tapped while answered, then un-answered with Change and answered again, gives way to the suggested question, because W-9's first sentence applies. Should it stay open instead, under the second sentence?
- **Q-C8-3 (reading 3):** The agent's wording mark sits on its own line under Edit, not on Edit's line. Is that the placement you want?
- **Q-C8-4 (reading 6):** More sits at the right end of the steps line ("10 of 10 steps left … More"), not under the question's text, so it never changes the pinned top's height. Is that the placement you want?
