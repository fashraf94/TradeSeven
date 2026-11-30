# Shared Research spec V1.2 — Amendment C: the five questions

**Date:** Sun Nov 29, 2026 · **Author:** Fable (the Work an idea chat) · **Status:** the founder approved the direction (Nov 28) and the design (Nov 29, "Go"). Rulings N-1 to N-16 are this amendment's and stand unless he amends one by number.
**Amends:** `docs/specs/20261116_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_B_THESIS_BUILDER.md`. Where the two disagree, this one wins.
**Destination:** `docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md`, committed by build B7a. No docs-only PR.
**Design of record:** Claude Design "Work an idea · Round 4" (Nov 28) and its revision "Round 4b" (Nov 29). Build B7b commits both files.
**Read against:** `main` at `424733fb`.

## C0. In plain terms

Today's thesis builder is organized around the six blanks of the thesis sentence. After a live run the founder said he could not tell what he was investigating, what a step was for, or whether to conclude.

This amendment re-frames the same builder around **five questions**. Every step belongs to one of them, says its purpose before it runs, and reports what it added after. "Conclude" becomes a check of the five. The card, the evidence rules, the step budget and the save are kept.

| # | Id | Question | Card parts it holds |
|---|---|---|---|
| 1 | `real` | Is it real? | the claim check; the theme |
| 2 | `who` | Who earns from it? | segment, names |
| 3 | `why` | Why would it pay off? | why (the shared reason and each name's) |
| 4 | `breaks` | What could break it? | the point against, wrong if |
| 5 | `know` | How and when will we know? | the checkpoint, time frame |

Two builds, both dark behind one new switch:
- **B7a, the server:** the five-question view, two additions to what a step can do, the investigation's question, and the step report.
- **B7b, the screen:** the Round 4b frame, after B7a merges.

Compare-and-narrow, the second way in, is the build after these (B8). It is not in this amendment.

## C1. Rulings

| ID | Ruling |
|---|---|
| **N-1** | **One switch: `SHARED_RESEARCH_QUESTIONS_MODE`, `'off'` or `'on'`,** in `src/config/sharedResearchFlags.js`. It is read at call time by `sharedResearchQuestionsMode()` in `gate.js`; any other value, or a read that throws, is `'off'`. It ships `'off'`. Its own one-line founder PR flips it after B7b merges and the founder's phone walk. |
| **N-2** | **With the switch off, nothing changes.** Every answer, offer, prompt and stored document of a session the switch never touched is byte-identical to today's. A stored frame field (N-11, N-13) is shown wherever it is stored. |
| **N-3** | **With the switch on, the frame applies to every builder session,** whenever it was opened. There is no stamp. A ledger session never changes. |
| **N-4** | **The five questions are a view of the card,** computed by one pure function on the server (C2). The screen, Explore and any later reader take the states from it and never recompute them. |
| **N-5** | **The save rule does not change.** A thesis still needs names, a why, a wrong-if and a time frame (`READY_PARTS`). So questions 2 and 3 must be answered, and question 4 must have its wrong-if. Question 1 may be open and the point against may be missing: the readiness check names each and says what it costs. |
| **N-6** | **Own words get a claim check.** With the switch on, `verify_source` is offered on an own-words session until one has completed. It is offered beside the other goals and gates nothing. On a story or a drop it stays the first and only research goal, as today. |
| **N-7** | **The point against gets its own step: `find_against`.** It is offered when the names and the why are set and the why has no point against. It may land a point against and wrong-if options, and mark one option. |
| **N-8** | **A step still sets no part.** `find_against` adds the point against to a why the player has already set. It changes nothing else on the why: not its state, its `by`, its shared reason or its reasons. The point against is the partner's evidence. The player can neither confirm nor remove it. |
| **N-9** | **A point against needs a current finding** (rule 2, unchanged). An unsourced one is dropped and the reply says none was found. `find_against` then stays on offer. |
| **N-10** | **A confirm never loses a point against.** When the player confirms a why proposal that carries none, the card keeps the one it has, while every finding behind it is still current. |
| **N-11** | **The investigation's question (own words).** The session gains `question: { text, by, at }`. One free action sets it: `propose` asks the small model once for one plain question from the player's words; `set` is the player's edit. A proposal that fails any check stores nothing, and the sheet shows the player's words. The research record's `question` does not change. |
| **N-12** | **A proposal counts as one framing** against `FRAMINGS_PER_DAY` and the app's framing ceiling. At either limit there is no proposal and no error. At most one model call is made per session. |
| **N-13** | **Every completed builder step stores a report** on its partner exchange: which question it worked on, how many findings it added and how many are Source-backed, the first Source-backed one, and what landed on the card. It is built by code from what was recorded. The model writes none of it. |
| **N-14** | **The checkpoint is computed, not stored.** It is the next quarterly results of the names on the card. It carries no date in these builds: nothing the builder reads holds a results date it can stand behind. |
| **N-15** | **Nothing says "measured against" yet.** The design's S&P 500 row, the sentence's closing clause and the saved screen's idea-book line are left out. The idea book does not read saved theses today (`PRACTICE_FIELD_AGENT_THESES_ENABLED` is `false`), so no yardstick is applied to one. They return when the Practice Field switches that on. |
| **N-16** | **The saved card does not change.** Schema 1, the same keys. Nothing under `api/_utils/practiceField/` is touched. |

## C2. The questions view

`thesis.questions` is on every builder answer while the switch is on. It is an array of five, in order:

```
{ id, n, state, missing, ...what only the server knows }
```

`state` is `'open'`, `'partly'` or `'answered'`. `missing` is a list of `{ code, symbols? }` from a closed list.

| Id | Answered | Partly | Missing codes |
|---|---|---|---|
| `real` | A `verify_source` step has completed and recorded at least one current Source-backed finding | One has completed and recorded none | `not_checked`, `no_source_found` |
| `who` | Names are set | The segment is set, a segment map waits, a names choice waits, or the names are stopped at the dead end | `segment_or_names`, `names`, `no_listed_company` |
| `why` | The why is set | A why proposal waits, or the set why is stale | `reasons`, `reason_for` (with `symbols`) |
| `breaks` | The wrong-if is set and the why has a point against | Exactly one of the two holds, or wrong-if options wait | `point_against`, `wrong_if` |
| `know` | The time frame is set | A time frame is suggested | `time_frame` |

Extra fields:
- `real` carries `check: { findingIds, lead } | null`: the claim-check step's current Source-backed findings (at most three) and the first of them.
- `know` carries `checkpoint: { kind: 'next_results', symbols } | null`: null until names are set.

Beside the array:
- `thesis.answered`: how many of the five are answered.
- `thesis.nextQuestion`: the id the partner suggests next. It is the first question in order that is open. If none is open, it is the first that is partly answered. If all five are answered, it is null. A `real` whose check has run is never suggested again.
- Each entry of `thesis.choices.research` gains `question`: the id its step works on, or null for `direction`.

One constant holds the ids, their order and the two tables that map a goal and a part to a question (`src/constants/sharedResearch.js`). The words are the screen's. A different set of questions can reuse the frame by supplying its own list.

| Goal | Question |
|---|---|
| `verify_source` | `real` |
| `map_segments`, `find_names` | `who` |
| `build_why` | `why` |
| `find_against` | `breaks` |
| `strengthen`, `pick` | the question of their part |
| `direction` | none |

| Part | Question |
|---|---|
| theme | `real` (it never changes the question's state) |
| segment, names | `who` |
| why | `why` |
| wrongIf | `breaks` |
| timeFrame | `know` |

## C3. B7a — the server build (dark)

Built by its own prompt. In scope: N-1 to N-16, C2, the Explore read's count (below), tests, a report.

**The Explore read.** With the switch on, an open builder investigation answers `parts: 5` and `filled:` the answered count. With it off, both are as today. Explore prints them as given.

**Fences.** The ledger, the saved card, `READY_PARTS`, the card operations, the save, `modelTurn.js`'s model ids, the rulebook (`docs/design/SHADOW_VOICE_RULES_V1.md`) and the builder's system prompt are not changed. No rule, no index, no new provider.

## C4. B7b — the screen build (dark), after B7a merges

Built by its own prompt, written from B7a's report. It draws Round 4b on the phone and Round 4's two columns at 880 px and wider. Settled here so both builds agree:

1. **The top.** The investigation's question, always visible. On own words it is `session.question.text` with Edit, or the player's words until one exists. On a story or a drop it is the record's question. One steps-left count sits under it.
2. **The five rows.** One question is open at a time. Every other row is one line: the question and its answer, cut short. On the readiness check and the saved screen an answer gets two lines.
3. **The next question opens itself** when one is answered (`thesis.nextQuestion`). The player can tap any other row.
4. **A step's purpose** is drawn before it: the question it works on, what it will look for and why. The words are the screen's, per goal, filled from the card.
5. **A step's report** is drawn after it: "Added" from the stored report, and "Still open" from the question's `missing`.
6. **A step and a free action look different.** A step is tinted and carries the count's pip. No button carries a cost label.
7. **The theme** (its suggestion, Use it, Write your own) sits in question 1's panel.
8. **"Conclude" opens the readiness check:** the five rows, each open or missing item with its cost, the full sentence, and Save pinned at the bottom. "End without saving" is today's conclude.
9. **A research company is marked** on question 2's row: "Research company · can't be equipped for a game".
10. **The saved screen** labels each of the five answers with its question and shows the point against under answer 4.
11. **A typed direction runs as it does today.** Its report says what it added.

## C5. Not in these builds

- **Compare and narrow** (B8): the comparison, "judged by", the fund, the saved card's version 2.
- **Asking before a typed direction runs** which question it serves (Round 4's "Look anyway / Drop it").
- **A date on the checkpoint,** and a checkpoint or a breaker stored in a form a later review can mark held or broken.
- **"Measured against"** and the idea-book line (N-15).
- **The longest time frame.** It still reads 60 sessions. The founder ruled 65 for the idea book's long slot on Nov 26; the shared constant is the Practice Field chat's to move.
- **A capital word on no list fails a whole step** ("AWS", "GPU", "AT&T"). Known, and reported in `docs/audits/20261127_BUILD_WORK_AN_IDEA_RESEARCH.md` §11. It gets its own small fix.

## C6. Order

1. B7a (server, dark), reviewed and merged.
2. B7b (screen, dark), reviewed and merged.
3. The founder's phone walk on the smoke preview.
4. The switch, as its own one-line PR.
5. B8, compare and narrow.

## C7 · B7a report rulings (Nov 29)

| ID | Answers | Ruling |
|---|---|---|
| **R-1** | Q-1 | **`nextQuestion` suggests only a question the player can move.** It is the first question in order that is not answered and that something on offer can move now: a research choice whose `question` is its id, or a free choice whose part maps to it. A `clear` never counts, and the theme's free choices never count. A `real` whose check has run is skipped, as built. When nothing qualifies it is null. This replaces C2's "first open, else first partly". |
| **R-2** | Q-2 | **A point against that no longer stands is absent everywhere.** One whose finding is no longer current does not make the why stale, does not block the save, and is not written on the saved card. `breaks` then names `point_against`, and `find_against` is offered, as built. |
| **R-3** | Q-3 | **A point against needs a Source-backed finding.** It lands only when at least one finding it cites is Source-backed. This holds for `find_against` and for the one inside a why proposal. The player's own observation never counts. Otherwise it is dropped with a note, by rule 2's existing path. |
| **R-4** | Q-4 | **Two more `missing` codes:** `confirm_why` on `why` (a complete proposal waits for the player's confirm) and `segment_stale` on `who` (the names hold but the chosen segment went stale). With R-2 the third case no longer arises. No partly state then reads `missing: []`; add a row that proves it across the fixtures. |
| **R-5** | Q-5 | **On own words the claim check stays on offer while `real` is not answered.** It is still never suggested once one has run (R-1). `real` reads the current Source-backed findings of every completed check, not only the latest. A story or a drop is unchanged. |
| **R-6** | Q-6 | **A changed why keeps its point against.** Clearing the why by itself keeps the point against while the names are unchanged and every finding behind it is current. A names change still drops it with the why. |
| **R-7** | Q-7 to Q-10 | **Stand as built:** a proposal at a framing limit is not marked as attempted; a game symbol in a proposed question passes; `find_against` lands no wrong-if options on a set wrong-if; and the three smaller cases of Q-10. |
| **R-8** | the deviations | **Accepted:** the call-site census edit, the protected-store allowlist entries, and the stricter checks on a proposed question. |

## C8 · B7b report rulings (Nov 30)

| ID | Answers | Ruling |
|---|---|---|
| **W-1** | Q-1 | On own words, the claim check's research button reads **"Check what you wrote against a source"**. A story or a drop keeps today's label. |
| **W-2** | Q-2 | A row's answer line reads **"Open"** only when the server's state is `open`. A `partly` row with nothing to show reads **"Not set yet"**. Every cost line that says "Question {n} is open." says **"Question {n} isn't answered yet."** instead, with the rest of each line unchanged. |
| **W-3** | Q-3 | `confirm_why`'s cost line reads **"Confirm {agent}'s reason before saving."** |
| **W-4** | Q-4 | `point_against`'s cost line reads **"No point against yet. You can save, but the thesis shows no case against itself."** |
| **W-5** | Q-5 | **"Added:"** reads **"Nothing Source-backed this step."** when the step added findings, none Source-backed, and landed nothing. It reads "Nothing new this step." only when it added no findings and landed nothing. |
| **W-6** | Q-6 | The research-company line on question 2's row shows only when the card's **names** hold a research company (`holdsResearchOnlyIn` over the names), never for supported companies the player has not chosen. The readiness row's accessible name follows. |
| **W-7** | Q-7 | When `session.question.by` is `'partner_proposed'`, a small mark **"{agent}'s wording"** sits beside Edit. After the player's edit it is gone. |
| **W-8** | Q-8 | On the saved screen, when it draws the five answers, every line is at least 15 px. Today's saved screen is unchanged. |
| **W-9** | Q-9 | A row the player tapped also gives way when a step or a choice turns its question `answered`: the frame opens `nextQuestion` and draws, under that question's head, **"Question {n} is answered, so this one opened next."** (Round 4b). The same line shows whenever the frame moves on after an answer. A row tapped while already answered stays open, as built, until `nextQuestion` changes or the player taps another. |
| **W-10** | Q-10 | The pinned question at the top shows **at most three lines, always**, pinned or not, with **"More"** to show the whole question. Its height never depends on whether it is pinned. The browser row "N3" (scroll positions hold) must still pass. |
