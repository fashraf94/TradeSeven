# Build record: the Plans tab in the Command Center, session 2 of 2

**Date:** 23 Dec 2026. **Branch:** `claude/plans-tab-2`, cut from `main` at `6ccb7a14e`. **Switch:** `SHARED_RESEARCH_FORM_MODE`, still `'off'`. **Status:** draft pull request on Hold. The founder merges.

**V** = I ran it or read the named line. **A** = I assume it.

## 1. Verdict

| What the go asked to be proved | Result |
|---|---|
| 1. With the switch off, nothing changes | A whole-app build of `main` (`6ccb7a14e`) and of this branch's head: 66 files each, all 66 the same byte for byte. The head's SHA is in the pull request. The new requests are never made |
| 2. Every state of the accepted table | One test a state or more, on the phone and the wide layout. All pass |
| 3. The run, driven by the server's real answers | All 25 example answers are read, and each one that holds a run is drawn: its line, its boxes, its marks and what it left out |
| 4. One advance at a time, and the waits | Held on a clock of the test's own: never two advances out, five seconds after "busy" or no movement, one light read each five seconds while a step runs, nothing while hidden, one read on the return, a start refused in each way, a retry with the same `requestId` |
| 5. The ticks never run ahead of the server | Held with and without reduced motion. In a real browser the ticks are about 0.22 seconds apart |
| 6. The player's words are text, and never in an address | Held: markup typed in is drawn as letters, and no address holds the words |
| 7. Planted bugs, one at a time, counted | 184 planted on the final code, 184 caught. Four of them only after I had added the test that was missing |
| The full suite, once, in WSL | **1 failed**, 50,605 passed, 231 skipped, in 1,969 files. The one is a list that needs a name, and the founder's yes (section 4) |

**What is still to come from the server:** the tab's own read (`GET ?list=plans`) with its rows, counts, notice words and offered directions. The board, the offers and the notice are built from made-up answers in the shape I assumed (section 5). The switch must stay off until that read is on `main` and its names are matched.

## 2. What a player gets, with the switch on

- **The direction box.** Up to the server's limit of letters. A tap on an offered direction fills the box and starts nothing. "1 of 2 today" is the server's count. After the tap everything in the box is off until the answer comes, and the words are gone only once the server has taken them.
- **The run.** The two figures, one line for the point the run is at, one box for each company, and five parts in each box that tick as the server says they are filled. A plan that finishes leaves its box and lands on the board. One that does not finish keeps its box, with the server's reason.
- **The board.** Plans to choose from and plans followed, arranged by confidence, time span or risk.
- **A plan's own page,** the full width: its saved facts, Follow, Stop, and "Nothing has been bought". The plan page's own task fills it later.

## 3. How it is built

| Part | Where |
|---|---|
| The client: every address and every field name, in one file | `src/services/directionPlansService.js` |
| The loop that moves a run: one advance at a time, and the one timer | `src/hooks/hubPlansRun.js` |
| The tab's reads, a start, a retry, Follow and Stop | `src/hooks/useHubPlans.js` |
| What a run and the board show, as plain functions | `hub/planRunModel.js`, `hub/planBoardModel.js` |
| The ticks lighting one after another | `hub/useRunTicks.js` |
| The screens | `sections/DirectionBox.jsx`, `RunPanel.jsx`, `PlanBoard.jsx`, `PlanPage.jsx`, `PlanParts.jsx`, and `PlansTab.jsx`, which puts them together |

- **The asking.** While a run is in flight and the app is in view, one advance is out. When it answers and the run has moved, the next goes at once. After "busy", or no movement, the next waits five seconds, whatever else asks for it meanwhile. While an advance is out, the run alone is read every five seconds, so a tick can show before the step has ended.
- **Coming back.** Nothing is asked while the app is hidden. On the return the run is read once, and the asking goes on from what it says. An advance that was lost while the app was away is not called a failure: that read says where the run is.
- **Never backwards.** A state the server moved earlier than the one on screen is dropped, whichever read brought it.
- **A start whose answer never came.** The next press of the same words sends the same `requestId`. If a read of the tab shows a new run from those words, the press was taken: the words go, and the next press is a new one.
- **The whole tab is read** on opening, once after a start is answered, and once when a run ends.
- **The motion.** A tick begins only when the one before it has ended, by the motion library's own signal, not by a timer. The figure moves only while a step is running. With reduced motion everything lands together and nothing travels.
- **No new place reads the switch.** The new screens are reached only through the Plans panel, which session 1 already closed off.

## 4. Guard additions

Each a named addition. No check is loosened.

| Guard | Added |
|---|---|
| `commandCenterHub.activity.guard.test.js` | The one timer, named as the go asked: one `setTimeout` and its `clearTimeout` in the hook, handed to the loop as its clock; the loop asks for a timer at one place. Every new screen and model is held at no activity at all |
| `commandCenterHub.mount.guard.test.js` | The words that describe the hook. No name added |
| `src/theme/tokens.guard.test.js`, `motion.guard.test.js` and their two baselines | The eight new hub files and the tests' kit, each at zero |
| `hubCopy.guard.test.js` | Every new line pinned word for word |
| `portfolioHub.flagOffBundle.test.js` | The new names and files that must not be in a build with the switch off |

**One more list needs a name, and I have not added it.** `src/components/AgentForm/AgentForm.s1.jsdom.test.jsx:228-230` names every file that draws the agent's figure, so that only the battle and the League may ask for a closer framing. The run draws the two figures, so `components/CommandCenter/sections/RunPanel.jsx` must be on that list, at zero requests for a framing, as four hub files are already. This list was not among those of the accepted report's section 10, and the ruling on those was "exactly". I missed it in Phase 0: only the full suite shows it. With the one name added on a scratch copy, that file passes, 16 of 16.

## 5. Every name I assumed for the tab's read

The server's second session fixes these. Each is in `directionPlansService.js` and nowhere else.

| Field | What I read |
|---|---|
| Address | `GET /api/forge/shared-research?list=plans` |
| Top level | `plansTab`, `pilot`, `notice`, `runs`, `directionMax`, `offers`, `run`, `rows`, `counts`, `blocked` |
| `notice` | `version`, `accepted`, `ready`, `title`, `paragraphs`, `button` |
| `runs` | `usedToday`, `perDay` |
| `offers`, each | `id`, `text`, `why` |
| `counts` | `toChoose`, `following`, `max` |
| `blocked` | `code`, `message` |
| `rows`, each | `kind` (`choose` or `followed`), `sessionId` or `planId` with `rev`, `lead` (`research` or `archetype`), `symbol`, `name`, `idea`, `direction`, `answerBy`, `leaves`, `isNew`, `ended` |
| `evidence` | `level` (`thin`, `supported`, `well`), `words`, `counts`. A level without its words and counts is not drawn |
| `span` | `group` (`short`, `medium`, `longer`, `none`), `words` |
| `risk` | `word`, `usualMove`. Sorted calm, average, jumpy, then any other word, then not known |
| `test` | `line`, `percent` |
| `archetype` | `name`, `words` |
| `path` | 2 to 30 numbers, the first of them 100 |
| `health`, `lastLine` (followed plans) | `state` and `words`; `day` and `text` |

A row with no symbol, or with no id of its kind, is not drawn: it could not be named or opened. Any other field may be missing, and the row closes up around it.

## 6. New lines for the founder

These are not in the accepted report or the go. The rest are word for word as approved. Two approved lines are also used in one new place each: "You are not following any plans yet." on that half of the board, and "The connection dropped. This is the last update we have." on a plan's page.

| Line | Where |
|---|---|
| "Short", "Medium", "Longer" | The three groups when arranged by time span |
| "Your archetype" | The group for a plan the archetype leads (a later build) |
| "To choose from", "Following" | The two halves of the board, only when the server sent no counts |
| "No plans to choose from right now." | That half of the board, empty, while plans are followed |
| "Loading this plan." | A plan's page, before its facts come |
| "1 plan is ready from "…"." | The approved line for several, said of one |
| "Your agents at work", "Which plans" | Heard by a screen reader only: the names of two parts of the page |
| "done", "not yet", "not finished" | Heard only: what a tick says |

## 7. Choices I made that the go does not name

| Choice | Why |
|---|---|
| Plans that finish before the others stay in the run panel, all five ticks lit, until the run ends | The go reads the whole tab only when a run ends, and their rows come with that read |
| The whole tab is also read after Follow and after Stop | The counts and the two halves change |
| At most eight advances in any minute | The server allows ten requests of this kind in a minute, and Follow or a start need room |
| "3 plans are ready…" is said only while all three are still there to choose | After one is followed, the count would be untrue |
| The last run's result stays until the server stops sending that run | Only the server knows when it is old |
| A run the server has paused is asked about every five seconds while the app is in view | The go's own wait after no movement. The line stays, and the figures are still |
| Risk is arranged calm, average, jumpy, then any other word the server sends, then "Not known yet" | The server's words are drawn as sent, so a new one still has a place |
| When a start is refused and the box then closes for the same reason, one line is drawn, not two | The same sentence twice looks like a fault |
| The board stays as the player arranged it while the Command Center is open, through its other tabs too | Coming back to another order would be a surprise |
| After Follow and after Stop, the keyboard's place goes to the top of the plan's page, never to the Stop button that takes Follow's place | A second press of Enter must not stop what was just followed |
| On the wide layout Deploy goes under a plan's page | The page takes the full width, as ruled, and Deploy stays reachable |
| A fact the server did not send draws nothing, not even a dot or a dash | An empty place would look like a fault |
| Under 360 px the tab's count is not drawn, but it is read aloud at every width | Session 1's measuring, and ruling 5 |

## 8. For the founder and the server chat

**For the founder**

| # | Question | As built |
|---|---|---|
| 0 | May `RunPanel.jsx` go on the list of files that draw the agent's figure (section 4)? | Not added. One test is red until it is |
| 1 | Are the new lines in section 6 right? | As listed |
| 2 | Should a plan that finishes first move to the board at once, or wait for the others? | It waits in the run, all five ticks lit, until the run ends. Moving at once needs one more read of the tab each time a plan finishes |
| 3 | A plan that did not finish says "Not finished" and then the server's own line. Both? | Both |
| 4 | Stop cannot be undone: a stopped plan is never offered again. Should the player be asked first? | One tap stops it. The plan stays, to read |

**For the server chat**

| # | Point |
|---|---|
| 1 | The names in section 5. A different name is one line in one file here |
| 2 | How long will the tab's read keep sending a run that has ended? Its result stays on the screen for as long as it does |
| 3 | `movedAt` is written after a step's parts are saved, so two reads can carry the same date and different parts. The screen allows for it |
| 4 | The go says that the line for a ticker off the list has no word in it. The answer on `main` has the ticker in it (`directionPlans/lines.js:38`). The screen draws the server's line as it is, as text, and adds nothing |
| 5 | The run is asked for the next step at most eight times a minute, out of the server's ten. Follow, Stop and a start share the ten |

## 9. The pictures and the recording

Every state is drawn at four widths (320, 390, 768 and 1440 px) from made-up answers, on one page with two short recordings of a run, phone and wide: `C:\Users\fashr\Downloads\PLANS_TAB_SESSION2_SCREENS_DEC23_2026\index.html`. The page is on the founder's PC and not in the repository.

Measured in Edge on this PC, on 48 pages:

| What | Result |
|---|---|
| Text and its background | The least contrast is 4.61 to 1 |
| Anything cut off, or wider than the screen | None |
| Controls too small for a finger | None. One text is under 11 px: the app's own "New" tag |
| Time between two ticks that came in one answer | 0.21 to 0.25 seconds. With reduced motion, together |
| Frames with a plan in the run and on the board at once, or in neither | None |
| Whole reads of the tab during one run | Three: on opening, after the start, at the end |
| Requests to anything outside this PC | None |
| The keyboard's place after a start, a refused start, a cut, Follow and Back | Never lost, and after Follow never on Stop |

## 10. Never done

No request to the live site or a preview, no read or write of the live database, no deploy, no switch turned on, no model call, no search, no vendor call. Cost: $0. The pictures, the recording and the measurements come from a scratch copy on this PC, where the switch was set for that copy only.

## 11. After the acceptance, 23 Dec 2026

The plan thread accepted this session with four small changes. The sections above stay as they were written. Where this section says something else, this section is the later word.

| Change asked for | Done |
|---|---|
| 1. `RunPanel.jsx` on the list of files that draw the agent's figure | Added to `AgentForm.s1.jsdom.test.jsx`, at zero requests for a framing, with one comment line. That list and nothing else in that test. The one red test of section 1 passes now |
| 2. A plan that finishes goes to the board at once | Built. The whole tab is read once more each time a plan of the run finishes, so the first choice in section 7 and the "three whole reads" in section 9 no longer hold: a run of three plans reads it five times (on opening, after the start, and as each plan finishes) |
| 3. Stop asks first | *Since the evening of 23 Dec it is on the branch, with its sentence: section 12.* As it stood before: **built and tested, and not on this branch.** The step has three texts. Two are known: "Keep following" and "Stop following". The third, the sentence above them, is on a page that is not on this PC (`LINES_FOR_FLASH_PLANS_TAB_SESSION_2_DEC23_2026.md`), and I did not make one up. On this branch Stop still stops at the first press, as accepted |
| 4. One fresh reviewer on another model | Sonnet 5.6. Eight findings. Five are fixed on this branch, with tests. The other three are about the step of change 3 and are fixed in it, so they wait with it. Section 8 of the review record |

**The lines of section 6 are approved by the founder as written**, and marked so in the copy's comments. The choices of section 7 are accepted as built, but for the first, which change 2 replaced.

The founder's questions of section 8 are answered: 0 yes, 1 as written, 2 at once, 3 both, 4 yes, ask first. The names of section 5 go to the server chat through the plan thread, and drawing the server's line for a ticker off the list as it is, as text, is right.

The picture page (section 9) has the new run in both recordings, and one new state: one plan ready, two still being built. The step that asks before a stop is not on it yet.

### How a plan moves to the board

- One rule, `stillIn` in `planRunModel.js`, says whether a plan is still in the run. The run's boxes and the board's rows both ask it, so a plan is in exactly one place, also when the tab's read is ahead of the run or behind it.
- A plan leaves its box when its row has been read and its last tick is lit. If that read is slow, the plan waits in its box, all five ticks lit, until the answer comes.
- **The server reads the rows first and the run after** (`api/_utils/directionPlans/tab.js`, `readPlansTab`). If the last plan finishes between the two, the answer says the run is done and has no row for that plan. The plan then stays in the run and the tab is read once more. Its row is saved in the same write as its finish (`api/_utils/sharedResearch/store.js:784`), so the next read has it.
- A read that fails is asked again at the run's next move, not in between.
- While the run waits for the server's limit on requests in a minute, the agent's figure rests, because no step is running. The line that asks the player to keep the page open stays.
- When only followed plans were on the board, their half stays in view until the first new plan is there to draw. Then the board turns to "To choose from".
- The counts are the server's and are drawn as they come, so "To choose from" rises about a quarter of a second before the plan's last tick is lit and its row is drawn.
- When the player has picked "Following" themselves, the board stays on it. A plan that lands then shows in the count of "To choose from", and its row is in the half they are not looking at.

### Measured again in Edge on this PC

| What | Result |
|---|---|
| Runs drawn frame by frame | Eleven: phone and wide, four times each, reduced motion, and twice with the tab's read slowed to 1.7 seconds. The last three on the final code |
| Frames with a plan in the run and on the board at once, or in neither | None |
| When the plans land | One by one, with the others still in the run. With the slow read, two came together |
| Whole reads of the tab in one run of three | Five |
| A hidden app | Asks nothing. Held by tests on a clock of their own, with a plan finishing while the app is hidden |
| Least contrast, 48 pages | 4.61 to 1, as before |
| Requests to anything outside this PC, errors | None |

### Checks on the final code

| Check | Result |
|---|---|
| The tab's tests, and every guard this round touched | 1,715 tests in 17 files, all pass, on an export of this branch with `main` (`4dbcb463f`) merged in and without the step of change 3. Only these records changed after it. The step has its own rows, run on this PC: they pass too |
| The full suite | Not run again, as asked. It ran once on this session's code before the acceptance (section 1) |
| Planted bugs | 198, all caught: this round's, and the earlier ones that touch the same files. The 128 that aim at the hook, the loop and the run's panel were planted again after the last change to each. They were planted in this branch's code with the step of change 3 on top, and 17 of them aim at that step. By whom: section 8 of the review record |
| `npm run lint:gate` | Clean |
| With the switch off, against a build of `main` (`4dbcb463f`) | 66 files each, all 66 the same byte for byte |

### The server's own read, now on `main`

The server's second session reached `main` (`4dbcb463f`) while this round was being finished, and is merged into this branch. So the names of section 5 could be checked against the real thing. In a scratch copy, never committed, I ran the server's own route tests, kept every answer of the tab's read, and passed each through this branch's reader, its board and its run.

| What | Result |
|---|---|
| The names of section 5 | All as assumed. Nothing to change in `directionPlansService.js` |
| 65 answers of the server, with 74 rows and 43 runs | All 3,429 values in them come through. Every row finds one group in each arrangement. No plan is in the run and on the board at once. 60 finished plans have their row; the 7 without one had left the list, in old runs |
| The notice for an invited player | Not in those answers. Its shape was compared by reading (`api/_utils/invitedPlayers/notice.js:58`): the same |

Three things to know from the server's read:

| Point | What it means here |
|---|---|
| **A second limiter, by internet address, counts reads and writes together** (`api/_utils/rateLimit.js`; section 14 of the server's build record). The limit by player counts them apart, ten writes and thirty reads (`api/_utils/sharedResearch/gate.js:51-54`) | At this screen's fastest rhythm, a read every five seconds and eight steps a minute, the server chat's test had 4 of 8 steps refused. A run whose steps take longer sends fewer. The screen waits as long as it is told and goes on, so a run gets slower and does not break. Follow, Stop and a start are single presses: one that is refused says "Too many requests. Please try again in … seconds.", the limiter's own line, and the player presses again. Plans now land while a run goes on, so a Follow can meet this. The reads added by change 2 count there too. It was on `main` long before this work, and the server chat has asked the founder about it |
| An ended run is sent until a newer one starts, or through the eighth day after it ended | Its last line ("3 plans are ready…", or why it stopped) stays above the board for as long. The first is drawn only while those plans are still there to choose |
| With no end date the server's words already name the next check, and so does the line under the test | A card can say the next check twice: "No end date yet. The next check is Dec 24." and "Next check Thu Dec 24". Both are drawn as sent |

**Not checked:** the screen and the server's read together in one running app, with real data; a real phone and a real screen reader; any browser but Edge; and the limiter by address with this screen in front of it (the figure above is the server chat's own test).

## 12. "Stop asks first" is on the branch, 23 Dec 2026

The founder approved section 2 of the lines page on 23 Dec at 12:58 PM CT, and the plan thread passed its three texts on. They are in `hub/hubCopy.js` word for word:

| Where | Text |
|---|---|
| The question | Stop following this plan? You cannot follow it again. |
| The first button, where the keyboard lands | Keep following |
| The second button | Stop following |

The first press of Stop sends nothing. It opens this step where Stop was. Only "Stop following" in the step asks the server. The step's code is what section 11 describes; the question is the only thing that was missing. `hubCopy.guard.test.js` now pins all three texts, so a changed word fails a test.

`main` (`0ec1d9b00`, the plan page's picture) was merged in after it. It changes nothing under `src/`.

| Check | Result |
|---|---|
| The tab's tests, and every guard this task touched | 1,723 tests in 17 files, all pass, on an export of this branch with that `main` in it. Only these records changed after it |
| Planted bugs | The 59 that aim at a plan's page, the board, the tab and its lines, planted again on this code, and five new ones for the three texts: 64 of 64 caught |
| Stop in Edge, with the real question, at 11 widths from 320 to 1440 | A double click, and Enter twice, stop nothing. The question fits. "Keep following" has the keyboard, and Tab goes to "Stop following". That one sends one stop. A refusal or a cut connection says so and leaves the plan followed. Nothing was asked of anything outside this PC |
| `npm run lint:gate` | Clean |
| With the switch off, against a build of that `main` | 66 files each, all 66 the same byte for byte |
| The full suite | Not run on this PC, as asked. GitHub's checks run it on the pushed head |

The picture page has the step now, as "Stop asks first", at four sizes. What section 11 lists as not checked is still not checked.
