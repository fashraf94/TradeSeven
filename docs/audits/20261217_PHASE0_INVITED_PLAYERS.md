# Phase 0: invited players and privacy (beta task 2.4), the read-only report

**Date:** 17 Dec 2026, 3:53 PM US Central.

**Session:** worktree `adoring-kare-d6ee02`, branch `claude/adoring-kare-d6ee02`.

**Preamble:**
- I ran `git fetch origin` first.
- HEAD `9e4c19213` = `origin/main` (#1196, the event record's session 2, merged). The tree is clean.
- Nothing was written to the repo, and no branch was cut.
- Read-only aids: four read-only subagent sweeps. I re-read every line that carries weight myself; a row marked ASSUMED is the sweep's read or an untested behaviour.
- Nothing sealed was opened. No live request was sent, and no secret was read.

**The "go" waits on one merge.** The spend cap's session 2 (task 2.3) has not started; #1195 was its session 1. It changes the same request paths (`beginStep`, `recordStep`, `recordRead`, `failStep` in `store.js`; `stepForm`, `readStep` in the route).

## The verdict, one row per question

| Q | Answer in one line |
|---|---|
| 1 How a person gets in | **One list does it all:** `COCKPIT_ALLOWLIST_UIDS`. **No "invited list" exists**: task 1.3 added tests and the exam only. The form's switch is `'off'`. |
| 2 What else the list switches on | **Twelve gated things.** Two run paid work every day for every listed player with no action from them: the Film Room debrief (Anthropic) and the activation observer (EODHD). **None has a dollar limit.** Only the form was examined on the wider list. The spend cap's 25-path table is not in the repo. |
| 3 An admission of its own | **Smallest change:** a new server-only list that admits `form`, `plan` and the notice, and nothing else; the cockpit list keeps everything. The client needs no change: an invited player sees no older button, because the door asks the cockpit list. **No reason found to keep the builder.** |
| 4 A brand-new account | **The walk needs an agent.** Without one the form answers 503 `attribution_unavailable`, and onboarding makes it. **Resume is all server-side**, nothing lives only in the browser. Two catches: the open list shows at most 3, and **a finished form never closes**. |
| 5 One player reading another | **A stranger's id answers exactly as a missing one** on every path (404). **Gaps:** a reserved id `__x__` reaches the database (500, ASSUMED), and a malformed id answers 400. |
| 6 The browser's direct reads | **The owner can read their whole session**: the model's route line, every cost, the search text. Plans, events and spend are deny-all. **Fix:** deny the session too (no screen reads it). `researchWork` must stay owner-readable (the Command Center reads it). |
| 7 What answers carry | **The form's and plan's answers, error answers included, carry our dollar figures, timings, call counts, the model's own reading and the search text.** There are no model names or tokens. **Fix:** a new answer-only view. Never change `formViewOf`, because plans store it. The exam reads the form's cost from the answer. |
| 8 Where words go | **Database:** sessions, records, events, and plans (which also hold the opening words). **Anthropic and Exa:** the words verbatim. **EODHD:** tickers only. **Shadow log:** no words. **No retention limit anywhere.** |
| 9 The notice | **134 words**, below. Kept server-side per player and version; checked before `form` and `plan` for invited players only. |
| 10 Removing a player | **Nothing can do it today.** About ten stores to reach by hand, plus a scan of the cloud-storage log. Anthropic's and Exa's copies are beyond us. |
| 11 Daily limits | **3 forms a day per player, their own.** But the app-wide ceiling of 150 steps a day is shared, the founder included: about 8 busy players end everyone's day. |
| 12 Write list | **About 10 product and rules files plus about 9 test files.** #1197 shares `firestore.rules` and the protected-store allowlist. The spend cap's session 2 shares the request paths. |
| 13 Size | **One session** if ruled as recommended; it passes the 10-file mark, so the review is mandatory. **Two** if the notice's screen is built now. |

## The questions for you (rulings)

| # | Question | My recommendation |
|---|---|---|
| R1 | **The invited list** (Q3): `INVITED_PLAYER_UIDS`, read fail-closed, admitting `form`, `plan` and the notice only; a uid on both lists keeps the founder's path. | Yes, as written. |
| R2 | **What an invited player gets for an older action** (frame, open, step, close, adopt, card, question, Explore): (a) the unknown-action answer, 400 `invalid_request`; (b) 404 `disabled`; (c) a new 403 with a line. | (a): it gives nothing away and is what the form's own actions answer when off. |
| R3 | **Malformed and reserved ids** (Q5): (a) on invited players' paths, both answer exactly as a missing id (404), and the founder's answers stay byte for byte (rule 3); (b) the same for everyone: the founder's reserved-id 500 becomes a 404, malformed ids move from 400 to 404, and many existing route rows move. | (a). The founder's reserved-id 500 is reported for its own task. |
| R4 | **The session in the database** (Q6): deny all client reads of `sharedResearchSessions`. **This is a live change:**<br>• it applies to everyone, whatever the list or the switch;<br>• it takes away a direct read you have today, though no screen uses it (rule 4);<br>• it moves rules tests (rule 3);<br>• it needs a rules deploy by you.<br>Leave `researchWork` owner-readable: the Command Center reads it. That leaves `telemetry.tokens` readable by its owner, a stated departure from §3's "nothing of ours". | Yes, both, knowingly. |
| R5 | **Trimmed answers** (Q7), success and error answers alike: (a) invited players' answers only; (b) every answer, with the exam's one cost line moved to the stored session.<br>**Removed:**<br>• every `costUsd`, `elapsedMs` and `calls`;<br>• the route's `said`, `overrode`, `failed` and `named`;<br>• failed steps' `failed` codes;<br>• `lastStep.query`;<br>• each note's `code`;<br>• `researchWorkId` (session and record);<br>• the plan's `userId`, `schema` and `source`;<br>• the `reason` code on a failed step's 409/500.<br>**Kept:**<br>• `sessionId`, `planId` and `stepId` (resume and replay need them);<br>• the top-level `error` code with its `message`, and `lastStep.status`/`error` and `lastError` (codes the screen needs to pick its line);<br>• each note's `field` and plain `reason`;<br>• every field the player reads. | (a). |
| R6 | **The notice** (Q9):<br>• approve the words word for word, and give the contact line;<br>• name Anthropic and Exa, or say "our AI model provider and our search provider";<br>• keep or cut "nothing here tells you to buy or sell": not on the brief's list, and it speaks for the agent's words;<br>• confirm the record `playerNotices/{uid}`;<br>• build the sheet now, or with the form's screen. | Named providers; cut the buy-or-sell clause; the sheet with the form's screen, keeping this task to one session. |
| R7 | **Removal** (Q10): a by-hand removal script as its own task, read before the first request. The notice's line "We will delete it and tell you when it is done" stands only if this is yes; if not, it becomes "write to … to ask us to delete it". | Yes, before 11 January. |
| R8 | **The app's ceiling** (Q11): change nothing in code. You may raise `SHARED_RESEARCH_GLOBAL_STEPS_PER_DAY` in Vercel (no PR) before the pilot. | Change nothing in code; your call on the variable. |
| R9 | **Size** (Q13): one session, or two. | One, if R5 = (a) and R6 = later. |
| R10 | **A finished form never closes** (Q4). `recordStep` and `recordRead` write no status (`store.js:624-684`). `?list=open` shows at most 3 (`store.js:83`). So after three finished forms, a half-done one can drop off the list, and §3's resume test ("find it in the list") would fail. Fix inside this task, scoped to form sessions: either (a) `?list=open` leaves out a form whose `next` is `'done'`, or (b) a finished form is closed when it ends. No form session exists in production, so with the switch off this is byte for byte. | (a): the list filter, which writes nothing and leaves the stored form as it is. |

**Reported for separate tasking, not fixed:**
- **F1.** The plan's header comment (`ideaPlans/model.js:12-13`) says the player's words are not copied, but `research.input.text` holds the opening words (`:149`, via `formViewOf`).
- **F2.** `GET /api/agent/cockpit-status` answers 403 for another player's battle id but 404 for a missing one (`cockpit-status.js:106-108`). That tells a caller the battle exists. It is outside this task's four stores.
- **F3.** With R3 = (a), a reserved id still answers 500 on the founder's paths.
- **F4.** The spend cap's Phase 0 table of 25 paid paths is not in the repo (`SPEND_CAP_SESSION1_BUILD.md` names the report but holds no table). Q2 below re-derives the part the lists switch on.

## Q1. How a person gets in today

All rows VERIFIED.

| List or switch | Value today | Read at | What it admits | To admit one new person by hand |
|---|---|---|---|---|
| `COCKPIT_ALLOWLIST_UIDS` (environment) | the founder and the test account | `callRecords/allowlist.js:28, 47-53`, read on every call, never cached | the research route, idea records, the form (when its switch is on), and every cockpit feature in Q2 | add the uid in Vercel Production **and redeploy**: a running deployment keeps the old value (`allowlist.js:17-21`) |
| `SHARED_RESEARCH_MODE` | `'allowlist'` (`src/config/sharedResearchFlags.js:50`) | `gate.js:72-79`, `:151` | at `'allowlist'`, the cockpit list ∧ idea records | nothing |
| `sharedResearchOnFor(uid)` | | `gate.js:132-141`, used at `:157` | the mode's admission ∧ `hypothesisRecordsOnFor` | nothing (follows the list) |
| `HYPOTHESIS_RECORDS_ENABLED` ∧ the list (`hypothesisRecordsOnFor`) | `true` (`featureFlags.js:3320`) | `hypothesisRecords/gate.js:53-55` (reads the **same** list, `:28-31`) | idea records; part of the research gate | nothing |
| "The invited list task 1.3 added" | **none exists** | | #1180 (`c0710d2a`) added tests and the exam setting, no product code; its only environment writes are inside a test (`git show c0710d2a`). Its "invited player" is a uid admitted through a mocked `isCockpitOwnerAllowlisted` (`shared-research.invitedList.route.test.js:37`) | |
| `SHARED_RESEARCH_FORM_MODE` | `'off'` (`sharedResearchFlags.js:165`) | `gate.js:112-119` | off: `form` and `plan` answer as unknown actions (`shared-research.js:1486`) | your one-line PR to `'allowlist'` |
| `sharedResearchFormOnFor(uid)` | | `gate.js:122-129` | `'allowlist'` ∧ the cockpit list | nothing (follows the list) |
| The wider list, `SHARED_RESEARCH_UNIVERSE_MODE` | `'on'` (`sharedResearchFlags.js:111`, since #1181) | `sessionUniverse.js:55-63` | at `'on'`, every admitted player's new session opens on the research list; at `'founder'`, only `MANDATE_FOUNDER_UIDS` (`practiceField/playerList.js:29`) | nothing |

**So, to admit one person today you would:**
1. put their uid on `COCKPIT_ALLOWLIST_UIDS` and redeploy;
2. flip the form's switch;
3. make sure they have an agent (Q4).

Step 1 also turns on everything in Q2.

## Q2. Everything else the lists switch on

**On the cockpit list, `COCKPIT_ALLOWLIST_UIDS`.** Every flag value below is VERIFIED at its line.

| # | What starts for a listed account | Switch today | Paid call | Runs every day with no action from the player | Dollar limit | Examined on the wider list | Pilot use |
|---|---|---|---|---|---|---|---|
| 1 | Research, older actions: frame (Haiku), ledger and builder steps (Exa, then Sonnet), question rewrite (Haiku); and EODHD reads on research sessions. Open, close, adopt and card make no model call | `SHARED_RESEARCH_MODE='allowlist'` (`sharedResearchFlags.js:50`); builder `'on'` (`:77`); questions `'on'` (`:140`) | Anthropic, Exa, EODHD (`shared-research.js:329, 547, 587, 823, 863, 1029`; ASSUMED from the sweep apart from `modelTurn.js:29`) | No | **None**; counts only | **No** (the builder never sat the wider list) | None |
| 2 | The research form and plans | `SHARED_RESEARCH_FORM_MODE='off'` (`:165`) | Anthropic and Exa (`:1211, 1250, 1367`) | No | Not wired yet; the spend cap's $2.40 line comes in session 2 | **Yes** (the 4w and 5w sittings, 12 Dec) | **Yes** |
| 3 | Idea records: adopt, watchlists, idea reviews, deploy carriage | `HYPOTHESIS_RECORDS_ENABLED=true` (`featureFlags.js:3320`) | None; records only | The review pass runs on the reflections cron and reads Firestore only (ASSUMED) | n/a | n/a | None |
| 4 | Cockpit call records on the player's battles | `CALL_RECORDS_MODE='on'` (`featureFlags.js:2971`) | None added; it reshapes the game's existing decide and chat calls (ASSUMED) | The game's own evaluate cron spends for every battle anyway | None | n/a | None |
| 5 | Film Room cards | `FILM_ROOM_CARDS_MODE='allowlist'` (`:3638`) | None (ASSUMED) | No | n/a | n/a | None |
| 6 | **Film Room debrief, the agent's words** | `FILM_ROOM_DEBRIEF_MODE='allowlist'` (`:3725`); gate `debriefGate.js:29-31` | **Anthropic Sonnet**, one per tiered battle day with a swap (`debriefPass.js:97-99`) | **Yes:** `film-room-debrief` at `45 3 * * 2-6` (`vercel.json:229-230`) | **None per player** (200 a run, app-wide, ASSUMED) | n/a | None |
| 7 | Research sheet Ask | `RESEARCH_MODAL_SHEET_MODE='allowlist'` (`researchModalFlags.js:131`); `researchAsk.js:109-115` | OpenRouter Gemma, per chat turn (ASSUMED) | No | A per-battle chat budget (ASSUMED) | n/a | None |
| 8 | Battle research quotes | `BATTLE_RESEARCH_MODE='allowlist'` (`researchModalFlags.js:178`) | None (ASSUMED) | No | n/a | n/a | None |
| 9 | Chart read | `CHART_READ_MODE='allowlist'` (`:226`) | None (ASSUMED) | No | n/a | n/a | None |
| 10 | **Activation evidence observer** | `ACTIVATION_EVIDENCE_ENABLED=true` (`activationEvidenceFlags.js:36`); `activationEvidence/gate.js:24-31` walks the whole list | EODHD daily bars (a flat subscription) | **Yes:** inside `process-pending-reflections` (`:323`), every 15 minutes (`vercel.json:205-206`) | 12 fetches a run | n/a | None |
| 11 | Setup menu labels | `SETUP_MENU_LABELS_ENABLED=false` (`setupMenuLabelsFlags.js:31`) | EODHD, if on | It would run in the reflections cron | n/a | n/a | None |
| 12 | The method's audience | `KB_APP_USE = []` (`kb/authorizations.js:39`) | None: every player runs the baseline today | No | n/a | n/a | None |

**The other lists.** An invited player should be on none of them.
- **`MANDATE_FOUNDER_UIDS`:** the founder's tools.
  - Creating a managed book, which `mandate-evaluate` then runs on Anthropic every 15 minutes, by book, not by list.
  - Bug-report list, update and classify; classify is an Anthropic call.
  - The Practice Field's founder door.
  - The wider list's `'founder'` branch, which is not reached at `'on'`.

  All ASSUMED from the sweep, apart from `playerList.js:29` and `sessionUniverse.js:60`.
- **`HUDDLE_PLAYER_UIDS`:** the Huddle. Sonnet plus an ElevenLabs voice for each listed player on each trading day, by cron (`huddle-worker`, `vercel.json:221-222`). ASSUMED apart from the cron line.
- **`VOICE_GROUNDING_CANARY_UIDS`:** nothing starts; the mode is `'shadow'`.

**Today, putting one person on the cockpit list would start:**
- the builder, framings and question rewrite, with no dollar limit and never examined on the wider list;
- idea records;
- if they play the game, two paid daily jobs that run without them (the debrief and the observer), the sheet Ask, and four more cockpit screens.

None of it has a dollar limit, and a pilot player needs none of it.

## Q3. An admission of its own

**Today there is no invited list to narrow.** One list decides everything: `COCKPIT_ALLOWLIST_UIDS`. The route lets a uid in only when `sharedResearchOnFor` is true (`gate.js:157`). That needs the list twice: once directly, and once through `hypothesisRecordsOnFor` (`gate.js:132-141`, `hypothesisRecords/gate.js:53-55`). So a uid on any new list would get the route's 404 before `form` is ever looked at. VERIFIED.

**The smallest change (my default, as the brief asks):**

1. **A new list.** A server-only variable, proposed name `INVITED_PLAYER_UIDS`, in a new `api/_utils/invitedPlayers/list.js`.
   - It reuses `parseCockpitAllowlist` (`allowlist.js:36-39`) by import, not by copy.
   - Unset, empty or malformed admits nobody.
   - It is read at call time, and no `src/` file may import it (the `allowlist.test.js` pattern).
2. **The gate** (`gate.js`). Add a new `invitedPlayerOnFor(uid)`. It is true only when all four hold:
   - the route's switch is not `'off'`;
   - `SHARED_RESEARCH_FORM_MODE` is `'allowlist'`;
   - the uid is on the invited list;
   - the uid is **not** on the cockpit list (a uid on both keeps the founder's path).

   `gateSharedResearchRoute` then admits on `sharedResearchOnFor(uid) || invitedPlayerOnFor(uid)` and hands the route `invited: true|false`. The per-uid limiter applies to both.
3. **The route** (`shared-research.js:1474-1491`). For an invited caller:
   - POST runs only `form`, `plan` and the notice's own action. Every name in `ACTIONS` gets one plain refusal (ruling R2).
   - GET answers `?sessionId=` and `?list=open`.
   - `?list=explore` is refused.

   An invited player can only ever open form sessions, so `?sessionId=` never finds a builder session of theirs.
4. **Nothing else reads the new list.** So nothing else switches on:
   - not the cockpit;
   - not idea records or the review pass;
   - not the thesis builder, framings or question rewrite;
   - not the game's debrief or battle research.

   `hypothesisRecordsOnFor` stays on the cockpit list alone. The form and the plan never write an idea record: `openOwnWords` writes the session and its research record (`store.js:1074-1075`), and `savePlan` writes the plan and its counter (`ideaPlans/store.js:119-120`). VERIFIED.

**What the founder and the test account keep:** everything. Both stay on `COCKPIT_ALLOWLIST_UIDS`, and nothing on their path changes.

**What the client must hide:** nothing new. An invited player sees exactly what any unlisted player sees today, because no client probe reads the new list.
- The hub's research door asks `GET /api/agent/cockpit-status` for the `allowlisted` verdict (`researchDoorView.js:45-55`, `cockpit-status.js:113-114`). VERIFIED.
- The Forge's Idea panel branches on the idea routes' `disabled` answer (`src/services/hypothesisVersionService.js:10`). Those routes read the cockpit list only. VERIFIED.
- Battle research, bomb mode, chart read and the Film Room screens use the same `allowlisted` verdict, per their gate files' own comments. ASSUMED: I did not read each screen.

**Nothing else on the path changes for an invited player.** On the form and plan path, only `gate.js` and the method's audience (`kb/audience.js`, inert while `KB_APP_USE` is empty) read any list. The wider list at `'on'` reads none (`sessionUniverse.js:55-63`). VERIFIED by grep over `api/_utils/sharedResearch`, `ideaPlans`, `ideaEvents`, `researchRecords`, `kb` and the route. The other side of this: an invited player has **no way in** until the form's own screen exists (a later task). That screen will need its own admission probe. My proposal is that `GET ?list=open` carries `notice: { version, accepted }` for an invited player only; see Q9.

**On keeping the older builder for invited players:** I found no strong reason.
- The builder has no dollar limit; the spend cap reserves only for the form's paths.
- It was never examined on the wider list.
- Its paths (frame, step, question, adopt) also run the idea-record chain, which turns on the review pass.

Keeping it would need the ledger, the master switch and an exam read, all for a surface the pilot does not use.

## Q4. A brand-new account

**Records the form path needs:**

| Record | Read at | Missing → | Created by |
|---|---|---|---|
| A place on the admission list | `gate.js:157` | 404 `disabled` | The founder, in Vercel, by hand |
| A ranked agent: an `agents` doc with `ownerId == uid`, not a training or casual clone | `openOwnWords` → `attributionIn` `store.js:1065 → 448-452` (VERIFIED) | **503 `attribution_unavailable`**, before any write | Onboarding only: the client's `addDoc` (`src/services/agentService.js:136-180`, VERIFIED; called from onboarding, `AgentCreationFlow.jsx:332`, ASSUMED) |
| Archetype, game loadout | `attributionOf` `store.js:134-143` | Silent null | Onboarding |
| `users/{uid}` profile | Never read on the form or plan path | Nothing | Sign-up (`authService.js:108`) (ASSUMED) |
| Day counts `sharedResearchQuota/{uid}` | `store.js:1057` | Read as zero | The first open |

**Where the walk breaks:**
- The app shows onboarding until an agent exists (`App.jsx:10337-10347`, ASSUMED). Onboarding creates the agent, so the walk goes through it.
- Then the server: without the list, 404. Without the form switch, `form` and `plan` answer 400 `invalid_request` for everyone today. Without an agent, 503 `attribution_unavailable`.
- On the client there is **no form screen**. No `src/` file sends `action: 'form'` or `'plan'` (VERIFIED, by grep). The hub door also needs an owned battle id to ask cockpit-status (`researchDoorView.js:45-55`, VERIFIED), so even a listed player with an agent but no game sees no door.

**Leaving and coming back** (all of it is server state keyed by the uid):

| | A second tab | Sign out, sign in | A second device |
|---|---|---|---|
| A half-done form | The same (`?sessionId=`, `?list=open`) | The same | The same |
| An open in flight | The tab mints its own `requestId`, so a second session opens and uses a second of the day's 3 | The in-flight open is lost (the id lives in memory only) | Same as sign-out |
| A step in flight | A new step id gets 409 `step_in_flight` for up to 35 s; the same step id replays | Same | Same |
| Plans (`plan` `list`) | Server-side, no limit | Same | Same |

There is no `localStorage`, `sessionStorage` or IndexedDB key for research, the form or plans (grep, ASSUMED complete).

**Two findings that matter for resuming** (VERIFIED):
- `?list=open` returns **at most 3** (`LIST_OPEN_MAX`, `store.js:83`), newest first, and its rows carry **no shape and no `next`** (`store.js:169-181`). The client must open each row to learn whether it is a form.
- **A finished form is never closed.** `recordStep` and `recordRead` write no status or state (`store.js:624-684`). `savePlan` does not close it either. So every finished form stays "open" for good. After three finished forms, a half-done older one drops out of the list. §3's resume test ("find it in the list") depends on this, so it is put to you as **ruling R10**. No form session exists in production, so a fix scoped to form sessions is byte for byte with the switch off.

## Q5. Every way one player could read another

**How ownership is checked everywhere.** Every read and every write starts with the owner check.
- A session: `isOwnedSession` (`session.js:242-243`) requires `userId === uid`.
- A record: `isOwnedRecord` (`researchRecords/model.js:179-181`).
- A plan: `isOwnedPlan` (`ideaPlans/store.js:51`).
- An event: `isOwnedEvent` (`ideaEvents/read.js:27-29`).

The uid always comes from the verified token. The handler builds `ctx.uid` from `gated.user.uid` (`shared-research.js:1478`), and no body field is ever read as a player id. VERIFIED.

**What each id answers.** "Malformed" means a wrong character, or a step id that is not a UUID. "Reserved" means `__x__`, the form Firestore keeps for itself. All rows VERIFIED except the reserved column.

| Path | Owner check at | A stranger's id | A missing id | Malformed | Reserved `__x__` |
|---|---|---|---|---|---|
| GET `?sessionId=` | `store.js:149-161` | 404 `session_not_found` | 404 `session_not_found` | **400** `invalid_request` (`shared-research.js:263`) | **500** |
| GET `?list=open` / `?list=explore` | uid-only queries (`store.js:169-181`) | no id is taken | | | |
| POST `frame` / `form` `open` (`requestId`) | `byRequestIn` matches by uid **and** `requestId` (`store.js:362-365`) | treated as a new request | the same | 400 | a new request (it is a query value, not a document id) |
| POST `open` from a framing (`sessionId`) | `readOwnedSession` (`shared-research.js:394-397`) | 404 | 404 | 400 | **500** |
| POST `open`, a drop (`recordId`) | read under `users/{uid}/signalDrops` (`store.js:302-306`) | 404 `item_not_found` | 404 `item_not_found` | 400 `invalid_entry` | **500** (`isValidForgeId` admits it, `idValidation.js:13`) |
| POST `step` (ledger, builder), `form` `step` | `beginStep` (`store.js:574-576`) | 404 | 404 | 400 | **500** |
| POST `close` / `adopt` / `card` / `question` | `store.js:791, :680 via readInvestigation, :948, :1122` | 404 | 404 | 400 | **500** |
| POST `plan` `save` | `savePlan` (`ideaPlans/store.js:100-101`) | 404 `session_not_found` | 404 `session_not_found` | 400 | **500** |
| POST `plan` `read` / `stop` | `readPlan` (`:157-162`), `stopPlan` (`:139`; the owner check comes before the rev) | 404 `plan_not_found` | 404 `plan_not_found` | 400 | **500** |
| POST `plan` `list` | uid-only query (`:165-170`) | no id is taken | | | |
| Event record reader | `readIdeaEvents`, an equality query on uid and form id (`ideaEvents/read.js:32-37`) | `[]` | `[]` | throws (server only) | `[]` | 
| Spend ledger reader | `readPlayerSpendMonth`, keyed by the caller's own uid (`playerSpend/store.js:139-143`) | no id is taken | | | |

**A stranger's id already answers exactly as a missing one** on every path a player can reach (VERIFIED). No route returns event entries or the spend ledger today (`ideaEvents/read.js:3-5`; no caller outside the folder).

**Two gaps:**
1. **The reserved id.** `isHostId` (`researchRecords/model.js:108,112`, unchanged since `6d0d982`) and `isValidForgeId` (`idValidation.js:13`) both admit `__x__`. The Firestore SDK does not refuse it locally: its `path.js` has no check for reserved ids (VERIFIED). So the read goes to the server, which refuses it, and the route answers 500 `server_error` (`gate.js:193-194`). The 500 is ASSUMED, from the database's documented rule; I did not run it. The build would prove it on the emulator.

   **Fix:** a route-level id check that also refuses `^__.*__$`, answering as a missing id does. Do not edit `isHostId`: `mintRecord` and three other hosts use it.
2. **The malformed id answers 400, not 404.** §3 asks that "a stranger's, a malformed and a reserved id all answer as a missing one". Rule 5 asks only that a stranger's id answer as a missing one. That is ruling R3.

## Q6. What the browser can read directly

| Collection | Client rule today | Client code that reads it |
|---|---|---|
| `sharedResearchSessions` | **Owner get and list** (`firestore.rules:1428-1432`) | None (grep) |
| `sharedResearchQuota` | Deny (`:1434-1436`) | None |
| `researchWork` | **Owner get and list** (`:1394-1398`) | **Yes:** the Command Center's research door, `src/services/sharedResearchRecords.js:40-46` |
| `ideaEvents` | Deny (`:1447-1449`) | None |
| `ideaPlans`, `ideaPlanIndex` | Deny (`:1460-1466`) | None |
| `playerSpend`, its `ops`, `playerSpendConfig` | Deny (`:1501-1511`) | None |
| Default | Deny (`:1716-1718`) | |

All of these are VERIFIED.

**What the owner can read today that is ours:**
- `sharedResearchSessions`:
  - `form.route.line`, the model's own line, up to 300 characters;
  - `form.costUsd` and each step's and failed step's `costUsd`;
  - `route.costUsd`, `said`, `overrode`;
  - `retrieval.costDollars`;
  - the `method` stamp;
  - `requestId`, `itemKey`, `attribution`;
  - `lastStep.query`, the search text.
- `researchWork`: `telemetry.tokens` (`researchRecords/model.js:413-418`).

**The smallest safe fix for the session:**
- **Recommended: deny the client** (`allow read, write: if false;` at `:1429-1431`). No app code reads it, so nothing on screen breaks. These rules rows move:
  - `sharedResearchSessions.rules.mjs`: the get and list rows and the posture row;
  - the positive control in each of `ideaEventsDenials`, `ideaPlansDenials` and `playerSpendDenials`, which read a session to prove the rules loaded and need another doc.

  This is the same posture the event record and the plans already have.
- **Not recommended:** moving internal fields to a server-only document. `requestId` and `itemKey` are query fields on the session itself, so it touches every writer in `store.js`.

**`researchWork` cannot be denied.** The Command Center reads it. The only fix there is to move `telemetry.tokens` to a server-only place, which reaches every research origin. I propose leaving `researchWork` as it is: token counts with no prices, read only by their owner. That is ruling R4.

**Denying the client does not hide the costs from the browser on its own.** The route's own answers carry them (Q7).

## Q7. What an answer returns that a player should not see

The `form` answer (`shared-research.js:1078-1096`), the form's GET (`:267-270`), and the plan's `save`, `read` and `stop` answers (`:1452, 1457, 1465`) carry the following. All VERIFIED.

| Field | Where it is set | Ours? |
|---|---|---|
| `form.costUsd` | `form.js:299, 375, 1617` | Yes: dollars |
| `form.steps[].costUsd`, `.elapsedMs`, `.calls`, `.searched` | `shared-research.js:1321-1322` | Yes: dollars, timings, call counts |
| `form.failedSteps[].costUsd`, `.failed` (code) | `:1182-1185` | Yes |
| `form.route.costUsd`, `.elapsedMs`, `.calls`, `.said`, `.overrode`, `.failed`, `.named` | `:1387`, `formRoute.js:79-88` | Yes: what the model said and why code overrode it |
| `form.notes[]` (code, field, reason) | `form.js:300` | Codes are ours |
| `form.wordsVersion`, route `wordsVersion` | `form.js:280` | Ours (harmless) |
| `session.lastStep` (stepId, status, error code, **`query`** = the search text) | `store.js:595, 654` | `query` is ours |
| `session.researchWorkId`, `record.researchWorkId` | `session.js:389`, `companies.js:239` | Internal ids |
| The plan's `research` | `ideaPlans/model.js:149` | It is `formViewOf(form)`, so it carries every form row above. The plan also holds `userId`, `schema`, and `source.researchWorkId` |

No model name or token count is in any form or plan answer. They sit only in the shadow log and in `researchWork.telemetry`. VERIFIED: `modelCallRecord` at `shared-research.js:163-175` is sent to cloud storage only.

**What reads these today:**
- The exam reads the form's total cost from **the answer**: `formCounts.mjs:169` reads `rec.final.form.costUsd`, and `rec.final` is the `GET ?sessionId=` answer (`harness.mjs:186-189`).
- The exam reads the failed steps' codes from the answer too (`formCounts.mjs:170`).
- The read step's cost comes from the **stored** route (`formHarness.mjs:136-141`, `formCounts.mjs:226-231`).
- No screen reads any of them. No `src/` file names `costUsd`, `failedSteps` or `route.said`.

**Error answers carry the same things.** VERIFIED:
- A failed form step answers 409 or 500 with the whole form view plus our `reason` code (`shared-research.js:1204, 1430`).
- A stale-rev `plan` `stop` refuses with **the whole stored plan** (`ideaPlans/store.js:141`), because `sendSharedResearchError` spreads the refusal's extra into the body (`gate.js:186`).
- A research-record failure answers 500 with `reason: <our code>` (`gate.js:191`).

The other extras on these paths are the player's own `word` (`shared-research.js:1123`) and a count (`:1348, :1435`). The builder's extras (`card_stale`, `preview_stale`, `not_ready`) never reach an invited player under R2. §3's deep scan must cover every status, not only 200.

**The smallest change.** Add a new `playerFormViewOf(form)` that drops the rows above, and a `playerPlanViewOf(plan)` that applies it to `research` and drops `userId`, `schema` and `source`. Use them in every answer, the error answers included: the `step_failed` extras and the `plan_stale` refusal.
- Never change `formViewOf`: `planOf` stores `formViewOf(form)` in every plan, so changing it would change stored plans.
- Two choices (ruling R5):
  - **A (recommended): trim invited players' answers only.** No existing test moves, and the exam (which runs as an admitted cockpit uid) counts exactly as before.
  - **B: trim every answer**, the founder's included. Then the exam's one line at `formCounts.mjs:169` moves to the stored session the harness already reads (`rec.stored`, `harness.mjs:193-194`), and the shape rows of about six route test files move.

## Q8. Where a player's words go

| Where | What | Code | Status |
|---|---|---|---|
| Firestore `sharedResearchSessions` | The words verbatim (`entry.observation`, the player's exchange, `form.input.text`), the agent's lines, the form, and `lastStep.query` (the search text, words included) | `store.js:1074, 654`; `form.js:281` | VERIFIED |
| Firestore `researchWork` | The question "Build a thesis on: <words>"; the opening finding holds the words; sourced findings, links and dates; token counts | `shared-research.js:1132`; `store.js:1075`; `researchRecords/model.js:413-418` | VERIFIED (the opening finding's text is ASSUMED) |
| Firestore `ideaEvents` | Fixed summaries; internal `run` (model, tokens, cost); `work.queries` (the search text, words included); `removed` (model text the checks removed) | `ideaEvents/model.js:211-214` | VERIFIED |
| Firestore `ideaPlans` | The frozen form, which **includes `input.text`, the player's opening words**; known facts; the next check; story lines | `ideaPlans/model.js:149` | VERIFIED. The file's own header says the player's words are not copied (`:12-13`); that is true of the step words only |
| Firestore `ideaPlanIndex`, `sharedResearchQuota` | Ids and counts only | | VERIFIED |
| Firestore `playerSpend` | Not written by any route yet (spend cap session 2 wires it) | | VERIFIED |
| Cloud storage, bucket `fantasytrades`, `shadow/conversations/{date}/{id}.jsonl` | One line per model call: uid, agent id, session, step, model, tokens, cost, timings, method, outcome. **No prompt, no words, no reply.** The file's header calls it "AI training data capture". There is no retention setting in the repo | `shadowLogger.js:1-3, 18, 52-63`; `shared-research.js:163-175` | VERIFIED. The bucket's own retention is ASSUMED to be none |
| Anthropic (model `claude-sonnet-5-5` for steps and the read) | The read step: the words verbatim. Form steps: the words (stray tickers masked), plus findings and search highlights. No uid and no account data | `modelTurn.js:29, 62, 88-96`; `formPrompt.js:128-131, 203-206` | VERIFIED |
| Exa (search) | **The words verbatim** after a fixed lead-in on every `find`, `area`, `link` and `fill` step, up to 400 characters in all, with the chosen symbol. No uid | `formPrompt.js:165-174`; `retrieval.js:20-40` | VERIFIED |
| EODHD (prices, earnings dates) | Tickers and dates only | `formMarket.js:27, 57` | VERIFIED |
| Vercel Analytics | Page views only; no custom events | `src/main.jsx:9, 70` | VERIFIED wiring; ASSUMED no research text |
| Firestore `errorLogs` (client crashes) | The error message, stack and user agent; **no uid field** | `ErrorBoundary.jsx:11-21` | VERIFIED |
| Vercel function logs | No line prints the words, a prompt, a query or a reply | The route's `console.*` lines | ASSUMED (sweep) |
| Error reporting (Sentry etc.), email, webhooks | None exist | grep | ASSUMED (sweep) |

**No research collection has a time limit (TTL).** Everything is kept until it is deleted.

## Q9. The notice

**The words.** 134 words, in the app's plain voice, with `[the founder's contact]` left for you to fill:

> **Before you start**
>
> FantasyTrades is practice. No real money is used, and nothing here tells you to buy or sell.
>
> We keep what you type, the research your agent does for you, and the plans you follow, with the time of each. We keep them so you can come back to them later, on any device.
>
> The small team that builds FantasyTrades can read them. We read them to make the agents better. In this pilot, nothing you write or find is shown to another player.
>
> To do the research, your words are sent to the company that runs your agent's AI model (Anthropic) and to our search service (Exa).
>
> To have what we keep deleted, write to [the founder's contact]. We will delete it and tell you when it is done.
>
> **[ I understand ]**

**Every sentence against the code:**
- "Practice, no real money": the app's own claim. **"Nothing here tells you to buy or sell" is not on the brief's list**, and it speaks for the agent's words: the form's word rules refuse price targets and forecasts (`formWords.js`), but that is not a promise about every line. My draft keeps it for you to rule; I recommend cutting it (R6).
- "On any device": server state only (Q4).
- "Not shown to another player": every owner check in Q5. Research writes no shared store: the only other collections the research code names are read-only lookups (stories, claims, rankings).
- "Sent to Anthropic and Exa": Q8. Naming the two companies is your choice; "our AI model provider and our search provider" is the plainer alternative.
- "We will delete it": nothing does this today (Q10). It is a promise of a by-hand removal and stands only if R7 is yes; otherwise the line becomes "write to … to ask us to delete it". It does not cover the two providers' own copies, which is why the line says "what we keep".
- The notice states no legal conclusion. **Whether a lawyer reads it before any public launch is your call.**

**Where it shows.** Before an invited player's first form, and again whenever its version changes. The founder and the test account never see it (rule 4).

**How acceptance is kept** (server-side, as you proposed):
- **The record.** `playerNotices/{uid}` holds `{ userId, version, acceptedAt }`. It is written only by the route through the Admin SDK and is deny-all in the rules. The words and `NOTICE_VERSION` live in one module, pinned by a test.
- **Accepting.** `POST { action: 'notice', op: 'accept', version }` takes the uid from the token. A version other than the current one is refused.
- **The check.** For an invited player, every `form` and `plan` op checks the record and refuses with 403 `notice_needed` and the current version until that version is accepted. A new version asks again.
- **The client.** `GET ?list=open` carries `notice: { version, accepted }` for invited players only, so the founder's answers stay byte for byte the same.
- **The screen.** Ruling R6: the sheet with the words, built now and shown at the door the form's screen will use, or built with the form's screen.

## Q10. Removing a player's data

Nothing today can do it: no route, script or job deletes a player (grep for delete-user names, empty). A by-hand removal would have to reach:

**Firestore** (Admin SDK):
- `sharedResearchSessions` where `userId` matches;
- `researchWork` where `userId` matches (every origin);
- `sharedResearchQuota/{uid}`;
- `ideaPlans` where `userId` matches, and `ideaPlanIndex/{uid}`;
- `ideaEvents` where `userId` matches;
- `playerSpend/{uid}` and its `ops`;
- the new `playerNotices/{uid}`;
- for the game itself: `agents` where `ownerId` matches, the player's battles, and `users/{uid}` with its subcollections.

**Elsewhere:**
- **Cloud storage, `shadow/conversations/`:** one file per call, with the uid inside the line. Finding them means reading every file, because the path carries a date and a random id, not the uid. The game's other shadow streams the same way.
- **Firebase Auth:** the account itself.

**What we cannot reach:**
- `errorLogs`, which carries no uid;
- Anthropic's and Exa's own retention of what was sent;
- Vercel's logs, which hold no words.

My proposal: a by-hand removal script is its own task, written and read before the first request comes in. That is ruling R7.

## Q11. The daily limits for a pilot day

**Per player** (VERIFIED):
- **3 opens a ET day**, shared by forms, builder and ledger (`PER_DAY`, `src/constants/sharedResearch.js:54`; `store.js:1064`).
- 10 framings.
- 30 step calls (`:56, :61`).

Each player has their own counter (`sharedResearchQuota/{uid}`), so **one player cannot use another's three**.

**App-wide**, one document `sharedResearchQuota/_global` (`session.js:26-28`):
- 150 completed steps a day (`GLOBAL_STEPS_PER_DAY_DEFAULT`, `:65`, which `SHARED_RESEARCH_GLOBAL_STEPS_PER_DAY` can change, `store.js:80, 90-97`);
- 300 step calls (`× GLOBAL_STEP_CALLS_FACTOR 2`, `:63`);
- 300 framings (`:67`).

Opening a form checks no app-wide count (`store.js:1052-1066`). Each step does (`store.js:589`).

**What that means for the pilot.** A sentence form is at most 1 read call plus 6 steps (`FORM_STEP_MAX`, `:218`). Three full forms are about 21 step calls and 18 completed steps. So **about 8 players each doing three full forms reach the app's 150 steps**. After that, every player, the founder and the test account included, gets 503 `budget_paused` until the next ET day. One player cannot spend another's day, but all of them, and the founder, share the app's ceiling.

The spend cap's month line ($2.40 for forms, session 2) will add a per-player dollar stop. I change nothing here without a ruling (R8).

## Q12. The write list, the rules, the tests that move

**The default build, if R2, R3, R4 and R5 are ruled as I recommend:**

| File | Change |
|---|---|
| new `api/_utils/invitedPlayers/list.js` (+ test) | the list, fail-closed |
| new `api/_utils/invitedPlayers/notice.js` (+ test) | the words, the version, accept and read |
| `api/_utils/sharedResearch/gate.js` | `invitedPlayerOnFor`; the gate hands the route `invited` |
| `api/forge/shared-research.js` | the invited set of actions; the notice check; the player id check (reserved → as missing); `playerFormViewOf` on invited answers |
| `api/_utils/sharedResearch/form.js` | add `playerFormViewOf` (`formViewOf` unchanged) |
| `api/_utils/ideaPlans/model.js` (or the route) | add `playerPlanViewOf` (the stored plan unchanged) |
| `api/_utils/sharedResearch/store.js` (if R10 = a) | `listOpen` leaves out a form at `next: 'done'` |
| `firestore.rules` | `sharedResearchSessions` deny (if R4); `playerNotices` deny |
| `test/rules/sharedResearchSessions.rules.mjs`; the positive controls in `ideaEventsDenials`, `ideaPlansDenials`, `playerSpendDenials`; new `playerNoticesDenials.rules.mjs` | rules rows |
| `api/_utils/compositionProtectedStoresAllowlist.json` | the new `playerNotices` writer (the protected-store scan, full suite only) |
| new route tests: invited admission, two accounts, new account resume, answer scan, notice, and an `invitedOff.golden` | the tests §3 asks for |

**Unchanged:**
- `formPrompt.js` and `formPrompt.pin.test.js`;
- `formViewOf`, every stored form and plan;
- the exam (with R5 = (a));
- every client file (with R6 = later).

**Open branches that share a file:**
- **#1197** (`claude/nightly-facts`, open draft) changes `firestore.rules`, `compositionProtectedStoresAllowlist.json`, `src/config/flagPinGuard.test.js` and `researchUniverse.boundary.test.js`. All are small and textual; whichever merges second merges main first.
- **The spend cap's session 2** is not started (no branch). It will change `shared-research.js` (`stepForm`, `readStep`) and `store.js` (`beginStep`, `recordStep`, `recordRead`, `failStep`). Those are the same request paths this task fronts. That overlap is why the brief holds the "go" until it merges.
- I checked the other nine open PRs (#1094, #1070, #980, #762, #761, #760, #451, #427, #422) with `gh pr view --json files`. None touches the write list. #760 touches `flagPinGuard.test.js`, which this task does not need, because it adds no flag.

## Q13. Size

**One session** for the default above: about 10 product and rules files and about 9 test files. That is past the 10-file mark, so the review is mandatory: multi-lens, refuted, built, mutation-checked, and written down.

**It becomes two sessions if:**
- the notice's screen is built now (R6);
- R5 = (b) (every answer trimmed, the exam line and six route test files move);
- R4 = move the internal fields instead of denying the client.

**Where I would split:** session 1 is admission, isolation and trimmed answers, with the rules. Session 2 is the notice: its words, record, check and screen.

## The rulings of 17 Dec 2026

The founder's page, pasted into the Phase 0 session on 17 Dec 2026, follows as it was pasted. Its headings are moved down two levels so they sit under this one; no word is changed.

### Task 2.4, invited players and privacy: Phase 0 accepted, rulings R1 to R10

From the plan thread, 17 Dec 2026. Pasted by the founder into the invited players session. Pasting it approves the three things that are the founder's: the live rules change (R4), the notice's words (R6) and the removal promise (R7).

**Do now, and only this:** save your Phase 0 report, whole, as `docs/audits/20261217_PHASE0_INVITED_PLAYERS.md`, with this page added at its end under "The rulings of 17 Dec 2026", on a new branch `claude/invited-players` cut from `origin/main`. Commit, push, open no pull request, and STOP. **Build nothing.** The build's "go" is a separate page, after the spend cap's session 2 (task 2.3) is merged; it will run in a fresh session that reads that file.

**The contact line:** the founder types the contact for the notice under this page when pasting. If none is typed, keep `[the founder's contact]` and say in your reply that the notice cannot ship without it.

---

#### The rulings

- **R1. Yes, as written.** `INVITED_PLAYER_UIDS`, server-only, read at call time, unset or empty or malformed admits nobody, admitting `form`, `plan` and the notice only. A uid on both lists keeps the founder's path. Nothing else reads the list.
- **R2. (a).** An invited player's older action answers as an unknown action, 400 `invalid_request`.
- **R3. (a).** On invited players' paths a malformed and a reserved id answer exactly as a missing one (404), proven on the emulator. The founder's answers stay byte for byte; the founder's reserved-id 500 (F3) is reported, not fixed.
- **R4. Yes, both, knowingly.** Deny every client read of `sharedResearchSessions` (the plan thread checked: no screen reads it). `researchWork` stays owner-readable, and its `telemetry.tokens` is a stated departure. The session never deploys rules: the deploy is a go-live step for the founder, listed in the final report.
- **R5. (a), with one change of method.** Trim invited players' answers only, success and error answers alike, at every status. Build the player views as an ALLOWLIST: name the fields a player reads plus the ids resume needs (`sessionId`, `planId`, `stepId`), the top-level `error` with its `message`, `lastStep.status` and `error`, `lastError`, and each note's `field` and plain `reason`. Everything else is absent by default, so a field a later task adds (`eventGaps`, anything of the spend ledger) never reaches a player without a decision. The refusal lines of task 2.3 (`month_limit`, `research_paused`) reach an invited player word for word. `formViewOf`, every stored form and plan, and the exam stay as they are.
- **R6. The notice, version 1, word for word** (the buy-or-sell clause is cut; the two providers are named):

  > **Before you start**
  >
  > FantasyTrades is practice. No real money is used.
  >
  > We keep what you type, the research your agent does for you, and the plans you follow, with the time of each. We keep them so you can come back to them later, on any device.
  >
  > The small team that builds FantasyTrades can read them. We read them to make the agents better. In this pilot, nothing you write or find is shown to another player.
  >
  > To do the research, your words are sent to the company that runs your agent's AI model (Anthropic) and to our search service (Exa).
  >
  > To have what we keep deleted, write to [the founder's contact]. We will delete it and tell you when it is done.
  >
  > **[ I understand ]**

  The record `playerNotices/{uid}` (`userId`, `version`, `acceptedAt`), deny-all, written only by the route: yes. The `notice` action, the 403 `notice_needed` check before every invited `form` and `plan` op, and `notice: { version, accepted }` on `?list=open` for invited players only: yes. The check comes before any spend reservation, so a player who has not accepted costs nothing. **The sheet (the screen) is built with the form's screen, not now.**
- **R7. Yes: a by-hand removal script is its own small task before 11 January.** The plan thread writes its prompt. The notice's sentence stands.
- **R8. Change nothing in code.** The final report's go-live steps name `SHARED_RESEARCH_GLOBAL_STEPS_PER_DAY` and the figure a pilot of N players needs.
- **R9. One session.**
- **R10. (a).** `?list=open` leaves out a form whose `next` is `'done'`; nothing is written and the stored form stays as it is. Say in the report what a player with more than three half-done forms sees (the list shows three): that goes to the form's screen task.

#### Also

- **F1:** correct the header comment in `ideaPlans/model.js` (words only: the opening words ARE kept in the plan). F2, F3 and F4 are reported, not fixed.
- **Go-live steps the final report must give, in order:** the rules deploy; how one person is admitted (the variable, the redeploy, the agent that onboarding makes); the form's switch; the app's daily ceiling; what the founder checks with a second account before the first invited player.
- Every rule of the build prompt holds: no model call, no search, no request to the live site, secrets and uid lists by NAME only, the prompt pin file byte for byte, nothing sealed opened.

### Noted when this file was saved (17 Dec 2026, 6:48 PM US Central)

- **No contact was typed under the page.** The notice keeps `[the founder's contact]`, and it cannot ship until the founder gives that line.
- The report above is the Phase 0 STOP exactly as it was delivered. Where it and the rulings differ, the rulings win:
  - the notice drops "and nothing here tells you to buy or sell";
  - R5's player views are an allowlist of fields kept, not the list of fields removed in R5 and Q7 above.
- Nothing is built. The build's "go" is a separate page, after the spend cap's session 2 (task 2.3) is merged.
