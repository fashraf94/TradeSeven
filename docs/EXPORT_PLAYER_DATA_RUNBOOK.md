# Copying one invited player's work to a file, by hand (runbook)

**What this is.** The pilot's notice tells an invited player: *"Want a copy? Ask and we send you a file of it, to use
wherever you like."* (its words since version 2, 24 Dec 2026). When one writes and asks for a copy, you follow this
page. The command is `scripts/export-player-data.mjs`. The build record, with the table of what goes in the file and
what stays out, store by store, is `docs/audits/20261224_NOTICE_V2_AND_PLAYER_COPY_BUILD.md`. A player who asks to have
their data deleted gets the other page, `docs/REMOVE_PLAYER_DATA_RUNBOOK.md`.

**It only reads.** The command creates, changes and deletes nothing in the database. It calls no AI model and no
search, and it never opens the shadow log. The only things it writes are two files on your own machine. Nothing in the
app calls it, and no player can.

**The live run is always your own go.** You type the command yourself, on your own machine, in your checkout of `main`,
in a fresh terminal opened in the repository folder. The command reads its credentials from your `.env.local` by name:
the three `FIREBASE_…` lines for the database, and no others. Never paste a credential into a chat or a file.

- If a `FIREBASE_…` line is missing, it stops with **`CREDENTIALS NOT READY — nothing was read, nothing was written`**
  (exit code 4). Fix `.env.local` and start again.
- If the terminal has an emulator setting (`FIRESTORE_EMULATOR_HOST`), it refuses before reading anything: this command
  copies live data only. Open a fresh terminal.
- Its `database` line names the live project your `.env.local` names, without printing it.

---

## 1. Check who is asking, and find their id

1. The request must come **from the email address on the player's own account**. Firebase Console → **Authentication**
   → **Users**, find the address the request came from. If no account has that address, do not run anything: reply
   and ask them to write from the address they sign in with. A copy is sent only to the account's own address, typed
   in by you from Firebase (step 4), because the sender shown on an email can be faked.
2. Copy that account's **User UID** (28 characters). Paste it from there into the command; it goes in twice. Don't
   retype it.

You do not need to take the player out of `INVITED_PLAYER_UIDS`, redeploy or wait. A copy holds their work as it stood
at the moment the command ran. A research step that finishes a minute later is not in it; if they ask again later, run
the command again.

## 2. Run the command, and read what it prints

```
node scripts/export-player-data.mjs --uid <id> --confirm-uid <id>
```

It prints one row per store: how many documents of theirs it found, and how many went in the file. Four stores go in
the file (their forms, their research, their plans, and what each check on a plan had to tell them). Ten stay out, and
each row says why. It never prints a field's value or a word the player wrote. Then it ends one of these ways:

| It ends with | Exit code | What it means | What you do |
|---|---|---|---|
| `the file …` and `its page …`, then `Both are whole` | 0 | The two files are written. | Go to step 3. |
| A line starting `NO NOTICE for this id`, then the two paths | 0 | Documents were found, but no accepted notice. An invited player accepts the notice before anything else is written, so this is unusual. | Check the id against the request once more before you send anything. If the id is right, bring the line to a session before sending. |
| `NOTHING FOUND for this id in any store` | 3 | No document of theirs anywhere. No file was written. | Three things can cause it: the id is wrong, your `.env.local` names a database that is not the live one, or their data was removed earlier. Check the id against Firebase first. Then check that the removal's records on your machine show a removal for this player. **Do not tell a player "nothing is kept" on this line alone**: if neither check explains it, bring the line to a session. |
| `NOTHING TO COPY` | 3 | Documents were found for the id, but no form, research, plan or update. No file was written. | Tell the player there is no work of theirs to copy yet. |
| Lines starting `REFUSED`, then `No file was written` | 2 | Something did not fit: a document of someone else's, a history from outside the pilot (your own account and the test account have one), or a document the copy cannot read. | Send nothing. Bring the lines to a session. No flag overrides a refusal. |
| `REFUSED  the uid: …` | 2 | The two ids were not the same, or not an account id. Nothing was read. | Paste the id again, twice. |
| `FAILED: …` | 1 | An error (often the network). Nothing in the database was changed. | If a file of this run is in the folder, delete it: it may not be whole. Run the command again. If it fails the same way twice, bring the line to a session. |

The two files are in `scripts/output/player-export/` (a folder git ignores, so they can never be committed):

- `<time>-player-copy-<their id>.json`: the player's work.
- `<time>-player-copy-<their id>.txt`: a short page that says what the file is and what each part holds.

A second run writes two new files and never writes over the first two. If a name is already taken, the new files get a
number at the end (`-2`, `-3`).

## 3. Read the file before you send it

1. Check the **id in the two files' names** against the User UID of the account that asked. They must be the same.
2. Open the `.txt` page and read it. It is short.
3. Open the `.json` file in a text editor and scroll through it. You are looking for anything that should not be
   there: another person's words or email address, anything that looks like a key or a password, a cost in dollars or
   an AI model's name. None of those is put in by the command, and tests hold each one out. If you see one, **send
   nothing** and bring it to a session.

## 4. Send the two files to the player

1. **Write a new email. Do not press Reply.** A reply goes wherever the message says replies should go, and that can
   be a different address from the one shown as the sender. Send from the address the notice gives as its contact.
2. In the **To** line, paste the address **copied from Firebase** (Authentication → Users, the same account whose User
   UID you used). One address, nothing in Cc or Bcc. Read it once more before you send.
3. Attach both files (the `.json` and the `.txt`). Attach them to the email itself. Don't put them on a shared drive
   or behind a link that others could open.
4. The email's words are below, as a draft for you to approve or change before the first one is sent.

> **DRAFT.** Here is a copy of your work in FantasyTrades, as it stood today: the thoughts you typed or dropped in,
> the research your agent did for you, and the plans you follow or followed. The first file is your work. The second
> is a short page that says what each part is and how to open it. It is yours to use wherever you like. If you would
> like it deleted from FantasyTrades, write back and we will delete it and tell you when it is done.

## 5. Delete the local files

Once the email is sent, delete **both** files from `scripts/output/player-export/` on your machine, and empty the
Recycle Bin. The files hold a player's own words, and your machine is not where they are kept. If you ran the command
more than once, delete every pair.

Your sent email still holds the two attachments. That is the record that the request was answered. If the same player
later asks to have their data deleted, delete that sent email too: the removal command cannot reach your mailbox.

## 6. What is in the file, in short

| In the file (part) | What it is |
|---|---|
| `forms` | Each research form: what they typed or dropped in, what the research filled in, each step and its time. |
| `research` | The research record behind each form: the question, the findings with their sources and dates, the summary. |
| `plans` | Each plan they follow or followed: the stock chosen, the research as it stood then, what was learned since, the plan's story. |
| `planUpdates` | What each check on a followed plan had to tell them. |

**Not in the file:** any other player's data or id; keys and secrets; what the research cost us and our records of each
AI model call; our counters, limits and scheduling; the shadow log; our rules' versions; ids that mean nothing to a
player. From a screenshot the pilot keeps the words it read, not the picture, so there is no picture to send. The
field-by-field table is in the build record named at the top.

**Three things of the player's are also not in the file, pending your decision:** which version of the notice they
accepted and when, each time they asked for a plan to be checked, and the dated history of their forms and plans. The
build prompt's list of what goes in does not name them, so they stay out until you say otherwise (the build record,
section 9).

**What a copy cannot reach.** The game outside the pilot's research (the player's agent, profile and game chats) is
not part of this copy: the notice speaks of the work made in the research. If a player asks for that too, bring the
request to a session.
