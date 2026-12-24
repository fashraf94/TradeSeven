# The notice's new words (version 2), and the founder's command that copies one player's work to a file: build record

**Date:** Thu Dec 24, 2026. **Branch:** `claude/notice-and-player-copy`. **Prompt:** the plan thread's build prompt of
the same day ("the notice's new words, and the founder's command that copies one player's work to a file"). **Review:**
one fresh reviewer on another model (Sonnet 5.6), recorded in section 8.

Nothing here was run against the live database, the live site or a paid service. The command was never executed, not
even with `--help`: every check is a vitest row on doubles.

## 1. What was asked

1. The notice's approved words (the founder, Dec 24, 2026, 3:02 PM CT) go in word for word, the contact moves to the
   third paragraph, `NOTICE_VERSION` goes to 2, and nothing else about the notice changes.
2. A command the founder runs by hand, `scripts/export-player-data.mjs --uid <id> --confirm-uid <id>`, that only reads
   and writes one file of one player's work, with a runbook beside the removal's.
3. Proof by tests on fakes, with a planted bug on each.

## 2. The notice

The words, as `api/_utils/invitedPlayers/notice.js` now holds them:

- Title: `Your work here is yours`. Button: `Start`.
- 1: `FantasyTrades is practice. No real money is used.`
- 2: `What you make here is yours: the thoughts you type or drop in, the research your agent does for you, and the plans you follow. We save it so you can pick it up later, on any device. From a screenshot we save the words, not the picture.`
- 3: `Want a copy? Ask and we send you a file of it, to use wherever you like. Want it gone? Ask and we delete it, and tell you when it is done. Either way, write to {contact}.`
- 4: `To do the research, what you type or drop in goes to the company that runs your agent's AI model (Anthropic), and your words go to our search service (Exa).`
- 5: `To make the agents better, the small team that builds FantasyTrades may read the research done here. In this pilot, nothing you write or find is shown to another player.`

`api/_utils/invitedPlayers/notice.test.js` pins the title, the button and the five paragraphs as text written out in
the test (it no longer reads them from a document), the contact once and in the third paragraph only, the version, and
that no phrase of version 1 is left.

**The contact is still the placeholder** (`noticeContact.js`, unchanged but for a comment). The rule is untouched: while
the contact is the placeholder the notice's words never reach a screen and an acceptance is refused before anything is
read or written.

**What a stored version 1 acceptance meets.** `noticeAcceptedBy` compares the stored version with the current one, so a
record that says version 1 reads as *not accepted*. That player is asked again: every form and plan operation answers
`notice_needed` until they accept version 2, and accepting writes over the old record with version 2 and the new time
(one document per player, so nothing of version 1 is kept). A page loaded before the change that still sends
"accept version 1" is refused (`invalid_request`) and writes nothing; a row was added for it. **No version 1 acceptance
can exist through the app:** the contact has been the placeholder in every shipped build, and the route refuses every
acceptance while it is. One could exist only if written into the database by hand.

**Mirrors changed with it:** the client fixtures and the tests that carry the version they are shown
(`src/components/CommandCenter/__fixtures__/plansFixtures.js`, `src/hooks/useHubPlans.jsdom.test.jsx`,
`CommandCenterHub.plansTab.jsdom.test.jsx`, `src/services/directionPlansService.test.js`,
`invitedPlayers/playerView.test.js`), and the two places that quote the notice (`docs/REMOVE_PLAYER_DATA_RUNBOOK.md`
line 3, the comment at the top of `api/_utils/playerRemoval/model.js`). No screen holds the notice's words: they come
from the server.

**Not changed, and for the founder to decide (section 9, item 1):** the server's line for `notice_needed`,
`Before you start, read the note on what we keep and choose "I understand".` (`api/_utils/sharedResearch/copy.js:65`,
pinned by `copy.guard.test.js:57`). It names the old button. It is approved copy, so it was left as it is.

## 3. The command

```
node scripts/export-player-data.mjs --uid <id> --confirm-uid <id>
```

- **By hand, the founder's.** Nothing in the app loads it (a census row holds that). It has two flags and `--help`; any
  other argument fails with the usage and reads nothing.
- **The id, twice.** The two must be the same string exactly, shaped like an account id, and not a reserved one: the
  removal's own check (`uidProblemOf`). For a missing, mismatched, misshapen or reserved id nothing is loaded, opened or
  read.
- **It only reads.** Its three shipped files name no write of any kind (a parsed scan of the source, with planted
  writes), and the whole run passes on a database double whose every write throws.
- **It walks the removal's list.** `STORES` of `api/_utils/playerRemoval/model.js`, imported, not copied. A test fails
  if a store is in one list and not the other, or in another order, and the command itself refuses to read if they
  differ.
- **Only that player.** Each document is proven the player's from its own owner field before it is used (the removal's
  `readingOf`). A document found by the player's id whose owner is someone else, a session that is not a research form,
  a research record of another origin, an unknown subcollection, or a document the copy cannot read refuses the whole
  copy: exit 2, no file.
- **One file per run, never over another.** `scripts/output/player-export/<time>-player-copy-<uid>.json` and a short
  plain-text page of the same name ending `.txt`. Each is created only if no file of its name exists (`wx`); a taken
  name gets `-2`, `-3`. The folder is git-ignored (`scripts/output/` in `.gitignore`).
- **What it prints.** One row per store (found, and how many went in the file or why none), the id, the time and the two
  paths. Never a field's value. A failure prints the error's class and a message with addresses, keys, paths and ids
  taken out.
- **Exit codes.** 0 done; 1 failed; 2 refused; 3 nothing to copy; 4 the environment file lacks the database's
  credentials (from `scripts/loadLocalEnv.js`).
- **It never opens the shadow log**, calls no model and no search, and reads only the database's three credentials by
  name, after the id is checked.

Files: `scripts/export-player-data.mjs` (the door), `api/_utils/playerExport/model.js` (what goes in, pure),
`api/_utils/playerExport/firestore.js` (the reads). Runbook: `docs/EXPORT_PLAYER_DATA_RUNBOOK.md`.

## 4. The stores: what goes in, what stays out, and why

The fourteen stores of the removal's list, in its order. "The app's list" is `invitedPlayers/playerView.js`
`PLAYER_ANSWER`, the list of fields an invited player may read; the copy uses it through the same views the route sends
(`sessionViewOf`, `formViewOf`, `projectionOf`, the event record's `playerViewOf`), so a field added to a form or a plan
later reaches a copy only once that list names it.

| Store | In the file as | Fields that go in | Fields that stay out | Why |
|---|---|---|---|---|
| `playerNotices` | `notice` | `version`, `acceptedAt` | `userId` | Which words they accepted and when is theirs. The id means nothing to them and must not travel. |
| `playerSpendRefusals` | stays out | none | every field | Our count of the times a spend limit refused a step: a cost record. |
| `playerSpend/{uid}/ops` | stays out | none | every field | The spend ledger's reservations: a cost record. |
| `playerSpend` | stays out | none | every field | The month's spend ledger: a cost record. |
| `sharedResearchQuota` | stays out | none | every field | One day's usage counts, reset each day: a counter of ours, nothing the player made. |
| `ideaWakes` | stays out | none | every field | Why a plan is checked again: our scheduling. |
| `ideaCheckRequests` | `checkRequests` | `planId`; `open`: `at`, `session`; `recent[]`: `at`, `session`, `outcome`, `night` | `schema`, `userId`, `updatedAt`, each request's `requestId`, `wakeId`, `ruleVersion` | Asking for a check is the player's own act, with its time. The ids and the rule's version are ours. |
| `ideaChecks` | stays out | none | every field | A check's whole record: its inputs, its model calls and their cost. What a player may read of a check is its update, the next row. |
| `ideaUpdates` | `planUpdates` | `planId`, `symbol`, `night`, `at`, `result`, `health.before`, `health.after`, `line.text`, `items[]` (`kind`, `title`, `url`, `source`, `publication`, `publishedDate`, `quote`, `symbol`, `date`, `period`, `epsActual`, `epsEstimate`, `day`, `move`, `fundSymbol`, `fundMove`, `marketSymbol`, `marketMove`), `moves` (`from`, `to`, and for the stock, the fund and the market: `symbol`, `fromClose`, `toClose`, `move`), `knownAdded`, `planEnded`, `nextCheckDate` | `schema`, `updateId`, `checkId`, `userId`, `wokenBy`, `wokenMoves`, `figures`, `priceTest`, `wordsVersion`, `line.by`, `line.code`, each item's `id` and `figures`, the moves' restated closes and reasons | What each check had to tell the player. The ids, what woke the check, who wrote the line, the price test's state and the words' version are our records. |
| `ideaPlans` | `plans` | The app's list for a plan: `planId`, `rev`, `createdAt`, `updatedAt`, `status`, `ended`, `choice`, `research` (the form as it stood), `known[]`, `nextCheck` (`date`, `rule`, `what`), `health` (`state`, `at`, `reason`), `story[]` | `schema`, `userId`, `source` (ids), `wordsVersion`, `lastCheck`, `reviewDate`, `marketFacts`, `marks`, `sizing`, `bookIdeaId`, `health.strainedChecks`, `health.calmChecks`, `nextCheck.earningsSymbol`, `nextCheck.setOn`, each known fact's `source.findingId`, and what the form's row leaves out | The plan as the player reads it in the app. Everything the app's list leaves out stays out here. |
| `ideaPlanIndex` | stays out | none | every field | The count of plans followed: a counter of ours. Each plan says its own status. |
| `researchWork` | `research` | The app's list for a record, less `age`: `question`, `state`, `terminalReason`, `endedAt`, `createdAt`, `lastTurnAt`, `summary` (`text`, `at`), `answerStale`, `findings[]` (`kind`, `symbol`, `fact`, `source`, `at`, `asOf`, `status`), `nextAction` | `researchWorkId`, `userId`, `origin`, `sessionId`, `telemetry` (cost), `summaryRevisions`, findings a later finding replaced, each finding's `findingId`, `statusReason`, `supersedes` and its source's record ids, `age` | The question, the findings with their sources and dates, the summary. `age` is days counted from the moment of a read, so it would be stale in a file. A replaced finding is not shown in the app either. |
| `ideaEvents` | `history` | The event record's own player view: `kind`, `by`, `at`, `summary`, `detail` (plain values only), `removed` as reason codes | `schema`, `entryId`, `userId`, `seq`, `sessionId`, `researchWorkId`, `stepId`, `run` (model, tokens, cost), `work` (queries, links), any removed text; the whole `detail` of a kind this build does not know | The dated history as a player may read it. A detail the build cannot vouch for field by field does not leave the building. |
| `sharedResearchSessions` | `forms` | The app's lists for a session and its form: the session's `sessionId`, `status`, `exchanges[]` (`who`, `kind`, `text`, `at`, `stepId`), step counts, `question`, dates; the form's `input` (what they typed or dropped in), `premise`, `flow`, `candidates`, `context`, `choice`, `fields`, `match`, `steps`, `notes`, `route`, dates | `userId`, `shape`, `requestId`, `itemKey`, `entry`, `researchWorkId`, `adoption`, `retrieval`, `provenance`, each exchange's `exchangeId` and `lines`, request keys; the form's `cost`, `route.line` and `route.said` (the model's own line on the route), every `findingId`, each step's `costUsd`, `model` and `searches`, each note's `code` | The form as the player reads it in the app, with each step's time. Costs, model names, call counts and ids are ours. |

Readings taken, each flagged in section 9:

- The notice's acceptance and the check requests go in. Neither is "work", but each is the player's own act with its
  time, and neither holds anything of ours once the ids are out.
- The day's counts stay out, though the app shows a player their runs used today: it is a counter that resets each day,
  not something the player made.
- Three ids stay in, as the app's lists have them: a form's `sessionId`, a plan's `planId` (the same id) and a step's
  `stepId`. They let a reader match a plan to its form and a history line to its step.
- The player's own account id is in the two files' names (so two players' files can never be confused on the founder's
  machine) and nowhere inside them.
- The updates and the check requests have no list in the app yet, because no route answers a player with either. Their
  lists are in `playerExport/model.js`, named field by field.
- From a screenshot the pilot keeps the words it read, not the picture, so the copy has no picture.

## 5. Tests (all on doubles)

| File | Rows | What it holds |
|---|---|---|
| `api/_utils/invitedPlayers/notice.test.js` | 33 | The words and the version as text; the contact once, in the third paragraph; the placeholder blocks showing and accepting; a version 1 record is not an acceptance. |
| `api/forge/shared-research.invitedPlayers.route.test.js` | 106 (one new) | On the route with a real contact: an older acceptance is asked again and replaced; accepting the version before this one is refused and writes nothing (new). |
| `api/_utils/playerExport/model.test.js` | 36 | The two lists equal; each store in or out by name; every kept text in the file and no held one; nothing of a second player and no account id; each stays-out field absent by its path; the parts field for field; the order; unreadable documents; the page; the name. |
| `api/_utils/playerExport/firestore.test.js` | 23 | Each store found as the removal finds it; stay-out stores read with the field mask and never handed on; only that player, with a query that answers with others' documents; the anomalies; no write on a database whose writes throw; the source names no write. |
| `scripts/export-player-data.test.js` | 61 | The arguments; the id gate before anything is touched; the emulator gate; the run's table; the file and the page; the refusals and the nothing-to-copy runs write no file; the failure line; the two files never over another, in a temp folder; what the command loads; importing it runs nothing. |
| `api/_utils/playerRemoval/importers.census.test.js` | 7 (two new) | Who loads the removal: the copy is named with its limits (model.js only, never the deletes). Who loads the copy: its command and that command's test. Nothing loads the command but its test. |

## 6. Planted bugs

96 planted, 96 caught. Each is one change to the shipped code, run against the tests named, then put back byte for byte.
Two were not caught at first; each got a row and was planted again: an older notice version still accepted once the
contact is real (the route row above), and a history entry's detail keeping a nested value (a row in `model.test.js`).

| Proof asked for | Planted | Caught | Examples |
|---|---|---|---|
| The notice's words and version pinned as text | 10 | 10 | the version back to 1; a full stop on the title; the old button; one letter in a paragraph; a provider's name dropped; the contact back in the fifth paragraph |
| The placeholder still blocks | 8 | 8 | "ready" always true; the two placeholder checks dropped; accepting without asking "ready"; the words carried while not ready; a version 1 record counted as accepted; an older version still accepted |
| The two store lists equal | 8 | 8 | the copy loses a store; gains one; the removal gains one; the check answers "no difference"; another order unseen; an unknown store skipped |
| None of a second player's documents | 9 | 9 | the owner clause dropped, or a range; a document not proven theirs handed on; an anomaly not recorded; the ledger's ops read from another ledger; the refusals ignored |
| Each "stays out" field absent | 26 | 26 | a stay-out store put in the file; the field mask dropped; each part "as stored"; an id added to the notice, an update, a request; the record's `age` kept; an unknown kind's detail kept; the id in the file's head |
| A malformed or mismatched id reads nothing | 11 | 11 | the gate off; the confirmation not compared; the environment or the database opened first; the shape, the reserved and the exact-match checks dropped; the emulator gate off or late; an unknown flag ignored |
| No write call is ever made | 7 | 7 | an `add`, a merged `set`, an `update`; a delete, a batch and a transaction in code no test runs (the source scan catches those); a write by a computed name |
| The files: never over another, in the ignored folder | 7 | 7 | `wx` to `w`; a taken name not skipped; taken judged by one of the two files only; the page naming another file; the folder outside `scripts/output/` |
| It prints no value; nothing to copy writes no file | 6 | 6 | a document printed; the raw error printed; nothing found still writes; the page holding a form |
| Who loads what (census) | 4 | 4 | the copy loading the removal's deletes or its shadow log reader; a module of the app loading the copy or its command |

## 7. A guard list changed

`api/_utils/playerRemoval/importers.census.test.js` lists who may load the removal's folder. The prompt asks the copy
to walk the removal's own list, so the copy must load it. Three entries were added (`playerExport/model.js`,
`playerExport/firestore.js`, and the copy's test data, which uses the removal's database double), with two new rows that
hold the limits: of the removal, the copy's shipped modules load `model.js` alone, never the modules that delete; and
outside its own folder only the copy's command and that command's test load the copy. This is a change to a guard list
that the prompt did not name word for word, so it is flagged here and in the stop report.

## 8. The review

*(Filled in after the reviewer's read: see the end of this section.)*

## 9. Open, for the founder or the plan thread

1. **The `notice_needed` line still names the old button.** `Before you start, read the note on what we keep and choose
   "I understand".` It is approved copy and was not in the prompt, so it is unchanged. It needs new words.
2. **Two sets of new words a player reads need approval:** the short page that goes with the file (`pageOf` in
   `playerExport/model.js`) and the reply draft in the runbook (step 4).
3. **The readings in section 4:** the notice's acceptance and the check requests in; the day's counts out; `age` out;
   three ids in; the account id in the files' names only.
4. **A plan's `nextCheck.rule` goes in**, because the app's list for a plan names it. The prompt lists "rule versions"
   among what stays out. As stored it is the name of the rule that set the date, not a version; say if it should go.
5. **The updates have never been shown to a player by any route.** The copy sends what each check "had to tell" the
   player, on the store's own description of itself. If an update should count as shown only once a screen shows it,
   this part should stay out until then.
6. **A sent copy lives in the founder's mailbox.** The removal command cannot reach it; the runbook says to delete that
   email if the same player later asks for deletion.
7. **The game outside the research** (agent, profile, game chats) is not in the copy: the removal's list is the pilot's
   research stores, and the copy walks that list.
