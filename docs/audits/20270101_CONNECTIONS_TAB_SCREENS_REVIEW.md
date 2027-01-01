# Review record: the Connections tab, its screens

**Date:** Friday, January 1, 2027, 7:40 AM CT. **Branch:** `claude/connections-screens`. **Read:** `a7264c18ff072eb658558062af31725d0ddbfa7b`, the whole change against main `ea2b6b53c7100987642d17f19e3f6c1ff7571f03`: 47 files, 3,775 lines added and 75 removed. **The mends read:** `a792d32890051c166e6144730893aeec1bffabe0`. **The code is frozen at** `3f9c9f2d81ae7023c0eff7ff2222226f3b4144d0`. The last commit, by which the tab reads the real file, came after this review, and no reader has read it. What was built is in `20270101_CONNECTIONS_TAB_SCREENS_BUILD.md`.

## In plain words

Seven fresh readers looked at the finished tab, each for one kind of fault, and five others tried to prove them wrong. What they found that a player could have met:

- **A double tap** on "Make it my direction" could leave another direction in the box than the one that was tapped.
- **By keys,** a place in a long walk could have the focus and lie out of sight. After a press on words, Escape closed nothing.
- **A place could open with an empty map,** when everything it is tied to leads to places that show nowhere.
- **A failed load** was still said to have failed while the next try was on its way.
- **A visit to another screen of the app** took the walk and the ticks away.
- **Two small looks:** on a phone "All places" stood on a slightly darker patch, and the open tab could be cut off once a name in the row grew longer.

All of that was mended in one round. Nothing that holds was found in who sees the tab, in what is sent or stored (nothing is), or in the five tabs of everyone else.

An eighth reader then read the mends and found that two of them had each made a fault of its own. A sixth refuter confirmed both. They are corrected. No reader has read those two corrections: tests, planted faults and the browser hold them.

The tests were the weakest part. Of 35 faults that one reader planted, 24 were seen by none of the tests it ran. The code was right in every one of them. The missing rows are there now.

## How it was done

- **Seven fresh readers**, Sonnet 5.6, each through one lens, each on a copy of its own of the whole repository at the commit under review (a git archive, 7,498 files, without `scripts/experiments`). They read and tried things out in their copy and wrote nothing anywhere else. None used the built-in advisor. Each was given both pages of the build, the twelve rules, the approved words and the drawing's code word for word, and was told to judge by the letter.
- **The reader who changes code came last**, on a copy of its own: what the tests would miss.
- **Six other readers tried to refute the findings**, on fresh copies, with a concrete try-out for each. Only what they could not refute stands.
- **One round of mends**, as page 2 allows. A fresh reader then read the mends alone, and looked for faults that they made.

| Lens | Read |
|---|---|
| W, the words and the facts | 28 places and every stop in the built page at 932 and 360 px: every text is an approved line, the sample's, a date, or one of the two names for a screen reader. The eight pictures shape by shape. The sentence in `docs/BUILD_RULES.md` |
| B, what goes into the box and when it does not | Every state of the box, the offers, a start that is out, the note, another player |
| F, the walk, the focus and the keys | The whole tab by keys alone at three window sizes, what a screen reader is told, two presses in one moment |
| S, the switch's three values and everyone else's five tabs | 126 snapshots of the page for players without the tab, before and after: the same. The build with `'off'` |
| Z, sizes | An own port of the drawing's rules for where everything stands: 66,568 cases, no difference. 2,492 states in the browser at the ten widths |
| L, the part that loads later | A load that fails, comes again, comes late; what is in which part; a stand-in for the real file with the one import changed |
| M, what the tests would miss | 35 faults planted one at a time in its own copy: 10 seen, 24 not seen, one without a result. It named 32 more that it had no time to run |
| N, the mends | The mends alone: each new row with its mend taken out again, 126 double taps at six sizes, long walks by real keys |

## The findings

The grade is the reader's own. "Verdict" is the refuter's, with the refuter's grade where it differs.

**37 findings by the readers and one by the builder (O1).** By the readers' own grades: 1 major, 19 small, 17 notes. The refuters confirmed 35, two of them only in part (F3, M9), and refuted 2 (W3, S1). They thought less of N1, N2, L2, M3, M4, M6, M7 and M10 than the reader did, and more of F4 and F5.

| Id | Grade | What it says | Verdict | What was done |
|---|---|---|---|---|
| W1 | small | A place whose rows all lead to places with no row shows as a stop with an empty map | CONFIRMED | Mended: a place shows only if a row of it leads to another that shows |
| W2 | note | A note in the map's file says that an opened stop moves nothing; its picture grows a little | CONFIRMED | The note says so now |
| W3 | note | A note on the light's places reads wrongly | REFUTED: with both ends fixed, equal steps are the places farthest from each other | Nothing |
| W4 | note | "One thing is tied to …" can't come up | CONFIRMED | Nothing. It follows from the pages' own numbers; said in the report |
| B1 | small | The second half of a double tap on "Make it my direction" takes an offer in the words' place, or opens a plan | CONFIRMED, by real touch as well, at 100, 200 and 300 ms | Mended: a double tap is one tap |
| B2 | note | With the guide switched on, words from Connections are lost in the parts the guide draws | CONFIRMED. Not reachable today | Nothing. To be settled before the guide's switch; said in the report |
| B3 | note | The line of a start that failed stays over words that came from Connections | CONFIRMED. Typed words and a tapped offer do the same today | Nothing |
| B4 | note | An offer that changes between the press and the start is still sent | CONFIRMED. A tapped offer does the same today; the page's rule holds at the press | Nothing |
| B5 | note | A note calls one function the only answer, and another place asks a narrower one | CONFIRMED. No player can see it | The note says so now |
| F1 | small | A place in a long walk can have the focus and lie out of sight, under "All places" | CONFIRMED | Mended: it comes wholly into the row |
| F2 | small | After a press on words, Escape closes nothing | CONFIRMED | Mended |
| F3 | small | After a step the focus is on the box's heading, without a ring, and on short windows out of sight | CONFIRMED in part: on four short window sizes, not "often far below". The next Tab always lands on a button in view | Nothing. The approved drawing does exactly this; said in the report |
| F4 | note | The walk and the ticks are gone after a visit to another screen of the app | CONFIRMED, small | Mended: they stay until the app is loaded again |
| F5 | note | The second half of a double tap on "See the 6 things around it" takes a company and leaves for Plans | CONFIRMED, small | Mended, with B1 |
| S1 | small | An answer without the field `pilot` counts as "not invited" | REFUTED: the rule names the app's own view and the code asks exactly that; the server always sends the field. The name of one test row was wrong | The row has its right name |
| Z1 | small | On a phone "All places" stands on a slightly darker patch | CONFIRMED | Mended: it fades into the page's own ground |
| Z2 | note | The open tab could be cut off once a name in the row grows longer | CONFIRMED, made to happen: cut by 15 px when the number beside Plans comes | Mended |
| Z3 | note | With much larger text in the browser's settings, names on the map meet | CONFIRMED | Nothing. The drawing's places are fixed; said in the report |
| L1 | small | A tab opened again while Try again is out still says that it could not be loaded | CONFIRMED | Mended |
| L2 | small | Two notes in the motion guard's list say that nothing moves where something does | CONFIRMED, note | The notes say what moves |
| L3 | note | A guard row would let the later part take a part of the app that reads | CONFIRMED | The row names the three files the later part may take |
| L4 | note | Nothing makes the last commit hold the real file to its form | CONFIRMED | The test takes the real file by itself from the day it is there |
| L5 | note | The eight pictures are not "about 4 KB" | CONFIRMED: 6,347 bytes, 1,460 packed | Nothing. The real number is in the build record |
| O1 | small | The builder's own, the same as F4 | CONFIRMED | Mended, with F4 |
| M1 | small | No test looks at what an open stop looks like: its lit line, and everything else stepped back | CONFIRMED | A row |
| M2 | small | A row gives a stop the focus by its own hand, so it can't see whether the app does | CONFIRMED | The row only presses now |
| M3 | small | The word "seen", not approved yet, could be drawn and no test would notice | CONFIRMED, note. It is not drawn | A row |
| M4 | small | A phone's arrows and dots are not looked at | CONFIRMED, note | A row |
| M5 | small | No row swipes over an open stop | CONFIRMED | In the row on swipes |
| M6 | small | Where the map's words stand is held by the browser checks alone | CONFIRMED, note | A row |
| M7 | small | Nothing holds "All places" at a phone's edge | CONFIRMED, note | A row |
| M8 | small | Nothing holds that a step brings the walk back into view | CONFIRMED | A row |
| M9 | note | Nine small looks and motions that no row holds | CONFIRMED for eight. One, the tick on a phone's pair, is seen by the hub's tests: REFUTED | Rows for all of them |
| M10 | small | The row "only ever text" can't fail | CONFIRMED, note | A row with markup in the file's words, in its place |
| M11 | note | A row names the walk's dashes and does not look at them | CONFIRMED | It does now |
| M12 | note | A row on what moves does not look at motion | CONFIRMED | It does now, on a phone too |
| N1 | major | On a wide page Tab reaches "All places" and leaves it almost wholly outside the row. The mend of F1 made that worse | CONFIRMED, small: by keys only, one button, some widths. Cut off in 72 of 495 tries, and in 11 before the mends | Corrected. Cut off in none of 1,404 presses |
| N2 | small | After a load that failed and Try again, the next visit finds the tab empty for a moment. The mend of L1 made that | CONFIRMED, note: about a third of a second, once | Corrected |

## The planted faults

The reader of the tests thought of 67 faults and had time to plant 35 in its own copy. All 67 were planted on the frozen code, beside the builder's own: 161 in all, and 158 are seen.

| Whose | Planted | Seen |
|---|---|---|
| The page's own list, its first nine in 15 ways | 15 | 14 |
| The page's tenth, planted on disk in two ways | 2 | 2 |
| The builder's other ones | 56 | 56 |
| The mends, each taken out again | 21 | 21 |
| The reader's | 67 | 65 |

No player can get to what the three others change. Section 7 of the build record says why, and by which row each of the page's ten is seen.

## What no reader checked

- A real phone, a real screen reader, Firefox and Safari. Everything was in headless Edge.
- The app's own frame around the hub: the local page has the hub, the bottom bar and the ground, not the rest of the app.
- The real sentences. They came with the last commit. The builder looked at every place and stop again then, in a browser and against the file, word for word (section 9 of the build record).
- **The two corrections after the mends (N1, N2), and the test rows written after the review.** Page 2 allows one round of mends and two looks at one question, so no reader read them. Each was tried with its own fault planted.
