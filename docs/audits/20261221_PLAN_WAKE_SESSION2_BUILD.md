# Beta task 3.1, what wakes research: session 2's build record (the store, the nightly job, the fences)

Dates: 21 and 22 Dec 2026, US Central. Branch `claude/plan-wake-job`, cut from main at `ffc4415c4` (the merge of pull
request 1200, the scheduler guard). The founder's go for session 2 ("Task 3.1, what wakes research: session 1 accepted,
the rulings, and 'go' for session 2", 21 Dec 2026) accepted session 1 and ruled on its questions; the build prompt and
rulings R-1 to R-14 stand under it. On 22 Dec the founder accepted this build and answered its four questions; the three
changes those answers asked for are in sections 3 and 4. The review of this build is `20261221_PLAN_WAKE_SESSION2_REVIEW.md`. A fresh
session on a different model than the builder's reviewed it as well, on 22 Dec: no blocker, five findings, all five fixed.
**One fix changes a rule accepted in session 1; the founder confirmed the change on 22 Dec: section 4, item 7.**

No model call, no search, no vendor call, no read of the live database, no rules deploy: $0. The earnings read is
injected in every test.

## 1. The verdict first

| Check | Result |
|---|---|
| Session 2 built | Yes: the store, the job, the reader for task 3.2, the "check now" write, the fences, the summary script |
| The full suite (Linux, Node 20, UTC, 8 workers) | Exit 0: `Test Files 1909 passed, 16 skipped (1925)`; 48,844 tests passed, 231 skipped. On `5b1daf69d`, main's `644f0cf08` merged in. After it only one file of the emulator suite (`test/rules/planWakeStore.rules.mjs`) and the two records changed |
| The emulator suite (`npm run test:rules`, Linux) | Exit 0: `Test Files 59 passed (59)`, 1,042 tests, on `5b0953417`. Its run before that had one failure, the emulator's own: the review record, last heading |
| Lint and the app's build | `lint:gate` exit 0. `vite build` exit 0, for main (`644f0cf08`) and for the branch |
| The switch-off check | VERIFIED on the real modules, nothing mocked (`api/cron/plan-wake.dark.test.js`): no database handle, no request, no key read, nothing printed; the answer is exactly `{ skipped: true }`. Without the scheduler's secret: 401 |
| What the browser loads | Unchanged: every shipped file is the same as main's, byte for byte, but the source maps (they name the build's folder) |
| No plan changed, no event written | VERIFIED: on all 32 replayed nights the job writes only `ideaWakes`, `ideaCheckRequests` and `ideaWakeNights`; neither the plan store nor the event record is among the modules it can reach |
| The founder's three changes of 22 Dec | Made. The new expectations were written by hand first; on the old code 41 rows failed: the 40 named beforehand, and one more night of plan Q4 (section 3). All pass now |
| The fresh review, on another model (`claude-sonnet-5-6`) | No blocker. Five findings, each confirmed here, all fixed, 16 rows written first (the review record, last heading) |
| Planted bugs | All 172 caught: 96 in the store, the job, the reader and the request, 27 in the three changes, 19 in the fresh review's fixes, and 27 that edit a real file (the fences), all on the final code; and 3 that open a store to clients, whose file has not changed since. The unplanted controls pass |
| Fenced files | None edited. None called: the job calls `isCronSecretValid`, `researchFormAdmissionOf`, `readEarningsDates` and the peer map's two readers |

## 2. What was built

| File | What it does |
|---|---|
| `api/cron/plan-wake.js` | The job: the one guard, the switch, the wiring. `45 11,12 * * 2-6` UTC, which is 5:45 and 6:45 AM Central in winter, 6:45 and 7:45 AM in summer, Tuesday to Saturday |
| `src/config/planWakeFlags.js` | `PLAN_WAKE_ENABLED`, false |
| `api/_utils/planWakes/run.js` | One run of a night, in order: which night, the reads, each owner's admission once, the earnings in batches of 30, the decision (session 1's `decideNight`), each plan's writes in a transaction of its own, the night's document last |
| `api/_utils/planWakes/store.js` | Every read of the read contract; `applyPlanWrites`, `recordNight`, and `closeWakesIn` for task 3.2 |
| `api/_utils/planWakes/requestStore.js` | `requestCheck`: a player's "check now", kept in one transaction. Nothing calls it: its route action is task 3.3's |
| `api/_utils/planWakes/reader.js` | For task 3.2: `readWokenPlans`, `readWokenPlansOf`, `readWake` |
| `scripts/plan-wake-night.mjs` | One night's summary, read only, for the founder to run once the job is on. Never run by this session |

**The night.** The latest session whose close is at least eight hours behind the clock, from the calendar of record. A
complete night is never written again, and neither is a night older than the newest on record. A run cut off before the
night's document leaves none, and the next run decides the whole night again, writing only what is missing.

**One plan's writes** go in one transaction, all or none, and only while the plan's `rev` is the one they were decided on,
each new wake does not exist yet, and each changed wake is still in the state that was read. Anything else writes nothing
for that plan, is counted by its reason, and leaves the night `partial` for the next run. One case is no failure: another
run of the same night left these writes there already; if it read other dates, this run's are added beside them. The run stops waiting for a plan's writes in time to write
the night's document.

**A night is `partial`** while a symbol was not read or a plan's writes were not applied. The next run asks only for the
symbols not read yet. Most nights have two runs, an hour apart. A night before a holiday has four, over two mornings:
Thursday 24 Dec 2026 is decided by Friday's and Saturday's runs.

## 3. The founder's ruling D-10: no check for a report from before the plan existed

An earnings wake needs the report's session to be on or after the session the plan was made (`rules.js`). The ruling of 21
Dec asked it of a late wake; the answer of 22 Dec asks it on the report's own night too. It is asked only where no wake of
that report is stored: a stored one was made while the report was still ahead. The rule version stays `plan-wake/1`: no
night has ever been decided outside a test. The changed nights were written by hand before the first run, both times.

| Replayed plan | Before | Now |
|---|---|---|
| Q1, made Mon 7 Dec; its stock reported 3 Dec, its peer 1 Dec | Woken, late, on its first night | Not woken for them; first check on night 19 |
| Q2, made Sat 12 Dec; its stock reported Fri 11 Dec | Woken, late | Not woken for it; first check on night 23 |
| Q3, made 15 Dec at 8 PM Central; the report is that session's, and its read failed that night | Woken, late | The same: the report is not before the plan's session |
| Q4 (added 22 Dec), made Wed 9 Dec at 3 AM Central, before that morning's run; its stock reported Tue 8 Dec | Woken, on time, on its first night (15), then checked every fifth session from there: nights 20, 25 and 30 | Not woken for it; first check on night 21, then 26 and 31 |

No other plan's nights changed. **Paid checks per plan per 21 sessions: 4.33, as before,** with three peers and with none
(63 replayed sessions). **New plans that no longer get a first-night check: 20 of 63 (31.7%) with three peers, 5 of 63
(7.9%) with none.** Another 4 of 63 and 1 of 63 still get one, because the report was on the very session the plan was
made: that is the ruling's letter.

The answer of 22 Dec touches only plans made between midnight Eastern and that morning's run. One such plan for each of
the same 63 sessions: 4 of 63 with three peers and 1 of 63 with none got a first-night check until then, and none does now.

## 4. Choices the go left open, and the founder's answers of 22 Dec

1. **The night's record while a run is still to come (answered: acceptable as built, nothing changed).** The go says the night's record stays counts only,
   and also that the second run reads only the symbols the first did not. The second needs the first run's answers kept
   somewhere. They are kept in the partial night's own document until the next run: report dates, timings and fiscal
   periods, under a hash of each symbol (someone with the list of symbols could work the hash back). No player, plan or
   wake is named. The last run scheduled for the night clears them. If that run never comes, or fails, they stay in that
   one document, because a past night is never rewritten.
2. **D-10's edge (answered: close it; done).** A plan made between midnight Eastern and that morning's run, whose stock
   reported in the night's session, was woken on time and paid for. The same test now runs on time and late (section 3).
   A plan whose making cannot be read gets no wake on the report's own night either, under `plan_made_unreadable`: "the same
   test" is read to include that half of it.
3. **What the calendar once said (the go's note b; answered: keep every date read, with its night; done).** An earnings
   wake has one new field, `datesRead`: `[{ night, dates }]`, the dates its symbol's schedule showed each night it was read,
   inside the window read (five sessions back to fifteen ahead). No other field changed its meaning. The choices in it:
   - *Every night, not only the nights a date changed.* A list of changes could not tell "the same date" from "the read
     failed". So a night on which nothing else changes now writes the wake once: a small write a night for each such
     wake, for at most nine nights. The night's record counts these apart, as `noted`.
   - *A withdrawn heads-up goes on reading,* because its date can come back, and a date shown while it lay withdrawn is
     the one most easily lost. It stops when its own date is more than five sessions past, as every wake does.
   - *An empty list is "read, no date in the window"; no entry is "not read for this plan".* A failed read adds none, and
     neither does a night on which the player was not admitted or the plan's peers could not be read. A night on which the
     plan could not be judged for another reason does add one (the fresh review, F-3).
   - *A night read twice with two answers* (a run cut off, or two runs at the same moment) has two entries (F-4).
   - **Where it ends:** a wake its check has closed is never written again. A date the schedule shows after that is on the
     next wake of the report, once it is within three sessions; until then no document holds it.
4. **A re-check's night (review A-10; answered: add it; done).** `rewakeOfNight`, beside `rewakeOf`: the night the first
   wake's check ran. Both are null for a first check. When another check answered the first wake, it is that check's own
   night, so a withdrawal `checked_since` now keeps it too (`withdrawn.checkedBy.closedNight`; `night` there is still the
   night that check's wake opened). One rare case has none: that check was still unanswered when the heads-up was withdrawn,
   and it had been asked for more than a quarter before the report comes back, so its wake is no longer read. It is then null,
   not guessed, and `checkedBy.wakeId` leads to it.
5. **The peer map's census** admits the job by name, with a row for each of the ruling's terms (§7).
6. **`ideaWakeNights` is not in the player removal**: it names no player and no plan, so nothing in it is one player's.
   `ideaWakes` and `ideaCheckRequests` are, both found by their own `userId`.
7. **"A check since" now goes by the night a check ran (the fresh review, F-1 and F-2). This changes session 1's item 6, which
   the go accepted.** Item 6 looked only at the night a check was ASKED FOR. So one report could be paid for twice: a check
   date falls on Wednesday, the stock reports on Thursday, Wednesday's check runs on Thursday night, after the report; if
   the report was first read on Friday, it was woken late and paid for again. R-7 says late only "with no check since", and
   that check came after the report. Now a check that ran on or after the report's session counts, whenever it was asked
   for, and R-4 counts a first check by the night it ran as well. A check still owed counts as one to come. The hand-written
   nights and the 4.33 are the same. The rule version stays `plan-wake/1`, for the same reason as before. The reviewer marked F-1
   the founder's call, and **the founder confirmed this rule on 22 Dec 2026.**

## 5. For task 3.2 (running the check)

- **Read tonight's plans** with `readWokenPlans(db, { night })`: `{ ok, night, nightCloseIso, nightState, plans,
  unreadable }`, each plan `{ planId, userId, wakeIds, reasons, since, late }`. One plan is ONE paid check, whatever the
  number of its wakes. `nightCloseIso` is the time of the check (R-14).
- **Never pay twice for one plan and one night.** The rules do not see to it: when a check runs between two runs of an
  unfinished night, the next run can wake the same plan again for a report only it read. Go wake by wake (`readWake`,
  `opened.night`; a plan's `since` is only its earliest). Close the wakes opened on a night you already checked, and only
  those, under that check's id and that night (`closeWakesIn`), and pay for nothing. Any wake left over gets tonight's one
  check. A wake that is only passed over is listed again every night. Starting once `nightState` is `complete` avoids most
  of this; a night can also stay `partial`. A row of `run.test.js` walks the case.
- **Before paying**, check again that the owner is admitted (`researchFormAdmissionOf`), and read the plan: still
  followed, its `rev`, still one that can be judged.
- **Write back in one transaction**: `closeWakesIn(tx, db, { planId, wakeIds, checkId, night, nowIso })` reads first; then
  `write()` beside the plan's own update and the `check_ran` entry. The same check again closes nothing twice.
- **Always move the check date** (`nextCheckAfterCheck`), even when the check could not run: a closed date that did not
  move makes the plan `check_date_not_moved`, not judged.
- **A second check of one report** says so: `rewakeOf` is the first wake's id and `rewakeOfNight` the night its check ran, both
  on the whole document (`readWake`). "What changed since" starts there. Null and null: a first check.
- **What the schedule said, night by night**, is on every earnings wake: `datesRead`, up to its check. A night with no entry
  was not read for this plan; never say "no report" for it.
- **Do not assume** that a wake's facts are tonight's: they are what was read on the run that made it, a failed read
  included. Make your own earnings read. Do not assume a wake opened tonight: `since` says when.

## 6. For task 3.3 (what the player sees)

- **"Check now" needs one route action** that calls `requestCheck(db, { uid, planId, requestId, nowIso })`, with the uid
  from the signed-in request. It answers `check_request_off` while the switch is off.
- **Refusals that need words**: `check_request_open`, `check_request_too_soon` (with the session it is allowed from),
  `check_plan_not_found`, `check_plan_ended`, `check_request_invalid`, `check_request_off`.
- **Free facts a card can show** for a heads-up: the symbol, whether it is the stock or a peer, the report's date and its
  timing, all on the wake. A route may not load the reader today (`planWakes.census.test.js`): 3.3 adds its own by name.

## 7. The diffs asked for whole

### The allowlist (`api/_utils/compositionProtectedStoresAllowlist.json`)

```diff
diff --git a/api/_utils/compositionProtectedStoresAllowlist.json b/api/_utils/compositionProtectedStoresAllowlist.json
index ef7215a9c..f1528bd5d 100644
--- a/api/_utils/compositionProtectedStoresAllowlist.json
+++ b/api/_utils/compositionProtectedStoresAllowlist.json
@@ -581,7 +581,14 @@
     "api/_utils/dailyBars/store.js::recordRatioScan::update::unresolved": 1,
     "api/_utils/dailyBars/store.js::recordSplits::create::unresolved": 1,
     "api/_utils/dailyBars/store.js::recordSplits::update::unresolved": 1,
-    "api/_utils/playerRemoval/firestore.js::deleteFound::delete::unresolved": 1
+    "api/_utils/playerRemoval/firestore.js::deleteFound::delete::unresolved": 1,
+    "api/_utils/planWakes/store.js::applyPlanWrites::create::unresolved": 1,
+    "api/_utils/planWakes/store.js::applyPlanWrites::set::unresolved": 1,
+    "api/_utils/planWakes/store.js::applyPlanWrites::update::unresolved": 1,
+    "api/_utils/planWakes/store.js::closeWakesIn::update::unresolved": 1,
+    "api/_utils/planWakes/store.js::recordNight::create::unresolved": 1,
+    "api/_utils/planWakes/store.js::recordNight::set::unresolved": 1,
+    "api/_utils/planWakes/requestStore.js::requestCheck::set::unresolved": 1
   },
   "_notes_spec1_phase3": {
     "api/_utils/mandateClosePass.js::closeBook (set/update)": "SPEC1 Phase 3 (this PR). The §3.6 daily-close transaction — TWO tx.set sites (the deferred-write loop: decisions/{id} expiry receipts + corporateActions/{actionId} logs + CORPORATE_CLOSE receipts; and the dailyRows/{date} row write, whose mandateRef-parameter-rooted chain the scanner cannot resolve even though the collection literal is visible) and one tx.update on the mandate doc (marks/peaks/scoring/health/execState under revision discipline). The atomic reads-before-writes structure must not be restructured to chase a literal. Same class as the Phase 2 executeDecision/writeTerminal entries. Verified targets: mandates/{id}, mandates/{id}/decisions, mandates/{id}/corporateActions, mandates/{id}/dailyRows — none protected. The pendingScoringAppends write (appendScoringWithRetry) resolves via its callee-base literal and needs no entry.",
@@ -923,7 +930,12 @@
     "api/_utils/playerSpend/refusals.js::countPlayerSpendRefusal (set)": "Beta task 2.3, session 2 (the founder's answer 1 to session 1's questions; build record docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md). HUMAN REVIEW: ONE set with merge, outside any transaction, on playerSpendRefusals/{month}_{uid} only: { v, uid, month, counts: { <code>: FieldValue.increment(1) }, updatedAt }. Called only by api/forge/shared-research.js, after beginStep's reservation was refused month_limit or paid_calls_stopped (never for another code, and never inside the refused transaction, which still writes nothing), one call with no retry of our own (the SDK may resend its commit after a transport error, so a count can run high, never low), waited for at most REFUSAL_COUNT_DEADLINE_MS, and handed to waitUntil where the runtime has it: it never changes or delays the player's answer, and its failure is logged only. The uid is the gate's verified uid. Listed by name: playerSpendRefusals joined PROTECTED_COLLECTIONS (compositionProtectedStoresScan.js) in session 2 so that this one site is counted, as the founder asked; a second writer fails the scan. Not one of the composition fence's stores: listed only so its one write site is counted; the ledger's own server-only collection, which firestore.rules denies to every client, the owner included (test/rules/playerSpendDenials.rules.mjs)."
   },
   "_notes_player_removal": {
-    "api/_utils/playerRemoval/firestore.js::deleteFound (delete)": "The by-hand removal of one invited player's data (ruling R7 of 17 Dec 2026, docs/audits/20261217_PHASE0_INVITED_PLAYERS.md; its build prompt of 18 Dec 2026; build record docs/audits/20261221_PLAYER_REMOVAL_BUILD.md). HUMAN REVIEW: ONE batch.delete, inside deleteFound's loop, and no other write anywhere in api/_utils/playerRemoval/. It deletes only what a plan (planFirestore, same file) found for one uid and proved that player's from the document's own owner field (the one store without an owner field, the day counter sharedResearchQuota/{uid}, by its id and a player's day's shape), and each delete carries the update time the plan read as a precondition (a document written since is not deleted; its batch fails whole and a rerun finishes the job). Refused whole, nothing deleted, while the plan holds an anomaly: a document found by the player's id whose owner is someone else, a session that is not a research form, a research record of another origin, a subcollection the removal does not know. The stores are model.js STORES: playerNotices, playerSpendRefusals, playerSpend/{uid}/ops, playerSpend, sharedResearchQuota, ideaPlans, ideaPlanIndex, researchWork, the event record and sharedResearchSessions. Called only by scripts/remove-player-data.mjs, which the founder runs by hand with the uid typed twice; nothing in the app calls it (pinned by api/_utils/playerRemoval/importers.census.test.js: outside its folder only that command, its test, its emulator proof and the thesis census load the removal). The refs come from the plan's snapshots, so the scan cannot resolve their collection: listed as unresolved. So the notes on playerSpendRefusals and playerNotices that say a second writer fails the scan hold for a writer the scan resolves; this delete is the second writer of each, and the importer census, not the scan, keeps it to the founder's command. The shadow log's file deletes (shadow.js, cloud storage) are not Firestore writes."
+    "api/_utils/playerRemoval/firestore.js::deleteFound (delete)": "The by-hand removal of one invited player's data (ruling R7 of 17 Dec 2026, docs/audits/20261217_PHASE0_INVITED_PLAYERS.md; its build prompt of 18 Dec 2026; build record docs/audits/20261221_PLAYER_REMOVAL_BUILD.md). HUMAN REVIEW: ONE batch.delete, inside deleteFound's loop, and no other write anywhere in api/_utils/playerRemoval/. It deletes only what a plan (planFirestore, same file) found for one uid and proved that player's from the document's own owner field (the one store without an owner field, the day counter sharedResearchQuota/{uid}, by its id and a player's day's shape), and each delete carries the update time the plan read as a precondition (a document written since is not deleted; its batch fails whole and a rerun finishes the job). Refused whole, nothing deleted, while the plan holds an anomaly: a document found by the player's id whose owner is someone else, a session that is not a research form, a research record of another origin, a subcollection the removal does not know. The stores are model.js STORES: playerNotices, playerSpendRefusals, playerSpend/{uid}/ops, playerSpend, sharedResearchQuota, ideaWakes and ideaCheckRequests (beta task 3.1), ideaPlans, ideaPlanIndex, researchWork, the event record and sharedResearchSessions. Called only by scripts/remove-player-data.mjs, which the founder runs by hand with the uid typed twice; nothing in the app calls it (pinned by api/_utils/playerRemoval/importers.census.test.js: outside its folder only that command, its test, its emulator proof and the thesis census load the removal). The refs come from the plan's snapshots, so the scan cannot resolve their collection: listed as unresolved. So the notes on playerSpendRefusals and playerNotices that say a second writer fails the scan hold for a writer the scan resolves; this delete is the second writer of each, and the importer census, not the scan, keeps it to the founder's command. The shadow log's file deletes (shadow.js, cloud storage) are not Firestore writes."
+  },
+  "_notes_plan_wakes": {
+    "api/_utils/planWakes/store.js::applyPlanWrites (create, update, set) + recordNight (create, set)": "Beta task 3.1, what wakes research, session 2 (the founder's go of 21 Dec 2026; rulings R-5, R-9, R-10; build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md). HUMAN REVIEW: applyPlanWrites applies ONE plan's writes, as decideNight (rules.js) listed them, in ONE runTransaction, all of them or none. It first reads, in one tx.getAll, the plan, the plan's request record and every wake to be written, and writes nothing (answering the reason) when the plan is gone or its rev is not the one decided on, when a wake to be made exists, when a wake to be changed is not in the state the decision read, or when the open request is another; and, when another run of the same night left these writes there already, nothing but the dates this run read, added to the list as it is stored. Then: one tx.create per new wake (ideaWakes/{wakeId}, its id derived from the plan, the reason and the reason's key), one tx.update per changed wake (opened, withdrawn or reinstated, or only the night's dates read added), and at most ONE tx.set of ideaCheckRequests/{planId} (the plan's open request closed). THE PLAN IS ONLY READ: no write here names ideaPlans, and none writes the event record. recordNight writes the night's counts, ideaWakeNights/{night} (no player, plan or wake named; while a partial night has a run to come, also the earnings answers already read, under a hash of each symbol), in ONE runTransaction that reads the night and the newest night on record first: ONE tx.create for a night with no document, ONE tx.set over a partial one; nothing for a complete night, nothing for a night older than the newest on record, and nothing when this run's own record is already there. Reached only from api/cron/plan-wake.js through api/_utils/planWakes/run.js (planWakes.census.test.js), and only while PLAN_WAKE_ENABLED (src/config/planWakeFlags.js) is true; it ships false. NOT a composition-protected store: ideaWakes, ideaWakeNights and ideaCheckRequests are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaWakesDenials.rules.mjs). Unresolved because the writes are tx.* calls on refs built from an id.",
+    "api/_utils/planWakes/store.js::closeWakesIn (update)": "Beta task 3.1, what wakes research, session 2 (the founder's go of 21 Dec 2026; rulings R-5, R-9, R-10; build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md). HUMAN REVIEW: ONE tx.update site, for task 3.2, inside the caller's own transaction: it closes the wakes one check answered (ideaWakes/{wakeId}: state and closed only). It reads every wake first (tx.getAll) and answers a refusal, with nothing written, when any of them is missing, another plan's, not open, or opened on a later night; a wake the same check closed before is left as it is. NOTHING CALLS IT YET (planWakes.census.test.js holds the store's importers by name). NOT a composition-protected store: ideaWakes, ideaWakeNights and ideaCheckRequests are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaWakesDenials.rules.mjs). Unresolved because the writes are tx.* calls on refs built from an id.",
+    "api/_utils/planWakes/requestStore.js::requestCheck (set)": "Beta task 3.1, what wakes research, session 2 (the founder's go of 21 Dec 2026; rulings R-5, R-9, R-10; build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md). HUMAN REVIEW: ONE tx.set of ideaCheckRequests/{planId}, a player's own \"check now\" on one plan, inside ONE runTransaction that reads the plan and the record before it, so two requests at once cannot both pass. Written only when checkRequestOf (requests.js) admits it: the plan is the caller's own and followed, no request is open, and five sessions have passed since the last; a request already kept is answered as stored. The plan is only read. Refused before any read while PLAN_WAKE_ENABLED is false. NOTHING CALLS IT YET: its route action is task 3.3's. NOT a composition-protected store: ideaWakes, ideaWakeNights and ideaCheckRequests are this task's own server-only collections, which firestore.rules denies to every client, an owner or admin claim included (test/rules/ideaWakesDenials.rules.mjs). Unresolved because the writes are tx.* calls on refs built from an id."
   },
   "_notes_invited_players": {
     "api/_utils/invitedPlayers/notice.js::acceptNotice (set)": "Beta task 2.4, invited players and privacy (the founder's rulings of 17 Dec 2026, R6, and the go of 18 Dec 2026; Phase 0 report and rulings docs/audits/20261217_PHASE0_INVITED_PLAYERS.md). HUMAN REVIEW: ONE tx.set on playerNotices/{uid} only, inside acceptNotice's own transaction: the record is read first (tx.get), and set to { userId, version, acceptedAt } only when it does not already hold this player and the current version (an acceptance already made is kept as it was). Called only by api/forge/shared-research.js, by the invited players' `notice` action (op 'accept'), with the uid from the signed-in request, never a body field. Nothing is read or written while the notice is not ready (its contact still the placeholder, noticeReady) or for a version that is not the current one. Listed by name: playerNotices joined PROTECTED_COLLECTIONS (compositionProtectedStoresScan.js) so that this one site is counted; a second writer fails the scan. Not one of the composition fence's stores: listed only so its one write site is counted; a server-only collection, which firestore.rules denies to every client, the owner included (test/rules/playerNoticesDenials.rules.mjs)."
```

### The rules (`firestore.rules`)

```diff
diff --git a/firestore.rules b/firestore.rules
index 4203a0800..ab5727931 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -1494,6 +1494,27 @@ service cloud.firestore {
       allow read, write: if false;  // Admin SDK only
     }
 
+    // Beta task 3.1, what wakes research (build prompt of Dec 21, 2026; build
+    // record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md):
+    // ideaWakes/{wakeId} is one reason a player's plan is checked again, with
+    // the facts it was decided on; ideaWakeNights/{night} one night's counts;
+    // ideaCheckRequests/{planId} a player's own "check now" on one plan. All
+    // three are written only by the nightly job and the server through the
+    // Admin SDK. SERVER-ONLY: a wake is internal, so nobody reads or writes any
+    // of them from a client, the plan's owner or an admin claim included.
+    // These blocks equal the default deny below, so deploying them changes
+    // nothing live. Proven by test/rules/ideaWakesDenials.rules.mjs
+    // (npm run test:rules).
+    match /ideaWakes/{wakeId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+    match /ideaWakeNights/{night} {
+      allow read, write: if false;  // Admin SDK only
+    }
+    match /ideaCheckRequests/{planId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
     // Beta task 2.3, the player's monthly limit (session 1; build record
     // docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md): playerSpend/{uid} is one
     // player's monthly ledger, playerSpend/{uid}/ops/{opId} its reservations, and
```

### The schedule (`vercel.json`) and its budget, 48 to 49 of 100 (`docs/BUILD_RULES.md`)

```diff
diff --git a/docs/BUILD_RULES.md b/docs/BUILD_RULES.md
index 61d7ba54d..180ea6c3b 100644
--- a/docs/BUILD_RULES.md
+++ b/docs/BUILD_RULES.md
@@ -75,7 +75,7 @@ Every catalog event (see `VISION_PROGRAM_POST_LAUNCH_PLACEMENT_ADDENDUM_A` §4 +
 
 ## 6. Cron constraints
 
-- **Budget:** **48/100** schedule entries used at HEAD (counted from the `crons` array in `vercel.json`; Film Room Build A1 added `film-tape-close` and `film-tape-candles`, taking the count 41 → 43 — founder-cited, Flash 2026-09-29; the BaggerBomb evening settlement, `agent-evaluate?mode=settle` at `0 2 * * 2-6`, took it 43 → 44 — founder ruling F1, Flash 2026-10-25; the Huddle S1 queue worker, `huddle-worker` at `*/2 12-21 * * 1-5`, took it 44 → 45 — Huddle S1 build prompt of Nov 7, 2026 and spec V1.1 §5.1 / Amendment A §A10, Flash 2026-11-07; it exits at once while `DRB_HUDDLE_ENABLED` is off; the chart evidence sweep, `setup-evidence-sweep` at `30 12,22,23 * * 1-5`, took it 45 → 46 — the chart-evidence build prompt of Nov 15, 2026 (V1.1), ruling SW-1, approved by the founder's Nov 15 "Yes to all", spec `CHART_EVIDENCE_SPEC_V1.md`; it answers `{ skipped: true }` at once while `SETUP_EVIDENCE_SWEEP_ENABLED` is off; the Film Room agent's words, `film-room-debrief` at `45 3 * * 2-6`, took it 46 → 47 — the Film Room D2 build prompt of Nov 21, 2026, spec `FILM_ROOM_BUILD_D2_WORDS_SPEC_V1_20261121.md` §7, ruling DW-7 (the founder's FD-4): its own entry so model calls never share the close pass's 300-second budget and a failure never touches the tape; it answers `{ skipped: true }` at once while `FILM_ROOM_DEBRIEF_MODE` is `'off'`; the nightly prices, `daily-bars` at `15 10,11 * * 2-6` (4:15 and 5:15 AM Central standard time, Tuesday to Saturday), took it 47 → 48 — beta task 5.1, the build prompt of Dec 16, 2026 and the founder's ruling Q-8 of the same day (Phase 0 report `docs/audits/20261216_PHASE0_NIGHTLY_BARS.md`): two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `DAILY_BARS_ENABLED` is off). **Vercel's per-project cron limit is 100 on all plans** — raised January 2026; verified by the founder's reviewer 2026-09-18, and the limit contract `INTRADAY_DATA_BUILD_1_CONTRACT_V1_1.md` G10 already recorded. *(Corrected Sep 19, 2026 — founder ruling carried in the Intraday Data Build 1 addendum. The previous text read "39/40 … assumed Pro ceiling … one slot remains", which was a stale assumption, never a measured limit; it would have forced a STOP on the two Intraday Data entries that took the count 39 → 41. The earlier "at most 2" tournament allowance is spent and stays spent.)* **Prefer branching inside existing handlers over new entries** — the preference survives the ceiling correction: entries are cheap now, but each one is another schedule to reason about under DST and another handler to keep idempotent.
+- **Budget:** **49/100** schedule entries used at HEAD (counted from the `crons` array in `vercel.json`; Film Room Build A1 added `film-tape-close` and `film-tape-candles`, taking the count 41 → 43 — founder-cited, Flash 2026-09-29; the BaggerBomb evening settlement, `agent-evaluate?mode=settle` at `0 2 * * 2-6`, took it 43 → 44 — founder ruling F1, Flash 2026-10-25; the Huddle S1 queue worker, `huddle-worker` at `*/2 12-21 * * 1-5`, took it 44 → 45 — Huddle S1 build prompt of Nov 7, 2026 and spec V1.1 §5.1 / Amendment A §A10, Flash 2026-11-07; it exits at once while `DRB_HUDDLE_ENABLED` is off; the chart evidence sweep, `setup-evidence-sweep` at `30 12,22,23 * * 1-5`, took it 45 → 46 — the chart-evidence build prompt of Nov 15, 2026 (V1.1), ruling SW-1, approved by the founder's Nov 15 "Yes to all", spec `CHART_EVIDENCE_SPEC_V1.md`; it answers `{ skipped: true }` at once while `SETUP_EVIDENCE_SWEEP_ENABLED` is off; the Film Room agent's words, `film-room-debrief` at `45 3 * * 2-6`, took it 46 → 47 — the Film Room D2 build prompt of Nov 21, 2026, spec `FILM_ROOM_BUILD_D2_WORDS_SPEC_V1_20261121.md` §7, ruling DW-7 (the founder's FD-4): its own entry so model calls never share the close pass's 300-second budget and a failure never touches the tape; it answers `{ skipped: true }` at once while `FILM_ROOM_DEBRIEF_MODE` is `'off'`; the nightly prices, `daily-bars` at `15 10,11 * * 2-6` (4:15 and 5:15 AM Central standard time, Tuesday to Saturday), took it 47 → 48 — beta task 5.1, the build prompt of Dec 16, 2026 and the founder's ruling Q-8 of the same day (Phase 0 report `docs/audits/20261216_PHASE0_NIGHTLY_BARS.md`): two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `DAILY_BARS_ENABLED` is off; what wakes research, `plan-wake` at `45 11,12 * * 2-6` (5:45 and 6:45 AM Central standard time, Tuesday to Saturday), took it 48 → 49 — beta task 3.1, the build prompt of Dec 21, 2026 and the founder's go for its session 2 of the same day (Phase 0 ruling R-5): after the nightly prices and before the open, two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `PLAN_WAKE_ENABLED` is off). **Vercel's per-project cron limit is 100 on all plans** — raised January 2026; verified by the founder's reviewer 2026-09-18, and the limit contract `INTRADAY_DATA_BUILD_1_CONTRACT_V1_1.md` G10 already recorded. *(Corrected Sep 19, 2026 — founder ruling carried in the Intraday Data Build 1 addendum. The previous text read "39/40 … assumed Pro ceiling … one slot remains", which was a stale assumption, never a measured limit; it would have forced a STOP on the two Intraday Data entries that took the count 39 → 41. The earlier "at most 2" tournament allowance is spent and stays spent.)* **Prefer branching inside existing handlers over new entries** — the preference survives the ceiling correction: entries are cheap now, but each one is another schedule to reason about under DST and another handler to keep idempotent.
 - **Vercel crons are UTC-only.** Any job whose correctness depends on a specific Eastern-Time minute uses the DST pattern: dual-hour schedule entry + ET-aware guard (`Intl` with `America/New_York` — never hand-rolled offsets) + per-day idempotency. Template: `process-draft-claims.js` (`getClaimProcessingWindow`, `isAlreadyProcessedForDay` — exported, importable).
 - **Crons do not run on Vercel preview.** Verification = unit tests on guard logic + observation of the first production run. Say this in your PR rather than claiming preview-tested.
 - Cron auth = `Authorization: Bearer <CRON_SECRET>` only, through `api/_utils/cronSecretAuth.js`; the `x-vercel-cron` header admits nothing (scheduler guard, Dec 2026). Internal service-to-service calls send the same bearer.
diff --git a/vercel.json b/vercel.json
index 67a0269fa..8c4d1afc8 100644
--- a/vercel.json
+++ b/vercel.json
@@ -232,6 +232,10 @@
     {
       "path": "/api/cron/daily-bars",
       "schedule": "15 10,11 * * 2-6"
+    },
+    {
+      "path": "/api/cron/plan-wake",
+      "schedule": "45 11,12 * * 2-6"
     }
   ]
 }
```

### The peer map (`peerMap.js`) and its census (`peerMap.test.js`)

```diff
diff --git a/api/_utils/sharedResearch/peerMap.js b/api/_utils/sharedResearch/peerMap.js
index 288f0cec4..ee592515d 100644
--- a/api/_utils/sharedResearch/peerMap.js
+++ b/api/_utils/sharedResearch/peerMap.js
@@ -67,6 +67,17 @@ export function peerMapLinksDueOf(todayEt, { links = PEER_MAP_LINKS } = {}) {
   return links.filter((l) => dueOn(l, todayEt));
 }
 
+/**
+ * The id of every link of the record, in the record's order: is a link a plan was made with still on the map? Ids only.
+ * For the nightly job of "what wakes research" (beta task 3.1; api/cron/plan-wake.js, this module's second named reader,
+ * the founder's ruling of 21 Dec 2026).
+ * @param {{ links?: object[] }} [p]  `links`: the record (peerMapData.js unless a test hands in its own)
+ * @returns {string[]}
+ */
+export function peerMapLinkIdsOf({ links = PEER_MAP_LINKS } = {}) {
+  return links.map((l) => l.linkId);
+}
+
 /**
  * Each peer of `symbol` with the one link that gives it, its kind, and every other link that gives it too, in the order
  * each peer first appears in the record.
diff --git a/api/_utils/sharedResearch/peerMap.test.js b/api/_utils/sharedResearch/peerMap.test.js
index e3fd85f96..f78983536 100644
--- a/api/_utils/sharedResearch/peerMap.test.js
+++ b/api/_utils/sharedResearch/peerMap.test.js
@@ -5,8 +5,9 @@
 // never hidden; a peer off the session's list returned apart, with the reason; a quote shown only under its own file's
 // word (never one file's word for the other's); no company twice, the other links' ids kept; a customer link from the
 // seller's side for a channel; its sentence written with the names the form shows (the founder's answer 5b), the stored
-// one byte for byte when there are none. And who reads the map: only the form's route, inside its form action, after the
-// model's turn.
+// one byte for byte when there are none. And who reads the map: the form's route, inside its form action, after the
+// model's turn; and, by the founder's ruling of 21 Dec 2026, the nightly job of "what wakes research", which reads link
+// ids and the ids of the links due, and nothing else.
 
 import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
 import os from 'node:os';
@@ -14,13 +15,14 @@ import path from 'node:path';
 import { fileURLToPath } from 'node:url';
 import { parse } from '@babel/parser';
 import { describe, it, expect } from 'vitest';
-import { peerMapPeersOf, peerMapSymbolsOf, peerMapLinksDueOf, OFF_LIST_REASON } from './peerMap.js';
+import { peerMapPeersOf, peerMapSymbolsOf, peerMapLinksDueOf, peerMapLinkIdsOf, OFF_LIST_REASON } from './peerMap.js';
 import { PEER_MAP_LINKS, PEER_MAP_META } from './peerMapData.js';
 import { gameUniverse } from './companies.js';
 import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
 import { companyOf, displayNameOf, isCalendarDay, PEER_OFF_LIST } from './form.js';
 import { customerSentenceOf } from './mapLinkWords.js';
 import { SOURCES, ALIASES } from '../../../scripts/peer-map/build-peer-map.mjs';
+import { importSpecifiersOf, opaqueImportsOf, resolveImport, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
 
 const TODAY = '2026-12-12';
 const game = (symbol, today = TODAY) => peerMapPeersOf(symbol, { universe: gameUniverse, todayEt: today });
@@ -478,7 +480,109 @@ describe('who reads the map: the scanner catches every way of importing it (plan
   });
 });
 
-describe('who reads the map: only the form\'s route, in its form action, after the model\'s turn (rules 1 and 4)', () => {
+// THE SECOND NAMED READER (the founder's ruling of 21 Dec 2026 on beta task 3.1, session 1's question 11): the nightly job
+// that decides which plans are checked tonight must know which of a plan's map peers still have a live link. Its terms, a
+// row each: this file only; no model call is reachable from it; it reads the link ids on the record and the ids of the
+// links due on the night, and nothing else of the map; and api/_utils/planWakes/ imports nothing of the map.
+const WAKE_JOB = 'api/cron/plan-wake.js';
+
+describe('the nightly wake job, the map\'s second named reader, on its terms', () => {
+  const src = readFileSync(path.join(ROOT, WAKE_JOB), 'utf8');
+  /** Every use of the map's reader in a job's text: the imported names, and the expression each is used in. */
+  const mapUsesOf = (text) => {
+    const THE_MAP = /\/peerMap(?:\.js)?$/i;
+    const ast = parse(text, { sourceType: 'module' });
+    const imports = ast.program.body.filter((n) => n.type === 'ImportDeclaration' && THE_MAP.test(n.source.value));
+    const bound = new Map(imports.flatMap((n) => n.specifiers.map((s) => [s.local.name, s.type === 'ImportSpecifier' ? s.imported.name : s.type])));
+    const uses = [];
+    const visit = (n, ancestors) => {
+      if (!n || typeof n !== 'object') return;
+      if (Array.isArray(n)) { for (const x of n) visit(x, ancestors); return; }
+      if (n.type === 'ImportDeclaration') return;
+      // the module named anywhere but in an import line: passed on (`export … from`), or loaded while the job runs
+      if ((n.type === 'StringLiteral' && THE_MAP.test(n.value)) || (n.type === 'TemplateElement' && THE_MAP.test(n.value.raw))) uses.push(`named outside an import: ${text.slice(n.start, n.end)}`);
+      if (n.type === 'Identifier' && bound.has(n.name)) {
+        // the whole expression the map's answer is used in: the outermost call or member chain that starts at this name
+        const chain = [...ancestors].reverse();
+        let end = n;
+        for (const a of chain) { if ((a.type === 'CallExpression' && a.callee === end) || (a.type === 'MemberExpression' && a.object === end)) end = a; else break; }
+        uses.push(text.slice(end.start, end.end));
+      }
+      for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'start' && k !== 'end') visit(n[k], n.type ? [...ancestors, n] : ancestors);
+    };
+    visit(ast.program, []);
+    return { names: [...bound.values()].sort(), uses };
+  };
+  /** Every module the job reaches, by static import, re-export, dynamic import or require: repo paths, and packages by name. */
+  const reachedFrom = (start) => {
+    const seen = new Set([start]);
+    const packages = new Set();
+    const opaque = [];
+    for (const file of seen) {
+      if (!/\.(?:[cm]?js|jsx)$/.test(file)) continue;
+      const text = readFileSync(path.join(ROOT, file), 'utf8');
+      opaque.push(...opaqueImportsOf(text, file).map((o) => `${file}: ${JSON.stringify(o)}`));
+      for (const spec of importSpecifiersOf(text, file)) {
+        if (!spec.startsWith('.')) { packages.add(spec); continue; }
+        const to = resolveImport(path.join(ROOT, file), spec, ROOT); // null: data (a .json), which calls nothing
+        if (to !== null) seen.add(path.relative(ROOT, to).split(path.sep).join('/'));
+      }
+    }
+    return { files: [...seen], packages: [...packages].sort(), opaque };
+  };
+
+  it('it reads the link ids and the ids of the links due on the night, and nothing else of the map', () => {
+    expect(mapUsesOf(src)).toEqual({ names: ['peerMapLinkIdsOf', 'peerMapLinksDueOf'], uses: ['peerMapLinkIdsOf()', 'peerMapLinksDueOf(night).map((l) => l.linkId)'] });
+    expect(src).not.toMatch(/import\s*\(\s*['"\x60][^'"\x60]*peerMap/i);
+  });
+  it.each([
+    ['a peer read', "import { peerMapPeersOf } from '../_utils/sharedResearch/peerMap.js';\nexport const x = peerMapPeersOf('DE', {});"],
+    ['a due link kept whole', "import { peerMapLinkIdsOf, peerMapLinksDueOf } from '../_utils/sharedResearch/peerMap.js';\nexport const x = (night) => [peerMapLinkIdsOf(), peerMapLinksDueOf(night)];"],
+    ['a due link\'s quote', "import { peerMapLinkIdsOf, peerMapLinksDueOf } from '../_utils/sharedResearch/peerMap.js';\nexport const x = (night) => [peerMapLinkIdsOf(), peerMapLinksDueOf(night).map((l) => l.named.quote)];"],
+    ['the reader handed on', "import { peerMapLinkIdsOf, peerMapLinksDueOf } from '../_utils/sharedResearch/peerMap.js';\nexport const x = { peerMapLinkIdsOf, peerMapLinksDueOf };"],
+    ['the whole module', "import * as map from '../_utils/sharedResearch/peerMap.js';\nexport const x = map.peerMapLinkIdsOf();"],
+    // each beside the job's own two uses, unchanged (the fresh review, F-5)
+    ['a reader passed on in one line', `${src}\nexport { peerMapPeersOf } from '../_utils/sharedResearch/peerMap.js';`],
+    ['the whole map passed on', `${src}\nexport * from '../_utils/sharedResearch/peerMap.js';`],
+    ['the map loaded while it runs', `${src}\nexport const x = () => import(/* later */ '../_utils/sharedResearch/peerMap.js');`],
+    ['the map loaded by require', `${src}\nexport const x = (require) => require('../_utils/sharedResearch/peerMap.js');`],
+  ])('planted, and caught: %s', (_, text) => {
+    expect(mapUsesOf(text)).not.toEqual(mapUsesOf(src));
+  });
+  it('no model call and no search is reachable from it: of every module it reaches, one names a host to ask (the earnings reader, EODHD), the request itself is the job\'s own fetch handed down, and no package but node\'s and firebase-admin is among them', () => {
+    const { files, packages, opaque } = reachedFrom(WAKE_JOB);
+    expect(opaque).toEqual([]);
+    expect(files).toContain('api/_utils/sharedResearch/peerMapData.js');
+    expect(files.length).toBeGreaterThan(40);
+    expect(packages).toEqual(['firebase-admin/app', 'firebase-admin/auth', 'firebase-admin/firestore', 'node:crypto']);
+    const MODEL = /modelTurn|retrieval|claude|anthropic|gemini|gemma|openai|exa|elevenlabs|llm|sonar|perplexity|openrouter/i;
+    expect(files.filter((f) => MODEL.test(path.posix.basename(f)))).toEqual([]);
+    // what may be asked is a list, not a list of what may not (review C-1): every host an address in the code names, and
+    // every place a request is made. The map's record (its links' sources) and the site's own origins ask nothing.
+    const NO_HOST_ASKED = ['api/_utils/sharedResearch/peerMapData.js', 'api/_utils/security.js'];
+    const code = files.filter((f) => /\.(?:[cm]?js|jsx)$/.test(f)).map((f) => [f, stripComments(readFileSync(path.join(ROOT, f), 'utf8'), f)]);
+    expect(code.filter(([f]) => !NO_HOST_ASKED.includes(f)).flatMap(([f, c]) => [...c.matchAll(/https?:\/\/([^/\s'"\x60]+)/gi)].map((m) => [f, m[1]]))).toEqual([['api/_utils/sharedResearch/formMarket.js', 'eodhd.com']]);
+    expect(code.flatMap(([f, c]) => [...c.matchAll(/\bfetch\w*\s*\(/gi)].map((m) => `${f} ${m[0]}`)).sort()).toEqual(['api/_utils/planWakes/run.js fetchImpl(', 'api/_utils/sharedResearch/formMarket.js fetchImpl(', 'api/_utils/sharedResearch/formMarket.js fetchImpl(', `${WAKE_JOB} fetch(`]);
+    // the control: the same walk from the form's route does reach the model's turn and the search
+    const route = reachedFrom('api/forge/shared-research.js').files.filter((f) => MODEL.test(path.posix.basename(f)));
+    expect(route).toEqual(expect.arrayContaining(['api/_utils/sharedResearch/modelTurn.js', 'api/_utils/sharedResearch/retrieval.js']));
+  });
+  it('planWakes/ imports nothing of the map, and names none of its readers in code: the ids are handed in', () => {
+    const wakes = walk('api/_utils/planWakes', []).filter((f) => !isTest(f) && !f.includes('/__fixtures__/'));
+    expect(wakes.length).toBeGreaterThanOrEqual(11);
+    for (const f of wakes) expect(importSpecifiersOf(readFileSync(path.join(ROOT, f), 'utf8'), f).filter((s) => /peer-?map/i.test(s)), f).toEqual([]);
+  });
+  it('peerMapLinkIdsOf: every link\'s id on the record, in its order, and nothing but ids', () => {
+    expect(peerMapLinkIdsOf()).toEqual(PEER_MAP_LINKS.map((l) => l.linkId));
+    expect(new Set(peerMapLinkIdsOf()).size).toBe(PEER_MAP_LINKS.length);
+    expect(peerMapLinkIdsOf().every((x) => typeof x === 'string' && x.length > 0)).toBe(true);
+    expect(peerMapLinkIdsOf({ links: [{ linkId: 'L-1', expiresOn: '2020-01-01' }, { linkId: 'L-2' }] })).toEqual(['L-1', 'L-2']);
+    // the due links are always among them
+    for (const l of peerMapLinksDueOf('2027-06-30')) expect(peerMapLinkIdsOf()).toContain(l.linkId);
+  });
+});
+
+describe('who reads the map: the form\'s route, in its form action, after the model\'s turn (rules 1 and 4), and the job above', () => {
   const paths = walk('', []);
   // read once at collection time, outside any row's timeout (some 4,400 files)
   const files = paths.map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') })).filter((f) => MIGHT_NAME_THE_MAP.test(f.text));
@@ -496,8 +600,8 @@ describe('who reads the map: only the form\'s route, in its form action, after t
   it('the record itself is named only by the reader, the build script and the module it writes (and tests): imported or read from disk', () => {
     expect(importersIn(files, NAMES_RECORD_FILE).filter((f) => !isTest(f))).toEqual(['api/_utils/sharedResearch/peerMap.js', 'api/_utils/sharedResearch/peerMapData.js', 'scripts/peer-map/build-peer-map.mjs']);
   });
-  it('peerMap.js is imported by the route alone (and tests); never by the prompts, the form\'s rules or anything in src/', () => {
-    expect(importersIn(files, NAMES_READER).filter((f) => !isTest(f))).toEqual(['api/forge/shared-research.js']);
+  it('peerMap.js is imported by the route and the nightly wake job alone (and tests); never by the prompts, the form\'s rules or anything in src/', () => {
+    expect(importersIn(files, NAMES_READER).filter((f) => !isTest(f))).toEqual([WAKE_JOB, 'api/forge/shared-research.js']);
   });
   it('in the route, every use of the reader is a call inside the form action, after the model\'s turn; no namespace, no alias', () => {
     const src = readFileSync(path.join(ROOT, 'api/forge/shared-research.js'), 'utf8');
```

## 8. The steps to switch it on later, in order

1. This pull request merges, dark.
2. The founder publishes the rules file in the Firebase console, as after any change to it. The three blocks equal the
   default deny, so nothing live changes.
3. Tasks 3.2 and 3.3 merge. Switched on before 3.2, the job is harmless but idle: wakes open and nothing closes them.
4. The research form is open to someone. Its switch is `'off'` today (`src/config/sharedResearchFlags.js`), so every
   owner reads "not admitted" and no plan is woken. It has to be `'allowlist'`.
5. The nightly prices run (their switch is on). The job does not read them; it only follows them in the schedule.
6. One small pull request sets `PLAN_WAKE_ENABLED` to true and turns round the rows that pin it: `planWakeFlags.test.js`,
   `plan-wake.dark.test.js` and the flag's line in `flagPinGuard.test.js`.

**The first night.** Schedules do not run on previews, so the first production run is the proof. After 5:50 AM Central
(6:50 in summer) on the next Tuesday to Saturday: `node scripts/plan-wake-night.mjs`. Look for `complete`; plans read
equal to the plans followed; symbols failed 0; "LOOK AT nothing". A `partial` first run is finished by the second an hour
later. If there is no document, the function's log has one line, `[planWake] run failed`, with the database's error
number: 9 is a missing index, 7 a refusal.

## 9. Left as it is, and why

- **A wake with no state at all** is not found by any read by state: the database cannot answer for a field that is not
  there. Nothing here writes one. An unknown state is found, counted and named.
- **An ended plan with only an open request**, closed by the first run of a partial night, is not counted as ended by the
  second. Its request's closing is.
- **One damaged plan that also has an open wake** is counted as unreadable twice (review A-9).
- **No proof of indexes.** The emulator never asks for one. Each query is on one field, or equalities, which the
  automatic indexes answer; `store.test.js` pins every query's shape.
- **"Wakes made" can read too low** on a night with a run that was cut off, two runs that overlapped, a saved write whose
  answer was lost, or a write that landed after the run stopped waiting (review B-3, W-4). The wakes themselves are all
  there; the count is of what each recorded run knows it wrote. The summary script says so on that line.
- **Two overlapping runs that got different answers from the vendor** can end `complete` without the second one's earnings
  wake for a plan the first had already woken that night. The plan still gets its one check.
- **At thousands of plans** the decision needs a look first: about 35 seconds of computing at 5,000 (review B-7).
- **A check asked for more than a quarter ago** (63 sessions) and answered only now is not seen as "a check since": the history
  read goes back a quarter.
- **A report with no fiscal period** is matched to earlier ones by its date alone (session 1's item 8), so a real new report close to
  two others can get no earnings check of its own. The reviewer's made-up worlds showed it once in 120, before and after the fixes.
- **Missed nights** are named on the next night: all counted, at most 20 named. A night left partial is not repeated
  there; the next night reads five sessions back and catches up.
- **`intervals.js`** is unchanged: the "every second session after three strained checks" ruling is task 3.2's.
- **Files shared with task 5.2** (its first session merged on 22 Dec, pull request 1208, and shares no file with this one; its later
  job will meet these): `vercel.json`, the `BUILD_RULES` budget line, `firestore.rules`, the allowlist, `flagPinGuard.test.js`; and beside the go's list, the
  schedule-count pins in `research.dark.test.js`, `agent-evaluate.measuredFollowup.test.js` and
  `compute-index-intelligence.axes.test.js`, and `scheduledJobHandlers.js` with its two counts.
- **The review's findings left as they are**, each with its reason, are in the review record: A-5, A-6, B-1, B-7, W-4. (A-4 and A-10 were changed
  on the founder's answers of 22 Dec.)
- **The night's summary script does not print the new count** of wakes that only had a night's dates added (`changes.noted`): the
  answers allowed no change outside `planWakes/` and its tests. The count is in the night's document.
- **The night's document has no time limit of its own** in the last 40 seconds of a run. A database that refuses writes for lack
  of quota could still cost it. The next run then writes it.
- **The three new collections are not on the protected-stores list** (`PROTECTED_COLLECTIONS`): the go did not name that list. A row of
  `planWakes.census.test.js` names every shipped file that may name them, and every write site is on the allowlist.
