# The by-hand removal of one invited player's data — build record (beta, ruling R7)

**Task.** The build prompt of 18 Dec 2026, "remove one invited player's data, by hand (beta, before Jan 11)", from the
plan thread. Ruling R7 of 17 Dec 2026 (`docs/audits/20261217_PHASE0_INVITED_PLAYERS.md:481`): a by-hand removal script
must exist before the first player is invited. This builds it, proves it on the emulator, and writes the runbook. It
deletes nothing live.

**Preamble.** Branch `claude/player-removal`, cut from `origin/main` after `git fetch origin main`, at
`b7c6cc115dff4f90c83a15229213d6afb8995248` (the merge of PR #1199). Worktree clean at the start. Session of
21 Dec 2026, on Flash's PC. Every `file:line` below was read in this session (VERIFIED) unless marked otherwise.

## Executive verdict

| Item | Verdict |
|---|---|
| First checks (notice.js on main; the two audit records on main; BUILD_RULES read) | **PASS**, all three |
| Q10's list complete against main | **Complete.** No unlisted store on the pilot's path holds a player's id or words. No STOP condition |
| Indexes | **None missing.** Every query is one equality clause on one field, answered by the automatic single-field index; `firestore.indexes.json` exempts none of these fields |
| The script | `node scripts/remove-player-data.mjs --uid <id> --confirm-uid <id> [--shadow] [--days FROM..TO] [--go]`: plans by default, deletes with `--go`, receipt with found / deleted / left |
| Emulator proof | **PASS** (7 rows). A's 18 documents in 10 stores removed, left 0; the independent oracle finds nothing of A's but the game's agent; B's 19 documents the same byte for byte, update times included; the plan leaves the whole emulator unchanged; a crash between batches and the rerun; the refusals |
| Planted bugs | **70 planted, 70 caught** (§5): the five the prompt names and their second layers, then one for every row still green |
| Review (BUILD_RULES §2) | See `docs/audits/20261221_PLAYER_REMOVAL_REVIEW.md` |
| What it cannot remove | `errorLogs` (no uid); the model's and the search's providers' copies; Vercel's logs; the game and the sign-in account; any earlier backup |
| Runbook | `docs/REMOVE_PLAYER_DATA_RUNBOOK.md` (the repo keeps its runbooks in `docs/`, e.g. `docs/MANDATE_RUNBOOK.md`; there is no `docs/runbooks/`) |
| For you | Four readings and two questions (§7) |

## 1. The inventory: Q10's list against main

**The stores, each found by the player's id.** All are server-only: `firestore.rules` denies every client write on each
(`:1394`, `:1433`, `:1437`, `:1450`, `:1463`, `:1467`, `:1504`, `:1508`, `:1522`, `:1533`).

| Store | What it holds | Written by (VERIFIED) | Owner field | How the removal finds it | Index |
|---|---|---|---|---|---|
| `playerNotices/{uid}` | the notice's acceptance | `api/_utils/invitedPlayers/notice.js:85` | `userId` | by its id (a keyed read) | none needed |
| `playerSpendRefusals/{month}_{uid}` | refusal counts, one per month | `api/_utils/playerSpend/refusals.js:44-45` | `uid` | `where('uid', '==', uid)` | automatic single-field |
| `playerSpend/{uid}/ops/{opId}` | the ledger's reservations | `api/_utils/playerSpend/store.js:93-94, 113, 131` | `uid` | every document under the player's own ledger | none needed |
| `playerSpend/{uid}` | the month's ledger | `api/_utils/playerSpend/store.js:95, 114, 132` | `uid` | by its id | none needed |
| `sharedResearchQuota/{uid}` | the player's day counts | `api/_utils/sharedResearch/store.js:419, 524, 569, 634, 819, 882, 1233, 1307` | **none** (see below) | by its id, then its shape | none needed |
| `ideaPlans/{planId}` | the plans, with the form's opening words | `api/_utils/ideaPlans/store.js:119, 147` | `userId` | `where('userId', '==', uid)` | automatic single-field |
| `ideaPlanIndex/{uid}` | the plans followed | `api/_utils/ideaPlans/store.js:120, 148` | `userId` | by its id | none needed |
| `researchWork/{id}` | the research records | `api/_utils/sharedResearch/store.js:522, 567, 1231` (and their updates) | `userId` | `where('userId', '==', uid)` | automatic single-field |
| the event record (`ideaEvents`) | the event entries (search text, removed text) | `api/_utils/ideaEvents/store.js:108` | `userId` | `where('userId', '==', uid)` | automatic single-field |
| `sharedResearchSessions/{id}` | the forms, the player's words verbatim | `api/_utils/sharedResearch/store.js:417, 521, 1230` (and their updates) | `userId` | `where('userId', '==', uid)` | automatic single-field |
| cloud storage `shadow/conversations/{day}/{ms}_{random}.jsonl` | one line per model call; a research line holds the uid and no words | `api/_utils/shadowLogger.js:50-60`; `api/forge/shared-research.js:148, 175-185` | `userId` in the line | the days of the player's activity listed, each file read | not an index: a listing by day |

**The day counter has no owner field.** `sharedResearchQuota/{uid}` holds `etDate` and three counts
(`api/_utils/sharedResearch/session.js:280`, `playerDayOf`). Its id is the uid. The app-wide counter sits in the same
collection at `_global` (`session.js:28`), and `_global` has an account id's shape, so the uid check refuses it by name
(and any `__x__` id). The counter is then taken as the player's only when it has a player's day's shape
(`investigationsOpened`, and neither of the app-wide counter's `steps` and `framings`). This is a reading for you (§7).

**The sweep.** Every write the form, the plan, the notice and the spend ledger reach, as listed above, plus:

- **Global, with no player's id:** `sharedResearchQuota/_global` (`store.js:420, 635, 765`); the research measures'
  `researchFetchDays/{day}` and `researchMeasures/{symbol}` (`api/_utils/researchMeasures.js:299-311, 417-424`): counts
  and stock symbols only. Not a player's data.
- **Read, not written, on the pilot's path:** the player's agent (`agents`, `ownerId`), which the form names in its
  attribution. Game side.
- **Reachable only from the older actions an invited player cannot call** (`INVITED_ACTIONS` is `form`, `plan` and
  `notice` only, `api/forge/shared-research.js:1586`): the saved lists `watchlists` and their `hypothesisVersions`
  (`store.js:1061-1062`), and research records of other origins (`api/_utils/researchRecords/store.js:77-78`). The
  removal refuses an account that has any of these (a session that is not a form, a record of another origin).
- **In memory only:** the rate limiter (`api/_utils/rateLimit.js:11`).
- **Logs:** the route prints no words; the refusal count's failure lines print the uid
  (`api/_utils/playerSpend/refusals.js:50-56`).

**Unlisted stores holding a player's id or words: none.** The emulator proof checks this a second way: after the
pilot's journey through the real route, an oracle that walks every collection of the emulator finds A's id in the ten
stores above and in the agent, and nowhere else (§4).

**Indexes.** Each owner query is a single equality clause with a field mask, and nothing else: no order, no range, no
second clause (`api/_utils/playerRemoval/firestore.js:27`). Firestore answers it with the automatic single-field index.
`firestore.indexes.json` has no `fieldOverrides` entry for any of these collections, so none is exempted (checked by
reading the file; the two `researchWork` composites, `userId`+`createdAt` and `userId`+`symbolKeys`+`createdAt`, are not
needed). The keyed reads and the ledger's own ops need no index. The emulator does not enforce indexes, so this is a
reading of `firestore.indexes.json`, not an emulator result. **Missing: none.**

**What the script cannot reach**, in plain words:

- **`errorLogs`:** client crash reports carry no uid field (`src/components/ErrorBoundary.jsx:11-21`, per Q8), so they
  cannot be found by player.
- **The model's and the search's providers** keep what the steps sent them (the words, Q8) under their own terms.
- **Vercel's logs** hold no words; some lines hold the uid. They age out on Vercel's schedule.
- **The game and the sign-in account:** not touched (below).
- **Any copy of the database made before the run** (a backup or export, if one exists: ASSUMED, not checked).

**The game side: report only** (a read-only sweep by a subagent; the citations below were spot-checked:
`firestore.rules:372-382`, `src/firebase/authService.js:149-151`, `api/_utils/huddle/audioStore.js:7-8`,
`api/_utils/tournamentBanking.js:101-113`, and a grep that finds no Auth deletion code outside tests).

- **Size.** About 14 documents keyed by the uid (e.g. `users/{uid}`, `teamPitches/{uid}`, `eligibility/{uid}`,
  `tournamentRanks/{uid}`) and one cloud-storage prefix (`huddle/{uid}/`); about 23 collections found by an owner query
  (`agents`, `agentBattles`, `watchlists`, the chat and workshop sessions, `bugReports`, …); about 40 kinds of
  subcollection under those, reached through their parents; about 16 documents shared with other players; and six
  shadow streams that do not carry the uid at all.
- **Words the game keeps:** the chat, workshop and analysis sessions (each `userMessage` verbatim), the signal drops,
  the team pitch, the agent's directives, notes, bug reports, pit-stop replies; and in the shadow log, the
  `conversations` stream's game lines (`userMessage` verbatim), `review_interactions` and `signal_drops`.
- **What it would break for others:** a league pod mid-week loses a seat's battle (the banking pass marks the seat
  missing; missing every day degrades the final and pauses the lock); classic battles and drafts are one document
  shared by two to four players (deleting it erases the others' history; redacting is the alternative); season
  leaderboard ranks move; an open backing pool's totals would change the pot others are paid from (touch only resolved
  pools); a practice-field book left in the registry blocks a capped slot. Names already copied into shared documents
  stay unless redacted.
- **Order for any full removal:** close the sign-in account first (no code does it today: no `deleteUser`, no
  `revokeRefreshTokens`; a live token can write the client-writable stores back), then collect every id (agents,
  battles, mandates, groups, watchlists, the date span), then delete.
- **Verdict:** a full account removal is a project of its own, with decisions for you on the shared documents. Not
  built.

## 2. The script

`scripts/remove-player-data.mjs`, a thin door over three helpers that the tests import:
`api/_utils/playerRemoval/model.js` (the stores, the uid gate, the owner proof; pure),
`api/_utils/playerRemoval/firestore.js` (the plan and the deletes), `api/_utils/playerRemoval/shadow.js` (the shadow log).

- **Two steps.** Without `--go`: it reads, prints one row per store, and writes a manifest of document paths (ids only)
  to `scripts/output/player-removal/` (git-ignored, `.gitignore`'s `scripts/output/`). With `--go`: it plans afresh,
  deletes, counts again and prints the receipt (found, deleted, left per store; the start and end times; `left: 0` or
  the stores still holding something). Exit codes: 0 done, 1 failed (run again), 2 refused, 3 something left.
- **The uid** must be typed twice the same, have an account id's shape, and not be reserved (`_global`, `__x__`).
  Nothing is read otherwise: the check comes before the environment is loaded or the database opened.
- **Only that player.** Every document deleted is one whose own owner field holds the uid, read from the document
  (`model.js` `readingOf`), and checked again just before its delete (`firestore.js` `deleteFound`). A document found by
  the player's id whose owner is someone else is never deleted and refuses the whole removal. Each delete carries the
  update time the plan read as a precondition, so a document written since is not deleted.
- **Pilot data only.** A session that is not a form, or a research record of another origin, refuses the whole
  removal. No flag overrides it. A subcollection the removal does not know refuses it too.
- **Safe to run twice.** `--go` always plans afresh; a clean second run finds 0. A crash between batches is finished by
  running the same command again.
- **Order.** The shadow log first (the sessions and events, deleted last, date it); then the notice, the refusal counts,
  the ledger's ops before the ledger, the day counter, the plans before their index, the records, the events, the
  sessions.
- **The shadow log** is behind `--shadow`, off by default: the plan narrows the days to the player's first and last
  activity (from their sessions and events, padded an hour each side), lists those days' files and reads each. It
  deletes a file only when its line is this player's research line (`userId` equal to the uid **and** `gameMode`
  `shared_research`). The stream is shared with four game features whose lines hold what the player typed: those are
  counted by their mode and kept (game side). A file holding someone else's line beside the player's refuses the
  removal. Over 20,000 files on the days, the plan says so with the count, reads none, and refuses `--go`: split the
  days with `--days`. Each delete is tied to the file's generation.
- **The spend ledger.** Deleting `playerSpend/{uid}` resets the player's month: said in the receipt and the runbook.
- **Nothing else.** No sign-in account, no agent, no game record, no other player's document, no write but deletes.
  It prints store names, counts, document paths, the uid, times and codes; never a field's value or a line of the
  shadow log. Credentials are read by name only, inside the run, after the uid is checked.

## 3. The tests in the default suite

| File | Rows | What it holds |
|---|---|---|
| `api/_utils/playerRemoval/model.test.js` | 30 | the list and its order, the fields read, the uid gate, the owner proof, the pilot readings, the window, purity |
| `api/_utils/playerRemoval/firestore.test.js` | 21 | the query shapes, the plan writes nothing, both owner layers, the pilot refusals, the order, batches, preconditions, a crash and the rerun |
| `api/_utils/playerRemoval/shadow.test.js` | 22 | the constants pinned against `shadowLogger.js` and the route, the days, what a file holds, the cap, the generation |
| `scripts/remove-player-data.test.js` | 39 | the arguments, the uid gate before anything is read, the plan, the receipt, the refusals, the shadow log first, a crash, a late write, no words anywhere |
| `api/_utils/sharedResearch/thesisRecord.census.test.js` | +1 | PF-2's one exception (§6) |

The doubles are in `api/_utils/playerRemoval/__fixtures__/removalDoubles.js`: a Firestore double with only the surface
the removal uses (deletes are its only write), and a cloud-storage double. Both record every call.

## 4. The emulator proof

`test/rules/playerRemoval.rules.mjs`, in `npm run test:rules`. The players' data is written by the app's own code: the
research route plays each player's pilot (the notice, a form finished, a plan followed, a second form half done) and
the ledger's own writer counts a refusal. The removal is the command itself (`runCli`), handed the emulator and a
storage double built from the shadow lines the route logged. The oracle walks every collection and subcollection of
the emulator and finds every document whose path or any value holds the player's id: it does not use the removal's list.

| Row | Result |
|---|---|
| A, B and C play the pilot | every store on the list holds each one's documents: A has 18 (notice 1, refusals 1, ops 1, ledger 1, day counter 1, plans 1, index 1, records 2, events 7, sessions 2); the oracle finds 19 (the agent included) |
| The plan | the whole emulator the same after it, update times included; no shadow file touched |
| A removed, with the shadow log | 18 deleted in 10 stores, left 0; the oracle finds nothing of A's but the agent; B's 19 documents the same byte for byte; A's research file deleted, A's game line kept; a second run finds 0 |
| C crashes between batches | after three batches the run dies (exit 1, "run the same command again"); the rerun finishes; B untouched |
| The uid gate | a mismatch, a path, `_global`: refused before the database is opened |
| A session that is not a form | refused whole, nothing deleted |
| A document at the player's id owned by someone else | refused whole, that document never deleted |

## 5. The planted bugs

Each bug was planted alone in the committed code, the unit files (121 rows: the four files above and the thesis census)
were run, and for the ones marked *emulator* the emulator file too (7 rows); then the committed file was written back.
A plant counts as caught only when the run exits non-zero **and** names at least one red row. The runner and its
results are kept outside the repo (see the review record).

**The five the prompt names**, each with its second layer:

| Plant | Unit rows red | Emulator rows red | Caught by (one of them) |
|---|---|---|---|
| 1. A query without the owner check (`.where` removed) | 27 | 3 of 7 | the query-shape row; on the emulator the plan finds B's and C's documents, refuses, and A is never removed |
| 1b. The document's own owner field not read | 6 | | "a query that lost its owner clause still deletes no one else's" |
| 2. A delete by id alone (a document found by the uid trusted without its owner) | 4 | 1 of 7 | "a document found by the player's id whose owner is someone else"; on the emulator, "a document at the player's id whose owner field holds someone else" |
| 2b. The check before each delete removed | 2 | | "at the delete: a found entry whose owner is not the player is never deleted" |
| 3. The plan mode writing (it goes on to delete) | 4 | 2 of 7 | "the plan reads and writes nothing: the whole emulator is the same after it" |
| 3b. The plan mode deleting the shadow files | 4 | | "the plan lists and reads the days … deletes nothing" |
| 3c. The plan's reads writing to what they find | 34 | 2 of 7 | the refusal rows (the documents' update times moved) |
| 4. A store left out (the event record) | 12 | 3 of 7 | the oracle: A's events left after "left: 0" |
| 4b. A store left out (the ledger's ops, under a deleted ledger) | 12 | 3 of 7 | the oracle: orphaned ops |
| 5. Someone else's document in the plan, without an anomaly | 5 | 1 of 7 | the refusal row (the check before the delete stops it) |
| 5b. Both layers gone: B's documents found and deleted | 21 | 5 of 7 | "B is the same byte for byte" |

**The rest of the first battery** (unit files only): a delete without its precondition (1 red); the shadow log's game
lines deleted (5); a line counted the player's when the uid is anywhere in it (2); a mixed file deleted (3); the uid
gate gone (6); a session that is not a form not refused (5, the PF-2 row among them); the shadow log deleted after the
stores that date it (1); an unknown subcollection not refused (1); the day counter deleted on its shape without its id
(1); `_global` accepted (4); an owner query without its field mask (2); a file that could not be read not counted as
left (1). **23 planted, 23 ran, 23 caught.**

**The second battery.** After the first, the rows that no plant had turned red were listed (66 of 128). Two were weaker
than their names: the argument rows passed on any error (now each names its refusal), and the import row could not see
a bare `import 'x'` (now it can). Both were fixed in their own commit before the second battery. Then one plant was cut
for each row still green, 47 in all:

| Area | Plants | Caught |
|---|---|---|
| The command's arguments, `--help`, the manifest (a reference kept, a path dropped), a refusal that prints the document, a storage client imported, the environment read elsewhere or before the uid gate, the entry-point check by file name | 13 | 13 |
| The delete taking what is not a plan; the ledger's ops never read (also on the emulator: 5 of 7 red) | 2 | 2 |
| The model: the ops not known, the list not frozen, a batch over 500, each uid check gone or loosened (a missing uid, a mismatch, any shape, 127 characters, no `_`), the day counter's shape loosened, the events' dates or the date check left out of the window, the chunk and pool helpers, the clock read | 14 | 14 |
| The shadow log: another bucket or mode, no pad, the day limits, a day that does not exist, a reversed or overlong span, `--days` loosened, a window that is not dates, a mode repeated as written, a line that is not JSON skipped, an empty or unreadable file taken for no one's, the cap not kept, a day listed when there are none, the generation lost or not required, a line carried out of the module | 18 | 18 |

**47 planted, 47 ran, 47 caught.** After both batteries, every row this build added has turned red under at least one
plant, the seven emulator rows included. The eight rows that never did are the thesis census's own rows from main
(PF-1 and PF-2's first three), which this build does not change.

## 6. PF-2, the thesis census's one exception

The thesis census's PF-2 says nothing deletes a research record. This removal does, for a pilot-only account. It names
the collection in `model.js` and deletes in `firestore.js`, so PF-2's row, which reads names and deletes in one module,
does not see it. A new row reads one import further and pins `firestore.js` as the only module that deletes a document
that way (three others call a `delete` that is not a document's: two in-memory Maps and the shadow log's files, each
pinned by its call), and proves the removal refuses any account that has a session that is not a form. A saved thesis is
only written from a builder session (`store.js` `adoptThesis`), so the account it empties has no card that points at
its records. This is a test-only change in its own commit; it is yours to accept (§7, question 1).

## 7. For you

**Readings.**

1. **The day counter is deleted by its id and its shape.** It has no owner field; it is the player's because its id is
   their uid and it has a player's day's shape. The app-wide counter is refused by name.
2. **The game's lines in the shadow log are kept.** If the player used the workshop, the set analysis, the screener's
   chat or the agent chat, those lines hold what they typed, and this removal leaves them (the game side is report
   only). The plan counts them by feature; the runbook says to name them in the reply.
3. **The refusal count's log lines carry the uid** in Vercel's logs (`refusals.js:50-56`). No words.
4. **Wait after the redeploy.** A step in flight when the id leaves `INVITED_PLAYER_UIDS` can still write; the runbook
   says to wait ten minutes (a step runs at most 30 seconds, `api/forge/shared-research.js:125`), and the receipt
   catches a late write (exit 3, run again).

**Questions.**

1. Do you accept PF-2's exception row (`api/_utils/sharedResearch/thesisRecord.census.test.js`, its own commit)?
2. The reply to the player (runbook step 6) says the sign-in account is still open and offers to close it. Closing it
   is the game-side project above. Keep that sentence, or drop it?
