# Build record: the onboarding guide, sessions 1 and 2

**Date:** 25 Dec 2026. **Branch:** `claude/onboarding-guide`, cut from `main` at `3efc710d3`. **Switch:** `ONBOARDING_GUIDE_ENABLED`, `false` (`src/config/onboardingGuideFlags.js:16`). **Status:** draft pull request on Hold. The founder merges.

The go: the plan thread's page of 24 Dec 2026, 8:58 PM CT ("the go"). It follows `PHASE0_ONBOARDING_GUIDE_DEC24_2026.md` ("the report") and the rulings of 4:20 PM CT the same day. The review record is `20261225_ONBOARDING_GUIDE_REVIEW.md`.

A path that starts with `hub/`, `sections/` or a bare file name is under `src/components/CommandCenter/`. Lines are those of `4a54e4676`, the last commit before the records.

## 1. Verdict

| What the go asked | Result |
|---|---|
| Session 1: the switch, the part model, the two marks, the strip, Meet, the places, the thought screen | **Built.** Section 2 |
| Session 2: the example, "You brought a thought", the pointers, After Follow, the end and its seam | **Built.** Section 2 |
| The five carries | **Done.** Section 3 |
| Only the approved words | **Yes.** One table, `hub/guideCopy.js`, held to the letter by `hub/guideCopy.test.js` |
| With the guide's switch off: the same bundle, no new read, nothing stored | **Yes.** Section 6 |
| Reduced motion: the end at once on all five moving screens | **Yes.** Held by tests, and seen in a real browser |
| Phone and desktop width in a real browser | **Yes.** Every step and 18 special states, at both widths and at 320 px. Nothing of the guide runs over the edge |
| The report's section 9 table, every row, with its planted bug | **Done: 27 rows, 79 planted bugs, every one caught.** Section 8 |
| Fresh reviewers on Sonnet 5.6, given a file list | **Thirteen readers, 78 findings, 5 of them refuted.** The review record |
| The full suite, once, in WSL | **Exit code 0. Test Files: 2,057 passed, 16 skipped (2,073). Tests: 56,990 passed, 231 skipped (57,221)**, on `4a54e4676`, the last commit before the records. Node 20, 8 workers, 9 minutes. The skipped files need a browser, the database emulator or a capture run, and skip themselves here. This branch changes none of them |
| The lint gate | **Exit code 0**, on `4a54e4676` |
| Cost | $0. No model call, no search, no request to the live site, no read or write of the live database |

## 2. What is new, part by part

One function finds the part (`hub/guideModel.js:68`). It asks its rows from the top, and the first that fits decides. It reads the tab's one answer, this visit's memory and the browser's mark. The server keeps nothing about the guide.

| Part | When | What the player sees | Where |
|---|---|---|---|
| 1. Meet your agents | The notice is still to be accepted | The two agents, the two archetypes on offer, Continue. It opens today's notice | `sections/GuideMeet.jsx:77` |
| 2. Start with a thought | Accepted, no plan and no run | Five places and a box for own words. Then the thought, and the direction it becomes | `sections/GuideThought.jsx:70`, `sections/GuideThought.jsx:261` |
| 3. Watch them work | A run is going, or its last ticks still light, or the example is still open | The run as it moves, and "Play the example". While the example plays the run stands over it, small | `sections/GuidedWork.jsx:64`, `sections/GuideExample.jsx:73` |
| Between 3 and 4, once | The run this visit saw has a plan on the board, and began with a thought | "You brought a thought. This is a plan." | `sections/GuidePlanSheet.jsx:42` |
| 4. Read a plan | There are plans to choose from | The strip over the board, and up to four pointers on the plan's page | `sections/GuidedPage.jsx:54`, `sections/GuidePoints.jsx:80` |
| 5. Follow it | The first Follow | What happens now, in the page's place. Then the plan where it lives, and "Finish the guide" | `sections/GuideFollowed.jsx:38` |

**What is kept where**

| Where | What | Until |
|---|---|---|
| The browser, for each account (`cc.guide.{uid}`) | Two marks: the guide is over, and the pointers are behind the player (`hub/useGuideMarks.js:40`) | For good |
| This visit's memory (`GuideScope.jsx:36`) | The pick, what was typed about each place, which screen is open, the first Follow | A reload |
| The server | Nothing new. The place and the thought go along with a start, as the small pull request built it | |

**One list decides what is offered:** `hub/guideModel.js:22`. The Contrarian joins with one entry there, one line in `meet.one`, one in `example.lead`, and one example.

**The example pictures** were made by the app's real pattern reader from made-up prices (`hub/guideExamples.js`). A test asks the reader again and compares every answer with the table (`api/_utils/planPicture/guideExamples.test.js`).

## 3. The carries

| The go's section 2 | Done |
|---|---|
| 1. `startedFrom` in the player's copy | **Yes.** On the `sessions` entry (`api/_utils/playerExport/model.js:118`). One start makes one session for each company, and each has it. A followed plan goes into the copy as it is stored, and it is stored without the thought: the form it came from has it, under the same id. The board's rows are not in the copy. So nothing more is owed there. A row in `api/_utils/playerExport/model.test.js` holds all of it. The runbook's line for `forms` ("what they typed or dropped in") covers it. The field table in `20261224_NOTICE_V2_AND_PLAYER_COPY_BUILD.md` is of the day before and does not name it |
| 2. "Try again" keeps the thought | **Yes.** The place and the thought stay with the draft, and the same press is sent again whole, with its request id (`src/hooks/useHubPlans.js:96`). A press whose answer never came is known again by its words and its thought (`src/hooks/useHubPlans.js:97`) |
| 3. The seam for the update panel | **Yes.** The guide ends on the Following half with E1's first sentence and "Finish the guide". E3 and E4 are not built, and a test holds that nothing about checks to open is promised |
| 4. Main moved? | It did not move: `3efc710d3` at the start and at the end |
| 5. No check day after Follow | **Yes.** "the next market night" stands in the day's place (`hub/guideCopy.js:163`). The screen counts no date |

## 4. Every place the screen differs from the version 3 mockup

| Where | What is different | Why |
|---|---|---|
| Everywhere | Nothing breathes or pulses again and again. Parts that come in one after another wait for the one before, not for a clock | The ruling "no new loop"; the hub allows movement only through the app's motion settings |
| Meet | No small price lines on the two archetypes | Made-up prices may stand only in the labelled example |
| Meet, phone | Continue is at the end of the page, not fixed at the bottom | The app's own bar is there |
| The strip, phone | "Step 2 of 5" beside the numbers, without the lines between them. At 320 px "Skip the guide" goes under the numbers | The five names do not fit |
| The strip, part 3 | The button says "Play the example" | W4, as approved |
| The thought | It takes the tab's place and does not cover the app. The hub's tabs stay in reach | The hub's own way: a sheet over it would have hidden the app's bars |
| The thought, desktop | The short lines between the columns come with their column | One arrival for each column |
| The direction | T6 is a line under the box, with one fixed hint. No suggested directions to press | The ruling; there are no offers yet |
| The wait | The small run bar speaks the run's own words. It stays at the top only on the phone. With one plan, or none, it has no button: the player presses "Close" | Only approved words; "See them" is about more than one |
| The example | "Setup found", "Press Play. 5 steps, about 20 seconds.", "{archetype}'s pattern" and "the last three months" are not there | Not on the approved list |
| The example | The stop and one limit differ by a few cents (Trend Follower: stop $48.35 for $48.36, limit $51.48 for $51.44. Diversifier: stop $61.93 for $61.96) | The app's real reader works them out from the mockup's prices |
| The plan's page | No arrows to the next plan, no price, no "Led by", no ring, no Follow bar that stays, no Play on the board's cards | The real page and board do not have them, and the go adds none |
| The pointers | The card lies under its part, inside the page. On a plan with nothing to play the ring goes round the server's line and "Play the example" together | It goes where its part goes, and nothing is measured. The card would have lain on the button |
| After Follow | It stands in the page's place, not over the whole app. One line, "every market night", instead of four nights with dates | The rulings 5 and 6 |
| The end | Over the Following half, not the Overview | The ruling 5 |
| Several screens | The sentences under the mockup's stage, its empty state's words and button, "All done", and its small pop-ups are not there | Not on the approved list |

## 5. Choices the go does not name

| Choice | Why |
|---|---|
| The unchanged pick works while the League week is still being read | Nothing is asked for, so nothing has to be known |
| If the agent's own record cannot be read, today's card with the notice stands in Meet's place | Meet can say nothing about an archetype it does not know, and the player must not be stuck |
| Each of the five places keeps its own thought and its own direction until the server has that very direction, or a reload | A player can look at two and lose neither |
| A start that failed is said over the thought it was made with, and over the places. One that was refused because another browser's run is at work is said over that run. All in the app's own lines, and the typed words stay | It was found that a player who had gone back was told nothing |
| Today's box, once the guide is over, holds the direction of the last start while that one is out or has failed, else the one they worked on last. With its thought (`hub/guideModel.js:105`) | The line about a start must stand by the words it is about, and nothing typed is lost |
| G5 rests during the minute's limit | Nobody is working then |
| G7 is also said when a company was left out because the month's money ran short | The server's code says that what was looked at did not hold up |
| "You brought a thought" is shown only to a visit that saw the run going | Else it would come again after each reload |
| A pointer that asks for Play is behind the player once Play was pressed, and "No pattern here" is remembered apart from "found its pattern" | Neither is said twice, and neither is lost |
| The card that stands stays until the player goes on, also when the plan's chart comes late. A plan's page that has nothing left to say but "Want to keep watching it?" waits the second or two until its chart is there | No card is taken from under a player who is reading it |
| When the player presses "Back" before Follow's answer comes, the guide ends quietly | The plan is followed, and they are looking at something else |
| At part 5 the run's panel is drawn, unless that run had shown all it had at the moment of Follow | Else an old panel would stand between the strip and the plan |
| A stock's short name leaves out the article, the legal form and the kind of share. "Group", "Holdings" and ".com" stay. So does the legal word of the five companies that have no name without it: Southern Company, News Corp, People Incorporated, Pool Corporation and TMC the metals company | "Home Depot", but "Match Group", "Trip.com" and "News Corp". Tried on every name the server knows, 2,459 of them (`api/_utils/researchDirectory.test.js:120`) |

## 6. The switch

| State | How it was checked | Result |
|---|---|---|
| **As it ships: both switches off** | `main` and `4a54e4676`, each built with Vite in the same folder on Linux, every file but the source maps compared by its hash | All 66 files are the same, names and bytes, the stylesheet among them |
| **The Plans tab on, the guide off** (the pilot before the guide goes on) | The same, and once more without minifying, line by line | With the hashes in the names masked, 64 of 65 files are the same. The other one is the hub's own file: not minified, it has the same 12,290 lines in another order |
| **Control: the guide on** | The same comparison | 7 files have other lines. "Meet your two agents", "Skip the guide" and the marks' key stand in one file each with the guide on, and in none in the two states above |
| **No new read, nothing stored, with it off** | `CommandCenterHub.guideOff.jsdom.test.jsx`: the hub with the switch off reads no `cc.guide` key, writes none, and asks the server for what it asks today | Passes |
| **The guide on, and over** | Today's own suites of the Plans tab (nine files), run in a copy with the switch on and both marks set | All 929 tests pass. The control, the same without the marks, fails |

With the guide's switch on and the Plans tab off nobody sees anything: the guide is drawn only on that tab, and only for a player who is asked for the notice.

## 7. Guard additions

Each is a named addition. No check is loosened.

| Guard | Added |
|---|---|
| `src/config/flagPinGuard.test.js` | The switch's file in `FLAG_SOURCE_MODULES`, its entry in `DARK_BY_DESIGN` |
| `hubCopy.guard.test.js` | The guide's table in `COPY_TABLES`. `hub/guideExamples.js` is named as the example's data: only the block between its two marks (the reader's own answers) is left out of the row "no copy in place", and two new rows hold the marks and what stands outside them. `api/_utils/planPicture/guideExamples.test.js` holds that block to the reader's answers, letter for letter |
| `commandCenterHub.mount.guard.test.js` | The switch's file in `PERMITTED_TERMINALS` and in the names it knows. `hub/useGuideMarks.js` in `ALLOWED_ACTIVITY`, for the browser's store only. Two services by file: `GuideScope.jsx` may ask who is signed in, `sections/GuideMeet.jsx` may change the archetype, and its one call is pinned. The row on who uses the store lists two files. A new row holds the marks to `localStorage`, one key and two names |
| `commandCenterHub.activity.guard.test.js` | The guide's ten component files and five models, held to "no effect, timer, listener or observer". A new row holds both lists against the files on disk |
| `src/theme/motion.guard.test.js`, `src/theme/tokens.guard.test.js` and their baselines | Sixteen files each, all at zero |
| `src/components/AgentForm/AgentForm.s1.jsdom.test.jsx` | `sections/GuideParts.jsx`, which draws the two agents, in both lists |
| `CommandCenterHub.plansTab.jsdom.test.jsx` | Four of the guide's files may read the tab's words, and `GuideScope.jsx` the tab's one read |
| `portfolioHub.flagOffBundle.test.js` | New rows: with the switch off nothing of the guide is in the build, and a planted leftover is caught. The eight files that ask the switch and the fifteen that must fold away are held against the disk. One row on the stylesheet |
| `api/_utils/playerExport/firestore.test.js` | `../directionPlans/startedFrom.js` in the list of what the copy loads |
| `PlanPage.chart.jsdom.test.jsx` | The guide's page as the second place that draws the plan's page, held to the same rule as the first |

## 8. The report's table of tests, row by row

| What must hold | Planted, each alone | Caught by |
|---|---|---|
| Each row of section 2's first table gives its part, in that order | The part: plans to choose from win over a run that is going. The part: "say it in your own words" although no start is possible | guideModel |
| The first Follow shows part 5 in that visit, and a reload does not bring the guide back | The first Follow: the "over" mark is asked before this visit's Follow. The first Follow: the mark hides the screen after it the moment it is written | guideModel, guidePlans |
| G5 only while the run is really working | G5 is said on a run that nobody works on. G5 is said through the minute's limit | guideModel, guidePlans |
| G7 only after the two endings it is true for | G7 after any run that finished nothing. G7 held back for a company that was left out | guideModel |
| Nothing is drawn while the notice is not ready, or the read is missing | An empty answer gives part 1. A note that is not ready gives part 1 | guideModel |
| A player with a followed plan never sees it; stopping that plan does not bring it back | The first Follow writes no mark. A plan that was stopped since does not count as followed. A plan followed in another way leaves no mark. A player who is asked for no note gets a mark | guidePlans, guideModel |
| The marks belong to the account, and a blocked browser store does not break the tab | One key for every account. The store is read without a guard. The store is written without a guard. A mark made in another window is lost. A late answer writes the other account's marks to its own. A late answer about another account takes this one's marks away | guideStart, useGuideMarks, guidePlans |
| An unchanged pick sends no request | Continue always posts | guideStart |
| Only the constant's archetypes are offered, and none without a pattern | Speculator is offered | guideModel, guideCopy, guideStart |
| Meet sets the League loadout | Meet sends the BaggerBomb loadout | guideStart |
| A failed save keeps the player on Meet; a League lock shows its day | Continue goes on after a 409. Continue goes on after a save that failed. The day of the lock the server named is dropped. The day of the lock the hub read is dropped | guideStart, guideModel |
| The thought is never sent as the direction, nor the hint | An empty direction box sends its hint. The thought is sent as the direction. The box beside the places sends its hint. The thought fills the direction's box. An empty box beside the places goes on to the direction | guideStart |
| The thought never reaches a prompt, a search or the log | The thought is added to the area prompt's words (kept as part of the direction). The log prints the body of a refused start | shared-research.guideGroundwork.route |
| The thought is cleaned, cut at 160, its place from the closed list | The raw thought is stored, not cleaned or cut. Any place is accepted | shared-research.guideGroundwork.route, startedFrom |
| Every plan of the run carries it, and an invited player receives it | Put inside `run`, so the other plans of the run lose it. Left out of an invited player's list, on the run. Left out of an invited player's list, on a row | shared-research.guideGroundwork.route, playerView |
| A changed thought is a new press | A changed thought is still "the same press". A changed thought is taken for the one a run began with | useHubPlans.startedFrom, useHubPlans.guide |
| The example always carries "Example", never "From the close on", and asks the server nothing | The example has no "Example" over it, in the wait. The example has no "Example" over it, over a plan. The example says "From the close on". The example asks the server. The example in the wait does not say that its prices are made up. The example over a plan does not say that its prices are made up. A price of the example is not the one the reader answered for. A word typed by hand in the example's table | guidePlans, guideExamples |
| An archetype with no pattern gets no example, no third pointer, no Play line | The Trend Follower's example is shown to everybody. A pointer to a pattern for an archetype with none. The question about the chart for an archetype with no pattern. "it waits for its own pattern" for one that has none. "what {archetype} sees on the chart" for one that sees nothing | guideExamples, guidePlans, guideModel, guideStart |
| F4 shows only when nothing plays; F5's second sentence only with a stop and a target | "No pattern here" beside "Play the pattern so far". "It ends on a stop and a target" on a pattern without both | guideModel, guidePlans |
| A pointer whose target is missing is skipped, and the last one can always be closed | The walk stops where a part is not there. The last pointer cannot be closed | guideModel, guidePlans |
| Pointers never cover a playing pattern or an open sheet; Escape closes them | A pointer stands over a pattern that plays. A pointer stands under an open sheet. A pointer stands under the example. Escape does not end the pointers | guidePlans |
| The check day is the server's; a day that has passed gets its own words | The check day is counted from the Follow. A day that has passed gets no words. The day that has passed stays on the screen | guidePlans |
| A locked player sees M10 or M11 before any press, and can go on | The lock is said only after a refused save. A locked player cannot go on | guideStart |
| The direction box asks the phone for no capital letter | The guide's direction box asks for a capital letter | guideStart |
| Without the update panel the guide ends on the Following half, and promises nothing about checks to open there | E1 promises the checks that are not built. E1 over the half it is not about | guideCopy, guidePlans |
| With the guide's switch off: the same bundle, no new read, nothing stored | A top-level call is left with the switch off. The guide's scope is drawn with the switch off. The at-rule is named in one piece, and the stylesheet gets a rule. A file nobody listed takes something of the guide | portfolioHub.flagOffBundle, guideOff |
| Reduced motion shows the end state at once on all five moving screens | Reduced motion: the thought's parts still wait. Reduced motion: the rows of the thought beside the plan still wait. Reduced motion: what follows the Follow still waits. Reduced motion: the example plays by itself. Reduced motion: a pointer still glides in | guideStart, guidePlans |

## 9. Seen, and left

| What | Why it is left |
|---|---|
| **On `main` today:** on a 320 px phone the yellow "Play the pattern" button runs 13 px past its card, with the guide off just the same | Outside this task. Reported, not fixed |
| The pointers' cards are not announced to a screen reader when they come. The one a player moves to takes the focus | The first comes as the page opens, and must not take the focus from the page |
| A save of the archetype that the server never answers keeps Continue busy until the browser gives it up, or a reload | As on every button of the app that waits for an answer |
| With the guide and the Plans tab both on, the browser's mark is also read for a player who is not in the pilot. Nothing is drawn, written or sent | The tab's own answer comes later than the hub |
| Parts 3 and 4 show no box for another direction. A player who wants one presses "Skip the guide" | As in the mockup |
| "Your plans do not cover Materials." is said in the Diversifier's example | It is the app's own sentence for that step |

## 10. For whoever builds next

- **The update panel** adds its line to the Following card, then E1's second sentence, E3 and E4 can come. The place is `sections/GuidedWork.jsx:180`.
- **The Contrarian** joins as in section 2.
- **The switch goes on last,** after the notice's contact address, the Plans tab, the night's wake and check with the panel, and the chart. The order stands in `src/config/onboardingGuideFlags.js`.
