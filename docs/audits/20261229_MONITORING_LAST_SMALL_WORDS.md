# Build record: four small lines and one calendar day in the monitoring screens

**Date:** 29 Dec 2026. **Branch:** `claude/monitoring-last-small-words`, a draft pull request on Hold, cut from `origin/main` at `e647a25ae` (the merge of pull request 1257). **The code is frozen at** `f9e8efd7a`; what follows it changes this record alone. "The page" is the go of 29 Dec 2026, 10:14 AM CT; the founder approved its four lines, "Yes, all four as written", at 10:25 AM CT. **Cost:** $0.

It is code only. The switch that shows any of it, `SHARED_RESEARCH_FORM_MODE`, is off and stays off.

## 1. The four lines

| No. | The line | Where it stands | When | Its words |
|---|---|---|---|---|
| 1 | "Back to Monitoring" | The button at the top of a plan's own page, `src/components/CommandCenter/sections/PlanPage.jsx:302` | The page is a followed plan's, by the test that sends the player there (`src/components/CommandCenter/sections/PlansTab.jsx:168`). On a plan to choose "Back to plans" stays | `src/components/CommandCenter/hub/hubCopy.js:909` |
| 2 | "Its report is expected {day}." | Under the agent, when a company around the stock is lit, `src/components/CommandCenter/hub/monitorModel.js:340` | The calendar says of that day that it is only expected. "It reports {day}." stays for any other | `src/components/CommandCenter/hub/monitorCopy.js:60` |
| 3 | "No check ran this week." | Agent Notes, the page of a past week, `src/components/CommandCenter/hub/monitorNotesModel.js:51` | The week comes with the code `no_check` and a check was due in it. A week without a code stays without the line | `src/components/CommandCenter/hub/monitorCopy.js:243` |
| 4 | "{stock} reports next week." | Agent Notes, this week's page, `src/components/CommandCenter/hub/monitorNotesModel.js:70` | The stock's next report is in the next calendar week, however many days that is | `src/components/CommandCenter/hub/monitorCopy.js:250` |

**They fit.** In the whole hub at 320, 360 and 390 px, in this computer's font and in Inter, nothing is cut: one line of text each for 1, 2 and 3, and two for line 4, whose words are as long as the ones it takes the place of.

**What line 4 changed.** 66,430 pairs of a day and a report day, main's model against this one: 65,793 say what they said. The others say line 4 now: 286 said "in 1 week", 78 "in 2 weeks", and 273, less than seven days away, nothing. The 78 are reports 11 to 13 days away. Line 4 stands in the note's second place, as "in 1 week" did. In a week that says how often it checked, what it could not read or which part is open, that stands there, and line 4 is not said: an ordinary week with a quiet check is such a week.

## 2. The calendar day

`Day` in `src/components/CommandCenter/sections/MonitorCalendar.jsx:71-76` and `:84`. Two marks stand under the number on every phone, as they did at 320 and 360 px. The number's line is 12 px high then, not 15, and on today, whose number is as light as the ring, two marks are 10 px and not 12. So the chosen day's ring touches nothing above or below, in the height the day had.

Fri Jan 29 of the example with two things on it, chosen, on a screen of 390 px:

| | Before | Now |
|---|---|---|
| From the number to the day's edge, this computer's font | 2.75 px | 15.75 px |
| The same in Inter | 1.66 px | 14.66 px |
| The ring takes of that | 2 px | 2 px |
| The month, six weeks | 257.02 and 289.02 px | the same |
| The month and the day's text | 400.02 and 432.02 px, of 779 px free | the same |

- **From pictures at four to one,** on phones of 320 to 430 px, both fonts: a two-mark day's number and marks stand at least 4.5 px from the ring at the sides, 1 px above and 1.5 px below; on today at least 4, 1 and 2 px.
- **Nothing else moved.** Every day with something on it was measured before and after, in both fonts: 1,715 at 390 px, in 78 calendars with 322 months, 78 of them of six weeks; and 1,404 at nine more widths, in rows of 292 to 752 px. The marks of the two-mark days went under the number, no other day moved, and no month, no day's text and no open row changed its height. In the whole hub, on six phones in both fonts, all 48 cases have the numbers they had.
- **Every window up to 1,267 px wide has it,** for the open row is drawn in its phone's form there (a row under 760 px): every phone, a tablet, and a smaller window on a computer, where there was room beside the number. From 1,268 px on, in the wide form, a day is as it was.

A first version (`2fa07ef5c`) gave such a day 2 to 4 px more. It cost a month of six weeks 11 px at 390 px in this computer's font, and was given up for this one.

## 3. The comments

- `api/_utils/planUpdates/model.js:151-155`: the event lines are approved since 28 Dec 2026. No line of code in that file moved.
- `src/components/CommandCenter/hub/monitorCopy.js:3-6`: where each approval is from, and the four labels that are the locked drawing's own.
- `src/components/CommandCenter/hub/monitorNotesModel.js:7-8`: what a past week without a check says now.

## 4. Tests and planted bugs

Each line has a test where it shows and one in the nearest case where it must not: lines 2 to 4 in the models, line 1 on the screen, where the other three are tested too. For line 4: six and seven days away in the next week, in this week, and two weeks away (`src/components/CommandCenter/hub/monitorNotesModel.test.js:97-108`).

**44 planted bugs, all caught,** each in a copy of the tree and undone by editing back, proven by the file's hash: 4 for line 1, 3 for line 2, 4 for line 3, 7 for line 4, 4 for a changed letter in each line, 19 for the calendar day, 3 for lines 2 to 4 on the screen. All that the page names are among them. Nine were missed at first: a computer's day drawn with a phone's low line, which a row holds now, and eight that move a day's number or marks (R8 below).

## 5. The reader

One fresh Sonnet 5.6 reader, read-only, on a copy of the commit without `scripts/experiments`, with the page word for word, in three rounds: the four lines and the comments on `2fa07ef5c`, the calendar day and the mends on `ccaf49593`, and the last mends on `4613b868f`. **16 findings: none HIGH, 1 MEDIUM, 8 LOW, 7 NIT.** Each was checked against the code, and each holds. 11 are mended, 2 are as the page says, 2 are kept with a reason, and 1 is in a file that was not in this go. The last two mends are comments, close to the reader's own words, and nobody read them after.

| No. | Grade | What it says | Answer |
|---|---|---|---|
| R1 | Low | The comment in `planUpdates/model.js` said that no update can be answered while the check is off. One can, once the check has run and is switched off again | True. Said rightly now. `api/_utils/planUpdates/lines.js:9` says the same of today, and was not in this go |
| R2 | Low | A report in the week after next, eight to ten days away, still says "in 1 week" | As the page says. A question for the founder |
| R3 | Low | A past week in which the stock reported and no check ran says "No check ran this week. {stock} reports this week." | As the page says; the second sentence stood alone before. A question for the founder |
| R4 | Low | The words test's header said that every line is from an approval; four are the drawing's | True. It names them now |
| R5 | Nit | Two comments said that the way back leads to Monitoring from a plan the player follows. From one that was followed too | True. Both say so |
| R6 | Nit | "From seven days on" decided nothing any more in the line that picks line 4 | True. The condition is gone; all 66,430 pairs say the same without it |
| R7 | Nit | "No check ran, when one should have" claimed more than is known | True. The comment says that the line is right whatever the reason |
| R8 | Medium | The row on the ring did sums on the day's height, its number's line and its marks' size. It did not see what places them: a gap, a margin, or a day's things at its top passed | True: three planted changes of the reader's stayed green, and five more. The row works out now where the number and the marks stand, and catches all eight |
| R9 | Low | That row's title gave today's number a pixel of air whatever stands under it. With four things on a phone of 320 or 360 px there is none | True. The title says "two things or three", and four are in the row too |
| R10 | Low | Today's two marks are 10 px and were 12. That wins one pixel of air above and below; the reader would keep 12 | Kept, and told to the founder. Today's number is as light as the ring, and with 12 px it would stand against it at 320 and 430 px |
| R11 | Low | Two marks stand under the number in wider rows too, of 388 to 759 px, where nothing touched the ring | Kept, and told to the founder. The code has one form for all of them. On main the number stood 2.5 px or more from the ring at 430 px, 1.2 px at 412 |
| R12 | Nit | `lines.js:9` still gives the reason that R1 found wrong | As for R1: not in this go |
| R13 | Nit | "No check was due" is said by the days that were sent. A calendar that could not be read, or the player's own "Check again", is not seen | True, and so on main. The comment says "by the days that were sent". The rule itself was not in this go |
| R14 | Nit | A kind that is switched off does move the day's own number, as on main | True. The comment and the row's title say "no other day" |
| R15 | Low | That row's comment said that it reads every style that places a day's things. A side padding, a border, a margin on one mark, a shift, or a third part under them would pass | True. The comment names what is read, and that the marks' lines are given by hand. The day itself was measured in a browser (section 2) |
| R16 | Nit | The marks keep their side of the number when a kind is switched off, not their very place: with four on a day of the smallest phones they move about 5 px | True. The comment says "their side of the number" |

`docs/BUILD_RULES.md` asks more lenses of a change of ten files or more. This one has 16, seven of them the product's and nine tests; the page names one reader. Its rounds covered seven passes: the letter, states and dates, the calendar day, the tests, the comments, what must stay, and a player's eye.

## 6. Checks at the end

| Check | Result |
|---|---|
| The full suite in WSL, Node 20, `TZ=UTC`, 8 workers, on `f9e8efd7a` | exit 0 after 784 s. Test Files 2,179 passed, 16 skipped (2,195). Tests 67,826 passed, 231 skipped (68,057) |
| The lint gate, the whole repository | exit 0 |
| The app built with the switch off, main against this branch | the same: 129 files each, 128 of them with the same text. The other is the source map of the hub's chunk, and only the text of `hub/hubCopy.js` in it differs |
| Trial merge with `origin/main` | clean, and so with the open drafts 1265, 1094, 1070 and 980 |
| Whitespace, fenced files | clean; none of the 16 files is fenced |
| The local page, built from the same code and not kept in the repository | 82 states and 21 lines at six sizes, and its 36 places: none missed, no request to a web address |

## 7. Found, not mended

- **Today with one thing on it touches the ring on some phones,** as on main: its number, at 375 px at the left, and at 320 and 360 px at the top.
- **A day with four things touches the ring at its sides** on phones up to 375 px, as on main. At 390 px it stands 0.75 px from it.

## 8. Not run

The suite on Windows, any browser but Edge, a real phone, the rules' emulator tests (no rule changed), and GitHub's own checks, which are not waited for.

One command was refused while building: a text search over the whole `scripts` folder, which holds `scripts/experiments`. It never ran, nothing was read, and no search went over that folder after it.
