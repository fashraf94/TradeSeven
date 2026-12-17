# Beta task 2.3, the $10 monthly limit: session 1's build record

Date: Thursday 17 Dec 2026, US Central. Branch `claude/spend-cap`, cut from main at `6d0d9822d`. The founder's rulings
on the Phase 0 report and the "go" for session 1 came at about 12:45 AM. The commits:
- `bcb7a0ab3` (1:15 AM): the ledger, its store functions, the switch reader, the limit set, the deny block, the
  allowlist entries and their tests. Dark: nothing calls them;
- `6e7a6b75c` (1:18 AM): the open list full, on both test doubles;
- `c9fd1102c` (1:23 AM): no dollar figure in any answer at any depth; the player's id is the caller's duty. **The four
  reviews read this commit;**
- `4e0a2053d` (1:34 AM): two rows the first mutation battery asked for;
- `a64de10d9` (1:59 AM): the four reviews' findings;
- `4ac637aa0` (2:03 AM): a read that throws beside others leaves none unhandled (found by the new calling-rule rows);
- `c5c59fa01` (2:04 AM): main merged in (the event record, pull request 1192), for the final checks;
- `bdf22ac39` (2:15 AM): rows for the final battery's four survivors, and each player's own ledger tried as a create in
  the denials file (review D's last gap). The rules suite ran on this commit;
- `d28f0f9c9` (2:26 AM): the refuters' findings (below). **The code is frozen here: the battery, the build pair,
  `lint:gate` and the full suite ran on this commit;**
- the commit that adds this record (no code).

No model call, no search, no network: $0. Nothing outside `api/_utils/playerSpend/` imports any of it (a row pins
that), so no route, cron or player reaches it until session 2 wires the research form. Each claim is marked VERIFIED (a
row, a command or a count shown here checked it) or ASSUMED (read and not run).

## The verdict first

| Check | Result |
|---|---|
| The change | 15 files, +2,728 / −0 against main (`git diff --shortstat origin/main`), all new except three: one appended line in `spend.js`, 22 lines in `firestore.rules`, 10 in the allowlist. Over BUILD_RULES §2's review threshold, so reviewed (below). VERIFIED |
| `spend.js` (ruling 8) | **One line appended**, its last: `export { nanosOf, usdOf, isInstant, OP_ID, NANOS_PER_MICRO, PRICED_CACHE_TTLS };` (`api/_utils/practiceField/spend.js:359`). Nothing else in it changed; `spend.test.js` is unchanged and passes. A row pins both (`dark.test.js`). VERIFIED |
| Dark (rule 7) | No module or test outside the folder names a module of the ledger (`dark.test.js`, a walk of api/, src/, scripts/ and test/). The form's switch `SHARED_RESEARCH_FORM_MODE` stays `'off'`. No route, cron or golden moves. VERIFIED |
| No prompt word (rule 8) | `formPrompt.js` and `formPrompt.pin.test.js` are not in the branch's diff. VERIFIED |
| Tests | 5 new files, 168 rows (`ledger.test.js` 69, `store.test.js` 80, `switch.test.js` 7, `limits.pin.test.js` 7, `dark.test.js` 5), plus the rules file `test/rules/playerSpendDenials.rules.mjs`, 16 rows. VERIFIED |
| Review (BUILD_RULES §2) | Four lenses on `c9fd1102c`, then two refuters on the reviewed and the fixed code: 46 findings, none refuted outright; B1's money harms happen only on the test doubles (CONFIRMED-PARTLY). The refuters found five more; four fixed, one written down. Each kept limit is named below. VERIFIED |
| Mutation battery | 127 planted bugs on `d28f0f9c9`, each alone: **125 killed, 2 survived, 0 failed to apply.** Both survivors are equivalent (T04, RD2; below). Control and after: 168 of 168. Every bug the prompt's section 3 names that session 1 has code for is planted and killed. The other two, a paid step without a reservation and a player id read from the body, need session 2's caller. VERIFIED |
| Rules | `npm run test:rules` from an LF snapshot of `bdf22ac39`: **exit 0, Test Files 50 passed (50), Tests 916 passed (916)**; no rules file changed after it. Six planted rules: the control passes 16 of 16, the five others each turn rows red. VERIFIED |
| Full suite (Linux, WSL) | Once, on `d28f0f9c9`: **vitest exit 0; Test Files 1833 passed, 16 skipped (1849); Tests 46,504 passed, 231 skipped (46,735).** VERIFIED |
| `vite build` | Main and `d28f0f9c9` built in one Linux tree: 129 files each, every file byte-identical; a control with one class name in `money.js` builds a different bundle. `lint:gate` on an LF snapshot: exit 0. VERIFIED |

## What was built

| File | What it holds |
|---|---|
| `api/_utils/playerSpend/limits.js` | The limit as ONE frozen named set, `PILOT_LIMITS` (`pilot`, version 1): $10 total; research forms $2.40, monitoring $4.50, Film Room $1.20, archetype $0, reserve $1.90. `PLAYER_SPEND_LIMITS` points at it. Beside it: the search set-aside ($0.012, ruling 5), the stale age (10 minutes) and the open list's size (20). |
| `api/_utils/playerSpend/money.js` | spend.js's own helpers and constants, re-exported, nothing of its own (ruling 8). |
| `api/_utils/playerSpend/ledger.js` | The pure plans: `planReserve`, `planSettle`, `planRelease`, the stale sweep inside `planReserve`, and the reader `monthViewOf`. No clock, store or network. |
| `api/_utils/playerSpend/store.js` | The transaction functions `reservePlayerSpend`, `settlePlayerSpend`, `releasePlayerSpend`, each run inside the caller's transaction, and the reader `readPlayerSpendMonth`. |
| `api/_utils/playerSpend/switch.js` | The master switch's reader: `playerSpendConfig/switch`, read with `tx.get`, never cached. |
| `api/_utils/playerSpend/__fixtures__/spendFixtures.js` | Test fixtures; every amount derived from `limits.js`. |
| The five test files | Above. `limits.pin.test.js` is the one place a test writes the figures (addition 1); it also scans every test that names the ledger for them. |
| `firestore.rules` | One deny block each for `playerSpend/{uid}`, `playerSpend/{uid}/ops/{opId}` and `playerSpendConfig/{doc}`. |
| `test/rules/playerSpendDenials.rules.mjs` | The denials, the owner included, with a positive control. |
| `api/_utils/compositionProtectedStoresAllowlist.json` | Seven write-site entries and `_notes_player_spend` (addition 4). |

## The ledger as built

**`playerSpend/{uid}`, one document a player:** `{ v, uid, current, lastMonth, open, updatedAt }`.
- `current` and `lastMonth` are months. A month is `{ month, limitSet: { name, version }, limitSetsSeen, limitUsd,
  reserveLimitUsd, reservedUsd, settledUsd, lines, flags }`:
  - `month`: the Eastern calendar month, `YYYY-MM` (spend.js's `spendMonthOf`);
  - `limitSet`: the set in force at the month's last reservation; `limitSetsSeen` every set the month was reserved
    under (at most 10);
  - `limitUsd`, `reserveLimitUsd`: that set's total and reserve;
  - `reservedUsd`: the open reservations' maxima; `settledUsd`: what the closed calls cost;
  - `lines.<line>`: `{ limitUsd, reservations, reservedUsd, settledUsd, reservedFromReserveUsd, settledFromReserveUsd }`
    for research_forms, monitoring, film_room and archetype. The last two say how much of the line's money the reserve
    carried. The lines add up to the month's totals; a ledger where they do not is refused (`spend_state_invalid`);
  - `flags`: `{ chargeAboveReservation, staleAtMaximum, unknownParts }`, counts.
- `open`: `{ <opId>: { line, month, maxUsd, fromReserveUsd, reservedAt } }`, at most 20.
- A new month moves `current` to `lastMonth`. A month older than that is no longer held in the ledger; its operations
  keep it.

**`playerSpend/{uid}/ops/{opId}`, one reservation:** created once by `tx.create`:
`{ v, uid, opId, sessionId, line, purpose, month, limitSet: { name, version, totalUsd }, model: { id, maxInputTokens,
maxOutputTokens, attempts, cacheTtl, serverTools, attemptMaxUsd }, searches: { count, setAsideUsd }, priceTableVersion,
maxUsd, fromLineUsd, fromReserveUsd, state: 'reserved', reservedAt }`, and closing fields set to null: `closedBy,
closedAt, chargeUsd, modelChargeUsd, searchChargeUsd, chargeFromReserveUsd, releasedUsd, attemptsMade, searchesMade,
unknownParts, chargeAboveReservation, lateSettledAt`. Closing fills them by one `tx.update`.

**The money.** Whole nano-dollars through spend.js's helpers, never rounded down; the ledger calls no rounding
function of its own (a row scans its sources).
- **A reservation's maximum** = attempts × the most one attempt can cost (spend.js `maxCallChargeMicros`: input at the
  5-minute cache-write rate, output at its rate, rounded UP to the micro-dollar) + searches × $0.012. With the fixtures'
  ceilings (2 attempts of Sonnet 5.5, 47,684 input and 2,000 output tokens, one search) that is $0.29042. Session 2
  sets the form's real ceilings, with the 40,000-byte input ceiling (ruling 1).
- **Refused before any write:** a model the price table does not have (`model_unpriced`), and, as in spend.js, a cache
  use or server tool the table cannot price (`pricing_unsupported`: a 1-hour cache write, any server tool).
- **A settlement charges** each attempt by its usage and each search by its reported cost. An attempt whose usage is
  unreadable (any shape but `{ inputTokens, outputTokens, cacheReadTokens?, cacheWriteTokens? }`) and a search that
  reports no cost are charged at their maximum (rule 4), and so is a part whose charge cannot be held exactly as
  whole nano-dollars (no real call costs that; stored, it would leave the ledger unreadable). A part above what was
  set aside for it is recorded as it is and flagged `charge_above_reservation`, never clamped. Each part is judged on
  its own: an attempt above its own maximum, a search above its own set-aside, or a part beyond those reserved.
- **A release** charges nothing, and the caller must say `modelCalls: 0, searches: 0`.
- **A reservation never settled** is charged its whole maximum by the player's next reservation once it is 10 minutes
  old (the stale sweep). A settlement that comes later adds only what it cost above that maximum, flagged, once
  (question 3). One at or below the maximum writes nothing and leaves no mark, so a later, different one is judged on
  its own: it can only add to the charge, never take from it.

**Borrowing.** A reservation takes its line's own room first, then the reserve's, never another line's; the month's
total is checked on its own. The archetype line has $0, so it draws on the reserve only (ruling 4). A settlement
charges its line first (what the reservation took from the line, then any room the line has left by then) and the
reserve only with the rest.

**The refusals.** A refusal writes nothing and makes no call (rule 3); each logs one line with its code and no dollar
figure (`PLAYER_SPEND_REFUSED`, or `PLAYER_SPEND_STATE_INVALID` as an error). The codes, and what session 2's form
says for each, as approved:

| Code | When | The player is told (session 2) |
|---|---|---|
| `paid_calls_stopped` | the switch says stopped, or its document is malformed | the approved `research_paused` line |
| `month_limit` | no room in the month's total, or in the line and the reserve together | the approved `month_limit` line |
| `open_full` | 20 reservations still open after the stale sweep | the existing `step_in_flight` answer, "A step is already running for this investigation." (addition 3) |
| `op_id_conflict`, `op_already_closed` | the same id with a different call, or a closed one | faults on our side; session 2 chooses the line, with no figure |
| `model_unpriced`, `pricing_unsupported` | a call the price table cannot price | the same |
| `clock_behind_spend_month`, `spend_state_invalid` | a clock behind the stored month; a ledger not as written | the same |

A failed read of the switch is not a refusal: it throws, the caller's transaction fails, and no call is made.

## The limit set, and a limit lowered in the middle of a month (addition 1)

The figures live in `PILOT_LIMITS` alone. Each reservation writes the set's name and version onto its month and its
operation. No test but `limits.pin.test.js` writes the figures, in dollars or in nano-dollars; that file scans every
test that names the ledger, and the fixtures, for them. VERIFIED

When a later release points `PLAYER_SPEND_LIMITS` at a lower set:
- the new set applies from the next reservation: room is always reckoned against the set in force, never a figure the
  ledger stored;
- a month already above it is refused (`month_limit`) until the month rolls over;
- nothing settled is rewritten. The month's record takes the new set's figures at its next reservation, and the
  reader shows both: the month's own `limitUsd` and the set in force, `limitUsdInForce`;
- a settlement still reads the month's own record of its line's limit, but only to split its charge between the line
  and the reserve; it never admits or refuses anything.
Rows: "a lowered line…" and the lowered-limit rows in `ledger.test.js`. VERIFIED

## What a month really cost: the reader (addition 2)

`readPlayerSpendMonth(db, { uid, month })` (`store.js:135`), for us, never a player. By line and in total:
- `settledUsd`, and `fromReserveUsd` (the part the reserve carried);
- `reservations`, of them `settledSteps`, `releasedSteps`, `staleAtMaximum` and `openSteps`;
- `attemptsMade` and `searchesMade`: the model calls and searches the settlements reported (the count of calls);
- `forms`: the forms with a reservation that was not released;
- `unknownParts` and `chargeAboveReservation`;
- `unusedUsd`: the month's limit less what it settled and holds reserved, never below zero (the room unused at the
  month's edge); `overUsd`: what it went above, if anything;
- `ledgerAgrees`: the ledger's record matches the month's operations (totals; by line, the count and every sum).

**Refusals are not counted by the reader.** Rule 3 says a refusal writes nothing, so there is no record to count.
Each refusal is logged as `PLAYER_SPEND_REFUSED` with its code, so the logs count them and say why. This is question 1
below. The two reads are not one moment, so a write between them shows as `ledgerAgrees: false`; read again.

## The open list (addition 3)

At most 20 reservations open. A reservation first settles every open one 10 minutes old at its maximum (the sweep),
then, if 20 are still open, is refused `open_full`, never admitted; the form will answer with the existing
`step_in_flight` line. Open entries from last month count. Rows: "the open list full" on both test doubles, "full, but
stale ones are settled first", "last month's open entries count". VERIFIED

## The switch (ruling 3)

`playerSpendConfig/switch`: missing means running; `{ paidCalls: 'running' }` running; `{ paidCalls: 'stopped' }`
refuses; anything else is malformed and refuses; a failed read throws, so the caller's transaction fails. It is read
with `tx.get` inside the reservation's own transaction, with the other reads, every time: nothing remembers a read (a
row scans the modules for state kept at their top). A stop takes effect on the next reservation, the replay of an open
one included. Settling and releasing never read it: what a call cost is always recorded.

**What it stops in session 1: nothing**, because nothing reserves. After session 2 it stops the research form's paid
steps (Phase 0's row 5), and by construction every later call built on the ledger (the nightly check, the idea
review, the archetype). No read was added to any route that is live today. The group-by-group list of what stops
every other paid call by hand is the final report's (ruling 3), from Phase 0's table.

**Go-live:** nothing must exist in the database first. Deleting the switch document turns paid calls back on.

## The rules and the allowlist, whole (addition 4)

The rules diff against main:

```
diff --git a/firestore.rules b/firestore.rules
index 9e94f3d4a..4b1231840 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -1452,6 +1452,28 @@ service cloud.firestore {
       allow read, write: if false;  // Admin SDK only
     }
 
+    // Beta task 2.3, the player's monthly limit (session 1; build record
+    // docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md): playerSpend/{uid} is one
+    // player's monthly ledger, playerSpend/{uid}/ops/{opId} its reservations, and
+    // playerSpendConfig/{doc} the master switch for paid calls. All three are read
+    // and written only by the server through the Admin SDK, inside transactions.
+    // Nothing in them is readable or writable from the client, the owner included
+    // (the build prompt's rule 9). A block on a document does not cover its
+    // subcollection, so the reservations have their own. These blocks equal the
+    // default deny below, so deploying them changes nothing live. Proven by
+    // test/rules/playerSpendDenials.rules.mjs (npm run test:rules).
+    match /playerSpend/{uid} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
+    match /playerSpend/{uid}/ops/{opId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
+    match /playerSpendConfig/{doc} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
     // ═══════════════════════════════════════════
     // AGENT LEARNING SYSTEM — L1 Foundation (DARK-INERT)
     // Architecture V1.3 (FROZEN), T13: learning evidence is a
```

The allowlist diff against main:

```
diff --git a/api/_utils/compositionProtectedStoresAllowlist.json b/api/_utils/compositionProtectedStoresAllowlist.json
index 1d7ea1d4d..8d930ec9d 100644
--- a/api/_utils/compositionProtectedStoresAllowlist.json
+++ b/api/_utils/compositionProtectedStoresAllowlist.json
@@ -417,6 +417,13 @@
     "api/_utils/ideaPlans/store.js::savePlan::set::unresolved": 1,
     "api/_utils/ideaPlans/store.js::stopPlan::update::unresolved": 1,
     "api/_utils/ideaPlans/store.js::stopPlan::set::unresolved": 1,
+    "api/_utils/playerSpend/store.js::reservePlayerSpend::create::unresolved": 1,
+    "api/_utils/playerSpend/store.js::reservePlayerSpend::update::unresolved": 1,
+    "api/_utils/playerSpend/store.js::reservePlayerSpend::set::unresolved": 1,
+    "api/_utils/playerSpend/store.js::settlePlayerSpend::update::unresolved": 1,
+    "api/_utils/playerSpend/store.js::settlePlayerSpend::set::unresolved": 1,
+    "api/_utils/playerSpend/store.js::releasePlayerSpend::update::unresolved": 1,
+    "api/_utils/playerSpend/store.js::releasePlayerSpend::set::unresolved": 1,
     "api/_utils/practiceField/entry.js::cancel::update::unresolved": 1,
     "api/_utils/practiceField/entry.js::enterIdea::update::unresolved": 1,
     "api/_utils/__fixtures__/deployHarness.js::makeDeployDb::create::unresolved": 1,
@@ -890,5 +897,8 @@
   },
   "_notes_plan_file": {
     "api/_utils/ideaPlans/store.js::savePlan + stopPlan (create, set, update)": "Beta task 2.1, the plan file, session 2 (the founder's go of 16 Dec 2026; Phase 0 answer Q8, rulings R3 to R7; build review docs/audits/20261216_PLAN_FILE_SESSION2_BUILD_REVIEW.md). HUMAN REVIEW: ONE runTransaction per call, every read before every write. savePlan reads FOUR documents: the owner's form session (sharedResearchSessions/{sessionId}), its research record (researchWork/{researchWorkId}, which the builder takes, ruling R1), the plan (ideaPlans/{planId}, its id the session's id) and the player's counter (ideaPlanIndex/{uid}). It writes nothing when the plan exists (that plan is answered, replay: true), when the session is not the caller's or not a form, its record not its own, the form has no chosen stock or is not complete, or the player already follows PLAN_FOLLOW_MAX plans. Otherwise it writes ONE tx.create of the plan (model.js planOf's record, whole) and ONE tx.set of the counter (the plan id added). stopPlan reads the plan and the counter. It writes nothing unless the plan is the caller's (a missing plan and a stranger's answer alike), it is still followed (an ended plan is answered unchanged) and the rev sent is the plan's. Then it writes ONE tx.update of the plan (model.js stoppedPlanOf: status ended, rev + 1, one story line) and ONE tx.set of the counter (the plan id removed). Two create or update sites and two set sites, on ideaPlans and ideaPlanIndex only. NOT a composition-protected store: both are the plan file's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from planRefOf and planIndexRefOf inside a transaction, as recordStep's do. Reached only through the `plan` action of api/forge/shared-research.js, while SHARED_RESEARCH_FORM_MODE admits the player."
+  },
+  "_notes_player_spend": {
+    "api/_utils/playerSpend/store.js::reservePlayerSpend + settlePlayerSpend + releasePlayerSpend (create, update, set)": "Beta task 2.3, the player's monthly limit, session 1 (the founder's go and rulings of 17 Dec 2026; build record docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md). DARK IN SESSION 1: nothing outside api/_utils/playerSpend/ imports these functions (pinned by api/_utils/playerSpend/dark.test.js), so none of these seven sites runs until session 2 wires the research form. HUMAN REVIEW: each function runs inside the CALLER'S transaction and reads everything before it writes. reservePlayerSpend reads the master switch (playerSpendConfig/switch), the player's ledger (playerSpend/{uid}), this operation (playerSpend/{uid}/ops/{opId}) and each open operation old enough to be stale (limits.js STALE_AFTER_MS). It writes nothing when the switch is stopped or malformed (a failed read of it fails the whole transaction), when the operation already exists (an open one is answered as a replay, a closed one refused), when the model is not in the price table or the call states a cache use or server tool the table cannot price, the clock is behind the ledger's month, the ledger is not as written, the open list is full (OPEN_MAX) or the month's total, or the line and the reserve together, lack room for the call's maximum. Otherwise it writes ONE tx.update per stale operation (closed at its maximum, closedBy stale_sweep), ONE tx.create of the operation (ledger.js planReserve's record, whole) and ONE tx.set of the ledger (planReserve's ledger, whole). settlePlayerSpend and releasePlayerSpend each read the ledger and the operation, and write nothing unless the operation is the caller's, still open, and held open by the ledger; then ONE tx.update of the operation (how it closed: the charge, part by part) and ONE tx.set of the ledger. The one exception, a settlement only: an operation a later reservation's sweep already charged at its maximum, whose settlement says it cost more than that maximum. Then the same ONE tx.update of the operation and ONE tx.set of the ledger add only the difference, flagged, once; at or below the maximum nothing is written. A release is only for a step that made no model call and no search, and its caller must say so. Neither reads the switch: what a call cost is always recorded. Three update sites, one create site and three set sites, on playerSpend/{uid} and playerSpend/{uid}/ops/{opId} only. NOT a composition-protected store: both are the ledger's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from ledgerRefOf and opRefOf inside a transaction the caller hands in, as the plan file's do. Taking the player's id from the signed-in request (or the owner-checked session), never from a body field, is a duty of session 2's caller: nothing in session 1 enforces it, since nothing calls these functions yet."
   }
 }
```

The guard on protected stores (`compositionProtectedStores.scan.test.js`) sees the seven write sites even while
nothing calls them, so their entries are in session 1, as addition 4 asked. Each is at count 1. VERIFIED

## The calling rule, for session 2

The server SDK refuses a read after a write in one transaction (`@google-cloud/firestore`, `transaction.js:96-97`).
Neither in-memory double does. Each ledger function reads first and writes after, so a caller makes **at most one
ledger call per transaction, after its own last read and before its own first write**. The rule is written in
`store.js`'s header, and every `store.test.js` transaction runs through a strict wrapper that throws on a read after a
write. Two rows show a caller that writes first, or calls twice, fails. VERIFIED

## The review (BUILD_RULES §2)

The branch changes more than 10 files and more than 1,500 lines, so the review is mandatory.
- **Four lenses, each read-only on its own `git archive` snapshot of `c9fd1102c`.** Each was told to find faults, not
  to confirm the build:
  - A: the money and the ledger's arithmetic (`ledger.js`, `limits.js`, `money.js`);
  - B: transactions, Firestore's rules for them, and the switch;
  - C: the build against the letter of the prompt and the rulings;
  - D: the tests, by 38 planted bugs of its own.
- **Every finding went to a refuter**, a separate agent with its own two snapshots: the reviewed code (`c9fd1102c`)
  and the code after the fixes (`c5c59fa01`). It reproduced each finding on the reviewed code or argued against it,
  marked it CONFIRMED, CONFIRMED-PARTLY or REFUTED, then ran each confirmed repro again on the fixed code. Refuter 1
  took A and D; refuter 2 took B and C. Refuter 2 ran B's transaction cases on the real `@google-cloud/firestore`
  7.11.6 `Transaction` class, with every network call made to throw. Both deleted their scratch files and showed none
  were left. Both noted that vitest updated its results cache in the shared `node_modules` (ignored by git).
- **The refuters' own findings were fixed in `d28f0f9c9`**, and the final battery planted bugs in that code too.

**The verdict.** 46 findings: A 9, B 7, C 12, and D's 18 surviving bugs. Three were found twice: A1, B2 and C7 (a late
settlement above the maximum dropped); A3 and C3 (pricing the table cannot do); A8, B4 and C5 (counting refusals).
None was refuted outright.
- **B1 is CONFIRMED-PARTLY.** Its money harms (a reservation admitted twice, a player shut out) happen only on the
  in-memory doubles. On the real class every such case throws "Firestore transactions require all reads to be
  executed before all writes", and nothing is written. What stands is the gap: the doubles let tests pass that would
  fail every paid step on the server. Answered by the calling rule and the strict wrapper (above).
- **RD2's claim that it is equivalent holds.** All 12 rates in today's table are whole nano-dollars a token; 600,000
  random usages gave no difference.

| Finding | Verdict | What was done |
|---|---|---|
| A1, B2, C7: a late settlement above the maximum, after the sweep, dropped with no flag and no log | CONFIRMED | Fixed: the difference is added and flagged, once (choice A, question 3) |
| A2: a settlement split by the reservation's split, not the line's room at the time | CONFIRMED-PARTLY fixed | Fixed for the room the line has when it settles. **Kept:** with two open steps, the one that borrowed settling first still charges the reserve, because the other step's reservation still fills the line; nothing moves the charge back later. Money-safe: it only uses more of the reserve |
| A3, C3: a 1-hour cache write or a server tool reserved and settled at the 5-minute rate | CONFIRMED | Fixed: refused as `pricing_unsupported`, as spend.js does |
| A4: a usage with a key the ledger does not know priced at zero for that key | CONFIRMED | Fixed: exactly four keys, any other shape charged at the maximum |
| A5: `ledgerAgrees` blind to the reserve's parts and the count | CONFIRMED | Fixed |
| A6, C4: a release counted as a call and a form | CONFIRMED | Fixed: `reservations`, split by how each closed; `forms` leaves releases out |
| A7: `unusedUsd` from the month's own limit, and below zero | CONFIRMED-PARTLY fixed | Fixed below zero (`overUsd` beside it). **Kept:** unused room is reckoned against the limit the month ran under; the set in force is shown beside it (`limitUsdInForce`) |
| A8, B4, C5: refusals not counted | CONFIRMED | Each refusal now logs one line. **Question 1.** The logs are an upper bound: a refusal that a retry then admits has still logged |
| A9: a usage with no input token charged at the maximum | CONFIRMED | **Kept:** it errs high. Session 2's form sends no cache, so its calls always report input |
| B1: the calling rule half written; the doubles allow a read after a write | CONFIRMED-PARTLY | Fixed: the rule in `store.js`'s header, every `store.test.js` row through a strict wrapper, two rows. The shared doubles are unchanged: **session 2's form tests need the wrapper too** |
| B3: 23 reads one after another | CONFIRMED | Fixed to two waves (`Promise.all`). Not `getAll`: neither double has it |
| B5: the reader's two reads are not one moment | CONFIRMED | Written down (`store.js`): read again |
| B6: the above-reservation log line written before the commit | CONFIRMED | Written down: a retry logs again; the line says "to be recorded as charged when the caller's transaction commits" |
| B7: a race row titled by the double's outcome, not the server's | CONFIRMED | Reworded, with the server's lock explained |
| C1: the rules and the allowlist cite this record, absent | CONFIRMED | This record |
| C2: the player-facing mapping not written | CONFIRMED-PARTLY | Written in `ledger.js`'s header (FOR THE CALLER) and `switch.js` |
| C6: a replay after a stop, or of a closed reservation, answers otherwise than spend.js | CONFIRMED | Deliberate, unchanged. **Question 2** |
| C8: ruling numbers off by one after 3b | CONFIRMED | Fixed |
| C9: error text claimed "the signed-in player's id"; a planted object cache passed the source scan | CONFIRMED | Fixed the text, widened the scan. **Kept:** a factory call (`Object.create(null)` held at the top) still passes the scan; the rows that read the switch on every reservation catch a cache whatever its form |
| C10: the figure scan narrower than "any spelling" | CONFIRMED-PARTLY fixed | `.012`, the nano-dollar spellings and new files are caught. **Kept:** a bare `10` is not scanned; it would match every other ten |
| C11: a copied constant | CONFIRMED | Fixed: imported through spend.js's one export line |
| C12: no record of the planted bugs | CONFIRMED | The battery below |
| D's 18 survivors (G1 to G13, AT1, RD2) | CONFIRMED | Rows for each in `a64de10d9` and `bdf22ac39`; all killed in the final battery but RD2, which is equivalent |
| Refuter 1: the above-reservation flag judged pooled totals, though its comment said "a part" | CONFIRMED (nit) | Fixed in `d28f0f9c9`: each part on its own, and a part beyond those reserved counts whole |
| Refuter 1: a search reporting about $1e299 stored Infinity and refused the player for good, next month included; above about $9 million a charge lost exactness | CONFIRMED (low) | Fixed in `d28f0f9c9`: a part that cannot be held as whole nano-dollars is charged at its maximum, as unreadable |
| Refuters 1 and 2: a late settlement at or below the maximum leaves no mark, so a later, different one is not refused | CONFIRMED (nit) | **Kept, written down:** it can only add to the charge, never take from it |
| Refuter 2: the allowlist note said settlements write only on an open operation, and omitted `pricing_unsupported` | CONFIRMED | Fixed in `d28f0f9c9` |
| Refuter 2: a malformed switch logged like a stop | CONFIRMED (nit) | Fixed in `d28f0f9c9`: the line carries the switch's state |

Refuter 2 also checked B's four notes for session 2: all true (below, with its additions).

## The mutation battery

Each planted bug was applied alone in an LF snapshot of the code, then the folder's five test files run, then every
file restored and its SHA-256 checked. A bug counts as killed only when vitest ran and a row failed, not when a file
failed to load. The battery ran twice: 119 bugs on `4ac637aa0`, then the final 127 on `d28f0f9c9`.

**The final run, on `d28f0f9c9`: 125 killed, 2 survived (both equivalent, below), 0 failed to apply.** The control
before the bugs and the run after them both passed 168 of 168. The snapshot was checked byte for byte against the
commit afterwards. The 127:
- 50 from the first battery, which ran on `c9fd1102c` (47 killed then; the two survivors that were real gaps got rows
  in `4e0a2053d`). Six were re-anchored to the final code, where the review round moved it: L20, L25, L33, T01, T07, D02.
- 38 from reviewer D, who wrote them against `c9fd1102c` (21 killed then). Five were re-anchored the same way: SW3,
  RD5, ST4, RW1, SP1.
- 31 new, for the code the review round added (N01 to N30, and N10b);
- 8 new, for the refuters' fixes in `d28f0f9c9` (N31 to N38): an attempt or a search above its own set-aside not
  counted, a part beyond those reserved judged as if reserved, the flag pooled again, an unholdable charge stored as
  it is (one for attempts, one for searches), and a switch refusal logged without its state. Seven of the first 119
  were re-anchored to the rewritten charge lines: L01, L02, L03, RD2, RD3, RD4, UK1.

**The first run, on `4ac637aa0`: 113 killed, 6 survived, 0 failed to apply.** Four of the six were real gaps in the
new code, each closed by a row in `bdf22ac39` and each killed when planted again against it:
- AT1: a fourth model attempt accepted;
- N10: at a settlement, the line's room not floored at zero (with a line lowered below what it carries, part of the
  line's own charge moved onto the reserve);
- N10b: the same for a late settlement's excess (the reserve took more than the excess);
- N25: a reservation the sweep charged in full counted by the reader as settled by its caller.

**Two survive, both equivalent:**
- T04, the reader's query not filtered to the month: `monthViewOf` drops every other month's operation itself
  (`ledger.js` `op.month !== month`), so only the read's cost changes.
- RD2, a model charge rounded to the nearest nano-dollar in place of up: every rate in the price table is a whole
  number of nano-dollars a token, so no usage gives a fraction to round. A rate that is not would make it a real bug.

**The bugs the prompt names (section 3):**
- a release where a call was made: L04, RL1;
- a charge rounded down: L01, L02, L03, RD1, RD3, RD4, RD5;
- a cached switch: S01, S02, SW1, SW2, and the switch read outside the transaction, S03, SW3;
- a dollar figure in a player's answer: L26, L27, DF1, DF2, DF3; and in a refusal's log line, N27;
- a paid step that runs without a reservation, and a player id read from the body: **session 2's.** Session 1 has no
  caller to plant them in. Its nearest guards are planted: a path not built from the uid (T06, PA3), a uid changed on
  the way (PA1) or not checked before a path is built (T02, PA2), and a settlement on a stranger's operation (L22).

**The rest, by rule:**
- the limit at the charge (rule 3): the maximum counts every attempt and the searches (L29, L30); exactly the limit
  (L16, L17, L18, LM2, LM3); a refusal that writes (T01, RW1); the open list (L10, L11, OL1, OL2); a replay ignoring the
  model or its ceilings (RP2, RP3, N07); a cache use or server tool the table cannot price (N01 to N06);
- an unknown cost at its maximum (rule 4): an unreadable attempt, an unpriced one or a search with no reported cost
  charged at zero (L05, L06, L07, UK1); usage of a shape the ledger does not know (N08); cache rates swapped (UK2); the
  sweep (L08, L09, ST1 to ST4, T03, T07); a late settlement (L33, N12 to N18);
- the split and borrowing: L15, L20, BR1 to BR3, SP1, SP2, N09 to N11;
- the limit set (addition 1): L13, L14, L28, LM1, P01, P02;
- the reader (addition 2): L24, L25, N19 to N25, N30;
- the switch (ruling 3, rule 10): S04 to S06, RP1, L12, T05;
- the store: the calling rule (N28, N29), a refusal not logged (N26) or a switch refusal logged without its state
  (N38), the stores fail closed (EX1, EX2, L19, L22, L23, L31, L32);
- the above-reservation flag, part by part: N31 to N35; a charge that cannot be held: N36, N37;
- dark and add-only (rule 7, ruling 8): D01, D02.

## The rules suite, the build and lint

**The rules suite.** `npm run test:rules` from an LF snapshot of `bdf22ac39`: **exit 0, Test Files 50 passed (50), Tests 916 passed (916).** Neither
`firestore.rules` nor any file under `test/rules/` changed after `bdf22ac39` (`git diff --quiet bdf22ac39 d28f0f9c9`).

**Six planted rules**, each written into `firestore.rules` alone, the denials file run under the emulator, then the
rules restored and their SHA-256 checked (`723dc308cd49…` after every run):
- R0, no change (the control): 16 of 16 pass;
- R1, the owner may read their ledger: 4 rows red;
- R2, the owner may write their reservations: 2 red;
- R3, any signed-in user may read the switch: 4 red;
- R4, the ledger block deleted (the default deny still holds; the posture row catches it): 1 red;
- R5, a player may create their own ledger: 4 red. Against the denials file before `bdf22ac39`, R5 already turned 2
  rows red (a privileged context's own ledger was never seeded, so its write was a create; and the posture row).
  Review D's gap was narrower than reported. The new lines try each player's own ledger as a create, so the owner's
  and another user's rows catch it too.

**`vite build`.** Main (`258f00d4a`) and the branch built in one Linux tree, at `bdf22ac39` and again at `d28f0f9c9`:
129 files each, every file byte-identical (tree hash `39beb8ba538213f6` for main and both heads). The control, one
comment holding the class name `w-[3px]` added to `money.js`, builds a different bundle (239 differing entries), so a
CSS rule minted from the ledger's files would have shown: Tailwind reads `api/`.

**`lint:gate`**, on an LF snapshot: exit 0 at `bdf22ac39` and at `d28f0f9c9`.

## The full suite

Run once, on `d28f0f9c9` (main merged in), in a clean Linux worktree at that commit. Node 20.20.2, `TZ=UTC`, `CI=true`,
`--maxWorkers=8`, under the machine's suite lock with no other suite running. 2:35 to 2:42 AM.

```
vitest exit: 0
 Test Files  1833 passed | 16 skipped (1849)
      Tests  46504 passed | 231 skipped (46735)
   Duration  431.42s
```

No unhandled errors were reported. The commit after it adds this record only; no test walks `docs/audits/`.
VERIFIED

## For session 2

- **Reserve in `beginStep`, on the non-replay path only.** `reservePlayerSpend` answers `{ ok: false, code }`; it does
  not throw. `beginStep` refuses by throwing, so session 2 must turn the answer into a throw, or the quota and
  `lastStep` writes would commit on a refusal.
- **Settle in `recordStep` and `recordRead`.** A settlement inside `recordStep` dies with it when `recordStep` refuses
  (`session_not_open`, `step_in_flight`, `budget_spent`, `summary_conflict`). `failStep` makes one attempt and is
  best-effort. Either way the reservation stays open, held at its maximum, and is charged that maximum by the
  player's next reservation at least 10 minutes later (not on a timer): rule 4 holds.
- **Test the form on the strict wrapper.** The shared doubles still accept a read after a write; the form's own
  tests need `store.test.js`'s strict wrapper, or they can pass while every paid step fails on the server.
- **Map the adapter's usage.** `modelTurn` reports `{ input, output }`; the ledger reads only `{ inputTokens,
  outputTokens, cacheReadTokens?, cacheWriteTokens? }` and charges any other shape at the maximum.
- **The player's id** comes from the signed-in request or the owner-checked session, never the body. Nothing in
  session 1 can enforce it; the planted bug "a player id read from the body" is session 2's, as is "a paid step that
  runs without a reservation".
- **A failed switch read** reaches the route as an error. Session 2 chooses what the player sees for it.
- **Logs before commit.** `PLAYER_SPEND_CHARGE_ABOVE_RESERVATION` is logged inside the transaction, so a retry logs
  it again and a failed commit still logged it; the line says "to be recorded as charged when the caller's
  transaction commits".
- **The reads.** A reservation issues its three reads together, then the stale ones together (`Promise.all`; the
  doubles have no `getAll`). With 20 stale reservations that is two round trips, not 23.
- Addition 5 (what would shrink a step's set-aside further, and what each would cost to build) is session 2's report.

## Questions for the founder

1. **Counting refusals (addition 2 against rule 3).** Addition 2 asks the reader for how many reservations were
   refused and why; rule 3 says a refusal writes nothing. As built, nothing is written and each refusal logs one line
   with its code (`PLAYER_SPEND_REFUSED`), so the logs count them. Is a count from the logs enough, or should a refusal
   write a counter (which would break rule 3's letter)?
2. **A replay after a stop, and a replay of a closed reservation.** The prompt's section 3.1 says "a replay of the same
   call answers what it answered". As built, a stopped switch refuses even the replay of an open reservation (so a
   stop cannot be stepped round by resending the id), and the replay of a reservation already closed answers
   `op_already_closed`. spend.js answers a replay in any state. Keep this, or answer replays first?
3. **A settlement that comes after the sweep.** The sweep charges a reservation its maximum after 10 minutes. If its
   settlement arrives later and the call cost more than that maximum, the difference is added to the operation, its
   line and its month, and flagged, once (choice A). The other choice is to log it and write nothing (choice B). I
   chose A because section 3.1 says a charge above the set-aside "is recorded as it is and flagged". A late settlement
   at or below the maximum writes nothing: the maximum stays charged, and is not given back. Keep A, or B?

## Left alone

- **The desks.** The Practice Field's $3 a book stays as it is (ruling 2); its calls do not count toward the $10 in
  this task. `spend.js` gained only the one export line.
- **The dollar figures already in the form's answer** stay (ruling 7); task 2.4 removes them. The new refusals carry
  no figure, at any depth (a row walks every answer).
- **The Film Room debrief** is not on the $1.20 line (ruling 3b).
- **The open routes** (Phase 0's rows 24 and 25) are a separate task (ruling 9).
- No route, request, copy, golden or client file. The form's switch stays `'off'`.
