# Review record: the Plans tab in the Command Center, session 1 of 2

**Date:** 23 Dec 2026. **Branch:** `claude/plans-tab`. The build record is `20261223_PLANS_TAB_SESSION1_BUILD.md`.

## 1. Verdict

| Check | Result |
|---|---|
| Fresh reviewers | Four, all on Sonnet 5.6, each on a scratch copy of the code. The first three had the go word for word and the accepted report. The fourth had the founder's rules for the read, and the list of what was found before |
| What they found | **Nothing that blocks.** 10 "should fix", and small notes |
| What was done | All 10 fixed, each with a test. For one of them (R3-1) the new row covers a part, and the whole-app build comparison covers the rest |
| The reviewers' own planted bugs | 47. 14 were not caught at first. 12 of them now are, and one can no longer be planted, because the code it was in is gone. The last (a timer hidden behind another name, slower than once an hour) is left out on purpose (section 5) |
| All planted bugs on the final code | 104 planted, 104 caught |

## 2. How it was run

| Reviewer | Looked at | Code |
|---|---|---|
| 1 | Who gets what, the one read, the notice | `ff440681b` |
| 2 | The screens: tabs, empty parts, band, sheets, words | `ff440681b` |
| 3 | The switch-off promise, the guards, whether the tests are honest | `ff440681b` |
| 4 | Only the read's hook, which I rewrote after reviewer 1 | `cf6b3ee49` |

Each finding was checked by me against the code before I changed anything. No second reviewer was asked to refute them.

## 3. "Should fix" findings

| # | What was wrong | What a player would have seen | Now |
|---|---|---|---|
| R1-1 | An invited player's "no book" was forgotten each time the Command Center closed | Today's hub for a moment, on every reopening | Kept while the app is loaded. A book, when one comes, always wins |
| R1-2 | Right after accepting the note, the tab spoke from an answer that held no numbers | "No plans yet", possibly to somebody who follows plans | The line is drawn only from the server's own numbers |
| R1-3 | Leaving in the middle of accepting forgot the request | A second request could go out, and the note showed as due after the yes | One request for each sign-in. A reopened Command Center follows it |
| R1-4 | A late answer to a closed Command Center could replace or empty what was kept | An accepted note coming back | A late answer counts for nothing, except a "not admitted" |
| R1-5 | A note with a paragraph the app could not read still counted as ready | A note with a hole in it | Not ready |
| R2-1 | "Try again" failing a second time changed nothing | No sign that the press did anything | The line goes while it asks, and comes back if it fails |
| R3-1 | The switch's own test rows compare the branch with itself, not with main | Nothing: a gap in the tests | The tab row is now held to today's exact layout. The whole-app comparison with main holds the rest, and was run on the final code |
| R3-2 | The switch-off row looked for three marks only | Nothing: a gap in the tests | It looks for every new line, and a row names the only files that may hold them |
| R4-1 | A "not admitted" that reached a closed Command Center was not passed to the open one | A tab that could go blank | The open one takes it at its next step, and sends nothing |
| R4-2 | No row for the League door's loadout page while the plans are still out and "no book" is remembered | Nothing: the code was right | A row |

One more was of the same kind as R4-1 and went with it: a "not admitted" answer to the acceptance itself was not remembered. It is now.

## 4. Small notes

**Fixed:**

- A read could go out while the app was hidden (on opening, on a change of player, after accepting). It now waits for the return.
- An older "not admitted" followed by a cut connection was forgotten.
- A connection cut while accepting was called an error of the research.
- A test that proves the book's parts are real accepted any part of the book. It is strict now.
- Three comments said slightly more than the code does.

**Left, for the founder's words** (build record, section 9): a new version of the note still says "before your first direction"; the error line and its link both say "Try again"; a screen reader hears "Plans 3".

**Left, and why:**

| Note | Why it is left |
|---|---|
| The panel is blank between the yes and the next answer | Usually a moment. No approved line exists for it, and I did not want to invent one |
| Signing out and in again in the middle of accepting allows a second request | The same note and version, accepted twice. The server decides |
| If signing in to the server never answers, the accept button stays busy until the app is loaded again | Nobody has shown that it can happen |
| After "no book" is remembered, a player who gets a book sees the pilot page until the book's read answers | The next good answer corrects it. The same rule keeps a failed read from taking the page away |
| The note's words change under a reader if a new version arrives while it is open | The server refuses the old version, so nothing wrong is accepted |
| On the wide layout, a player with no archetype sees "Nothing has been bought" at the far right of the band | It is whole and readable. A matter of taste for the founder |
| The Deploy strip steps aside on the phone's Plans tab, for the founder too | The accepted report says so |
| The pilot Overview shows how many plans are followed, not the plans | The rows are session 2 |

## 5. Planted bugs

- **Mine:** 104 planted on the final code (`6c5258570`), 104 caught. One at a time, on scratch copies. One of them, a raw colour in a new file, was first planted with a colour the theme guard does not count (it counts the app's own palette). Planted again with a palette colour, it is caught, and the new files hold no raw colour of any kind. "Caught" means a test's own check failed. A run that could not start or only ran out of time is never counted.
- **The reviewers':** those they reported as not caught were added to my list or, for the two about the tab row, turned into rows, and then planted again.

| Reviewer | Planted | Not caught at first | Now |
|---|---|---|---|
| 1 | 15 | 4 (two more change nothing a test could see) | Three caught. The fourth was in code the rewrite removed |
| 2 | 11 | 6 | Caught |
| 3 | 13, and 11 more written but not run | 3 | Two caught, one left |
| 4 | 8 | 1 | Caught |

**The one left:** a timer started through another name (`const every = globalThis.setInterval`) and slower than once an hour. It is a way to dodge the guard on purpose, not a mistake somebody makes. A plain timer is caught by two guards.

**Reviewer 3's 11 unrun ones:** ten are in my list and are caught. The other, a spare export in the words file, I did not plant.

## 6. Not checked by any reviewer

- The server's side: whether it can answer the same player differently twice, and whether accepting twice is harmless.
- A real screen reader, and a real phone. The pictures and widths are from Edge on this PC.
