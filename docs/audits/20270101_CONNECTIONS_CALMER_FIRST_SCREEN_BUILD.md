# Build record: Connections, the calmer first screen and three small changes

**Date:** Friday, January 1, 2027, 7:56 PM CT. **Branch:** `claude/connections-first-screen`, a draft pull request with "Hold:" in its title, cut from main `6d5a2286fa559a68f1c529d6d9bffc1c01be3653`, the merge of pull request 1282. **The last change of the app's code is** `9f9943d7fe70e1c1363aa3a9a290f973fe7228e6`, and the last change of a test `fa8f791a98fb842dbf639429ca82c6e9d49d8925`. After them come the two records, and nothing else. **Cost:** $0. No model call, no paid read, no live site, no live database, no deploy.

"The page" is the plan thread's page of January 1, 2027, 5:10 PM CT, and "the approved page" the one in its bundle, `CONNECTIONS_FIRST_SCREEN_APPROVED_JAN1_2027.md`. "The drawing" is the approved first-version drawing with its rules. The review is in `docs/audits/20270101_CONNECTIONS_CALMER_FIRST_SCREEN_REVIEW.md`. Lines are those of this pull request's last commit. A file named without its folder stands in `src/components/CommandCenter/`.

| Asked | Result |
|---|---|
| A. The calmer first screen | Built as drawn. One group of places at a time, in place of the shelf with all places at once. The old shelf is out of the code |
| The four group names | Computers, Making chips, Power and building, Raw materials, letter for letter (`src/components/CommandCenter/hub/connectionsCopy.js:18`) |
| "Everyday life" is not approved | The group is in the code with the mark `isApproved: false` (`src/components/CommandCenter/hub/connectionsModel.js:70`). A group with that mark never shows, whatever the file holds. Tests hold it |
| No new word beyond the four | None. A phone's arrows are named by the group they lead to, as under the map |
| No new switch | None. `CONNECTIONS_MODE` stands at `'listed'`, so the founder's two accounts see the tab and nobody else |
| No test holds a count of the real file | None of the tab's does. Two rows of the first build held one (28 places, 14 offered directions): the sample holds both now (`src/components/CommandCenter/hub/connectionsData.test.js:109`). With `data-centers__grid-equipment` taken out on both maps every test of the tab passes |
| Groups of three, five and six | As the page's point 6 says: section 3 |
| B1. A long name in the middle on two lines | Built on the wide form. No line touches a name any more, at any width from 620 to 1,412 px, in both fonts |
| B2. After every step the player sees where they are | Built, with one departure from the page's letter: section 5 |
| B3. The keyboard's focus stays on the box's heading | Unchanged, and in view with B2, but for low windows: section 5 |
| Planted faults | 139, one at a time. 133 are seen by a test: section 7 |
| A real browser | Every group by taps, arrows, swipes and keys at the six widths of the page, and every place's map at the widths of the second report: section 6 |
| The review | Six readers, a seventh for the mends, and two who tried to refute each finding. 27 findings, 25 confirmed: 22 are mended, three written down. None stops a player |
| Lint gate, production build, full suite | The gate is clean and the build runs. The suite, once, on Linux: 76,435 passed, none failed, 231 skipped: section 8 |

## 1. What a player sees

A player who has the tab opens Connections and reads "Pick a place to start". Under it stands one group: Computers, with Chips, Memory, Data centers and Phones. The other groups' names stand beside it, over the pictures, and a tap on one slides that group in from its side. On a phone one name stands there, with an arrow on each side and dots for the others, and a swipe does the same. The frame keeps one height, so nothing jumps.

A tap on a place begins the walk, as before. After every step the row with the walk stands in view, with the map and the heading of the box under it. "All places" ends the walk and opens the group that was open when it began.

## 2. Where the parts are

| Part | File |
|---|---|
| The groups, their order, the mark for an approved name, and which of them show | `src/components/CommandCenter/hub/connectionsModel.js:65`, `src/components/CommandCenter/hub/connectionsModel.js:77` |
| The group that is open, kept with the walk | `src/components/CommandCenter/hub/connectionsModel.js:114`, `src/components/CommandCenter/hub/connectionsModel.js:117`, `src/components/CommandCenter/hub/connectionsModel.js:129` |
| The groups' names | `src/components/CommandCenter/hub/connectionsCopy.js:18` |
| How a group stands: how many in a row, how large a picture and its name are | `src/components/CommandCenter/hub/connectionsSlots.js:34` |
| The first screen | `src/components/CommandCenter/sections/ConnectionsView.jsx:123`, its groups `src/components/CommandCenter/sections/ConnectionsView.jsx:60`, the names in a row `src/components/CommandCenter/sections/ConnectionsView.jsx:100` |
| A phone's row with the arrows, and the swipe: the map's own, used by both | `src/components/CommandCenter/sections/ConnectionsMap.jsx:132`, `src/components/CommandCenter/sections/ConnectionsMap.jsx:154` |
| B1, a long name on two lines and the lines under it | `src/components/CommandCenter/hub/connectionsSlots.js:58`, `src/components/CommandCenter/hub/connectionsSlots.js:60` |
| B2, whether a step left the player without sight of where they are | `src/components/CommandCenter/hub/connectionsSlots.js:44`, asked by `src/components/CommandCenter/sections/ConnectionsView.jsx:240`, with what shows of the page from `src/components/CommandCenter/sections/ConnectionsView.jsx:204` |

No fenced function of `docs/BUILD_RULES.md` section 1 was edited or called. Nothing under `scripts/connections`, `src/data`, `api` or `scripts/experiments` changed, and Monitoring was not touched.

## 3. The first screen

**With the real file** four groups show, with four places each. I looked at that. No test holds it.

| The approved page | How it is built |
|---|---|
| A group shows its places with three rows or more, six at most; one without such a place does not show | `kindsOf`, through the same count as before (`startsOf`) |
| Pictures 136 px from 900 px, 120 px under it, 94 px on a phone | The widths are the tab's own, as for its three forms |
| Five or six: one row from 900 px, two rows of three under it, rows of two on a phone. Three in the middle; on a phone the third begins a row at the left | `shelfOf` and the drawing's own layout |
| One height for all groups, the tallest gives it | The groups that don't show lie under the one that does with the room of their pictures and names, unseen, unheard and out of reach. So the height is the real one, also where a name takes two lines |
| A group slides in from its side; with reduced motion it is just there | 56 px, and each place waits 0.04 s for the one before it, as in the drawing. Motion by the app's own tokens |
| "All places" opens the group that was open when the walk began | The group is part of the walk |
| The focus stays on the name or arrow that was pressed, or goes to the other arrow | Built so |

**Readings of mine, where the pages leave it open:**

1. **The open group is kept like the walk.** Another section or another screen of the app and back keeps it. Another player, and loading the app again, begins with the first group.
2. **The row of names has no name of its own** for a screen reader. That would be a new word. Each name is a button, and the open one is said as pressed.
3. **A smaller group stands at the top of the common height,** as in the drawing.
4. **After a swipe** the focus is where it was. Where it stood on an arrow that is gone then, it falls back to the page. The map's own swipe does the same since the first build.

**Two small looks that are not the drawing's.** A group slides in over 0.3 s, by the app's own motion token; the drawing has 0.42 s. And under a mouse the lit ring is a layer over the picture, so on Data centers it runs over a building's corner for about 4 px, where the drawing has the corner on top.

## 4. The three small changes

**B1. A long name on two lines.** More than 16 letters, on the wide form: Chip-making machines, Materials and gases, Testing and packaging, and Business software, which shows nowhere today. The lines down begin 18 px lower. A phone's map is unchanged.

**B2. After every step** (a place picked, a walk on, a step back) the walk row goes to the top of the window when the heading of the box is not wholly in view, and also when the walk row itself is over the edge. It goes smoothly, and at once with reduced motion. On a computer it stops 6 px under the edge, the drawing's own room. Until now that was 64 px.

**B3. The focus** goes to the box's heading after each step, as before.

**One fault of my own, found in the browser and mended before the review.** With reduced motion, in low windows, the page did not move after some steps back although the heading was out of sight. The app gives every change of a style a very short transition then (`src/index.css`), so the map's box still had the last place's height at the moment of measuring. Each place has a box of its own now (`src/components/CommandCenter/sections/ConnectionsMap.jsx:199`).

## 5. One departure from the letter of B2

The page says: "Where the heading is in view already, nothing moves." What is built also moves the page when the heading is in view but the walk row is over the window's edge. The approved drawing's code does that too (`if(c<0||h.bottom>a.bottom)`).

Built to the letter, a player who scrolls down, taps a stop and walks on would often see the heading, with the walk row and the picture in the middle cut off above. Each way, 168 steps were tried at each window size: every place picked, every stop walked on to, and every step back.

| Window (the tab's own width) | Steps that moved the page | The heading was out of view | The heading was in view, and the walk row over the edge: this is the departure | In view after it |
|---|---|---|---|---|
| 390 by 844 (362) | 92 | 16 | 76, by up to 221 px | all |
| 393 by 852 (365) | 92 | 16 | 76, by up to 213 px | all |
| 412 by 915 (384) | 78 | 16 | 62, by up to 150 px | all |
| 430 by 932 (402) | 74 | 16 | 57, by up to 114 px, and one more by 5 px | all |
| 360 by 740 (332) | 92 | 16 | 76, by up to 325 px | all |
| 375 by 667 (347) | 163 | 87 | 76, by up to 398 px | 23; the limit below |
| 360 by 640 (332) | 163 | 87 | 76, by up to 425 px | 23; the limit below |
| 320 by 568 (292) | 168 | 92 | 76, by up to 497 px | none; the limit below |
| 1024 by 768 (592, a phone's form) | 87 | 16 | 71, by up to 144 px | all |
| 1280 by 720 (772) | 92 | 16 | 76, by up to 154 px | all |
| 1366 by 768 (858) | 92 | 16 | 76, by up to 89 px | all |
| 1366 by 625 (858) | 92 | 16 | 76, by up to 232 px | all |
| 820 by 1180, 768 by 1024, 1440 by 900, 1920 by 1080 | 0 | 0 | 0 | all |

The one step more at 430 by 932: the walk row stood right under a phone's row of sections, which the hub counts as 56 px high and which is 51. The page moves by those 5 px then, as on main.

**To have the letter instead,** take `way < sight.top - 1 ||` out of `isOutOfSight`. One line, and one row of the tests.

**A limit, whichever it is.** In a low window the walk row, the map and the heading are taller together than what shows. The walk row goes to the top, as the page says, and the heading stays under the lower edge. The two pages and the drawing say nothing of such a window. Main was never better there: its best steps end where these do, and others up to 420 px under the edge.

| Window | The heading ends under the edge by |
|---|---|
| A small phone upright: 375 by 667, 360 by 640, 320 by 568 | up to 34, 61 and 133 px |
| A phone held sideways: 844 by 390, 915 by 412, 932 by 430 | 100 to 196, 78 to 174, 60 to 156 px |
| A small phone held sideways: 667 by 375, 740 by 360 | 357 and 372 px. The map alone is higher than what shows |
| A computer's window zoomed to 200 %: 720 by 450 | 282 px |
| A very low computer window: 1280 by 600, 1024 by 576 | 17 px, up to 10 px |

## 6. In a real browser

In headless Edge, on the local page (section 11), built from `9f9943d7f`. No code of the app changed after it. The page asked the network for nothing.

| What was tried | How much | Result |
|---|---|---|
| The first screen's sizes: every group of the real file, of the sample (6, 6, 5 and 4 places), and of the real file without `data-centers__grid-equipment` (Power and building has 3 then) | 15 widths of the tab from 292 to 932 px, both fonts: 360 views | No fault. One height for all groups at each width. No name is cut |
| The first screen in the whole hub, every group: by taps or clicks, by a phone's arrows, by real swipes, by keys alone, by quick taps; a place picked, and "All places" | Windows 360, 390, 620, 760, 900 and 1,440 px wide, with and without motion, both fonts: 536 looks, 152 swipes | No fault stands. One look found the places not yet at rest, while 24 pages were drawn at once. Three more runs of that size found nothing, and the places rest 0.43 to 0.45 s after a press, 40 times of 40 |
| Every place's map, every stop open, and the longest texts the file allows | 11 widths, both fonts: 5,912 views | No fault. The real file's texts read back word for word |
| Does a line touch a name? Every map at every second pixel | 397 widths from 620 to 1,412 px, both fonts: 21,438 maps | None does. Main's page, as a control, has the old fault at the widths of the second report |
| The same maps with motion, by real presses | 11 widths: 2,934 views | Every part comes to rest where it stands without motion |
| After every step | 16 windows: 2,688 steps, and 120 with motion in five of them | Section 5 |
| A whole walk by taps, by the mouse and by keys alone | 390 by 844, 1,280 by 720 and 1,440 by 900 | As wanted |
| Double taps: two presses at one spot | 32 on "Make it my direction", a company and "See the … things"; 28 on a place, on a page that two fingers zoomed in | The second press took nothing. Before the mend it opened a stop in 4 of the 28 |
| A mouse over a picture, frame by frame beside the drawing | With and without motion | The ring comes up over 0.2 s, as in the drawing, and at once with reduced motion |

**The page's six window widths and the tab.** A window of 1,440 px gives the tab 932 px, 760 gives 732, and 900 gives 468, because the sidebar takes its part there. So a 900 px window shows a phone's form, for a mouse. The form with 120 px pictures in one row was looked at from 620 to 899 px of the tab.

**Where a name takes two lines.** With the real file "Chip-making machines" does from 620 to 668 px of the tab and under 307 px, in this computer's font. In Inter it does from 620 to 724 px, at 352 to 354 px and under 332 px. At the narrower of those widths "Testing and packaging" does too, and in Inter "Materials and gases" at the narrowest. All groups are 16 to 33 px higher then, so nothing jumps from one to the next.

## 7. Planted faults

139 faults were planted, one at a time, as their file is loaded and never on disk. **133 are seen by a test.** With nothing planted the same seven files pass, 242 tests.

| Where they come from | Planted | Seen |
|---|---|---|
| Mine, for the first screen, the three small changes and the rulings | 69 | 69 |
| Mine, for the mends of the review | 14 | 14 |
| The review's last reader, who looked for what the tests miss | 56 | 50 |

**What the two pages ask for.** "The screens' file" is `Connections.jsdom.test.jsx`, "the model's" `hub/connectionsModel.test.js`, "the slots'" `hub/connectionsSlots.test.js`, "the hub's" `CommandCenterHub.connections.jsdom.test.jsx`.

| What has to hold | Planted | Seen by |
|---|---|---|
| Each of the 28 places is in exactly one group, and no group holds a place the file does not have | A place in no group, in two, in another one; a made-up place | The model's file, "the five of the approved page, in its order, each with its places in theirs; the fifth's name is not approved", and the screens' file, the row on the four names |
| A group with no place to start from does not show | It shows empty; a place with fewer than three rows shows | The screens' file, "a group that has gone from the file is not waited for, and with no place to start from there is no group at all", and the row on the four names |
| One with a seventh place shows six | A seventh shows; a sixth does not | The model's file, "six at most: a seventh place waits, and it is the last in the group's order", and the row on the four names |
| "All places" after a walk from Power plants shows Power and building | The first group shows; a step forgets the group | The screens' file, ""All places" opens the group that was open when the walk began, and a tab that is opened again the one that was open; another player's ref the first" |
| "Everyday life" never shows | The mark is ignored; the mark is turned | The screens' file, the row on the four names |
| B1, a long name on two lines | It stands on one; the lines under it still begin where they did; it begins at 16 or at 18 letters; a phone changes too; and two more | The screens' file, "a long name in the middle of a wide map stands on two lines under its picture, and the lines down begin under it; a shorter one, and any on a phone, stands on one", and the slots' file |
| B2, after every step the player sees where they are | Nothing moves; the page moves though all is in view; and eleven more | The screens' file, "where the walk or the heading is out of sight the walk goes to the top of the window, smoothly, and at once with reduced motion; where both are in view nothing moves; the heading has the focus either way", in all three forms |
| B3, the focus on the heading | It is not there; it moves the page by itself | The screens' file, two rows |
| No name is cut, and none makes one group higher | | The browser: section 6 |

**The six that no test sees** are all the last reader's, who could show no effect of them or did not prove one. Pressing the open group's name again changes nothing. A faint arrow's sign is hidden from a screen reader anyway. The app has no second part that scrolls around the one that is measured. The other three are small looks around the name in the middle of a map: its layer, its shadow, and where a light sets out under it. No test holds them. The pictures show the first two. On the maps of the three long names, at three widths and with motion, no light showed over the name.

**Ruling 5:** with `data-centers__grid-equipment` taken out of the real file, on both maps, all 242 tests pass.

## 8. The suite, the build and the sizes

On the last change of code, `fa8f791a9`:

| Check | Result |
|---|---|
| The full suite, once, on Linux (Node 20.20.2, UTC, 8 workers) | 2,241 files and 76,666 tests: 76,435 passed, 231 skipped, none failed |
| The 155 test files that walk the repository, again on the last commit, with the two records in it | 13,186 pass and 2 are skipped |
| Lint gate | Clean |
| `vite build` | Runs, from main and from this branch with `'off'` and with `'listed'` |

**Sizes,** in letters of the built files, and packed as they travel:

| | Main | This branch | This branch with `'off'` |
|---|---|---|---|
| The hub's part | 638,912 (194,669 packed) | 639,022 (194,743) | 628,676 (191,768) |
| The tab's part, loaded when the tab is first opened | 66,833 (18,102) | 71,988 (19,665) | none |
| The stylesheet | 36,998 | the same, byte for byte | the same, byte for byte |

**With `'off'` no script of the build holds anything of the tab.** Each of the real file's 50 sentences, 50 facts, 48 links, 28 box texts and 66 lines on companies, the tab's own 14 fixed lines and the 23 shapes of the eight pictures was looked for in all files of the three builds. The shapes are still in the source maps, which a player's browser does not load: the written limit that the page accepts.

## 9. Words

**New on the screen and for a screen reader: four.** Computers, Making chips, Power and building, Raw materials. The founder approved them on January 1, 2027, 5:08 PM CT.

**Not approved yet:**

- "Everyday life". It is in the code and can't show.
- "Your walk so far" and "seen", for a screen reader alone. They are from the first build, and unchanged.
- The sentences and the lines on companies, which wait for the founder's yes on the finished tab.

## 10. What was not checked

- **No real phone, no real screen reader, no Firefox and no Safari.** Everything was in headless Edge, with real touches and keys sent to it. Apple's own font could not be measured here.
- **The app's frame around the hub.** The local page has the hub, the bottom bar and the ground, not the rest of `App.jsx`. The production build holds that the app compiles.
- **Inter** was looked at with a copy of the font. The app names it and does not load it.
- **The box texts** of the 28 places were not tried with the model. That is asked for before `'everyone'`.

## 11. The local page

One file that opens by a double-click: the app's own hub in a frame of a chosen size, with a choice of places and of player. Its sources are not in the repository. They are in the folder the founder has, `CONNECTIONS_FIRST_SCREEN_JAN1_2027/for-a-later-build/page/`, with a `README.md`.

## 12. Files shared with the open drafts

**None.** I merged this branch on trial, in memory, with each of the thirteen open pull requests on January 1, 2027, 7:51 PM CT, on main `6d5a2286`. It shares no file with any of them.

| Pull request | Trial merge |
|---|---|
| The seven drafts: 1285, 1284, 1283, 1281, 1094, 1070 and 980 | Clean |
| Open and no drafts: 762, 761 and 451 | Clean |
| Open and no drafts: 760, 427 and 422 | Each conflicts with main itself, in one file that this branch does not touch |
