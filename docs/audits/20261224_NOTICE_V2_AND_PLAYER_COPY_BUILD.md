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
  name gets `-2`, `-3`. Each is written whole or the run fails. The folder is git-ignored (`scripts/output/` in
  `.gitignore`).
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

The fourteen stores of the removal's list, in its order. **Four go in the file; ten stay out whole.**

The build prompt lists what goes in: what the player typed or dropped in, the research done for them (questions,
findings with sources and dates, the forms), the plans they follow or followed, and the checks' updates, each with its
time. Four stores hold that, and only those four go in. Three of the ten that stay out hold something of the player's
that the list does not name (the notice's acceptance, the "check now" requests, the dated history). The first build put
those three in on the builder's own reading; the review showed the history carrying a check's internal id (section 8,
NC-1), and all three were taken out again. Whether any of them should go in is a question for the founder (section 9).

"The app's list" below is `invitedPlayers/playerView.js` `PLAYER_ANSWER`, the list of fields an invited player may
read. The copy uses it through the same views the route sends for a form, a record and a plan (`sessionViewOf`,
`formViewOf`, `projectionOf`), so a field added to a form or a plan later reaches a copy only once that list names it.

| Store | In the file as | Fields that go in | Fields that stay out | Why |
|---|---|---|---|---|
| `playerNotices` | stays out | none | every field (`userId`, `version`, `acceptedAt`) | Which version of the notice they accepted and when is an act of theirs, but not work they made, and not in the prompt's list. A question (section 9, item 2). |
| `playerSpendRefusals` | stays out | none | every field | Our count of the times a spend limit refused a step: a cost record. |
| `playerSpend/{uid}/ops` | stays out | none | every field | The spend ledger's reservations: a cost record. |
| `playerSpend` | stays out | none | every field | The month's spend ledger: a cost record. |
| `sharedResearchQuota` | stays out | none | every field | One day's usage counts, reset each day: a counter of ours, nothing the player made. |
| `ideaWakes` | stays out | none | every field | Why a plan is checked again: our scheduling. |
| `ideaCheckRequests` | stays out | none | every field (the plan, each request's time and outcome, the request and wake ids, the rule's version) | Asking for a check is an act of theirs, but not work they made, and not in the prompt's list. A question (section 9, item 2). |
| `ideaChecks` | stays out | none | every field | A check's whole record: its inputs, its model calls and their cost. What a player may read of a check is its update, the next row. |
| `ideaUpdates` | `planUpdates` | `planId`, `symbol`, `night`, `at`, `result`, `health.before`, `health.after`, `line.text`, `items[]` (`kind`, `title`, `url`, `source`, `publication`, `publishedDate`, `quote`, `symbol`, `date`, `period`, `epsActual`, `epsEstimate`, `day`, `move`, `fundSymbol`, `fundMove`, `marketSymbol`, `marketMove`), `moves` (`from`, `to`, and for the stock, the fund and the market: `symbol`, `fromClose`, `toClose`, `move`), `knownAdded`, `planEnded`, `nextCheckDate` | `schema`, `updateId`, `checkId`, `userId`, `wokenBy`, `wokenMoves`, `figures`, `priceTest`, `wordsVersion`, `line.by`, `line.code`, each item's `id` and `figures`, the moves' restated closes and reasons | What each check had to tell the player. The ids, what woke the check, who wrote the line, the price test's state and the words' version are our records. |
| `ideaPlans` | `plans` | The app's list for a plan: `planId`, `rev`, `createdAt`, `updatedAt`, `status`, `ended`, `choice`, `research` (the form as it stood), `known[]`, `nextCheck` (`date`, `rule`, `what`), `health` (`state`, `at`, `reason`), `story[]` | `schema`, `userId`, `source` (ids), `wordsVersion`, `lastCheck`, `reviewDate`, `marketFacts`, `marks`, `sizing`, `bookIdeaId`, `health.strainedChecks`, `health.calmChecks`, `nextCheck.earningsSymbol`, `nextCheck.setOn`, each known fact's `source.findingId`, and what the form's row leaves out | The plan as the player reads it in the app. Everything the app's list leaves out stays out here. |
| `ideaPlanIndex` | stays out | none | every field | The count of plans followed: a counter of ours. Each plan says its own status. |
| `researchWork` | `research` | The app's list for a record, less `age`: `question`, `state`, `terminalReason`, `endedAt`, `createdAt`, `lastTurnAt`, `summary` (`text`, `at`), `answerStale`, `findings[]` (`kind`, `symbol`, `fact`, `source`, `at`, `asOf`, `status`), `nextAction` | `researchWorkId`, `userId`, `origin`, `sessionId`, `telemetry` (cost), `summaryRevisions`, findings a later finding replaced, each finding's `findingId`, `statusReason`, `supersedes` and its source's record ids, `age` | The question, the findings with their sources and dates, the summary. `age` is days counted from the moment of a read, so it would be stale in a file. A replaced finding is not shown in the app either. |
| `ideaEvents` | stays out | none | every field (each entry's kind, time, summary and detail; its run, its work, its ids) | The dated history of forms and plans. No route shows it to a player yet; a check's entry holds the check's id and what woke it, which are ours (NC-1); and it is not in the prompt's list. What happened to a plan is in the plan's own `story`, and each step of a form is in the form with its time: both go in. A question (section 9, item 2). |
| `sharedResearchSessions` | `forms` | The app's lists for a session and its form: the session's `sessionId`, `status`, `exchanges[]` (`who`, `kind`, `text`, `at`, `stepId`), step counts, `question`, dates; the form's `input` (what they typed or dropped in), `premise`, `flow`, `candidates`, `context`, `choice`, `fields`, `match`, `steps`, `notes`, `route`, dates | `userId`, `shape`, `requestId`, `itemKey`, `entry`, `researchWorkId`, `adoption`, `retrieval`, `provenance`, each exchange's `exchangeId` and `lines`, request keys; the form's `cost`, `route.line` and `route.said` (the model's own line on the route), every `findingId`, each step's `costUsd`, `model` and `searches`, each note's `code` | The form as the player reads it in the app, with each step's time. Costs, model names, call counts and ids are ours. |

A store that stays out is read with the removal's field mask (the owner fields only), counted for the command's table,
and never loaded.

Notes on the four that go in:

- Three ids stay in, as the app's lists have them: a form's `sessionId`, a plan's `planId` (the same id) and a step's
  `stepId`. They let a reader match a plan to its form, and a form's exchange to its step.
- The player's own account id is in the two files' names (so two players' files can never be confused on the founder's
  machine), and so in the one line of the page that names its file. It is nowhere in the JSON file's contents. No
  other player's id is anywhere.
- The updates have no list in the app yet, because no route answers a player with one. Their list is in
  `playerExport/model.js`, named field by field.
- A document without the fields every document of its store has (a session with no form, a record with no state, a
  plan or an update with no id or time) refuses the whole copy, named by its path (NC-4).
- From a screenshot the pilot keeps the words it read, not the picture, so the copy has no picture.

## 5. Tests (all on doubles)

| File | Rows | What it holds |
|---|---|---|
| `api/_utils/invitedPlayers/notice.test.js` | 33 | The words and the version as text; the contact once, in the third paragraph; the placeholder blocks showing and accepting; a version 1 record is not an acceptance. |
| `api/forge/shared-research.invitedPlayers.route.test.js` | 106 (one new) | On the route with a real contact: an older acceptance is asked again and replaced; accepting the version before this one is refused and writes nothing (new). |
| `api/_utils/playerExport/model.test.js` | 44 | The two lists equal; each store in or out by name; every kept text in the file and no held one; nothing of a second player and no account id; the three stores the list does not name stay out; each stays-out field absent by its path, and planted in the stored document; an update field for field; the order; unreadable documents; the page; the name. |
| `api/_utils/playerExport/firestore.test.js` | 23 | Each store found as the removal finds it; stay-out stores read with the field mask and never handed on; only that player, with a query that answers with others' documents; the anomalies; no write on a database whose writes throw; the source names no write. |
| `scripts/export-player-data.test.js` | 64 | The arguments; the id gate before anything is touched; the emulator gate; the run's table; the file and the page; the refusals and the nothing-to-copy runs write no file; the failure line; the two files never over another, in a temp folder; what the command loads; importing it runs nothing. |
| `scripts/export-player-data.shortWrite.test.js` | 6 | The two files are written whole: a write that takes less than it was given is carried on, and one that takes nothing fails the run. |
| `api/_utils/playerRemoval/importers.census.test.js` | 7 (two new) | Who loads the removal: the copy is named with its limits (model.js only, never the deletes). Who loads the copy: its command and that command's test. Nothing loads the command but its two tests. |

## 6. Planted bugs

**105 planted on the final code, 105 caught.** Each is one change to the shipped code, run against the tests named,
then put back byte for byte. The whole list was run again after the review's fixes, so no result is from older code.

Three were not caught the first time they were planted. Each got a row and was planted again:

- an older notice version still accepted once the contact is real (before the review; a row on the route);
- a history entry's detail keeping a nested value (before the review; since removed with the history);
- a research record with no time passing as whole (on the final run: 104 of 105 caught; the row "a research record
  with no time" was added, and the fifteen of that group were planted again, 15 of 15 caught). The other ninety were
  not run again after that row, since a row added to a test cannot make a caught bug pass.

| Proof asked for | Planted | Caught | Examples |
|---|---|---|---|
| The notice's words and version pinned as text | 10 | 10 | the version back to 1; a full stop on the title; the old button; one letter in a paragraph; a provider's name dropped; the contact back in the fifth paragraph |
| The placeholder still blocks | 8 | 8 | "ready" always true; the two placeholder checks dropped; accepting without asking "ready"; the words carried while not ready; a version 1 record counted as accepted; an older version still accepted |
| The two store lists equal | 8 | 8 | the copy loses a store; gains one; the removal gains one; the check answers "no difference"; another order unseen; an unknown store skipped |
| None of a second player's documents | 9 | 9 | the owner clause dropped, or a range; a document not proven theirs handed on; an anomaly not recorded; the ledger's ops read from another ledger; the refusals ignored |
| Each "stays out" field and store absent | 20 | 20 | each of the three stores of the player's put back in; a cost store put in; the field mask dropped; each part "as stored"; an id added to an update; the record's `age` kept; the id in the file's head |
| An unreadable document refuses the copy | 12 | 12 | the check dropped; a session passing with no form, no id or no time; a record with no state; a plan or an update with no id or time; the refusal lines dropped |
| A malformed or mismatched id reads nothing | 11 | 11 | the gate off; the confirmation not compared; the environment or the database opened first; the shape, the reserved and the exact-match checks dropped; the emulator gate off or late; an unknown flag ignored |
| No write call is ever made | 7 | 7 | an `add`, a merged `set`, an `update`; a delete, a batch and a transaction in code no test runs (the source scan catches those); a write by a computed name |
| The files: whole, never over another, in the ignored folder | 10 | 10 | `wx` to `w`; a taken name not skipped; taken judged by one of the two files only; the page naming another file; the folder outside `scripts/output/`; a short write taken for a whole one; bytes counted as characters |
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

One fresh reviewer on another model (Sonnet 5.6) read commit `f45d6c280` on a snapshot that leaves `scripts/experiments`
out (checked absent, with no exam-named file in it), with a file list, the build prompt's letter word for word and the
builder's own limits. It ran the seven targeted test files (284 rows passed) and two probe rows of its own, and changed
no shipped file. Its transcript was read call by call afterwards (49 calls): it never ran either command, read no
`.env` file, and searched only named folders inside the snapshot. It read one folder beyond its list
(`api/_utils/directionPlans`) and listed `api/_utils`, both inside the snapshot.

It found no blocker, and eight findings. Each was checked against the code by the builder before anything changed.

| Id | Finding | Checked | What was done |
|---|---|---|---|
| NC-1 | A check's entry in the history carried the check's internal id and what woke it into the file. The seed had no such entry, so no row could see it. | True: the event record's view hands `check_ran`'s `woke` and `checkId` back as stored. | The history stays out whole. With it, the two other stores the prompt's list does not name (the notice's acceptance, the check requests). The seed gained a check's entry. Raised as a question. |
| NC-2 | The runbook said to reply to the player's message; a reply can go to another address than the sender shown. | True. | Step 4 now says: a new email, the address pasted from Firebase, nothing in Cc or Bcc. |
| NC-3 | The file writer ignored how many bytes a write took, so a short write could be called whole. | True (by its probe and by reading). | The writer carries on from where a write stopped and fails if a write takes nothing. A test file of six rows; three planted bugs. |
| NC-4 | A near-empty document (a session with no form, a record with its owner's fields alone) went in the file. | True. | Each store that goes in names the fields every document of it has; one without them refuses the copy. Thirteen rows. |
| NC-5 | Two claims in this record were not borne out: a history line cannot be tied to its step, and no route sends the history. | True. | Both claims are gone with the history; the history's status is stated in section 4 and asked in section 9. |
| NC-6 | The runbook read "NOTHING FOUND" as "nothing kept", omitting "this is not the live database". | True. | The row now names all three causes and says not to tell a player "nothing is kept" on that line alone. |
| NC-7 | The `notice_needed` line still names the old button. | True, and already listed. | Unchanged; section 9, item 1. |
| NC-8 | The row "the fixture plants each of those fields" checked about ten paths. | True. | The row now checks every listed path against the stored document, and names the three a view makes at a read. |

The reviewer did not re-run the planted bugs or the full suite; both were run by the builder on the final code.

## 9. Open, for the founder or the plan thread

1. **The `notice_needed` line still names the old button.** `Before you start, read the note on what we keep and choose
   "I understand".` (`api/_utils/sharedResearch/copy.js:65`). It is approved copy and was not in the prompt, so it is
   unchanged. It needs new words before the contact is filled in.
2. **Three stores of the player's stay out because the prompt's list does not name them. Should any go in?**
   - *The notice's acceptance* (which version, and when). Recommendation: in. It is two fields, theirs, and holds
     nothing of ours. The change is one entry in `COPY_STORES` and a two-field list.
   - *The "check now" requests* (the plan, each request's time and how it ended). Recommendation: in, without the
     request and wake ids and the rule's version. Same size of change.
   - *The dated history.* Recommendation: out until a screen shows it to players. Then it needs its own list per kind
     of entry, because the event record's player view passes a check's id and wake codes through (NC-1).
   The row "the four stores the build prompt's list names go in; the other ten stay out whole" in `model.test.js` is
   where each of these decisions would show.
3. **Two sets of new words a player reads need approval:** the short page that goes with the file (`pageOf` in
   `playerExport/model.js`) and the email draft in the runbook (step 4).
4. **A plan's `nextCheck.rule` goes in**, because the app's list for a plan names it. The prompt lists "rule versions"
   among what stays out. As stored it is the name of the rule that set the date (for example `next_report`), not a
   version; say if it should go.
5. **The updates have never been shown to a player by any route.** The prompt's list says "the checks' updates they
   were shown", and the copy sends what each check had to tell the player, on the store's own description of itself.
   If an update should count as shown only once a screen shows it, this part should stay out until then.
6. **A sent copy lives in the founder's mailbox.** The removal command cannot reach it; the runbook says to delete that
   email if the same player later asks for deletion.
7. **The game outside the research** (agent, profile, game chats) is not in the copy: the removal's list is the pilot's
   research stores, and the copy walks that list.
8. **The review threshold.** `docs/BUILD_RULES.md` makes a fuller review mandatory for a change of ten files or more,
   with every finding handed to a second reviewer told to refute it. The prompt asked for one fresh reviewer, and that
   is what ran: the findings were checked against the code by the builder, not by a second reviewer. The change touches
   more than ten files, most of them tests and fixtures that carry the notice's version. Said here so the plan thread
   can ask for the fuller pass if it wants one.
