# Beta task 2.2, the event record: session 1's review

Dates: Wednesday 16 Dec and Thursday 17 Dec 2026, US Central. Branch `claude/event-record`. The build record is
`docs/audits/20261216_EVENT_RECORD_SESSION1_BUILD.md`.

**Removed text.** By ruling Q-B, this record prints no entry's removed text. The reviewers worked only on test
sentences written for the rows.

## How it was reviewed (BUILD_RULES section 2)

The branch changes more than 10 files and more than 1,500 lines, so the review is mandatory.
- **Four lenses, each read-only on a `git archive` snapshot.** Each lens was told to find faults, not to confirm the
  build:
  - A: `form.js`, the returned values and the main-vs-branch rule. It read `f48e1fb92`.
  - B: the builders against the six writers' real paths (route, store, `failStep`). It read `0573c3c94`.
  - C: the readers, the player view and the census. It read `0573c3c94`.
  - D: the tests, the mutation battery, the word checks and the order rows. It read `0573c3c94`.
- **Every finding went to a refuter, a separate agent on the same snapshot.** It reproduced the finding or argued
  against it, then marked it CONFIRMED, CONFIRMED-PARTLY or REFUTED. One refuter took A and D; the other took B and C.
  Both deleted their scratch files and showed that none were left.
- **Each fix got a row, and a planted bug that turns the row red** (build record, "Planted bugs"). The `vite build` pair,
  `lint:gate`, the censuses, the replay and the full suite all ran on the final code (build record).

## The verdict

| | Count |
|---|---|
| Findings | 31 (D5 is C3 found twice; counted once below) |
| Refuted | 3: B6, C8, and C2 as a leak (kept as hardening) |
| Confirmed or partly confirmed, fixed (each code fix with a row and a planted bug; A5, C5, D6 and D8 are comments, a walk and a fixture) | 22 |
| Confirmed, kept as a known limit | 1 (A2: as main's own notes) |
| Confirmed, a question for the founder | 1 (B5), plus one part of C1 |
| Confirmed, record only | 3 (B7, B8 and C7, the comment and report items, done) |

The fixes landed in `11737b910` (A1), `0573c3c94` (A4), `b614f86ce` (the rest) and `f1250040e` (A3, and two census
rules restored).

**Departures from what was approved, for the founder to see:**
- **B1: a step that makes the player's choice now writes `stock_chosen` first, before `step_ran`.** Phase 0's Q5 listing
  said "step_ran; stock_chosen". The choice is made when the step begins (`beginStep`'s admit, `chooseIn`,
  `api/forge/shared-research.js:1127-1157`), before the model is called. Build prompt section 3.5 asks for the record "in
  the order it happened", so the choice now comes first. Both entries are still in one transaction.
- **C1: for the seven kinds this task writes and the five reserved kinds, the player view now shows only the fields of
  each kind's own shape.** A kind this module does not know keeps its detail as stored, as section 3.4 says. Today this
  changes nothing: `entryOf` already refuses any detail that is not exactly its shape. A row checks that the view of
  every entry the model builds shows its detail whole.
- **A3: a removed company name is now carried as the model wrote it, with the symbol it wrote beside it.** The first
  build carried the name as the check read it (cleaned, cut to 120 characters) and dropped the symbol. It called that a
  known limit. Ruling Q-D says "as written", and carrying the raw values changes no kept text, note, state or stored
  form, so the ruling's leave-out clause does not apply.

## Each finding

The refuter's verdict comes first, then what was done. A "row" is the test row that fails without the fix. A "bug" is
the planted bug in the battery that turns that row red.

### Lens A: `form.js`

| Id | Finding | Refuter | Done |
|---|---|---|---|
| A1 | A question that is not text (an object, say) made `clean()` throw on the branch only, which would have failed the step where main goes on | CONFIRMED (the old line throws on `{"toString":1}`; main reaches `clean` only on the length rule) | Fixed `11737b910`: carried with no text. Row: "a question that is not text". Bug F10 |
| A2 | On a link step, one bad name is carried once per waiting candidate | CONFIRMED, nit (the same count as main's own `name_removed` notes, `form.js` near :1027) | Known limit: the list follows the notes, one entry beside each. A reader that counts removals should count distinct names |
| A3 | A removed name was cut to 120 characters with its spaces cleaned, and the symbol written beside it was lost (including a valid symbol that `companyOf` drops because it disagrees with the name) | CONFIRMED; the refuter asked for a question, not a known limit | Fixed `f1250040e`: `writtenNameOf` carries name and symbol as written, each null when not text. Row: "a removed name is carried as the model wrote it". Bugs F12, F13, M24, M24b. A scratch run of main's `form.js` beside the branch's, on the same crafted outputs, found everything but the two added values equal (build record) |
| A4 | `linkChecks.kept` meant "the link passed", not "the candidate was kept" | CONFIRMED | Fixed `0573c3c94`: renamed `passed`. Row: "a link that passed is not a candidate kept". Bug F11 |
| A5 | Four expectations moved in three rows, not three; none of them says so | CONFIRMED, nit | Each moved expectation now has a comment that says it moved and why. The build record names all four |

### Lens B: the builders against the writers

| Id | Finding | Refuter | Done |
|---|---|---|---|
| B1 | The first pass-2 step wrote `step_ran` before `stock_chosen`, though the choice came first | CONFIRMED | Fixed: the choice first (above). Rows: the rank row and the recordStep row. Bug M28 |
| B2 | With `attempt` left out, a failed step and its re-run would share an entry id, and the re-run's entry would be skipped as already written | CONFIRMED, a missing guard (every writer has the start time) | Fixed: `entryOf` refuses a step id without its attempt, and an attempt without a step id. Rows: two refusals. Bug M29 |
| B3 | A lost read with no cost to keep makes `failStep` write no form, and the builder threw | CONFIRMED on that path (`shared-research.js:1386-1388`, `store.js:730`) | Fixed: with no form written, the form did not change. Row: "a lost read ... failStep may write no form". Bug M30. Corrected harm, from the refuter: inside `failStep` a throw is caught, so it is the failure note that would be lost, not the player's step. A throw would fail the player's step only inside `recordStep` or `recordRead`. That is session 2's design point |
| B4 | A builder handed the route's copy of the form as "before" (it already holds the choice) would never write `stock_chosen` | CONFIRMED-PARTLY (the natural wiring passes the stored form) | Fixed: the builders read the form before from the session the transaction read and take no `before` at all. Row: "the form before is the session's". Bug M31 |
| B5 | A read that made no call, or whose call failed, is stored as `read_ran` with route idea and the line "Your words were read as an idea", the same as a good read | CONFIRMED-PARTLY; a question (built to the accepted shape and the approved lines) | **Question for the founder** (below). Built as approved |
| B6 | `run` on entries where no call was made | REFUTED: the accepted shape places `run` by kind, and Q-G's step number lives in it | None. Nit kept for the record: such an entry carries the hash of a prompt that was never sent |
| B7 | The comment gave `player_marked`'s prompt version a home under `run`, which `entryOf` does not allow | CONFIRMED-PARTLY | Comment fixed: the stage that writes it gives it its home |
| B8 | One words version per prompt, where section 3.1 lists the form's and the route's | CONFIRMED-PARTLY (accepted at Phase 0) | Named in the build record and the report |
| B9 | The owner checks were written by hand (rule 9 names owner checks) | CONFIRMED for sessions | Fixed: `baseOf` calls `session.js` `isOwnedSession`. Row: a session it would not read is refused. Bug M32. The plan check stays local: `ideaPlans/store.js` holds `isOwnedPlan`, and session 2 has that file import this module, so calling it would make the two import each other. The writers run `isOwnedPlan` on the plan before they build an entry. Moving `isOwnedPlan` to `ideaPlans/model.js` is an option for session 2 |
| B10 | A step that fails after its checks (its save lost) recorded nothing they took out | CONFIRMED, nit | Fixed: `failedStepEventsOf` takes the checks' answer when there is one. Row: "a step that fails after its checks". Bug M33 |

### Lens C: the readers, the player view and the census

| Id | Finding | Refuter | Done |
|---|---|---|---|
| C1 | The player view returned `detail` whole | CONFIRMED-PARTLY (nothing leaks today: `entryOf` allows no extra key) | Fixed: a known or reserved kind's detail is read by its shape (above). Rows: the later-stage field row and the every-entry row. Bug M34. `checkId` and `updateId` in the reserved shapes would be shown: **a question for the stage that writes them** |
| C2 | Codes in the player view were not checked to be codes | REFUTED as a leak (every code comes from code) | Kept as hardening: a code shows only when it reads as one word. Every value a failed step's reason or a block can take today matches (checked against the route's and the form's codes). Rows: the code row; the every-entry row shows nothing lost. Bug M35 |
| C3 | The census checked only a direct import of the readers: an in-folder re-export, then an outside import of it, passed | CONFIRMED (planted, and it loads the reader) | Fixed: the census follows every chain of imports; only this folder's tests may reach the readers. Plants: an in-folder re-export, an `export *` chain. Bugs R7, R11 |
| C4 | The census parsed only files that spell the folder: a computed import, a percent-encoded path and a client bridge all passed | CONFIRMED (planted; the template import loads the reader) | Fixed: every module under `api/` and `src/` is read, about 4,400, in some 5 s, with a 60 s row timeout as `filmRoom/oneDoor.census.test.js` has. Plants: percent-encoded path, a client module through a server module, a computed import, a route that spells the store's name. Bugs R8, R9, R10. `f1250040e` restored two rules the old census held for a file that names the folder: a computed import in a test module, and an import nothing answers. Bugs R12, R13 |
| C5 | Skipped folders matched at any depth; `.ts` was not walked | CONFIRMED-PARTLY (nothing missed today) | Fixed: only `node_modules` and `dist` are skipped; `.ts`, `.tsx`, `.mts` and `.cts` are walked (none exist) |
| C6 | The write-nothing row missed `recursiveDelete`, `bulkWriter`, a write by a computed key and an imported store helper | CONFIRMED-PARTLY (`set.call` and `tx["create"]` were already caught) | Fixed: both names added; the three modules' imports are pinned, so no store helper comes in; the reader names no member by a computed key |
| C7 | As B9; the exported `entryOf` takes any id | CONFIRMED-PARTLY | As B9. `entryOf` is pure and the tests need it |
| C8 | The entry id leaves out the player | REFUTED: session ids are minted by the server (`randomUUID`, `shared-research.js:1117`) and owner-checked by every writer | None. Session 2's read-before-create may compare the found entry's player as extra defense |

### Lens D: the tests

| Id | Finding | Refuter | Done |
|---|---|---|---|
| D1 | The no-undefined walk never reached a removed entry or a refused link; planted `undefined`s survived | CONFIRMED-PARTLY (`run` was walked) | Fixed: `everyEntry` now builds every route, every end, every way of choosing, a step that removes a sentence, two names, a finding with a link and one without, a refused link, a question that is not text, and a step that fails after its checks, each in its own session. Bugs M20, M21, M22, and the refuter's own four (M23, M24b, and two like M20 and M22) |
| D2 | Every row passed `attempt` equal to `at`, so a builder keyed on the write time passed | CONFIRMED | Fixed: a row writes the same step later with the same attempt and gets the same id. Bug M25 |
| D3 | The Q-G order row's input was already in order | CONFIRMED-PARTLY, down to a nit (another row caught a no-op sort) | Fixed: one history in one session, read back reversed and shuffled. Bug M26 |
| D4 | The reader's tie row could not fail: the store returned the tie in id order | CONFIRMED | Fixed: the tie is seeded in reverse id order. Bugs M27, R6 |
| D5 | As C3 | CONFIRMED | As C3 |
| D6 | `words.js` said every line passes the word checks; three research-list labels trip them (a weekday name; two names holding a banned stem) | CONFIRMED (all 2,469 labels scanned; the game list is clean) | Fixed wording: each line's own words pass, with the two labels the test fills in; the label is the stock's own name, which the form already shows |
| D7 | `searched: false` was never checked on a step that finished | CONFIRMED-PARTLY | Fixed: a row for a step with no search. Bug M36 |
| D8 | The reader test's entry had a hand-made `run`, `removed` and `work`, under a "never by hand" header; `read.js` cited a file that does not exist | CONFIRMED | Fixed: built with `runOf`, `removedOf` and `workOf`; the citation now names the census in `read.test.js` |

## Questions for the founder (built as approved)

1. **B5. A read that failed, or that made no call, reads to the player like a good read.** Its entry says route
   idea and "Your words were read as an idea, so the research looks for who gets paid." The failure is kept on the
   form (`route.failed`), not in the entry. Should `read_ran` carry `failed`, and which line should such a read show?
   Any new line needs your approval (Q-H).
2. **C1. The reserved shapes hold `checkId` and `updateId`.** The player view would show them. Should a player see
   them, or should the stage that writes those kinds leave them out of the view?

## What the census still cannot see (recorded, not fixed)

The census reads every module under `api/` and `src/` and follows every static import. It cannot follow:
- a load by a name it does not know, such as `eval`, `new Function` or `vm`;
- a store read by a computed collection name;
- a computed import in a test module that never names the folder. A test is never served, and
  `filmRoom/oneDoor.census.test.js` reads tests the same way.

A computed import in any module that is not a test is caught, wherever it is, unless it is the one pinned glob of
JSON files. `scripts/` is read only where a file names the folder, as before: scripts are never served, and two of
them do not parse.
