# Phase 0 — the Film Room section and its BaggerBomb tab (read-only discovery)

**Date:** 3 Dec 2026 · **Prompt:** `docs/design/20261203_DISCOVERY_PROMPT_FILM_ROOM_SECTION_BAGGERBOMB_TAB.md` (committed verbatim on this branch) · **Design of record:** `docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html` ("Film Room Colour Back", committed byte for byte; SHA-256 `ccb2127d…4a4c`) · **Branch:** `claude/film-room-section-phase0`, cut from `origin/main` at `87820c0e` · **Model:** Opus 5.5

## Deviations — read first

**The census was run against production twice, by mistake.** Rule 4 of the prompt says it must not be. Both runs were reads; nothing was written.

| | Run 1 | Run 2 |
|---|---|---|
| When (ET, 3 Dec 2026) | about 1:06 PM | about 1:07–1:08 PM |
| Command | `node scripts/census-film-room-section.mjs --help 2>&1 \| head -3`, typed to see the usage line | `node scripts/census-film-room-section.mjs`, with no arguments |
| Why it read production | The argument parser it borrowed from the B1 census (`scripts/census-film-room-b1.mjs:424-428`) ignores an unknown argument, so `--help` ran the census. | This run was meant to happen in a copy of the code with no credential, to prove the fix. The setup step failed (a `mklink` error), and the shell chain went on in the worktree, where the credential lookup reaches the primary checkout's `.env.local`. |
| What it read | One `collectionGroup('tape').get()`: every tape document once | The same |
| What was printed | Three lines: the gate line, the document count, the header. The rest was cut off by the pipe. | The whole census output |

- **Nothing was written.** The write-grep gate passed before each run. The script holds no write call. No `--json` file was made.
- **No secret was printed.** The service account came from `.env.local` through the script's lookup, and its value was never printed.
- **No id was printed.** The output is counts only: no uid, email or battle id; owners appear only as "owner #N" labels. I checked the printed text.
- **The output is not used anywhere in this report.** No number from either run appears here, and none shaped a finding or a recommendation. The census table below is empty, for your own run. The output does sit in the session's transcript. Whether to record it is your decision (the PR asks).
- **The fix:** commit `3d72e65f`. The census now takes no argument, or `--json <path>`. Anything else, `--help` included, prints the usage line and stops before any credential is read. A test row pins this, and so does a row pinning the order inside `main()`; two mutants check both.
- **The process fix:** after run 2 the script was never executed again, in any form. Every later check runs only vitest on the test file.
- The same parser hazard is still in the B1 census. It is listed under "Found outside the task".

## Preamble

- `git fetch origin` ran first. The branch was cut from `origin/main` at `87820c0e`, and the tree was clean. `docs/BUILD_RULES.md` was read first.
- **Read-only.** No app code, flag, rule or index was changed. No model call and no EODHD call were made. The only Firestore access was the two accidental reads above.
- **Commits on the branch:**
  - the census and its test;
  - the census's two added counts (the scoring stamp; whole points);
  - the argument fix;
  - the prompt and the mock-up;
  - this report;
  - the review's fixes to the census and its test (three commits);
  - the review record, and this report's amendments.
- **The fence (BUILD_RULES §1).**
  - No fenced file was edited, and the census calls no fenced function.
  - The census imports `api/_utils/filmTape/tapeSize.js`. That file loads `tapeAssemble.js`, which imports `flattenPortfolioServer` from the fenced `api/_utils/agentScoring.js`. The function is loaded, not called.
- **How the code was read.** This session and three read-only subagents read it. Every subagent report quotes the lines it cites, and I re-read the lines that carry a finding.
  - **VERIFIED** means the cited line was read.
  - **INFERRED** means the claim follows from what was read but was not seen directly.
- **Review.** The branch passes the BUILD_RULES §2 threshold (1,500 lines, counting the verbatim prompt and mock-up), so the census code had the multi-lens adversarial review. It is recorded in `docs/audits/20261203_PHASE0_FILM_ROOM_SECTION_REVIEW.md`.
  - Three lenses: the counting rules, read-only safety and output, and test integrity. Each lens's findings went to its own refuter.
  - **It changed this report.** C2 was wrong for stamped battles. There, the score at a swap is taken after the tick's swaps, not before the decision. FQ-13 is new.
  - **It changed the census.** It now reads only the swap's own tick, never an earlier check. Everything that reads a score is split by scoring stamp. Each cell keeps FQ-2's partial kinds apart. `--json` writes only a new file.
  - **It changed the tests.** The first 31 rows let 30 of the reviewer's mutants through. There are now 48 rows, and all 56 planted defects are caught.

## Verdict

| Question | Verdict |
|---|---|
| Can the BaggerBomb tab be made from today's tape? | **Mostly.** A swap's maker, its result against holding, its time of day and the tempo are all on the tape. So is its score at that moment on a legacy battle. **Missing:** the leans in force, any date a setting changed, and, on a battle stamped with the measured stock model, the score from before the swap (C2, FQ-13). |
| Can the nav show "Film Room" to a named list? | **Not without new work.** No nav entry today is decided per player. Today's allowlist answer needs a battle id, and the nav has none. |
| Should the phone read the tapes? | **No.** A phone cannot search tapes across battles. It would read 20–180 documents for 10–30 games. Recommended instead: a view the server builds on request, from one search that already exists in the code. |
| Does the first build need a new store? | **No**, if it uses that on-request view, the device's seen mark, and a tempo-only divider. |
| What will the trader game change? | **The tab's unit.** Trader v1 sells to cash instead of swapping, so an exit has no bought side to compare. No trader v1 spec exists yet. Part I reads its rulings. |
| Is the census ready for you to run? | **Yes.** It has 48 test rows, all passing. All 56 planted defects are caught, each by a named row and judged by vitest's exit code. Both lint configs pass, and it adds no CSS. It was reviewed and refuted on three lenses. (See the Deviations above.) |

## 1. In plain terms

**Ready.** Every BaggerBomb game already writes a "tape": one record per trading day. The tab can be built from it.

- For each swap, the tape says who made it (the agent itself, or the stall rule) and the score of both sides at that moment. On a battle stamped with the measured stock model, the score is taken just after the swap instead (see 5 below).
- A replay on the tape says whether the swap beat simply holding the stock it sold, in points, by that day's close.
- The tape also records the time of the swap and the tempo the agent ran at.
- The bars, their numbers ("Bar 2") and lines like "First 10: beat holding 3" can be counted from the swaps each time. Nothing new needs saving.
- The game page, the full tape behind its door, and the link into the Forge all exist.

**Missing:**

1. **A way to list one player's tapes cheaply.** The phone can only fetch them battle by battle. A small server view, built from a search the code already runs, fixes this without a new database record.
2. **A per-player switch on the nav.** Today's allowlist check needs a battle to ask about.
3. **Leans.** The tape does not record which leans were on. In BaggerBomb games a lean may not even be in force: those games run on a copy of the agent with the BaggerBomb slot's archetype, and a lean from another archetype is dropped.
4. **The date of a setting's change.** It is not recorded. The tempo can't change during a game at all, so a change only shows from one game to the next.
5. **The score before the swap, on a stamped battle.** On a battle stamped with the measured stock model, the tape's score for the swap's tick is taken after the tick's swaps. Whether the game was "close" when the agent swapped can then be read only on legacy battles, until the tape records the earlier score (FQ-13).

**The one thing most likely to change the design: the trader game.** Its rulings say a stop or target exit sells to cash, and a new stock is bought later, if at all. The tab's unit is "a swap that beat holding". Such an exit has no bought stock, so there is nothing on the other side to compare. That unit needs a ruling before trader v1 battles reach the tab.

For the first build, the nearest change is smaller. The divider and the "Changed · Dec 1" line can be dated honestly only as "first game played at Measured". Leans should wait.

## 2. Parts A to J

### Part A — the section's place in the app

*The section needs a new screen, a per-player switch that today's code can't answer from the nav, and one new "back" origin.*

**A1. The nav.**

How it works today:
- Both navs build their items once, at import:
  - phone: `src/components/Navigation/BottomNav.jsx:8-21`, with News at `:10` (`screen: 'fantasytimes'`);
  - desktop: `DesktopSidebar.jsx:12-27`, with News at `:14`.
  
  VERIFIED.
- A tap calls `setScreen(item.screen)`. Phone: `BottomNav.jsx:51-52`. Desktop: `DesktopSidebar.jsx:164-165`, which also closes the Forge. VERIFIED.
- The phone nav gets only `screen`, `setScreen`, `setShowForge` and `showForge` (`App.jsx:12743-12748`). It has no uid. VERIFIED.
- The only conditional slot is global, not per player. The League/BaggerBomb slot follows `LEAGUE_HIDE_ENABLED` and `TOURNAMENT_TAB_ENABLED` (`BottomNav.jsx:14-18`, `DesktopSidebar.jsx:18-22`). VERIFIED.
- The desktop unread badge is tied to the `'news'` id (`DesktopSidebar.jsx:97`, `:259`). Swapping the slot moves or drops it. VERIFIED.

**The precedent, Explore (PR #1137), did not gate the nav.**
- It changed one value: `EXPLORE_MODE` from 'off' to 'allowlist' (`src/config/exploreFlags.js:49`). VERIFIED.
- Its own note says the nav still reads "Search" (`exploreFlags.js:29`), and a test pins that (`explore.page.jsdom.test.jsx:185`). VERIFIED.
- The nav's label changes only at 'on', for everyone (`BottomNav.jsx:130`, `DesktopSidebar.jsx:251`). VERIFIED.
- Explore decides "allowed" from a research read that succeeds (`ExploreRuntime.jsx:139`, `SearchDiscover.jsx:50`). It does not use a verdict. VERIFIED.

**The allowlist lives only on the server.**
- It is the environment variable `COCKPIT_ALLOWLIST_UIDS` (`api/_utils/callRecords/allowlist.js:28`, `:47-49`), checked by `isCockpitOwnerAllowlisted` (`mode.js:73-76`). VERIFIED.
- The Film Room asks for it through `readFilmRoomVerdict` (`src/utils/filmRoomGate.js:128`), which calls `/api/agent/cockpit-status?battleId=` (`:33`, `:92`).
- That endpoint returns 400 without a battle id (`api/agent/cockpit-status.js:91`) and 403 to anyone but the battle's owner (`:108`). It answers `allowlisted` for the battle's owner (`:114`). VERIFIED.

**What it takes.** Three things:
1. A switch in its own module, because the navs are entry-chunk code (`exploreFlags.js:5-8`).
2. A verdict passed into both navs as a prop.
3. A source for that verdict with no battle.

There are two sources:
- **(a)** The closest precedent, `useHubResearchAdmission.js:9-17`. It asks with a battle the hub already holds, and falls back on that owner's cached answer (`:70`, `cachedFilmRoomVerdict(null, { ownerId })`, `filmRoomGate.js:114`). VERIFIED. A player whose hub has loaded no battle would see News.
- **(b)** A small server change: let the endpoint answer "am I on the list?" for the caller alone. INFERRED. It reveals nothing but the caller's own status. See FQ-8.

**A2. The router and its callers.**
- `App.jsx:9734-9757` renders `FilmRoomRoute` only when `screen === 'filmRoom' && currentBattle`. VERIFIED.
- With no battle, `screen === 'filmRoom'` falls through to `return null` (`App.jsx:10297`): a blank page with the nav still drawn. VERIFIED.
- So the section's home needs a screen of its own (e.g. `'filmRoomSection'`). INFERRED.

| Caller | Where | Opens once the section exists |
|---|---|---|
| In-battle banner (origin 'battle') | `App.jsx:9715` → `AgentBattleScreen.jsx:3837` | That game's page (unchanged) |
| Battle History (origin 'battleHistory') | `App.jsx:10019` → `BattleHistoryScreen.jsx:328` | That game's page |
| Hub on the dashboard (origin 'dashboard') | `App.jsx:8844` → `useHubReaders.js:210` (Games, History, phone tabs, "review") | That game's page |
| BaggerBomb page (screen 'league'; live only if `LEAGUE_HIDE_ENABLED`, which is `false`, `featureFlags.js:152`) | `BaggerBombPage.jsx:161/201/218`, rendered at `App.jsx:10223` | That game's page. Its 'league' origin is unknown to the back mapping today |
| Legacy dashboard Review station | `CommandDashboard.jsx:339`, `:650`; `CommandDashboardDesktop.jsx:246`, `:385` | That game's page |
| Event `ft-open-battle-review` (Forge IdeaPanel; a recurrence in another battle) | `App.jsx:2611-2619`; `IdeaPanel.jsx:231`; `FilmRoomScreenV2.jsx:459` | That game's page, at the moment |
| **New:** the nav's Film Room entry | — | The section's home |
| **New:** the section's strip and track tiles | — | That game's page; a tile opens at its pin (`openAt` exists, `App.jsx:2611-2619`) |

All locations VERIFIED. The "opens" column is a recommendation.

**A3. The back label.**
- `filmRoomBack.js:17` knows three origins: battle, battleHistory and dashboard. Anything else is 'unknown' and goes to the dashboard (`:23-26`).
- The labels are in `filmRoomCopy.js:32`.

VERIFIED.

A game page opened from the section needs:
- a fourth origin (e.g. 'filmRoomSection') and its label, "Film Room";
- App's origin record (`App.jsx:5172`) to keep the section as the place to return to.

The tests that pin today's list: `filmRoomBack.test.js:17-22`, `:24-28`, `:30-33`, and `:55-68`, which counts exactly two App handlers. VERIFIED. They all need rows.

**A4. The switch.**

The proposal is INFERRED, following `FILM_ROOM_FLOW_MODE` (`featureFlags.js:3678`, values `:3681`):
- `FILM_ROOM_SECTION_MODE`, values `'off' | 'allowlist' | 'on'`, in its own module (e.g. `src/config/filmRoomSectionFlags.js`);
- a reader that maps unknown values to 'off', like `resolveFilmRoomFlowMode` (`filmRoomGate.js:235-243`).

Tests that would need a row, all VERIFIED:
- **A new pin file** modelled on `filmRoomFlowFlags.test.js`:
  - `:31-34`, the value;
  - `:36-41`, the frozen values;
  - `:43-58`, the literal and Pinned-by;
  - `:60-63`, no `_ENABLED` twin.
- **`flagPinGuard.test.js` needs no row.** It scans only `_ENABLED = true|false` (`:535`). Its "intentionally ABSENT" notes are optional, and FLOW and DEBRIEF have none.
- **The nav tests:**
  - the exact label arrays that include 'News': `leagueHide.nav.jsdom.test.jsx:70`, `:95`, `:104`;
  - the navs mounted with only `screen` and `setScreen`: `explore.page.jsdom.test.jsx:82-86`, `:119-124`, `:185`;
  - the League slot's lines: `leagueHide.app.source.test.js:120-121`;
  - no shared-research import in the navs: `explore.guard.test.js:213`.
- **The hub mount guard** (`commandCenterHub.mount.guard.test.js:633-661`), only if the hub reads the new module.
- **The hub's prop keys**, only if they change: `App.activeBattlesPoll.hub.jsdom.test.jsx:268-270`.
- **No census lists every `FILM_ROOM_*` flag.**

### Part B — listing a player's games

*The app can list a player's finished battles cheaply, but not their tapes: those are fetched one battle-day at a time, and only the server can search them.*

**B1. The query.**
- `src/services/completedAgentBattles.js:26-31` reads collection `agentBattles` with `ownerId ==`, `status == 'completed'`, `orderBy('completedAt','desc')` and `limit(max)`. It then drops training clones (`:36`). VERIFIED.
- The limit runs before that filter (`:13-15`). VERIFIED.
- Index: `firestore.indexes.json:266-280`. Rule: owner read, `firestore.rules:506-508`. VERIFIED.

Gaps:
- A BaggerBomb game is one without a `groupId` (`src/utils/commandCenterLiveBattles.js:45-51`). VERIFIED.
- No index filters on that. So "the last 10 BaggerBomb games" today comes from a 10-row window with the league rows removed (`baggerBombPageModel.js:24`, `:30-35`), and can hold fewer than 10. VERIFIED.

**B2. Which battles have a tape.** The tape writer covers tiered battles only (`api/_utils/filmTape/writeTapeDay.js:48`):
- gameMode `'baggerbomb_agent'`, or no mode (`src/constants/agentGameModes.js:36`, `:42`, `:81-82`). VERIFIED.
- That includes casual BaggerBomb games against the CPU and the casual clone's games. INFERRED from `commandCenterLiveBattles.js:48-50`.

Not taped, VERIFIED:
- **Tournament battles** (`flat6`) get a one-per-day stub with status `skipped_mode` (`tapeAssemble.js:1507-1521`, `writeTapeDay.js:89-90`).
- **Battles before the backfill window** have no tape (`docs/audits/20261012_BUILD_FILM_ROOM_B1.md:322`).
- **A day the nightly pass missed** is listed only in that run's `notReached` (`closePass.js:217-219`).

What a reader sees, VERIFIED:
- **A missing tape comes back as `permission-denied`, not "not found"** (`firestore.rules:574-576`), and is mapped to `missing` (`filmRoomData.js:22-24`, `:33`, `:48`).
- **v2's no-tape page** reads "No tape for this day" (`FilmRoomScreenV2.jsx:515-523`; copy at `filmRoomCopy.js:48-51`).
- **The stub page** reads "This battle mode is not taped." (`filmRoomCopy.js:55`).
- **A battle that isn't tiered** opens the legacy screen (`FilmRoomRoute.jsx:62`, `:73`).

**B3. The cost of phone reads.**

The facts behind the estimate, VERIFIED:
- **One tape per battle-day.** The path is `agentBattles/{id}/tape/{etDate}` (`src/constants/filmTape.js:15-16`).
- **There is no collection-group rule for tapes**, so a phone cannot search them across battles (`firestore.rules:574-580`).
- **A tape may reach Firestore's 1,048,576-byte limit** (`tapeSize.js:29`). Its soft budget is 950,000 (`:31`), and a tape whose core is still over that is written anyway (`:86`).
- **Measured in production:** the 18 refreshed tapes were 9,929–114,229 bytes (`docs/audits/20261012_BUILD_FILM_ROOM_B1.md:337`).

| Games | Battle docs + tape days, one-day games | Five-day games | Tape bytes at the measured range | At the 1,048,576 cap |
|---|---|---|---|---|
| 10 | 10 + 10 = **20 reads** | 10 + 50 = **60 reads** | 0.10–1.14 MB (one-day) | 10.5 MB (one-day); 52 MB (five-day) |
| 30 | 30 + 30 = **60 reads** | 30 + 150 = **180 reads** | 0.30–3.43 MB (one-day) | 31.5 MB (one-day); 157 MB (five-day) |

Battle documents come on top. A fixture measured one 3-day battle document at 18% of 1 MiB, rising to 38–49% with everything stamped (`docs/audits/20260908_PHASE_B_TICK_STAMPS_PHASE0_DISCOVERY.md:29`). INFERRED: real ones are 0.2–0.5 MB each, and a phone downloads them whole.

**B4. A server-built view.** There are two precedents, both VERIFIED:

- **The book view** (Practice Field):
  - It is built on each request by `GET /api/practice-field/book` (`api/practice-field/book.js:3`, `:49`), stored nowhere and sent `no-store` (`:38`).
  - The owner comes from the token (`:41-43`).
  - The device keeps the last good view for up to 7 days (`src/components/PracticeField/useIdeaBook.js:16-27`).
- **`debriefs`:**
  - A stored record per battle-day, written once with `create` by a nightly cron after the close pass (`api/_utils/filmRoom/debriefPass.js:190`, `:217`, `:258-261`; `vercel.json:229-230`).
  - It is owner-read (`firestore.rules:594-596`).
  - It has no catch-up for a missed night (`debriefPass.js:9-10`).

A search over one owner's tapes already exists on the server. VERIFIED:
- `api/_utils/filmRoom/cardCounter.js:108-111` runs `db.collectionGroup('tape').where('ownerId','==',uid).where('etDate', …)` with a field mask (`:56`) over a window of up to 400 days (`:62`, `:64`).
- Its index exists: `firestore.indexes.json:676-687`.

**The smallest record** the tab needs, per finished game (INFERRED):

| Part | Fields |
|---|---|
| The game | date(s), result, final scores, scoring stamp |
| Each swap | date and time, tick, maker, both scores at the swap, replay state, `gapPoints`, last hour yes/no, tempo |
| The score lines | the two lines at one point per check |

The census measures this shape on the Sep 23 fixture at **1,873 bytes** (`firestoreValueBytes`, `scripts/census-film-room-section.mjs`, `computeSectionCensus`; a test row pins it). That is about 56 KB for 30 games. (An earlier draft gave 1,724 bytes. That figure left out the dates, the stamp, the tick and the replay state; review L1-9.)

| Way | Who writes, when | Reads per open | New store, rule, index |
|---|---|---|---|
| **On request** (book-view pattern) | Nobody. A `GET` endpoint runs the cardCounter search and builds the record. | One per tape day in the window: about 30 for 30 one-day games, 90 for 30 three-day games. The server also pulls those tapes' masked fields. | None. The index exists. |
| **Stored** (`debriefs` pattern) | A nightly pass, after the candle pass reaches a final status. A replay is filled in by the candle pass and can arrive days late (retries, `CANDLE_SELECTABLE_STATUSES`, `src/constants/filmTape.js:105`). | About 30 per open (one per game), or 1 with a per-owner record | A new record, a rule, a writer, and a backfill for past games |

**Recommendation: on request.** It is always current, needs no backfill and adds no store. It also leaves the counting rules in one place, the same pure module the census uses. Its cost is reads per open; the device can keep the last good view, as the book view does.

### Part C — what a swap carries

*Every fact the tab draws for a swap is on the tape except the leans. The replay answers "beat holding" only by the close of the swap's own day.*

**C1. Who made it.**
- `actions[].mechanism` is set from `EXIT_MECHANISMS` (`src/constants/filmTape.js:84-94`; written at `tapeAssemble.js:545`). VERIFIED.
- `stagnation → 'archetype_rotation'` is the stall rule (`:88`). VERIFIED.
- `haiku_decision → 'agent_decision'` is its own swap. VERIFIED.
- The platform is `platform_risk_manager`, which covers bust avoidance, VWAP failure and the stepped trail, plus `guardrail`. VERIFIED.
- The game plan is `gameplan_meeting`. VERIFIED.
- Anything else is unrecorded. VERIFIED.
- **Do not reuse the screen's `exitMakerOf`.** It folds the stall rule into "platform": `PLATFORM_MECHANISMS` includes `'archetype_rotation'` (`src/screens/filmRoomV2/filmRoomModel.js:468`, read at `:475`). VERIFIED. The census keeps the five makers apart (`MAKER_OF_MECHANISM`), and a test row checks every mechanism value.

**C2. The score at that moment.** *(Amended after the review: the first draft said this held for every battle. It holds for legacy battles only.)*
- **Which check:** the one whose `tickSeq` equals the action's, and no other. Only tick rows carry a `tickSeq`. Evaluation and run rows keep `blankRow`'s null (`tapeAssemble.js:247-250`; `tickRow` `:252-258`; `entryRow` `:278`). VERIFIED.
- Both totals are `checks[].scores.total` and `checks[].scores.opponent` (`tapeAssemble.js:213-219`, `:252-282`). VERIFIED.
- **On a legacy battle,** the check's scores are captured at the tick's `scores_marked` stage, before the risk pass and the decision. The capture at `api/cron/agent-evaluate.js:1580` runs only `if (!correctedStockGame)` (`:1577-1585`). So the score is the one the swap was decided on. VERIFIED.
- **On a battle stamped with the measured stock model,** the check holds the frame of the tick's last corrected commit. That frame comes after the tick's swaps. VERIFIED, in four links:
  - every battle update that touches `scoreState.*` goes to `commitStockFrame` (`agent-evaluate.js:1043-1046`);
  - `commitStockFrame` re-captures the scores after each commit (`:1557-1565`; `onCommitted`, `api/_utils/stockThresholdAdmission.js:221`);
  - each capture replaces the last (`api/_utils/tickCapture/captureContext.js:233`);
  - the suite pins the outcome. On all six swap routes, the tick's `scores.total` equals the battle's final stored score (`api/cron/agent-evaluate.stockThresholds.test.js:205-215`).
- So on a stamped battle, the sold stock's points are already banked, and the bought stock is scored from its fill. The tape holds no score from before the decision. See FQ-13.
- **How many battles are stamped.** Stamping is gated by a runtime control document. Only full-day `baggerbomb_agent` games with an opponent qualify (`src/utils/stockThresholdModel.js:30`), which is exactly this tab's population. The latest report found gives an allowlist of two owners (`docs/audits/BAGGERBOMB_THRESHOLDS_CLEANUP_BUILD_REPORT_20261028.md:40`). INFERRED: today's state needs a Firestore read. The census counts finished games and swaps by stamp.
- **No gap,** and so no Behind/Close/Ahead place, when:
  - the swap is keyed to no tick (a trade-only or receipt-only row, `tapeAssemble.js:539-541`);
  - its tick has no check row;
  - the check is unscored (a stamped frame without a quote: `stockThresholdAdmission.js:171-175`, `tapeAssemble.js:213`);
  - the check has no opponent score: the battle has none (`opponentBasisOf`, `tapeAssemble.js:203`), the tape was written before the opponent was copied, or the read gave none (`opponentReader`, `:225-230`).

  VERIFIED. The census never falls back to an earlier check. An earlier check is a different moment, and the same tick's evaluation row never carries the opponent. It counts each reason (review L1-1, L1-2).

**C3. Beat holding, and by how much** (`api/_utils/filmTape/tapeReplay.js:1-66`). VERIFIED.
- **Unit:** BaggerBomb points.
- **Formula:** `gapPoints = (lockedPoints + bought.atClose) − ghost.atClose` (`:18`, computed at `:110-111`).
  - The **hold path** scores the sold stock from its original entry, as if never sold.
  - The **swap path** is the points banked by the sale plus the bought stock scored from the swap.
  - Both are scored by the fenced scorer, imported.
- **End point compared:** the session close of the swap's own day (`closeAt`, `:338-358`).
- **Precision:** kept to hundredths (`round2`, `:82`). The Film Room shows hundredths (`fmtPoints`, `src/screens/filmRoomV2/filmRoomModel.js:220-226`). The mock-up draws whole points. See FQ-6.

The coverage states use the candle pass's own rule (`api/_utils/filmTape/candlePass.js:235-260`). VERIFIED.
- **Complete:** `gapPoints` set and `missingInputs` empty (`:240`).
- **Partial:** a gap or a leg exists, but something is missing (`:251`). The census splits it three ways, and keeps the two answered kinds apart in every cell:
  - no gap (one leg built, or none of the gap's inputs);
  - a sample of either path missing (the answer itself is unsure);
  - only inputs outside the two paths missing: the market and sector comparables, and the sale's split (the answer stands).
- **Unavailable:**
  - a crypto leg (`replayReason`, `tapeAssemble.js:570`);
  - the candle pass still to come, or closed (`filmTape.js:105`, `:107`);
  - the candle pass skipped, outside its window (`status: 'skipped'`, `tapeAssemble.js:1472`);
  - no replay written;
  - a replay with neither leg.
- **Current:** the candle pass also calls a replay complete only while it is current: built from the inputs the tape holds now, by the current logic (`candlePass.js:244-250`; stale test `:563-576`; `REPLAY_LOGIC_VERSION = 2`, `candleInputs.js:234-240`). VERIFIED. The census applies the candle pass's own test (`replayBuiltFrom`, `replayBuiltFromV1`). It counts stored replays as current, stale or built by the earlier logic, and counts answers from a replay that is not current in every cell (review L1-10).

**C4. The last hour.**
- The swap's `at` falls within 60 minutes before the close by the market calendar (`sessionFor`, `api/_utils/filmTape/tapeTime.js:30`).
- A half day closes at 1:00 PM. Example: 27 Nov 2026, pinned by a census test row.

VERIFIED.

**C5. The tempo.**
- From the tape's tags, in two parts (`api/_utils/filmTape/tapeTags.js:222-239`):
  - `tags.inputs.tempoDesired`, one per battle;
  - `tags.inputs.perCheck[]`, with `tempoMultiplier` per check (`:228`).
- Its basis is one of `tick_controls`, `battle_frozen` or `archetype_default` (`:100`).
- When the tags are unavailable, the tempo is unknown. The Sep 23 fixture is such a tape (`src/screens/filmRoomV2/__fixtures__/sep23.tape.json:225-226`). Its `tags.inputs` holds only `archetypeCodeId`: the tagger ran but could not tag (`tapeTags.js:451-455`).
- The census tells "tags not recorded" (no tags section) apart from "tags unavailable" (the tagger could not tag, or threw; review L1-7).

VERIFIED.

**C6. The leans.**
- **Not on the tape.** A search of `api/_utils/filmTape/` outside tests finds no `standingLean`. VERIFIED.
- **Recorded with the battle.** `agentContext.standingLeans` (entries `{adjustmentId, version, equippedAt}`) is frozen at creation (`api/_utils/agentBattleService.js:239`; `api/_utils/leanRevalidation.js:305-318`). VERIFIED.
- **Recorded on each tick**, as ids, versions and text hashes (`api/_utils/tickCapture/captureWriter.js:326-332`). VERIFIED.
- **So yes: with the battle, not only on the agent.** Reaching it needs a read of the battle document or the ticks, not the tape. VERIFIED.

**C7. A battle of several days.** The replay runs to the end of the swap's day, not the battle's (`tapeReplay.js:1-30`; `horizon: 'close'`, `:340`). VERIFIED. An overnight hold is not in the answer. See FQ-11.

### Part D — the census

*Written and tested on fixtures; the founder runs it.*

- **Script:** `scripts/census-film-room-section.mjs`.
  - It follows the B1 census: the write-grep gate first, then the credential lookup, the sanitised error line and the usage line.
  - It reads every tape document with one collection-group query, and nothing else.
  - It prints counts only, labelled by order of appearance.
- **Read-only, held by four things,** none of them a proof on its own (review L2-1):
  - the B1 census's write-grep gate over this file and the B1 module, before anything else (it refuses with exit 3);
  - the handle, made inside `main()` and used once, for the one read (a row counts its uses);
  - the core, handed plain data only. One loaded module can write (`api/_utils/marketDataCache.js`, imported for its pure `isCryptoSymbol`), and a row runs the core with firebase-admin watched and sees no call;
  - no other read.
- **Output safety** (review L2-2 to L2-4):
  - raw tape strings print through closed vocabularies (`other` for anything else);
  - `--json` writes only a new file in a folder that exists, checked before any credential is read;
  - the failure line also drops a Windows path;
  - the run names where its credential came from, and whether `FIRESTORE_EMULATOR_HOST` is set (names only).
- **Test:** `scripts/census-film-room-section.test.js`, 48 rows:
  - the gate on the real files, and its refusal on a planted write in either file;
  - the order inside `main()`: gate, then arguments, then the `--json` check, then credentials, then one read;
  - the `--json` text and the failure line, with no id;
  - each counting rule, including the boundary and wrong-side cases the review's mutants needed;
  - the Sep 23 tape, cell by cell;
  - a several-game fixture, in either input order;
  - two stamps never pooled;
  - no id in the printed text.
- **Mutation check:** 56 planted defects, each caught by a named row and judged by vitest's exit code. None was caught by a load failure. The battery is listed in the review record. It covers:
  - this session's first 15;
  - 21 of lens 3's mutants, re-anchored, plus one more on the new gate helper. Six of lens 3's others target code the review removed. Two (M16, M25) are recorded in the review as unreachable in practice.
  - 19 for the review's fixes.
- **Lint:** both configs pass.
- **Tailwind:** the files add no CSS (91 candidates, CSS identical).
- **Counts beyond the ten asked for:**
  - finished games and swaps by scoring stamp (FQ-7);
  - results that read 0 at whole points, and swaps whose state moves at whole points (FQ-6);
  - finished games missing a taped day;
  - replays by currency.

### Part E — the settings a breakdown points to

*The tempo and the leans are frozen into each game when it starts. A change is never dated. A lean may not reach BaggerBomb games at all.*

**E1. Where they are set and read.**
- **Set in the Forge's Character area.** VERIFIED.
  - Tempo: `src/components/Forge/workshop/character/CharacterArea.jsx:198`, drawn at `:221`.
  - Leans: `:187-188`.
- **Written through three endpoints, to `agents/{id}`.** VERIFIED.
  - `api/agent/set-tempo-dial.js:149-150` writes `'dials.tempo'` with values measured, standard or aggressive (`api/_utils/tempoDialBands.js:40`).
  - `api/agent/equip-lean.js:216`, `:229-231` writes the entry with `equippedAt`.
  - `api/agent/unequip-lean.js:100-104`.
- **Refused while the agent is in a battle.** Each write is refused if the agent has an `activeBattleId` (`set-tempo-dial.js:104`, `equip-lean.js:133`). VERIFIED.
- **Frozen into the battle at creation.** A battle copies both (`agentBattleService.js:239`, via `leanRevalidation.js:305-318`). VERIFIED.
- **Read from the frozen copy while the battle runs.** VERIFIED.
  - Tempo through `desiredTempoOf` (`api/_utils/tempoDialClamp.js:73-74`), at the evaluation seam (`agent-evaluate.js:2050-2053`).
  - Leans through the evaluation prompt (`agentEvalPromptAssembly.js:1235-1241`).
- **The casual clone.** VERIFIED unless marked.
  - The Forge writes the ranked agent (`src/services/agentService.js:29`; `App.jsx:8873`).
  - The clone copies dials and leans at creation and at the resync on each deploy (`api/_utils/trainingClone.js:88-91`; `api/_utils/casualClone.js:77`, `:114`). The resync is skipped while the clone is in a battle (`:250`).
  - **Tempo reaches both games.**
  - **Leans may not reach the casual game.** With `PER_GAME_LOADOUT_ENABLED = true` (`src/config/perGameLoadoutFlags.js:39`), the clone takes the BaggerBomb slot's archetype (`api/_utils/perGameLoadout.js:94-97`). Its leans are re-checked against that archetype (`api/_utils/casualClone.perGame.test.js:192-198`), so a lean from another archetype's menu is dropped.
  - INFERRED: BaggerBomb-tab games are casual-clone games.

**E2. The door.**
- The Set link calls `onOpenForge({ area: 'traits' })` (`src/screens/filmRoomV2/FilmRoomCardRegions.jsx:84`, `:560-564`).
- App's handler keeps only `area`, or a watchlist (`App.jsx:8832-8836`; `forgeAreaOf`, `src/components/CommandCenter/hubChrome.js:58-63`).
- The Forge opens the Character view with the dial and the lean menu together, with no focus (`ForgeWorkshop.jsx:156-164`; `CharacterArea.jsx:37`, `:40`).

VERIFIED.

Opening at the dial, or at one lean, needs five changes (INFERRED):
1. A richer request: `{ area, focus: 'tempo' | { lean: id } }`. Lean ids match `^[A-Z]{2}-\d{2}$` (`equip-lean.js:66`).
2. A change to `forgeAreaOf`, inside the guarded hub folder.
3. A second App state, reset with `forgeInitialView` (`App.jsx:2583`, `:2588`).
4. `ForgeWorkshop` passing the target down.
5. `CharacterArea` scrolling to it. Today it scrolls only to the whole menu (`:203-204`).

Tests that pin today's door: `App.filmRoomForge.source.test.js:47`, `hubForgeTargets.jsdom.test.jsx:123-130`, `commandCenterHub.mount.guard.test.js:388`. VERIFIED.

**E3. When a setting changed.**

**Tempo: no date of its own.** VERIFIED unless marked.
- Only the shared `updatedAt` (`set-tempo-dial.js:150`) and a counter, `settingsRev` (`api/_utils/agentSettingsTx.js:18-23`), both bumped by any setting.
- A shadow log line exists (`set-tempo-dial.js:183-189`), but it is off without GCS credentials (`api/_utils/shadowLogger.js:27`).
- Since a battle freezes the tempo, the honest fact is the tempo **each game played at**. It is on the tape (C5) and frozen with the battle.
- A divider can sit between the last game at the old value and the first at the new. Its date is that first game's date: "in force from". It cannot be "changed on". INFERRED.

**Leans: dated per pin.** VERIFIED unless marked.
- Each entry has `equippedAt`, overwritten by a re-equip (`equip-lean.js:216-218`), and carried into the battle's frozen copy.
- An unequip leaves no date (`unequip-lean.js:102`).
- No history record exists. The search found no `tempoHistory`, `leanHistory` or `settingsHistory`.
- **But not on the tape.** A server view could read the battle's `agentContext.standingLeans`. That is one more read per game, and battle documents are large (B3). INFERRED.

**The smallest honest source:**
- **Tempo:** the tape's `tags.inputs.tempoDesired`, game by game.
- **Leans:** the battle's frozen copy, or, better, the tape writer adding the frozen leans to the tape's tags.
- **A new record** would be written by the three settings endpoints. Its owner would be the Forge's settings path, not the Film Room. Not needed for the first build. See FQ-5.

### Part F — what the section must remember

*Nothing new, if the first build accepts a device-only seen mark.*

**F1. The bars are counted.** VERIFIED.
- "Bar 2" and "First 10: beat holding 3" follow from the swaps in order: game date, then time, then tick. The census's cells are counted this way, and nothing needs storing.
- **One trap: a late replay** (INFERRED). A replay can arrive days late while the candle pass retries (`filmTape.js:105`). If places were given only to answered swaps, a late answer would slide every later place along.
- The fix: a swap takes its place when it happens and shows "pending" until its replay arrives. See FQ-2.

**F2. The seen mark.**
- `src/screens/filmRoomV2/filmRoomSeen.js:17-46` keeps a per-uid map in the device's localStorage, under `'ft.filmRoom.v2.firstOpenSeen'`. VERIFIED.
- It covers the first-open notice only (`FilmRoomScreenV2.jsx:255`, `:377-378`). VERIFIED.
- The same pattern serves "Breakdown ready". INFERRED. On a second device the gold dot shows again once. Following the player needs a server store. See FQ-9.

**F3. No new store.** INFERRED. This is possible with three choices:
1. the on-request view (B4);
2. the device seen mark;
3. a tempo-only divider dated from the tapes.

Any of these forces one:
- a seen mark across devices;
- a true change date;
- a stored per-game summary instead of the on-request view.

Leans on the tape would be a tape-writer change, not a new store.

### Part G — what can be reused

*The game page's model, the kit and the copy module can be reused. The hub's tabs and chips cannot: they are private to the hub.*

**G1. `flowOf` and `layoutOf`** (`src/screens/filmRoomV2/filmRoomFlow.js`).
- `flowOf(tape, { oneDay, battle })` (`:496-514`) is pure and covers one day. It returns the two lines (`:226-248`) and a domain (`:207-216`). VERIFIED.
- `layoutOf` (`:537-566`) is tuned for the full chart. VERIFIED.
  - Its padding is fixed: 22 px on each side (`:46-48`), and `{top: 16, bottom: 26}` (`:520`).
  - Below about 42 px of height the plot height goes negative (`:545`).
- **For the strip's small pictures:** take the lines from `flowOf`, or from the server view, and draw with their own small scale. A game of several days needs one tape per day. INFERRED.

**G2. The kit and the copy.**
- **The kit is reusable.** `FilmRoomKit.jsx:28-389` exports `Section`, `Row`, `Segmented`, `Chip`, `TapeNum`, `CountNum`, `Door` and the rest. VERIFIED.
- **New copy has rules to meet.** New keys go into one frozen `FILM_ROOM_COPY` (`filmRoomCopy.js:29`). The inventory test then needs four things, all VERIFIED:
  1. the keys added in order (`filmRoomCopy.inventory.jsdom.test.jsx:45-110`, `:215`);
  2. sample calls for any function keys (`:218-221`);
  3. both counts bumped, 464 keys and 614 entries (`:301-302`);
  4. clean words: no forbidden word, no spelled-out number (`:292-297`, list at `__fixtures__/filmRoomHarness.jsx:102-110`), and no "equip" (`:225`).
- **The mock-up's "Ten swaps. Too few to tell." would fail the sweep.** It must read "10 swaps".

**G3. The hub's parts are private.** VERIFIED.
- **The tabs and the chip:**
  - the book tabs (`hub/bookTabs.js:20`, `:23`; `BookLayout.jsx:112`, `:125`);
  - the phone tabs (`PhoneTabs.jsx:38`);
  - the area controls (`AreaControls.jsx:24`);
  - `HubParts.jsx:31-253`;
  - `HuddleChip.jsx:14`.
- **No tile component exists in the hub.** The Film Room front has its own private `Tiles` (`FilmRoomFlow.jsx:412`).
- **The import guard blocks reuse.** Nothing outside `src/components/CommandCenter/` may import from it (`commandCenterHub.mount.guard.test.js:1135-1174`). So the section builds its own tabs from the Film Room kit's `Segmented` and `Chip`, or from the shared `src/components/ui/tabs.jsx`, which the hub does not use.
- **One name is taken:** `BaggerBombPage.jsx:235`.

**G4. The fixtures.**
- **The Sep 23 tape** is one finished one-day battle with 23 checks and 3 swaps. Its tags are unavailable (`sep23.tape.json:3-10`, `:225-226`). VERIFIED.
- **It is built through the real passes** (`api/_utils/filmTape/__fixtures__/screenFixtures.js:27-31`, `:150`, `:283-292`). VERIFIED.
- **The harness helpers:**
  - `battleOf` (`filmRoomHarness.jsx:47-49`) sets no `ownerId`, `agentId` or `gameMode`;
  - `readersOf` (`:51-58`) looks a tape up by date only, ignoring the battle.
  
  VERIFIED.
- **A fixture of several games needs** (INFERRED):
  - tapes built through the passes, with distinct battles and dates;
  - tags actually written, using `stalledDay`, which sets a frozen tempo (`api/_utils/filmTape/__fixtures__/tagFixtures.js:70-73`);
  - readers keyed by battle and date;
  - `battleOf` overrides;
  - a tempo change between two games.
  
  The census test's small tapes are hand-made shapes for counting, not screen fixtures.

### Part H — the screens that exist

*Once the section is on, every existing screen is reached through a game's page, as today. The section adds the way into it.*

| Screen | Reached today | Once the section is on |
|---|---|---|
| The game page (the front) | When `FILM_ROOM_FLOW_MODE` admits the owner and the tape is written (`FilmRoomScreenV2.jsx:271-293`, `:308-309`, `:556-585`) | From the section's strip and tiles, plus today's callers (A2) |
| Glance | The tape view's default depth (`:252`, `:525`); from the front's "Open the full tape" door (`FilmRoomFlow.jsx:493` → `:490`); directly when the front is off | Unchanged: behind the one door on the game's page, as ruled |
| Study | The depth control (`:613`, `:526`); Glance's meeting button (`FilmRoomGlance.jsx:202` → `:437`); a pin's link (`FilmRoomFlow.jsx:397` → `:491`) | Unchanged; a section tile's pin lands on the front, and that pin's link leads here |
| Deep dive | The depth control (`:527`); Study's holding tiles (`FilmRoomStudy.jsx:66`, `:382-383` → `:414`) | Unchanged |
| My cards | Inside `SinceLastTime`, only when `cardsOn` (`FilmRoomScreenV2.jsx:592-597`; `FilmRoomCardRegions.jsx:690-705`) under `FILM_ROOM_CARDS_MODE = 'allowlist'` (`featureFlags.js:3638`) | Unchanged: held back on the allowlist, as ruled |

All VERIFIED. One more point:
- The front, the cards and a proposed section switch at 'allowlist' all read the same `COCKPIT_ALLOWLIST_UIDS` (A1), so the same players pass every gate. VERIFIED for the front and the cards (`filmRoomGate.js:128`, `:246-250`); INFERRED for the section.
- If the section opened while `FILM_ROOM_FLOW_MODE` were 'off', its tiles would land on the full tape. INFERRED.

### Part I — what the trader game will change

*No trader v1 spec exists yet. Its adopted rulings already change what a "swap" is, and that is the tab's unit.*

**The source.**
- There is no trader v1 spec under `docs/specs/` on `main`. VERIFIED: the directory holds BaggerBomb threshold and pilot specs only.
- The rulings that define it are the substitute source:
  - the direction note, `docs/design/20261115_DIRECTION_NOTE_BAGGERBOMB_TRADER_GAME_NOV13_2026.md`;
  - its Amendment A, `…_AMENDMENT_A_NOV15_2026.md`;
  - the ruling sheet, `docs/design/20261115_BAGGERBOMB_TRADER_GAME_RULING_SHEET_POST_PHASE0_NOV15_2026.md`;
  - the replay pack, `docs/audits/20261115_REPLAY_PACK_TRADER_GAME.md`.
- The trader game's Phase 0 report is on draft PR #1070, not on `main` (ruling sheet `:3`).
- **Every row below is INFERRED.** No code or spec says what the tape will write.

| Part C field | What the rulings change | Source (VERIFIED as text) |
|---|---|---|
| `actions[]` as a swap; `replay.swapPath`, `bought.*`, the `gapPoints` formula | A stop or target exit **sells to cash**; the slot holds its cash until the agent enters a replacement. Such an exit has no bought stock, so the swap path and the formula have no second leg. | Ruling sheet Q13 `:67`; Amendment A BB-7 `:14` |
| `actions[].mechanism`, `EXIT_MECHANISMS` | New code-run stop and target exits. Bust avoidance, the battle-wide percentage, the lock near a bonus, and the one-exit-per-check limit for stops are retired, so the platform maker shrinks. **The stall rule and the model's own swaps are kept: both tracks survive.** | Q14 `:68`, Q15 `:69` |
| `checks[].scores.total` | Bonuses bank on exit, not on touch, so the score at a swap means something different. | Direction note BB-8 `:24`; R-A `:18` |
| `score.opponentBasis` (`'cpu_portfolio' \| 'none'`) | Agent vs Agent: the opponent is another player's agent, through a server-built view. A new basis value. | BB-15 `:34`; R-D `:21` |
| The scoring stamp | Every battle is stamped with its scoring version. Battles under different versions are "never compared, in records, lessons or experiments". | BB-13 `:29`; R-A `:18`; R-B `:19` |
| `replayReason` crypto | Trader v1 holds stocks only, so crypto's "unavailable" goes. | R-C `:20` |
| The session close, multi-day | Ranked games run 3 trading days and end at the 4:00 PM close. A swap's replay to its own day's close (C7) stays the rule unless changed. | Amendment A BB-3 `:13`; Q11 `:61` |
| `tickSeq` and check density | Scheduled checks every 30 minutes, plus event checks, if adopted. Fewer checks in the last hour. | Amendment A BB-23 `:16` |
| `tags.inputs.tempoDesired`, `perCheck` | Per-archetype ranges for stop distance, size and open risk, set with the dials. New dials beside tempo, which a breakdown could point to. | Direction note BB-10 `:26`; BB-18 `:40` |
| Entries | Start flat: the archetype enters from cash. The direction note names "the Film Room tape" among what changes. | BB-9 `:25`; direction note `:79` |

**The adapter** reads these fields in one place:
- the maker;
- the score at the swap;
- the opponent basis;
- the result against holding;
- the stamp;
- the tempo.

The first build is the shape for it: the census's pure functions (`makerOf`, `scoreAtSwap`, `replayStateOf`, `stampOf`, `tempoAtSwap`) are that list.

### Part J — the build's size

*Six slices. The first two can start side by side.*

| # | Slice | Holds | Lands after | Side by side with |
|---|---|---|---|---|
| S1 | The switch and the shell | `FILM_ROOM_SECTION_MODE` and its pin file; the nav slot (News → Film Room) with its verdict prop (FQ-8); the section screen with heading, two tabs, Ideas "not yet" and an empty Earned; the new back origin | — | S2 |
| S2 | The view | The pure section model (the census's rules moved into one shared module, with the census's rows as its seed); `GET` endpoint on the cardCounter pattern; the adapter seam (Part I); a several-game fixture built through the passes | — | S1 |
| S3 | The BaggerBomb tab | Behind/Close/Ahead, the two tracks, bars of ten with pending places; copy keys and inventory bumps | S1, S2 | — |
| S4 | A track's page | The chart of ten results; tiles that open the game page at the pin | S3 | S5 |
| S5 | The strip | Recent games as small pictures from the view's score lines; a tile opens the game page | S3 | S4 |
| S6 | The breakdown and the divider | The split on a recorded fact (last hour; tempo); the tempo divider "from" a game's date; Earned; the device seen mark | S4 | — |

Each slice is one session and one review, INFERRED from its file count. S2 is the largest, and it carries the counting rules.

## 3. The founder's questions

**FQ-1. Where does "Close" end?**
- **Choice:** within 10, 25 or 50 points of the opponent at the swap (inclusive), or another number.
- **Recommendation:** choose after your census run (sections 5 and 6 of its output, which are per scoring stamp). Pick the rule under which Close holds a real share of swaps on both tracks, so all three sub-tabs fill. Read the legacy block first. On a stamped battle the gap is taken after the swap (C2, FQ-13).
- **Cost:** one constant. The bars are counted, not stored, so a later change re-sorts them with no migration.

**FQ-2. Does a swap with a partial replay fill a place?**
- **Choice:**
  - (a) only a complete replay fills a place;
  - (b) also a partial one whose missing inputs are outside the two paths, i.e. the market and sector comparables (the answer stands);
  - (c) any replay with a gap.
- **Recommendation:** (b). Also: a swap whose replay is still to come holds its place as "pending", so a late answer never shifts later places (F1).
- **Cost:** one rule in the model.
  - Every cell of the census keeps the two answered partial kinds apart, plus answers from a replay that is not current. So all three rules can be read off section 6.
  - Section 10 prints each owner's fullest cell under (a), (b) and (c).
  - An earlier draft said "counts each kind", but the first census pooled them per cell (review L1-5).

**FQ-3. Does a game with no tape appear in the strip?**
- **Choice:**
  - (a) leave it out;
  - (b) show a plain "No tape" tile.
- **Recommendation:** (a). BaggerBomb games are tiered and taped from the backfill on (B2). A missing day shows on the game page, as today.
- **Cost:** none. With (b), a tile kind and its copy.

**FQ-4. Phone reads, or a server-built view?**
- **Choice:**
  - (a) the phone reads battles and tapes: 20–180 reads, up to tens of MB;
  - (b) a view built on request, with no store;
  - (c) a stored per-game summary.
- **Recommendation:** (b), the book-view pattern, using the existing cardCounter search (B4).
- **Cost:**
  - one endpoint;
  - one read per tape day in the window, per open;
  - about 1.9 KB per game to the phone (1,873 bytes on Sep 23, B4).

**FQ-5. Where does a setting's change date come from?**
- **Choice:**
  - (a) the tempo on each tape, dated "from the first game at the new value";
  - (b) a lean's `equippedAt`, from the battle's frozen copy;
  - (c) a new settings-history record, written by the Forge's three settings endpoints.
- **Recommendation:** (a), for tempo only, worded "Tempo → Measured · from Dec 1". Leans wait for FQ-10. The mock-up's own note says the divider is drawn for the tempo only.
- **Cost:**
  - (a) is none;
  - (b) is one battle read per game;
  - (c) is a new record, a rule, and writes in three endpoints owned by the Forge.

**FQ-6. What number decides a place, and what is 0?**
- **The facts:**
  - The tape keeps hundredths, and the Film Room shows them (C3).
  - The mock-up draws whole points and counts 0 as "beat holding" (its bar fills green at `v >= 0`).
  - BUILD_RULES §9 says a place must follow the number shown.
- **Choice:** hundredths or whole points; and 0 as beat, as not beat, or as no place.
- **Recommendation:**
  - Show hundredths, as the game page does.
  - A result of exactly 0 has not beaten holding, so it fills red. The number on the tile shows it was level.
- **Cost:** copy and one comparison. The census counts the results that read 0, and the swaps whose state moves at whole points.

**FQ-7. Do bars mix scoring stamps?**
- **The facts:**
  - BB-13 says battles under different scoring versions are never compared, in lessons included.
  - Some battles carry the measured stock model's stamp; the rest are legacy (`tapeAssemble.js:1151-1152`). VERIFIED.
- **Choice:**
  - (a) one bar across stamps;
  - (b) a new stamp starts a new bar, drawn like a divider.
- **Recommendation:** (b). Trader v1 will be a third stamp.
- **Cost:** one field in the view. The census counts games, and everything that reads a score, by stamp.

**FQ-8. How does the nav learn the player is on the list?**
- **Choice:**
  - (a) the hub's cached answer, which needs a battle the hub has loaded (A1);
  - (b) the server answers "am I on the list?" for the caller.
- **Recommendation:** (b), so a player with no game loaded still sees the right entry.
- **Cost:** a branch in one endpoint and its tests, and a prop through both navs, whose tests mount them bare.

**FQ-9. Does "Breakdown ready" follow the player across devices?**
- **Choice:** device only, or a server store.
- **Recommendation:** device only for the first build (F2).
- **Cost:** a second device shows the gold dot once.

**FQ-10. Which leans may a BaggerBomb breakdown point to?**
- **The facts:**
  - BaggerBomb games run on the casual clone, with the BaggerBomb slot's archetype.
  - A lean from the ranked archetype's menu is dropped there (E1).
  - The tape records no leans.
- **Choice:**
  - (a) none in the first build: tempo only;
  - (b) leans read from the battle's frozen copy;
  - (c) the tape writer records the frozen leans.
- **Recommendation:** (a), then (c).
- **Cost:** (c) is a tape-writer change, with a new tape field and its census.

**FQ-11. "Beat holding" over what time?**
- **The facts:** the replay runs to the swap day's close. In a 3-day game, the hold after that night is not counted (C7).
- **Choice:** keep the day's close and say so, or ask for a replay to the battle's end, which is a new replay.
- **Recommendation:** keep it, and word the tile "by the day's close".
- **Cost:** copy.

**FQ-12. What is a "swap" in trader v1?**
- **The facts:** a stop or target exit sells to cash, and a later entry may follow (Part I).
- **Choice:**
  - (a) count only exits followed by an entry in the same slot, compared over the pair;
  - (b) compare an exit to cash against holding (cash scores 0 after the sale);
  - (c) give stop and target exits their own track.
- **Recommendation:** rule on it in the trader v1 spec, not in this build. Until then the tab shows legacy and measured battles, behind the adapter, and trader v1 starts a new bar (FQ-7).
- **Cost:** none now; the adapter later.

**FQ-13. On a stamped battle, which score places a swap in Behind, Close or Ahead?** *(New after the review.)*
- **The facts:**
  - On a battle stamped with the measured stock model, the tape's check for the swap's tick holds the score after the tick's swaps (C2). VERIFIED.
  - On a legacy battle, it holds the score the decision saw.
  - No other field on a stamped battle's tape holds the pre-decision score. INFERRED from C2's capture chain; the tape writer copies only the tick's last capture.
- **Choice:**
  - (a) place stamped swaps by the after-swap score, and word it so;
  - (b) the tick capture also records the pre-decision frame on stamped battles, and the tape carries it;
  - (c) until (b), a stamped swap fills no Behind/Close/Ahead place. It still counts in its bar's "beat holding".
- **Recommendation:** (b), with (c) until it lands. The tab asks "was it close when the agent swapped?", and (a) answers a different question.
- **Cost:**
  - (b): a capture change in `agent-evaluate.js`, beside the `if (!correctedStockGame)` capture at `:1580`. Plus a new tape field, its census, and its tests. INFERRED. `agent-evaluate.js` is not on the §1 fence list (`docs/BUILD_RULES.md:12-24`). The change records a score and does not alter one, so the scoring-engine concept fence is not touched. VERIFIED (the list was read).
  - (c): one condition in the model.

## 4. The census

From the repository root, on this branch, in PowerShell:

```powershell
git fetch origin
```

```powershell
git switch claude/film-room-section-phase0
```

```powershell
node scripts/census-film-room-section.mjs --json "$env:USERPROFILE\Documents\film-room-section-census.json"
```

- `--json <path>` is optional. Keep the file outside the repository. It must be a new file in a folder that exists. The census never replaces a file, and it checks this before reading the credential.
- **What it does:** it reads every tape document in production once, with one search. That covers every battle's every day, tournament stubs included. Firestore bills one read per document.
- **Its first lines say** where the credential came from (the environment, this tree's `.env.local`, or the primary checkout's) and whether `FIRESTORE_EMULATOR_HOST` is set. Names only, never values. If the target line does not say "the service account's project", stop and check.
- **Bytes:** at the measured 10–114 KB per written tape, a few MB in all (B3).
- **It writes nothing to Firestore.** It refuses to run if its own file or the B1 module holds a write call.
- **It stops on any other argument**, before reading the credential.

| # | Printed count | Value |
|---|---|---|
| 1 | Tape documents read; by close status; invalid paths | |
| 1 | Written tape days; by mode; ET dates; taped battles; finished taped battles (missing a taped day); owners | |
| 1 | A written tape day's size (least, middle, p90, most) | |
| 1 | A finished game's summary size, with its dates, stamp, swaps and score lines (least, middle, p90, most) | |
| 1 | Finished games and their swaps, by scoring stamp | |
| 2 | Swaps in all; by maker (own, stall rule, platform, game plan, unrecorded) | |
| 3 | Replay coverage: complete, partial, unavailable | |
| 3 | Partial, why; unavailable, why (crypto, to come, closed, skipped, none written, no leg) | |
| 3 | Stored replays by currency: current, stale, built by the earlier logic, unknown | |
| 3 | Results that read 0 at whole points (not exactly 0) | |
| 4 | No gap at the swap; why (no tick, no check for its tick, check unscored, no opponent, tape before the opponent was copied, opponent not recorded) | |
| 5 | Per stamp: score gap at a swap, within 10, 25, 50, 100; beyond; behind, ahead, level | |
| 6 | Swaps whose state moves at whole points, per rule | |
| 6 | Per stamp, Close = within 10: the six cells (swaps, beat, trailed, even, no answer; answered from a partial replay, path sample missing / outside only; from a replay not current) | |
| 6 | Per stamp, Close = within 25: the six cells | |
| 6 | Per stamp, Close = within 50: the six cells | |
| 7 | Swaps a finished game: least, middle, p90, most; games with none | |
| 8 | Per stamp: last-hour swaps (time unknown); beat holding; by track, last hour and earlier | |
| 9 | Tempo at swaps: desired values; multiplier at the tick ("tags not recorded" apart from "tags unavailable") | |
| 10 | Each owner, in order: finished games, swaps; per stamp and rule, the fullest cell with its places under FQ-2 (a), (b), (c) | |

## 5. Found outside the task

1. **No trader v1 spec exists under `docs/specs/`.**
   - Part I's premise does not hold. The rulings were read instead (Part I).
   - The spec is the ruling sheet's step 3 (`:132`).
2. **The B1 census runs on any argument.**
   - `scripts/census-film-room-b1.mjs:424-428` ignores an unknown argument, so `--help` runs a full production read.
   - This is how the section census, which borrowed it, was run by mistake (Deviations).
   - The section census is fixed; the B1 census is not. Report only.
3. **The mock-up's nav assumes League is hidden.**
   - It shows Compete, Film Room, BaggerBomb, Forge, Search.
   - But `LEAGUE_HIDE_ENABLED` is `false` (`featureFlags.js:152`), so the slot reads "League" (`BottomNav.jsx:14-18`).
   - The section's switch can land without it.
4. **The Film Room screen can render blank.** With no battle set, `screen === 'filmRoom'` renders `null` (`App.jsx:10297`).
5. **The BaggerBomb page's Film Room "back" goes to the dashboard.** It opens with origin 'league', which the back mapping treats as unknown (`filmRoomBack.js:23-26`). The page is dark today.
6. **A lean equipped in the Forge may never reach BaggerBomb games.** It is dropped from the casual clone when the BaggerBomb slot's archetype differs (E1). A player is not told.
7. **The Forge accepts a tempo change while a casual game runs.** Only the ranked agent's `activeBattleId` blocks the write. The running game keeps the old value, and the next deploy's resync picks up the new one (`casualClone.js:250`).
8. **The tempo's only change log is off.** It is the shadow log, which needs GCS credentials (`shadowLogger.js:27`).
9. **"The last 10 BaggerBomb games" can hold fewer than 10.** League rows are removed from the same window (B1).
10. **The Sep 23 fixture cannot test the tempo.** Its tags are unavailable, so it cannot exercise the tempo or the Set link (`sep23.tape.json:225-226`).
11. **The screen's `exitMakerOf` names the stall rule "platform".** VERIFIED (`filmRoomModel.js:468`, `:475`). The section must not reuse it for its two tracks (C1).
12. **A mock-up sentence fails the copy sweep.** "Ten swaps. Too few to tell." uses a spelled-out number that the sweep bans (G2).
13. **B1's failure line keeps a Windows path.** `censusErrorLine`'s path rule takes only forward slashes (`scripts/census-film-room-b1.mjs:416`). A backslash path, and the user name in it, survives. Not an id, an email or a secret. The section census scrubs it locally (`errorLineOf`). Report only. (Review L2-4.)
14. **B1's write pattern misses `.batch (` with a space** (`scripts/census-film-room-b1.mjs:71`; `.set`, `.update` and the rest allow the space). A batch writes only through gated mutators, so this alone commits nothing. Report only. (Review L2-6.)
15. **B1's counter has no own-key guard** (`scripts/census-film-room-b1.mjs:81`). A raw value named `constructor` would print native-code text. B1's inputs are server literals, so this is unreachable today. The section census guards it. Report only. (Review L2-5.)
16. **A stamped battle's tape has no pre-decision score.** See C2 and FQ-13. It matters beyond this tab: any reader of a stamped tape's check scores gets the after-swap frame.

## Files on this branch

- `docs/design/20261203_DISCOVERY_PROMPT_FILM_ROOM_SECTION_BAGGERBOMB_TAB.md`: the prompt, verbatim.
- `docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html`: the design of record, byte for byte.
- `scripts/census-film-room-section.mjs`: the census, read-only.
- `scripts/census-film-room-section.test.js`: its 48 rows.
- `docs/audits/20261203_PHASE0_FILM_ROOM_SECTION.md`: this report.
- `docs/audits/20261203_PHASE0_FILM_ROOM_SECTION_REVIEW.md`: the review of the census code.
