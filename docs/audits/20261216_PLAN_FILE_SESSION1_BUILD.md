# Beta task 2.1, the plan file: session 1's build record

Date: Wednesday 16 Dec 2026, US Central. Branch `claude/plan-file`, cut from main at `ddd8b014` (the merge of pull
request 1184). The founder's "go" for session 1 came with rulings R1 to R10 and the fixed lines (about 1:15 PM). The
commits:
- `638d49a6`: the record, its builder, the fixed lines and their rows, and the two `export` words in `form.js`;
- `6f1bb651`: the measurement script;
- `767816d0`: two rows the mutation battery asked for. The first full suite ran on this commit and found the
  measurement script reading the peer map (below);
- `0759de4f`: the measurement no longer imports the peer map's data module. **The second full suite, the pin test
  and the mutation battery ran on this commit;**
- the commit that adds this record (no code). `vite build` and `lint:gate` ran on `0759de4f`; docs/ is outside
  Tailwind's sources and no test reads docs/audits, so this commit changes neither.

No model call, no search, no network: $0. Session 1 writes nothing to any database. It adds no route, no request, no
rules file change and no allowlist entry; session 2 does those. Each claim is marked VERIFIED (a row, a command or a
count shown here checked it) or ASSUMED (read and not run).

## The verdict first

| Check | Result |
|---|---|
| The change | 7 files, +1,064 / −2 (`git diff --shortstat ddd8b014..HEAD`), under BUILD_RULES §2's review threshold (10 files or 1,500 lines). VERIFIED |
| `form.js` | Two lines: the word `export` on `searchedUrlsOf` and on `publishedDayOf` (ruling R1), shown below. Their bodies, every other line of `form.js`, and `formPrompt.js`, `formRoute.js`, `formSchema.js`, `formWords.js` and `formPrompt.pin.test.js` are byte for byte main's at every commit. VERIFIED |
| The prompt pin | `formPrompt.pin.test.js`, unchanged, run at `767816d0` and at `0759de4f`: 75 of 75 pass. `form.js` has one blob (`3124dd02`) at every commit of the branch, so the pin's inputs are the same at each. VERIFIED |
| Same counts on the branch as on main (R1) | All six saved sittings replayed on main and on the branch, no model call and no search: **304 of 304 stored forms are the same** once the server-minted ids are numbered in order. form-a4 gives the same counts on both (38 plans, 4 not finished, 22 with no choice). The branch replay ran at `638d49a6`. The later commits change only test files, the measurement script and this record, and the replay loads none of them. VERIFIED |
| Measurement one: the saved forms | 304 forms, 156 plans. Entries a plan starts with: fewest 1, middle 1, most 4. Plans with a map peer: 0. VERIFIED |
| Measurement two: the replay under the branch's code | 304 forms, 155 plans. Entries: fewest 1, middle 2, most 4. Plans with a map peer: 24. Connection file revision 1.1. VERIFIED |
| The fixed lines | All seven as the founder approved them. None failed a word check, so none changed. VERIFIED |
| Tests | 2 new files, 44 rows. VERIFIED |
| Mutation battery | 32 planted bugs on `0759de4f`, one at a time, the file restored byte for byte after each: 32 of 32 killed. VERIFIED |
| Full suite (Linux, WSL) | At `0759de4f`, 1:34 to 1:41 PM: **exit 0, Test Files 1818 passed, 16 skipped (1834); Tests 45,991 passed, 231 skipped (46,222)**. The first run, at `767816d0`, failed 2 files: a census caught the measurement script reading the peer map (fixed in `0759de4f`), and a Film Room row timed out (below). VERIFIED |
| `vite build` | Main and `0759de4f` built in one Linux tree: 129 files each, every file byte-identical. The control: `0759de4f` with "table-cell" written into a comment of the new `model.js` builds a different bundle that adds `.table-cell{display:table-cell}`, so a CSS rule minted from the new files would have shown. `lint:gate`: exit 0. VERIFIED |

## What was built

| File | What it holds |
|---|---|
| `api/_utils/ideaPlans/model.js` | The record and its pure builder: `planOf`, `planRefusalOf`, `seededKnownOf`, `storyWith`, `stoppedPlanOf`, and the constants (`PLAN_SCHEMA_ID`, `PLAN_FOLLOW_MAX` = 5, `PLAN_STORY_MAX` = 20, the collection names `ideaPlans` and `ideaPlanIndex`, the refusal lines by code). It reads no clock, store or network. |
| `api/_utils/ideaPlans/words.js` | The fixed lines and the date rule (`planDateWordsOf`, through huddle/spoken.js `spokenDateOf`). |
| `api/_utils/ideaPlans/model.test.js` | 34 rows: every route and end state, the record whole, purity, the frozen research, what we know, the story and the stop. |
| `api/_utils/ideaPlans/words.test.js` | 10 rows: the lines word for word, the date rule, and the three word checks. |
| `scripts/experiments/plan-file/measure.mjs` | The measurement (count and compare). |
| `api/_utils/sharedResearch/form.js` | The two `export` words. |

The `form.js` diff, whole (`git diff -U1 ddd8b014 HEAD -- api/_utils/sharedResearch/form.js`):

```diff
@@ -525,3 +525,3 @@ function validatedOf(findings, ctx) {
 /** The searches this session ran: url → the item's publication date (null when undated). This step's items included. */
-function searchedUrlsOf(session, items) {
+export function searchedUrlsOf(session, items) {
   const urls = new Map();
@@ -538,3 +538,3 @@ const isSearchFinding = (f, urls) => Boolean(f) && f.status === 'verified' && f.
 /** Its publication date (YYYY-MM-DD): the item's own date, else the finding's asOf; null when it has none. */
-const publishedDayOf = (f, urls) => {
+export const publishedDayOf = (f, urls) => {
   const d = urls.get(f?.source?.url) ?? f?.asOf ?? null;
```

`isSearchFinding` stays private, as the ruling says: the form already admitted the peer.

## The record as built

`ideaPlans/{planId}`, schema `fantasytrades.plan/1`. It is section 3 of the Phase 0 report with the names of ruling R3.

| Part | Fields | From |
|---|---|---|
| Identity | `schema`, `planId`, `userId`, `rev` (1), `createdAt`, `updatedAt`, `source { sessionId, researchWorkId }` | `planId` is the form session's id. `userId` is the argument the route will pass from the signed-in request; the builder throws if the session or its record belongs to anyone else. |
| Status | `status` (`following`), `ended` (null) | A stop sets `ended { at, by: 'player', reason: 'player_stopped' }`. |
| The choice | `choice { symbol, name, by, fromContext, option: 'follow', at }` | The form's choice; `at` is the save's time. |
| The research | `research` | `formViewOf(form)`, deep-copied once. The model's route line is not in it. |
| What we know | `known [ … ]` | Below. |
| Next check | `nextCheck { date, rule, what, earningsSymbol }` | The form's next check. |
| Health | `health { state: 'not_checked', at: null, reason: null }` | |
| Story | `story [ { at, day, code, text } ]`, `wordsVersion` (1) | The first line at the save. `day` is the US Eastern day of `at`, the form's own day rule. |
| Reserved, null by name | `reviewDate`, `marketFacts`, `marketFactsAt`, `storyType`, `horizon`, `marks`, `setup`, `sizing`, `bookIdeaId` | A row checks each is present and null. |

**What we know.** The entries come in the form's order, each with `addedAt` = the save's time:
- **The fact:** `{ kind: 'fact', symbol, text, source { from: 'form', url, publishedDate, findingId } }`.
- **A map peer:** `{ kind: 'peer', symbol, relation, text, quote, source { from: 'map', url, publishedDate, linkId } }`. `text` is the map's sentence and `quote` its exact quote.
- **A research peer:** `{ kind: 'peer', symbol, relation, text, source { from: 'form', url, publishedDate, findingId } }`. `text` is the form's line for it (`why`).

The rules for entries:
- No entry is added without a link and a published date.
- A research peer's finding must be one of the research record's current findings, the same set the route's match check reads (`shared-research.js:1289`).
- Its date is `publishedDayOf(finding, searchedUrlsOf(session, []))`. One row proves that the builder's date equals the helpers' date for the same session and finding, and that it is the search item's date, not the finding's `asOf`.
- A peer that the map and the research both sourced is one entry, the map's. The research's line for it stays in the frozen research.

**Purity.** The same inputs give the same plan, and the inputs are not changed. Fake clocks set to 2030 and 2031 change nothing (a row). The builder takes `{ session, record, userId, nowIso }`. It answers `{ ok: true, plan }` or `{ ok: false, code }` with `plan_no_choice` or `plan_not_finished`, checking the choice first.

**The stop** (`stoppedPlanOf`) is pure too, ready for session 2's request:
- It ends the plan, adds one story line and raises `rev` by one.
- An ended plan comes back as the same object (ruling R7).
- The story keeps its first line and the newest 19 (ruling R2).

## The fixed lines (ruling R8)

All seven are as the founder approved them, and none changed:

| Line | Words |
|---|---|
| The story's first line | You started following Deere & Company (DE). Its next check is Wednesday, December 23. |
| The story's line at a stop | You stopped following Deere & Company (DE). Its research stays here to read. |
| `plan_not_finished` | This research is missing one of its parts, so it cannot be followed. |
| `plan_no_choice` | No stock was chosen in this research, so there is nothing to follow. |
| `plan_limit` | You are following 5 plans, the most at one time. Stop following one of them to follow this one. |
| `plan_stale` | This plan changed in another tab or on another device. Here it is as it is now: please try again. |
| `plan_not_found` | That plan could not be found. |

The year rule: "Thursday, January 7, 2027" when the plan started in 2026, with no year inside the start's year.

Each line, both year forms included, passes three checks (VERIFIED by `words.test.js`):
- the form's honesty rules (`wordsFailOf`);
- the form's relative-date rule (`FORM_RELATIVE_DATE`);
- the server copy's banned list. The test reads that list from `copy.guard.test.js` itself, so there is no second copy of it.

The five refusal lines go into `copy.js` in session 2, where the copy guard reads them again.

## The measurement (build prompt section 4; rulings R1 and R10)

**What it reads.** `measure.mjs` reads `records/*.json` of six named run folders, and from each record only its `type` and `stored` (the form session and its research record). Ruling R1 made the record a builder input.
- It never opens a key, blind, marks or cases file.
- No directions pack or directions folder was read.

**The replay.** The replay harness (`formReplay.run.mjs`) sends each saved request again with the saved replies, in dry mode, at $0. Settings: reading `as-saved`, ifRight `gains`, the saved market snapshot.
- The harness loads each sitting's committed cases file through its pinned hash, as it always does, to send the sentences.
- At the end it writes its own blind packet into the scratch output folder.
- I opened neither.

**The six sittings** (task 1.6's set, the Phase 0 report's Q3) are form-a4, form-a4-fresh3, form-a4-fresh4 and form-a4-fresh5 (saved in worktree sweet-heisenberg-6e1795), and form-research-4w and form-research-5w (worktree wonderful-dhawan-f88559). Each is `run-20261212`.

**The replays ran at these times (US Central):**
- on main: 12:57 to 1:01 PM;
- on the branch at `638d49a6`, a clean tree, into a fresh folder: 1:13 to 1:15 PM.

The second main run of form-a4 found its folder already filled and skipped every form, so the baseline is the first run, whose 64 forms each ran their steps (0 forms with no step). After that the runner refused any folder that already exists.

**The clock** (the founder's rule 1):
- A replay sets the clock to each saved request's own time, so the route's "today" (US Eastern) is the sitting's own day: 12 Dec 2026 for the four game-list sittings and 13 Dec 2026 for 4w and 5w, which ran just after midnight Eastern.
- The forms finished between 12:20 PM and 11:51 PM US Central on 12 Dec.
- Each plan is built at its own form's finish time (`form.updatedAt`).

**The peer map the branch holds:** connection file revision **1.1** (revised 2026-12-10, as of 2026-11-20, SHA-256 `67dbca5b…`) and the major-customers file, revision 1.1. A scratch script outside the repo printed these from `peerMapData.js` beside each count. `measure.mjs` itself may not read the map: the census of who reads it allows the route's reader alone. Pull request 1185 (revision 1.3) was not merged during the count, and the branch was not updated from main.
- Six links of the whole map are past their date at that clock, and the same six on 16 Dec.
- None of them is a peer of any replayed form. Every one of the 34 map peers on these forms expires on 2027-01-08 or later.
- So between 12 and 16 Dec the clock moves no map-peer count here.

### The two counts, apart

| | Measurement one: the saved forms | Measurement two: the replay under the branch's code |
|---|---|---|
| Forms | 304 | 304 |
| Plans started (complete forms) | 156 | 155 |
| Refused `plan_not_finished` | 10 | 10 |
| Refused `plan_no_choice` | 138 | 139 (5w B5-r2's stopped replay is the one more, below) |
| Entries a plan starts with: fewest, middle, most | 1, 1, 4 | 1, 2, 4 |
| Plans with 1, 2, 3, 4 entries | 88, 49, 16, 3 | 74, 54, 13, 14 |
| Plans with at least one map peer | 0 | 24 |
| Entries by kind | fact 156, research peer 90 | fact 155, research peer 88, map peer 34 |
| Research peers on the plans' forms (dated or not) | 159 | 147 (the map's peers take their places under the form's cap of three, `FORM_PEERS_MAX`) |
| Map peers due for re-check | 0 | 0 |
| Sessions where one link carries two different dates | 0 | 0 |

The last row answers a question the review asked. `searchedUrlsOf` keeps a link's latest date, so the builder, which reads the final session, could disagree with the form, which read the session as it stood at that step. No saved or replayed session has a link with two different dates, so the two never disagree here.

Measurement two is a product estimate only. It re-reads no exam bar, and the saved pages stand.

### Forms whose end state changes under the branch's code (the founder's rule 2), by sitting

Saved form against branch replay, form by form. The end-state classes are complete, incomplete with a chosen stock, waiting at the choice, blocked, and incomplete with no choice.

| Sitting | End-state changes | Forms |
|---|---|---|
| form-a4 | 0 | |
| form-a4-fresh3 | 0 | |
| form-a4-fresh4 | 0 | |
| form-a4-fresh5 | 2 | B5-r1, B5-r2 (buyer trap): blocked, no listed company → stopped replay |
| form-research-4w | 1 | B1-r2 (buyer trap): no candidate → stopped replay |
| form-research-5w | 2 | B5-r1 (buyer trap): blocked → stopped replay; B5-r2 (buyer trap): **complete (KMI) → stopped replay** |

- **All five are replays that stopped, not effects of the plan's code.** At step 2, main's code since the sitting asks for a search the saved run never made, or for another query. The replay has no reply to give, so the form stays mid-run.
- Main's replay stops at the same five forms, and the branch's stored forms equal main's for all 304.
- So the plan count's 156 → 155 is 5w B5-r2 alone, a replay limit rather than a product change.
- One more form, 4w B6-r1, replays with 3 request bodies that differ from the saved ones, and its end state does not change.

**Map-peer changes, apart** (no map peer on any saved form; the peers on the replayed form):

| Sitting | Forms |
|---|---|
| form-a4 | B2-r1, B2-r2, S4-r1, S4-r2: MSFT. T2-r1, T2-r2: AAPL |
| form-a4-fresh3 | B6-r1, B6-r2: AAPL |
| form-a4-fresh4 | B6-r2, B8-r1, B8-r2: QCOM. S8-r1, S8-r2: MSFT, AAPL, GOOGL |
| form-a4-fresh5 | B3-r1, B3-r2: WMT |
| form-research-4w | B6-r1, B6-r2, B8-r1, B8-r2: QCOM. S8-r1: AAPL, MSFT, SONY. S8-r2: AAPL, GOOGL, MSFT |
| form-research-5w | B3-r1, B3-r2: WMT. S5-r1, S5-r2: CRWV, CEG |

That is 25 forms. 24 of them are complete, and so start plans with a map peer.

## The mutation battery

32 planted bugs, each applied alone to `model.js` or `words.js` at `0759de4f`, then the plan's two test files run, then the file restored and its SHA-256 checked. A mutant counts only when vitest ran and a row failed, not when the file failed to load. 32 of 32 were killed.

The first battery, on `6f1bb651` with the US Eastern day row added, left one alive: the session's owner check removed (the record's owner check caught the same case first). A row for another player's session with the caller's own record now kills it.

The bugs:
- **The research:** copied without `formViewOf`; aliased rather than copied.
- **A research peer:** dated from `asOf` rather than from the helpers; with no date; with no link; read from superseded findings.
- **A map peer:** with no date; with no link; its text taken from the quote rather than the map's sentence.
- **The fact:** with no link; with no date.
- **The refusals:** the order reversed; complete not required; the next check date not required.
- **The story:** keeping the newest 20; the day in UTC; the year always added; the year never added; the started line with "on" before the weekday.
- **The owner checks:** the session's removed; the record's removed.
- **The record:** a reserved field missing; health not `not_checked`; `fromContext` dropped; `rev` starting at 0; the rule dropped from the next check; the option not `follow`.
- **The stop:** changing an ended plan; keeping the revision.
- **The limit:** 4.
- **The lines:** the not-finished line reworded.

## The full suite

The suite ran in a private worktree of `~/pd-ci` in WSL:
- CI's Node 20.20.2, `TZ=UTC`, 8 workers, under the shared suite lock;
- `node_modules` linked from an install whose lockfile matches the branch's (`6d012970…`).

**The first run** (`767816d0`, 1:22 to 1:29 PM) exited 1 with 2 files failed:
- `api/_utils/sharedResearch/peerMap.test.js`, two rows of "who reads the map". `measure.mjs` imported
  `peerMapData.js` to print the connection file's revision, and that census allows the route's reader alone.
  - The import was removed in `0759de4f`. A scratch script outside the repo now prints the revision.
  - The six count and compare results came out the same before and after.
- `api/_utils/filmTape/writeTapeDay.test.js` "every number in the document carries exactly one of the four classes":
  "Test timed out in 5000ms" at 6,498 ms. In the second run the same row passed in 1,466 ms. This branch touches no
  Film Room file.

**The second run** (`0759de4f`, 1:34 to 1:41 PM) exited 0. Every row of the plan's two files, `peerMap.test.js`
and the pin passed.

## Notes for the stages that follow

- **2.2 and 3.1:**
  - A map entry carries no mark that its link is due for re-check. The frozen research has `dueForRecheck` and `expiresOn` for each map peer, matched by `linkId`. I kept the entry shape as the record was accepted; whether an entry should carry the mark is a question for the next task that reads it.
  - `nextCheck` is copied to the top, so plans that are due can be found without opening the research.
  - The wrong-if's check, value and level stay in `research.fields.wrongIf`.
- **Session 2:**
  - `PLAN_REFUSAL_LINES` holds the five lines by code, for `copy.js`.
  - `stoppedPlanOf` is the stop's record change.
  - The builder throws on a session or record that is not the caller's, so the store's owner read must come first. A missing or foreign session answers `session_not_found`, as the store's reads do today (`api/_utils/sharedResearch/store.js:144`).
  - The allowlist entries and the rules block are session 2's. **Session 2's allowlist change is a change to the file that guards every store**, and its report will say so.
- **Stage 4:**
  - Only a complete form can be followed.
  - The 10 forms with a chosen stock that ended incomplete (8 for the fact: 7 with no publication date, 1 about another company; 2 for the next check) are carried to the form's next task, as ruled.

## Left alone

- No route, request, copy code, allowlist entry or rules file. The switch `SHARED_RESEARCH_FORM_MODE` stays `'off'` (src/config/sharedResearchFlags.js:165).
- No client file.
- The two things found outside the task are placed elsewhere by the plan thread:
  - the session document's model line that its owner can read goes to task 2.4's Phase 0;
  - finished forms that stay open go to the form's screen (stage 4).
- `claude/directions-sitting` and `claude/peer-map-connections-rev-1-3` were not touched. This branch shares no file with either.
