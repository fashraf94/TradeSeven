# Review record: the stock notebook's screens

**Date:** 31 Dec 2026. **Branch:** `claude/stock-notebook-screens`, a local branch while it was reviewed, pushed on 1 January 2027 on the founder's yes. **Reviewed:** the whole branch against main `bebe97ef26a3`, 14 new files, at `34f872d`; then each round's mends at the commit that holds them: `1690e48`, `aef7537`, `a6fc31d`, `599f7d5`, `119a0d8`, `7c7f848` and `0123e69`. The build record is `20261231_STOCK_NOTEBOOK_SCREENS_BUILD.md`.

The change is over the line of `docs/BUILD_RULES.md` §2 (ten files, or 1,500 lines), so this review is the one that section asks for: several lenses, and every finding handed to another reader who is told to refute it.

## 1. Verdict

The screens hold. Seven rounds, each by readers who had not seen the folder before, brought 100 findings that stood. 97 are mended, each with a test that fails without the mend where a test can see it. Three are left: words that were not saved and another stock (U7), which the step that saves notes has to settle, and two rows of presses that nobody makes in earnest (I5, I6).

What they weigh has gone down with each round. The first had four findings that I weigh as breaking, the second one. From the third on nothing breaks and nothing is lost: what came then is rare timing around the end of the year that is played, prices that stand a little wrong in rare pictures, and side effects of my own mends, which I answered with simpler rules.

## 2. How it was run

**The copies.** One `git archive` copy of the commit for each reader, each in a folder of its own, with `node_modules` linked. Read-only on git and on the working tree. Trials that change code ran in the reader's own copy.

**The three lenses of the first round.** N: every number, day and place, and whether each can be wrong or break. W: how the parts are wired, and what happens when somebody uses it, with a finger, with keys, with a screen reader, and when answers come late. R: the repository's rules, its existing tests, the words, the colors, the comments.

**The check.** When all three were done, each got another one's findings with one order: refute them, with a case of its own that runs. 36 findings: none refuted, 23 confirmed, 13 confirmed and smaller than the finder had said. Reader R also ran the whole suite on two copies, with the folder and without it.

**The second round,** on `1690e48`: two readers who had seen neither the code nor the first round, in copies made without `scripts/experiments`. Their lenses: U, what somebody can do with it while the notebook or the page around it changes; V, what is shown on any notebook, at any size, on any day. Then each got the other's findings to refute.

**The third round,** on `aef7537`: two more fresh readers, in the same two halves. **The fourth,** on `a6fc31d`: one, who was also told to refute the nine of the third. **The fifth, the sixth and the seventh,** on `599f7d5`, `119a0d8` and `7c7f848`: one each, with the last change and the question what it broke. What these four rounds found was not given to another reader to refute. Each finding came with a case that runs, and I ran it myself, before the mend and after it.

**To be told.** The copies were whole `git archive` copies, so each held `scripts/experiments` as main does. An existing test (`api/_utils/planPicture/planPictureImportGuard.test.js`) reads every code file of the repository it runs in, and it was run in those copies; some of its failing lines named a few files from that folder. No reader opened, listed or searched it, and no contents were printed. From the second round on the copies were made without it. In the second round the test runner also wrote its list of timings into the linked `node_modules/.vite`, and the browser asked its maker for an update, as it did in the fourth round as well. The proxy of this machine refused each time.

## 3. The first round's findings

The weight is mine, after the check: **breaks** (a page or a test goes down), **wrong** (something untrue is shown, or something is lost), **small**. The sentences are mine too, from the readers' reports.

**N: numbers, days and places**

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| N1 | breaks | A note's earlier words, or a further part of a habit, can name a picture there is nothing to draw from. The page went down when the year was played over that day | `readable` takes such a picture out everywhere, and the words stay. `notebookOn` passes each day through it | `notebookModel.test.js`, `NotebookView.jsdom.test.jsx` |
| N2 | breaks | "Compared" went down for a habit that is not counted in visits, and four kinds of proof had no name for their first tab | A row of its own takes the numbers it was given, or is left out. Every kind has a name | both |
| N3 | wrong | A note of a weekend stood on Monday, and the year showed it on the wrong day | It stands on Friday, the last market day there was, and the year shows its own day | both |
| N4 | wrong | While the year is played, a plan that still ran showed its end, and the pictures later prices | `notebookOn` cuts the prices at the day and ends no plan before its day | both |
| N5 | wrong | From the second day on, "Your first look" stood at today's price, and the line under the picture spoke of the time before it (R4 is the same) | The words stand at the day of the first look. A line of its own from the second day on | `notebookGeometry.test.js`, `notebookModel.test.js` |
| N6 | wrong | A count of more than 16 times draws the last 16 and did not say so (R5 is the same) | "The last 16 of 18 times", on the picture and aloud | both screen and geometry tests |
| N7 | wrong | From zero or from a loss, "then and now" gave a percent that means nothing, and a bar | No percent and no bar: its number says it | `notebookModel.test.js`, `NotebookView.jsdom.test.jsx` |
| N8 | wrong | A report that is still to come was drawn on the last day | Days are compared, not places. It is not drawn before its day | both |
| N9 | small | The dots of a plan stood at the day's close and not at our own price | They stand at the price we paid and got | `notebookGeometry.test.js` |
| N10 | small | What a part of a picture said stayed under the next note | It goes with its note | `NotebookView.jsdom.test.jsx` |
| N11 | wrong | A plan from before the picture was drawn at its left edge, a plan of one day was not drawn at all, and one in and out at one price made React warn of two equal keys | Left out; a dot; counted keys | both |
| N12 | small | A small part of a company's sales was drawn wider than its share, and narrow bars got thinner than they need to be | The width is the share, and the number stands over it. One rule for every bar | both |

**W: wiring and use**

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| W1 | breaks | The player's own words were lost when the form was closed while they were being saved, and an answer that came late moved the player | The words stay until they are saved. Closed on the way, the save goes on and moves nobody. If it fails, the button says "Not saved" and the words are behind it | `NotebookView.jsdom.test.jsx`, as every row below |
| W2 | wrong | The second tap of a double one gave a verdict on the note that had just opened. A verdict could also be given while the year went on under it | No press is taken for 400 ms after a layer opens or closes. No verdict while the year is played, and a press on the page that is read stops the year | |
| W3 | small | The Save button went dead under the focus | It stays a button and says that it is not ready | |
| W4 | wrong | An opened note that was gone left an empty page, and the focus went to the top of the document | The layer closes, and the focus goes to what opened it, or to the notebook | |
| W5 | small | On the desktop a new note opened where the last one had been scrolled to | Each note's page and each shelf's rows start at their top | |
| W6 | wrong | Two equal lines on one day of a story made React warn | Counted keys | |
| W7 | small | The notebook as a whole could take the focus | Only what scrolls, and a layer | |
| W8 | wrong | "Less motion", turned on in the middle of the year, did not stop its frames | It stops them, and goes on note by note | |
| W9 | small | A notebook that changed in the middle of the year threw the player back to its first note | The year ends on the note it was on | |
| W10 | wrong | Two fingers counted as a swipe, and the card could not be enlarged | One finger swipes, two enlarge | |
| W11 | small | A screen reader heard nothing when another note came up | One quiet line says the note that shows. It is silent while the year runs by itself. Layers have a role and a name | |
| W12 | wrong | A note that came in before the one being read moved the player to another note, and its open part changed | What shows stays, and an open part is known by its title | |

**R: rules and words**

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| R1 | breaks | One existing test went red: `planPictureImportGuard.test.js` looks for the name `planPicture` in every file, and this folder had a function of that name | It is `playPicture` now. The guard is untouched and all 18 of its tests pass | that guard |
| R2 | wrong | The line under the picture did not say what the thick line is, and only a color told a day a note had come back from any other | It says so, and that day is a square | `NotebookView.jsdom.test.jsx` |
| R3 | wrong | A move that prints as "0.0%" was counted as a fall and drawn red, and the two places with a year's number read it from two sources | The sign of a number is the sign of what is printed. One source each | `notebookModel.test.js` |
| R4 | wrong | The same as N5 | with N5 | |
| R5 | wrong | The same as N6 | with N6 | |
| R6 | small | One habit had no comparison beside it, which the notebook's own rule asks for, and "New" hid that a habit had stopped | It says how often any day at all does the same. "Stopped" comes before "New" | `notebookModel.test.js` |
| R7 | small | The folder's own guard on colors saw only whole strings, and let a color function or a named color pass | It reads inside strings, and a planted row stands for each kind | `notebook.guards.test.js` |
| R8 | small | The folder's own guard on imports knew one way to write a path | It resolves every path, and says what to do | `notebook.guards.test.js` |
| R9 | small | A few lines were not plain, or promised something | Written again | `notebook.guards.test.js` |
| R10 | small | A few comments said what the code no longer did | Written again | read |
| R11 | small | Two spoken labels ended with two full stops, and one left out the line of a coin flip | Mended | `NotebookView.jsdom.test.jsx` |
| R12 | small | Red words on a chosen row, and the edge of the text box, were hard to see. The question over the box was no label | 5.78 to 1 and 3.84 to 1 now. It is a label | `NotebookView.jsdom.test.jsx` |

## 4. The second round's findings

Two fresh readers read the mended code at `1690e48`. U: what somebody can do with it, and what happens when the notebook or the page around it changes meanwhile. V: what is shown, on any notebook, at any size, on any day. 36 findings. Each reader then got the other's with the same order to refute them: 1 refuted, 23 confirmed, 12 confirmed and smaller than the finder had said. Most need something rare. All that stand are mended, but for U7, which this folder cannot settle alone.

Files and lines here are those of the folder `src/components/Research/Notebook/`, at `0123e69`.

**U: use**

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| U1 | breaks | When the page took away what saves a note while the form was open, the form and its words were gone and the notebook stayed asleep under nothing | The form is there as long as it is open. A save with nothing to save it fails and says so | `NotebookView.jsdom.test.jsx:1140` |
| U2 | small | "Less motion" turned on in the device's own settings in the middle of the year did not stop it: the library's hook keeps the first answer it got | The device's answer is followed as it changes | `NotebookView.jsdom.test.jsx:992` |
| U3 | wrong | A saved note that came in closed a note the player had opened meanwhile, and took them to the new one | Whoever presses anything has gone on, and the note waits on its shelf | `NotebookView.jsdom.test.jsx:1101` |
| U4 | small | On two pages the focus fell to the document when the note that was read went | One rule for the focus: it stays in the notebook when what held it goes | `NotebookView.jsdom.test.jsx:329` |
| U5 | small | In four more places the second tap of a double one did something nobody meant | The same moment of rest there | `NotebookView.jsdom.test.jsx:860`, `NotebookView.jsdom.test.jsx:1122` |
| U6 | small | A note opened on the phone's form came back by itself when the room had been wide in between, also over the form or the year | It is closed when the form is opened or the year is begun | `NotebookView.jsdom.test.jsx:1604` |
| U7 | wrong | Words that could not be saved are lost when another stock opens or the view goes | Not mended here: it is among what is left, at the end. The contract at `onAddNote` says whose it is | |
| U8 | small | A habit with four parts had its last tab outside a narrow page | The tabs go on in a second row | the sweeps, under the checks on the mends |
| U9 | small | A layer that closed by itself took the focus from a box elsewhere on the page | It is taken from nobody | `NotebookView.jsdom.test.jsx:369` |
| U10 | small | A notebook that changed in the middle of the year threw the player back, where the note chosen before the year was the one that went | The newer choice stands | `NotebookView.jsdom.test.jsx:951` |
| U11 | small | A press on the page that is read stopped the year, a key did not, and the focus was lost as the year went on | Both stop it. The card keeps its buttons while its note changes | `NotebookView.jsdom.test.jsx:1382`, `NotebookView.jsdom.test.jsx:355` |
| U12 | small | "Less motion" turned off in the middle left a year that said "Stop" and stood still | It goes on from there | `NotebookView.jsdom.test.jsx:976` |
| U13 | small | Turning the phone closed the part that was open | The open part is held by the view, not by the page | `NotebookView.jsdom.test.jsx:630` |
| U14 | small | A screen reader heard the line under the picture while the year ran, and nothing when a save failed behind a closed form | The line is quiet. The failed save is said | `NotebookView.jsdom.test.jsx:1213` |
| U15 | small | "Close without saving" was said while the note was being saved | "Close" | `NotebookView.jsdom.test.jsx:1253` |
| U16 | small | Alt and the left arrow, the browser's way back, changed the tab | An arrow with another key held is the browser's | `NotebookView.jsdom.test.jsx:457` |
| U17 | small | A comment in a test said what was not so | The case is tested | with U10 |

**V: what is shown**

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| V1 | small | On two pages a plan's result stood there a day early while the year is played, when the day it ended has no price yet | Days are compared, not places | `NotebookView.jsdom.test.jsx:1493`, `notebookGeometry.test.js:277` |
| V2 | small | Notes from before the first price stood on the wrong day in the year | Each rest shows its note's own day | `notebookModel.test.js:350` |
| V3 | wrong | With no price yet of the day we came in, our line ran through a close from before it | Only closes that were ours | `notebookGeometry.test.js:441` |
| V4 | wrong | With plans and no note, "Your first look" could stand over what a plan came to | One search places both | `notebookGeometry.test.js:202` |
| V5 | small | Plans and no note: nothing said what the thick line is. A plan from before the picture: the words spoke of a line that was not there | The line under the picture goes by what is drawn | `notebookModel.test.js:201`, `notebookModel.test.js:211` |
| V6 | small | While the year is played, the rows asked today's open questions | The past asks nothing: what was unknown then is not kept | `NotebookView.jsdom.test.jsx:891` |
| V7 | small | A price was left out of a plan's picture though it had a free place | A free place goes before everything else | `notebookGeometry.test.js:69`, `notebookGeometry.test.js:465` |
| V8 | small | Where all moves are small, one that prints as "0.0%" had a tall bar | It is drawn as 0 | `notebookGeometry.test.js:320` |
| V9 | small | Twelve years in a narrow picture read as one number, and a number could stand in the dashed line | Two digits where four have no room. The number stands over the line | `notebookGeometry.test.js:380`, `notebookGeometry.test.js:373` |
| V10 | small | A share with a decimal was cut to another number | A number that has no room stands beside its name | `NotebookView.jsdom.test.jsx:768` |
| V11 | small | A habit that held again and stopped again was rested on once | The year rests each time it turns | `notebookModel.test.js:295` |
| V12 | small | A short plan's picture often had no month under it | The month it starts in stands there | `notebookGeometry.test.js:97` |
| V13 | refuted | The player's own note about a plan was said to end its row with that plan's result | A note of theirs has no plan in the contract. The model asks for it all the same | `notebookModel.test.js:88` |
| V14 | small | Prices around a dollar had two precisions in one picture | All have the decimals of the last price | `NotebookView.jsdom.test.jsx:681` |
| V15 | small | The new line under the picture was cut at 320 px, and a long name or "You and the Film Room" in a few other widths | Smaller letters there, the symbol for a long name, "Film Room and you" | `notebookModel.test.js:201`, the sweeps, under the checks on the mends |
| V16 | small | Three numbers were said aloud without what they are | "Our plan of Apr 7: +7.6%", and a picture's words begin with what it is | `NotebookView.jsdom.test.jsx:672` |
| V17 | small | The sample knew one number a month early | Each version of that habit has the count of its own day | `notebook.guards.test.js:173` |
| V18 | small | The folder's own color and motion guard missed three ways to write one | They are caught, with a planted row for each | `notebook.guards.test.js:57` |
| V19 | small | Six comments or tests said more than was so | Written again, or the test now asks it | read |
| aside | small | React warned in development when words lost their picture on an earlier day | The two margins are never mixed on one element | `NotebookView.jsdom.test.jsx:1539` |

## 5. The third round's findings

Two fresh readers read the mends of the second round at `aef7537`, in the same two halves. A: what somebody can do with it. B: what is shown. Each also ran the cases of the second round again: all of them are mended, and two had a small rest (B4, B5). Nothing breaks and nothing is lost any more: 9 small findings, five of them older than the change they read. The reader of the fourth round was told to refute each of them: none was refuted, and A1 and B4 were smaller than their finder had said. "What was done" is how it stands now, after all the rounds. Files and lines here are those at `0123e69`.

| Id | What was found | What was done | Held by |
|---|---|---|---|
| A1 | While the year is played, the second click of a double one on a row opened another note: the first one stops the year, today's notes come in, and another row stands under the finger | One rule for the whole notebook: a press that ends the year is followed by the same moment of rest as a layer that opens | `NotebookView.jsdom.test.jsx:1474` |
| A2 | A room that turned back to the phone's form, with a note open, took the focus out of a box elsewhere on the page | A layer that comes by itself takes the focus only if it was in the notebook | `NotebookView.jsdom.test.jsx:389` |
| A3 | On the phone the focus on "The next one" was lost when the year came to a shelf with one note. On two pages somebody who went into the page beside the year with the Tab key had their focus moved to each new note, which a screen reader says each time | On the phone the card keeps its buttons while the year is played. On two pages the year ends where the next note would take the one that somebody is on | `NotebookView.jsdom.test.jsx:355`, `NotebookView.jsdom.test.jsx:1401` |
| A4 | The test that the focus is taken from nobody opened no note in its second half, so it held only half of what its name says | It opens one | `NotebookView.jsdom.test.jsx:369` |
| B1 | On the day the first plan begins the line under the picture spoke of a thick line that nobody can see yet | The dot of the day has that line's color on every day we owned the stock, so there is something to see from the first one on | `NotebookView.jsdom.test.jsx:1509` |
| B2 | In the picture of a plan that came and went on one day, each price could stand at the other one's dot (9 in 100 of the pictures tried) | A word stands nearer to another price's point than to its own only where no other place is free | `notebookGeometry.test.js:449` |
| B3 | The sample's 200-day habit was set beside a count that only December could know, also as it stood on April 1 | Counted again for that day, and a guard holds every version to the days that had come | `notebook.guards.test.js:189` |
| B4 | "Morgan Stanley before your first look. No notes yet." was cut on the smallest phone | A line without a name in it | `notebookModel.test.js:208` |
| B5 | From 16 years on the years' names touched each other on a narrow phone | Every second year has its name there, the last one always | `notebookGeometry.test.js:386` |

## 6. The fourth round's findings

One fresh reader read the mends of the third round at `a6fc31d`. Nothing breaks, but three of the mends had side effects of their own (F1, F2, F3). Each of the three was taken out again and a simpler rule put in its place, so this round made the code smaller where the third one had made it larger.

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| F1 | wrong | With the focus on a row while the year is played, the next shelf takes that row away. The notebook then gave the focus to the page beside it, took its own move for somebody who goes there, and ended the year | A focus that is lost goes to the left page, unless it was on a note that is read. Going to the page beside the year ends nothing by itself: the year ends there when the next note is due | `NotebookView.jsdom.test.jsx:415` |
| F2 | wrong | The prices of a plan of one to three days could still, or for the first time, stand at each other's dot | The rule is now the thing itself (B2) | the test of B2 |
| F3 | wrong | A thick line that is plainly there, of a plan of some days on a long picture, was no longer explained | The line under the picture speaks of it as soon as there is a plan, as it did before, and the dot of the day shows its color (B1) | the test of B1, `notebookModel.test.js:201` |
| F4 | small | "Stop" was not heard for 0.4 seconds after a press that had ended nothing | Only the end of the year, and what opens a layer or shuts one, begin the moment of rest | `NotebookView.jsdom.test.jsx:905` |
| F5 | small | A focus that came to the page beside the year by something else than the Tab key was still moved along | It does not matter any more how it got there (A3) | the second test of A3 |
| F6 | small | "The next one" on a shelf with one note only ended the year | It goes on along today's shelf, and so does a swipe | `NotebookView.jsdom.test.jsx:914` |
| F7 | small | From 28 years on, on the smallest phone, a year's name stood under the wrong column | It is centered on its own | `NotebookView.jsdom.test.jsx:735` |
| F8 | small | A form, or a note, that was opened by a press that does not bring the focus along did not take it (a screen reader and Safari press like that) | What somebody opens takes the focus from wherever it was | `NotebookView.jsdom.test.jsx:389` |

## 7. The fifth round's findings

One more fresh reader read the mends of the fourth round at `599f7d5`. Nothing breaks. Two of the four findings are new with that change, two are older, and the mends are about ten lines.

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| G1 | wrong, rare | A plan that came and went on the very day that is shown lies under the dot of that day, and the line under the picture spoke of a thick line | The dot has the line's color on the day a plan ended as well. Left: in the two or three days after a plan of one day its line still lies under the dot | `notebookGeometry.test.js:269`, the test of B1 |
| G2 | small, but it is kept | The year could end by itself while the mouse button was down on the page beside it. No moment of rest followed, and the second press of a double one gave a verdict (4 of 24 tries around that moment) | However the year ends, the moment of rest follows. A press is taken or held as a whole, so the first one still counts | `NotebookView.jsdom.test.jsx:1421` |
| G3 | small | A price could still stand at another price's point although a place of its own was free, where that place lies across the line of the price (1 in 12,240 pictures on a usual phone, 39 on a small one) | What a word says counts for more than how well it reads: it stands there only where nothing else is free. At the three sizes measured again (4,608 pictures each) no word stands wrong that had another place | `notebookGeometry.test.js:449` |
| G4 | small | A note that was shut from somewhere else on the page left the notebook with a claim to the focus, and it took it later | Shutting one claims the focus only when nothing else has it | `NotebookView.jsdom.test.jsx:407` |

## 8. The sixth round's findings

A fresh reader read the ten lines of the fifth round's mends at `119a0d8`. Nothing breaks, and neither finding is new with them.

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| H1 | wrong, rare | When the year ended under a mouse button that was held down for a third of a second or more, the moment of rest was counted from the start of that press and was over too early: the second press gave a verdict (8 of 16 tries around that moment) | The moment counts from the end of the last press | `NotebookView.jsdom.test.jsx:1421` |
| H2 | small | "Stop", pressed just as the year ended by itself, began it again | For 400 ms after the year has ended by itself no other one begins. Whoever presses then meant to stop it | `NotebookView.jsdom.test.jsx:1449` |

## 9. The seventh round's findings

The function that hears double taps (`useSettle`, `notebookHooks.js:99`) had been mended three times by then. So the seventh reader had that one function alone, at `7c7f848`, with two orders: say in a few sentences what it promises, and try to break that. It wrote a model of the promise, set 4,000 random rows of presses beside it, and pressed the real page with a mouse and with a finger. With a mouse nothing was left: none of 3,711 rows differed. All six findings are older than the change it read.

| Id | Weight | What was found | What was done | Held by |
|---|---|---|---|---|
| I1 | wrong, rare | A finger sends its mouse down and its click together, as it lifts. So its press was heard only at its end, and the second tap of a double one that stayed down for a fifth of a second gave a verdict | A press is heard from its pointer, which comes when the finger touches | `NotebookView.jsdom.test.jsx:505`, `NotebookView.jsdom.test.jsx:1644` |
| I2 | wrong, rare | For the same reason H1 and H2 were mended for the mouse only: with a finger, "Stop" under which the year ended began another one, and a tap right after it opened a note | As above, and the year's own rule (H2) is by the clock now, whatever it is pressed with | `NotebookView.jsdom.test.jsx:1421`, the test of H2 |
| I3 | small | So did the space bar on "Stop" | The same rule | the test of H2 |
| I4 | small | A form that shuts by itself, as a slow save comes back, was not followed by the moment of rest | It is | `NotebookView.jsdom.test.jsx:1184` |
| I5 | small | The Enter key on the page beside the year stops it, and the buttons for a verdict come back. A press of the mouse 120 ms later is taken, although it began in the moment of rest | Left. It takes a key and the mouse within an eighth of a second | |
| I6 | small | Two rows of presses still go beside the model: a key pressed while the mouse button is down, and something that comes by itself under a press that is itself held | Left. The first takes both hands at once. For the second the year, or a save, would have to end within 400 ms of a layer that opened, and opening one stops the year | |

These last lines were not given to an eighth reader. That reader's model was set beside them instead, now with the presses of a mouse, a finger and a key as a browser sends them: none of 3,323 rows differs, but for those of I6. Its cases with a real finger and a real mouse on the page are all right, and so are the cases of the rounds before.

## 10. What I found myself after the mends

| What | How it was found | What was done |
|---|---|---|
| A note that was just saved did not come up as the card once it was in the notebook: the mend of W12 had taken its place | An existing test | It is waited for, and shows as it comes, once |
| What a part had said came back when the year was over (the rest of N10) | A new test | It is gone as soon as anything else has stood there |
| A habit that is given a day it stopped before the day it was found took the page down | 20 made-up notebooks, pressed through in a browser | It gets no such stop |
| The second tap of a double one took the focus from the text box, so a phone's keyboard would close again | A real double tap in a browser | It is held from its start |
| "1 note pinned to their days" | A new test | "1 note pinned to its day" |
| A word left out of a picture still kept its place from the next one, which was then left out as well | Reading the mended code once as a whole | It takes no place |
| The first mend of the focus (U4) counted every press as "the focus was in here". With a screen reader on an iPhone, where a pressed button takes no focus, each press would have gone to the top of the notebook | The same reading | Only the press that closes a layer counts |
| One line of the sample was cut at 360 px, and next January a word in a plan's picture stood across the line of its report | The same browser runs | Shorter words |

## 11. The checks on the mends

Every commit had the folder's tests, the gate's lint, planted faults in the lines it changed, and the real page in a browser. A planted fault is one small thing made wrong on a copy; a test has to fail for it. Where none did, a test was added, and the fault planted again.

| Commit | Tests in the folder | Faults planted | On the real page |
|---|---|---|---|
| `34f872d`, the first | 110 | 215, all caught | Apple at ten sizes |
| `1690e48` | 189 | 327, all caught | Apple at twelve sizes, 20 made-up notebooks |
| `aef7537` | 236 | 182, all caught, 19 of them only after a test was added | The same at 15 sizes. At 320 px some lines at the foot of a card end in dots |
| `a6fc31d` | 243 | 38, all caught, 2 after a test was added | The same |
| `599f7d5` | 250 | 81: 80 caught, 5 after a test was added. One changes nothing that can be seen | The eight cases of the fourth round, with keys and mouse. 114 screens of the made-up notebooks at the two usual phone sizes |
| `119a0d8` | 251 | 19, all caught, 1 after a test was added | The cases of the fifth round: an unmeant verdict in none of 24 double presses around the year's next note |
| `7c7f848` | 252 | 21, all caught | 48 slow double presses, none of them with an unmeant verdict |
| `0123e69` | 255 | 36, all caught, 3 after a test was added | A real finger and a real mouse around the end of the year, and every case of the rounds before |

In the fifth and the sixth round the readers also drew about 235,000 and 130,000 pictures at random, and the fifth took about 1,900 random steps with keys and presses to see whether the focus is ever lost. What they found is above.

The whole suite and the app's build are in the build record, section 6.

## 12. What is left, and where it belongs

| What | Why |
|---|---|
| The note form under a phone's keyboard | No such keyboard here. To be looked at on a real phone when the view is put on the page |
| Words that were not saved are lost when the whole view goes away, or another stock opens | The view has no place to keep them. A question for the step that saves notes |
| On a day with very many notes the pins lie over each other | A press goes to the nearest one, and every note is on its shelf. Drawing them as one is for later |
