# Build record: the plan page with "Play the pattern", session 2 of 2 (the server's part and the tabs)

**Date:** 24 Dec 2026. **Branch:** `claude/plan-page-server`, cut from `main` at `ed45caed1`, with `main` at `3567ce189` merged in, and at `addeec69e` after the plan thread's answers. **Switches:** `SHARED_RESEARCH_FORM_MODE` and `PLAN_PICTURE_MODE`, both still `'off'`. **Status:** draft pull request on Hold. The founder merges.

**V** = I ran it or read the named line. **A** = I assume it.

## 1. Verdict

| What the go asked to be proved | Result |
|---|---|
| A test for every state, at both widths, and for every refusal code | Each of the 53 example pictures and all seven codes, on the phone and the wide layout. All pass (V) |
| With both switches off, a browser is sent the same as `main` | Yes. The 66 files a browser is sent are the same, byte for byte. Of the 63 debugging maps one differs: it quotes `hubCopy.js`. Section 7 (V) |
| With the switch off, the route answers the picture's request as off | A 200 with `off`, and neither the plan nor the form is read. For an invited player the notice is read first, as on every read of theirs (V) |
| The page's examples go through the real read's own function | Every one, and an invited player's view of it (V). One exception, named in section 9 |
| Planted bugs, one at a time, counted | 126 planted, 126 caught, eleven of them only after a test was added or repaired (V) |
| Fresh reviewers, then a second look at the fixes | Five read the whole change: one "must fix" and seven "should fix", all fixed. A sixth read the fixes and found one more, which a fix had caused. That is fixed too, and the sixth reader checked it. All on Sonnet 5.6, read-only. `20261224_PLAN_PAGE_SESSION2_REVIEW.md` (V) |
| The full suite, once, in WSL, on the merged code | **1 failed**, 54,662 passed, 231 skipped, on `9fd28aa5c`. The one was a list that needed a name. The founder said yes on 24 Dec, and the name is in: that test passes now. The full suite was not run again, by the founder's answer. Section 6 (V) |

**What a player gets today: nothing new.** Both switches are off. With both on, a plan's page asks for its chart once as it opens, plays it, and has five tabs under it.

## 2. How it is built

| Part | Where |
|---|---|
| Whose id it is, in what order it is looked for, and what a refusal says | `api/_utils/planPicture/answer.js` (new) |
| The request at the route: `GET ?picture=<id>`, when no list, run or session is asked for | `api/forge/shared-research.js`, twelve lines, apart from the step's code |
| It is counted with the reads, on the Plans tab's own terms | `api/_utils/sharedResearch/gate.js` (`isPlansRequest`) |
| Which fields an invited player is sent | `api/_utils/invitedPlayers/playerView.js` (`PICTURE`) |
| The new fields as text: `answerWord`, `title`, `latest`, `tiles` | `api/_utils/planPicture/picture.js`, `window.js`, `format.js` |
| The lines, version 3, and how a day is written | `api/_utils/archetypeRead/lines.js`, `format.js` |
| The one request, and what is kept of its answer | `src/services/directionPlansService.js`, `src/hooks/useHubPlans.js` |
| The five tabs | `src/components/CommandCenter/sections/PlanPage.jsx` (`PlanTabs`) |
| The Technical tab: the chart with its switches, the key levels, the steps | `sections/PlanPlayer.jsx` (`PlanTechnical`), `sections/PlanChart.jsx` (`LevelsChart`) |
| Where every level stands on that chart | `hub/planChartModel.js`, still the only file with arithmetic on prices |

- **Off comes first.** While the picture is off, or for a caller the form's switch does not admit, the answer is `off`, and neither the plan nor the form is read. An invited player's notice is checked before that, as the go asks.
- **The plan before the form.** A plan carries the id of the form it was made from, so one id can name both. An ended plan is answered as the plan it is.
- **Not yours reads like not there.** A missing id, another player's plan and another player's form get the same answer. A failure of the database is the route's to say, and is never turned into "not found".
- **One request a page.** The chart is asked for as the page opens, beside the plan's own read, and neither waits for the other. A page that was left, or a plan that was changed, never gets a late chart. "off" is remembered for that player until the app is loaded again, so from then on no page asks.
- **The screen takes the picture whole or not at all.** Every part the page draws is checked for its type first. One that is wrong is a chart that failed, never a page that breaks.

## 3. The percents and the ratio

Both families on `main` store all four numbers they need: `levels.close`, `risk`, `reward` and `ratio` (V). No reach is counted anew and no other price is read. With no target there is no line for it and none for the two together.

| Number | As written | The go says |
|---|---|---|
| Stop and target, as a percent of the close | One decimal, a half goes up. Two decimals when one would read 0.0 | Nothing about decimals: mine, and a question in the stop report |
| The target against the stop | One decimal, cut and never rounded up. 2.19 is "2.1 times" | The same |

The stored distances are a price less a price, and that leaves a trace: 20.11 less 20 is 0.10999999999999943. The percent is worked out from the distance read to a hundred-millionth. Before that fix, a distance sitting exactly on a half came out 0.1 too low. A row now goes through about 70,000 pairs of whole-cent prices.

## 4. The tabs, and what fills them

| Tab | Holds | Not drawn when |
|---|---|---|
| Why | The question, "What has to be true", "What it sells", the dated fact with its source, the related companies | None of the five is there |
| Technical | The candles with every level, three switches, the key levels, the pattern's steps | There is no chart |
| Risks | "What could go wrong", and how much the stock usually moves | Neither is there |
| Evidence | The level with its counts, what it is not, and the sources | Neither is there |
| Dates | The next check, the test's date, the next report, the soonest first | None has anything |

- **"What has to be true" will be missing on many plans.** It shows the form's claim only when a source showed that it holds. A plan from a direction, or from a question about one company, stores no such claim. Only a plan from an idea can have one.
- **"What it sells" names each company the form looked at,** the plan's own first. Phase 0 had said the chosen one alone: a question in the stop report.
- **The list can be longer or shorter than the count above it.** The count is the server's: the sites behind the facts the form cites. The list is every checked fact, one card each.
- **The plan's story stays under the tabs,** not in Dates, because Follow and Stop write their answer there.
- **Each number in a tab is the server's own text.** A test reads every tab of every example, on both layouts, with each step picked in turn.
- **Left out of Technical, against the mockup:** its second "Play" button (the one on the chart is right above it), a percent or a description beside each level (the server sends none but for the stop and the target), support and resistance (the go), and the "too stretched" limit.

## 5. The play

- **The chart stays still.** Above it stand the lit step and, at the end, the two tiles. Each used to have its own height. All of them now share one place, as tall as the tallest, whatever the width. Measured in Edge at eleven widths from 320 to 1440. As the play opens, a plan with a stop and a target does not move. One with neither has nothing there before Play, so its chart goes down by the step's height (40 to 54 pixels wide, 67 to 111 on the phone), and back when the play is left.
- **The price tags stay still too.** A tag that is not shown yet, or is switched off, keeps its place.
- **The averages' and the last close's prices** are the last day's, so they appear when that day is on the chart.

## 6. Guard additions

Each is a named addition. No check is loosened.

| Guard | Added |
|---|---|
| `planPictureImportGuard.test.js`, the last list | `api/forge/shared-research.js`: it may import the picture, one function of it, called in one place |
| The same, the list of files | `answer.js`, and what it may import: the switch, the names of the refusals, the reader |
| The same, the row on who takes a database and who waits | `answer.js` beside the reader. It takes the function that opens the database and hands it on. It never calls it, and the test holds that |
| The same, the names that come in through the one door | `NIGHT`, `TILE_LINES`, `dayText`, `tenthsText` |
| `playerView.test.js` | Every field of the picture an invited player may be sent, by name, and `code` |
| `gate.test.js` | The picture's request among the Plans tab's |
| `hubCopy.guard.test.js` | Every new line, word for word |
| `scripts/experiments/archetype-read-practice/linesFile.test.js`, which holds the lines file to the code | Version 3: the file's size and hash, section 15's lines, and the two formats `day` and `size`. It had held the approved text and one added sentence apart; now it holds the whole file, my note on the decimals included |

**The full suite asked for one more list. I asked first, and the name went in after the founder's yes of 24 Dec 2026.** Their standing answer is: "If the full suite shows another list that needs a name… do not add it: say so in the stop report."

| | |
|---|---|
| The test | `api/forge/shared-research.kb1.route.test.js:611`, "no Shared Research module reaches an agent-memory, learning, Film Room card or Practice Field store, through any chain of imports" |
| What it found | The route now reaches `api/_utils/practiceField/windows.js` |
| The path | `shared-research.js` → `planPicture/answer.js` → `reader.js` → `source.js` → `setupScan/schedule.js` → `practiceField/windows.js`. The last three steps are on `main` already. There is a second path, also on `main`: the picture's reader → `setupScan/reader.js` → `case.js` → `schedule.js`. So cutting the import in `source.js` would not turn the test green. The go's step 3.1, the picture on the route, is what joins them to it |
| What that file is | Arithmetic on market days: which session comes after which. It reaches seven other files, and none of them opens a database, calls a web address or reads an environment name (V) |
| Why not cut the path | The picture takes its days from the setup scan's own schedule on purpose, so that the two can never disagree. Writing them a second time would be worse than a name on a list |
| What was added | One name, `practiceField/windows.js`, with its five imports pinned, as the list already does for `playerList.js`, `spend.js` and `constants.js`. The row also holds that the file is reached, so the name can never stand there unused. Nothing else in the row changed |
| Run after it, on Windows, with `main` at `addeec69e` merged in | That test file and the picture's folder: 483 tests, all pass. The other guards this session touched, and the setup scan's own import guard: all pass (V) |
| Not run again | The full suite and the build. That merge brought the setup scan's Contrarian family, its experiment and its records. No file was changed on both sides |

Neither my Phase 0 report nor the build prompt had named this list.

## 7. The build with the switches off

An explicit `vite build` of `main` (`3567ce189`) and of this branch (`9fd28aa5c`), each from its own clean copy (V).

| | `main` | This branch |
|---|---|---|
| Files a browser is sent | 66 | 66, the same byte for byte: one hash for both, `a58c98166d0c97e2…` |
| Debugging maps | 63 | 63. One differs, `CommandCenterHub`'s: it quotes `hubCopy.js`, which holds the new lines |
| The new lines in a file a browser is sent | None | None |

The map that differs shows that the new code was in the build. `portfolioHub.flagOffBundle.test.js` holds the same on every run.

## 8. Every line as built

| Where | Line |
|---|---|
| Under the Target tile | "8.0% above the close" |
| Under the Stop tile | "3.6% below the close" |
| Beside the tiles (under them on the phone, and where there is no room) | "The target is 2.1 times as far as the stop." · "The target is closer than the stop." |
| Beside the steps, when both trend patterns held | "It also broke out on the same day." |
| The boxes that fill while agents work | "What could go wrong" |
| The tabs | "Why" · "Technical" · "Risks" · "Evidence" · "Dates" |
| In Why | "What has to be true" · "What it sells" |
| In Evidence | "Sources" |
| The switches | "Stop and target" · "Averages" · "20-session high and low" |
| The list of levels | "Key levels" / "The plan's and the pattern's own numbers." |
| A level's own name, new on the screen | "20-session low" |
| The picture was refused, whatever the reason but `off` | "The chart could not be made from the latest prices." |

The read's lines, version 3. {day} is written "Mon Dec 21".

| Line | Now |
|---|---|
| T1 | "Setup on {day}. It is in an uptrend, dipped to its 20-day average ({sma20}) in the last three sessions and closed back above at {close}. The stop would sit at {stop} and the target at {target}." |
| T2 | "Setup on {day}. It is in an uptrend and dipped to its 20-day average ({sma20}) in the last three sessions. It already closed at or above its 20-session high ({high20}), so there is no target." |
| T3 | "Setup on {day}: a breakout. It closed at {close}, at or above its 20-session high ({high20}), on {volume_multiple} times its usual volume. This pattern has no stop and target rule yet." |
| T9 | "Setup on {day}. It is in an uptrend, dipped to its 20-day average ({sma20}) in the last three sessions and closed back above at {close}. The numbers of {day} give no stop and target." |
| D1 | "Setup on {day}. It closed at {close}, back above its 50-day average ({sma50}) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add {sector}, which your plans do not cover. The stop would sit at {stop} and the target at {target}." |
| D2 | "Setup on {day}. It closed back above its 50-day average ({sma50}) for the first time and has beaten its sector fund, but it already closed at or above its 20-session high ({high20}), so there is no target." |
| D3 | "The price setup was there on {day}, but your plans already cover {sector}. I add what is missing, so this one is not for me." |
| D7 | "Nothing yet. It closed back above its 50-day average ({sma50}) on {day}, but it has lagged its sector fund over the last 20 sessions." |
| D8 | "Setup on {day}. It closed at {close}, back above its 50-day average ({sma50}) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add {sector}, which your plans do not cover. The numbers of {day} give no stop and target." |
| N2 | "Not judged. A stock split falls inside the price window, so the numbers of {day} cannot be trusted." |
| N3 | "Not judged on {day}. A reading is missing: {why}." |
| Diversifier, step 1 | "On {prev_day} it closed at {close_prev}, at or under the average ({sma50_prev})." · "Not now. On {prev_day} it closed at {close_prev}, already above the average ({sma50_prev})." |
| Diversifier, step 3 | "It closed back above" · "On {day} it closed at {close}, above the average ({sma50})." · "Not yet. On {day} it closed at {close}, at or under the average ({sma50})." |
| The last step, no stop and target | "Not set. The numbers of {day} give no stop and target." |
| The sector step, another plan's sector not read | "Not known for {day}. The sector of another plan you follow could not be read." |
| The last step, another levels rule | "Not set. The stop and target cannot be shown for {day}." |

**Day words left on `main`, as the go asked them to be listed.** The Contrarian's steps in `archetypeRead/lines.js` ("Today's low", "Not today", "today's low"): that family is not on `main`, so no player reads them. Two notes on where a number comes from, in the same file: never shown.

**One day word that is not ours.** The player's own test ("what would prove it wrong") is stored as the model wrote it, and can say "from today's close". The risk card, Risks and Dates print it as stored, also weeks later. Named in the stop report.

## 9. Choices I made that the go does not name

| Choice | Why |
|---|---|
| Every refusal but `off` has one line, "The chart could not be made from the latest prices." | It is the approved line for "any other reason". A player can do the same about each: nothing |
| The picture is still called `plan-picture/1`, though it has new fields | They are additions, nothing is stored under that name, and no player has ever been sent one |
| An id that is no id at all is a 400 for the founder's account, and "not found" for an invited player | As every other read of the route |
| A plan that has ended is not asked about | It has no picture, by the server's rule. One request less |
| With the picture switched off, a page says "Loading the chart." for a moment, once each time the app is loaded | The app cannot know before it asks. After the first answer it never asks again |
| "Try again" on the plan itself keeps the chart that is there | The chart was not what failed |
| A plan stopped on its page, whose chart had failed, is not asked about again | The server would only refuse |
| A stored day without a volume has no volume bar | The reader allows it. The whole chart was refused before |
| The switches and the picked step are kept while the page is open, and start anew on another page | As in the mockup |
| A step without a day on the chart is not a button, and is never shown as picked | There is nowhere to put its ring |
| The tab that was open first stays open when the chart's own tab comes in later | Nobody should be moved |
| The examples file holds one picture made by the pure function, `none_two_nights` | The route's own reader never answers with that state: it is there because the picture's rule has it |
| `scripts/experiments/archetype-read-practice` expects the dated lines | Its own check of the lines failed on the new words. No script was run against anything live |

## 10. The local page, the pictures and the recordings

In `C:\Users\fashr\Downloads\PLAN_PAGE_SESSION2_SCREENS_DEC24_2026\`:

- `index.html`: the real page with made-up plans, opened from a file. It asks no server for anything. 70 states: the 53 example pictures, the seven refusals, and ten made on the page itself (loading, failed, a plan to choose, one that has ended, a very long name, and so on). Each answer goes through the app's own service before the page draws it.
- `pictures`: 289 pictures. Every state at 1440 and at 390 wide, at rest and with Technical open; for seven of them every tab, step 3 and the end of the play.
- `recordings`: the three made-up stocks playing, at both widths, six in all.

The 53 pictures and the seven refusals are the answers of the route's own function, through what an invited player is sent (`planPageAnswers.test.js` makes them and compares them with the saved file). One is not: `none_two_nights`, section 9. The ten are the page's own: five use one of those pictures with another plan around it, one asks for no chart, and two have an answer that never comes or fails. The last two, prices over $1,000 and a test date that has passed, are such a picture **changed on the page**. The plans' facts, their sources, tests and companies, are written by hand in every state.

## 11. Carries

- **A test's date that has passed.** The page stays as it is. What the row's "Answer by" line says after the day is the row's owner's, with the plan check's results (the go, section 2).
- **"What would prove it wrong" on the Research screen.** The go gives the new name to the plan page and the building boxes. `sharedResearchCopy.js:275` still has the old one, and the phrase stands in lines 47, 147, 291 and 301, in `sharedResearch/copy.js:47` and in `exploreCopy.js:61`. A question in the stop report.
- **The Contrarian's steps** need their own dated words when that family comes.

- **The Technical tab's title holds "card 5".** Titles without a card number are owed by the archetype's own work, and the founder approves them before the switch goes on.
- **A player's own test that says "from today's close"** is for the form's owner: write the date in when the form is saved.

**The seven questions of the stop report are answered** (the plan thread, 24 Dec 2026): the name goes in, and everything else stays as built.

## 12. Not checked

- The page inside the running app with the switches on. The connected hub was run in tests, with a made-up server's answers.
- The read against the real database. Its tests run on an in-memory one, by the go.
- Safari, a real phone and a real screen reader.
- A real stock's picture on the page.
- The last test rows for the tabs on the phone, and the one for a step nobody could judge, were read by the sixth reviewer only as part of the fixes.
