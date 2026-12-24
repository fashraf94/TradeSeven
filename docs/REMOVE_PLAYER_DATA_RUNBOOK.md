# Removing one invited player's data, by hand (runbook)

**What this is.** The pilot's notice tells an invited player: *"Want it gone? Ask and we delete it, and tell you when
it is done. Either way, write to [contact]."* (its words since version 2, 24 Dec 2026). When one writes, you follow
this page. A player who asks for a copy instead gets `docs/EXPORT_PLAYER_DATA_RUNBOOK.md`. The command is
`scripts/remove-player-data.mjs` (ruling R7 of 17 Dec 2026). The build record is
`docs/audits/20261221_PLAYER_REMOVAL_BUILD.md`, and its review is `docs/audits/20261221_PLAYER_REMOVAL_REVIEW.md`. It
deletes the research data the pilot keeps for that one player, and nothing of the game's.

**The live run is always your own go.** You type the commands yourself, on your own machine, in your checkout of
`main`, in a fresh terminal opened in the repository folder. The command reads its credentials from your `.env.local`
by name: the three `FIREBASE_…` lines for the database, and `GCS_CREDENTIALS` for the shadow log (the research route's
record of each model call). Never paste a credential into a chat or a file. **Run every step of one removal on the same
machine, in the same checkout**: the command keeps a checkpoint there that its reruns read (step 3).

- If a `FIREBASE_…` line is missing, it stops with **`CREDENTIALS NOT READY — nothing was read, nothing was written`**
  (exit code 4). Fix `.env.local` and start again.
- If the terminal has an emulator setting (`FIRESTORE_EMULATOR_HOST` or `STORAGE_EMULATOR_HOST`), it refuses before
  reading anything: this command removes live data only. Open a fresh terminal.
- Its `database` line names the live project your `.env.local` names, without printing it.

**What you need.** The player's **account id** (uid): Firebase Console → **Authentication** → **Users**, find their
email, copy the **User UID** (28 characters). Paste it from there into each command; it goes in twice. Don't retype it.

---

## 1. Take the id out of `INVITED_PLAYER_UIDS`, redeploy, and wait

1. Vercel → the project → **Settings** → **Environment Variables** → `INVITED_PLAYER_UIDS` (**Production**) → **Edit**.
   Delete their id and the comma beside it. Check what is left: ids separated by commas, no spaces, nothing else. **One
   malformed entry locks every invited player out**, so read the list once more before you save. If theirs was the only
   id, delete the variable rather than leaving it empty (a missing variable admits nobody, as an empty one does).
2. **Deployments** → the latest Production deployment → **⋯** → **Redeploy**. Wait until it says **Ready**.
3. **Then wait ten minutes more.** A research step the player started before the redeploy can still finish and write
   (its plan, its counts, its log line). Removing data before that write lands means it comes back. A step runs for at
   most 30 seconds (the route's `maxDuration`), so ten minutes is a wide margin.

From the redeploy on, the player gets the same "not found" as someone who was never invited. They can still sign in:
this page does not close their account (see step 5).

**Never put a removed player's id back** until their removal has ended in `left: 0`, or a session has closed it (step
4). The command reads "the notice is still here" as "no removal has deleted anything yet"; a player let back in would
accept the notice again, and a later run could then miss the shadow log lines an unfinished removal left behind. If a
removed player is ever invited again and later asks again, that is a new removal: run all of it on one machine too.
A removal that ended `left: 0` is closed on its machine (step 4), and the new one does not read its checkpoint. One
that a session closed is not: tell the session before the new removal, because a run on that machine would still read
the old checkpoint (and refuse if the two together span more than a year).

## 2. Run the plan, and read it

```powershell
node scripts/remove-player-data.mjs --uid THEIR_ID --confirm-uid THEIR_ID
```

It deletes nothing. It prints:

- one row per store with the number of documents it found, and the total;
- the player's first and last activity, and where it came from: their sessions and events, a checkpoint an earlier
  run kept on this machine (step 3), or both;
- the shadow log on those days (an hour's margin each side): the files listed, the player's research files by name,
  and a count of the player's lines from the game.

It also writes a manifest of the documents' paths and the files' names (ids only, no field values) under
`scripts/output/player-removal/`, which git ignores.

**First, on this first plan: the `playerNotices` row must say 1.** An invited player accepts the notice before anything
else of theirs is written. If the plan says **`NOTHING FOUND`** or **`NO NOTICE`**, stop. The id is wrong (copy it again
from the console), or your `.env.local` names another project. Do not go on to step 3.

Then read it like this:

- **Rows of counts and no `REFUSED` line:** go on to step 3.
- **A `REFUSED` line:** stop. Nothing was deleted, and no flag overrides a refusal. Each line names the document or the
  file and why:
  - a session that is not a research form, or a record from another part of the app. This account has a history outside
    the pilot, as yours and the test account do.
  - a document at their id whose owner is someone else.
  - a shadow log file that holds their line beside someone else's.
  - a shadow log file that could not be read. Run the plan again in a few minutes. If it repeats, the shadow log's
    credential may not be able to read files.
  - a session or an event of theirs with no date: the days to search cannot be read.
  - more shadow log files on those days than one run reads, with the count per day; or an activity longer than a year.
    While the stores are still there, the line offers `--no-shadow`, which removes them now and leaves the shadow log
    out. That receipt never says `left: 0`, and its shadow log then needs a session (step 4), so you cannot send the
    reply until a session closes it.
  - `--days` for a player who, by all the command can read, ran no step. If an earlier receipt of theirs names shadow
    days, bring it to a session; otherwise run the same command without `--days`.
  - a file under `scripts/output/player-removal/` named as this player's checkpoint or close that is not one
    (another player's, or not JSON). Nothing was read from the database. Do not edit or delete the file.

  Bring the line to a session.
- **"this player's lines from the game on these days: N file(s)":** the player also used a game feature (the workshop,
  the set analysis, the screener chat or the agent chat). Those lines hold what they typed. This removal keeps them:
  they are the game's, not the pilot's. The reply in step 6 says so.
- **"shadow log  nothing to search":** they accepted the notice and never ran a research step: the notice is still
  there with no session and no event of theirs, or an earlier run's checkpoint says it was. There is nothing of theirs
  to search.
- **`FAILED`** (exit code 1): nothing was deleted (a plan never deletes). Run the plan again. If it fails the same way
  twice, stop and bring the line to a session.

## 3. Run it with `--go`

```powershell
node scripts/remove-player-data.mjs --uid THEIR_ID --confirm-uid THEIR_ID --go
```

It starts with a plan of its own, headed `PLAN for --go (the deletes follow it)`. It deletes the player's research files
in the shadow log first, then the documents, store by store, in batches: the sessions and the events last, once
everything else counted 0 again. Each document and each file is deleted only at
the version the plan read. If one was written since, the command stops with **`FAILED`** (exit code 1).

**The checkpoint.** Before its first delete, it writes a file under `scripts/output/player-removal/`, named
`…-checkpoint-THEIR_ID.json`: the window of the player's activity its plan read (or that they ran no step), the id and
the time, nothing else. Every later run of the command for that id on this machine reads it, so a rerun still knows
which days of the shadow log to search after the player's sessions and events are gone. **Keep that folder, and run
every rerun on this machine.** If the file cannot be written, the command stops with `FAILED` before deleting anything.
A run that ends `left: 0` then writes `…-closed-THEIR_ID.json` there (the id, the time and the receipt's file): the
removal is closed on this machine, and no later run is dated by a checkpoint from before it.

A `FAILED` line names the error's kind and a cleaned message (no addresses, keys, paths or ids; a folder name with a
space can leave its last word). The line under it says
what to do:

- **"Nothing was deleted."** Nothing was. Run the same command again.
- **"Some documents or files may already be deleted."** Run the same command again, on this machine: it reads the
  checkpoint, plans afresh and finishes the job. Its plan will say `NO NOTICE`, because the notice is deleted first,
  and its activity may come from the checkpoint. On a rerun both are expected.

If it fails the same way twice, stop and bring the line to a session.

## 4. Read the receipt

The receipt has one row per store (**found**, **deleted**, **left**), then the shadow log's row, its **`shadow days`**,
the start and end times, and a last line:

- **`left: 0`** (exit code 0): done. Every store counted again at 0, and the shadow log was searched on every day of the
  activity this run read from the player's own sessions and events and this machine's checkpoint (or the player ran no
  step, so there was nothing of theirs to search). **This, or a session that closes the removal, is the only thing
  that lets you send the reply.** The receipt has a `closed` line: the removal is closed on this machine. The same
  command run again afterwards finds 0 and names that close (its time and file), without `left: 0`; that is expected,
  and the reply goes on the receipt that ended `left: 0`.
- **`left:` and what is still held** (exit code 3):
  - **store names**, or **"… kept so that the same command run again still dates the shadow log"**, or **"the shadow
    log (… run the same command again)"**: something was written after the plan (a late step), or a file came back.
    The checkpoint, and the sessions and events the command keeps while anything else is left, let a rerun on this
    machine find the player's days. Wait ten minutes and run the same command again.
  - **"the stores, kept until…":** a run with `--days` that did not cover the player's days. Run again without `--days`.
  - **"the shadow log, not searched (--no-shadow)"**: run the same command again without `--no-shadow`, on this
    machine (the checkpoint keeps the days). If that is refused for its size, bring the receipts to a session.
  - **"the shadow log (… run again with --days …)"**: only after a run on days given by hand (next item). Run again with
    the `--days` it names; that run deletes what it finds, and ends as the next item.
  - **"the shadow log on any day outside …: these days were given by hand"**: on a machine without the checkpoint, once
    the player's sessions and events are gone, nothing is left to date the shadow log, so no run can check that the
    days typed are all of the player's. This never ends `left: 0`. Bring the receipts to a session. It checks that
    the days typed are every day of the **`shadow days`** line of the receipt that removed the stores (for an activity
    longer than a year that line is missing: it reads the receipt file's `activity`, first and last), and that no run
    found a file left or logged since; then it closes the removal.
  - **"the shadow log, not searched: nothing of theirs is left to date it, and this machine holds no checkpoint of
    this removal"**: this machine did not run this removal's first `--go`, or its `scripts/output/player-removal/`
    folder was deleted. Run the same command on the machine that ran this removal's first `--go`. If that cannot be
    done: if a receipt of this removal (one from after the request you are answering) ended `left: 0`, nothing is
    left to do; if none did, run with the `--days` a receipt of this removal names, then bring the receipts to a
    session. A receipt from an earlier removal of the same player does not count.
  - **"… a removal of theirs on this machine was closed at TIME (FILE) …"**: nothing of theirs is left to date the
    shadow log, and this machine closed a removal of theirs. Do not go by the time; the line's own "if the request came
    before that time" is not the test. Ask one thing: **did a `--go` you ran for this request end `left: 0`?**
    - Yes: the reply goes on that receipt (the close names its file). This is the line a clean second run ends with.
    - No: run the same command on the machine that ran this request's first `--go`, if that is another machine. If it
      was this one, or that cannot be done, bring the receipts to a session.
    - Either way, if TIME is later than this run's own `time` line (`started` on a receipt), this machine's clock
      was wrong when the close was written: bring the receipts to a session.

**Keep the folder `scripts/output/player-removal/`, and the receipt's `shadow days` line.** Once the stores are gone,
the checkpoint in that folder is what dates the shadow log for a rerun, and the receipts are what a session reads if
the folder is lost.

One row needs a word: **`playerSpend`**. Deleting the player's ledger resets their month: if they were ever let back
in, their spend this month would start again at zero.

## 5. Note what was removed, and what this cannot reach

Write one line where you keep such records: the date, the receipt's counts and its last line. Each run leaves local
files under `scripts/output/player-removal/` (ids, names, counts and times, no words): a plan manifest, a `--go`
manifest, a checkpoint, a receipt and, after `left: 0`, a close. **Keep the folder.** A later run of the same command reads the checkpoint from
it; with it deleted, a rerun can no longer date the shadow log once the sessions and events are gone, and the removal
goes back to a session (step 4).

**Removed:**

- the notice's acceptance;
- the spend refusal counts (every month);
- the month's ledger and its reservations;
- the day counter;
- the plans and their index;
- why each plan was due a check (`ideaWakes`) and the checks the player asked for (`ideaCheckRequests`);
- the research records;
- the event record;
- the research forms;
- the player's research lines in the shadow log.

**Not reached by this command:**

- **`errorLogs`.** Error entries do not carry the player's id, so they cannot be found by player.
- **The AI model's and the web search's providers.** What the research steps sent them is kept under their own terms;
  this command cannot delete it.
- **Vercel's logs.** They hold no words a player typed. Some lines carry the player's id: the spend ledger's refusal
  and charge lines, and the refusal count's failure lines. They age out on Vercel's own schedule.
- **The game, and the sign-in account.** These stay:
  - the player's agent;
  - their profile (`users/{uid}`);
  - any battle;
  - the game's lines in the shadow log (step 2);
  - the sign-in account itself.

  Closing the account entirely is a separate, larger job that this command does not do (the build record sizes it).
- **Copies kept by the platform, if they are turned on** (not checked):
  - the database's backups or point-in-time recovery;
  - the shadow log bucket's soft delete or object versions.

  Each keeps a copy for its own retention period. So does any export made before the run.

## 6. Reply to the player — DRAFT, for you to approve before it is sent

Use it only when the receipt's last line is **`left: 0`**, or a session has closed the removal (step 4). Change it
before sending if something here does not fit, for example a player who never used the game.

> **DRAFT.** We have deleted the research data we kept for you: your research forms and records, your plans and
> their checks, your usage counts, your notice record and our logs of your research steps. Your game account and what you did in the game
> (your agent, your profile and what you typed in the game's chats) are still there, and a few copies are outside what
> we can delete ourselves (the AI and search services we use keep theirs under their own terms, and our hosting logs and
> backups expire on their own), so tell us if you would like your game account closed as well.
