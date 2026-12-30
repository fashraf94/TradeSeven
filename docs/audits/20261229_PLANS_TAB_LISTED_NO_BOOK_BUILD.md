# Build record: the Plans tab for a listed account with no idea book

**Date:** Tue Dec 29, 2026, finished Wed Dec 30, 12:27 AM (US Central). **Branch:** `claude/plans-tab-listed-no-book`, cut from `main` `041936fb1`, the merge of pull request 1267 (the directions switch). **Status:** draft pull request on Hold. The founder merges. **Cost:** $0: no model call by the app, no database, no request to the live app, no deploy.

The go: the plan thread's page of Tue Dec 29, 2026, 9:32 PM Central. The decision behind it is the founder's of the same day, asked whether the test account should get the Plans tab too: "I say we should".

"The list" here is the server's own list of admitted accounts (`COCKPIT_ALLOWLIST_UIDS`). Lines are those of `495912458`, the last commit that changes a file of code, and each was read in this session (VERIFIED). What was taken from a record instead says so (ASSUMED). Names of files without a folder are in `src/components/CommandCenter/`.

## 1. What the test account sees once this is merged

It has today's Command Center, with no Plans tab. **Once this is merged and live, it gets the Command Center an invited player gets:** five tabs, Overview, Monitoring, Plans, Setups and Partnership, opening on Plans. Every part that would read an idea book is in its empty version ("Nothing has been bought", "No setups yet.", "No finished ideas yet."). It can give a direction at once. **It is not asked to read the privacy note.** No switch has to be set for it.

| Asked (section of the page) | Result |
|---|---|
| 3.1 The rule | **Done**, in one condition: `hub/hubState.js:56`. With no book and the tab admitted, the server's marker `true` or `false` gives the new player's Command Center. No marker gives today's |
| 3.2 The comment at the top | **Done**, in the same words (`hub/hubState.js:16`) |
| 3.3 The server | **Not changed.** It says `pilot: false` for a listed account and sends it no note (`api/forge/shared-research.js:1795-1796`) |
| 3.1 The test that the server always sends the marker | **It exists**, so no row was added there (section 5) |
| 3 Test rows outside the two named files | **None moved** (section 5) |
| 4 What must not move | An account with a book, an invited player, an account on no list and a failed book read are as they were. No switch, no player's word, no server file, nothing under `scripts/experiments` and no fenced file is touched |
| 5 The pictures | **Taken**, phone and desktop (section 6) |
| 5 What the account no longer finds | **Section 3.** Most of it moved. The old Research tab is the largest thing gone |
| 5 Would the guide show for it | **No** (section 4) |

## 2. Who gets what

| Player | On the phone | On the desktop |
|---|---|---|
| On the list, with a book (the founder) | As before: the book's Command Center with the Plans tab, opening on Overview | The same |
| Invited, no book | As before: the five tabs, opening on Plans, the privacy note first | The same |
| **On the list, no book (the test account)** | **New: the five tabs, opening on Plans, no privacy note.** Before: today's, with Overview, Research, Partnership and Loadout | **New: the same five tabs, with Deploy at the side.** Before: today's, with Partnership, Shared Research and Equipped Archetype |
| On no list | As before: today's. One question, answered with a 404, not asked again | The same |

- **A book always wins**, on the list or not.
- **A book read that failed is still not "no book".** The account sees today's Command Center until an answer comes. As for an invited player, "no book" then stands while the app stays loaded, for that account and that sign-in only.
- **For a moment after the app is loaded, the test account sees today's Command Center**, until both answers are in. Then the page changes once, as for an invited player.
- This replaces one row of the accepted table, `docs/audits/20261223_PLANS_TAB_SESSION1_BUILD.md:28` ("Today's hub, no Plans tab"). That record is locked and stays as it is.

The rows, each at both sizes, are in `CommandCenterHub.plansTab.jsdom.test.jsx`: `:283` (no book, two ways), `:292` (each tab against an invited player's), `:308` (a direction started), `:321` (a failed book read), `:329` (signed out, another account in) and `:201` (opened again). The rule alone: `hub/hubState.test.js:53-58`, `:68` and `:86`.

## 3. What such an account had, and no longer finds

Both Command Centers were drawn in a real browser for the same account with the same made-up games and research. Every button of both was pressed, and every button in the sheets they open.

**Gone from the Command Center:**

1. **The Research tab** (on the desktop, the Shared Research area), with three things in it:
   - **"Work an idea"**, the button that starts a piece of research the old way. **The app still has it, on the Search page.** The Explore tab there starts one from a story ("Work this idea"). With words typed into its search box, the row that ends "from your own words" opens the sheet's own first page: the words filled in, "Continue your research" (up to three open pieces, the latest first) and "Use a SignalDrop".
   - The line "Research in progress" with **Continue**. Up to three open pieces can be continued from that first page. Recent research also opens from the Command Center's activity list, which reaches back ten finished games and takes its research from the account's 20 newest research records of any kind.
   - The card of the idea on the equipped list, with "Open in the Forge". The list and its idea are still in the Forge itself.
2. **The old Partnership panel.** For a member of the Huddle's group it held today's game plan and the recent ones. The Huddle button near the top stays and opens today's. For anyone else the panel was one line.
3. **The live game's figures, at first sight.** Today's page shows the game's score, trades, end time and time left with the words "Open your live game". The new Overview has those words in one line near its top, without the figures. The game that this line opens has no row of its own. Any other live game has one further down, with all the figures: a second live game, or the same one once "Later" is pressed. On the phone the time left also stands in the strip at the bottom of the screen.
4. Three small ones: the account's name in the top line (the market's state stands there); the name "Shadow" (the agent's own name stands there); and the line with both games' archetypes, BaggerBomb's and League's (the Loadout sheet shows both).

**Moved, not gone:** Loadout is a sheet, opened from the strip at the bottom of the phone or from the Deploy card on the desktop. The daily brief is in the sheet behind the agent's name. Game history and activity are on Overview. On the phone the Deploy strip is not shown on Plans and Monitoring, unless a deployment is under way or has an answer to show.

An invited player's Command Center is the same in all of this. No button of it is dead that works in today's, and none leads to a tab that is no longer there.

The Search page was read in the code, not drawn: `src/components/Search/SearchDiscover.jsx:50`, `src/components/Explore/ExploreTab.jsx:242-245`, `src/components/Explore/ExploreSheetHost.jsx:40-44`, `src/components/SharedResearch/screens/Start.jsx:58-70` and `:124`. Its switch opens the Explore tab for accounts on the list (`src/config/exploreFlags.js:49`).

## 4. The guide, and the note

**No, the guide would not show for this account once the guide's switch goes on.** It starts only for a player the server asks to read the note (`hub/guideModel.js:69`). A listed account is asked nothing, so it gets neither. The guide's switch stays off here. A row holds the answer, with the switch set on in that test file alone (`CommandCenterHub.guideStart.jsdom.test.jsx:584`).

**So the test account shows the new player's Command Center, not their first minutes.** The note, and later the guide, need an invited account. The check with a fresh account in `docs/audits/20261218_INVITED_PLAYERS_BUILD.md:171` stays needed for that, and because the server still treats the test account as one of its own.

## 5. Evidence

| Check | Result |
|---|---|
| The rule changed, no test touched: every test of the Command Center, the tab's hook and service, the switches' pins and the route (233 files, 12,632 rows) | **Five rows red, the five the page names**: three in `hub/hubState.test.js`, two in `CommandCenterHub.plansTab.jsdom.test.jsx`. None elsewhere |
| The planted fault of the page: an answer with no marker lets an account in | **Caught by one row**, `hub/hubState.test.js:86`. Undone by editing back; the file was then the committed one, byte for byte |
| Eleven more planted faults, to try the new rows (section 7) | All caught |
| The server stops sending the marker to a listed account (planted, nothing edited) | Four existing rows go red: `api/forge/shared-research.invitedPlayers.route.test.js:1086` and three in `api/forge/shared-research.run.route.test.js`, the first at `:2373` |
| The production build, of this commit and of main | Both builds succeed. **Of the 66 files a browser gets, 65 are the same as main's.** The one that differs, the Command Center's, differs only in the new condition |
| Lint gate over the whole tree | Passes |
| The full suite, once, after the last code edit (Linux, CI's Node version; 2,195 files, 68,155 rows) | **67,923 passed, 231 skipped, 1 red:** `api/_utils/gemmaClient.test.js`, the row on an answer cut off while it is read. That file and the module it tests are main's own, unchanged. **Run again alone, as the page asks: green, 11 times of 11.** The row needs an answer to start within a fraction of a second, and can miss it on a busy machine (`docs/audits/20261106_REVIEW_ARMORY_A1.md:142` tells of the same) |
| Trial merges with main and the nine open pull requests | None of them changes a file of this branch. Six merge cleanly. Three (760, 427 and 422) conflict, and they conflict with main alone too |
| Trial merge with the other chat's branch `claude/companies-found-no-plan`, as it lay on this computer at `e5280cfce` (not on GitHub yet) | Clean, with no file in common. The three test files of this branch and all thirteen that branch adds or changes pass together, 1,025 of 1,025 rows |
| One fresh reader | No fault in how the app behaves. Its findings are in section 9 |

**One new row was unsteady at first, and was mended.** The row that sets each tab against an invited player's parted in 3 of 48 tries under load: the small arrow of a followed plan turns on the page's next frame, and the row looked before it. It now waits until the page has stood still for three frames. After that, none of 288 tries parted, and the other new rows were run 32 times each with none red.

## 6. The pictures

Five sheets, handed over with the stop report and kept in the Downloads folder, `PLANS_TAB_LISTED_NO_BOOK_SCREENS_DEC29_2026`: the three states at 390 and 1440 px (no plan yet, plans to choose from, a followed plan), each as Plans opens and with a direction given; the other four tabs at both sizes; and the account before and after.

They are the app's own screens at the switches it ships, on made-up answers with the server's own shape. In all six: five tabs, opening on Plans, no note, no guide, a direction taken by the server's stand-in, no error, nothing wider than the screen. The machine has no copy of the app's typeface, so the letters are Segoe UI.

## 7. What was chosen where the page left it open

- **Only `true` and `false` are a marker.** Anything else in its place (nothing, the word "true", a 1) makes nobody a pilot player.
- **The old row about an answer with no marker lost its half about a listed account**, as the page allows. That half went through the service, which reads a missing marker as `false`. The new row hands the rule the answer as it is, in six wrong forms.
- **One row went into a third test file**, the guide's, to hold section 4's answer.
- **The eleven further faults:** the old rule; only a listed account gets it; any marker at all counts; a failed book read counts as no book; a listed account does not wait for its book; "no book" stands for invited players alone; "no book" is forgotten between two openings; "no book" is carried over to the next account that signs in; a listed account is stopped at the note; the guide shows with no note asked; the opening tab goes by the server's marker.

## 8. Good to know

- **In the live app the protection against a missing marker is the server's, not the screen's.** The service reads a missing marker as `false` (`src/services/directionPlansService.js:288`), and `false` now means "on the list". An answer that admits the tab and forgets the marker would give an account with no book this Command Center. The server always sends it, and section 5 shows the rows that hold that.
- **Two things in the code are now called `pilot`.** The server's marker means "invited". The state means "gets this Command Center". For a listed account with no book the first is false and the second true. The note goes by the server's answer, and the comment at the top of the file says so.
- **The rule is for every account on the list, not for the test account by name.** The records name two on it, the founder's and the test account (ASSUMED: the setting itself was not read).
- **So the founder's own account would get this Command Center too**, from the day its idea book is closed (a wind-down that has finished, `api/_utils/practiceField/close.js:1486`) until a new one is open. Before this build it would have got today's.
- **A 404 for the book reads as "no book".** The server answers so when the idea book's switch is off, and for an account that is not on the idea book's own list of players, which is another list (`api/_utils/practiceField/mode.js:64`). So a listed account that has a book, and is taken off that second list, would get this Command Center, which says "Nothing has been bought". Before this build it got today's.
- **Comments that still speak of invited players alone**, left as they are because the page asked for one app file: `sections/PilotSections.jsx:4`, `hub/plansTabs.js:58` and `src/hooks/useHubPlans.js:4`.
- **An older row ran out of its five seconds once**, in the reader's busiest run: the one that lists which files may name the tab's words (`CommandCenterHub.plansTab.jsdom.test.jsx`). It took under one second in every Linux run here, and one to four seconds in the reader's other Windows runs.

## 9. The reader

One fresh Sonnet reader, five rounds, on a copy of its own, with no git, no network and no built-in advisor. The first round was on the code and the draft of this record, the later ones on what had been mended. It compared the old rule with the new in 1,700 cases, two ways. Put to the rule directly, only the asked cases differ. Put through the plans' service, the same cases also change when the marker is missing or in a wrong form, because the service reads those as `false` (section 8). It found nothing wrong in how the app behaves.

Each finding was read again in the code before it was taken. **They hold (CONFIRMED)**, LNB-7 in part: its words on the live game went too far, and LNB-13 put that right. None was refused.

| Finding | Grade | What was done |
|---|---|---|
| LNB-1. Two sentences of the comment at the top were no longer true: that a pilot player is only told so by the server, and that today's Command Center stands while either read is out | Minor | Mended |
| LNB-2. `pilot` now means two things | Note | Said in the comment and in section 8 |
| LNB-3. Only the rule's own test held that a listed account's Command Center, opened again, is theirs at once | Note | A row was added, at both sizes |
| LNB-4. This record's draft said the app has no other "Work an idea" button. The Search page has one | **Major** | Section 3 corrected |
| LNB-5. The draft named a way back to the start of a research that shows only when its read fails | Minor | Taken out |
| LNB-6. The draft said the activity list holds the last ten entries. It reaches back ten finished games | Minor | Corrected |
| LNB-7. The draft left out the live game's trades and end time, and the line with both archetypes | Minor | Added |
| LNB-8. The draft named only the idea book's switch as a cause of a 404. Its own list of players is another | Minor | Added to section 8 |
| LNB-9. The guide's switch is set on for its whole test file, not for one row | Note | Corrected in section 4 |
| LNB-10. The mend of LNB-2 left out "with no book": a listed account with a book keeps its book's Command Center | Minor | Mended |
| LNB-11. The comment's words on when the page changes, and on `undecided`, could be read wrongly. The old comment had the same | Minor | Mended |
| LNB-12. "That list is sent no note": an account is sent it, not a list | Note | Mended |
| LNB-13. The mend of LNB-7 went too far: the live game's figures are not gone from the new Overview | Minor | Drawn again, and section 3 corrected |
| LNB-14. The draft said the 3,400 comparisons moved only the asked cases. That holds for the rule alone, not through the service | Minor | Corrected above |
| LNB-15. The phone's Deploy strip does stay on Plans and Monitoring in some states | Note | Added to section 3 |
| LNB-16. The activity list has a second limit, 20 pieces of research | Note | Added to section 3 |
| LNB-17. The marker's line is one below the line named | Note | Corrected in section 1 |
| LNB-18. Three phrases a reader could take wrongly: "now" for a build on Hold, "rows" for test rows, and whose switch the guide's is | Note | Corrected in sections 1 and 4 |
| LNB-19. With two live games, "Later" changes which of them has the row. The draft read as if both then had one | Note | Section 3 says it exactly |
| LNB-20. The activity list's 20 are research records of any kind, so an older piece can be missing from it | Note | Said in section 3 |
| LNB-21. "Both run" for two builds that succeed | Note | Corrected in section 5 |
| LNB-22. LNB-7 held in part only | Note | Said above |
| LNB-23. Not every open piece of research is on the sheet's first page or on the Explore tab | Minor | Section 3 now says up to three, on the first page |
| LNB-24. The new Overview's line names no game, so "a game it does not name" was unclear | Note | Section 3 says it plainly |
| LNB-25. Typing alone opens nothing on the Explore tab; a row has to be pressed | Note | Corrected in section 3 |

Six more (LNB-26 to LNB-31, two minor and four notes) were on the words of the stop report and the pull request, and are mended there.

The build's own chat asked the app's built-in advisor before the first edit and before the stop.

## 10. Not checked

- The live app and the real test account: whether it is on the list and has no book is taken from the records (ASSUMED).
- The pull request's preview. It should not show the change: the list is set for the live app only, as last checked in November (`docs/audits/20261130_SWITCH_EXPLORE_ALLOWLIST.md:72`, ASSUMED), so a preview gives every account today's Command Center. The change can be seen once it is merged and live.
- A real direction. The pictures' answers are made up; that the server takes a direction from a listed account with no book is held by the route's own tests, not tried here.
- The Search page in a browser (section 3).
- Any browser but Edge, and a real phone.
