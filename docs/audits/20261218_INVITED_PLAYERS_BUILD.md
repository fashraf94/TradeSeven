# Beta task 2.4, invited players and privacy: the build record

Date: Friday 18 Dec 2026, US Central. Branch `claude/invited-players`. The Phase 0 report and the founder's rulings R1 to
R10: `docs/audits/20261217_PHASE0_INVITED_PLAYERS.md`. The review record:
`docs/audits/20261218_INVITED_PLAYERS_REVIEW.md`. Commits: `7a6b105fa` (the build), `cfba5002c` and `9813d0748` (the
review's fixes and rows), and the commits after them (these two records).

The brief, in its order of authority: the rulings R1 to R10 (they win); the Phase 0 report (its Q12 write list is the
default build); the build prompt (its rules and its section 3 tests); `docs/BUILD_RULES.md`. The go of 18 Dec 2026
approved the form's three lines (its item 6) and asked for the notice's contact; none was typed, so the contact is the
placeholder, held in one named constant. Your answers of 18 Dec 2026 to the build's eight questions are in section 11;
no contact was typed under them either.

$0: no model call, no search, no network request, never a request to the live site. Nobody is invited:
`INVITED_PLAYER_UIDS` is set nowhere, and `SHARED_RESEARCH_FORM_MODE` stays `'off'`. Secrets and account-id lists are
named, never read or printed. No sealed file was opened. Nothing was deployed: the rules change is a go-live step.

## The verdict first

| Check | Result |
|---|---|
| Built as ruled | Yes: R1 to R10, the go's items 1 to 6, and F1. Nothing stopped the build. |
| Nobody invited, the switch off | `INVITED_PLAYER_UIDS` is set in no file; `SHARED_RESEARCH_FORM_MODE = 'off'` (`src/config/sharedResearchFlags.js`), its pin unchanged |
| The full suite, once, on Linux (WSL; 8 workers; TZ=UTC; Node 20) | exit 0; test files: 1862 passed, 16 skipped, of 1878; tests: 47,249 passed, 231 skipped, of 47,480. On `9813d0748`, 7:55 to 8:03 PM CT |
| `formPrompt.js` and `formPrompt.pin.test.js` | byte for byte main's (`git diff --quiet e6f06d0cb` on both) |
| Every fixture of main | unchanged; one fixture added (`api/forge/__fixtures__/invitedOff.main.json`) |
| The switch-off golden | passes on main's own code (an archive of `e6f06d0cb`, 8 of 8) and on the branch |
| The saved sittings replay | 304 of 304 forms the same as main's (differ 0), on the fix commit `cfba5002c` |
| The emulator | the rules suite in WSL on `9813d0748`: exit 0, `Test Files  55 passed (55)`, `Tests  979 passed (979)`, the build's `invitedPlayersIds` (9 rows) and `playerNoticesDenials` (6) among them. On this machine's emulator, lens C's three rules plants and the reserved-id plant each turned rows red |
| `lint:gate` | exit 0, no output, in WSL on `9813d0748` |
| The `vite build` pair | main and the head build the same 129 files, 128 byte for byte; the CSS is the same. The one that differs is a source map that carries `src/config/sharedResearchFlags.js`'s source text, whose docstring the review reworded; its mappings and the shipped JavaScript are the same. The control (one utility word in a server file) changes 239 files |
| The review (BUILD_RULES section 2) | four lenses and three refuters; no blocking finding. 41 findings, one MAJOR (IPC-1, a row that could not fail). Every one was fixed, proven, or put to you as a reading (section 11). |
| The mutation battery | 47 plants on `cfba5002c`: 46 red. IPM-2 stays green on the invited rows because the view cuts the field it plants; it is red on your rows, and two stronger variants are red on the invited rows. The fix check's five green plants, planted again on `9813d0748`: 5 of 5 red |
| The rules diff and the allowlist diff | whole, in section 5 |
| The pull request | [#1199](https://github.com/fashraf94/TradeSeven/pull/1199), a draft, on Hold |

## 1. What was built

| Piece | Where | What it does |
|---|---|---|
| The invited list (R1) | `api/_utils/invitedPlayers/list.js` | `INVITED_PLAYER_UIDS`, read at call time; unset, empty or any malformed entry admits nobody (`parseInvitedPlayers`, :27); the cockpit list's parser, imported |
| The gate's invited door (R1) | `api/_utils/sharedResearch/gate.js` `invitedPlayerOnFor` (:150), the gate (:188-204) | The owner's admission first. A caller it does not admit comes in as invited only when the form's switch is `'allowlist'`, the list names them, and the cockpit list does not (:153, the review's IPA-2). Resolves `{ user, invited: true }`. Anyone else: the same 404 as before |
| The invited handler (R2, R3, R5, R6) | `api/forge/shared-research.js` `handleInvited` (:1606) | `form`, `plan` and `notice` only (`INVITED_ACTIONS`, :1586); every older action answers as an unknown one (400). The notice check before every `form` and `plan` operation (:1616). A string session or plan id that is malformed or reserved is read as `'none'`, a missing one (`invitedIdOf`, :1592). Every answer goes through the cut (`playerResponseOf`, :1607) |
| The cut (R5) | `api/_utils/invitedPlayers/playerView.js` | An ALLOWLIST: `PLAYER_ANSWER` (:118) and its shapes; a field not named is left out, at every status |
| The notice (R6) | `api/_utils/invitedPlayers/notice.js`, `noticeContact.js` | The words, version 1, word for word; the record `playerNotices/{uid}`; `acceptNotice` (`notice.js:78`), one transaction, read then one set; refused while the contact is the placeholder (`noticeReady`, `notice.js:49`) |
| The GET (R2, R3, R6, R10) | `api/forge/shared-research.js` `handleGet` (:262-299) | The open list for an invited player: forms only, a finished form left out, with `notice: { version, accepted }` (:269-270); Explore refused (:277); a non-form session answers as a missing one (:285) |
| R10 | `api/_utils/sharedResearch/store.js` `listOpen` (:191) | `leaveDone` (:198): a form whose `next` is `'done'` is left out, for a caller the form's switch admits; `formsOnly` (:199): an invited player's list holds forms only (the review's IPA-3). Nothing is written |
| The go's item 6 | `api/_utils/sharedResearch/copy.js` `SR_FORM_STEP_COPY` (:79), `gate.js` (:220), `shared-research.js` (:1244) | A refusal of the form's step with `step_limit`, `budget_paused` or `budget_spent` reads the form's line, for every player; the older steps keep theirs |
| The rules (R4, R6) | `firestore.rules` (:1433, :1533) | `sharedResearchSessions`: no client reads it, the owner included. `playerNotices`: deny-all |
| The protected-store count | `compositionProtectedStoresScan.js` (:336), the allowlist | `playerNotices` is counted; its one writer is named |
| F1 | `api/_utils/ideaPlans/model.js` (:12-15) | The header says the opening words ARE kept in the plan; the step words are not copied |

Not built, as ruled: the notice's sheet (the screen), the removal script (R7, its own task before 11 January), any
change to the daily limits (R8).

**Where Q12's write list was changed.** Q12 named `playerFormViewOf` in `form.js` and `playerPlanViewOf` in
`ideaPlans/model.js`. R5 changed the method to an allowlist, so the views are one module, `playerView.js`, which names
what is kept; `formViewOf` and every stored form and plan are untouched.

## 2. Every line and screen state an invited player can meet, and when

Every line is the server's, word for word (`api/_utils/sharedResearch/copy.js`, the plan's lines from
`api/_utils/ideaPlans/words.js`). An invited player's answer carries `error` and `message` and nothing else of the
refusal (R5).

**Before the route knows who they are (the gate; the same for everyone):**

| When | Status | Code | Line |
|---|---|---|---|
| Not signed in, or a bad token | 401 | `Authentication required` | the token check's own message, e.g. "Missing or invalid Authorization header" |
| Not on the invited list, or the list unset, empty or malformed, or the form's switch `'off'`, or the research route `'off'` | 404 | `disabled` | Shared Research is not available yet. |
| A method other than GET or POST | 405 | `Method not allowed` | (no line) |
| More than 10 POSTs or 30 GETs in a minute | 429 | `rate_limited` | Too many requests in the last minute. Wait a moment and try again. |

**The notice (R6):**

| When | Status | Code | Line |
|---|---|---|---|
| Any `form` or `plan` request before they accepted the current version (also after a new version) | 403 | `notice_needed` | Before you start, read the note on what we keep and choose "I understand". (written by the build; you approved it on 18 Dec 2026, section 11) |
| `notice` `accept` while the contact is still the placeholder | 403 | `notice_needed` | the same line |
| `notice` `accept` with a version that is not the current one | 400 | `invalid_request` | That request could not be read. Try again. |
| `notice` `accept`, the current version | 200 | | `notice: { version: 1, accepted: true }` (and `replay: true` when already accepted) |

**Opening a form (`form` `open`):**

| When | Status | Code | Line |
|---|---|---|---|
| Their words empty or over 500 characters | 400 | `invalid_observation` | Your words are 1 to 500 characters. |
| A bad request id, or a ticker that is not on the research list (today's list: section 3) | 400 | `invalid_request` | That request could not be read. Try again. |
| A fourth open in one US Eastern day (three a day) | 429 | `daily_limit` | You have opened today's investigations. You can open another tomorrow. |
| No agent yet (onboarding makes it) | 503 | `attribution_unavailable` | Your agent could not be found, so nothing was started. Try again. |
| Opened | 200 | | the form, `next`, the day's counts |

**A step (`form` `step`):**

| When | Status | Code | Line |
|---|---|---|---|
| A missing, another player's, a malformed or a reserved session id | 404 | `session_not_found` | That investigation could not be found. |
| A step id that is not a UUID, or a choice that is not an object | 400 | `invalid_request` | That request could not be read. Try again. |
| A choice when none is asked, none when one is, a choice not offered, a finished form, the read's own step id again, or a session of their own that is not a form (a uid with a cockpit past) | 400 | `invalid_intent` | That choice is not open for this investigation right now. |
| Another step of theirs still running (35 s), or their ledger's open list full | 409 | `step_in_flight` | A step is already running for this investigation. |
| The form has taken all six of its steps | 409 | `budget_spent` | This form has used all of its steps. You can still open it or close it. (the go's item 6) |
| 30 step calls in one US Eastern day | 429 | `step_limit` | You have used today's research steps. You can take another tomorrow; your form is kept as it is, and you can still open it or close it. (item 6) |
| The app's daily ceiling reached (section 3, step 6) | 503 | `budget_paused` | Research steps are paused for today because the daily research budget is used. Your form is kept as it is, and you can still open it or close it. (item 6) |
| No room in the month's $10 for the step's maximum | 429 | `month_limit` | This month's research steps are used. I can take the next step from the first day of next month; your form is kept as it is, and you can still open it or close it. |
| The paid-calls switch stopped, or the ledger refused for a fault on our side | 503 | `research_paused` | I can't take research steps right now. Your form is kept as it is, and you can still open it or close it. |
| The step had more to read than a step can take | 400 | `form_step_too_large` | This step had more to read than a step can take, so it stopped before giving an answer. You can close this form. |
| The model, the search or the checks failed (200), a deadline (504), the record (409 or 500) | as set | `step_failed` | (no line on this answer, main's shape; `session.lastStep.error` carries the failure's code) |
| Anything else | 500 | `server_error` | Something went wrong with the research. Try again. |
| The step ran | 200 | | the form, `next`, `changed`, the day's counts |

**Following and reading plans (`plan`):**

| When | Status | Code | Line |
|---|---|---|---|
| `save` on a missing, another player's, a malformed or a reserved session id | 404 | `session_not_found` | That investigation could not be found. |
| `save` on a session that is not a form | 400 | `invalid_intent` | That choice is not open for this investigation right now. |
| `save` with no stock chosen | 400 | `plan_no_choice` | No stock was chosen in this research, so there is nothing to follow. |
| `save` on research missing a part | 400 | `plan_not_finished` | This research is missing one of its parts, so it cannot be followed. |
| `save` with five plans already followed | 409 | `plan_limit` | You are following 5 plans, the most at one time. Stop following one of them to follow this one. |
| `read` or `stop` on a missing, another player's, a malformed or a reserved plan id | 404 | `plan_not_found` | That plan could not be found. |
| `stop` with an old `rev` | 409 | `plan_stale` | This plan changed in another tab or on another device. Here it is as it is now: please try again. (The answer carries the plan as it is now.) |
| A bad op, a non-string id, a bad `rev` | 400 | `invalid_request` | That request could not be read. Try again. |
| `save`, `list`, `read`, `stop` done | 200 | | `plan`, or `plans` with `following` and `max` |

**Reads (GET), which are not notice-gated (a reading, section 11):**

| When | Status | Code | Line |
|---|---|---|---|
| `?list=open` | 200 | | `open` (at most three of their half-done forms), `quota`, `notice: { version, accepted }` |
| `?sessionId=` their own form | 200 | | `session`, `record`, `companies`, `form`, `next`, `quota` |
| `?sessionId=` missing, another player's, malformed, reserved, or not a form | 404 | `session_not_found` | That investigation could not be found. |
| `?list=explore`, an unknown list, or an id that is not a string | 400 | `invalid_request` | That request could not be read. Try again. |
| Any older action (`frame`, `open`, `step`, `close`, `adopt`, `card`, `question`) or an unknown one | 400 | `invalid_request` | That request could not be read. Try again. |

**The screen states the answers carry** (for the form's screen task, section 6): the notice's `accepted`; the form's
`next`, which is `'step'` (a step can run), `'choose'` (the first pass waits for their choice) or `'done'` (finished:
it can be followed); `form.state`, `form.pass` and `form.stepsUsed`; `session.lastStep.status` (`running`, `completed`,
`failed`); a plan's `status` (`following`, `stopped`) and `health.state`; and `quota`, their own day's counts.

**Lines that still say "investigation"** and reach an invited player: `session_not_found`, `daily_limit`,
`invalid_intent`, `step_in_flight` (above). They are main's, shared with the older steps; no ruling changed them.

## 3. The go-live steps, in order

1. **The notice's contact.** You give the contact. Your one-line PR sets `NOTICE_CONTACT` in
   `api/_utils/invitedPlayers/noticeContact.js` and moves its row in `notice.test.js` ("the contact is the
   placeholder", which says the notice must not be shown while it is). Until then no invited player can accept the
   notice, so none can open a form (403 `notice_needed`).
2. **The rules deploy.** `npm run deploy:rules`, by you. It closes `sharedResearchSessions` to every client, the owner
   included (R4), and adds the deny-all `playerNotices` block (equal to the default deny). No screen reads a session
   directly (no `src/` module names `sharedResearchSessions`; VERIFIED by grep). Before any invited player.
3. **Admit one person.** In Vercel, Production only, add their account id to `INVITED_PLAYER_UIDS` (comma-separated, a
   server-only variable: never a `VITE_` one) and redeploy; the list is read at call time, on the deployment that has
   it. The first person is the fresh second account of step 7.
4. **The agent onboarding makes.** The person signs in and finishes onboarding, which creates their agent. Without it
   their first open answers 503 `attribution_unavailable`.
5. **The form's switch.** Your one-line PR moves `SHARED_RESEARCH_FORM_MODE` to `'allowlist'` with its pin
   (`sharedResearchFlags.test.js`). At `'allowlist'` it opens the form to you and the invited players' door to the
   list (its docstring now says so); at `'off'` an invited player gets the 404 on every request. There is no form screen
   yet (no `src/` file sends `action: 'form'`): the screen task ships before this matters to a player.
6. **The app's daily ceiling.** `SHARED_RESEARCH_GLOBAL_STEPS_PER_DAY` (server-only; default 150,
   `src/constants/sharedResearch.js`). It counts completed steps across all players in a US Eastern day and pauses
   everyone's steps when reached (503 `budget_paused`); step calls, retries included, pause at twice the figure. Each
   account that can take research steps has at most 30 step calls a day (`STEP_CALLS_PER_DAY`), and a completed step is
   one of them. Those accounts are the N invited players and the K accounts on `COCKPIT_ALLOWLIST_UIDS` (at least two:
   you and your test account). So **30 × (N + K)** means no player is ever paused by the others. With K = 2: N = 3 needs
   150 (the default), N = 4 needs 180, N = 5 needs 210, N = 10 needs 360, N = 20 needs 660. A typical day of three new
   forms, six steps each, is 18 steps an account: 18 × (N + K) is the figure for a typical day, not the most. (The first
   draft of this step said 30 × (N + 1), which left out the test account.)
7. **Your check with a second account.** Use a FRESH account, not the test account: the test account is on the
   cockpit list, so it keeps your path (R1) and proves nothing about the invited one (the review's IPR-11). On it:
   the notice is asked; accept; open a form, leave, find it on another device; follow its plan; your own account's ids
   answer 404 to it, and its ids answer 404 to a third account. Then invite the next person.

**The stock list (no step needed).** Today an invited player's ticker entry and form are checked against the wider
research list (the game's 228 plus the directory), as yours are. `SHARED_RESEARCH_UNIVERSE_MODE` decides it
(`src/config/sharedResearchFlags.js:111`, `'on'`, pinned by `sharedResearchFlags.test.js`). At open, `researchListFor`
reads it (`api/_utils/sharedResearch/sessionUniverse.js:55`; it reads no invited flag, and `'founder'` would admit only
`MANDATE_FOUNDER_UIDS`) through `universeStampFor` (`api/forge/shared-research.js:1166`), and the ticker is checked
against that list (`shared-research.js:1168-1169`). The list is stamped on the session at open, and the form's steps
read the stamp (`universeOf`, `sessionUniverse.js:459`), so a form keeps the list it opened on. VERIFIED by reading:
the invited route test runs with this switch mocked `'off'`, so no row opens an invited form at `'on'`.

## 4. How to invite and remove one person

- **Invite:** add the account id to `INVITED_PLAYER_UIDS` in Vercel Production; redeploy. One malformed entry admits
  nobody (the whole list fails closed), so check the list's shape before saving. A uid also on `COCKPIT_ALLOWLIST_UIDS`
  keeps your path.
- **Remove:** take the id out of `INVITED_PLAYER_UIDS`; redeploy. From the next request they get the 404 a player on no
  list gets. Their forms, plans and notice record stay; deleting them is R7's by-hand script, its own task.
- **Everyone at once:** unset the variable, or move `SHARED_RESEARCH_FORM_MODE` back to `'off'`.

## 5. The rules diff and the allowlist diff, whole

```diff
diff --git a/firestore.rules b/firestore.rules
index 8a2187eb5..ec437b655 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -1419,16 +1419,19 @@ service cloud.firestore {
     // Shared Research "Work an idea" (spec docs/specs/
     // 20261109_SHARED_RESEARCH_B1_B2_BUILD_SPEC_V1_2.md §5.1, §6.10): the
     // investigation's host session, written only by /api/forge/shared-research
-    // through the Admin SDK; read by its owner on the session's own userId
-    // (the analysisSessions block's shape). Its daily counts —
-    // sharedResearchQuota/{uid} and the app's sharedResearchQuota/_global —
-    // are server-only: no client reads or writes them. Proven by
-    // test/rules/sharedResearchSessions.rules.mjs (npm run test:rules).
-    // Deployed by the founder before the allowlist step (spec §11.1 step 4).
+    // through the Admin SDK. Its daily counts — sharedResearchQuota/{uid} and
+    // the app's sharedResearchQuota/_global — are server-only: no client reads
+    // or writes them. Proven by test/rules/sharedResearchSessions.rules.mjs
+    // (npm run test:rules). Deployed by the founder before the allowlist step
+    // (spec §11.1 step 4).
+    // Beta task 2.4, invited players (ruling R4 of 17 Dec 2026): the session
+    // was readable by its owner; it holds our own working fields (a step's
+    // cost, the search text, what the model said), and no screen reads it (the
+    // app reads a session only through the route). Now no client reads or
+    // writes it, the owner included, as the event record and the plans. A
+    // CHANGE TO A LIVE RULE: deployed by the founder, a go-live step.
     match /sharedResearchSessions/{sessionId} {
-      allow read: if request.auth != null
-                  && resource.data.userId == request.auth.uid;
-      allow create, update, delete: if false;
+      allow read, write: if false;  // Admin SDK only
     }
 
     match /sharedResearchQuota/{uid} {
@@ -1520,6 +1523,17 @@ service cloud.firestore {
       allow read, write: if false;  // Admin SDK only
     }
 
+    // Beta task 2.4, invited players (ruling R6 of 17 Dec 2026):
+    // playerNotices/{uid} records that one player accepted the notice (its
+    // version and when), written only by /api/forge/shared-research through
+    // the Admin SDK (api/_utils/invitedPlayers/notice.js), with the uid from
+    // the signed-in request. Server only, the owner included; equal to the
+    // default deny below, so deploying it changes nothing live. Proven by
+    // test/rules/playerNoticesDenials.rules.mjs (npm run test:rules).
+    match /playerNotices/{uid} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
     // ═══════════════════════════════════════════
     // AGENT LEARNING SYSTEM — L1 Foundation (DARK-INERT)
     // Architecture V1.3 (FROZEN), T13: learning evidence is a
```

```diff
diff --git a/api/_utils/compositionProtectedStoresAllowlist.json b/api/_utils/compositionProtectedStoresAllowlist.json
index c33fb4a0a..d9d00382c 100644
--- a/api/_utils/compositionProtectedStoresAllowlist.json
+++ b/api/_utils/compositionProtectedStoresAllowlist.json
@@ -427,6 +427,7 @@
     "api/_utils/playerSpend/store.js::releasePlayerSpend::update::unresolved": 1,
     "api/_utils/playerSpend/store.js::releasePlayerSpend::set::unresolved": 1,
     "api/_utils/playerSpend/refusals.js::countPlayerSpendRefusal::set::playerSpendRefusals": 1,
+    "api/_utils/invitedPlayers/notice.js::acceptNotice::set::playerNotices": 1,
     "api/_utils/practiceField/entry.js::cancel::update::unresolved": 1,
     "api/_utils/practiceField/entry.js::enterIdea::update::unresolved": 1,
     "api/_utils/__fixtures__/deployHarness.js::makeDeployDb::create::unresolved": 1,
@@ -914,5 +915,8 @@
   "_notes_player_spend": {
     "api/_utils/playerSpend/store.js::reservePlayerSpend + settlePlayerSpend + releasePlayerSpend (create, update, set)": "Beta task 2.3, the player's monthly limit, session 1 (the founder's go and rulings of 17 Dec 2026; build record docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md). WIRED IN SESSION 2 (build record docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md): one caller, api/_utils/sharedResearch/store.js (beginStep reserves; recordStep, recordRead and failStep settle or release), each in its own transaction, on the research form's step only, while SHARED_RESEARCH_FORM_MODE admits the player; nothing else imports these functions (pinned by api/_utils/playerSpend/dark.test.js). With the form's switch off none of these seven sites runs (the planOff golden's row). HUMAN REVIEW: each function runs inside the CALLER'S transaction and reads everything before it writes. reservePlayerSpend reads the master switch (playerSpendConfig/switch), the player's ledger (playerSpend/{uid}), this operation (playerSpend/{uid}/ops/{opId}) and each open operation old enough to be stale (limits.js STALE_AFTER_MS). It writes nothing when the switch is stopped or malformed (a failed read of it fails the whole transaction), when the operation already exists (an open one is answered as a replay, a closed one refused), when the model is not in the price table or the call states a cache use or server tool the table cannot price, the clock is behind the ledger's month, the ledger is not as written, the open list is full (OPEN_MAX) or the month's total, or the line and the reserve together, lack room for the call's maximum. Otherwise it writes ONE tx.update per stale operation (closed at its maximum, closedBy stale_sweep), ONE tx.create of the operation (ledger.js planReserve's record, whole) and ONE tx.set of the ledger (planReserve's ledger, whole). settlePlayerSpend and releasePlayerSpend each read the ledger and the operation, and write nothing unless the operation is the caller's, still open, and held open by the ledger; then ONE tx.update of the operation (how it closed: the charge, part by part) and ONE tx.set of the ledger. The one exception, a settlement only: an operation a later reservation's sweep already charged at its maximum, whose settlement says it cost more than that maximum. Then the same ONE tx.update of the operation and ONE tx.set of the ledger add only the difference, flagged, once; at or below the maximum nothing is written. A release is only for a step that made no model call and no search, and its caller must say so. Neither reads the switch: what a call cost is always recorded. Three update sites, one create site and three set sites, on playerSpend/{uid} and playerSpend/{uid}/ops/{opId} only. NOT a composition-protected store: both are the ledger's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from ledgerRefOf and opRefOf inside a transaction the caller hands in, as the plan file's do. The player's id is the route's verified uid, which the writer checks against the session's owner in the same transaction before its ledger call, never a body field (session 2's rows send another player's id in the body and find it ignored).",
     "api/_utils/playerSpend/refusals.js::countPlayerSpendRefusal (set)": "Beta task 2.3, session 2 (the founder's answer 1 to session 1's questions; build record docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md). HUMAN REVIEW: ONE set with merge, outside any transaction, on playerSpendRefusals/{month}_{uid} only: { v, uid, month, counts: { <code>: FieldValue.increment(1) }, updatedAt }. Called only by api/forge/shared-research.js, after beginStep's reservation was refused month_limit or paid_calls_stopped (never for another code, and never inside the refused transaction, which still writes nothing), one call with no retry of our own (the SDK may resend its commit after a transport error, so a count can run high, never low), waited for at most REFUSAL_COUNT_DEADLINE_MS, and handed to waitUntil where the runtime has it: it never changes or delays the player's answer, and its failure is logged only. The uid is the gate's verified uid. Listed by name: playerSpendRefusals joined PROTECTED_COLLECTIONS (compositionProtectedStoresScan.js) in session 2 so that this one site is counted, as the founder asked; a second writer fails the scan. Not one of the composition fence's stores: listed only so its one write site is counted; the ledger's own server-only collection, which firestore.rules denies to every client, the owner included (test/rules/playerSpendDenials.rules.mjs)."
+  },
+  "_notes_invited_players": {
+    "api/_utils/invitedPlayers/notice.js::acceptNotice (set)": "Beta task 2.4, invited players and privacy (the founder's rulings of 17 Dec 2026, R6, and the go of 18 Dec 2026; Phase 0 report and rulings docs/audits/20261217_PHASE0_INVITED_PLAYERS.md). HUMAN REVIEW: ONE tx.set on playerNotices/{uid} only, inside acceptNotice's own transaction: the record is read first (tx.get), and set to { userId, version, acceptedAt } only when it does not already hold this player and the current version (an acceptance already made is kept as it was). Called only by api/forge/shared-research.js, by the invited players' `notice` action (op 'accept'), with the uid from the signed-in request, never a body field. Nothing is read or written while the notice is not ready (its contact still the placeholder, noticeReady) or for a version that is not the current one. Listed by name: playerNotices joined PROTECTED_COLLECTIONS (compositionProtectedStoresScan.js) so that this one site is counted; a second writer fails the scan. Not one of the composition fence's stores: listed only so its one write site is counted; a server-only collection, which firestore.rules denies to every client, the owner included (test/rules/playerNoticesDenials.rules.mjs)."
   }
 }
```

## 6. What the form's screen task must know

- **The player view.** Every invited answer is cut to `PLAYER_ANSWER` (`api/_utils/invitedPlayers/playerView.js:118`):
  the top-level keys `error`, `message`, `notice`, `session`, `record`, `companies`, `form`, `next`, `quota`,
  `changed`, `replay`, `plan`, `plans`, `following`, `max` and `open`, each to its named shape (`FORM` :25, `SESSION`
  :67, `RECORD` :85, `COMPANIES` :91, `QUOTA` :97, `PLAN` :100, `PLAN_ROW` :112, `OPEN_ROW` :115). Nothing else
  arrives: no cost, time, count, model name, token count, record or finding id, player id, or top-level reason code.
  A field the screen needs and does not find is a decision for you, named in that file.
- **The 400s carry no reason.** An off-list ticker and every `invalid_intent` reach the screen as the code and its line
  only (the review's IPA-1; answered, section 11: the screen shows a line of its own). With a well-formed request id and words, a 400
  `invalid_request` on `form` `open` has one cause: the ticker is off the list.
- **A failed step has no line** (`step_failed`, main's shape): the screen picks one by code (`SR_SERVER_COPY.step_failed`
  is "That step did not complete, and nothing was added. Try again."). `session.lastStep.error` carries the failure's
  code (R5 keeps it).
- **The notice probe.** `GET ?list=open` carries `notice: { version, accepted }` for an invited player only. Accept with
  `POST { action: 'notice', op: 'accept', version }`. Until accepted, every `form` and `plan` request answers 403
  `notice_needed`. The route does not send the notice's words: the screen shows them from `notice.js`
  (`NOTICE_TITLE`, `noticeParagraphsOf()`, `NOTICE_BUTTON`) or from a copy pinned to them. **While the contact is the
  placeholder the probe still says `accepted: false`, and accepting answers 403 `notice_needed`**: a screen that showed
  the notice would loop. It must not be shown until `noticeReady()` is true (step 1 of section 3).
- **The list of half-done forms.** `GET ?list=open`: at most three rows, newest by last change, forms only; a form whose
  `next` is `'done'` is left out (R10). A fourth half-done form is not shown. Rows carry `sessionId`, `question`,
  `state`, `lastTurnAt` and `findingsCount`: no shape and no `next`, so the screen opens a row to learn its state.
  **A finished form that is not yet followed is on no list** (the review's IPV-12): from another device the player
  cannot find it unless the screen kept its id. Answered (section 11): a "finished, not followed yet" list comes with the
  screen task.
- **No close.** An invited player cannot close a form (`close` is an older action, R2), though six lines they can meet
  promise it; "close" is the screen's own control (section 11).
- **The limits a player meets:** three opens a day, six steps a form, 30 step calls a day, five plans followed, $10 a
  month.

## 7. The Q5 table after the build

On an invited player's paths (the route test's two-account rows; the reserved column also on the emulator):

| Path | Another player's id | A missing id | Malformed | Reserved `__x__` |
|---|---|---|---|---|
| GET `?sessionId=` | 404 `session_not_found` | 404 | 404 | 404 |
| `form` `open` (`requestId`) | a new request of their own | the same | 400 `invalid_request` | a new request (a query value) |
| `form` `step` (`sessionId`) | 404 | 404 | 404 (a malformed step id: 400, section 11) | 404 |
| `plan` `save` (`sessionId`) | 404 `session_not_found` | 404 | 404 | 404 |
| `plan` `read`, `stop` (`planId`) | 404 `plan_not_found` | 404 | 404 | 404 |
| `?list=open`, `plan` `list` | no id is taken | | | |

A non-string id (a number, a list, an object, null) answers 400 `invalid_request`, as on your path; the empty string
answers as a missing id. Every row compares the status, the body and the headers.

Your own path is unchanged (R3): a malformed id 400, and a reserved id 500 `server_error` (F3, recorded on the emulator:
"founder GET `__x__` -> 500 server_error; plan read `__x__` -> 500 server_error; GET missing -> 404").

## 8. The notice and where its acceptance is kept

- **The words**, version 1, R6 word for word: `api/_utils/invitedPlayers/notice.js` (:34-47). The contact line is
  `NOTICE_CONTACT` (`noticeContact.js:13`), today the placeholder `[the founder's contact]`.
- **The record:** `playerNotices/{uid}`, `{ userId, version, acceptedAt }`, one per player, written only by
  `acceptNotice` through the Admin SDK with the signed-in uid; every client is denied (the rules, section 5). A new
  version overwrites it when accepted, so a new version asks again. An acceptance already made keeps its first time.
- **The check:** before every invited `form` and `plan` operation and before any other read, so a player who has not
  accepted reaches no session, no plan and no ledger: no ledger read, no reservation, no refusal count and no entry (the
  go's item 1).

## 9. What an invited player can and cannot reach

**Can:** `GET ?list=open`; `GET ?sessionId=` of their own form; `form` `open` and `step`; `plan` `save`, `list`, `read`
and `stop`; `notice` `accept`. All of it their own, by the signed-in uid.

**Cannot:** every older action (`frame`, `open`, `step`, `close`, `adopt`, `card`, `question`) and Explore's list (400,
as unknown, before any read); another player's anything (404, as missing); their own older sessions, if a uid with a
cockpit past has any (left off their list; GET answers 404, a step or a `plan` `save` 400 `invalid_intent`, nothing
written); any cockpit feature, idea record or game job (the list is read by the gate alone: `list.test.js`); any
session document from the browser (the rules, once deployed); the notice record from the browser.

## 10. The limits kept, each named

- $0: no model call, no search, no network request; never a request to the live site.
- `SHARED_RESEARCH_FORM_MODE` stays `'off'`; `INVITED_PLAYER_UIDS` is set nowhere; nobody is invited.
- With both as they are, every answer and stored record is byte for byte main's (the golden).
- `formPrompt.js`, its pin and every fixture of main: unchanged.
- The player's id comes from the signed-in request, never the body (rows send another player's id in the body and the
  query, on every path).
- A stranger's id answers exactly as a missing one, never a different code, never a 500, never a hint.
- This task adds no ledger call and moves none; the order inside `beginStep`, `recordStep`, `recordRead` and `failStep`
  is main's. An invited player's ledger is made by their first reservation; nothing is seeded.
- The ledger's own code (`spendRefusal`) and every dollar figure stay on the server; the spend lines reach the player
  word for word.
- The older steps keep their three lines byte for byte.
- The calibration fence's files: untouched. No new flag. No new `api/` import into `src/`.
- Secrets and account-id lists by name only. No sealed file opened. No rules deployed.

## 11. The readings, and your answers

The build read these; each was reported, none blocked. You answered all eight on 18 Dec 2026 and accepted the build as
built (the answers page, from the plan thread). The answers ask for no change to the route, the view, the gate or the
rules. The questions are numbered as on your page; each is followed by its answer.

1. **Six lines promise "close", and an invited player cannot close a form (the review's IPD-4, IPV-13).** The go's
   three lines (item 6), `month_limit` and `research_paused` (your answer 2 of 17 Dec 2026) and `form_step_too_large`
   (your answer 1) say the form can be closed; R2 makes `close` an older action. **A form-scoped `close` for invited
   players, other words for them, or "close" read as the screen's own?**

   **Answer:** Leave the six lines and the route as they are. For an invited player, "close" is the screen's own
   control: it leaves the form and returns to their list. No form-scoped close is built here. Carried to the form's
   screen task: a control with that word on every form, and its Phase 0 decides whether the pilot needs a real "remove
   this form from my list".
2. **The off-list ticker and the 400 reasons (M7; the review's IPA-1).** R5's allowlist leaves out a top-level `reason`
   and the player's own `word`, so an off-list ticker reads "That request could not be read. Try again." (main's
   line). Naming `word` alone is clean (no other refusal carries it; verified by the refuter); naming `reason` is not
   (it would pass `step_failed`'s codes, which R5 removed). **Should an invited player get their own `word` back, or a
   line of its own for an off-list ticker?**

   **Answer:** Leave as built: no `word`, no `reason`. The screen holds the word it sent, so it shows a line of its own
   for a ticker entry refused 400 at open. Carried to the screen task; you approve those words then.
3. **A finished form not yet followed is on no list (IPV-12).** **Follow at the moment of finishing, or a "finished"
   list?**

   **Answer:** No automatic follow: following is the player's choice and counts toward the five. A "finished, not
   followed yet" list is built with the screen task, not here.
4. **A malformed step id answers 400, not 404 (M1; IPD-8, IPR-10).** Q5 calls a non-UUID step id malformed; R3 says a
   malformed id answers as a missing one. A step id and a request id have no "missing" form (a fresh one starts a paid
   step or a new form), so the build keeps 400, which reveals nothing (the same for every session). **Keep 400?**

   **Answer:** Keep 400 for a malformed step id.
5. **The notice's refusal line is the build's (M6):** "Before you start, read the note on what we keep and choose "I
   understand"." **Approve, or give the words.**

   **Answer:** Approved as written: Before you start, read the note on what we keep and choose "I understand".
6. **GET is not notice-gated (M5; IPB-1).** R6 gates the `form` and `plan` operations; the open list must answer (it
   is the probe). So after a new version a player can read their form by GET but not their plans. **Gate the form's
   GET too?**

   **Answer:** GET stays as built, not notice-gated. Carried: the screen shows the notice's sheet first whenever the
   probe says `accepted: false`.
7. **R5 keeps `lastStep.error` and removes `failedSteps[].failed`,** which carry the same code (e.g.
   `model_error_529`). The build follows both lists. **Keep?**

   **Answer:** Keep both: `lastStep.error` stays, `failedSteps[].failed` stays removed. Carried: the screen picks a
   line by the code and never prints the code.
8. **The placeholder loop (M4; IPB-2):** no change asked; the screen must not show the notice until the contact is in.

   **Answer:** Agreed. No change.

**The notice's contact.** No contact was typed under the answers page, so the placeholder stays
(`api/_utils/invitedPlayers/noticeContact.js:13`), and it stays go-live step 1 (section 3).

**Carried to the form's screen task**, from these answers:
- a "close" control on every form, which leaves the form and returns to the list; that task's Phase 0 decides on a real
  "remove this form from my list" (answer 1);
- a line of its own for a ticker entry refused 400 at open, its words for you to approve (answer 2);
- a "finished, not followed yet" list (answer 3);
- the notice's sheet first whenever the probe says `accepted: false`, and never while the contact is the placeholder
  (answers 6 and 8);
- a line picked by `lastStep.error`'s code, the code never printed (answer 7).

Settled readings, for the record: M2 (R10's `leaveDone` only for a caller the form's switch admits: forced, since
main's `planOff` golden lists finished forms with the switch off); M3 (item 6's lines for the founder too: "for every
player"); M8 (the rules tests' positive controls moved to the owner's research record); M9 (`list.test.js` pins that no
`src/` chain reaches `list.js` or the gate).

## 12. Left as it is, and why

- **F2** (`cockpit-status` answers 403 for another player's battle id, 404 for a missing one) and **F4** (the spend cap's
  table of paid paths is not in the repo): reported, not fixed, as ruled.
- **F3** (a reserved id answers 500 on your path): reported, not fixed (R3), and recorded on the emulator.
- **The "investigation" lines** (section 2): main's, shared with the older steps.
- **The notice's sheet, the form's screen, the removal script (R7), the daily limits (R8):** other tasks, as ruled.
- **An invited player's form is never closed** (no close for them; a finished form stays "open" in the store). R10
  keeps it off the list.

## 13. The proofs

- **The tests.** New: `list.test.js`, `notice.test.js`, `playerView.test.js`, `gate.invited.test.js`,
  `shared-research.invitedPlayers.route.test.js` (the build prompt's section 3 at the route, with the deep scan on every
  invited answer), `shared-research.invitedOff.golden.test.js`. Moved: the census rows in `ideaEvents/store.test.js`
  and `playerSpend/dark.test.js`, the copy guard, the older route test's lines. Added by the review: rows in the
  invited route test, `gate.invited.test.js`, `playerView.test.js` (every name the view keeps, pinned) and
  `shared-research.builder.route.test.js` (the builder's three older lines, word for word).
- **The emulator.** `test/rules/invitedPlayersIds.rules.mjs` runs the real route through the Admin SDK on the
  Firestore emulator: B's requests with A's ids, malformed, reserved and slashed ids, on five paths, answer exactly as a
  missing id; the notice's transaction on the real SDK; F3 recorded. With the reserved mapping removed, five of its
  nine rows go red (the reserved id answers 500): R3's reserved leg has a guard that can fail. The five changed rules
  files: `sharedResearchSessions`, `ideaEventsDenials`, `ideaPlansDenials`, `playerSpendDenials` and `playerNoticesDenials`, 60 of 60 on this machine's emulator. Lens C's three rules plants each turn rows red there (2, 3 and 4 rows). The unplanted control passes, 22 of 22.
- **The replay.** The six saved form sittings were replayed dry, with no model call and no search, through main's route (an archive of `e6f06d0cb`) and the fix commit's (an archive of `cfba5002c`, its four changed code files tied to the commit's blobs by hash). The comparison reads only each stored form and its research record, and prints paths and counts, never a value. 304 forms on each side, 304 the same, differ 0, no sitting missing. It reached 741 steps, 1,579 notes, 1,045 exchanges and 2,876 findings. The replays' own diverged counts are the same on both sides (0, 0, 0, 2, 1, 2), and all were before this task. The build commit `7a6b105fa` gave the same result.
- **The review** (the review record).
  - Four lenses on `7a6b105fa`: A on isolation, B on the notice, the spend order and the rules, C on mutation, D on
    the letter.
  - Two refuters for A, B and D, and a fix-check refuter on `cfba5002c`.
  - Two defects fixed: IPA-2, a uid on both lists with idea records off; IPA-3, older sessions on an invited player's
    list.
  - Rows that could not fail, fixed: IPA-4, IPA-6, IPD-7, IPC-1 to IPC-10, and IPF-1 to IPF-3.
  - Words fixed: IPD-5, IPD-6, IPD-9, F1's clause, IPF-4 and IPF-5.
  - Proven on the emulator: IPC-11 and IPC-12.
  - Readings put to you, and your answers: section 11.
- **The battery.** 47 bugs planted one at a time on a snapshot of `cfba5002c`, each file restored and checked by hash. A baseline run with nothing planted passes all ten test files the battery uses. The plants are 33 of the coordinator's (IPM-1 to IPM-33) and lens C's 14 that had stayed green, planted again on the fixed code (LC-*). 46 go red. IPM-2 (a stranger's plan answered as missing, with an extra field) stays green on the invited rows, because the player view cuts the field before an invited player gets it, so no invited answer can differ. Your plan rows catch the same plant (`shared-research.plan.route.test.js`, one row red). On the invited path, the same plant with another code (IPM-2b) or another status (IPM-2c) goes red (two rows each).
- **The tail.** On the frozen code, `9813d0748`, after checking that `origin/main` was still `e6f06d0cb` (merged at `70754bc35`), in this order (US Central, 18 Dec 2026):
  1. the full suite, once, in WSL (8 workers, TZ=UTC, Node 20, under the suite lock), 7:55 to 8:03 PM: exit 0, `Test Files  1862 passed | 16 skipped (1878)`;
  2. the rules suite in WSL, 8:03 to 8:07 PM: exit 0, 55 files, 979 rows;
  3. `lint:gate` in WSL, 8:07 PM: exit 0;
  4. the `vite build` pair, run alongside the suite: as in the verdict table.

  The replay and the battery ran on `cfba5002c`. The last code commit, `9813d0748`, changes only comment lines in its two code files (`playerView.js` and `sharedResearchFlags.js`) and adds rows, so both stand for it. The fix check's five plants were planted again on its rows. The commits that add and correct these two records change no other file.
