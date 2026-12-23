# Review record: the Plans tab in the Command Center, session 2 of 2

**Date:** 23 Dec 2026. **Branch:** `claude/plans-tab-2`. The build record is `20261223_PLANS_TAB_SESSION2_BUILD.md`.

## 1. Verdict

| Check | Result |
|---|---|
| Fresh reviewers | Four, all on Sonnet 5.6, each on a scratch copy of the code, each with the go, the server's answers, the contract and the accepted report to judge by. The fourth read only the fixes made after the first three |
| What the first three found | **One that blocks.** 14 "should fix", and small notes. What two or three of them found is counted once |
| What the fourth found in the fixes | Three "should fix", one of them made by a fix, one between "small" and "should fix", and four small ones |
| What was done | All of it fixed, each with a test. What is left is in section 5 |
| The reviewers' own planted bugs | 98. 19 were not caught at first. 17 of them now are. The other two change nothing a player could see |
| All planted bugs on the final code | 184 planted, 184 caught |

## 2. How it was run

| Reviewer | Looked at | Code |
|---|---|---|
| 1 | The client, the run's loop and the hook | `7b906c8a7` |
| 2 | The screens: box, run, board, a plan's page, words, keyboard | `7b906c8a7` |
| 3 | The switch-off promise, the guards, whether the tests are honest | `7b906c8a7` |
| 4 | The fixes | `250b96a8a` |

I checked each finding against the code before changing anything. No second reviewer was asked to refute them. What I changed after reviewer 4 was read by nobody else; it is held by tests and by planted bugs.

## 3. The one that blocks

| # | What was wrong | What a player would have seen | Now |
|---|---|---|---|
| R1-1 | If the tab's first read came back while the app was hidden, nothing moved the run on the return. Two orders of the same kind: a start answered while hidden, and the Command Center opened again, each followed by a failed read | A run that stands still, with no line and no "Try again", until they left and came back once more | On the return the run is read once and moved from there. A failed read of the tab no longer holds the run up. Three rows |

## 4. "Should fix" findings

| # | What was wrong | What a player would have seen | Now |
|---|---|---|---|
| R1-2 | An advance lost while the phone was away threw away the newer read made on the return | "The connection dropped", with an old state, though the connection was back | The newer read is drawn and the run goes on. If the connection really is gone, the read says so |
| R1-3, R2, R3 | A start whose answer was cut, but which the server had taken, kept its words and its id | Their words still in the box. Pressing Find plans again brought back the finished run and started nothing | The run is known by its words. The words go, and the next press is a new one |
| R1-4 | A read of the tab (after Follow, say) cut short the five seconds, and the wait the server had asked for | Nothing, but the server would be asked too often | The wait is kept, also when the Command Center closes and opens |
| R1-5 | "Too many requests" on a retry dropped the id of the first press | In a rare order, a second run counted for one press | The id is kept |
| R2 | After Follow, Stop, Back or "Try again" the keyboard's place was lost, and nothing told a screen reader what had happened | A keyboard user starts again from the top of the page | Each goes to a named place, and what Follow or Stop did is said |
| R2 | A row that moved to another group took the keyboard's place | Letters typed in the box went nowhere | The place is given once, on coming back, and never again |
| R2, R3 | A missing fact was drawn as the word "null" | "null" beside a real fact | Nothing is drawn for it. Every screen is drawn with each fact left out in turn, and no hole is left |
| R2, R3 | A plan's page said "Try again" twice after a cut | "The connection dropped. Try again." and then a "Try again" link | The approved line without those words, and the one link |
| R2 | The board said "No plans to choose from right now." while three plans' last ticks were lighting | Two lines that contradict each other for a second | It is said only when there truly are none |
| R2, R3 | An offered direction was forgotten on another tab, so its retry was a new press | A second run could be counted | The pick stays, and the retry sends the same press |
| R2 | Arrow keys onto the Plans tab jumped into the open plan | The tabs could not be walked with the keyboard | The open page takes the keyboard's place only when it is opened |
| R3 | A run that ended while the app was hidden lit its ticks on the return | A small show of something long over | Drawn as it is, at once |
| R3 | One row that holds the switch-off promise let more words through than it had to | Nothing: a gap in the tests | Only the five words today's Command Center already uses are let through |
| R3 | The ticks were tested on the wide layout only | Nothing: a gap in the tests | Both layouts |
| R4-1 | Made by the fix of R1-2: a slow read that a newer answer had already overtaken still counted as "on its way", so a cut after it was not said | A run that stands still with its figure moving, and no line | Such a read counts for nothing. The cut is said at once |
| R4-2 | A run cut, and then found finished by a read of the whole tab | "The connection dropped. This is the last update we have." over a finished run | The line goes |
| R4-3 | A start refused because a run is there already, or because the month is used, turned the box off with the keyboard's place in it | The place is lost | The panel takes it. Checked in Edge too |
| R4-4 | The server saves a plan's parts before it dates the run, so two states with one date can hold different parts, and the older could be drawn | A lit tick going dark for a moment | Fewer parts at the same date is older, and is dropped |

## 5. Small notes

**Fixed:**

- An older answer could be drawn over a newer one.
- "Your agents are still working on your last direction." stayed after that run had ended, when the tab's own read was the one that said so.
- Signing out and in again in the middle of an advance could send a second one.
- A late advance of the run before could take the new run's place in what is kept for the next opening.
- The arrangement of the board was lost on another tab.
- Two lines were drawn for one refusal.
- A paused run said "Keep this page open" for a moment on opening.
- A tick that was lighting could go dark when the server filled an earlier part.
- The boxes were drawn again from nothing as a run ended.
- A made-up run with one failed plan did not carry the server's line for it.
- Two comments claimed more than any test holds.
- A wait the server asked for was not kept when it was asked of a read, or of the run before.
- A late read could bring back a run the tab no longer holds.
- Ticks could be played after a return when an advance landed before the return's own read.
- On a return with a read of the tab owed, the browser's second signal sent one more request. I found this one while fixing the others.

**Left, for the founder** (build record, section 8): the lines that are new, and when a finished plan leaves the run.

**Left, and why:**

| Note | Why it is left |
|---|---|
| The whole tab is also read after Follow, Stop and accepting, and on a return with no run in flight | The go's list has three moments. These four change the counts, or may have been missed while away. Said in the build record |
| Right after a Follow, before the tab is read again, a quick Back shows the followed half without the new plan | A moment, until the read lands. The screen does not make up a row the server has not sent |
| Signing out and in again in the middle of a cut start forgets the press | The words go too. If its run is still going, the server refuses a second one |
| If signing in to the server never answers, a request can wait with no end | Nobody has shown that it can happen. The same note as in session 1 |

## 6. Planted bugs

- **Mine:** 184 planted on the final code, 184 caught: my own, every one the reviewers got past the tests, and each fix taken out again. Four were caught only after I had added the test that was missing; the code was right each time. Two more were controls that change nothing, and as they should, no test noticed them. One at a time, on scratch copies. "Caught" means a test's own check failed. A run that could not start or only ran out of time is never counted.
- **The reviewers':**

| Reviewer | Planted | Not caught at first | Now |
|---|---|---|---|
| 1 | 24 | 1 | Caught |
| 2 | 24 | 2 | Caught |
| 3 | 20 | 10 | Eight caught. Two change nothing a player could see: with reduced motion a card still knows where it came from, but the move takes no time |
| 4 | 30 | 6 | Caught. One more was caught only by running out of time, so its row now makes a check of its own |

## 7. Not checked by any reviewer

- The server's second session: the tab's own read does not exist yet, so its names are assumed.
- A real screen reader, and a real phone. The pictures, the widths and the recording are from Edge on this PC.
- Whether Follow, Stop and the run's own requests together can pass the server's ten a minute. The loop keeps to eight.

## 8. The fifth reviewer, after the acceptance (23 Dec 2026)

The plan thread asked for one fresh reviewer on another model, to read what no reviewer had read: the fixes made after the fourth review, and the three changes that followed the acceptance. It was Sonnet 5.6, on a scratch copy, read-only for this repository, with the diff since the commit the fourth reviewer read.

**Nothing in the code on this branch blocks.** One finding would block if a sentence that is still missing turned out to be short. All eight are fixed with tests; the first also needed a real browser to show it. Findings 1, 2 and 8 are fixed in the step that is not on this branch yet, the other five on it.

| # | Finding | How serious | What was done |
|---|---|---|---|
| 1 | Stop asks first: with a short sentence, on a wide screen, the second click of a double click landed on "Stop following" and stopped the plan | Should fix, or blocks | Already closed when the report came: the sentence always takes at least the height of the button it replaces. Checked in Edge at five widths, with a one-line sentence too: no point of the old button lies on either answer, and a double click sends nothing. A test holds the height |
| 2 | Stop asks first: another tab and back while a stop is out, and the step could be opened again and outlive the answer | Should fix | The dimmed Stop opens nothing until the answer is in |
| 3 | With only followed plans, the board turned to "To choose from" before the new row could be drawn, so it was empty for a moment | Small | It turns when the row is there |
| 4 | Two reads of the tab served in the other order: a plan could be in neither place until the next read | Small | A read served before the one drawn is dropped |
| 5 | A state of the same moment could take a finished plan back to "running" | Small | A plan that ended counts as progress, so such a state is older |
| 6 | The agents' figures kept moving while the run waited up to a minute for the server's limit | Small | They rest, and move again with the next step |
| 7 | After a failed read on the return, with a step still out, the light reads did not start again until that step answered | Small | The run is read at once, and every five seconds again |
| 8 | A test's title said "or another tab" and never changed tab, which is how finding 2 got past | Small | The test does both now |

Findings 1, 2 and 8 are about "Stop asks first", which is not on this branch until its sentence is here (section 11 of the build record). *Later on 23 Dec: the sentence came and the step is on the branch, with the three fixes in it (section 12 of the build record).*

**A second look.** The fixes were new code that only their author had read, so the same reviewer read them too. Nothing blocks and nothing is a "should fix". Three small findings, all fixed with tests:

| Finding | What was done |
|---|---|
| The fix of finding 6 took away the line that asks the player to keep the page open, for as long as the run waited | The figure rests and the line stays |
| The same fix let the figure rest while a step was still running, when only the read of the run was told to wait | It rests only when no step is out |
| A dropped read of the tab also cancelled older reads still on their way | It cancels none |

One more came from my own check after the push: a dropped read on the return could leave the run still until the next focus, if the server ever answered with an older state than one it had already given. The run is read then, as after a failed read.

And one from reading the server's own code, once it was on `main`: it reads the rows before the run, so a plan that finished in between was in neither place until the player came back. It was reproduced first. Now it stays in the run and the tab is read once more (section 11 of the build record).

**These last fixes have been read by no reviewer.** They are held by their tests and by planted bugs.

**Asked as a question, and left as it is:** when the player has picked "Following", a plan that lands shows only in the count of "To choose from". The board does not leave the half the player chose.

### Planted bugs

| Whose | Planted | Caught at first | After |
|---|---|---|---|
| The fifth reviewer's | 31 | 25 | Four of the six missed had no test. They have one now, and are caught. The other two change nothing a player could see |
| The fifth reviewer's, in the second look | 18 | 14 | The four missed had no test. They have one now, and are caught |
| Mine, against this round's code | 72 | 59 | Nine had no test and have one now, and are caught. The other four change nothing a player could see; two of those showed a line that did nothing, and it is gone |
| The earlier ones that touch the same files, again | 130 | 130 | Some of them aimed at lines this round rewrote, and were fitted to the new ones |

The reviewer also ran 6,000 random orders of answers, failures and hidden spells against the loop and the hook: no plan in both places or in neither, no request while hidden, no stall and no runaway reads, as long as the reads are served in the order asked. The other order is finding 4. In the second look they ran 6,000 more in each order, with failed plans, waits, cut connections and the hub closed and opened again: no plan in both places or in neither. One board was left out of date until the next read, after a Follow that was answered once the hub had been closed and opened again; that is older than this round, and the next read puts it right.
