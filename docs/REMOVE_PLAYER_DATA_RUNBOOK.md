# Removing one invited player's data, by hand (runbook)

**What this is.** The pilot's notice tells an invited player: *"To have what we keep deleted, write to [contact]. We
will delete it and tell you when it is done."* When one writes, you follow this page. The command is
`scripts/remove-player-data.mjs` (ruling R7 of 17 Dec 2026; build record
`docs/audits/20261221_PLAYER_REMOVAL_BUILD.md`). It deletes the research data the pilot keeps for that one player, and
nothing of the game's.

**The live run is always your own go.** You type the player's id yourself, on your own machine, in your checkout of
`main`. The command reads its credentials from your `.env.local` by name: the three `FIREBASE_…` lines, and
`GCS_CREDENTIALS` when you add `--shadow`. Never paste a credential into a chat or a file. Every command below is typed
in a terminal opened in the repository folder.

**What you need.** The player's **account id** (uid): Firebase Console → **Authentication** → **Users**, find their
email, copy the **User UID** (a 28-character string). Keep it in a note: you type it twice in every command.

---

## 1. Take the id out of `INVITED_PLAYER_UIDS`, redeploy, and wait

1. Vercel → the project → **Settings** → **Environment Variables** → `INVITED_PLAYER_UIDS` (**Production**) → **Edit**.
   Delete their id and the comma beside it. Check what is left: ids separated by commas, no spaces, nothing else. **One
   malformed entry locks every invited player out**, so read the list once more before you save.
2. **Deployments** → the latest Production deployment → **⋯** → **Redeploy**. Wait until it says **Ready**.
3. **Then wait ten minutes more.** A research step the player started before the redeploy can still finish and write
   (its plan, its counts, its log line). Removing data before that write lands means it comes back. A step runs for at
   most 30 seconds (the route's `maxDuration`), so ten minutes is a wide margin.

From the redeploy on, the player gets the same "not found" as someone who was never invited. They can still sign in:
this page does not close their account (see step 5).

## 2. Run the plan, and read the counts

```powershell
node scripts/remove-player-data.mjs --uid THEIR_ID --confirm-uid THEIR_ID --shadow
```

It deletes nothing. It prints one row per store with the number of documents it found, the player's first and last
activity, and what it found in the shadow log (the research route's record of each model call) on those days. It also
writes a manifest of the documents' paths (ids only, no field values) under `scripts/output/player-removal/`, which git
ignores.

Read it like this:

- **Rows of counts and no `REFUSED` line:** go on to step 3.
- **A `REFUSED` line:** stop. It names the document and why: a session that is not a research form or a record from
  another part of the app (this account has a history outside the pilot, as yours and the test account do); a
  document at their id whose owner is someone else; a shadow log file that holds their line beside someone else's. No
  flag overrides a refusal. Bring the line to a session to look at it.
- **"this player's lines from the game: N file(s)":** the player also used a game feature (the workshop, the set
  analysis, the screener chat or the agent chat), and those lines hold what they typed. This removal keeps them: they
  are the game's, not the pilot's. Say so in the reply (step 6), or ask for a full account removal (step 5).
- **"more than one sitting reads":** the shadow log holds too many files on those days to read at once. Split the
  days, for example `--days 2026-12-20..2026-12-24` and then `--days 2026-12-25..2026-12-31`, each with `--shadow`.
- **"activity none found":** there is nothing of theirs left in the stores that date the shadow log. If an earlier run
  removed the stores but not the shadow log, give the days by hand with `--shadow --days FROM..TO`.

## 3. Run it with `--go`

```powershell
node scripts/remove-player-data.mjs --uid THEIR_ID --confirm-uid THEIR_ID --shadow --go
```

It plans again from scratch, deletes the player's research lines in the shadow log first, then the documents, store by
store, in batches. Each document is deleted only at the version the plan read: if one was written since, its batch
is refused whole and the command stops with `FAILED` (exit code 1). Whenever it stops with `FAILED`, **run the same
command again**: it plans afresh and finishes the job. Running it twice is safe; a clean second run finds 0.

## 4. Read the receipt

The receipt has one row per store: **found**, **deleted**, **left**, then the shadow log's row, the start and end
times, and a last line:

- **`left: 0`** — done. The receipt is also saved under `scripts/output/player-removal/` (ids and counts only).
- **`left:` and store names** (exit code 3) — something was written after the plan (a late step). Wait ten minutes and
  run the same command again.

One row needs a word: **`playerSpend`**. Deleting the player's ledger resets their month: if they were ever let back
in, their spend this month would start again at zero.

## 5. Note what was removed, and what this cannot reach

Write one line where you keep such records: the date, the receipt's counts and its last line. Keep or delete the two
local files under `scripts/output/player-removal/` once the line is written; they hold ids, not words.

**Removed:** the notice's acceptance, the spend refusal counts (every month), the month's ledger and its reservations,
the day counter, the plans and their index, the research records, the event record, the research forms, and the
player's research lines in the shadow log.

**Not reached by this command:**

- **`errorLogs`.** Error entries do not carry the player's id, so they cannot be found by player.
- **The AI model's and the web search's providers.** What the research steps sent them is kept under their own terms;
  this command cannot delete it.
- **Vercel's logs.** They hold no words a player typed; some lines carry the player's id (for example a spend refusal
  count). They age out on Vercel's own schedule.
- **The game, and the sign-in account.** The player's agent, their profile (`users/{uid}`), any battle, and the sign-in
  account itself stay. So do the game's lines in the shadow log (step 2). Closing the account entirely is a separate,
  larger job that this command does not do (the build record sizes it).
- **Any copy of the database made before the run** (a backup or an export, if one exists).

## 6. Reply to the player — DRAFT, for you to approve before it is sent

Use it only when the receipt says `left: 0` and the shadow log row was searched. If the plan counted lines from the
game, or anything was not reached that you want to name, change it before sending.

> **DRAFT.** We have deleted the research data we kept for you: your research forms and records, your plans, your
> usage counts, your notice record and our logs of your research steps. A few copies are outside what we can delete
> ourselves (the AI and search services we use keep theirs under their own terms, and our hosting provider's logs
> expire on their own), and your sign-in account is still open, so tell us if you would like it closed as well.
