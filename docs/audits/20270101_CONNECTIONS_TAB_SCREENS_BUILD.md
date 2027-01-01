# Build record: the Connections tab, its screens

**Date:** Friday, January 1, 2027, 1:39 PM CT. **Branch:** `claude/connections-screens`, a draft pull request with "Hold:" in its title. It was cut from main `ea2b6b53c7100987642d17f19e3f6c1ff7571f03` and has main `9b6754cadca21c99361492851ac3192df79902f0` in it, with the first build's data file. **The last change of code is** `dd60a8af18cf20ef2e56a17fa65f7800fc74e605`: the tab reads the real file. After it come the two records, and nothing else. **Cost:** $0. No model call, no paid read, no live site, no live database, no deploy.

**This record tells of two stops.** The first was this morning, on sample data: the code was frozen at `3f9c9f2d81ae7023c0eff7ff2222226f3b4144d0` and reviewed. Sections 1 to 7 tell of that one, but for what section 3 says of the real file. The second is the last commit, made once the first build's file was on main: it is section 9, and sections 8 and 10 to 13 are brought up to it.

"The page" is the build page of December 30, 2026, "page 2" the plan thread's page of January 1, 2027, which changes the page in the points it names. "The drawing" is the approved first-version drawing with its twelve rules and its words file. The review is in `20270101_CONNECTIONS_TAB_SCREENS_REVIEW.md`. Lines are those of this pull request's last commit. A file named without its folder stands in `src/components/CommandCenter/`.

| Asked | Result |
|---|---|
| The tab | Built, and it reads the real file. Overview, Monitoring, Plans, **Connections**, Setups, Partnership |
| Who has it | `CONNECTIONS_MODE = 'listed'` (`src/config/connectionsFlags.js:27`): the founder's own two accounts. Everyone else has the five tabs of today |
| The filter of page 2 | "All places" holds the places with three rows or more, 16 of the 28. Silent: no word says that places are missing (section 3) |
| The lower map of page 2 | Built, on the wide form only |
| Into the box on Plans | The words go in only while the box can take them. One function says whether it is off, and the box itself uses it (section 4) |
| Nothing starts, nothing is stored or sent | Held by tests |
| `'off'` is the way back | In a real production build with `'off'` no script holds a word, place or picture of the tab, and there is no file of it (section 8) |
| Planted faults | 161 planted in the reviewed code, 158 seen by a test, the page's own ten among them. The other three: no player can get to what they change (section 7). Seven more in the last commit, all seen (section 9) |
| A real browser | Every place and every stop with the real sentences, at eleven widths, in two fonts, standing still and with motion. Each says what the file says, word for word. **One small thing is left for the design thread:** at some widths a line touches the end of one name (section 9) |
| The review | Seven lenses and a reader of the mends, 37 findings, six refuters: 35 confirmed, 2 refuted. One round of mends. Two of the mends had made a fault of their own, and both are corrected. No reader has read the last commit |
| Lint gate, production build, full suite | The lint gate is clean. The production build runs, from main, with `'off'` and with `'listed'`. The full suite, once, on the last change of code, on Linux: 76,389 passed, 231 skipped, none failed (section 8) |
| Red on purpose | Nothing any more. The row that kept the sample off main is green since the tab reads the real file (section 9) |

## 1. What a player sees

A player who has the tab opens Connections and reads "Pick a place to start". Under it stand the places with their pictures, eight in a row, four on a narrow pane, three on a phone. A tap on Chips puts Chips in the middle of a small map: what it needs on the left, who buys it on the right, what goes with it below. On a phone one group shows at a time, with an arrow or a swipe to the next.

A tap on a stop lights its line. The box says how the two are tied in one sentence, where that comes from (the fact, the source's name as a link, the page's day), and which companies are in it, the smaller ones first. From there a player can go on ("See the 6 things around it"), go back along the walk over the map, tap a smaller company, or press "Make it my direction". The last two open Plans with the words in the box. Nothing starts.

Where a player has been carries a tick. A tap on "All places" ends the walk.

**The page's facts hold on this main.** The page was written on `041936fb`. Since then four of the files it names have changed: `hub/monitorCopy.js`, `sections/DirectionBox.jsx`, `sections/PlansTab.jsx` and `src/hooks/useHubPlans.js`. I read those changes first, and none of them breaks a fact of its section 3. One number there is a little off: the desktop's narrowest panel is 636 px wide, not 640. Both give the middle form.

## 2. Where the parts are

| Part | File |
|---|---|
| The switch, three values | `src/config/connectionsFlags.js` |
| Who has the tab, and where a door leads | `src/components/CommandCenter/hub/plansTabs.js:39` |
| The row of six, which slides | `src/components/CommandCenter/hub/slidingRow.js` |
| The tab's frame, the load that can fail, and the way into the box | `src/components/CommandCenter/sections/ConnectionsTab.jsx` |
| What loads later, asked for when the tab is first opened | `src/components/CommandCenter/hub/loadConnections.js` |
| The one file that reads the data | `src/components/CommandCenter/sections/Connections.jsx` |
| The screens: the first one and the walk, the map, the box, a place's picture | `src/components/CommandCenter/sections/ConnectionsView.jsx`, `src/components/CommandCenter/sections/ConnectionsMap.jsx`, `src/components/CommandCenter/sections/ConnectionsBox.jsx`, `src/components/CommandCenter/sections/PlacePicture.jsx` |
| What a place has and the walk, pure | `src/components/CommandCenter/hub/connectionsModel.js` |
| Where everything stands on the map, pure | `src/components/CommandCenter/hub/connectionsSlots.js` |
| Every word of the screens | `src/components/CommandCenter/hub/connectionsCopy.js` |
| The eight pictures | `src/data/ideaPictures.js:746` |
| The sample | `src/components/CommandCenter/__fixtures__/connectionsSample.js` |

The screens do not know that they are a tab. They are handed the places, where the walk is kept, and what to call when a place or a company is taken. To move them into Plans, `ConnectionsTab.jsx` is the only file to replace.

## 3. The filter, and how it is tested

**One function counts** (`src/components/CommandCenter/hub/connectionsModel.js:42`). A place's rows are those on its own map, over its three groups, without the ones that lead to a place that shows nowhere. A place shows nowhere when it has no row, or when all its rows lead to such places. "All places", "11 things are tied to chips", "See the 6 things around it", the map and a phone's groups all go through it, so they can't disagree. The number is one constant, `src/components/CommandCenter/hub/connectionsModel.js:24`.

| What is held | Test |
|---|---|
| Three rows or more, in the file's order; two or one are left out | `hub/connectionsModel.test.js`, its rows on the filter |
| A place with one or two rows is a stop on a neighbour's map, opens, and can be taken | `Connections.jsdom.test.jsx` |
| A place with no row shows nowhere, and no number counts it | the same two files |
| 8, 4 and 3 in a row, at 900, 899, 620 and 619 px | `hub/connectionsSlots.test.js` |
| The sample holds every case | `hub/connectionsData.test.js` |

**How the sample was changed.** 132 of its rows had no source and got a made-up one ("Sample fact.", "Sample", December 1, 2026, an `https://example.com/` link). Nine rows were taken out so that every case is there: Pipelines has none, Hospitals one, Nuclear fuel and Business software two each. 142 rows are left, and 24 of the 28 places stand under "All places". One row leads from Natural gas to Pipelines; it is in the sample and on no screen.

**In the real file** 16 places have three rows or more: two full rows of eight, four rows of four on a narrow pane, five rows and one place on a phone. Eleven have one or two and are stops. One, Business software, has none and shows nowhere.

**One reading of the letter, and a question.** The page says that a stop without rows of its own still opens. Page 2 is later and says "A place with no row shows nowhere". I built the later sentence: such a place is not drawn on a neighbour's map either. Today that hides nothing, because no row of the file leads to Business software. A later file could hold such a row, and then it would not be on the screen. If it should be drawn all the same, it is one filter in `rowsOf`.

## 4. Into the box on Plans

`toBox` (`src/components/CommandCenter/sections/ConnectionsTab.jsx:32`) is the only way, and `boxIsOff` (`src/components/CommandCenter/sections/DirectionBox.jsx:35`) the only answer to "is the box off", used by the box itself.

| The box | What a press does |
|---|---|
| Open | The words go in, a plan's page left open on Plans is closed, Plans opens, the box has the focus |
| Off: a run is on, today's directions are used, the month is used up, research is paused | Plans opens as it is, with the box's own line in sight. The player's own words stay |
| A start is out | The same: the words it was sent with stay |
| Before the note is accepted | Plans opens with the note's card. The words wait in the box behind it |
| The server offers this very text now | The offer goes along, by its id. With another text under the same id, only the words go |

The focus is given by the box's own ref as it is drawn, with a board under it or without, and what was asked for is dropped as it is given. Where no box is drawn (the note's card, a plan's page that stays open, plans still loading) the ask is dropped too, so nothing pulls the page later.

## 5. What I chose where the pages leave it open

1. **A second tap on a phone closes too.** The rules say so; the drawing's code keeps it open there.
2. **An arrow that leads nowhere** is a dim circle and no button. When the arrow that was pressed goes with its press, the other one has the focus.
3. **After a step** the focus is on the box's heading, and after "All places" on the first screen's. Both are read aloud.
4. **The lights.** Each line's light sets out at a moment of its own, so they never all run at once. The lit line has two, by turns, as in the drawing. The app's own light got one setting for that, `delay`.
5. **Two mouse-over effects of the drawing are left out:** the lighter filled button and the line under a link. The others are there.
6. **The map's ground** is the app's nearest token, a little lighter than the drawing's.
7. **A place with fewer than three rows can't be reached as a middle with one thing around it.** So "One thing is tied to …" can't come up today. The line is built and tested all the same.
8. **The walk and the ticks are kept for as long as the app is loaded,** under the player's own key (`src/hooks/useHubPlans.js:125`). The page says both "kept like `plans.board`", which goes when the hub goes, and "until the app is loaded again". I built the longer one, so a look at another screen of the app loses nothing. Another player clears it.
9. **A double tap is one tap.** "Make it my direction" opens Plans with one of its directions right under the finger, and the second half of a double tap took that direction in place of the words. Now a press within half a second, at the same spot, on something else than the first press, does nothing (`src/components/CommandCenter/sections/ConnectionsTab.jsx:49`). It covers presses that begin on Connections, and nothing else in the hub. On main, Monitoring's "Start a new idea" has the same weakness today: the second half of a double tap there can take a direction in place of words the player typed. I left it as it is.
10. **On a very wide window** (1,920 px, a panel of 1,412 px) the words "What this needs" and "Who buys this" stand in the map's corners, about 150 px from their pictures. That is the drawing's own rule for a wide map.

**Words that are not in the approved file.** Two, for a screen reader alone, and not approved yet: "Your walk so far" (the way above the map) and "seen" (the tick). "This could not be loaded." and "Try again" were approved before. Nothing else.

## 6. In a real browser, with the sample

In headless Edge, on the local page (section 10) built from the reviewed code. The page asked the network for nothing. What was looked at again with the real sentences stands in section 9.

| Look | What was tried | Result |
|---|---|---|
| Every place and every stop | The page's ten panel widths and 636 px, the desktop's narrowest, with the sample and with the longest texts the file allows: 4,086 states, once in this computer's own font and once in Inter, the one the app names first | 0 faults. No words meet, no circle covers a word, nothing slides sideways but the two rows made for it, every button is at least 44 px high |
| Nothing jumps between two stops of a place | The same states at 932 and 900 px | The map and the box keep one height for each place: 514 px with the sample, 715 px at most with the longest texts, 733 px in Inter |
| One whole walk by taps, one by keys alone | In the whole hub, at 1,440 by 900 and 390 by 844 px, each with motion and with reduced motion | All end in the box on Plans, with the right words in it. The focus is never lost |
| Long walks by Tab | 2 to 10 places on the way, twelve panel widths, 1,404 presses of Tab and Shift+Tab | What has the focus lies wholly in the row, each time |
| The row of names | Thirteen window widths from 1,920 to 320 px, each tab opened in turn | The open one is in view, and the page never slides sideways. A player without the tab has today's five at every width |
| Two taps in one moment | 18 by touch, at 100, 200 and 300 ms, and 14 by mouse at seven window sizes | The words that were taken stay, every time |
| Reduced motion | The sweeps, both walks and half of the taps by touch | Nothing travels, pops or runs |
| With motion on | Every place and every stop at the eleven widths, by real presses, each measured once nothing moves any more and set beside the same one with reduced motion: 4,064 states | 0 faults, and every part stands where it stands with reduced motion. Measured 0.12 s after the press instead, 763 of 764 had parts out of their place, so the check can see it |
| How the motion looks | A step, a phone's turn and the lights, frame by frame | Looked at by eye |

**Against the drawing, by code.** Each of the eight pictures has the same shapes in the same order as the approved drawing, with the same numbers and colors: 178 shapes, read from the bundle's own file. And the places and lines on the map are the ones that the drawing's own code gives, with the 50 px of page 2 put in: 758,250 lines compared, at every width of the map from 290 to 1,300 px and with none to four stops in each group, none more than a hundredth of a pixel off.

**The first time the tab is opened,** its panel is empty for about a third of a second, also where nothing comes over the network: React holds back for that long what comes a moment late. After that it is there at once.

## 7. Planted faults

161 faults were planted in the frozen code, one at a time. **158 are seen by a test.** 159 of them were planted as their file is loaded, so no file on disk was changed; with nothing planted, the same twelve test files pass, 490 rows. The other two are the page's tenth, in two ways. They had to be planted on disk, because that test builds from disk, and were undone by editing back.

The page's own ten. "The hub's file" is `CommandCenterHub.connections.jsdom.test.jsx`, "the screens' file" `Connections.jsdom.test.jsx`.

| Planted | Seen by |
|---|---|
| The words go in while a run is on | The hub's file, "a run is on: the player's own words stay, and Plans opens with the focus in it" |
| A start is out and the draft changes | The hub's file, "a start is out: the words it was sent with stay" |
| The first plan lands and the page jumps to the box | The hub's file, "with no plan yet, the first ones that come later pull nothing to themselves: not the page, and not the focus" |
| An offer goes along that the server does not offer | The hub's file, "the same place while the server offers other words under that name: only the words go" |
| A big company can be tapped | The screens' file, "only the smaller ones can be pressed, and the one pressed is handed on; the big names are text" |
| "See the 1 things around it" | The screens' file, "with one thing or none around it there is nowhere to go on to, and it can still be taken" |
| A tick is lost on the way to Plans and back | The hub's file, "the walk, an open stop and the ticks are as they were after another tab, and the next player's are their own" |
| Another player sees the last one's walk | The same row |
| An invited account sees the tab at `'listed'` | The hub's file, "who has it", the rows for the founder and for an invited player |
| The eight pictures are in the build with the switch off | `portfolioHub.flagOffBundle.test.js`, "the hub's panels with everything under them: no word of the tab, none of its places, none of the eight pictures and no part that loads later". Planted in two ways: a place that draws the tab does not ask the switch, and Monitoring's own picture part reads the eight too |

The others: the filter and the lower map 8; the map, its stops and a phone's groups 13; the walk 7; the box and its words 14; the way into Plans, who has the tab, the row of names and the load 14; the mends of the review, each taken out again, 21; and the 67 that the reader of the tests thought of, 65 of them seen. Four of the page's first nine were planted in more than one way, 15 in all. One I had tried is not counted: without the mark that calls the eight pictures' table pure, the build is the same, because the bundler drops a table that nobody reads anyway.

The three that no test sees:

- **Two are the same one.** What was asked for is dropped in two places, by the box itself and by the section around it. With one of them taken away, nothing changes for a player. Planted in both places at once, it is seen.
- **The box takes the focus when a plan's page or a row was asked for,** and not it. Each of those gets its focus in the very drawing it was asked in, so no player gets there.

## 8. The suite, the build and the sizes

On the last change of code, `dd60a8af1`:

| Check | Result |
|---|---|
| The full suite, once, on Linux (Node 20.20.2, UTC, 8 workers) | 2,241 files and 76,620 tests: 76,389 passed, 231 skipped, none failed |
| The 155 test files that walk the repository, again on the last commit, with the two records in it | 13,180 pass and 2 are skipped |
| Lint gate | Clean |
| `vite build` | Runs, from main and from this branch with `'off'` and with `'listed'` |

At the first stop the suite had run on `3f9c9f2d8`: 75,510 passed, 231 skipped, 3 failed. One of the three was the row that was red on purpose. The other two were a guard in `api/_utils/offeredDirections/` that names each file that may import that folder: `hub/connectionsData.test.js` imported it. It has read that list as text since, as `hub/planOpenings.test.js` does, and no guard's list moved.

**Sizes,** in letters of the built files, and packed as they travel:

| | Main | `'off'` | `'listed'` |
|---|---|---|---|
| The hub's part | 628,168 (191,567 packed) | 628,676 (191,768) | 638,912 (194,669) |
| The new part, loaded when the tab is first opened | none | none | 66,833 (18,102) |
| The stylesheet | 36,998 | the same, byte for byte | the same, byte for byte |

- With the tab, the hub's part is 10,744 letters larger, 3,102 packed. 6,347 of them, 1,460 packed, are the eight pictures.
- The new part holds the real file now. With the sample it had 47,330 letters, 14,923 packed.
- **With `'off'` no script and no stylesheet of the build holds a word, place or picture of the tab, and there is no file of it.** The 508 letters more than main are the small changes in shared files (section 12), such as the one answer to "is the box off".
- Each of the real file's 50 sentences, 50 facts, 48 links, 28 box texts and 66 lines on companies, and the tab's own ten fixed lines, was looked for in all files of the three builds. With `'listed'` all are in the new part. With `'off'` none is anywhere, as on main. Nothing of the sample is in any of the three.
- **One thing this record did not say at the first stop:** the app puts source maps beside its scripts, and a browser loads those only with its developer tools open. They hold the shared files as they stand in the repository, so with `'off'` the eight pictures are still in the hub's map.

## 9. The last commit

The founder merged the first build on Friday, January 1, 2027 and asked for this commit. What the page wants in it:

| The page | Done |
|---|---|
| Merge main in | Main `9b6754cadca21c99361492851ac3192df79902f0`, without a conflict. No file had changed on both sides |
| Change the one import | `src/components/CommandCenter/sections/Connections.jsx:8` takes the places from `src/data/connectionsMap.js`. Nothing else of the app's code changed |
| The row that was red | Green. `hub/connectionsData.test.js` reads both files by an ordinary import now. Its last rows count every path in quotes that ends in a data file's name, so a glob counts as well as an import |
| Turn the first build's row that says nothing imports the file | `scripts/connections/build.test.js:428` says that one file that ships reads it, and names it. That row and one sentence at the file's head are all that changed under `scripts/connections`. Page 2 says not to touch that folder. The page's section 7 asks for this one row |
| Look at every place and every stop again | Done: the table below |

One row is new. `Connections.jsdom.test.jsx`, "as the hub loads it", draws the tab's own file with the real data. Every other test puts the sample in its place, so no test had run that file.

**What the real file puts on the screen.** It is the first build's file, not a letter changed. All of its 98 rows are on the screen. 16 places stand under "All places", eleven are stops only, and Business software shows nowhere (section 3). 15 places have nothing in "goes with", so their maps sit lower. No place is without companies, and only Machine parts has no big one.

| Look, with the real sentences | Result |
|---|---|
| Every place and every stop: eleven panel widths, also with the longest texts the file allows, in this computer's font and in Inter | 5,912 views. No words meet, no circle covers a word, nothing slides sideways but the two rows made for it, every button is at least 44 px high. In 114 of them a line touches a name: see below |
| What stands there is what the file says | In each view with the real sentences the box was read back and set beside the file: 2,156 stops and 778 views of a place, with every sentence, fact, source, day, link and company. No difference. With one sentence changed in the check's own copy of the file, it finds that at each of the three widths tried |
| With motion, by real presses | 2,934 views at the same widths, and every part comes to stand where it stands with reduced motion. Nothing is wrong but the same line. Measured 0.12 s after the press instead, all 546 had parts out of their place, so the check can see it |
| One whole walk by taps, one by keys alone | In the whole hub, at 1,440 by 900 and 390 by 844 px, each with motion and with reduced motion. All end in the box on Plans with the right words in it |
| Two taps in one moment | 18 by touch and 14 by mouse, as in section 6. The words that were taken stay, every time |
| The whole hub at thirteen window widths | The open tab is in view and the page never slides sideways. An invited player has today's five tabs at every width |

**A line touches the end of one name.** On the map of "Chip-making machines" the line to "Testing and packaging" passes through the last letter of the name under the middle picture, for 15 px at most. Every second pixel of panel width from 620 to 1,412 was looked at, with the map of each of the 27 places that have one:

| Font | The tab is this wide | The window, with the sidebar folded |
|---|---|---|
| This computer's, Segoe UI | 900 to 924 px, 620 to 628 px | 1,408 to 1,432 px, 1,052 to 1,060 px |
| Inter, a little wider | 900 to 944 px, 620 to 648 px | 1,408 to 1,452 px, 1,052 to 1,080 px, 1,144 to 1,156 px |

The app names Inter first and does not load it, so a player has it only when their computer does. Apple's own font could not be measured here. At exactly 900 px, in Inter, a line also touches "Materials and gases" on its own map, for 3 px. No phone's form is touched. Both places on the map are the drawing's own, so I moved nothing. That is for the design thread, with a picture.

**Planted faults of this commit.** Seven, one at a time, on disk, each undone: a second file of the app reads the data, a file of the server does, one takes it by a glob, the tab reads the sample again, another file that ships takes the sample, the screens are handed no place, the places are handed on in another order. A test sees each one. With nothing planted the same rows pass.

## 10. The local page

The page is one file that opens by a double-click and asks the network for nothing. It is the app's own hub in a frame of a chosen width, with a choice of player and of texts. The Connections tab has the real sentences. What stands on the other tabs is made up.

Its sources are not in the repository, as the page asks. They are in the folder the founder has, `CONNECTIONS_SCREENS_JAN1_2027/for-a-later-build/page/`, with a `README.md`. In that folder, with this branch checked out in `<the app's folder>`:

```
bash build.sh <the app's folder>
```

writes `out/look.html` in under a minute. At the first stop the page's view of the tab alone, and with it the checks of section 6, read the sample by its name. They read the real file now.

| After `look.html` | What it shows |
|---|---|
| nothing | The page for the founder: the tab in a frame, with a choice of width, player and texts over it |
| `?world=book&open=connections` | The hub on the tab, for a player who has an idea book. `plans`, `none`, `run`, `used`, `invited`, `note` are the other players |
| `?alone=932&at=chips` | The tab alone at a panel width, with Chips in the middle. `at=chips,data-centers` is a longer walk |
| `&open=memory` | That stop open |
| `&group=goesWith` | That group on a phone's width |
| `&words=longest` | The longest texts the file allows |
| `&moves=1` | With motion. The tab alone stands still otherwise |

## 11. Files shared with the open drafts

Every open pull request was merged with this branch on trial, in memory, at 1:30 PM CT, on main `9b6754cadca21c99361492851ac3192df79902f0`.

| Pull request | Result | Files that both change |
|---|---|---|
| #1283, `claude/flagship-screens`, new since the first stop | No conflict | None |
| #1281, #1094, #1070 and #980, the other open drafts | No conflict | None |

Of the open ones that are no drafts, #762, #761 and #451 merge without a conflict. #760, #427 and #422 conflict with main alone too, so not through this change.

The three that page 2 names are on main: #1274, the first build, since today, and #1278 and #1280 since before this branch was cut. With #1280 this branch shares `src/hooks/useHubPlans.js` and `src/config/flagPinGuard.test.js`, and nothing is left to merge.

## 12. Shared files and guard lists this change touches

**Files that other parts of the hub use.** Each edit is small, and the tests of Plans and Monitoring pass with the switch off and on.

| File | What changed |
|---|---|
| `src/components/CommandCenter/BookLayout.jsx` | The sixth name in the row, the row that slides, the tab's panel at both sites, the double tap. With `'off'` each of these is today's code |
| `src/components/CommandCenter/sections/PlansTab.jsx` | The sixth name and its size. An ask for the box that nobody took is dropped |
| `src/components/CommandCenter/sections/DirectionBox.jsx` | `boxIsOff`, and the focus from the box's own ref. Monitoring's "Start a new idea" goes the same way now |
| `src/hooks/useHubPlans.js`, `src/components/CommandCenter/HubPlansScope.jsx` | `walk`, where the walk is kept. `fill` can take an offer along |
| `src/components/CommandCenter/hub/plansTabs.js` | The six, who has them, and where a door leads without them |
| `src/components/CommandCenter/hub/hubCopy.js` | The tab's name |
| `src/components/CommandCenter/sections/MonitorParts.jsx` | The light on a line can set out later (`delay`, 0 as today) |
| `src/components/CommandCenter/sections/MonitorPicture.jsx`, `src/components/CommandCenter/SharedResearchSheet.jsx` | One name each is exported: what draws a shape, and what catches a failed load |
| `src/data/ideaPictures.js` | The second export. `IDEA_PICTURES` and its digest did not move |
| `docs/BUILD_RULES.md` | The sentence of section 10, as the page gives it |
| `scripts/connections/build.test.js` | The first build's test: one row and one sentence (section 9) |

**Guards and lists that moved with it.**

| Test | What moved |
|---|---|
| `commandCenterHub.mount.guard.test.js` | The hub loads exactly three parts later, where it was two. The third may take three files from outside the hub: the pictures, the colors and the motion. The switch's file is on the two lists of names. One row read every file of the hub anew for each name and had come close to the five seconds it may take (4.2 to 4.4 s on main); it reads each file once now, 0.4 s, and checks the same |
| `hubCopy.guard.test.js` | The tab's words are on the list of word files |
| `src/theme/tokens.guard.test.js` | The five colors, the one file that draws a place, the new sentence, and twelve files more under guard |
| `src/theme/motion.guard.test.js` | The same twelve files, and what moves in them |
| `portfolioHub.flagOffBundle.test.js` | What `'off'` leaves out of the build |
| `CommandCenterHub.plansTab.jsdom.test.jsx` | It holds the five tabs, so the new switch is off in it |
| `src/config/flagPinGuard.test.js` | A note: the new switch has three words as values, so it needs no row there |

## 13. Not checked, and limits

- **The sentences are not approved.** They are on the tab, but the first build's final sheet, `docs/audits/20270101_CONNECTIONS_FINAL_SHEET.md`, says that the founder has not approved them, and I know of no yes since. The founder's yes to them on the finished tab is one of the two things `'everyone'` waits for.
- **No reader has read the last commit.** It changes one import of the app's code and three test files. Tests, planted faults and the browser hold it.
- **No real phone, no real screen reader, no Firefox or Safari.** Everything was in headless Edge.
- **The app's own frame around the hub** is not on the local page. The hub, the bottom bar and the ground are.
- **Much larger text in the browser's settings:** the names on the map meet then. The places on the map are fixed, as in the drawing.
- **After a place is picked, the page stays where it is,** as in the drawing. On a phone, and on a computer's window that is narrow and not very high, the map then reaches the lower edge and the box begins below it. Its heading has the focus there, out of sight: after the first pick on every phone size I tried, after a later step on the lowest windows only (320 by 568, 360 by 640 and 1,366 by 625 px). The next Tab lands on a button in view. At 1,440 by 900 and 1,920 by 1,080 px, where the box stands beside the map, it is in view each time.
- **With the onboarding guide switched on,** the parts it draws on Plans would not take the words from Connections. Its switch is off today. This has to be settled before it goes on.
- **How the motion looks** was seen by eye, in frames from the browser. The tests hold what moves, where it starts, when each light sets out, and that nothing moves with reduced motion.
- **The eight pictures** add 6,347 bytes to the hub's part, 1,460 packed. The page says about 4 KB.
- **The 14 new box texts** have not been tried with the model. The page asks for that before `'everyone'`.
