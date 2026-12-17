# Beta task 2.2, the event record: session 2's build record

Date: Thursday 17 Dec 2026, US Central. Branch `claude/event-record-store`, cut from main at `258f00d4a` (the merge of
pull request 1192), fast-forwarded to `ee2a29d55` (main with 1194 and 1195), and merged with main at `0b2797122` (pull
request 1193, the nightly prices) as `f51da5012`. The founder's "go" for session 2 came with rulings 1 and 2 (17 Dec,
about 1:20 AM). By that go the founder approved one new player line, word for word (ruling 1).

The commits:
- `c98eeabe9`: ruling 1, a failed read's entry and its line.
- `907bfe156`: the store, the six writers inside their own transactions, the route's wiring, the allowlist, the rules
  and their denials test, the switch-off golden's filter and row, and the history and store tests.
- `122a3583c`: an entry the store cannot keep is a gap, never a failed transaction; two rows widened.
- `4bd6a2a15`: review lenses B, C and D.
- `3f4f8124a`: review lens A.
- `b2e671895`: review lens E.
- `8142832fd`: the B, C and D refuter's notes.
- `f51da5012`: main merged in (no conflict).
- `50d435f64`: the A and E refuter's notes. **The code ends here.** Every check below ran on this code.
- The commit that adds this record and the review record. It changes no code.

No model call, no search, no network: $0.

Each claim is marked VERIFIED (a row, a command or a count shown here checked it) or ASSUMED (read and not run).

**Removed text.** By ruling Q-B, no report, build record, commit, test fixture or exam page prints an entry's removed
text. This record gives counts and sizes only. The test rows use sentences written for the rows, never one taken from
a sitting or a player.

## The verdict first

| Check | Result |
|---|---|
| `formPrompt.js`, `formPrompt.pin.test.js` | Byte for byte main's (`git diff` against main is empty). VERIFIED |
| What the form keeps, shows or decides | Unchanged. `form.js` byte for byte main's. The replay of the six saved sittings: 304 of 304 forms the same on main and the branch. VERIFIED |
| The switch off | Nothing written to `ideaEvents`, and every route answer, stored record and test as on main: the three switch-off goldens pass with main's fixtures (`planOff.main.json` byte for byte main's), the Q-E filter and its new row. VERIFIED |
| The six writers | Each writes its entries inside its own transaction, every read before every write, under the real SDK's rule in the tests. VERIFIED |
| A builder that throws | The thing is still written, one log line, one more on the session's `eventGaps`; the player is never blocked. VERIFIED |
| Ruling 1, the failed read | Written by code, its route kept, its reason in `failed`, the approved line; the line passes the word checks. VERIFIED |
| Ruling 2, the reserved kinds' ids | Left as built; noted for stage 3 below. VERIFIED |
| The allowlist | Three new sites, each with its reason; the scan passes. The diff is in the report, whole. VERIFIED |
| The rules | One deny block for `ideaEvents`, the owner included; the denials test passes, and the whole rules suite: 53 files, 959 rows. VERIFIED |
| Planted bugs | 65 planted, 65 caught, each by a row failing on an assertion; the six the go names among them. VERIFIED |
| `vite build`, main against the head | 129 files each, byte-identical; a control word in a new file changes the CSS. VERIFIED |
| `lint:gate` | Exit 0 on an LF snapshot. VERIFIED |
| The review | 5 lenses and 2 refuters: 26 findings, none refuted, none blocking; 18 fixed (15 with a row and a planted bug, 1 with a row only, 2 in words), 8 recorded as limits (review record) |
| The full suite | Runs on the commit that adds this record. A file cannot hold the result of a run on itself, so the result is in the pull request and the report |

## What was built

### The store (`api/_utils/ideaEvents/store.js`)

- `ideaEvents/{entryId}`, one document per entry, append only. The id is the one `model.js` `eventIdOf` derives (the
  schema, the form session, the kind, the step and the attempt).
- One helper, `appendEventsIn(tx, db, build, { uid, sessionId, stepId, kind })` (`store.js:87`). Inside the caller's
  transaction it:
  1. builds the entries (the writer's builder, handed the session the transaction read and the form it writes);
  2. checks them: each is the writer's own player's and form's, no id twice, and every value one the store can keep;
  3. reads each entry's document (`tx.get`), after the writer's own reads and before its first write;
  4. answers `write()`, which the writer calls among its own writes: it creates each entry not there (`tx.create`), and
     leaves one already there as it was (a warning line). It never updates and never deletes.
- A builder that throws, or builds an entry that fails step 2, is a gap (ruling 5 of the go): nothing is read or
  written for the entries, one log line is printed, and the writer adds one to the form session's `eventGaps`
  (`EVENT_GAPS_FIELD`, `store.js:28`, named as the session's other counters are). The line holds the session id, the
  step id, the kind and the error's message, cut to 200 characters; never an entry, never removed text. The builders'
  messages are codes and names only (a census pins every `throw` in the folder).
- What the store can keep (`isStorable`, `store.js:58`): null, strings, numbers, booleans, plain objects under field
  names the database takes, and arrays of those with no hole and no array directly inside. The real SDK refuses the
  rest, at `tx.create` or at commit, with an error the transaction does not retry; checked here, such an entry is a gap
  and the thing is still written (review D1, D3).

### The six writers

Each takes the entries through one optional argument, `events`. A caller that passes none behaves byte for byte as on
main. What compares with main: the three switch-off goldens, whose fixtures are main's byte for byte, and the
research store's and the plan store's own suites, which pass with no row changed. What compares on the branch: a row per
writer runs it with no builder and with one, and checks not one read or write more and the same answer. VERIFIED

| Writer | Where it builds and reads the entries | Where it writes them | The gap |
|---|---|---|---|
| `openOwnWords` | `sharedResearch/store.js:1072` | `:1078` | in the new session it sets (`:1073`) |
| `recordRead` | `:701` | `:718` | in its session update (`:709`) |
| `recordStep` | `:645` | `:668` | in its session update (`:663`) |
| `failStep` | `:756` | `:764` | in its update (`:757`) |
| `savePlan` | `ideaPlans/store.js:118` | `:122` | one update of the form session it reads (`:121`) |
| `stopPlan` | `ideaPlans/store.js:143` | `:151` | it reads the form session before any write (`:146`); one update when it is the player's (`:149`), else a log line |

- **Every read comes before every write**, the entries' reads included. `recordStep` and `recordRead` now work out the
  form they write before their first write (the same call, the same arguments as main; a row pins them), so the
  entries can be built from it before any write.
- `failStep` stays best-effort, as on main: one attempt, the 1.5 s deadline, and it never throws.

### The route (`api/forge/shared-research.js`)

- A builder is handed only on the form's own actions: `openForm` (`:1136`), `stepForm` (`:1195`, `:1235`, `:1337`),
  `readStep` (`:1409`, `:1423`) and `handlePlan` (`:1451`, `:1462`). Those are reached only through `FORM_ACTIONS`,
  admitted only when `sharedResearchFormOnFor(ctx.uid)` (`:1486`). The builder-path open and the non-form failures hand
  none. A census pins every call of the six writers outside the tests: each hands a plain object, and `events` only on
  those four (review B2).
- The player's id is `ctx.uid`, from the signed-in request, or the owner-checked session; never the body. Each writer
  checks the session (or plan) is the player's before it builds.
- A step's attempt is the time `beginStep` stored (`attemptOf`, `:1112`), so a retried transaction builds the same ids
  and a re-run of a failed step is a new attempt.
- No request returns entries to a player. The readers (`read.js`) stay server-side.

### Ruling 1, the failed read

`read_ran` carries `failed` in its detail: the reason code (`no_call`, the turn's reason, `unparseable_output` or
`route_threw`, as the form's route stores it) or null. Such a read is written `by: code`, keeps the route the form took
(an idea), and takes the line the founder approved, `READ_FAILED_LINE` in `words.js`:
"The read of your words did not finish, so the research treats them as an idea."
It passes the same four word checks as the other lines (`words.test.js`). A read that ran is unchanged, `failed: null`.
VERIFIED

### The allowlist and the rules

- `api/_utils/compositionProtectedStoresAllowlist.json`: `ideaEvents/store.js::appendEventsIn` create (1), and
  `ideaPlans/store.js` `savePlan` update (1) and `stopPlan` update (1 to 2), each in a new `_notes_event_record` block
  with its reason. The four research writers carry the gap in the session write they already make, so their counts do
  not move; their notes say so.
- `firestore.rules`: `match /ideaEvents/{entryId} { allow read, write: if false; }`, before the plan file's block.
  `test/rules/ideaEventsDenials.rules.mjs`, in the plan file's pattern: the owner, another player, a privileged account
  and no account are each refused every get, list, query and collection-group query, and every create, update, merge,
  set and delete; a positive control shows the server writes; the file holds one block for the collection.

## Section 3's tests, row by row

All in `api/_utils/ideaEvents/` unless named. VERIFIED (the folder: 5 files, 213 rows pass)
- **The record replays a plan's history in order** (`history.route.test.js`): one ticker form through the route (open,
  read, choice, step, end, a followed plan, a stop) and one idea (open, its read, a step, the player's choice, a step,
  the end, a followed plan, a stop). Every written kind once, in the order it happened, `seq` rising, with its tags.
- **A retried step writes its entry once; two requests at once write no duplicate and lose no entry**
  (`store.test.js`, the races, on `mandateFakeFirestore`, the plan store's race double: versioned documents, retries,
  create-if-absent): a retried transaction, a rival writing the same entry first, a double tap on a step, a read, two
  failures, an open, a save and a stop, and a stop beside a save on one counter. And at the route, a failed step re-run
  under the same id: the failure's entry, then the re-run's, each once.
- **The switch-off golden** (`api/forge/shared-research.planOff.golden.test.js`): stored documents compared without
  `ideaEvents/` (Q-E), plus a row that nothing is written there with the switch off. The questionsOff and universeOff
  goldens, unchanged, also catch an entry or a gap written with the switch off (review B1).
- **No `undefined`** in any stored entry, deep, nor in the stored plan (`planOf`'s output as written).
- **A second player reads none of the first player's entries**; the player reader returns no run tag, no work and no
  removed text (and nothing the route logged holds the removed sentence).
- **The failed read of ruling 1**: its entry, its line, `by: code` (three reasons at the route; five in `model.test.js`).
- **The replay of the six saved sittings**: below.
- **Planted bugs**: below; the six the go names are among them.

## The replay proof

The six saved form sittings (form-a4, -fresh3, -fresh4, -fresh5, form-research-4w, -5w) replayed through each tree's
own route, dry: no model call, no search, $0. Each replay reads only each saved record's `type` and stored session.
No directions pack and no directions sitting folder was read.

| Run | Tree | Forms | Exit |
|---|---|---|---|
| main | `0b2797122`, new main | 304 | 0 for all six |
| branch | `50d435f64` | 304 | 0 for all six |
| branch, counting the record | `50d435f64`, the same replay with a block after each form that counts its entries | 304 | 0 for all six |

- Main against the branch, form by form (the stored form session and its research record): **304 of 304 the same, 0
  differ.** Main against the counting run: the same, 304 of 304. VERIFIED
- The forms that diverge from their saved sitting diverge the same way on both (0, 0, 0, 2, 1 and 2 by sitting, as in
  session 1): main's behaviour, not the branch's.
- An earlier main (`ee2a29d55`) gave the same 304 of 304 against `0b2797122`: the nightly prices touch nothing the
  form reaches.

**The record the replay wrote** (counts only, ruling Q-B): 304 forms, 1,668 entries, 1,668 distinct ids; every form has
entries; 0 gaps, 0 gap counts on any session, 0 `undefined` values. By kind: `form_opened` 304, `read_ran` 288,
`step_ran` 746, `stock_chosen` 165, `form_ended` 165. 229 step entries carry removed items, 297 items in all.
- 304 opens and 288 reads: the 16 ticker forms make no read.
- 746 step entries against the 741 kept steps: the 5 more are the failed steps of the 5 forms that diverge.
- A control on the earlier branch tree (a read builder made to throw, then restored and checked byte for byte): 48 of
  the 64 forms of form-a4 then differ, each at the session's `eventGaps` only; the 16 ticker forms make no read.
VERIFIED

## Planted bugs

The battery (`mutants2.mjs` and `run-mutants2.mjs`, scratch) plants one bug at a time in a snapshot of the commit
(never the worktree), runs the planted file's tests, and restores the file byte for byte (checked by hash); a plant
that adds a file deletes it and checks it is gone. A bug counts as caught only when a row fails on an assertion; a file
that fails to load does not count.

All on `50d435f64`, in one run. The baseline is 229 of 229 rows passing in the files the battery runs.

| Planted in | Planted | Caught |
|---|---|---|
| `ideaEvents/store.js` | 15 | 15 |
| `sharedResearch/store.js` | 14 | 14 |
| `ideaPlans/store.js` | 6 | 6 |
| `api/forge/shared-research.js` | 22 | 22 |
| `ideaEvents/model.js` | 6 | 6 |
| `ideaEvents/read.test.js`, the census | 1 | 1 |
| A new module in the folder | 1 | 1 |
| **All** | **65** | **65** |

The six the go names:
- an entry written outside its transaction: T1, T2;
- a read after a write: RW1 to RW7 (each writer, and `stopPlan`'s gap read), RA1 and RA2 (the refund reads);
- a player id read from the body: B1 to B8 (each path that writes, and the helper);
- an entry updated after it was written: U1, U2;
- an entry written with the switch off: O1 to O4;
- a run tag returned by the player reader: P1 (and P2, P3: removed text, work).

The rest: a builder that throws (G1 to G11: silent, blocking, no gap, each writer's gap), what the store can keep (S1 to
S5), the attempt (A1, A2), the failed read (W1 to W3), and each review fix (RA1 to RA6, RE1 to RE5, RB1, RB2, RF1 to
RF5).

Caught only after work: A1 (an attempt taken from the clock) and S2 (a hole skipped by `every`) survived the first
battery. A1 needed the route row that moves the clock (review A4); S2's first plant had become an equivalent mutant,
so it was pointed at the walk itself. VERIFIED

## Build, lint, rules and censuses

All on `50d435f64`:
- **`vite build` of main (`0b2797122`) and of the head in one tree:** 129 files each, byte-identical.
  - Before the base build, the files the head adds are removed from the tree, and the script checks that they are gone.
  - A control put one utility word on its own line in a new file under `api/_utils/ideaEvents/`. Its build added one
    CSS rule (29 bytes) and so renamed the chunks that point at the CSS.
  - The head's build names the record nowhere: one source map holds the word `ideaEvents`, and it is the hub's own
    function of that name (`src/components/CommandCenter/hub/activityRows.js`), the same file in main's build.

  VERIFIED
- **`lint:gate`** on an LF snapshot of the commit (`git archive`): exit 0. VERIFIED
- **The rules suite** (`npm run test:rules`, the emulator) on an LF snapshot of `f51da5012`: 53 files, 959 rows, all
  pass, `ideaEventsDenials` 6 of 6. `firestore.rules` and `test/rules/` have not changed since (`git diff` empty).
  VERIFIED
- **The censuses and the stores' own suites**, 12 files, with the folder's 5: 17 files, 680 rows, all pass. VERIFIED
  - `compositionProtectedStores.scan`
  - `compositionDerivedWrites.census`
  - `compositionWriterCensus`
  - `researchUniverse.boundary`
  - `sharedResearch/copy.guard`
  - `sharedResearch/formPrompt.pin`
  - `filmRoom/oneDoor.census`
  - `sharedResearch/store` and `ideaPlans/store`, no row changed
  - the three switch-off goldens
- **`formPrompt.js`, `formPrompt.pin.test.js`, `form.js` and `api/forge/__fixtures__/`** against main
  (`0b2797122`): `git diff` empty. VERIFIED

## The full suite

The suite runs once, in WSL, on the commit that adds this record and the review record. It has the same code as
`50d435f64`. Its exit code and its `Test Files` line are in the pull request and the report.

## The review (BUILD_RULES section 2)

The branch changes 16 code, test and rules files (about 1,950 lines); with the two records it is 18 files, so the
review is mandatory on both counts. It is in `docs/audits/20261217_EVENT_RECORD_SESSION2_REVIEW.md`.

## Rows moved, and why

- `words.test.js` and `model.test.js`: the module holds 22 lines, not 21 (ruling 1 adds one); a read's detail holds
  `failed`.
- `read.test.js`, the client rule: a client-side TEST module may reach this folder, because the research store now
  imports `store.js` and two client tests import the store. Only as the start of a chain: a client module that imports
  such a test is reported, and so is a client module whose name holds "test" (planted pair; review E7).
- `read.test.js`, "the walk is alive": `history.route.test.js` now reaches the readers too.
- `shared-research.planOff.golden.test.js`: the golden compares `docs` without `ideaEvents/`, plus the new row (Q-E).
  The fixture is main's, byte for byte.

## Known limits

- **The owner can read `eventGaps`** straight from their own session document (the rules let a player read their
  sessions). No route answer shows it. It is a count, never an entry.
- **The entries' reads are one at a time** (1 to 3 round trips per writer), inside `failStep`'s one 1.5 s attempt too.
  `tx.getAll` would be one call; neither test double has it (reviews D4, A7).
- **A lost failure loses its entry.** When `failStep` itself fails (its deadline, a database error), the failure is not
  noted, as on main, and its entry goes with it; no gap is counted, because the transaction that would count it is the
  one that failed. The step stays `running` until it is treated as failed.
- **A gap's log line repeats on a retry** (each transaction attempt builds again); the session's count, written once,
  is the truth (review A6).
- **A failed step's time** on its entry is taken just before `failStep`; the form's failed step takes it inside the
  transaction, so the two can differ by a few milliseconds (review A9).
- **The shared test doubles do not refuse a read after a write.** The event tests wrap them (`strictTx`, `strictDb`) so
  the writers run under the SDK's rule; other suites do not. Reported as a follow-up, not changed here.
- **The storable rule is stricter than the database** (a Date, for one, is a gap). Stricter only ever makes a gap.
- **Commit `907bfe156`'s message** says "which no answer shows"; it means no route answer (review C2). Not rewritten.

## Notes for the next tasks

- **Ruling 2 (C1):** the reserved kinds' detail shapes are left as built (`model.js` `RESERVED_EVENT_KINDS`). The stage
  that writes those kinds (stage 3) rules what a player sees of them, including the ids they carry (`checkId`,
  `updateId`).
- **Task 2.3, the $10 cap's session 2**, which adds a reservation inside `beginStep`, `recordStep`, `recordRead` and
  `failStep`: see the report's list; in short, its reads go before each writer's first write, which now comes after the
  entries' reads; `beginStep` writes no entry, and its `startedAt` is the attempt every entry id of the step hangs on.
- **Stage 3**, the nightly check: see the report's list.

## Left alone

- No screen and no request returns entries to a player.
- The shared test doubles (`srFirestore.js`, `mandateFakeFirestore.js`).
- No backfill: forms before this merges, or before the switch admits a player, have no entries.
