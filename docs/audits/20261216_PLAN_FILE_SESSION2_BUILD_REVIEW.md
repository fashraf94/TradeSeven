# Beta task 2.1, the plan file: session 2's build and its review

Date: Wednesday 16 Dec 2026, US Central. Branch `claude/plan-file-store`, cut from main at `c68aae5d` (the merge of
pull request 1187, session 1), which also held pull requests 1185 (the peer map, revision 1.3) and 1186. The founder's
"go" for session 2 came at about 3:30 PM. Main moved twice while I worked, and I merged it each time:
- pull requests 1188 and 1189, merged about 4:07 PM; I merged them at `6cc00b50`;
- pull request 1190 (the directions sitting), merged 6:22 PM; I merged it at `d9d4c1b7`.

None of the three touches a file of this branch. Pull request 1190 changed two shared-research test files
(`formPrompt.pin.test.js` and `shared-research.formRead.route.test.js`), eval scripts and `.gitignore`. It changed no
production code: `git diff --quiet 4db16cc76 f5afa46e4 -- api src ':(exclude)*.test.*'` exits 0. I ran the full suite,
the build pair and `lint:gate` again on the merged head.

No model call, no search, no network: $0. `SHARED_RESEARCH_FORM_MODE` stays `'off'` (src/config/sharedResearchFlags.js:165),
so nothing here is reachable in production. No deploy of any kind; no rules deploy is needed (the two new blocks equal
the default deny). No directions pack or directions sitting folder was read. Each claim is marked VERIFIED (a row, a
command or a count shown here checked it) or ASSUMED (read and not run).

**This branch changes `api/_utils/compositionProtectedStoresAllowlist.json`, the file that guards every store.** Its
diff is below, whole.

## The verdict first

| Check | Result |
|---|---|
| The change | 11 files, +3,411 / −4 against main `f5afa46e` (`git diff --shortstat f5afa46e4 d9d4c1b7b`). Over BUILD_RULES §2's threshold, so the multi-lens review below ran. VERIFIED |
| The store | `api/_utils/ideaPlans/store.js`: savePlan, stopPlan, readPlan, listPlans. One transaction per save and per stop, every read before every write; savePlan reads four documents. VERIFIED by store.test.js (50 rows) |
| The `plan` action | `api/forge/shared-research.js:1410-1427`, admitted through `FORM_ACTIONS` (:1433) on exactly the form's condition (:1447); not in `ACTIONS` (:1431); no GET branch. VERIFIED by the route rows and the golden |
| The switch off (rule 4) | The golden, written by its test on main's code, equals the branch's answers, headers, log lines, reads, writes and stored documents, in key order, with the switch off and for a player off the allowlist. Written on main `4db16cc7`; main's production code is the same at `f5afa46e`. VERIFIED |
| Rule 6 | The player's id is the token's alone; a stranger's plan answers as a missing one, whole answer for whole answer; a route row proves the body keys read are only action, op, sessionId, planId and rev. VERIFIED |
| The rules | Two explicit deny blocks; `npm run test:rules` from an LF snapshot of `1bc4ec20`: 49 of 49 files, 900 of 900 rows, exit 0; the new denials file 11 of 11. The rules files have the same blobs at the head. VERIFIED |
| The review | Four finding lenses and four refuters, the mutation lens last: 21 findings after merging duplicates; 14 CONFIRMED (2 fixed in code, 12 by rows or a title), 5 REFUTED, 2 split. No blocker. VERIFIED |
| Mutation battery | 70 of 70 killed at `8623a7ef`: the session's 62 and the 8 bugs of lens M's own that had passed the rows at `6cc00b50`. At `cd9e1651`, the five mutants that its one new row and one changed row touch: 5 of 5. VERIFIED |
| Full suite (Linux, WSL) | Exit 0 at the merged head `d9d4c1b7`: Test Files: 1824 passed, 16 skipped, of 1840; Tests: 46206 passed, 231 skipped, of 46437. Also exit 0 at `cd9e1651`, before main's 1190. VERIFIED |
| `vite build` | Main `f5afa46e` and the merged head `d9d4c1b7` both build (exit 0), 129 files each, every file byte-identical; the control differs, as it must. The same held for `4db16cc7` against `cd9e1651`. VERIFIED |
| `lint:gate` | Exit 0 at `d9d4c1b7` and at `cd9e1651`. VERIFIED |
| Fenced files | None called, none edited (BUILD_RULES §1). `form.js`, `formRoute.js`, `formPrompt.js`, `formSchema.js`, `formWords.js`, `model.js` and `words.js` are main's, byte for byte. VERIFIED: `git diff --quiet c68aae5d9 d9d4c1b7b -- <those files>` exits 0. No commit of this branch edits them or the prompt pin file `formPrompt.pin.test.js`. Main's 1190 changed the pin file; the merged head carries main's version, and the suite ran it |

## What was built

| File | What it holds |
|---|---|
| `api/_utils/ideaPlans/store.js` (new) | `savePlan` (:84), `stopPlan` (:120), `readPlan` (:139), `listPlans` (:147); `planRefOf`, `planIndexRefOf`, `isOwnedPlan`, `followingOf`, `planRowOf`. It writes what `planOf` and `stoppedPlanOf` return and builds no plan field of its own. |
| `api/forge/shared-research.js` | The import (:95), `handlePlan` (:1410-1427), `FORM_ACTIONS` (:1433), the admission line (:1447). |
| `api/_utils/sharedResearch/copy.js` | `...PLAN_REFUSAL_LINES` (:52), imported from `../ideaPlans/model.js` (:12). No line is written twice. |
| `api/_utils/compositionProtectedStoresAllowlist.json` | Four write-site keys at 1 (:416-419) and `_notes_plan_file` (:891-892). |
| `firestore.rules` | Deny blocks for `ideaPlans/{planId}` (:1447) and `ideaPlanIndex/{uid}` (:1451), after `sharedResearchQuota` (:1434). |
| `test/rules/ideaPlansDenials.rules.mjs` (new) | The owner, another user, privileged claims and no sign-in cannot get, list, query, create, update, merge or delete a plan or a counter; a positive control; the posture rows. |
| `api/_utils/ideaPlans/store.test.js`, `__fixtures__/planForms.js` (new) | 50 rows on `mandateFakeFirestore` (versioned documents, a read-set check at commit, retries, a barrier); the forms are made by the form's own functions. |
| `api/forge/shared-research.plan.route.test.js` (new) | 34 rows at the route (the switch on, and off where a row says so). |
| `api/forge/shared-research.planOff.golden.test.js`, `__fixtures__/planOff.main.json` (new) | The switch-off golden (6 rows). |

Functions called, not edited (rule 8): `planOf`, `stoppedPlanOf`, `PLAN_REFUSAL_LINES` and the constants
(ideaPlans/model.js, session 1); `sessionRefOf`, `shapeIn` (sharedResearch/store.js); `isOwnedSession`, `refuse`
(sharedResearch/session.js); `researchWorkRefOf` (researchRecords/store.js); `isHostId`, `isOwnedRecord`
(researchRecords/model.js); `sharedResearchFormOnFor` (sharedResearch/gate.js). None is fenced.

### The save, in order (GO §2.1, "Order as in Q5")

1. The id: `isHostId(sessionId)` or `400 invalid_request`, before any read (store.js:86).
2. Four reads in one transaction: the session (:91), its research record (:95), the plan (:96), the counter (:97).
3. The session is the caller's and is the one stored at that id, or `404 session_not_found` (:93).
4. A plan for this form is answered first and nothing is written: a repeat, also at the limit, also an ended plan
   (`replay: true`) (:99-102). A stranger's plan at that id is never answered (:100).
5. The shape (:103), the record (:104), the choice and the finished state (planOf, :105-106), the limit (:108-109).
6. ONE `tx.create` of the plan (:110) and ONE `tx.set` of the counter (:111).

### The stop

A missing and a stranger's plan answer alike, `404 plan_not_found`, before the rev is looked at (:128). An ended plan is
answered unchanged, whatever revision is sent (:129). A stale rev is `409 plan_stale` with the plan (:130). Then ONE
`tx.update` (stoppedPlanOf) and ONE `tx.set` of the counter with only its own id removed (:131-133).

### The list, and the scale note (ruling R5)

A query by the player's id alone (store.js:149), filtered to the caller's own plans, sorted in code: followed first,
then newest first by `createdAt`, then by plan id. `following` is counted from the same rows. **Scale note:** the list
reads every plan of the player, with no cap and no composite index. A plan needs a finished form, and a player opens at
most `PER_DAY` investigations a day, so a pilot player's plans are few. A cap, a page or an ordered query (with its
index) is for the day that stops being true.

### Refusals (Q7)

`plan_no_choice` 400, `plan_not_finished` 400, `plan_limit` 409, `plan_stale` 409 with the current plan, `plan_not_found`
404 for a missing plan and for another player's alike. The `message` is the fixed line, through copy.js's spread of
`PLAN_REFUSAL_LINES`. Also: `session_not_found` 404 (a missing or a stranger's session, or one whose record is not its
own), `invalid_intent` 400 with reason `shape` (not a form), `invalid_request` 400 (a malformed request).

### Choices the letter does not name (each pinned by a row)

- The session's owner is checked before the existing plan, so a stranger's session never reveals a plan.
- A session whose own `sessionId` field is not the id it is stored at is `session_not_found`.
- A research record that is missing, a stranger's or another session's is `session_not_found`, never a server error.
- A closed session (completed, abandoned) whose form is complete can still be followed.
- A `rev` that is not an integer of at least 1 is `400 invalid_request` at the route (as `handleCard`'s
  `Number.isSafeInteger(body.rev)` at :939 is). Every real revision on an ended plan answers it unchanged.
- A retried stop answers `{ plan, replay: true }`, the plan unchanged (Q7's table named `replay` for the save only).
- A counter that exists but is not the caller's fails closed (a server error), from the review (T2).
- An action is a form action only when it is a string, as main's `body.action === 'form'` was (P1).

## The allowlist diff, whole

This file guards every store. The diff against main `f5afa46e`, whole (`git diff f5afa46e4 d9d4c1b7b -- api/_utils/compositionProtectedStoresAllowlist.json`, the same hunks as against `4db16cc7`; each note is one long line):

```diff
@@ -413,6 +413,10 @@
     "api/_utils/sharedResearch/store.js::failStep::set::unresolved": 2,
     "api/_utils/sharedResearch/store.js::recordRead::update::unresolved": 2,
     "api/_utils/sharedResearch/store.js::recordRead::set::unresolved": 2,
+    "api/_utils/ideaPlans/store.js::savePlan::create::unresolved": 1,
+    "api/_utils/ideaPlans/store.js::savePlan::set::unresolved": 1,
+    "api/_utils/ideaPlans/store.js::stopPlan::update::unresolved": 1,
+    "api/_utils/ideaPlans/store.js::stopPlan::set::unresolved": 1,
     "api/_utils/practiceField/entry.js::cancel::update::unresolved": 1,
     "api/_utils/practiceField/entry.js::enterIdea::update::unresolved": 1,
     "api/_utils/__fixtures__/deployHarness.js::makeDeployDb::create::unresolved": 1,
@@ -883,5 +887,8 @@
   },
   "_notes_direction_way_in": {
     "api/_utils/sharedResearch/store.js::recordRead": "Beta task 1.5, a typed direction as a way in (build review docs/audits/20261214_DIRECTION_WAY_IN_BUILD_REVIEW.md). HUMAN REVIEW: ONE runTransaction, every read before every write: the owner's session (sharedResearchSessions/{sessionId}), its research record (researchWork/{researchWorkId}) and, only when a refund is due, the player's quota document (sharedResearchQuota/{uid}) and the app's (sharedResearchQuota/_global). Refused before any write unless the session is the caller's and open, its record open, and its last step this step id, still running. Then at most ONE tx.update of the record (the read's model turn added to its telemetry, the same turnPatch recordStep uses), ONE tx.update of the session (the form's route, lastStep completed, and on a none form its one exchange, the route's own line), and, when no model call was made and the call was counted on this ET day, at most two tx.set refunds of one step call each (the player's and the app's, never under zero): the same writes as failStep's refund. Two update sites and two set sites, on the session, the record and the quota documents only; no protected store. Unresolved because the refs come from sessionRefOf, researchWorkRefOf and quotaRefOf inside a transaction, as recordStep's and failStep's do."
+  },
+  "_notes_plan_file": {
+    "api/_utils/ideaPlans/store.js::savePlan + stopPlan (create, set, update)": "Beta task 2.1, the plan file, session 2 (the founder's go of 16 Dec 2026; Phase 0 answer Q8, rulings R3 to R7; build review docs/audits/20261216_PLAN_FILE_SESSION2_BUILD_REVIEW.md). HUMAN REVIEW: ONE runTransaction per call, every read before every write. savePlan reads FOUR documents: the owner's form session (sharedResearchSessions/{sessionId}), its research record (researchWork/{researchWorkId}, which the builder takes, ruling R1), the plan (ideaPlans/{planId}, its id the session's id) and the player's counter (ideaPlanIndex/{uid}). It writes nothing when the plan exists (that plan is answered, replay: true), when the session is not the caller's or not a form, its record not its own, the form has no chosen stock or is not complete, or the player already follows PLAN_FOLLOW_MAX plans. Otherwise it writes ONE tx.create of the plan (model.js planOf's record, whole) and ONE tx.set of the counter (the plan id added). stopPlan reads the plan and the counter. It writes nothing unless the plan is the caller's (a missing plan and a stranger's answer alike), it is still followed (an ended plan is answered unchanged) and the rev sent is the plan's. Then it writes ONE tx.update of the plan (model.js stoppedPlanOf: status ended, rev + 1, one story line) and ONE tx.set of the counter (the plan id removed). Two create or update sites and two set sites, on ideaPlans and ideaPlanIndex only. NOT a composition-protected store: both are the plan file's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from planRefOf and planIndexRefOf inside a transaction, as recordStep's do. Reached only through the `plan` action of api/forge/shared-research.js, while SHARED_RESEARCH_FORM_MODE admits the player."
   }
 }
```

The scan (`compositionProtectedStores.scan.test.js`), run alone as soon as the store existed, listed exactly these four
keys as unlisted; with them, 30 of 30 pass. VERIFIED

## The rules diff, whole

`git diff f5afa46e4 d9d4c1b7b -- firestore.rules` (the same hunk as against `4db16cc7`):

```diff
@@ -1435,6 +1435,23 @@ service cloud.firestore {
       allow read, write: if false;  // Admin SDK only
     }
 
+    // Beta task 2.1, the plan file (build review
+    // docs/audits/20261216_PLAN_FILE_SESSION2_BUILD_REVIEW.md): ideaPlans/{planId}
+    // is one player's plan, and ideaPlanIndex/{uid} the player's counter of the
+    // plans they follow. Both are written only by /api/forge/shared-research
+    // through the Admin SDK, inside one transaction, and read there for the
+    // signed-in player. Nothing about a plan is readable from the client, the
+    // owner included (the build prompt's rule 6). These blocks equal the default
+    // deny below, so deploying them changes nothing live. Proven by
+    // test/rules/ideaPlansDenials.rules.mjs (npm run test:rules).
+    match /ideaPlans/{planId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
+    match /ideaPlanIndex/{uid} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
     // ═══════════════════════════════════════════
     // AGENT LEARNING SYSTEM — L1 Foundation (DARK-INERT)
     // Architecture V1.3 (FROZEN), T13: learning evidence is a
```

## The review (BUILD_RULES §2)

Each reviewer worked on its own `git archive` snapshot (LF, `node_modules` linked), read-only on git and on the shared
tree, briefed with the founder's texts verbatim (the GO, the build prompt, rulings R1 to R10, Q5 to Q8). The finding
lenses and refuters 1 to 3 ran on `ca55d888`; the mutation lens ran last, on its own tree, at the frozen head `6cc00b50`, and refuter 4 judged its findings there.

| Lens | What it hunted | Findings |
|---|---|---|
| T, transactions and races | Reads before writes on the real SDK's semantics; every interleaving; retries | T1, T2, T3 (nits) |
| P, privacy and rule 6 | Ids from the body under any name; stranger versus missing; the rules tree; ids checked before paths | P1 (nit) |
| D, the dark switch | Rule 4 byte for byte; the golden's provenance and strength; copy.js's graph; the allowlist and rules diffs | D1, D2, D3, D4 |
| L, the letter and test integrity | GO §2 items 1 to 8; rows that cannot fail; comments and titles | L1 to L10 |
| M, mutation (last) | The battery (62) plus 20 mutants of its own | M1 to M6 (test gaps; no code defect) |

### Findings and what was done

| ID | Finding | Refuter | Done |
|---|---|---|---|
| P1 = D3 = L7 | With the switch on, `Object.hasOwn(FORM_ACTIONS, body.action)` admitted an action sent as an array (`['form']`, `['plan']`); main compared `=== 'form'` | CONFIRMED, nit | Fixed: `typeof body.action === 'string' &&` (shared-research.js:1447); a route row and two golden requests |
| T1 = L5 | The route refuses a malformed rev before the store, narrowing "whatever rev it sends" | REFUTED: Q5 defines rev as an integer from 1, and every revision on an ended plan answers it unchanged; dropping the check would make a malformed rev on a followed plan say "changed in another tab", the false line R7 exists to prevent | Kept; listed above as a choice |
| T2 | A counter that is not the caller's read as empty (a sixth plan; a stop wiping the others' ids); unreachable today | CONFIRMED, nit | Fixed: it fails closed (store.js:51-55); rows |
| T3 | Ids like `__x__` pass `isHostId`; real Firestore reserves them | REFUTED for this task: `isHostId` is unchanged and used the same way at 9 sites on main; plan ids are server-minted UUIDs | Found outside this task (below) |
| L10 | A retried stop answers `replay: true`; Q7's table names it for the save only | REFUTED: the plan is answered unchanged | Listed above |
| D1 | No test pins "no GET branch" | CONFIRMED, should-fix | Rows: three GETs in the golden; a route row, switch on and off, where a GET naming a plan answers, reads and writes as a bare GET |
| D2 | The golden cannot see headers, logging, rate-limit counting or key order | Split: key order and headers CONFIRMED (gaps in the proof); logging and rate-limit counting REFUTED (outside rule 4's letter; equal by trace) | All four now covered: headers and log lines per request, comparison as JSON text, a per-player limit row |
| D4 | copy.js is no longer pure data (its graph grew to 47 modules) | Structure REFUTED (the GO requires the import; nothing new reaches a client bundle; no cycle); the header a nit | The header reworded (copy.js:6-10) |
| L1 | Body-id rows cover only some names and ops | CONFIRMED, narrowed | Rows: ten names on every op, both ways; a Proxy body proving the only keys read are action, op, sessionId, planId, rev |
| L2 | No row proves "A stopped plan stays readable" | CONFIRMED | Row |
| L3 | No row proves "the finished state, the limit" | CONFIRMED | Row |
| L4 | The allowlist note and the rules comment cite this record before it existed | REFUTED at that head; a push check | This record, under exactly that name, in the same push |
| L6 | Race barriers change two documents | REFUTED: the log rows kill every plant | Three single-document rows added anyway |
| L8 | No row pins three of my own choices | CONFIRMED, nits | Rows |
| L9 | A title claimed more than its row | CONFIRMED, nit | Retitled |
| M1 | No route row pins the save and stop time to the request's own (a time minted at module load passed) | CONFIRMED, nit (the lens said should-fix) | Row under fake timers |
| M2 | With the switch on, an action that is an inherited name (`toString`, `__proto__`) admitted by `in` passed: no answer, or a 500 | CONFIRMED, nit | Row: five inherited names answer as an unknown action, with no read |
| M3 | Widening the string check to every action passed; main runs a legacy action sent as an array (`Object.hasOwn` reads `['close']` as `'close'`; refuter 4 ran main's route file) and the head keeps that | CONFIRMED, nit | Row, switch off and on: `['close']` answers as `'close'` |
| M4 | Owner checked on `userId` alone at the save's replay, the read and the stop passed (a document of the caller's with another schema or an unknown status) | CONFIRMED, nit; no privacy exposure | Rows for save, read and stop |
| M5 | The record checked before the shape passed; refuter 4: a player's own framing session (`researchWorkId: null`) would then answer 404, not Q7's `400 invalid_intent` | CONFIRMED, nit | Rows: a non-form session with its record gone; the framing session (made by `framingSessionOf`) |
| M6 | The record read with no id guard passed: the fake mints an id where the real SDK's `doc()` throws (from the installed source; a 500, not a 404) | CONFIRMED, nit | An `sdkLike` wrapper that refuses a bad id as the SDK does; the no-record-id row and the framing row run on it |
| O17, O18 | Lens M's calls: the legacy actions spread into `FORM_ACTIONS` is killed by the legacy route rows (206 failures in 12 files); the save's route id check removed is equivalent (the store refuses the same, first) | Both upheld | None |

### The mutation battery

The builder's battery (`mutate2.mjs`) plants one bug at a time in store.js, shared-research.js or copy.js, runs the five
plan test files, restores the file and checks its hash. It grew in three steps:
- 40 mutants before the review, of which 37 were killed. The 3 survivors (A3, A3c, G1) got rows, and then all 40 were killed.
- 22 more after the review round. These were the finding lenses' plants that had survived at `ca55d888`, plus one
  mutant for each of the two new guards (V1 the string check, V2 the counter failing closed).
- 8 more after lens M (V23 to V30).

| Run | Head | Result |
|---|---|---|
| Lens M, the battery | `6cc00b50` | 62 killed of 62 |
| Lens M, its own mutants | `6cc00b50` | 20 planted: 10 killed; 8 test gaps (M1 to M6); 1 equivalent (O18); 1 killed outside the plan files (O17) |
| Refuter 4, lens M's kill rows | `6cc00b50` | All 12 pass on the head; each fails only under its own mutant, with the assertion it names |
| The battery with lens M's rows | `8623a7ef` | 70 killed of 70 |
| The mutants touched by the last test commit | `cd9e1651` | V26, V30, A3, A3c, G1: 5 of 5 |

The battery covers the four planted bugs that GO §2.7 names:
- a counter read outside the transaction (F1; G13 for the stop);
- a player id read from the body (F2; V3 to V7, on every op and under names no row sends);
- a limit checked by query (F3);
- a foreign plan answered differently from a missing one (F4a, F4b; G3).

Every one of them is killed at `8623a7ef`.

## Found outside this task (not fixed)

- `isHostId` (researchRecords/model.js:112) admits ids that real Firestore reserves (`__x__`). A crafted request with
  such an id would most likely get a server error where a fake answers `not_found`; the same holds for the form's own
  actions today. For whoever owns `isHostId`. ASSUMED (no emulator or live database here).
- copy.js now carries model.js's import graph. Moving `PLAN_REFUSAL_LINES` and `PLAN_FOLLOW_MAX` into a leaf module would
  shrink it, but that edits an accepted session 1 file; not done.

## The tail

Each check below names the commit it ran on. `d9d4c1b7` is `cd9e1651` merged with main `f5afa46e`. After `d9d4c1b7`, the
only commit is this record, a single new Markdown file. No test reads or lists `docs/audits`, and Tailwind's content is
`index.html` and `src/`. So every check holds for the pushed head.

| Check | Commit | How | Result |
|---|---|---|---|
| Full suite | `d9d4c1b7` | WSL, as below; 6:31 to 6:38 PM | Exit 0. Test Files: 1824 passed, 16 skipped, of 1840. Tests: 46206 passed, 231 skipped, of 46437 |
| Full suite | `cd9e1651` | WSL, a private worktree of `~/pd-ci`, Node v20.20.2, the lockfile matching the install, `TZ=UTC`, `--maxWorkers=8`, under `flock /tmp/pd-suite.lock`; 6:16 to 6:25 PM | Exit 0. Test Files: 1823 passed, 16 skipped, of 1839. Tests: 46163 passed, 231 skipped, of 46394. `writeTapeDay.test.js` passed on this run (GO §4); no Film Room file was touched |
| `vite build` pair | `f5afa46e` against `d9d4c1b7` | As below | Both exit 0, 129 files each, `diff -rq` empty, hash lists identical; the control differs |
| `vite build` pair | `4db16cc7` against `cd9e1651` | One tree, each dist moved out before the next build; every file compared | Both exit 0, 129 files each, `diff -rq` empty, hash lists identical |
| The build's control | `cd9e1651` + one planted line | `// control: table-cell` appended to the new store.js, built, then restored | The build differs (a `table-cell{display:table-cell}` rule appears), so the pair could have seen a class minted from the new files; tree clean after |
| `lint:gate` | `d9d4c1b7`, and `cd9e1651` | `eslint . --config eslint.gate.config.js --max-warnings 0` | Exit 0 |
| `npm run test:rules` | `1bc4ec20` (LF snapshot, Windows emulator) | Whole rules suite | Exit 0, 49 of 49 files, 900 of 900; `ideaPlansDenials.rules.mjs` 11 of 11. At `d9d4c1b7` `firestore.rules` (9e94f3d4), the denials file (36fb657a) and `vitest.rules.config.mjs` (6672582e) are the same blobs, and nothing in the rules area changed after `1bc4ec20` |
| Protected-store scan, alone | the store's commit, then each head | `compositionProtectedStores.scan.test.js` | Before the allowlist edit it listed exactly the four keys; after it, 30 of 30 |
| Census sweep (Windows) | `6cc00b50` | The 78 census files and the plan tests, `TZ=UTC`, 8 workers | 79 of 81 files. The two reds are known to fail only on Windows (path separators): `fantasyTimesConsensus.n4` and `agentReadCensus.guard`. Both pass in the Linux suite above |
| Planted-bug battery | `8623a7ef`, then `cd9e1651` | Above | 70 of 70; then 5 of 5 |

The GO's rules held throughout:
- $0: no model call, no search, no network (beyond `git fetch`).
- No deploy.
- `SHARED_RESEARCH_FORM_MODE` is `'off'` at the head (src/config/sharedResearchFlags.js:165).
- No directions pack or directions sitting folder was read.
