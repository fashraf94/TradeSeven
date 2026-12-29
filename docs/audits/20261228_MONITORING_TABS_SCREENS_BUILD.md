# Build record: monitoring in tabs, the screens (sessions 1 and 2)

**Date:** 27 to 29 Dec 2026. **Branch:** `claude/monitoring-tabs-screens`, draft pull request 1257, on Hold. **Main taken in, in session 2:** `35955c146`, `c8a6f6575` (Plain plan ideas, Part B), `dafdea312`, `37c143621` and `954dec2b9` (the offered directions' mount). The review record is `20261228_MONITORING_TABS_SCREENS_REVIEW.md`.

"The prompt" is the build prompt of 27 Dec, "the first go" and "the second go" the plan thread's written goes of 27 Dec, 4:19 PM CT, and 28 Dec, 12:07 PM CT. "The addition" is its page of 28 Dec, 6:03 PM CT, on Plain plan ideas, Part B. "The handover" is `20261225_MONITORING_TABS_FOR_THE_SCREENS.md`, the server half's page. Lines are those of `9d4a1a247`, filled in by a script. The code has not changed since `9295a6a46`: every check in section 7 ran on that code, but for the pictures' comparison, which names its own commit. What came after it is in this record and the review's alone.

## 1. What it is

The server has sent everything about a followed plan since 27 Dec (`api/_utils/planUpdates/`). This build draws it. It is code only: the switch that shows any of it, `SHARED_RESEARCH_FORM_MODE`, is off and stays off. With it off, the app is main's (section 7).

| Place | What it is | Where |
|---|---|---|
| Monitoring, a section of its own in the place of Ideas | The followed plans, a row each. One opens at a time, in place | `src/components/CommandCenter/sections/MonitoringSection.jsx:42`, `src/components/CommandCenter/sections/FollowedRows.jsx:134` |
| The open row | The plan's state and its days, up to seven words beside the agent, four tabs of slides | `src/components/CommandCenter/sections/Monitoring.jsx:397` |
| Plan | The idea with its pictures, the last check in three answers, what proves it wrong, the price, what built up | `src/components/CommandCenter/sections/MonitorPlan.jsx`, `src/components/CommandCenter/hub/monitorModel.js` |
| The replay of a pattern, behind the third answer | When you followed, where it is now, next hurdles | `src/components/CommandCenter/sections/MonitorReplay.jsx`, `src/components/CommandCenter/hub/replayModel.js` |
| Calendar | One month a slide, what each day holds, what the chosen one says | `src/components/CommandCenter/sections/MonitorCalendar.jsx`, `src/components/CommandCenter/hub/monitorCalendarModel.js` |
| Dig Deeper | "Still open" and "What the research stands on" | `src/components/CommandCenter/sections/MonitorDig.jsx`, `src/components/CommandCenter/hub/monitorDigModel.js` |
| Agent Notes | One page a week, put together by code | `src/components/CommandCenter/sections/MonitorNotes.jsx`, `src/components/CommandCenter/hub/monitorNotesModel.js` |
| The Overview, for both kinds of player | One short row a plan, which leads to Monitoring | `src/components/CommandCenter/sections/FollowedShort.jsx:107` |
| Plans | Only for finding plans: the box, one line that leads to Monitoring, the board, and for a book player what Ideas had for finding an idea | `src/components/CommandCenter/sections/FollowedShort.jsx:37`, `src/components/CommandCenter/sections/BookIdeas.jsx:194` |

Every word is in one file, `src/components/CommandCenter/hub/monitorCopy.js:17`, or was approved before in `hub/hubCopy.js`. All of them stand on the founder's cards, but for four small labels of the locked drawing (section 6). Nothing is written by a model.

## 2. What the server changed

Only what the second go allows (its 1.5).

- **The five kept lines are approved:** `api/_utils/planUpdates/lines.js:15`. The plan check's own switch is not touched.
- **The player's copy** holds what the panel shows: the update's line with who wrote it, whether the price test runs and since when, what the check read, and the price moves that woke it early (`api/_utils/playerExport/model.js:126-135`). The last one was in no list; the panel shows it. A test walks every stored field the panel shows and finds it in the file, but for six it names: our ids and codes.
- **The examples** in `src/components/CommandCenter/__fixtures__/monitoringAnswers.json` are the server's own answers, 74 of them, made by its functions from made-up plans. `api/_utils/planUpdates/monitoringAnswers.test.js` makes them again and compares. When a server line changes, it goes red, and one command writes the file: `WRITE_MONITORING_ANSWERS=1 npx vitest run api/_utils/planUpdates/monitoringAnswers.test.js`.
- **A script for the founder,** `scripts/idea-picture-count.mjs`: which pictures the words of the stored plans call. Read-only, two queries, prints counts and picture names. Nobody has run it.

## 3. How it was built

| Step | What | Commits |
|---|---|---|
| Session 1, 27 and 28 Dec | The examples made by the server's own functions; the client, the hook and the one open row; the words and what every slide says; the open row, the Plan tab and the replay; the plans followed as rows; the correction to the slide "The idea" | `5b9b9c8ac` to `d5f17fe1c` |
| 1 | Main taken in, `35955c146` | `fa5317714` |
| 2 | Monitoring as its own section, the short rows, Plans only for finding, the split of Ideas; one plan open on arrival | `dd6a0b459`, `5247ecbed` |
| 3 | The design's changes to session 1; the five kept lines approved | `54be4665c` |
| 4 | The Calendar | `4e5180f07` |
| 5, 6 | Dig Deeper and the pictures; the counting script | `02b1c3406`, `a88bf3154` |
| 7 | Agent Notes | `a5ae335e3` |
| 8 | The player's copy; no row of text begins with a dot | `ef132311c`, `ac1e23551`, `fee9e47ea` |
| 9 | What the review found, rounds 1 to 6 | `64b176d99`, `0224909bc`, `7aebaaeef`, `a0e7c20ba`, `988af90f8`, `6a773ba0d` |
| The addition | Main with Part B taken in, `c8a6f6575`; the two meeting points | `eac0b7cd8`, `41b71e67b` |
| Later | Main taken in again: `dafdea312` (1261) and `37c143621` (1262), which touch no file of this branch, and `954dec2b9` (1263, the offered directions), which touches one, `src/services/directionPlansService.js`, in another place | `b90d94c62`, `b7b743848`, `58a65be22` |
| After the last planted bugs and the last measuring | Rows for five rules that no test held any more; what round 7 names: the price marks, the longest slide name at 320 px, a press on the price chart | `3e6ac0214`, `a07bb568d`, `11208fb19`, `69114ee46`, `9295a6a46` |

## 4. Decisions where no page decides

The second go's own rulings are not repeated here.

**After an answer.** What an answer did, or why it was refused, waits on the slide "Last check" until the player has seen it there and reads on (`src/components/CommandCenter/sections/Monitoring.jsx:251`). When it was refused because the plan has changed since, the plan is read again under that line, and each read that is asked for on that market day keeps it (`src/hooks/useHubPlans.js:256`). Of two reads that are out at once the one that comes later counts only when it brings something newer: a newer revision, or the same one read on a later market day (`:170`). Right after a Follow the list is marked as older than that follow until it has been read again (`:527`).

**The section.** The parts of Ideas for finding an idea are split off, as the design asked. One plan is open on arrival, the first strained one or else the first, and none opens by itself again once the player has closed one (`src/hooks/useHubPlans.js:588`). The phone's Deploy strip steps aside there as on Plans. The five names are 12 px at 320, 12.5 px at 360, 390 and in the narrow tablet column, 14 px from a column of 400 px (`src/components/CommandCenter/sections/PlansTab.jsx:62`).

**The Calendar.** A known time of day takes the title's place. The test's day says its answer is there on that day alone (`src/components/CommandCenter/hub/monitorCalendarModel.js:74`). An older check of a plan that may have been strained that day never says a line that calms (`:63`). A past check is called the first only when it is the oldest one sent, no older update was left out, and the day the plan was followed is on the calendar too. "What it read" stands on the newest update's own night alone. "No report date published yet" is said only of a calendar the nightly read made (`:188`). On the last seven days of a month the next one opens. A closed day says no kind.

**Dig Deeper.** The picture marks as open exactly what the sentence under it says is open (`src/components/CommandCenter/hub/monitorDigModel.js:43`). A plan with no part shows its stored question. On a phone the sources stand in one column; the drawing has two, and a site's name has no room in half of one. A source from another year says its year. No source is for or against. The handover also lists an item that strained the plan on its own; the later prompt asks for each source alone and no card has words for it, so it stands on the slide "Last check" only.

**The pictures.** 54 drawings with 28 colors of their own, in `src/data/ideaPictures.js`, by the founder's decision of 28 Dec. Which stand for a plan's idea is decided by a fixed list of words (`src/components/CommandCenter/hub/monitorPictures.js:54`). Words that call nothing, no part, or parts that could not be read: the company alone. Drawn again from the approved page and compared point by point: 13,958,997 points, none differs.

**Agent Notes.** Two sentences at most, and a fixed order for the second (`src/components/CommandCenter/hub/monitorNotesModel.js:55`). "No check was due this week." is said only of a past week in which none was due (`:39`). "{stock} reports in {n} weeks." counts from today, from seven days on.

**The open row.** Session 1's choices stand in its stop report. New: a tab keeps at least the height the one before it had, so nothing under a finger moves (`src/components/CommandCenter/sections/Monitoring.jsx:283`). A dot between two facts stays with the words before it (`src/components/CommandCenter/sections/MonitorParts.jsx:82`). On the price line a check's mark takes a press 44 px wide on a phone, where the days stand about 8 px apart, so the marks of near checks lie over each other: a press means the mark it is nearest to, measured on the screen, and one by keys its own (`src/components/CommandCenter/hub/monitorDrawings.js:226`, `src/components/CommandCenter/sections/MonitorPlan.jsx:326`). A press on the newest day is no pick: the line goes on with the days to come (`:364`).

## 5. Where it meets Plain plan ideas, Part B

Part B (pull request 1259) merged first, so this branch carries the two places where the two meet (the addition). Its switch is off: the server sends no plain line, and a player sees what they saw.

1. **A followed plan's row.** `src/components/CommandCenter/sections/FollowedRows.jsx:45` takes its line from `src/components/CommandCenter/hub/planBoardModel.js:281`, as the board's rows and the guide's do. The column keeps its own approved name, "Idea wrong", and what is read aloud follows the line that is shown. Part B's test "a followed plan's row is drawn by the same row" draws Monitoring's list now, where a followed plan stands since this branch. On a phone, and on an Overview, a closed row says no test in any case, as drawn and approved.
2. **The second quote of the player's words.** `src/components/CommandCenter/hub/followedIdea.js:19` takes the one typed pair of quote marks off with the sentence's own function, `src/components/CommandCenter/hub/planBoardModel.js:156`. The word `export` is the only change there. `"Cheap" is the new "premium"` stays as typed.

The merge had one conflict, in one line of `hubCopy.guard.test.js`; both sides' names stand in it now. With nothing plain sent, a row drawn before and after the change is the same HTML: 74 examples at four widths, 296 rows, none differs. **One thing no ruling covers:** the stored test, exact as it was written, still stands inside the open row ("What proves it wrong", the first slide of a plan with no part, and beside the agent), also with Part B's switch on.

## 6. Places without words

| Place | What stands there now | Why no words |
|---|---|---|
| Agent Notes, a past week in which a check should have run and did not | The week's other lines. Nothing about checks | The approved "No check was due this week." would be untrue |
| Agent Notes, a week of which nothing is known to say | The week's days and what the player did, over the whole width | No line fits |
| Agent Notes, a report next week, less than seven days away | Nothing about the report. The Calendar says its day | "{stock} reports in {n} weeks." would say 0 |
| Plan, "What built up", an older plan with no check inside the calendar's months | The heading alone | No line says that the older checks are not shown |
| The button on a followed plan's own page | "Back to plans". It leads to Monitoring, as the go asks | No approved "Back to Monitoring" |
| Beside the agent, a company around the stock whose report day is only expected | "It reports {day}.", without "expected" | The approved line has no such word |
| Plan, after an answer to an update | No "Change". A press on one of the three cards brings the buttons back | The drawing's word is on no card |
| Dig Deeper, something that counts against the plan on its own | It is not among the sources. "Last check" says it | The handover lists it, the later prompt does not, and no card has words |

**Four small labels stand on no card.** They are the locked drawing's own, left as drawn, and named to the founder: "Sector fund" (the price slide on a wide screen), "High" and "Report" ("Next hurdles" on a phone), and the agent's name before "still writing this week" (Agent Notes on a wide screen).

## 7. Checks

| Check | Result |
|---|---|
| The full suite, once, in WSL (Node 20, 8 workers, `TZ=UTC`), on `9d4a1a247` | Exit 0. Test Files 2,179 passed, 16 skipped (2,195). Tests 67,758 passed, 231 skipped (67,989). 671 s. The skipped ones need a browser with a test page of its own, a database, or are switched off in their own file; none of those files is changed here |
| The emulator suite (`npm run test:rules`), in WSL | Exit 0. 68 files, 1,115 tests, all pass |
| The lint gate, whole repository | Exit 0 |
| `vite build` on its own, on Windows | Exit 0, in 36 s, 129 files |
| The app with the form switch off, against main `954dec2b9`, both built in WSL | 129 files each. 128 have the same text once the codes in the file names are set aside, every script and the stylesheet among them. The other one is the source map of the hub's chunk: it holds the source text of six files this branch changed |
| Planted bugs | 416 on `9295a6a46`, the final code: all seen, none by a time limit alone. With nothing planted, 3,536 tests in 30 files pass |
| Every example, tab, slide and press at six widths, in the PC's own font and in Inter | On `9295a6a46`: 37,705 looks in each font. Nothing at 388, 772 and 932 px. From 292 to 362 px the one cut that an approved card allows: two names at the Calendar's foot |
| The closed rows and the Overview's short rows in the real hub, six windows, both fonts, 74 examples | 1,776 lists, no fault |
| What a screen reader is told, from Edge's own accessibility tree, 79 states at 390 and at 1440 | 5,024 buttons and pictures. Two have no name: main's own small desk marks on a book player's Overview |
| The pictures against the approved drawings, drawn anew and compared point by point | 13,958,997 points, none differs. Compared at `02b1c3406`; the drawings' file is the same since |
| An unknown code in the place of each of the 232 codes of the server's answers, one at a time | Nothing untrue is said, and nothing breaks |
| Trial merges with main and each open draft | Clean with main (`954dec2b9`, already in) and with 1264, 1094, 1070 and 980, tried at 2:00 AM CT on Dec 29 with the list of open drafts from GitHub. No file is changed by both, but for `package-lock.json` in 980, which main changed since. On the tree merged with 1264, the newest, the tests that walk the repository pass: 126 files, 8,397 tests |

**The sizes, both fonts:**

| Screen | The list's width | Closed row in Monitoring, own font | The same in Inter | Short row on an Overview | Open row, own font | Open row, Inter |
|---|---|---|---|---|---|---|
| 1440 | 932 px | 62, 119 | 78, 119 | 52 | 684, 702 | 684, 702 |
| 1280 | 772 px | 78, 137 | 78, 137 | 52, 56 | 673, 709 | 673, 709 |
| 820 | 388 px | 65, 65 | 64, 64 | 60 | 834, 877 | 844, 902 |
| 390 | 362 px | 65, 65 | 64, 64 | 60 | 839, 919 | 888, 951 |
| 360 | 332 px | 65, 65 | 64, 84 | 60 | 871, 933 | 903, 983 |
| 320 | 292 px | 65, 86 | 64, 84 | 60, 79 | 912, 1002 | 924, 1002 |

**What measuring in two fonts found, all mended:** the price line that breaks before its middle dot at 360 px (in both), names cut at the Calendar's foot (in Inter only), a chart's word cut on phones (in Inter only), the longest slide name's room over the two arrows beside it at 320 px (in Inter only), and on small phones the press area of a calendar switch over the line above it, and a month whose height moved when a kind of day was switched off.

## 8. Guard lists that gained an entry

| File and lines | What it gained |
|---|---|
| `src/components/CommandCenter/commandCenterHub.activity.guard.test.js:346`, `:347`, `:343` | The screen files and models as files with no activity, a check that none is missing, and the guide's moved ending |
| `src/components/CommandCenter/commandCenterHub.mount.guard.test.js:678` | The pictures' file, as data that only the form switch's side reaches |
| `src/components/CommandCenter/portfolioHub.flagOffBundle.test.js:501`, `:502`, `:513`, `:576`, `:577`, `:589` | The new names, every new switch site, and the files that fold away. `BookLayout.jsx` has 27 sites, `BookSheets.jsx` 3, `BookOverview.jsx` 2 |
| `src/theme/tokens.guard.test.js:351` and `src/theme/tokenGuardBaseline.json` | 24 new files, each at zero |
| `src/theme/motion.guard.test.js:354` and `src/theme/motionGuardBaseline.json` | The same files, each at zero |
| `src/theme/tokens.guard.test.js:639`, `:646` | New: the one file with colors of its own, held at its 28, and the files that may read it |
| `src/components/AgentForm/AgentForm.s1.jsdom.test.jsx:230` | The open row, as a place that draws the agent |
| `src/components/CommandCenter/hubCopy.guard.test.js:57`, `:205` | The words' file, and the one sentence that ruling 11 of the first go exempts |
| `src/components/CommandCenter/hub/hubDate.s4.test.js:71` | Two date formatters more: a month's name and a weekday's |
| `src/components/CommandCenter/CommandCenterHub.plansTab.jsdom.test.jsx:801` | The new readers of the tab's words and scope |
| `api/_utils/planPicture/planPictureImportGuard.test.js:203` | The examples' test |
| `api/_utils/planUpdates/planUpdatesImportGuard.test.js:240` | The test of the player's copy |

No check was loosened. No fenced file was changed.

## 9. For a later build

- **A new file of the hub** that is drawn only with the form switch on goes into these lists: the activity guard's two, the flag-off bundle's three, the colors' and the motion's lists with their two counts, and for an open row's reader the Plans tab's list of readers.
- **A line the panel shows changes on the server:** write the examples again (section 2) and commit the file.
- **A line of this build changes:** it stands once, in `hub/monitorCopy.js`. The five kept lines stand in `api/_utils/planUpdates/lines.js`.
- **The pictures' file** is read by one file alone, and a new color in it goes red in the token guard. A new picture changes the pinned hash in `src/data/ideaPictures.test.js`.
- **Two comments are out of date** and stay for the next change of their files. The header of `src/components/CommandCenter/hub/monitorCopy.js` says that every word is on a card, which leaves out the four labels of section 6; it was seen after the one full suite had run. `api/_utils/planUpdates/model.js:150-156` still speaks of drafts; that file was not among the edits the second go allows.
- **Measure in two fonts.** The app names Inter first and never loads it. In Inter a phone's open row is up to 55 px taller, and three faults showed there only.
