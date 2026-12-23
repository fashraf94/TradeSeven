# Plans from a direction (server), session 1: the run. Build record

Dec 23, 2026. Branch `claude/direction-plans`, from main at `88e7d8da7`. Built from the founder's rulings and go of
Dec 22 and the screens' contract v1.1. The review is `docs/audits/20261223_DIRECTION_PLANS_SESSION1_REVIEW.md`.

Every claim below is marked VERIFIED (a test, a command or a line read in this session) or ASSUMED. A line reference is
the line in commit `307d97cd5`, the last one that changed anything but these two records.

## 1. Verdict

| What the go asked for | Verdict | Where it is held |
|---|---|---|
| Three operations on the form's switch: start, advance, a light read (3.1) | Built. VERIFIED | Section 3 |
| The server decides what comes next (3.2) | Built. VERIFIED | Section 3 |
| One step function; the older form's operations as they were (3.3) | Built. The six examined files are byte for byte main's; the 304 saved forms replay to the same stored result as on main. VERIFIED | Section 8 |
| Side by side, reserved one after another; one form's failure never stops the others (3.4) | Built. VERIFIED | Section 3 |
| A month refusal is final only when nothing else of the run is held open (3.5) | Built; made stricter after the review. VERIFIED | Section 3 |
| The step's id comes from the server; two at once, or one a second too early: one step, one charge, the late one busy (3.6) | Built. Both are planted. VERIFIED | Section 3 |
| A step that died (3.7), and what it costs a player | Built. The cost is section 5. VERIFIED | Section 5 |
| The other forms carry no request id; computed ids pass the id checks (3.8) | Built. VERIFIED | Section 3 |
| `stopped`: the month, or seven days; a pause is not a stop (3.9) | Built. VERIFIED | Section 3 |
| One run in flight; two starts at once make one run (3.10) | Built. VERIFIED | Section 3 |
| Stored for the job, with no new index (3.11) | Built. The fields VERIFIED; that Firestore needs no index for the query ASSUMED | Section 3 |
| An offer's id refused as unknown, in one named place (3.12) | Built. VERIFIED | Section 3 |
| The month before the forms and before a start; the room reader only reads (section 4) | Built. VERIFIED | Section 6 |
| Two a day, one given back, 42 step calls, no new stored field (answer 7) | Built. VERIFIED | Section 3 |
| One row for each new write site in the protected-store list (answer 11) | Built: four rows. The diff is whole in section 7. VERIFIED | Section 7 |
| Every line in one file (section 5) | Built. The lines written after the rulings are marked DRAFT and wait for a yes | Section 9 |
| The record's new kind (answer 10) | **Moved whole to session 2**, as the go allows ("Move the record's new kind (answer 10) to session 2 before anything else") | Section 10 |
| `finishesAlone` | `false` in every answer: the job is session 3 | Section 4 |
| Dark behind `SHARED_RESEARCH_FORM_MODE` | Holds. VERIFIED | Section 8 |
| **Built without a ruling:** a plan whose next step cannot be run three times in a row (each try at least 35 seconds after the last) is given up | Built after the review, to stop a charge without end. **The founder's to confirm** | Sections 5 and 11 |
| The full suite, once, in WSL | **Green** on `a87977fe9`, the commit before the one that wrote this line (which changes these two records only): 1,938 test files passed and 16 were skipped, of 1,954; 49,739 tests passed and 231 were skipped, of 49,970; exit 0 | Section 13 |
| No request to the live site, no paid call, no deploy, no switch turned on | Kept. Model calls ran in tests with fakes only | Section 13 |

## 2. What was built

A **run** is one direction a player typed, and the up to three plans the research makes from it. It lives on the research
form's own sessions: the run's id is its first session's id, the first session holds the run's block, and each other
plan is a form session of its own that points back at the run. Nothing new is stored anywhere else.

| File | What it holds |
|---|---|
| `api/_utils/directionPlans/run.js` (new) | The run's rules, pure: its ids, its block, where it stands, what moves next, and the answer the screens read |
| `api/_utils/directionPlans/fanOut.js` (new) | Opening the plans from the first look, pure: the agent's choice for each company, each other plan's session and record |
| `api/_utils/directionPlans/money.js` (new) | What a run asks the month for: the two named allowances |
| `api/_utils/directionPlans/store.js` (new) | The run's reads and its four write sites |
| `api/_utils/directionPlans/advance.js` (new) | One advance: the turnstile, how a step's ending is read, and the order of work |
| `api/_utils/directionPlans/lines.js` (new) | Every line a player can read, in one file |
| `api/forge/shared-research.js` | The `run` action (start, advance), the `GET ?runId=` read, and the step function taking the server's id |
| `api/_utils/sharedResearch/store.js` | The form's open takes a start hook and a day's limit; the step takes its day's limit; the room reader |
| `api/_utils/playerSpend/ledger.js`, `store.js` | The room reader: `planRoom` and `readPlayerSpendRoom`. They only read |
| `api/_utils/invitedPlayers/playerView.js` | `run` and `busy` named for an invited player's answer, field by field |
| `src/constants/sharedResearch.js` | The form's day: two, one given back, 42 step calls |
| Tests | `directionPlans/rules.test.js` (44 rows), `forge/shared-research.run.route.test.js` (87 rows), `playerSpend/room.test.js` (16 rows), and rows added to the invited players' route test |

## 3. The rulings, one by one

`RT` is the run's route test, `RULES` the rules test.

| Ruling | Where it is built | The row that holds it |
|---|---|---|
| 3.1 Three operations on the form's switch; off, the answers of an unknown action and an unknown read; an invited player only after the notice | `api/forge/shared-research.js:1695`, `api/forge/shared-research.js:272`, `api/forge/shared-research.js:1708` | `api/forge/shared-research.run.route.test.js:1484`; the invited rows in `api/forge/shared-research.invitedPlayers.route.test.js:823` |
| 3.2 The server decides what comes next | `api/_utils/directionPlans/run.js:214`, `api/_utils/directionPlans/advance.js:99` | `api/forge/shared-research.run.route.test.js:213` |
| 3.3 One step function, the smallest change | The run's advance calls the route's own step `api/forge/shared-research.js:1659`; the step takes three optional arguments and is otherwise as it was `api/forge/shared-research.js:1251` | The census at `api/_utils/ideaEvents/store.test.js:676` |
| 3.4 Side by side; reserved one after another; one failure never stops the others | `api/_utils/directionPlans/advance.js:50`, `api/_utils/directionPlans/advance.js:125` | `api/forge/shared-research.run.route.test.js:474`, `api/_utils/directionPlans/rules.test.js:471` |
| 3.5 A month refusal is final only when nothing else of the run is held open | `api/_utils/directionPlans/advance.js:135` | `api/forge/shared-research.run.route.test.js:583`, `api/forge/shared-research.run.route.test.js:959`, `api/forge/shared-research.run.route.test.js:1096` |
| 3.6 The step's id comes from the server | `api/_utils/directionPlans/run.js:85`, `api/forge/shared-research.js:1265` | Two at once: `api/forge/shared-research.run.route.test.js:369` and `api/forge/shared-research.run.route.test.js:390`. A second too early: `api/forge/shared-research.run.route.test.js:920` |
| 3.7 A step that died | `api/_utils/directionPlans/run.js:137`, `api/_utils/directionPlans/advance.js:107` | `api/forge/shared-research.run.route.test.js:410` |
| 3.8 The other forms carry no request id; computed ids pass the id checks | `api/_utils/directionPlans/fanOut.js:61`, `api/_utils/directionPlans/run.js:77` | `api/forge/shared-research.run.route.test.js:243`, `api/_utils/directionPlans/rules.test.js:71` |
| 3.9 `stopped` | `api/_utils/directionPlans/run.js:177`, `api/_utils/directionPlans/run.js:43` | `api/forge/shared-research.run.route.test.js:613`, `api/forge/shared-research.run.route.test.js:761`, `api/forge/shared-research.run.route.test.js:738` |
| 3.10 One run in flight | `api/_utils/directionPlans/store.js:149` | `api/forge/shared-research.run.route.test.js:347`, `api/forge/shared-research.run.route.test.js:357` |
| 3.11 Stored for the job | `api/_utils/directionPlans/run.js:96`: `open`, `movedAt`, `movedBy`, `idleTries` (and, since the review, `tries`). The query is one equality on `run.open` `api/_utils/directionPlans/store.js:144` | `api/forge/shared-research.run.route.test.js:504`, `api/forge/shared-research.run.route.test.js:1381` |
| 3.12 Offers | `api/_utils/directionPlans/run.js:64` | `api/forge/shared-research.run.route.test.js:821` |
| Section 4, before the forms | `api/_utils/directionPlans/store.js:178` | `api/forge/shared-research.run.route.test.js:534`, `api/forge/shared-research.run.route.test.js:562` |
| Section 4, before a start | `api/_utils/directionPlans/store.js:154` | `api/forge/shared-research.run.route.test.js:521` |
| Section 4, the room reader only reads | `api/_utils/playerSpend/ledger.js:580`, `api/_utils/playerSpend/store.js:148` | `api/_utils/playerSpend/room.test.js:5` and the file's other rows |
| Answer 7, the day | `src/constants/sharedResearch.js:321`, `api/_utils/directionPlans/store.js:109`, `api/forge/shared-research.js:1263` | `api/forge/shared-research.run.route.test.js:656`, `api/forge/shared-research.run.route.test.js:668`, `api/forge/shared-research.run.route.test.js:700`, `api/forge/shared-research.run.route.test.js:1364` |
| Answer 13, a player's pick: "Leave it" | Nothing changed: the older step still takes a choice | `api/forge/shared-research.run.route.test.js:1184` |

**The index (3.11).** `firestore.indexes.json` holds no index and no exemption for `sharedResearchSessions` (VERIFIED by
reading it). Finding open runs is one equality on one field, which Firestore serves from the index it keeps for every
field by itself (ASSUMED: it is Firestore's documented rule; no query ran against the real database).

## 4. The contract's section 2, by name

Every field is sent under the contract's own name (`api/_utils/directionPlans/run.js:287`; the row
`api/forge/shared-research.run.route.test.js:326` and `expectContract` in the same file hold
the names and that nothing else is sent). An example answer for each state is in the stop report.

What is **not** as the contract writes it, each by name:

| Name | The contract | What is built | Why |
|---|---|---|---|
| `offerId` | "one POST with the player's text or an offer's `id`" | The start reads the offer's id from a field called `offerId` | The request already carries ids of other things (`runId`, `sessionId`, `requestId`); a bare `id` would not say which. Every offer id is refused as unknown until the catalogue exists |
| `replay` | not listed | A start that repeats a `requestId` answers `{ run, replay: true }` | The older form's open does the same; the screen can ignore it |
| `busy` | "answers at once with `busy: true`" | Sent only when true; absent otherwise | As written; named so the screen does not wait for `busy: false` |
| `message` | "For a run that returned nothing, or one that stopped" | Also sent: while the plans are being finished (the lines "The research found 3 companies…"), on a run that ended with some plans not finished, on the start the day's give-back let in, and while a run is paused | The rulings' section 5 lines need a place, and `message` is the run's one line |
| `finishesAlone` | "true only with the job on" | Always `false` | The job is session 3 |
| An off-list ticker typed while a run is in flight | "refused with a code, a line, and the run in flight" | Refused for the ticker (400, `invalid_request`, the ticker's line), with no run | The form checks the ticker before anything is read from the store. Every other second start gets 409 `run_in_flight`, the line and the run |

Codes a screen can meet: `run_in_flight` (409, with `run`), `daily_limit` (429), `month_limit` (429), `research_paused`
(503, at a start only), `run_not_found` (404), `invalid_request` (400; an offer's id carries the reason
`offer_unknown` for the founder's account, and an invited player's answer carries the code and the line only).

## 5. A step that died, and what it costs a player (ruling 3.7)

A step has died when it began (its start is written and its reservation is open) and never ended: the function was
killed, or the call threw after the reservation was taken.

- For 35 seconds every advance of that run answers busy and charges nothing.
- After 35 seconds the next advance takes the step again, under the same id, with a new reservation.
- **The dead step's reservation is charged in full.** The ledger's own sweep closes it at its maximum once it is ten
  minutes old and the next reservation is made, as it does today for the form. Until then it also holds that much of
  the month's room. The maximums, read from the ledger's own reservation of each step on an empty month: $0.284676 for a plan's dearest step, $0.28484 or $0.29042 for a first-look step, $0.04547 for the read. VERIFIED by
  `api/forge/shared-research.run.route.test.js:410`, which reads the swept charge and finds it equal to the reservation's maximum.
- A call that threw before the model was reached is closed at what it had started (a search, or nothing), as on the
  form's own step. That is the older behaviour, unchanged.

**The rule built without a ruling.** Before the review, a step that died every time was taken again every 35 seconds
for as long as a screen (or, from session 3, the job) kept advancing, each time with a new reservation, until the
month or the day's 42 step calls ran out: the review ran twelve advances and found twelve open reservations. Now each plan counts how many times in a row its next step could
not be run (it died, or the store refused it for a reason the run does not know). Two tries are counted at least 35
seconds apart, so a burst of failing requests is one try and a blip of a few seconds gives nothing up
(`api/_utils/directionPlans/run.js:47`). At three the run gives that plan up:
it is stepped no more, it reads `not_finished` with the line "This plan could not be finished: the research could not go
on with it.", and a run with nothing left to move is `done`. A step that runs sets the count back to none. So a broken
step costs a player three reservations at most ($0.85 for a plan's dearest step). The rows:
`api/forge/shared-research.run.route.test.js:1048`, `api/forge/shared-research.run.route.test.js:1071`,
`api/forge/shared-research.run.route.test.js:1081`, `api/forge/shared-research.run.route.test.js:1019`. The number is one constant
`api/_utils/directionPlans/run.js:45`.

## 6. The month

| Asked | Amount | From |
|---|---|---|
| A plan | One `fill` step as the ledger reserves it, plus 12 cents for its other steps | `api/_utils/directionPlans/money.js:25` |
| A start | A plan, plus 10 cents for the first look | `api/_utils/directionPlans/money.js:27` |

| What is asked of the month | Amount |
|---|---|
| The read step, as reserved | $0.04547 |
| A first-look step: find, area, link | $0.29042, $0.28484, $0.27839 |
| A plan's step: fill, retry | $0.284676, $0.2667 |
| One plan: its dearest step and 12 cents | $0.404676 |
| Two plans, three plans | $0.809352, $1.214028 |
| A start: one plan and 10 cents | $0.504676 |
| A fresh month's room for the form | $4.30: $2.40 on its line and $1.90 of reserve |

VERIFIED on Dec 23 by asking the ledger's own `planReserve` and `planRoom` on an empty month, with a script kept
outside the repo.

Both answers come from the ledger's own arithmetic (`api/_utils/playerSpend/ledger.js:580` reuses the reservation's own
admission rule, `api/_utils/playerSpend/ledger.js:542`); `money.js` names amounts and prices nothing. VERIFIED: the room reader and the
reservation agree on every ledger tried (`api/_utils/playerSpend/room.test.js:5`; the reviewer tried 3,000 random ledgers and found no
disagreement).

The two allowances were measured over the saved forms, each search at its set-aside, by a script kept outside the
repo: the rest of a second pass beyond its dearest step cost at most 11 cents over the 400 saved forms that reached a
second pass (so 12); the dearest first look over the 759 saved forms cost 9.45 cents (so 10). VERIFIED when measured,
on Dec 22; the script is not in the repo, so the next reader cannot rerun it from here.

A month that cannot cover a plan when the plans would open stops the run there (section 4 of the rulings), with the
line "This month's research is used up, so your agents stopped here. What they finished is kept." Nothing had finished
at that point; the line is the rulings' own for a month stop, so it stands, and the stop report says so.

A start that the month refuses is not counted in the ledger's refusals (`playerSpendRefusals`): the room reader only
reads, so it writes no refusal. Say if it should.

## 7. Guard and census changes, whole

Five guard files changed. Answer 11 names the first. The contract names the second ("Every new field must be named in
`PLAYER_ANSWER`"). The other three follow from ruling 3.1 and answer 7 and were **not named** by the rulings: they are
shown here whole so the founder sees them.

### The protected-store allowlist (answer 11): four rows, each with its reason

`api/_utils/compositionProtectedStoresAllowlist.json`. Four keys for six write sites, and a note for each. Nothing else
in the file changed. Shown with one line of context, because the file's other notes are as long as these.

```diff
diff --git a/api/_utils/compositionProtectedStoresAllowlist.json b/api/_utils/compositionProtectedStoresAllowlist.json
index fd7211ceb..1e87a10cf 100644
--- a/api/_utils/compositionProtectedStoresAllowlist.json
+++ b/api/_utils/compositionProtectedStoresAllowlist.json
@@ -592,3 +592,7 @@
     "api/_utils/setupScan/store.js::addOnce::update::unresolved": 1,
-    "api/_utils/setupScan/store.js::writeNight::set::unresolved": 2
+    "api/_utils/setupScan/store.js::writeNight::set::unresolved": 2,
+    "api/_utils/directionPlans/store.js::closeRunsIn::update::unresolved": 1,
+    "api/_utils/directionPlans/store.js::openRunForms::update::unresolved": 2,
+    "api/_utils/directionPlans/store.js::openRunForms::create::unresolved": 2,
+    "api/_utils/directionPlans/store.js::settleRun::update::unresolved": 1
   },
@@ -947,2 +951,8 @@
     "api/_utils/invitedPlayers/notice.js::acceptNotice (set)": "Beta task 2.4, invited players and privacy (the founder's rulings of 17 Dec 2026, R6, and the go of 18 Dec 2026; Phase 0 report and rulings docs/audits/20261217_PHASE0_INVITED_PLAYERS.md). HUMAN REVIEW: ONE tx.set on playerNotices/{uid} only, inside acceptNotice's own transaction: the record is read first (tx.get), and set to { userId, version, acceptedAt } only when it does not already hold this player and the current version (an acceptance already made is kept as it was). Called only by api/forge/shared-research.js, by the invited players' `notice` action (op 'accept'), with the uid from the signed-in request, never a body field. Nothing is read or written while the notice is not ready (its contact still the placeholder, noticeReady) or for a version that is not the current one. Listed by name: playerNotices joined PROTECTED_COLLECTIONS (compositionProtectedStoresScan.js) so that this one site is counted; a second writer fails the scan. Not one of the composition fence's stores: listed only so its one write site is counted; a server-only collection, which firestore.rules denies to every client, the owner included (test/rules/playerNoticesDenials.rules.mjs)."
+  },
+  "_notes_direction_plans": {
+    "api/_utils/directionPlans/store.js::closeRunsIn (update)": "Plans from a direction, session 1: the run (the founder's go and rulings of 22 Dec 2026, sections 3 and 4, answer 11; build record docs/audits/20261223_DIRECTION_PLANS_SESSION1_BUILD.md). HUMAN REVIEW: ONE tx.update site, reached only inside openOwnWords' transaction (sharedResearch/store.js) on a run's start, through the `write` that runStartOf hands it, among that transaction's own writes and after all of its reads. It writes the `run` block, and nothing else, of each of the caller's OWN open runs that is already over (its forms ended, or nothing moved it for seven days): open false, when it ended, why it stopped, how many plans finished. Each such session was read in the same transaction by the query (userId == the gate's uid, run.open == true) and checked as the caller's own; a run still in flight refuses the start before any write. On sharedResearchSessions only; no protected store. Unresolved because the ref comes from sessionRefOf inside a transaction, as openOwnWords' own do. Reached only while SHARED_RESEARCH_FORM_MODE admits the player.",
+    "api/_utils/directionPlans/store.js::openRunForms (update, 2 sites)": "Plans from a direction, session 1 (ruling 3.2; section 4). HUMAN REVIEW: ONE runTransaction, every read before every write: the run's first session (the caller's own, a research form that started a run, its forms not yet open and its form at the choice), its research record, and the month's room (the ledger's read, which writes nothing). At most ONE of the two update sites runs in a call (a call that finds nothing to open writes nothing), both on the run's first session (sharedResearchSessions/{runId}). (a) The month covers no form: its `run` block only, closed with the month's stop, with the companies found and every one of them named as left out. (b) Otherwise: `form` (the first candidate chosen by form.js chooseIn itself), `run` (the forms' ids, the companies found, the ones left out, the first look's cost, who moved it and when) and `updatedAt`. A run whose forms are already open, or that is closed or stopped, writes nothing (twice is once). No protected store. Unresolved because the ref comes from sessionRefOf inside a transaction.",
+    "api/_utils/directionPlans/store.js::openRunForms (create, 2 sites)": "Plans from a direction, session 1 (ruling 3.2; ruling 3.8). HUMAN REVIEW: in the same transaction as the update above, for each other company the month covers (at most two): ONE tx.create of a new form session (sharedResearchSessions/{id}) and ONE tx.create of its research record (researchWork/{id}). The session's id is the server's (run.js runFormIdOf: a hash of the run's id and the form's place, shaped as a version-4 UUID), so a retried transaction or a second request builds the same ids and tx.create refuses a second copy. The session is the first session as stored, without its requestId and with no step in flight, holding the agent's choice of that candidate; the record is made by the form's own maker (sharedResearch/store.js mintRecord) and holds every finding of the first look under its own id, as the first record does: the verified ones, and the player's own words as the unverified observation. Both carry the gate's uid, never a body field. On sharedResearchSessions and researchWork only, the form's own collections; no protected store. Unresolved because the refs come from sessionRefOf and researchWorkRefOf inside a transaction.",
+    "api/_utils/directionPlans/store.js::settleRun (update)": "Plans from a direction, session 1 (rulings 3.5, 3.9 and 3.11). HUMAN REVIEW: ONE runTransaction: reads the run's first session and its other forms' sessions by id (each checked as the caller's own), then at most ONE tx.update of the first session's `run` block only: when something moved the run and who moved it (`screen`; `job` from session 3), the tries in a row that moved nothing, for each plan the tries in a row its next step could not be run (run.js RUN_STUCK_TRIES: at three the run gives that plan up), why it waits (the day's steps, a pause, the month), a month stop when the month could not pay a step and nothing else of the run was held open, and the close once nothing more will move it. It writes nothing when the block would not change, and nothing on a run that is already closed. No form, record, count or ledger document is written here. On sharedResearchSessions only; no protected store. Unresolved because the ref comes from sessionRefOf inside a transaction."
   }
```

### The invited player's answer, field by field (the contract: "Every new field must be named in `PLAYER_ANSWER`")

`api/_utils/invitedPlayers/playerView.test.js`: the pin of every field an invited player can be sent gains `run`, field
by field, and `busy`.

```diff
diff --git a/api/_utils/invitedPlayers/playerView.test.js b/api/_utils/invitedPlayers/playerView.test.js
index 9b61a3c04..9250a4ef3 100644
--- a/api/_utils/invitedPlayers/playerView.test.js
+++ b/api/_utils/invitedPlayers/playerView.test.js
@@ -112,6 +112,9 @@ describe('a field added later never reaches a player until it is named', () => {
       following: '',
       max: '',
       open: '[{sessionId,question,state,lastTurnAt,findingsCount}]',
+      // plans from a direction, session 1: the run, the screens' contract v1.1 section 2, field by field
+      run: '{runId,direction,state,startedAt,endedAt,movedAt,finishesAlone,forms[{sessionId,symbol,name,state,parts[{key,state}],line}],leftOut[{symbol,name,line}],finished,message}',
+      busy: '',
     });
   });
 });
```

### The census of the route's form actions (not named by the rulings)

`api/_utils/ideaEvents/store.test.js`: `run` is a third action on the form's switch (ruling 3.1), and the census counts
the calls of the one open and the one step (ruling 3.3).

```diff
diff --git a/api/_utils/ideaEvents/store.test.js b/api/_utils/ideaEvents/store.test.js
index 0b78bb75c..16fdae86a 100644
--- a/api/_utils/ideaEvents/store.test.js
+++ b/api/_utils/ideaEvents/store.test.js
@@ -664,20 +664,25 @@ describe('the censuses', () => {
   it('the route hands a builder on the form\'s own actions only: openForm, stepForm, readStep, handlePlan', () => {
     const src = sourceOf('api/forge/shared-research.js');
     expect(propertiesIn(src, 'events').sort()).toEqual(['handlePlan', 'handlePlan', 'openForm', 'readStep', 'readStep', 'stepForm', 'stepForm', 'stepForm']);
-    // those four are reached only through the form's two actions, admitted only on the form's switch
-    expect(src).toContain('const FORM_ACTIONS = { form: handleForm, plan: handlePlan };');
+    // those four are reached only through the form's actions, admitted only on the form's switch. Plans from a direction
+    // (session 1, rulings 3.1 and 3.3 of 22 Dec 2026): `run` is a third action on that switch; its start opens through
+    // openForm and its advance runs the route's own step (stepFormClosing), so there is one open and one step.
+    expect(src).toContain('const FORM_ACTIONS = { form: handleForm, plan: handlePlan, run: handleRun };');
     expect(src).toContain('(sharedResearchFormOnFor(ctx.uid) ? FORM_ACTIONS[body.action] : null)');
     // beta task 2.3, session 2 (review SA-1): handleForm reaches stepForm through stepFormClosing, which closes the step's
     // reservation when the request throws (it hands no builder)
     expect(src).toMatch(/async function handleForm\(body, res, ctx\) \{\n\s+if \(body\.op === 'open'\) return openForm\(body, res, ctx\);\n\s+if \(body\.op === 'step'\) return stepFormClosing\(body, res, ctx\);/);
-    expect(src.match(/\bopenForm\(/g)).toHaveLength(1 + 1); // its declaration and handleForm's call
-    expect(src.match(/\bstepFormClosing\(/g)).toHaveLength(1 + 1); // its declaration and handleForm's call
+    expect(src.match(/\bopenForm\(/g)).toHaveLength(1 + 2); // its declaration, handleForm's call and the run's start
+    expect(src.match(/\bstepFormClosing\(/g)).toHaveLength(1 + 2); // its declaration, handleForm's call and the run's advance
+    expect(src.match(/\bstartRun\(/g)).toHaveLength(1 + 1); // its declaration and handleRun's call
+    expect(src.match(/\badvanceRunOp\(/g)).toHaveLength(1 + 1); // its declaration and handleRun's call
+    expect(src.match(/\bhandleRun\b/g)).toHaveLength(3); // its declaration, FORM_ACTIONS and INVITED_ACTIONS: on the form's switch only
     expect(src.match(/\bstepForm\(/g)).toHaveLength(1 + 1); // its declaration and stepFormClosing's call
     expect(src.match(/\breadStep\(/g)).toHaveLength(1 + 1); // its declaration and stepForm's call
     // its declaration, FORM_ACTIONS, and (beta task 2.4) INVITED_ACTIONS: the invited players' actions, reached only when
     // the gate admitted the caller from the invited list, which it does only on the form's switch (gate.js)
     expect(src.match(/\bhandlePlan\b/g)).toHaveLength(3);
-    expect(src).toContain('const INVITED_ACTIONS = { form: handleForm, plan: handlePlan, notice: handleNotice };');
+    expect(src).toContain('const INVITED_ACTIONS = { form: handleForm, plan: handlePlan, run: handleRun, notice: handleNotice };');
     expect(src.match(/\bINVITED_ACTIONS\b/g)).toHaveLength(3); // its declaration and handleInvited's two reads
     expect(src).toContain('if (gated.invited === true) return handleInvited(req, res, gated);');
     expect(src.match(/\bhandleInvited\(/g)).toHaveLength(1 + 1); // its declaration and the handler's call
```

### The server copy's banned words read the run's lines too (not named by the rulings)

`api/_utils/sharedResearch/copy.guard.test.js`: added rows only; no expectation that was there changed.

```diff
diff --git a/api/_utils/sharedResearch/copy.guard.test.js b/api/_utils/sharedResearch/copy.guard.test.js
index 46ec722f1..e20a66546 100644
--- a/api/_utils/sharedResearch/copy.guard.test.js
+++ b/api/_utils/sharedResearch/copy.guard.test.js
@@ -6,6 +6,7 @@
 
 import { describe, it, expect } from 'vitest';
 import { SR_SERVER_COPY, SR_FORM_STEP_COPY, copyFor, formStepCopyFor } from './copy.js';
+import * as RUN_LINES from '../directionPlans/lines.js';
 
 const BANNED = [
   /\blearn/i, /\bimprov/i, /\bintelligen/i, /\bsmart(er)?\b/i, /\bearned\b/i, /\btier\b/i, /getting better/i,
@@ -56,3 +57,24 @@ describe('the form\'s step lines (beta task 2.4)', () => {
     expect(SR_SERVER_COPY.notice_needed).toBe('Before you start, read the note on what we keep and choose "I understand".');
   });
 });
+
+// Plans from a direction (session 1, 23 Dec 2026): the run's lines live in directionPlans/lines.js, one file the founder
+// can reword. They are a player's to read as the server copy is, so the same banned list holds them. A line that takes a
+// count or a label is read with made-up ones.
+describe('the run\'s lines (plans from a direction)', () => {
+  const ARGS = [
+    { found: 3, opened: 2, leftOut: 1, finished: 2, of: 3, label: 'Nvidia (NVDA)', word: 'ZZZZ' },
+    { found: 2, opened: 1, leftOut: 1, finished: 1, of: 2, label: 'Deere (DE)', word: 'ZZZZ' },
+    { found: 3, opened: 3, leftOut: 0, finished: 1, of: 3, label: 'Eaton (ETN)', word: 'ZZZZ' },
+  ];
+  const lines = Object.entries(RUN_LINES).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]]
+    : k === 'runRefusalLineOf' ? [] : ARGS.map((a) => [k, v(a)])));
+  it('there are lines to read, each a sentence', () => {
+    expect(lines.length).toBeGreaterThan(30);
+    for (const [k, s] of lines) expect(typeof s === 'string' && s.length > 10, k).toBe(true);
+  });
+  it('no line matches a banned claim', () => {
+    const hits = lines.flatMap(([k, s]) => BANNED.filter((re) => re.test(s)).map((re) => `${k}: ${re.source}`));
+    expect(hits).toEqual([]);
+  });
+});
```

### The invited list's route test (not named by the rulings)

`api/forge/shared-research.invitedList.route.test.js`: one row that was there opens the form three times in a day. The
form's day now holds two (answer 7), so the row clears the day's count before its third input.

```diff
diff --git a/api/forge/shared-research.invitedList.route.test.js b/api/forge/shared-research.invitedList.route.test.js
index 8f1e22fa9..5ae829ac0 100644
--- a/api/forge/shared-research.invitedList.route.test.js
+++ b/api/forge/shared-research.invitedList.route.test.js
@@ -263,6 +263,8 @@ describe("at 'on', \"ANET\" and \"Arista Networks\" resolve to Arista Networks f
   it('the form, ticker-first: the whole input "ANET" or "Arista Networks" opens on Arista Networks as the choice', async () => {
     state.universe = 'on';
     for (const [text, n] of [['ANET', 1], ['Arista Networks', 2], ['$ANET', 3]]) {
+      // the form's day holds two opens (rulings of 22 Dec 2026, answer 7): the third input is read on a cleared count
+      if (n === 3) await state.db.collection('sharedResearchQuota').doc(state.user.uid).delete();
       const o = await openForm(text, `req-t-${n}`);
       expect(o.statusCode, `${text}: ${JSON.stringify(o.body)}`).toBe(200);
       expect(o.body.form.input, text).toEqual({ text, read: 'ticker', symbol: 'ANET' });
```

One more row that was there changed for answer 7, in a test that is not a guard list:
`api/forge/shared-research.invitedPlayers.route.test.js` makes a day's steps run out by writing the form's own 42 where
it wrote the older flow's 30 (two lines).

## 8. The proofs

| Proof | Result |
|---|---|
| The six examined files (`form.js`, `formRoute.js`, `formWords.js`, `formSchema.js`, `formPrompt.js`, `formSchedule.js`) are byte for byte main's | VERIFIED: `git rev-parse` gives the same blob for each at `origin/main` and at this branch's head |
| The saved forms replay to the same result as on main | VERIFIED: the six saved sittings (304 forms) were replayed dry through the route of main and of the final code, every model reply and search result the saved one, with no model call and no search. 304 of 304 stored forms are the same, key for key, and none holds a run block. Five of the 304 replay differently from their saved sitting, on main and on the branch alike: that is main's code since the sittings were saved, not this build |
| Twice is once: the same start, two starts at once, two advances at once, an advance a second too early, an advance after a step that died | VERIFIED: the rows of `api/forge/shared-research.run.route.test.js:336` and `api/forge/shared-research.run.route.test.js:898` |
| One, two and three companies: a plan for each, every one finished, in four POSTs | VERIFIED `api/forge/shared-research.run.route.test.js:213` |
| An idea, one company, a ticker, words nothing can be researched for | VERIFIED: four POSTs, three, two and two, in the same block |
| One plan not finished beside two | VERIFIED `api/forge/shared-research.run.route.test.js:646` |
| All three not finished, and the count given back | VERIFIED `api/forge/shared-research.run.route.test.js:1270` |
| The month covering two of three | VERIFIED `api/forge/shared-research.run.route.test.js:534` |
| Every check on the agent's choice fires for candidates two and three | VERIFIED: the match `api/forge/shared-research.run.route.test.js:454` and the seller check `api/forge/shared-research.run.route.test.js:1419` |
| The older investigation flow's counters untouched | VERIFIED `api/forge/shared-research.run.route.test.js:721` |
| Dark: with the switch off, start and advance answer as an unknown action, the read as an unknown read, with the same reads and no write | VERIFIED `api/forge/shared-research.run.route.test.js:1484`; the reviewer repeated it for a player the switch does not admit |

**How many POSTs a run takes.** Four for a direction when nothing fails; five when every plan's first step fails once
(`api/forge/shared-research.run.route.test.js:1467`). The longest run was not driven by a test, because the test's fakes
cannot make the "confirm a link" step. By reading the form's limits (six steps, three searches, two failed steps) it is
seven or eight: the start, the read, the first pass, the link, the plans with their first step, one failed step taken
again, and the last one or two steps. ASSUMED.

## 9. The lines

All in `api/_utils/directionPlans/lines.js:3`. The rulings' lines are held word for word by
`api/_utils/directionPlans/rules.test.js:538`. Each line written after the rulings is marked DRAFT in the
file and listed in the stop report for the founder's yes. No line says "your form", "investigation" or "research steps",
and none carries a cost, a score or a forecast (`api/_utils/directionPlans/rules.test.js:568`; the server copy's
banned list reads the file too, `api/_utils/sharedResearch/copy.guard.test.js:64`).

## 10. Not in session 1

- **The record's new kind (`forms_opened`) and "The research chose {label}…"** (answer 10): moved whole to session 2.
  Their two lines are already in `lines.js`; nothing writes them. Until then a run writes no entry of its own to the
  record, and an idea moved by a run writes none that says the player chose.
- The tab's lists, counts, `usedToday`, `blocked` and the rest of the contract: session 2.
- The job: session 3, after a ruling on its page.

## 11. For the founder to rule (the stop report asks each, with a default)

1. The give-up after three tries, each at least 35 seconds after the last (section 5).
2. The older form's answers still say three a day and 30 steps a day (`quota.perDay`, `stepsPerDay`), while two and 42
   are enforced. They were left as they are because "The older form answers stay byte for byte".
3. `offerId` and `replay` (section 4).
4. A player's own pick, sent to a run's first session from the older form's screen, makes the run that one plan and the
   other companies get none. Answer 13 says leave it; its effect on a run was not in front of the founder then.
5. A typed ticker the list does not hold is echoed in its line ("{word} is not on the stock list…"), to an invited
   player too. On Dec 18 the older form's open was ruled "no `word`, no `reason`".
6. `message` in more states than the contract names (section 4).
7. A start the month refuses is not counted among the ledger's refusals (section 6).

## 12. Seen outside the task, not fixed

- The day's two counters (`investigationsOpened`, `stepCalls`) are shared by the form and the older investigation flow.
  On the one account that uses both, two older investigations make a run's start say "You have used today's two
  directions", and the form can take the day's step calls past the older flow's 30. That sharing is as it was before
  this build for the form's open; the run inherits it.
- Under load, one row of the invited players' route test ("GET ?sessionId=: A's finished form…") went red once for two
  reviewers and passed on every rerun. It passed in the full suite.
- A run's closing write is the last thing an advance does. If the function is killed just before it, the run's block
  still says open; the truth is in the plans, and the next advance, read or start reads it from them.

## 13. Checks run

| Check | Result |
|---|---|
| The run's rules and its route test (`api/_utils/directionPlans`, `api/forge/shared-research.run.route.test.js`), on Windows | 131 rows pass (44 and 87) |
| The wider set, on Windows: the form's route tests, `sharedResearch`, `invitedPlayers`, `ideaEvents`, `playerSpend`, `directionPlans`, `ideaPlans`, the protected-store scan | 105 files, 3,821 tests pass |
| Lint, the gate's config and the full config, on every changed source file | Exit 0, no warning |
| The six examined files against `origin/main` | The same blob, each of the six |
| The replay of the 304 saved forms, main against the final code | 304 of 304 stored forms the same |
| Planted bugs on the final code | 131 planted, 131 killed, 0 survived |
| The full suite, once, in WSL (Node 20, `TZ=UTC`, 8 workers) | **Green** on `a87977fe9`, the commit before the one that wrote this line (which changes these two records only): 1,938 test files passed and 16 were skipped, of 1,954; 49,739 tests passed and 231 were skipped, of 49,970; exit 0 |
| `lint:gate` in WSL | Exit 0 on `a87977fe9`, the whole repo |
| `test:rules` | Not run: no security rule changed |
| Main | Still at `88e7d8da7`, the commit this branch was cut from, when the suite ended: nothing to merge |

Files that were read again in this session after they had been read once: the conversation was compacted several times
and the exact code was lost each time, so the lines needed for an edit were read again where they were needed. The
build prompt asks that this be said.
