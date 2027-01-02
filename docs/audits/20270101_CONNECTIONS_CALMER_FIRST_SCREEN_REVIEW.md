# Review record: Connections, the calmer first screen and three small changes

**Date:** Friday, January 1, 2027, 7:56 PM CT. **Branch:** `claude/connections-first-screen`. **Read:** `1c6535558ccbdf2980873ae9fa782974c9c7d108`, the whole change against main `6d5a2286fa559a68f1c529d6d9bffc1c01be3653`: 16 files, 769 lines added and 139 removed. `docs/BUILD_RULES.md` section 2 asks for the review with several readers from ten files on. **The mends read:** `9f9943d7fe70e1c1363aa3a9a290f973fe7228e6`. **The code is frozen at** `fa8f791a98fb842dbf639429ca82c6e9d49d8925`: after the reader of the mends one test row was tightened, and no code of the app changed.

## In plain words

Six fresh readers looked at the finished change, each for one kind of fault, and two others tried to prove them wrong. **Nobody found anything that stops a player.** What a player could have met:

- **A double tap on a page that two fingers zoomed in** could open a stop or take a company besides the place that was tapped. Mended, also at the first build's buttons.
- **The ring of a picture under a mouse** was there at once. In the drawing it comes up over 0.2 s. Mended.
- **In a low window** the heading of the box stays under the lower edge after a step, further than I had said before the review. At nearly all of those sizes no spot of the page shows the walk row, the map and the heading together. Nothing was changed, and the build record has the real numbers.
- **After a swipe** the keyboard's focus can fall back to the page, as it does on the map since the first build. Nothing was changed.

The tests were the weakest part again. Of 56 faults that the last reader planted, 41 were seen by no test. The app's code was right in every one of them. The missing rows are there now, and 50 of the 56 are seen.

A seventh reader then read the mends and found two small things. One new test row let half of what its title says go by. It is tightened now. And under a mouse the ring now runs over a building's corner on the picture of Data centers, for about 4 px, where the drawing has the corner on top. I left that: it shows under a mouse only, and the page asks for one round of mends.

## How it was done

- **Six fresh readers**, Sonnet 5.6, each through one lens, each on a copy of its own of the whole repository at the commit under review (a git archive, 7,531 files, without `scripts/experiments`) and of the local page built from it. They read and tried things out in their copy and wrote nothing anywhere else. None used the built-in advisor. Each was given the page, the approved page, the drawing with its code, and the two pages of the first build, word for word.
- **The reader who changes code came last**, on a copy of its own: what the tests would miss.
- **Two other readers tried to refute the findings**, on fresh copies, with a concrete try-out for each. Only what they could not refute stands.
- **One round of mends**, as the page asks. A fresh reader then read the mends alone, and looked for faults that they made.

| Lens | Read |
|---|---|
| W, the words and the groups | Every text, name and hidden word in the built page at 932, 786 and 362 px, in 446 states: the first screen with each group, every place's map, every stop open. The table of groups place by place. "Everyday life" with made-up files and a made-up walk. The tab's tests with `data-centers__grid-equipment` taken out on both maps: 232 of 232 pass |
| P, the look and the sizes | The drawing and the app side by side at four widths, measured: the same to a tenth of a pixel. The approved sizes at twelve widths, in both fonts, with one to seven places in a group. The long names on the map at thirteen widths, also with made-up rows, and every other place's map against main's: nothing moved |
| F, the walk, the focus, keys, touch and hearing | The whole hub at three window sizes by real keys, mouse and touches: order, rings, what a screen reader is told, thirteen kinds of swipe and tap, the group after a long walk and after another section, resizing |
| V, after every step the player sees where they are | Places picked, stops walked on to and steps back at random, from different scroll spots, at thirteen window sizes without motion and six with it. A second step 0 to 350 ms into a smooth move. Names, arrows and swipes, which must move the page nowhere. "All places" from several spots |
| G, everything else as it was | The hub's other five tabs for seven players on both built pages, text and picture: the same. Every place's map at 390 and 932 px against main's. The switch at `'off'`. The guards and their notes. Stale words and dead code in the whole repository |
| T, what the tests would miss | 56 faults of its own, none of them in the builder's list of 69, planted as the module is loaded: 41 were seen by nothing. What of them a player or a screen reader would meet became findings |
| N, the mends | The mends alone, `9f9943d7f`. Real double taps at one spot, 100, 250 and 400 ms apart, on a place, a stop, "See the … things", a company and "Make it my direction", at three zooms, by finger and by mouse. The ring under a mouse frame by frame. The changed notes against the code. 27 faults of its own, planted: 25 were seen, and the other two are FS-N1 |

## The findings

The grade is the reader's own. "Verdict" is the refuter's, with the refuter's grade where it differs.

**27 findings:** 6 major, 11 small and 10 notes. 25 are confirmed and two refuted. 22 are mended. Three are left as they are and written down: FS-F2, FS-V1 and FS-N2. The refuters took the six majors down to small: they are gaps in the tests, and the code is right.

| Id | Grade | What it says | Verdict | What was done |
|---|---|---|---|---|
| FS-W1 | note | The header of `sections/ConnectionsView.jsx` says the page is scrolled only for what is out of sight. A stop opened on a phone always brings the walk to the top | CONFIRMED | The sentence is right now |
| FS-W2 | note | A test row's title says that five and six places are rows of three on a narrower tab, and it draws only five. A fault in how six wrap is seen by nothing | CONFIRMED | The row draws six too, and the fault is planted: seen |
| FS-F1 | small | On a page that two fingers zoomed in, a double tap on a place can also take a company or open a stop: the page moves between the two taps, and the guard against double taps compares spots of the window | CONFIRMED, small. Main's guard fails the same way, but this change moves the page more | The guard compares spots of the glass (`src/components/CommandCenter/sections/ConnectionsTab.jsx:46`), held by a test at both sites. In the browser: of 28 double taps at 1.3 and 2 times the size the second half opened a stop in 4 before the mend, and in none after it |
| FS-F2 | note | After a swipe the keyboard's focus falls to the page where it stood on an arrow that is gone then, and where a name is focused while the window crosses the phone's width | CONFIRMED. The map's own swipe on main does the same, and the next Tab lands nearby | Nothing. Reading 4 in section 3 of the build record |
| FS-P1 | small | Under a mouse a picture's ring and glow are there at once. In the drawing they come up over 0.2 s | CONFIRMED, as a note: main's shelf was the same | They come up over 0.2 s by the app's `fade` token (`src/components/CommandCenter/sections/ConnectionsView.jsx:51`), held by a test |
| FS-P2 | note | A group slides in over 0.3 s. The drawing has 0.42 s and a curve of its own | REFUTED. `docs/BUILD_RULES.md` section 11 and the first build's page ask for the app's motion tokens | Nothing. Said in the build record |
| FS-G1 | note | Two notes in `src/theme/motionGuardBaseline.json` tell half of what their files hold now | CONFIRMED | Both notes name the first screen now, and the third one the ring under a mouse |
| FS-V1 | small | In a low window the heading stays further under the edge than the builder's three sizes say: by 357 px on a phone held sideways at 667 by 375 | CONFIRMED, as a note: no place of the page shows the walk row, the map and the heading together there, and main was better after no step | No code. The table in section 5 of the build record has the real numbers |
| FS-V2 | note | On a phone the page can move by 4 or 5 px though all is in view, where the walk row stands within 4 px of the row of sections | REFUTED as this change's fault: the hub's own scroll padding is 56 px and that row 51 px high, and main moves by the same | Nothing |
| FS-T1 | major | A place that no longer opens when its picture or its words are pressed passes every test: the tests press the bare button | CONFIRMED, small | A row presses the drawing, the words, a name's words and an arrow's sign |
| FS-T2 | major | The unseen groups without their gaps and padding pass, and the card would jump to more than twice its height | CONFIRMED, small | The row on the one height compares each unseen group's room with the room it has when it shows |
| FS-T3 | major | Every place with the first one's picture passes | CONFIRMED, small | The row on the four names reads each place's own picture |
| FS-T4 | major | No scrolling after a step on a tab of 620 to 899 px passes | CONFIRMED, small | The row on the three steps runs in all three forms |
| FS-T5 | major | Places or names that the Tab key can't reach pass | CONFIRMED, small | A new row on every button of the three forms |
| FS-T6 | major | Places or names that a screen reader calls by their key, such as "data-centers", pass | CONFIRMED, small | The same row: a button with words is called by them, and an arrow by the group it leads to |
| FS-T7 | small | Nothing holds the look: the open name's tint, the ring, the size of the names, the gaps, the rule, the order | CONFIRMED, as a note | A new row holds the drawing's numbers at six widths |
| FS-T8 | small | Of the slide only the start is held: not the waits, nor a jump over two names, nor the slide after a swipe | CONFIRMED, as a note | Rows on all three, the waits by the frames in which the places leave |
| FS-T9 | small | A frame that does not cut off what slides in passes, and a phone's pane would slide sideways | CONFIRMED in part, as a note: the pane is 31 px wider then, but it can't be slid | Held by the row on the look |
| FS-T10 | small | Ticks that are lost when a player looks at another group pass | CONFIRMED, as a note | Rows in the model's tests and in the tab's |
| FS-T11 | small | A page that moves when a phone's open stop is pressed again passes | CONFIRMED, as a note | Added to the row on a phone's stop |
| FS-T12 | small | A picture that does not travel from the first screen passes | CONFIRMED, as a note | Added to the row on the travel |
| FS-T13 | small | A name or an arrow pressed on its words or its sign can lose the focus in a browser that gives a button none | CONFIRMED, as a note | The row of FS-T1 |
| FS-T14 | note | Arrows in place of the names from 620 to 699 px pass | CONFIRMED | The row on the look, at 620 and 619 px |
| FS-T15 | note | The walk's own row taken for what the page scrolls in passes, and then every step would move the page | CONFIRMED | A new row gives that row the style a browser gives it |
| FS-T16 | note | Three lines of `hub/connectionsData.test.js` hold counts of the real file, from the first build: 28 places twice and 14 offered directions. The page's ruling 5 says that no test may | CONFIRMED | The sample holds both counts now (`src/components/CommandCenter/hub/connectionsData.test.js:109`) |
| FS-N1 | small | The new row on the places that come in one after the other passes when one of the two directions has no waits at all | CONFIRMED | The row asks both directions for them now, and both faults are planted: seen |
| FS-N2 | note | Under a mouse the lit ring lies over the drawing. In the approved drawing it lies under it, and on Data centers a building's corner cuts a gap of about 4 px into the ring. Here the ring runs on over the corner | CONFIRMED: "a tiny nick that someone would find only by looking for it" | Nothing. To come up over 0.2 s the ring has to be a layer of its own, and the page asks for one round of mends. Said in the build record |

## The planted faults

The build record lists them in its section 7: 139 faults, of which a test sees 133. The reader of the mends planted 27 more in a copy of its own.

## What no reader checked

- A real phone, a real screen reader, Firefox and Safari. Everything was in headless Edge.
- The app's own frame around the hub: the local page has the hub, the bottom bar and the ground, not the rest of the app.
- The last change, which is one test row (FS-N1). The row, and the two faults it had missed, hold it. No code of the app changed after the reader of the mends.
- How Safari on a phone counts the spot of a tap on a zoomed page. The reader of the mends names it as not proven.
- The two records.
