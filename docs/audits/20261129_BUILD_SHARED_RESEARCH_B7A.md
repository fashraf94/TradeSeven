# Build report — Shared Research "Work an idea" B7a: the five questions (server, dark)

**Date:** Sun Nov 29, 2026 · **Builder:** Claude Code (Opus) · **Branch:** `claude/shared-research-b7a` · **Base:** `main` `424733fb` · **Spec of record:** `docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md` (committed byte-identical, SHA-256 `397366a1d61ebf5ebca8c4f7f1516298b6b9fb32eb2638cf57ca6d2340881123`).

| | Verdict |
|---|---|
| What ships | The server half of the five questions, **dark**: `SHARED_RESEARCH_QUESTIONS_MODE` is `'off'`. |
| With the switch off | **Nothing changes.** Every answer, prompt, search, shadow-log record, write and stored document of eight investigations and two reads equals a golden written by `main`'s own code, byte for byte (§9). |
| With the switch on | Every builder answer carries the five questions; own words get a claim check; the point against has its own step; every step stores a report; an own-words investigation can hold its question. Ledgers never change. |
| Live calls | Two, one per new schema, both compiled and answered ($0.021 in all). |
| Mutants | 36 defined (the prompt's twelve, ten more, and fourteen for the review's fixes), 36 killed, each on its own named row (§7). The fix round on the founder's rulings: 54 defined, 54 killed on the frozen code (§14). |
| Review | BUILD_RULES §2: an honesty lens and an integrity lens, then one refuter. 19 findings: 7 CONFIRMED and fixed, 7 CONFIRMED but following the spec's letter (founder questions), 3 REFUTED (§8). The fix round: one refuter over its diff — 3 fixed (one broke R-2's letter), 4 left as new founder questions Q-11 to Q-14 (§14). |
| Open questions | The founder ruled on Q-1 to Q-10 on Nov 29 (Amendment C §C7, R-1 to R-8); the six that change the code are built in the fix round, §14. Its refuter left four new ones, Q-11 to Q-14 (§14); none blocks the merge. |

---

## 1. For the Explore chat

With `SHARED_RESEARCH_QUESTIONS_MODE` **on**, Explore's read (`GET /api/forge/shared-research?list=explore`) answers, for an open **thesis builder** investigation:

- `parts: 5` — the five questions;
- `filled:` the count of questions **answered** (the thesis view's own `answered`, never a recount).

With the switch **off**, both are as today: `parts: 6` (the card's six parts) and `filled:` the count of parts set. A **ledger** investigation answers as today either way (`parts: 6`, `filled: null`). Explore prints both numbers as given; nothing under `src/components/Explore/` changed and its read fixture (`exploreReads.test.js`) passes unchanged.

One real example of each — the same open investigation of an Explore story, after its source check found a Source-backed fact (route harness, Nov 29):

```json
// the switch off
{ "sessionId": "feec4dcb-…", "question": "Which companies earn from accelerator orders?", "lastTurnAt": "2026-11-29T22:55:34.368Z",
  "filled": 0, "parts": 6, "stepsLeft": 9, "findingsCount": 2 }
// the switch on
{ "sessionId": "feec4dcb-…", "question": "Which companies earn from accelerator orders?", "lastTurnAt": "2026-11-29T22:55:34.368Z",
  "filled": 1, "parts": 5, "stepsLeft": 9, "findingsCount": 2 }
```

(`filled: 1` with the switch on: the check answered "Is it real?". No card part was set yet, so off it reads 0.)

---

## 2. For B7b

Every shape below is on **every builder answer** (`open`, `step` — completed, failed and replayed —, `card`, `adopt`, `close`, the `GET ?sessionId=` read) **only while the switch is on**. The client renders them as received and computes nothing (Amendment B §B7; N-4).

### 2.1 `thesis.questions`

An array of five, always in this order: `real`, `who`, `why`, `breaks`, `know`. Each entry is

```
{ id, n, state, missing, ...extra }
```

- `n` — 1 to 5, the question's place.
- `state` — `'open'` · `'partly'` · `'answered'`.
- `missing` — a list of `{ code }` (and `{ code, symbols }` for `reason_for`), from the closed list in §2.8. Empty when answered.
- `real` adds `check: { findingIds, lead } | null` — the claim check's current Source-backed findings (at most three) and the first of them; null unless `real` is answered.
- `know` adds `checkpoint: { kind: 'next_results', symbols } | null` — the next quarterly results of the names on the card; null until the names are set. **It carries no date** (N-14).

Real example — own words, the claim check answered, the names and the why set, no point against yet, wrong-if options and a time-frame suggestion waiting:

```json
[
  { "id": "real", "n": 1, "state": "answered", "missing": [], "check": { "findingIds": ["f_8231c9bf-…"], "lead": "f_8231c9bf-…" } },
  { "id": "who", "n": 2, "state": "answered", "missing": [] },
  { "id": "why", "n": 3, "state": "answered", "missing": [] },
  { "id": "breaks", "n": 4, "state": "partly", "missing": [{ "code": "point_against" }, { "code": "wrong_if" }] },
  { "id": "know", "n": 5, "state": "partly", "missing": [{ "code": "time_frame" }], "checkpoint": { "kind": "next_results", "symbols": ["NVDA"] } }
]
```

A fresh own-words investigation reads every question `open`: `real` missing `not_checked`, `who` missing `segment_or_names`, `why` missing `reasons`, `breaks` missing `point_against` and `wrong_if`, `know` missing `time_frame` with `checkpoint: null`.

### 2.2 `thesis.answered`

How many of the five are `answered` — counted from the questions, never from the part states (a card with a theme and a segment set reads `filled: 2`, `answered: 0`). Example above: `3`.

### 2.3 `thesis.nextQuestion`

The id the partner suggests next — **only a question the player can move now** (Amendment C §C7 R-1): the first question in order that is **not answered** and that **something on offer can move**:
- a research choice whose `question` (§2.4) is its id, or
- a free choice (`thesis.choices.free`) whose part maps to it — theme → `real`, segment and names → `who`, why → `why`, wrongIf → `breaks`, timeFrame → `know`.

A `clear` never counts, the theme's free choices never count, and a `direction` (question `null`) never counts. A `real` whose check has run (partly or answered) is skipped. `null` when nothing qualifies — all five answered, or the investigation is closed or out of steps with nothing to choose.

Real examples along one own-words run:
- fresh: `"real"` (the claim check is on offer);
- the claim check answered and the first map landed, no names yet: `"who"` — the map and its pick move it; `why` is open but nothing on offer can move it yet;
- the why proposal waiting for the player's confirm: `"why"`;
- the why confirmed, wrong-if options waiting: `"breaks"` (`find_against` and the wrong-if choices move it);
- all five answered: `null`.

Open the suggested question by itself (Amendment C §C4 item 3); it always has something to tap.

### 2.4 `thesis.choices.research[].question`

Each research choice gains `question`: the id its step works on — `verify_source` → `real`; `map_segments`, `find_names` → `who`; `build_why` → `why`; `find_against` → `breaks`; `strengthen` and `pick` → their part's question (theme → `real`, segment and names → `who`, why → `why`, wrongIf → `breaks`, timeFrame → `know`); `direction` → `null`. Real example (the card above):

```json
[
  { "goal": "find_against", "question": "breaks" },
  { "goal": "strengthen", "part": "segment", "question": "who" },
  { "goal": "strengthen", "part": "names", "question": "who" },
  { "goal": "strengthen", "part": "why", "question": "why" },
  { "goal": "pick", "part": "wrongIf", "question": "breaks" },
  { "goal": "pick", "part": "timeFrame", "question": "know" },
  { "goal": "direction", "question": null }
]
```

### 2.5 `session.question`

On the session view, present only when one is stored, whatever the switch (N-2: a stored frame field is shown wherever it is stored):

```json
{ "text": "Which companies earn from the glass inside AI data centers?", "by": "partner_proposed", "at": "2026-11-29T22:55:34.317Z" }
```

`by` is `'partner_proposed'` (the partner's one proposal, kept) or `'player_wrote'` (the player's edit). With none stored the key is absent: show the player's own words (`session.entry.observation`). On a story or a drop, show the record's question as today (`record.question`); the `question` action does not serve them.

### 2.6 An exchange's `report`

On a builder step's partner exchange (`session.exchanges[]`, `who: 'partner'`, `kind: 'step'`), present when stored — every step completed while the switch was on; never on a failed step; shown whatever the switch:

```
report: { question, added: { findings, sourceBacked, leadFindingId }, landed: [{ code, part? }] }
```

- `question` — the question the step worked on (its goal's, as in §2.4). A `direction` step's is the question of the shape it was asked in when something landed, else `null`.
- `added.findings` — how many findings the step appended; `added.sourceBacked` — how many of them are Source-backed; `added.leadFindingId` — the first Source-backed one's id, or `null`.
- `landed` — what the step actually put on the card, worked out from the card before and after in the step's own transaction (§2.8). Empty when nothing landed.

Real examples along one run:

```json
{ "question": "real",   "added": { "findings": 1, "sourceBacked": 1, "leadFindingId": "f_8231c9bf-…" }, "landed": [] }
{ "question": "who",    "added": { "findings": 0, "sourceBacked": 0, "leadFindingId": null }, "landed": [{ "code": "segment_map" }, { "code": "pick", "part": "segment" }] }
{ "question": "why",    "added": { "findings": 1, "sourceBacked": 1, "leadFindingId": "f_35aa2c04-…" }, "landed": [{ "code": "why_proposal" }, { "code": "wrong_if_options" }, { "code": "time_frame_suggestion" }, { "code": "pick", "part": "wrongIf" }] }
{ "question": "breaks", "added": { "findings": 1, "sourceBacked": 1, "leadFindingId": "f_eee4f386-…" }, "landed": [{ "code": "point_against" }, { "code": "wrong_if_options" }, { "code": "pick", "part": "wrongIf" }] }
```

"Added" is drawn from `added`; "Still open" from the question's `missing` (Amendment C §C4 item 5). The model writes none of it.

### 2.7 The `question` action

`POST /api/forge/shared-research` with `{ action: 'question', sessionId, mode, text? }`, on a thesis builder opened from **own words**, while it is **open** and the switch is **on**.

**Propose** — the partner's one proposal:

```json
// request
{ "action": "question", "sessionId": "16b18fca-…", "mode": "propose" }
// answer (200)
{ "session": { …, "question": { "text": "Which companies earn from the glass inside AI data centers?", "by": "partner_proposed", "at": "2026-11-29T22:55:34.317Z" } },
  "question": { "text": "Which companies earn from the glass inside AI data centers?", "by": "partner_proposed", "at": "2026-11-29T22:55:34.317Z" },
  "quota": { "investigationsToday": 1, "perDay": 3, "framingsToday": 1, "framingsPerDay": 10, "stepsToday": 0, "stepsPerDay": 30 } }
```

- At most one model call per session, ever. A second `propose` calls nothing and answers what is stored (the same question, or `null`).
- It counts as one framing (`framingsToday` + 1). At the player's daily framing limit or the app's ceiling it answers `200` with `"question": null`, no `error`, nothing counted and no call — and it may be asked again once under the limit.
- A failed call, or a proposal that fails a check (§4, N-11), answers `200` with `"question": null` and stores nothing: show the player's words.

**Set** — the player's edit, free, any number of times:

```json
// request
{ "action": "question", "sessionId": "16b18fca-…", "mode": "set", "text": "Which glass makers earn from AI data centers?" }
// answer (200)
{ "session": { … }, "question": { "text": "Which glass makers earn from AI data centers?", "by": "player_wrote", "at": "2026-11-29T22:55:34.319Z" }, "quota": { … } }
// 1 to 140 characters after cleaning; else (400)
{ "error": "invalid_working_question", "message": "A question is 1 to 140 characters." }
```

A proposal never replaces the player's edit (not even one made while the proposal's call ran).

**Refusals** (both modes; nothing is written): a story's or a drop's builder → `400 { error: 'invalid_intent', reason: 'entry' }`; a ledger → `400 { error: 'invalid_intent', reason: 'shape' }`; an ended investigation → `409 { error: 'session_not_open' }`; another player's or a missing session → `404 { error: 'session_not_found' }`; a bad `mode` or session id → `400 { error: 'invalid_request' }`. With the switch **off** the action does not exist: it answers exactly as an unknown action (`400 { error: 'invalid_request' }`).

### 2.8 The closed lists

**`missing` codes** (`QUESTION_MISSING`, `src/constants/sharedResearch.js`):

| Question | Code | Means |
|---|---|---|
| real | `not_checked` | No claim check has completed. |
| real | `no_source_found` | The check completed and recorded no current Source-backed fact. |
| who | `segment_or_names` | Neither a segment nor the names are chosen yet. |
| who | `names` | The segment is chosen (or skipped), or the set names went stale: the names are what is missing. |
| who | `no_listed_company` | The names stopped at the dead end: no listed company has a sourced connection. |
| who | `segment_stale` | The names hold, but the chosen segment went stale (a finding behind it was corrected) — it blocks the save until re-chosen or changed (§C7 R-4). |
| why | `reasons` | No why yet — or a set why went stale because a reason no longer holds (every name still has another). |
| why | `reason_for` + `symbols` | These names have no Source-backed reason (an incomplete proposal, or a stale set why). |
| why | `confirm_why` | A complete why proposal waits for the player's confirm (§C7 R-4). |
| breaks | `point_against` | The set why has no current point against. |
| breaks | `wrong_if` | The wrong-if is not set. |
| know | `time_frame` | The time frame is not set. |

**No `partly` (and no `open`) question ever reads `missing: []`**, and an `answered` one always does (§C7 R-4; swept across the fixtures). Real example — a why proposal waiting:

```json
{ "id": "why", "n": 3, "state": "partly", "missing": [{ "code": "confirm_why" }] }
```

**`landed` codes** (`STEP_LANDED`):

| Code | Means |
|---|---|
| `theme_suggestion` | A theme suggestion now waits on the card. |
| `segment_map` | A new segment map. |
| `why_proposal` | A why proposal with a Source-backed reason for every name. |
| `why_proposal_incomplete` | A why proposal missing a Source-backed reason for at least one name. |
| `point_against` | A point against landed on the set why (find_against). |
| `wrong_if_options` | New wrong-if options. |
| `time_frame_suggestion` | A new time-frame suggestion (an asked time-frame pick reports as the pick instead). |
| `pick` + `part` | The partner's pick for that part. |

Only what changed on the card is reported: the same map proposed again, or a pick removed, is not "landed".

### 2.9 The `find_against` offer

`find_against` is offered (switch on) when the **names and the why are set** and the **why has no point against that still stands**, placed after `build_why`'s place and before the `strengthen` choices; on a story or a drop, once its source check has run. It is a step (one search, one model turn, counted like any step). It may land a point against, wrong-if options and a wrong-if pick — the options only while the wrong-if is not set. A point against lands only when at least one finding it cites is **Source-backed** — never the player's own observation (§C7 R-3; the same holds for the point against inside a why proposal). When no point against reached the card, the step's reply is the server's one line, **"No point against could go on the card this step."** — followed by **"The card shows what else this step proposes."** when other proposals landed — the card keeps no point against, and the step stays on offer. A landed point against is the partner's evidence: the player can neither confirm nor remove it (a confirm and the player's `set` both keep it while it stands), and nothing else on the why moves.

**A point against that no longer stands is absent everywhere** (§C7 R-2): once a finding it cites is corrected, `thesis.parts.why.against` reads `null`, the why still holds (it is not stale and never blocks the save), `breaks` names `point_against`, `find_against` is offered again, and a save writes the saved card's `why.against` as `null`. **A changed why keeps its point against** (§C7 R-6): clearing the why by itself keeps a point against that still stands — `thesis.parts.why` then reads `state: 'unset'` with its `against` — and the next confirmed why carries it (unless the confirmed proposal brings a point against of its own, which comes first, N-10); a change of the names (or the segment) drops it with the why. While the why is unset, the kept point against does not count for `breaks` — draw it under answer 4 only once a why is set. A waiting proposal's point against that no longer stands reads `null` in `thesis.parts.why.proposal.against` too, and nothing of a point against that no longer stands is carried into a save.

Own words also get the **claim check** (switch on): `verify_source` is offered first, **beside** every goal offered today — it gates nothing — and **stays on offer while `real` is not answered** (§C7 R-5): a check that found no Source-backed fact leaves it on offer (real example: `real` partly with `no_source_found`, research `["verify_source", "map_segments", "direction"]`, `nextQuestion: "who"` — it is never suggested once one has run). `real` reads the current Source-backed findings of every completed check. A typed direction is never asked as the claim check (it is asked as the next other goal, as today). A story or a drop keeps today's gate (the check first, alone; once it has run it is never offered again).

---

## 3. The base and the preamble

- `git fetch origin main` first (BUILD_RULES §3): `origin/main` = `424733fb6e3753ed52b571b9d956dfae02e5568b`. The session's worktree branch `claude/shared-research-b7a-7caad0` was cut there, clean; it is pushed as `claude/shared-research-b7a`.
- **The facts the prompt asked me to confirm — each VERIFIED at `424733fb`, read in this session:**

| # | Fact | Where |
|---|---|---|
| 1 | `verify_source` is offered only when the entry is an item or a drop, and then as the only research goal until one has completed | `api/_utils/sharedResearch/thesis.js:245-246` (`verifiedOf` `:119-121`) |
| 2 | The why's point against is optional, comes only inside a why proposal (`build_why`, `strengthen:why`), and is kept only while every finding behind it is current | `thesisSchema.js:142`, `:151`, `:403-411`; `thesis.js:410-411` (`againstNow`), used at the confirm `:535`; a set why whose point against's finding changes is stale, `:172` |
| 3 | A cleared why loses its point against | `thesis.js:363` |
| 4 | A partner step exchange stores its `findingIds`; `sessionViewOf` does not expose them | route `api/forge/shared-research.js:843`; `session.js:98` (written), `:371-380` (the view copies only who, kind, text, at, stepId, intent, target, goal, part, card) |
| 5 | `READY_PARTS` is names, why, wrongIf, timeFrame | `thesis.js:179` |
| 6 | `SAVED_CARD_SCHEMA_VERSION` is 1, and `savedCardOf` is the card's one writer | `thesis.js:48`, `:698`; its only call `store.js:934` |
| 7 | `exploreOpenOf` answers `parts: THESIS_PARTS.length` | `explore.js:130` |
| 8 | `runTurn` has a `frame` kind on the small model; `beginFraming` counts a framing against the player's day and the app's ceiling | `modelTurn.js:29` (`frame: 'claude-haiku-5-5'`), `:83`; `store.js:369` (429 `framing_limit`), `:371` (503 `budget_paused`), `:375-377` (both counted) |
| 9 | `THESIS_BUILDER_RULES` is pinned byte for byte to the rulebook's §6 | `stepPrompt.js:210`; `prompt.builder.test.js:33-34` |

- **Baselines at `424733fb`** (Windows, the parent install, `TZ=UTC`): every Shared Research test file — the 34 under `api/_utils/sharedResearch/`, the 9 route suites `api/forge/shared-research*.test.js`, `src/constants/sharedResearch.test.js` and `src/config/sharedResearchFlags.test.js` — and Explore's read fixture (`src/components/Explore/__fixtures__/exploreReads.test.js`, the one Explore suite that composes its read with `exploreItemsOf` → `exploreOpenOf`): **46 files, 1,189 rows, 0 failing**. The two route suites that call Explore's read (`shared-research.b6a.route.test.js`, `shared-research.b6c.route.test.js`) are among the nine. Per-file counts: §9.
- **No new index and no new rule.** Every new read is a document by id inside a transaction (the session, its record, the two quota documents); the new writes go to `sharedResearchSessions/{id}` (server-written, as today) and the quota documents. No query, no rule, no provider was added.

## 4. The rulings, as built

Lines below cite the frozen code head `650b86bf` (§3's cite the base).

| Ruling | Built | Rows |
|---|---|---|
| **N-1** the switch | `src/config/sharedResearchFlags.js:112-137` (`'off'`, walked states, docstring with runway and rollback); `gate.js:98` `sharedResearchQuestionsMode()` (call time; any other value or a throw → `'off'`); the route reads it once per request, after the gate (`api/forge/shared-research.js:1027`) | `gate.questions.test.js` (12); the pin `sharedResearchFlags.test.js` (+4); noted in `flagPinGuard.test.js`'s dark-by-design block |
| **N-2** off changes nothing | every frame branch keys on `ctx.frame === true`; the route refuses `find_against` (`:738`) and `question` (`:960`) exactly as an unknown goal and action while off | `shared-research.questionsOff.golden.test.js` (golden written on `main`, §9); unit rows "off (or a context built without it)" |
| **N-3** every builder session, no stamp; a ledger never changes | the frame reads the switch, never a session field | golden row "N-3, the switch 'on'": the three ledgers answer, prompt, search, log, write and store as the golden's; route row "K-3 … off, then on, then off" on one session |
| **N-4** a view of the card, one pure function | `api/_utils/sharedResearch/questions.js` `questionsOf` (`:114`), `frameOf` (`:185`); `thesis.js:788` adds it only while on | `questions.test.js`; route "N-4: while on, every builder answer carries the view" |
| **N-5** the save rule does not change | `readinessOf`, `READY_PARTS`, `saveIssueOf`, the save: untouched | `questions.test.js` "N-5" (five cards, on and off); mutant M12 |
| **N-6** own words get a claim check | `thesis.js:263` `offeredGoalsOf` (first, beside, until one completes); it gates nothing — a typed direction is never asked as it (`thesis.js:293` `steeringGoalsOf`, used by the route's admission `shared-research.js:759`; review F3); the goal line `stepPrompt.js:309` (K-6) | `questions.test.js` "N-6", "direction is never asked as own words' claim check"; route "N-6" and the direction row; `investigationQuestion.test.js` "the claim check's goal line" |
| **N-7** `find_against` | its offer `thesis.js:287` (no point against that still stands — review F2b); its shape, schema and rules `thesisSchema.js:154`, `:438`, `:558`; the goal line `stepPrompt.js:321`; its search focus `shared-research.js:722` | `thesisSchema.findAgainst.test.js` (24); route "N-7 to N-9" |
| **N-8** a step still sets no part | `thesis.js:659`: the point against lands alone — never the why's state field, `by`, shared reason or reasons; it replaces only a point against that no longer stands, which repairs the why (§B3); no card op confirms or removes it (`thesis.js:575`: a confirm and the player's `set` keep it — review F1) | `questions.test.js` "N-8", "offered when the stored point against no longer stands"; route row (the why set by the player, its `by` kept); mutants M5, M22, M24 |
| **N-9** a point against needs a current finding | `thesisSchema.js:438-450` (rule 2: `no_finding` / `invalid_source`; rule 3 on its line); the reply replaced by the server's line `thesisSchema.js:579-581` (true in every case — review H6); the step stays on offer | `thesisSchema.findAgainst.test.js`; route "an unsourced one is dropped" |
| **N-10** a confirm never loses a point against | `thesis.js:575`: the card's own point against is kept while every finding behind it is current — on a confirm and, after review F1, on the player's `set` too | `questions.test.js` "N-10" (the three cases, a stale proposal's, and the `set`); route "N-10 at the route" |
| **N-11** the investigation's question | `investigationQuestion.js:52` `proposedQuestionOf` (N-11's checks, plus the prompt's own "never a price, a forecast or a recommendation" and no sentence of the player's words handed back — review H11), `playerQuestionOf`, `QUESTION_SCHEMA`; `store.js:1035` `beginQuestionProposal`, `:1061` `recordQuestion`; the route `handleQuestion` `shared-research.js:959`; the prompt `stepPrompt.js` `buildQuestionSystemPrompt`; the view `session.js:397`; the prompt line `stepPrompt.js:380` | `investigationQuestion.test.js` (33); route "N-11, N-12" (18 rows) |
| **N-12** one framing; at most one call | `store.js:1035-1056`: the attempt marked and one framing counted in one transaction; at either limit nothing counted, no call, no error | route rows "propose …", "a second propose calls nothing …", "at the player's day / the app's ceiling" |
| **N-13** the step report, built by code | `questions.js:136` `landedOf`, `:169` `stepReportOf`; computed inside `recordStep`'s transaction (`store.js:623`), only while on (`shared-research.js:873`); shown by `session.js:383` | `questions.test.js` "N-13"; route "N-13" (5 rows) |
| **N-14** the checkpoint computed, no date | `questions.js` `know` reader: `{ kind: 'next_results', symbols }` | `questions.test.js` "know" |
| **N-15** nothing says "measured against" | nothing added that names a yardstick | — |
| **N-16** the saved card does not change | `savedCardOf`, schema 1, the same keys; nothing under `api/_utils/practiceField/` touched | route find_against row checks `thesisCard.schemaVersion` 1 and that it carries the point against's findings |
| **C2** | `questions.js` readers, one per question (`who` is not answered under a stale chosen segment — review H2); `src/constants/sharedResearch.js:166-201` (`THESIS_QUESTIONS`, `QUESTION_STATES`, `GOAL_QUESTION`, `PART_QUESTION`, `QUESTION_MISSING`, `STEP_LANDED`) | `questions.test.js` (each question in each state; every code; `answered`; `nextQuestion` on an own-words run and a story run; an older session) |
| **C3** Explore's read | `explore.js:129-139`; threaded through `store.js` `readExploreInvestigations` and the route's `GET ?list=explore` | route "C3, K-11"; Explore's fixture unchanged |

**The fences, held:** the ledger, the saved card and its version, `READY_PARTS`, the card operations, the save, what `card` / `adopt` / `close` accept, `modelTurn.js` (ids, thinking, prices), the rulebook, `THESIS_BUILDER_RULES` and `buildBuildSystemPrompt`'s output (pinned by `thesisSchema.findAgainst.test.js` "the builder system prompt and the rulebook constant are untouched") — none edited. Nothing under `api/_utils/practiceField/`, `src/components/` or `api/_utils/explore/` changed.

**Existing test files edited** (each where it enumerates the goals, the shapes or the flags, or — one — a call-site census):
- `api/_utils/sharedResearch/thesisSchema.test.js` — `KEYS` and `COMPILED` gain `find_against` (its size as it compiled live).
- `api/_utils/sharedResearch/thesisSchema.recorded.test.js` — B3's recorded-probe enumeration leaves out `find_against` (recorded by B7a's own probe; `thesisSchema.recorded.b7a.test.js`).
- `src/config/sharedResearchFlags.test.js` — the switch's four pin rows.
- `src/config/flagPinGuard.test.js` — the switch noted in the dark-by-design block (a comment).
- `api/forge/shared-research.universeCallSites.test.js` — the route's `cardCtxIn` call count 2 → 3 (the report's context). **Not a goal, shape or flag enumeration:** a census of call sites, which must move with a new call; the new call names the session's universe and passes the file's own miss scan.
- `api/_utils/compositionProtectedStoresAllowlist.json` (a data file, not a test) — the full suite's deny-by-default write scan named the question's three new write sites; each is listed at its site count with its human-review note (`_notes_shared_research_b7a`). **Not a goal, shape or flag enumeration** either: the scan's own rule is that a new writer is listed, reviewed, in the same PR.

## 5. The probes

One live call per new schema, as the prompt allowed, and no other (`scripts/sharedResearch/probeB7a.mjs`; the key loaded into the probe process only by `node --env-file`, never printed or copied; the records hold the response, usage and cost — never the key, never a header; `thesisSchema.recorded.b7a.test.js` checks for neither).

| Schema | Model | Result | Usage | Cost |
|---|---|---|---|---|
| `find_against` (`BUILD_SCHEMAS.find_against`: 6 objects, 5 arrays, 23 properties, 7 unions) | `claude-sonnet-5-5` | **compiled and answered** (`end_turn`, 1 attempt, 7.5 s): a point against citing three of its own retrieved findings, three wrong-if options, a pick | 6,289 in / 850 out | $0.021078 |
| the question proposal (`QUESTION_SCHEMA`) | `claude-haiku-5-5` | **compiled and answered** (`end_turn`, 1 attempt, 2.1 s): "How does Corning's glass technology factor into the infrastructure needs of AI data centers?" — kept by every N-11 check | 447 in / 36 out | $0.000063 |

The recordings are `test/fixtures/sharedResearch/b7a.find_against.recorded.json`, `b7a.question.recorded.json` and the ledger `b7a.probes.ledger.json` (2 calls, $0.021141). Replayed through the validator, the recorded point against lands on the why and nothing else on the why moves; the recorded question is kept.

## 6. The tests

New files (one per concern; existing files edited only as §4 lists):

| File | Rows |
|---|---|
| `api/_utils/sharedResearch/questions.test.js` | 69 |
| `api/forge/shared-research.questions.route.test.js` | 33 |
| `api/_utils/sharedResearch/investigationQuestion.test.js` | 33 |
| `api/_utils/sharedResearch/thesisSchema.findAgainst.test.js` | 24 |
| `api/_utils/sharedResearch/gate.questions.test.js` | 12 |
| `api/_utils/sharedResearch/thesisSchema.recorded.b7a.test.js` | 7 |
| `api/forge/shared-research.questionsOff.golden.test.js` | 4 |

## 7. The mutants

36 mutants, each applied alone to a `git archive` snapshot, each judged by the exit code **and** by its own named rows failing (a control run first and a clean run after; both green). Three runs:
1. On the build (`a9eb87e1` plus its race row): M1–M21. 20 killed on every named row; M5 and M17 were killed by their unit rows but each missed a route row that could not see them (the route's why was set by a confirm, so a `by` written as `partner_suggested_confirmed` looked the same; the route's "never suggested again" claim had other questions open). The M5 route row now sets the why by the player; the M17 route row is named for what it proves. Re-run: both killed on every named row.
2. On the review round's code (`650b86bf`), all 36 re-cut (three anchors moved: M4, M7, M19) plus M22–M35 for the fixes: **36 of 36 killed on every named row**, control 163 rows green, after-run green.

| # | Mutant (the prompt's twelve first) | Killed by |
|---|---|---|
| M1 | the mode read at module scope | route "the same session reads off, then on, then off" |
| M2 | a frame field present with the switch off | unit "off (or a context built without it)"; golden "the switch 'off'" |
| M3 | `verify_source` gating an own-words session | unit "on: verify_source first …"; route "offered beside today's goals …" |
| M4 | `find_against` offered before the why is set | unit "not while the why is unset …" |
| M5 | `find_against` setting the why's `by` | unit "a sourced one lands on the set why …"; route "… nothing else on the why moves …" |
| M6 | an unsourced point against landing | `thesisSchema.findAgainst` "N-9 …"; route "an unsourced one is dropped …" |
| M7 | a confirm dropping a current point against | unit "it has none and the card's is current"; route "N-10 at the route" |
| M8 | a second proposal call for one session | route "a second propose calls nothing …" |
| M9a | a proposal kept without a question mark | "no question mark → dropped" |
| M9b | a proposal kept with a number the player did not write | "a number the player did not write → dropped"; route "a dropped proposal stores nothing" |
| M10 | the report's lead taken from a finding that is not Source-backed | unit "… never an unverified one" |
| M11 | `answered` counted from part states | unit "answered counts the questions answered — never the part states" |
| M12 | `readinessOf` reading the questions | unit "N-5 … ready, no point against, the claim check open"; "a ready card with the claim check open …" |
| M13 | Explore's `parts` not five while on | route "C3, K-11" |
| M14 | `find_against` reaching the offer check with the switch off | golden "the switch 'off'"; route "off: a find_against step is refused exactly as an unknown goal …" |
| M15 | the `question` action open with the switch off | golden; route "off: the action answers exactly as an unknown action does …" |
| M16 | a report stored with the switch off | golden; route "… with the switch off a completed step stores none" |
| M17 | a `real` whose check has run suggested again | unit "a real whose check has run is never suggested again" |
| M18 | the own-words claim check offered with the switch off | unit "off: never offered on own words"; golden |
| M19 | the point against landing on a why that already has one | unit "a why that already has one keeps its own" |
| M20 | a names change in flight not dropping it | unit "a names change in flight drops it" |
| M21 | a proposal replacing the player's own edit | route "a proposal never replaces the player's edit made while its call ran" |
| M22 | F1: the player's `set` drops the partner's point against | unit "the player's `set` (keeping reasons) keeps the card's too" |
| M23 | F2b: the offer reads the stored point against | unit "offered when the stored point against no longer stands …" |
| M24 | F2b: the landing never replaces a stale point against | the same row |
| M25 | F2b: the validator drops any stored point against | `thesisSchema.findAgainst` "a point against already standing is kept; a stale one … may be replaced" |
| M26 | F2b: the why names `reasons` when only the point against changed | unit "partly: the set why is stale …" |
| M27 | F3: a direction step asked as own words' claim check | unit "direction is never asked as own words' claim check"; route "a step that lands nothing, and a direction step" |
| M28 | F4: the question's agent read can fail after the count | route "an unreadable agent document after the attempt is counted …" |
| M29 | H2: `who` answered under a stale segment | unit "the names hold but the chosen segment went stale …" |
| M30 | H6: the line ignores what else landed | `thesisSchema.findAgainst` "the point against dropped but options landed …" |
| M31 | H7: find_against options land on a set wrong-if | `thesisSchema.findAgainst` "on a card whose wrong-if is set its options are not landed" |
| M32 | H11: advice asked as a question kept | "advice asked as a question" |
| M33 | H11: the builder's wording kept | "praise, the builder's own wording" |
| M34 | H11: a named price kept | "a price named"; "a share-price move asked as a question" |
| M35 | H11: one sentence of the player's words kept | "one sentence of a longer observation handed back …" |

## 8. The review (BUILD_RULES §2)

The branch is past the threshold (32 files; most of its 22,780 added lines are the golden fixture). Two lenses, each a separate agent on its own `git archive` snapshot of `f5dc112c`, read-only on git and on this worktree, with scratch tests in its snapshot to prove each finding; then one refuter on a third snapshot, told to refute every finding with a concrete repro. One round. The fixes landed in `650b86bf`; the mutants above cover each.

| # | Lens | Finding | Refuter | Disposition |
|---|---|---|---|---|
| F1 = H10 | both | A hand-made `card set why {keep}` on a set why with a revised proposal dropped find_against's point against (K-8 kept it on `confirm` only) — against N-8 "the player can neither confirm nor remove it" | CONFIRMED (low) | **Fixed**: the `set` keeps it too (`thesis.js:575`). The refuter adds that a *Change* of the whole why (clear, then confirm the kept revision) also drops it — the preamble's fact 3, a cleared why loses its point against: Q-6. |
| F2b = H1 | both | A point against whose finding was later superseded: `breaks` said it was missing, but the offer, the landing and the validator read the stored one, so find_against could never repair it; the `why` row named `reasons` though every reason held | CONFIRMED (medium) | **Fixed**: one reading everywhere — a point against with a non-current finding is no point against (rule 2). find_against is offered, may replace it, and so repairs the why (§B3: "until … a step repairs it"); the why row names nothing missing when only the point against changed. |
| F2a | integrity | That stale point against makes the player's set why stale and blocks the save | CONFIRMED, spec letter | Not changed (readiness is fenced, N-5): **Q-2**. B7a's offer above gives a one-step repair. |
| F3 = H9 | both | With the switch on, a typed direction on unchecked own words was asked as the claim check (turnShapeOf takes the first goal on offer), so it could never land a map — against N-6 "gates nothing" and C4 item 11 | CONFIRMED (medium) | **Fixed**: a direction step is asked from the goals on offer minus own words' claim check (`steeringGoalsOf`). This was my own Q-1 before the review; Amendment C's N-6 wins over B's turnShapeOf letter where they meet. |
| F4 | integrity | The question's agent read ran after the framing was counted and the attempt marked, outside any try: a throw meant a counted framing, no call, no log, and no proposal ever | CONFIRMED (low) | **Fixed**: the read cannot fail the proposal; the prompt's fallback name is used. |
| F5 = H5 | both | A point against citing only an inference, the player's own words or an uncited new finding lands (rule 2 asks only a current finding) and can answer `breaks` | CONFIRMED, spec letter | Not changed: **Q-3** (build_why's rule is the same and predates B7a). |
| H2 | honesty | `who` read answered with the chosen segment stale, so all five could read answered over a save that refuses | CONFIRMED | **Fixed**: `who` is partly while the chosen segment stands stale (no code fits: Q-4). |
| H3 | honesty | C2's "first open" makes `nextQuestion` "why" when no names exist yet, though nothing on offer can move it | CONFIRMED, spec letter | **Q-1** (the one most likely to touch B7b's C4.3). |
| H4 | honesty | After the claim check's finding is corrected, `real` reads partly / `no_source_found` for good | CONFIRMED, spec letter | **Q-5**. |
| H6 | honesty | "No sourced point against turned up" was false when a sourced one was dropped for its wording, and said nothing of options that landed | CONFIRMED (low) | **Fixed**: "No point against could go on the card this step." — plus "The card shows what else this step proposes." when something else landed. |
| H7 | honesty | find_against's options land on a card whose wrong-if is set | REFUTED (overstated: options beside a set wrong-if are existing design, and a Change offers them) | Changed anyway, narrowly: find_against's own goal line says to leave them empty there, and the validator now holds it to that (`wrong_if_set`); strengthen:wrongIf is untouched. Reversible on the founder's word: **Q-9**. |
| H8 | honesty | A direction step's report question comes from its shape, not from what landed | REFUTED (every step reports its own question; N-13's letter) | No change. |
| H11 | honesty | Kept proposals could ask "Should I buy …?", name a price move, or hand back one sentence of the player's words | CONFIRMED | **Fixed** (stricter only: "kept only if" still holds): the builder's wording rules, no price named, no advice asked as a question, no sentence of the player's words. A game symbol in a proposal still passes (Q-8). |
| H12 | honesty | The dead end changes `names.blocked` but `landed` is empty | REFUTED (the dead end is no offer; `who.missing` names `no_listed_company`) | No change. |
| H13 | honesty | Stale offers still count as partly | CONFIRMED, spec letter | **Q-10** (the card's own free choices offer the same). |
| H14 | honesty | `real` reads answered on any Source-backed finding the check recorded, related or not | CONFIRMED, spec letter | **Q-10**. |

What the reviewers found sound (summarised): every new transaction reads before it writes and refuses before writing; a replayed step stores no second report; the counts follow beginFraming's rule, at most one call per session, a `set` during a propose wins; with the switch off both new requests answer as unknown ones with nothing read or written and no key moves in any written object; the fences hold; both new schemas are closed with every key required.

## 9. The checks

All on the frozen code head `650b86bf` (`main` unchanged at `424733fb` when re-fetched before the final runs), exit codes read from files, never from a pipe.

| Check | Where | Result |
|---|---|---|
| **N-2, the switch-off differential** | `api/forge/shared-research.questionsOff.golden.test.js` against `api/forge/__fixtures__/questionsOff.main.json`, the golden its first row wrote on `main` `424733fb` before any B7a code (commit `00a74b2e`) | **Byte-identical**: the switch `'off'`, and a flags mock without the switch, each equal the golden byte for byte — 68 answers of eight investigations and two reads (three ledgers; own words through every builder request, B7a's two new requests included; own words closed; a story, a drop and an Explore story as builders; the open list and Explore's read), 18 model calls (system, user, schema), 16 searches, 18 shadow records, 148 writes and the 31 stored documents at the end. With the switch `'on'`, the three ledgers answer, prompt, search, log, write and store exactly as the golden's, except B7a's own `question` request on a ledger, now its own refusal (`invalid_intent`), which writes nothing. |
| The ledger differentials, re-run | `shared-research.universeOff.golden.test.js` (Build 3b's golden), `shared-research.b6a.ftParity.test.js` | Pass, unchanged. |
| Targeted (Windows, parent install, `TZ=UTC`) | the 46 baseline files + the 7 new files + `flagPinGuard.test.js` | 54 files, every row passing; every pre-existing file's count unchanged but `sharedResearchFlags.test.js` (14 → 18, the pin rows). |
| **Full suite** (Linux, WSL `~/pd-ci-b7a`, `TZ=UTC`, `--maxWorkers=8`, under `flock /tmp/pd-suite.lock`, Node 20.20.2) | `650b86bf` | **exit 0** — 1,739 files, 40,864 rows: 40,661 passed, **0 failed**, 203 skipped |
| `lint:gate` | WSL, `650b86bf` | exit 0 |
| `test:rules` | WSL (Temurin 21, the Firestore emulator) | exit 0 — 48 files, 889 rows passed |
| Minified build (`vite build`) | WSL, `650b86bf` and `main` `424733fb`, same worktree | both exit 0; §10 |

The interim full suite on `2cd7fc37` found one failure, the protected-store write scan (`api/_utils/compositionProtectedStores.scan.test.js`), which named the question's three new write sites; they were listed for review in `6e7bdd6a` (§4). That run: 1,739 files, 40,851 rows, 40,647 passed, 1 failed, 203 skipped.

## 10. The bundle diff

`vite build` of `main` `424733fb` and of `650b86bf`, compared raw (source maps aside): **0 of 125 files differ** — the app the browser loads is byte-identical, hashes included. Two source maps differ, each only in `sourcesContent` for one of the two client-shared modules whose text changed (same sources list, same mappings): `assets/CommandCenterHub-*.js.map` (`src/config/sharedResearchFlags.js`: the new switch, unread by the client and folded away) and `assets/sharedResearch-*.js.map` (`src/constants/sharedResearch.js`: the five questions' vocabulary and `find_against`, unread by the client). Total dist bytes 38,074,666 → 38,079,458, all of it map text.

## 11. Found outside the task (reported, not fixed)

1. **A stale map entry can be chosen as the segment.** `applyCardOp`'s segment `set` takes any label on the map without checking its findings are current (only the `confirm` of a pick checks), so a stale segment can be set directly (`thesis.js`, the segment branch; the refuter's probe). Predates B7a.
2. **The player's `set` on an already-set why, with the switch off, still drops a confirmed point against.** `applyCardOp` accepts `set why {keep}` whatever the why's state (`freeChoicesOf` offers it only on an unset why). B7a keeps the point against while the switch is on (F1); off, main's behaviour is kept (N-2).
3. **`forbiddenIn` reads advice in the statement's order only** ("I should buy", not "Should I buy …?"), and `price_forecast` needs a "$" and a digit. B7a's question proposal adds its own checks (H11); B1's shared rule is unchanged.

## 12. Questions for the founder

**Ruled Nov 29** (Amendment C §C7, R-1 to R-8): Q-1 → R-1, Q-2 → R-2, Q-3 → R-3, Q-4 → R-4, Q-5 → R-5, Q-6 → R-6, built in §14; Q-7 to Q-10 stand as built (R-7); the deviations are accepted (R-8). The questions as they were put:

- **Q-1 — `nextQuestion` can suggest "why" before any names exist** (review H3). C2: the first open question in order. Once the first map lands, "Who earns from it?" is partly and "Why would it pay off?" is open, so the partner suggests "why" — but nothing on offer can move it until names are set. C4.3 opens the suggested question by itself, so B7b would open an empty panel. Option: suggest the first open question some offered step or free choice can move.
- **Q-2 — a point against whose finding is later corrected makes the player's set why stale and blocks the save** (F2a). Amendment B §B3's stale rule counts every finding behind a set part; rule 2 and N-10 treat a non-current point against as absent. B7a keeps readiness as it is (N-5) and now offers `find_against` to replace it, a one-step repair. Option: the why's staleness ignores its point against (a readiness change, so a ruling).
- **Q-3 — what makes a point against "sourced"** (F5/H5). Rule 2 asks for a current finding, so one resting only on an inference or on the player's own words lands and can answer "What could break it?" (build_why's rule is the same and predates B7a). Option: require at least one Source-backed finding, and never the player's own observation.
- **Q-4 — three `partly` states with nothing in the closed `missing` list**: a complete why proposal waiting for the confirm; a why stale only because its point against's finding changed; names holding under a stale chosen segment. Each reads `missing: []`. Option: add codes (for example `confirm_why`, `segment_stale`).
- **Q-5 — "Is it real?" after its finding is corrected** (H4): `partly` / `no_source_found` for good, and the claim check is not offered again (N-6: "until one has completed").
- **Q-6 — a *Change* of the why drops the point against with it** (the refuter, after F1). A cleared why loses its point against (the preamble's fact 3); a confirm afterwards has no card why to keep it from. So the player can remove the partner's evidence by changing the whole why.
- **Q-7 — at a framing limit the proposal is not marked as attempted**: no call was made, so a later `propose` under the limit may still make the session's one call. The letter ("mark the attempt and count one framing … at either limit, no question") reads either way.
- **Q-8 — a game symbol in a proposed question passes** (H11): "Does NVDA earn …?" is kept, though the prompt says to write no symbol (the check is the stray-ticker scan). Spelled-out numbers are not read as numbers (the repo-wide rule).
- **Q-9 — find_against's wrong-if options on a card whose wrong-if is set are withheld** (H7, refuted as overstated): its goal line asks for none there and the validator holds it to that; `strengthen:wrongIf` still revises the options of a set wrong-if. Keep, or match strengthen.
- **Q-10 — smaller letter cases**: stale offers (options, a map, a names pick) count a question as partly, as the card's own free choices offer them (H13); "Is it real?" reads answered on any Source-backed finding the claim check recorded, related or not (H14); the proposal's shadow-log record names the baseline method, though its prompt holds no method text (`modelCallRecord` requires one).

## 13. The PR description

> ## Shared Research B7a — the five questions (server, dark)
>
> Spec of record: `docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md` (Amendment C, committed byte-identical). Build report: `docs/audits/20261129_BUILD_SHARED_RESEARCH_B7A.md` — its §1 is for the Explore chat, its §2 is what B7b is written from.
>
> **Dark: `SHARED_RESEARCH_QUESTIONS_MODE` is `'off'` (`src/config/sharedResearchFlags.js:137`). Nothing changes for anyone when this merges.** The screen is B7b; the switch is the founder's own one-line PR after B7b and the phone walk.
>
> ### What it adds (all behind the switch)
> - **K-1** the switch, read at call time by `sharedResearchQuestionsMode()` (`api/_utils/sharedResearch/gate.js:98`), once per request by the route (`api/forge/shared-research.js:1027`) and handed to every card context (K-3: `thesis.js:111` `cardContextOf({ frame })`).
> - **K-2** the vocabulary (`src/constants/sharedResearch.js:166-201`); `BUILD_GOALS` gains `find_against`, last.
> - **K-4** the five-question view, one pure function (`api/_utils/sharedResearch/questions.js`), on every builder answer: `thesis.questions`, `answered`, `nextQuestion`, each research choice's `question` (`thesis.js:788`).
> - **K-5/K-6** own words get a claim check, offered first and gating nothing (`thesis.js:263`, `:293`; goal line `stepPrompt.js:309`).
> - **K-7** `find_against`: offer `thesis.js:287`, schema and rules `thesisSchema.js:154`, `:438`, `:558`, landing `thesis.js:659` (it sets no part).
> - **K-8** a confirm (and the player's `set`) keeps a current point against (`thesis.js:575`).
> - **K-9** the investigation's question: `action: 'question'`, `propose` (one model call per session at most, counted as a framing) and `set` (`shared-research.js:959`; `store.js:1035`, `:1061`; `investigationQuestion.js`).
> - **K-10** a report on every completed step, built by code in the step's own transaction (`questions.js:136`, `:169`; `store.js:623`).
> - **K-11** Explore's read: `parts: 5` and `filled:` the answered count for an open builder (`explore.js:129-139`).
>
> ### Checks (frozen code head `650b86bf`, `main` `424733fb`)
> - **Switch off, byte for byte:** a golden written by `main`'s own code before any B7a code (`api/forge/__fixtures__/questionsOff.main.json`, commit `00a74b2e`): eight investigations and two reads — 68 answers, 18 model calls, 16 searches, 18 shadow records, 148 writes, 31 stored documents — equal with the switch off and with a mock that lacks it. With the switch on, the three ledgers are unchanged. The ledger differentials (Build 3b's golden, B6a's parity) pass unchanged.
> - Full suite (Linux, `TZ=UTC`, 8 workers): 1,739 files, 40,864 rows — 40,661 passed, 0 failed, 203 skipped. `lint:gate` exit 0. `test:rules`: 48 files, 889 passed.
> - `vite build`: **0 of 125 files differ from `main`**; two source maps differ only in the source text of the two edited shared modules.
> - Two live probes, one per new schema (the prompt's limit): both compiled and answered, $0.021 in all.
> - Mutants: 36 defined, 36 killed, each on its own named row.
> - BUILD_RULES §2 review: an honesty lens, an integrity lens, one refuter — 19 findings: 7 confirmed and fixed (`650b86bf`), 7 confirmed but following the spec's letter (founder questions), 3 refuted. Report §8.
>
> ### Fences
> No change to the ledger, the saved card or its version, `READY_PARTS`, the card operations, the save, what `card` / `adopt` / `close` accept, `modelTurn.js`, the rulebook, `THESIS_BUILDER_RULES` or `buildBuildSystemPrompt`'s output; nothing under `api/_utils/practiceField/`, `src/components/` or `api/_utils/explore/`. No Firestore rule, index or provider. **No BUILD_RULES §1 fenced file is edited or called.**
>
> Existing test files edited only where they enumerate the goals, shapes or flags — plus one call-site census and the protected-store allowlist (three new write sites, each reviewed); report §4 lists each.
>
> ### Questions for the founder (report §12)
> Q-1 to Q-10; none blocks the merge. Q-1 is the one most likely to touch B7b: `nextQuestion` can suggest "why" before any names exist (C2's "first open").
>
> Ready for the founder's merge · dark: `SHARED_RESEARCH_QUESTIONS_MODE` is 'off' · B7b is written from the report's second section.
>
> 🤖 Generated with [Claude Code](https://claude.com/claude-code)

---

## 14. Fix round — the founder's rulings on this report (Nov 29)

The founder ruled on §12's ten questions (Amendment C §C7, appended to the spec as written: R-1 to R-8; no other line of it changed). Six change the code, all behind the switch (`ctx.frame`); four stand as built. Built on the same branch, on PR #1133's head `77d927bf`: the rulings in `ec117519`, the refuter's three fixes in `10780ad0` (the frozen code head). Lines below cite `ec117519`.

| Ruling | Built | Rows |
|---|---|---|
| **R-1** `nextQuestion` suggests only a question the player can move | `questions.js:191` `frameOf(questions, { research, free })`: the first question not answered that a research choice of its question, or a free choice of its part (never a `clear`, never the theme's), can move; a `real` whose check has run is skipped; else `null`. `thesis.js` `thesisViewOf` hands it the view's own choices | `questions.test.js` "C7 R-1: the first question not answered …", "C7 R-1: a clear never counts …", "a real whose check has run is never suggested again …", "C7 R-1 (Q-1): after a map lands on own words … never why", the own-words run (`real`, `who`, `why`, `breaks`, `know`, `null`) |
| **R-2** a point against that no longer stands is absent everywhere | `thesis.js:194` (`whyHolds`: it never makes the why stale, so never blocks the save), `:806` (the view shows `null`), `:815` `standingCardOf`, used by the save (`store.js:944`: the saved card's `why.against` reads `null`, its keys and version unchanged) and by the builder's prompt (`shared-research.js:811`). `breaks` and the offer already read it this way | `questions.test.js` "C7 R-2: … absent everywhere", "offered when the stored point against no longer stands …"; route "C7 R-2 at the route: … the save goes through and the saved card carries none", "C7 R-2: the model is never shown a point against that no longer stands" |
| **R-3** a point against needs a Source-backed finding | `thesisSchema.js:328` `againstSourced` — at least one cited finding Source-backed, never an observation — on `find_against`'s point against (`:449`) and a why proposal's (`:427`), dropped with the note `not_source_backed` by rule 2's own path; the route hands the validator the switch (`shared-research.js:853`) | `thesisSchema.findAgainst.test.js` "C7 R-3" (5 rows: an inference only, the player's observation, an observation even marked verified, one Source-backed among its refs, and the why proposal's — off, today's rule) |
| **R-4** two more `missing` codes | `src/constants/sharedResearch.js:188-189` (`segment_stale`, `confirm_why`); `questions.js:62`, `:85` | `questions.test.js` "partly, confirm_why …", "the names hold but the chosen segment went stale …", and **"C7 R-4: no partly state reads `missing: []` — swept across the fixtures"** (20 cards × 12 contexts × 5 questions; every partly and open question names a code from the closed list, every answered one none) |
| **R-5** own words: the claim check stays on offer while `real` is not answered | `thesis.js:276` (offered while `claimCheckAnsweredOf` is false, `:142`); `:137` `claimCheckIdsOf` reads every completed check; a story or a drop unchanged | `questions.test.js` "C7 R-5: it stays on offer while `real` is not answered …" (a check with none, with only unverified findings, a sourced one, and a corrected one), "C7 R-5: on a story or a drop, unchanged …", "C7 R-5: every completed check is read …"; route "a check that found no Source-backed fact …" (now runs a second check that answers it) |
| **R-6** a changed why keeps its point against | `thesis.js:514` (the why cleared by itself keeps a point against that still stands), `:408` (`cleared` writes it only on the why cleared by itself; a names or segment change clears it with the why) | `questions.test.js` "C7 R-6: a why cleared by itself keeps …" (kept, confirmed back, dropped by a names change and by a names clear, not kept when stale, off today's rule); route "C7 R-6 at the route: …" |
| **R-7** stand as built | — | — |
| **R-8** the deviations accepted | — | — |

**Where the letter needed a reading (built as written, noted):**
- **R-1, a free choice "whose part maps to it":** the wrong-if's price-line choice (`set wrongIf` with `input: 'priceLines'`, offered on a set wrong-if) counts for `breaks` by the letter, though price lines cannot answer it. It can only matter when `breaks` is unanswered with the wrong-if set and nothing else on offer moves it — the why unset (then `find_against` is not offered). Built as written; one exclusion more would be a ruling.
- **R-2, "absent everywhere":** the stored card keeps the partner's point against as it was written; every reader judges it — the questions, the offer, the landing, readiness, the view, the save and the builder's prompt. Nothing deletes it.
- **R-3, "the player's own observation never counts":** an observation is never Source-backed today, so the clause is a guard; it is enforced by kind as well, and a row proves it on an observation marked verified.
- **R-6, an unset why can now hold a point against:** `thesis.parts.why` may read `state: 'unset'` with `against` set. Nothing else reads it until a why is confirmed: `breaks` counts a point against only on a set why, and `find_against` is offered only on one.

**Tests.** `questions.test.js` 69 → 78 rows; `thesisSchema.findAgainst.test.js` 24 → 29; `shared-research.questions.route.test.js` 33 → 36. The switch-off golden passes **unedited**. Every Shared Research suite, Explore's fixture and the flag and protected-store guards: 55 files, 1,432 rows, all passing.

**The mutants.** B7a's 36 re-run on `ec117519`, plus 16 for the rulings: **54 defined, 54 killed, each on its own named rows** on the frozen code `10780ad0` — control and after-run green, 180 rows. (The first run, on `ec117519` before the refuter's fixes: 51 defined, 51 killed, control and after-run green, 177 rows.)
- **Anchors that moved:** M6 (the find_against point-against line gained R-3's check) and M18 (the own-words claim check's offer now reads `claimCheckAnsweredOf`) — re-anchored, both killed; and, in this round's own battery, M45 (the refuter's C1 rewrote the `confirm_why` line) — re-anchored, killed.
- **Retired:** M26 — the code it mutated (the why naming nothing when only the point against changed) is gone: R-2 makes that case impossible and R-4 names a code for every partly state. Its ground is covered by M39 and M45.

| # | Mutant | Killed by |
|---|---|---|
| M36 | R-1: `nextQuestion` ignores what is on offer | "C7 R-1: a clear never counts …"; "C7 R-1 (Q-1) …" |
| M37 | R-1: a `clear` counts | "C7 R-1: a clear never counts …" |
| M38 | R-1: the theme's free choices count | the same row |
| M39 | R-2: a stale point against makes the why stale | "C7 R-2: … absent everywhere"; route "C7 R-2 at the route" |
| M40 | R-2: the saved card written with a stale point against | route "C7 R-2 at the route" |
| M41 | R-2: the view shows a stale point against | "offered when the stored point against no longer stands …"; "C7 R-2: … absent everywhere" |
| M42 | R-2: the model shown a stale point against | route "C7 R-2: the model is never shown …" |
| M43 | R-3: a point against with no Source-backed finding lands | "find_against citing only an inference …"; "the point against inside a why proposal …" |
| M44 | R-3: the player's own observation counts | "the player's own observation never counts — even one marked verified" |
| M45 | R-4: a waiting complete proposal names nothing | "partly, confirm_why …"; the R-4 sweep |
| M46 | R-4: a stale segment names nothing | "the names hold but the chosen segment went stale …"; the R-4 sweep |
| M47 | R-5: the claim check gone once one has completed | "C7 R-5: it stays on offer …"; route "a check that found no Source-backed fact …" |
| M48 | R-5: only the latest check read | "C7 R-5: every completed check is read …" |
| M49 | R-6: a changed why loses its point against | "C7 R-6: a why cleared by itself keeps …"; route "C7 R-6 at the route" |
| M50 | R-6: a names change keeps the point against | the same two rows |
| M51 | R-6: a stale point against kept through a change | "C7 R-6: a why cleared by itself keeps …" |
| M52 | refuter A1: a point against that no longer stands still carried | "C7 R-2 (refuter A1): … never pushes the save past the cap" |
| M53 | refuter A2: a waiting proposal's stale point against shown | "C7 R-2 (refuter A2) …" |
| M54 | refuter C1: `confirm_why` on a proposal the card would refuse | "partly, reasons: a complete proposal the card would refuse to confirm …" |

**The review.** One refuter over this round's diff only (`77d927bf..ec117519`, honesty and integrity together), on its own `git archive` snapshot, read-only, with scratch tests to prove each finding. One round. Three findings were fixed in `10780ad0`, each with its rows and a mutant; the rest follow the rulings' letter and are left for the founder.

| # | Finding | Verdict | Disposition |
|---|---|---|---|
| A1 | A point against that no longer stands still fed the carried evidence: when one of its findings was corrected, its other, still-current findings were carried (`carriedIdsOf`), so they reached the saved card's `findingIds` and the list's evidence — and at the 28-finding cap the save was refused (`too_many_evidence_refs`) while readiness said ready | Breaks R-2's letter ("does not block the save … not written on the saved card") | **Fixed**: the carried set reads the point against through `againstNow` while the switch is on (`thesis.js`, `carriedIdsOf`); one function, so the save's own recheck agrees. Off, today's carried set. |
| A2 | A waiting why proposal's point against that no longer stands still showed in the view (`parts.why.proposal.against`), though the confirm treats it as absent | Breaks R-2's "absent everywhere" | **Fixed**: the view reads it through `againstNow` too, its key and place unchanged. |
| C1 | `confirm_why` showed on a complete proposal the card would refuse to confirm (its shared reason states a number its reasons do not hold) | R-4's own words: "waits for the player's confirm" | **Fixed**: `confirm_why` only when the card would take the confirm; such a proposal reads `reasons` (a why is still to be built). |
| B1 | R-1 counts any free choice whose part maps to the question, so it can suggest a question nothing can really move: out of steps with the wrong-if set and no point against, `breaks` is suggested for its price-line choice; `who` with a stale segment for a `strengthen:segment`; stale names with only segment choices on offer | Follows R-1's letter | **Q-11 below.** |
| D1 | R-6's kept point against sits on an unset why while `breaks` lists `point_against` as missing | Follows R-6 and C2's `breaks` | **Q-12 below** — and a note for B7b in §2.9: draw it under answer 4 only on a set why. |
| F1 | R-6 against N-10: when a why is cleared and a new proposal carries its own current point against, the confirm takes the proposal's (N-10's first case) over the kept one | Follows N-10's letter | **Q-13 below.** |
| E1, E2 | A point against that landed while the switch was off (rule 2 only: an inference may back it) is read with the switch on as it is: it can answer `breaks`, and a proposal landed off can carry one onto the card at a confirm made on | Reachable only across the switch's flip (N-3) | **Q-14 below.** |

What the refuter found sound (summarised): with the switch off nothing changes — the golden passes unedited, and every new path keys on the switch; the saved card's keys, order and version are unchanged; no partly state can read `missing: []`; R-3 reaches every path that lands a point against (`find_against`, `build_why`, `strengthen:why`, a direction step asked as any of them); R-5 keeps own words' claim check out of a direction step's shape and leaves a story or a drop as it was; R-6's kept point against is dropped by every change of the names or the segment; every other reader of a point against already agreed with R-2.

**New questions for the founder** (none blocks the merge; the switch is off):
- **Q-11 — R-1 and choices that cannot move a question** (B1): should a mapped free or research choice count only when choosing it can change the question's state? Today's letter counts the price-line choice for `breaks`, and `strengthen:segment` for a `who` held back by a stale segment.
- **Q-12 — the kept point against on an unset why** (D1): `thesis.parts.why` may read `state: 'unset'` with `against` set, while `breaks` lists `point_against` as missing until a why is confirmed. Keep, or count it for `breaks` while it waits?
- **Q-13 — R-6 against N-10** (F1): after a Change, a new proposal's own point against replaces the kept one at the confirm. Keep N-10's order, or keep R-6's point against first?
- **Q-14 — points against from before the switch** (E1, E2): one that landed while the switch was off (no Source-backed finding needed) is read as it is once the switch is on. Re-judge them by R-3 when the switch is on?

**The checks**, as B7a ran them, on the frozen code head `10780ad0` (`main` re-fetched before the runs: still `424733fb`); exit codes read from files.

| Check | Result |
|---|---|
| **The switch-off golden** (`shared-research.questionsOff.golden.test.js`, **unedited** this round, against `main`'s golden) | **Byte-identical**: all four rows pass — the switch off and a mock without it equal the golden byte for byte; with the switch on the ledgers are unchanged. |
| The ledger differentials (`shared-research.universeOff.golden.test.js`, `shared-research.b6a.ftParity.test.js`) | Pass, unchanged. |
| Targeted (Windows, `TZ=UTC`): every Shared Research suite, Explore's fixture, the flag pins and guard, the protected-store scan | 55 files, 1,432 rows, all passing. |
| **Full suite** (Linux, WSL, `TZ=UTC`, `--maxWorkers=8`, under the shared `flock`, Node 20.20.2) | **exit 0** — 1,739 files, 40,881 rows: 40,678 passed, **0 failed**, 203 skipped |
| `lint:gate` | exit 0 |
| `test:rules` | exit 0 — 48 files, 889 rows passed |
| Minified build (`vite build`) and the bundle diff against `main` `424733fb` | Both exit 0. **0 of 125 files differ**; two source maps differ only in `sourcesContent` for the two edited shared modules (`src/config/sharedResearchFlags.js`, `src/constants/sharedResearch.js` — the latter gained the two codes), same sources and mappings. |
