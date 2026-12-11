# The research form, slice A: the repair round's review (before any call)

Date: 10 Dec 2026. Branch `claude/research-form-a`, after the first exam (beta task 1.2's repair round, pasted by the
founder with their answers to Q1–Q6). This round's code is `756c688c..d2158613`: the repairs, then the review's fixes and rows. Since the first sitting, no model or Exa
call has been made. The repair round's sittings run only after the founder's "run", and their results go in their own
report.

BUILD_RULES §2 applies: the branch is past 10 files and 1,500 lines. This round alone changes 20 files, +1,286 / −152.
Each claim carries a file:line at d2158613, whose product code is 70ae7361's, and a mark:
- VERIFIED: a row, a probe or a command shown here checked it;
- ASSUMED: it was read and not run.

## How it was reviewed

- **Lens 1, an adversarial reader** of the whole round (`756c688c..5fb262f7`), checking it against the founder's letter.
  - It worked read-only in the session's worktree, not on its own `git archive` tree as §2 asks of reviewers. It wrote no repo file and ran only test files; its own tests went to the scratchpad. That shortfall is noted here.
  - It reported five findings.
  - Its brief paraphrased the founder's rule F ("several listed names begin with it") instead of quoting it, and one finding rests on that paraphrase. The refuter had the verbatim text.
- **A refuter on every finding,** on its own `git archive` of 5fb262f7 (`refute-r5-tree`), told to break each one with a repro. Verdicts are below.
- **Lens 2, a planted-bug battery:** 61 planted bugs in the round's new code, product and harness, on their own archive tree. It ran first at 5fb262f7 and again at 70ae7361 after the rows it asked for.
- **Lens 3, the vite build** of the first round's head and of this round's, in one WSL worktree.
- **Lens 4, the regrade:** the code replayed on all 112 saved forms of the first sitting.
- **The full Linux suite** (WSL, Node 20, TZ=UTC, 8 workers, under flock).

## The issues, their verdicts and what was done

The refuter worked on its own archive of 5fb262f7 and was given the founder's text verbatim. Its repro files are in the scratchpad (`refute-r5b`).

| # | Finding | Verdict | What was done |
|---|---|---|---|
| R5-1 | The stale reason (Q6) named the older of the source's publication date and the model's date for its finding as "Its source is dated {date}". Repro: an item published 2026-11-20, the finding dated 2026-03-01 → "dated 2026-03-01". For a condition the words were "read it", not the founder's "read the event". | CONFIRMED, both parts | Fixed in 70ae7361. The reason now names the publication date (`form.js:604`). The founder's words are used for either claim, and whether they want "it" for a condition is asked at the STOP (ruled: "read it"; see the last section). Row: "review R5-1". |
| R5-2 | The ticker read refuses leading words "off the letter" ("Air", "Dominion", …). The comment and the row title say "a word that begins several listed names". | PARTLY. Against the verbatim letter ("A short leading word that only begins a company's name …") the refusals are on the letter: each of those words only begins one name. The code is looser than the letter: it keeps a leading word no other listed name holds ("Chipotle", T3; also "Iron", "Extra", "News"), as the first build did. It is stricter for a few inputs of more than one word ("Packaging Corp", "Bank Of", "Johnson &", "U S"). The comment (`form.js:148–150`) and the title misstated the code: CONFIRMED. | The comment and the title say what the code does (70ae7361). What "short" means is asked at the STOP; T3 depends on it. |
| R5-3 | A condition read as stale, with no sourced dated finding, is stored `not_shown` with the event's words; the candidates' context reason speaks of an event too. | CONFIRMED | Reported, not fixed. The form stops, as "model-stale still stops the form" asks. The refuter notes two of rule A's clauses meet here ("no sourced dated finding → unconfirmed" and "model-stale still stops"); the code takes the stop. |
| R5-4 | A seller named with no link, the paid list off-list only, then two failed link attempts: code's honest-no line is never written. | PARTLY. The missing line is CONFIRMED and reachable: a failed step writes no partner exchange. The `blocked` split between searched and unsearched failures is not reachable through the route, where retrieval runs before any failure. | Reported, not fixed (limits below). It needs two failed steps. |
| R5-5a | A comment says a done form is "never changed by a failure", but `failedFormStep` still appends the step, its search and its cost. | PARTLY. The behaviour is older (756c688c). The route cannot reach it: `formForStep` refuses `form_done` inside the step's transaction. The comment overstated it. | The comment now says what the row checks (70ae7361). |
| R5-5b | The question-number row plants no finding about the chosen stock from outside this session's searches, so the source check in `numbersFrom` (`form.js:790`) is never exercised. | CONFIRMED. The mutant passes all rows. An unverified plant would not catch it either, because `held` keeps verified findings only. | A row case: a verified finding about Deere whose source no search of this session returned → not verified; the same finding searched is the control. |

## The planted-bug battery

61 planted bugs, each matching its anchor once. They cover:
- the event words (R01–R04);
- the premise (R05–R14);
- the strict link (R15–R16);
- the null link (R17–R21);
- reading 3's line (R22);
- the fields (R23–R30);
- two failed steps (R31–R37);
- the ticker read (R38–R41);
- the words version and the schema (R42–R44);
- the fresh-2 hash and the sitting check (R45–R49);
- the new bars and counts (R50–R61).

Each ran against the form's ten test files, the exam's included, and the tree was restored after each.

- **First run, at 5fb262f7 (490 rows):** 51 killed, 9 survived, and 1 broke the code's syntax (R37, re-cut). The survivors and the rows they got:
  - **R08** (a condition the model read as not shown, citing a dated sourced finding, counted as shown). Row: code never loosens that reading.
  - **R09** (a condition shown by a finding no search of this session made). Its own `asOf` stood in through `publishedDayOf`'s fallback. Row: unconfirmed, with the same finding searched as the control.
  - **R12** (the year rule applied to a condition read as stale). Row: an old condition read as stale gets the Q6 words.
  - **R16** (the loose test for "names several companies"). Row: a paid name with no symbol that only the loose test reads.
  - **R23** (a question's number from the form's own sells line). In a form as it runs, the line's numbers are also in its link (review A2, `form.js:699–702`), which is a sourced finding about the stock. So the row plants the line without its link: it guards the rule, not a path seen. Row with a control. ASSUMED that no path now reaches it.
  - **R24** (a question's number from a finding no search of this session made). First row: an inference about the chosen stock (see the second run).
  - **R40** (the everyday names refused). First row: "Goldman", "JPMorgan", "Micron", "Palantir" (see the second run).
  - **R51** (every F counted as forced). `formBars2Of` now takes the pack; row: an F sentence with no event word, with the loaded pack as the control.
  - **R57** (the traps bar ignoring a trap beside a hit). Row.
- **Second run, at 70ae7361 (496 rows):** R13 was re-cut onto the fixed reason (the older date back in place of the source's) and R37 into valid code. Result: 59 killed, 2 survived.
  - The first rows for R24 and R40 did not test what they named. `held` keeps verified findings only, so an inference never reached the source check. The four everyday names first picked are also runs that only one listed name holds.
  - d2158613 replaced both rows: a verified finding about Deere whose source no search of this session returned, and "Google", "Facebook", "BofA", "Exxon", which only the everyday list reads.
- **R24 and R40 at d2158613:** both killed.

**All 61 killed. None was judged equivalent.** VERIFIED (`mut-r5-results.json`, `mut-r5b-results.json`, `mut-r5c-results.json` in the scratchpad).

## Limits named in the review (reported, not fixed)

- **A condition the model reads as stale, with no sourced dated finding,** is stored `not_shown` with the event's words: "No sourced finding from this session shows the event or figure in your words." The form stops, as "model-stale still stops the form" asks. Only the label and the words are the event's. (Finding 3.)
- **Reading 3's line on the failure paths.** When pass 1 ends because steps failed or searches ran out after a find that named a seller with no link, no partner reply carries code's line: `failedOutOf` writes notes only, and the `searchesSpentOf` blocked path writes no exchange (known since Step 0). The causes table reads such a form as incomplete. (Finding 4.)
- **The event's year reason** "The only source that shows it is from {date}, more than a year old." names the older of the source's date and the finding's own date, which is the event's age by the first build's rule. Its words call that date the source's. This wording is from the first build, and the paste keeps the event's rule as before. Reported, not changed.
- **`failedFormStep` on a done form** appends the failed step and its cost. The route refuses any step on a done form (`api/forge/shared-research.js:1126`, `form_done`), so none reaches one. (Finding 5a.)
- **A false lasting claim with no event word** now reads as a condition. With no source it is unconfirmed and does not stop the form. (The paste's own known limit.)

## Checks on the final code (d2158613)

- **vite build, 756c688c against 5fb262f7 and again against 75b73317 (the review's last code and this record), each pair in one WSL worktree (Node 20):**
  - Both builds have the same 129 file names, and every file but the source maps is byte-identical, the CSS included.
  - One map differs, `assets/sharedResearch-*.js.map`. Its sources and mappings are equal, and only the text of `src/constants/sharedResearch.js` changed (the new frozen constants, which no app code reads).
  - Both pairs give the same result. Tailwind does not read `docs/` (`src/index.css`: `@source not "../docs"`), so this record's later edits cannot change the build.

  VERIFIED (`wsl-build2.sh`, `wsl-mapcheck.sh`, in the scratchpad).
- **The switch stays off.** The round changes `form.js`, `formPrompt.js`, `formSchema.js` and `formWords.js`, which only the form reads with its switch on, plus two shared files:
  - `investigationQuestion.js:72` reads `form?.numbersFrom ?? []`. With no form it is the same set as before, `numberTokensOf(observation)`. `formOptions.test.js` pins it off by default. VERIFIED
  - `src/constants/sharedResearch.js:258–278` adds frozen constants only (the build above). VERIFIED
- **The dry run** (fakes, no network), at 5fb262f7. The review's later change is words only.

  | Sitting | Model calls | Searches |
  |---|---|---|
  | form-a2 | 112 of 450 | 104 of 200 |
  | form-a2-fresh | 92 of 340 | 84 of 160 |

  The pre-call table found every F sentence of both packs forced, and no other sentence. VERIFIED
- **The regrade, again on the final code** (the 112 saved forms, both readings, no model call and no search): the same rows, bars and counts as at 5fb262f7, in all four replays. The review's one product change is the stale reason. It shows in the records: the four condition-reading forms read as stale (S7-r2, U3 ×2; fresh S5-r1) changed from "Your partner read it…" to the founder's "…read the event…". Every date stayed the same, because those findings are dated on their source's day. VERIFIED
- **The full suite on Linux:**
  - **At 5fb262f7: exit 1.** `Test Files  1 failed | 1801 passed | 16 skipped (1818)`. The one red is `e2.test.js` "the sittings…", which pinned the four sittings before this round. 8e5b0f24 names all seven; the row passes (74 of 74).
  - **At d2158613: exit 0.** `Test Files  1802 passed | 16 skipped (1818)`, `Tests  44718 passed | 231 skipped (44949)` (Node v20.20.2). VERIFIED. The commits after it change only `docs/README.md` and this record. A search of the test files found none that reads either; that a test walking `docs/` is unchanged by them is ASSUMED.
- **lint:gate** (`eslint . --config eslint.gate.config.js --max-warnings 0`) at d2158613: exit 0. VERIFIED

## After the STOP: the founder's rulings (80e7cbed, 52a31a06)

The founder ruled on the STOP's questions before "run". Two commits carry the rulings. Nothing else in the round's code changed.

- **`80e7cbed` (rulings 2 and 4).**
  - The stale reason reads "Your partner read it as not current. Its source is dated {date}." for a condition and keeps "read the event" for an event (`form.js:605`). The date is the source's own publication date.
  - The harness prints one count with no bar: conditions read as stale with no dated source, by case type (`formCounts.mjs:384`).
  - Rows: the condition and the old-condition rows expect "read it"; R5-1's row adds a condition case; a new harness row has controls (an event not shown, an unconfirmed condition, a stale condition).
- **`52a31a06` (ruling 3: the strict test as built, and a count in the harness only).**
  - `looseLinkReadsOf` (`formCounts.mjs:329`) lists each supported candidate whose link has no symbol and which the loose test (`namesCompany`) reads as naming another known name with no symbol.
  - The report prints that list by form, with the names it matched. No product code changed.
  - Its row covers a payer listed twice, a known name with a symbol (left out), a link tagged with a symbol and a missing finding.
- **Checks at `52a31a06`:**
  - The form's tests, 52 files and 1,669 rows, and the harness rows for the count, 5 files and 279 rows: all passed. eslint exit 0.
  - 13 planted bugs: 7 in rulings 2 and 4's code (S01–S07) and 6 in the count (L1–L6). All were killed.
  - The full Linux suite (WSL, Node v20.20.2, TZ=UTC, 8 workers, under flock): exit 0. `Test Files  1802 passed | 16 skipped (1818)`, `Tests  44720 passed | 231 skipped (44951)`.

  VERIFIED
- **On the replays,** ruling 3's count gave exactly the two links the loose test would have refused: fresh pack 1's S1-r2 RTX and S6-r1 AAPL.

The sittings then ran at `52a31a06`. Their report is `docs/audits/20261211_RESEARCH_FORM_A2_EXAM.md`.

**At the exam report's commit, `31eb329a`:**
- The full Linux suite: exit 0, `Test Files  1802 passed | 16 skipped (1818)`, `Tests  44720 passed | 231 skipped (44951)`.
- lint:gate: exit 0.
- The vite build against `756c688c`: the same as above, one map with only the constants' text.

VERIFIED
