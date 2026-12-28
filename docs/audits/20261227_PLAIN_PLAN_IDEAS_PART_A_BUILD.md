# Build record: plans that open with the idea in plain words, Part A

**Date:** 27 Dec 2026. **Branch:** `claude/plain-plan-ideas`, cut from `main` at `a18336d37`. Main was taken in five times: at `1b527b3ff` after pull request 1249 merged, at `2b12e7d0f` after pull request 1250, at `b0b275397` after pull request 1248, at `343194319` after pull request 1247, and at `3afe05322` after pull requests 1251 and 1252. This build's last code edit is `66057e6fa`, the third review round's fixes. The final code is `c46384a40`: that commit, these records as first written, and the fifth merge of main. No merge changed a file of this build. **Switch:** none of its own. The Plans tab stands behind the research form's switch, which is `'off'` on main (`src/config/sharedResearchFlags.js:172`). **Status:** draft pull request on Hold. The founder merges.

The go: the plan thread's page of 27 Dec 2026, 3:43 PM CT ("the go"), for session 1 (Part A) only. It answers `PHASE0_PLAIN_PLAN_IDEAS_DEC27_2026.md` ("the first look") and follows the build prompt of 2:34 PM CT, corrected 2:36 PM CT ("the prompt"). The approved words are on `WORDS_FOR_THE_PLAIN_IDEAS_BUILD_APPROVED_DEC27_2026.md` ("the words page"). The review record is `20261227_PLAIN_PLAN_IDEAS_PART_A_REVIEW.md`.

Lines are those of `c46384a40`. Every `path:line` in this record was filled in by a script from the line's own text at that commit, and checked again against the pushed branch. Every company, row and typed word in this record is made up.

**Part B is not started.** No prompt, no check and no switch of it is in this branch.

## 1. Verdict

| What the go asked | Result |
|---|---|
| A plan opens with the idea: a fixed approved sentence for an offered direction, and one of two fixed lines around the player's own words for something typed | **Built.** Section 2 |
| The line on what the company sells stays, smaller, under it | **Built**, on the plan's own page, and only when the row keeps that very line (D3). Section 2 |
| No model writes any of this | **Yes.** The sentence is made on the screen from the row's facts and the approved words. No prompt, schema or parser changed. Section 5 |
| The rulings: D1, D2, D3, D4, D5, D11, D12, the quotes, item 6, a company or ticker alone, the spares, the invited players' list, the one function for the monitoring slide | **Built to the letter.** Section 4. Where the letter gives a result worth a second look, it is a question in section 9 |
| Tests on made-up rows, and the openings' test reading the catalogue's own ids | **Done.** Section 7 |
| Planted bugs | **149 planted, one at a time. 149 caught**, none by a timeout alone, and every file put back. Section 7; the list is in the review record |
| Fresh Sonnet 5.6 readers on a `git archive` copy | **7 readers in three rounds. 45 findings by their own grades: 0 HIGH, 14 MEDIUM, 31 LOW. All 45 were checked and CONFIRMED.** 32 fixed, 5 fixed in part, 3 as the go rules and asked of the plan thread, 5 left as they are and named. The review record |
| The lint gate | **Exit code 0**, whole repository, on `c46384a40`, on Linux |
| The full suite in WSL, after the last code edit | **Exit code 0. Test Files 2121 passed, 16 skipped (2137). Tests 60707 passed, 231 skipped (60938)**, on `c46384a40`, the final code with main taken in. Node 20, 8 workers, TZ=UTC, 661 seconds. Four earlier runs were also clean: before the second review's fixes, on the last code edit `66057e6fa`, and after the third and the fourth merge of main (section 8) |
| A trial merge with `origin/main` and with each open draft | **Clean.** Main was taken in five times, and it never touched a file of this branch. Four open drafts (1253, 1094, 1070, 980): no conflict, and no file in common with any. Section 8 |
| D12: no guard list but the flag pin's, which is Part B's; "If the full suite shows another list in Part A, stop and ask" | **No guard list, census or baseline was changed**, and the full suite showed none |
| Cost | $0. No model call, no search, no request to the live site, no read or write of the live database, no deploy |

## 2. What a player reads

**Who reads it.** Part A has no switch. Its words stand on the Plans tab, and the Plans tab shows only where the research form's switch is on. On main that switch is `'off'` (`src/config/sharedResearchFlags.js:172`), so nobody reads any of this until the founder turns it on. The guide's two places also need the guide's switch, `false` on main (`src/config/onboardingGuideFlags.js:16`).

**The 36 offered openings show for nobody yet.** A plan is "from an offered direction" only when its run was started with an offer's id, and the run's list of offers is empty until the catalogue is mounted (`api/_utils/directionPlans/run.js:100`). The go accepts this (D1).

The examples use a made-up company, "The Northline Grid Company, Inc.", which a sentence says by its short name, "Northline Grid".

| Kind of plan | The Plans tab's row | The top of the plan's page | The guide's pointer | The guide's sheet |
|---|---|---|---|---|
| **From an offered direction** | The direction's own approved sentence, alone: "If more power lines get built and repaired, Northline Grid sells more." No quoted line under it: the player typed nothing (D4) | The same sentence. Under it, smaller, the line on what the company sells | "What has to happen, and who gains if it does. Under it is what Northline Grid sells." | The sentence, beside the player's thought |
| **A typed thought** | `You said "The grid is full." If you are right, Northline Grid does more business.` Words past 140 characters are cut at the last whole word, with "…" inside the quotes and no full stop after it. The words are not said again under it | The sentence with the words whole, never cut. Under it, smaller, the line on what the company sells | The same line as above | On the left the thought in quotes, as before. On the right only the half from "If" on: "If you are right, Northline Grid does more business." |
| **A typed area** | `You asked about "Power for data centers." If demand goes up, Northline Grid does more business.` Cut the same way | As for a thought | The same line as above | On the right: "If demand goes up, Northline Grid does more business." |
| **Only a company or a ticker typed** | Nothing changes: the row's line as before, and for a sentence that named one company, the player's words in quotes under it | Nothing changes | Today's line: "One line on what Northline Grid sells here, and who buys it. Atlas wrote it, and the Evidence tab shows the sources." | Nothing changes: the plan's line as before |
| **An older plan** (its row was stored before this build) | Words exactly an offer's text: that offer's sentence (none until the mount). Any other typed words: the typed-area line. A ticker: nothing changes | The sentence, and **nothing under it**: an older row kept no line on what the company sells | Only the first sentence: "What has to happen, and who gains if it does." | The half from "If" on |

A plan the player follows reads the same as one still to choose, on the row and on the page.

How the player's words are quoted (`src/components/CommandCenter/hub/planBoardModel.js:172`):

- They keep their own end mark, in any script. What may stand after it stays too: a quote mark or a bracket of any script that closes the words (`He said "stop."`), a picture, a character that draws nothing. Words with no end mark get a full stop (A4).
- A face typed with marks is no picture. It counts as words, so "To the moon! :)" is quoted as "To the moon! :)." This is question 7 in section 9.
- A comma, a colon, a semicolon or a dash at the very end, in any script, is taken off first: "The grid is full," is quoted as "The grid is full."
- One hyphen or minus sign right after a word is the word's own and stays: "rated below A-" is quoted as "rated below A-."
- A line break or a row of spaces inside the words is one space.
- The cut counts whole characters. Past 140 it falls at the last whole word. A word that ends exactly there is whole when a space follows it, or only marks that end it and then a space; a figure is never cut at its comma. A comma, a dash or an end mark left right at the cut goes, with a quote mark or a bracket that closed right after it, and "…" ends the words with no full stop after it (D5). A picture typed after an end mark stays at the cut, with the mark before it. One word longer than 140 characters is cut at 140.
- Words that are only hanging marks keep them and get the full stop. Words that are only spaces, or only characters that draw nothing, are no words: the plan has no opening.
- The quotes are straight, as ruled.

## 3. What is kept, what is sent, what a player's copy holds

| Fact | Kept | Sent | A player's copy | Removal |
|---|---|---|---|---|
| The offered direction's id, `offerId` | At the top of the run's research sessions, beside `run`, as `startedFrom` is (`api/_utils/directionPlans/store.js:168`). Only an id the run's list of offers holds: the route reads the offer's text by the id, refuses when there is none, and only then keeps it (`api/forge/shared-research.js:1686`, `api/forge/shared-research.js:1690`). The run's other sessions get it as they get every shared field (`api/_utils/directionPlans/fanOut.js:63`) | On a tab row, inside `cameFrom` (`api/_utils/directionPlans/row.js:298`). The tab's list of offers named ids on main already (`api/_utils/directionPlans/tab.js:250`) | **Never** (D11) | Goes with its session |
| Where the plan came from, `planRow.cameFrom`: a code (`offered`, `thought`, `area`, `company`) and the id | On the finished row (`api/_utils/directionPlans/row.js:196`) | On every tab row, to the founder and to an invited player (`api/_utils/invitedPlayers/playerView.js:154`) | The code alone (`api/_utils/playerExport/model.js:146`) | Goes with its session |
| The chosen company's own "sells" line, `planRow.sells` | On the finished row (`api/_utils/directionPlans/row.js:197`). It is the candidate's line as an earlier step of the form wrote it, or null; never the form's question (`api/_utils/directionPlans/row.js:109`) | On every tab row | Yes | Goes with its session |
| The sentence itself | **Nowhere.** It is made when it is drawn (D2) | Never | It is not a stored thing | Nothing to remove |

Nothing else is new. The form's own fields, the followed plan's document and every other store hold none of the three: a route test stores a run and reads every stored document for the three names (section 5, rule 4). No new store, so no new allowlist or rules block. The row's schema name stays `plan-row/v1`: the two facts are new fields beside the old ones, and an older row is read without them (`api/_utils/directionPlans/row.js:270`).

## 4. The rulings, one by one

| Ruling | What was built | Where |
|---|---|---|
| **D1.** "Build the id's keeping now (`offerId` beside `run`, as `startedFrom` is; only an id the catalogue holds is stored), so the mount only fills the list." | The id is kept at the start, and only when the run's list of offers holds it. That list is empty today and the mount fills it from the catalogue. The route cannot ask the catalogue itself: the offered directions' own guard lets no file under `api/` import it | `api/_utils/directionPlans/store.js:168`, `api/forge/shared-research.js:1690`, `api/_utils/directionPlans/run.js:102` |
| **D2.** "The sentence is made on the screen when it is drawn, from the row's stored facts (`cameFrom`, `sells`). Never stored, never on the server." and the guard: "no file under `api/` imports the openings" | One function on the screen makes it. A guard test walks from every file of the server along its imports and refuses any path to the openings' words or to that function | `src/components/CommandCenter/hub/planBoardModel.js:198`; `src/components/CommandCenter/hub/planOpenings.test.js` |
| **D3.** "The under-line is drawn only when it truly is the "sells" line." The pointer: whole with both, its first sentence with no sells line, today's line for a plan with no opening | The page draws the row's `sells`, and only under an opening. The pointer's line is chosen from the same two facts | `src/components/CommandCenter/sections/PlanPage.jsx:282`, `src/components/CommandCenter/sections/PlanPage.jsx:286`, `src/components/CommandCenter/hub/guideModel.js:186`, `src/components/CommandCenter/hub/guideCopy.js:146`, `src/components/CommandCenter/sections/GuidedPage.jsx:33` |
| **D4.** "On a plan from an offered direction the quoted line is left out, on the row and on the page." | The quoted line is drawn only where there is no opening | `src/components/CommandCenter/sections/PlanBoard.jsx:90`, `src/components/CommandCenter/sections/PlanPage.jsx:305` |
| **D5.** "The cut: "…" is the end mark with no full stop after it, inside the quotes. A typed area is cut the same way." | One rule for both kinds, on the row only | `src/components/CommandCenter/hub/planBoardModel.js:97`, `src/components/CommandCenter/hub/planBoardModel.js:172`, `src/components/CommandCenter/sections/PlanBoard.jsx:47` |
| **Quotes.** "Straight quotes, like every quoted line on screen today." | Straight, in both typed lines | `src/components/CommandCenter/hub/hubCopy.js:1060`, `src/components/CommandCenter/hub/hubCopy.js:1064` |
| **D11.** "The offered id stays out of a player's copy of their data." | The copy takes the code and the "sells" line and never the id. Its test plants the id in a stored session and finds it in no part of the copy | `api/_utils/playerExport/model.js:141`, `api/_utils/playerExport/model.js:148`; `api/_utils/playerExport/model.test.js` |
| **D12.** "Only the flag pin guard's entry, and that belongs to Part B." | No guard list was touched. No new file was made under `src/components/CommandCenter/` outside tests, so the token and motion guards needed no entry | Section 8 |
| **Item 6, an older plan.** "an exact catalogue match gives that opening, else typed text gives the typed-area line, else today's line. Skip the extra field." | Read when the tab is read, never written back. The match is on the run's list of offers, so it finds nothing until the mount | `api/_utils/directionPlans/row.js:270`, `api/_utils/directionPlans/row.js:280`, `api/_utils/directionPlans/row.js:278` |
| **Only a company or ticker typed.** "Nothing changes" | Kind `company` has no opening; the row and the page draw what they drew | `api/_utils/directionPlans/row.js:147`, `src/components/CommandCenter/hub/planBoardModel.js:198` |
| **The two spares.** "Held in a list of their own, with the test you describe." | A list of their own that no file of the app reads | `src/components/CommandCenter/hub/hubCopy.js:1075` |
| **The invited players' list** names `cameFrom` and `sells`, "with a test that a pilot player is sent both" | Named on the tab's row. The route test runs every row as the founder and as an invited player | `api/_utils/invitedPlayers/playerView.js:154`; `api/forge/shared-research.plainIdeas.route.test.js` |
| **The monitoring slide.** "export the one function you describe (the row in; the whole sentence, the quoted half, and the half from "If" on out). Touch none of that chat's files." | `openingOf(row)` gives `{ kind, whole, said, then }`, or null for a plan with no opening. No file of the monitoring screens was touched | `src/components/CommandCenter/hub/planBoardModel.js:198` |
| **A4.** "`{company}` by the guide's short-name rule." "An id with no opening takes the typed-area line with the direction's own text." | The guide's rule moved to the board's model word for word (five definitions compared by script: the same text) and the guide hands it on | `src/components/CommandCenter/hub/planBoardModel.js:87`, `src/components/CommandCenter/hub/guideModel.js:224` |

## 5. The prompt's rules, and what holds each

| Rule | How it is kept | What holds it |
|---|---|---|
| 2. Words: "You write no fixed sentence of your own." | The 36 openings, the two typed lines, the two spares and the guide's line are the words page's, letter for letter. A script compared the built words with the page: 0 differences | `hub/planOpenings.test.js`, `hub/guideCopy.test.js`, `hubCopy.guard.test.js` |
| 3. "The fill step stays byte for byte" | The branch changes no file under `api/_utils/sharedResearch/` | `api/_utils/sharedResearch/formPrompt.pin.test.js`, on main already. A planted one-word change to the prompt turned it red |
| 4. "Stored fields are untouched." "The plan check must read exactly what it reads today; a test holds that." | The new facts stand in three places of the research session and nowhere else. A run from an offer stores the same test, question, row and followed plan as the same words typed; only where it came from differs | Two rows of `api/forge/shared-research.plainIdeas.route.test.js` |
| 5. "An opening never reaches a prompt, a search, a log line or the event record." | The sentence is never on the server. The id is in no prompt, search, log line or event record, and of every answer the route gives only the tab's names it | The guard in `hub/planOpenings.test.js`; the route test's rows; on the screen, a row that reads every request the hub sends |
| 6 and 7. Part B's switch and spend | Not built | Nothing |
| 8. "The exam stays blind." | No plain line of a test or a question was written, read or copied. Part A has none | Nothing to hold |
| 9 and 10. Stored forms; exam files | No stored form was opened. No file under `scripts/experiments` was read, searched, copied or changed by this build. Two early searches named the whole `scripts` folder; the go rules on them ("Nothing more is needed") | The review record, section 2 |
| 11. No fenced file, no live site, no vendor call | None | The change's file list: 29 files and these two records, none fenced |
| 12. "A new stored field of a player's plan joins the player's copy and the removal, with their tests." | The code and the "sells" line are in the copy; the id is not (D11). Removal deletes whole sessions, and a row holds that the new fields go with them. No new store | `api/_utils/playerExport/model.test.js`, `api/_utils/playerRemoval/firestore.test.js` |
| Section 4: "openings keyed by id and never by text" | A new plan is `offered` only by its kept id. Typed words that happen to equal an offer's text are a typed area | `api/_utils/directionPlans/row.js:143` |
| Section 4: "the line on what the company sells kept and sent beside the idea" | `sells` beside `idea`, on the stored row and on the row sent | `api/_utils/directionPlans/row.js:197` |

## 6. Choices the go does not name

These are the builder's own. Each is small, and each can be turned by one line.

1. **Which typed words are a thought and which an area.** The form already says how it read the player's sentence. Read as an idea, it is a thought; read as one company, it is a company alone; anything else typed is an area (`api/_utils/directionPlans/row.js:146`, `api/_utils/directionPlans/row.js:147`).
2. **A company the research did not put forward gets no opening** (`api/_utils/directionPlans/row.js:141`). Both typed lines say the company does more business. The research lists a company as a candidate only when it is the one that gains. A player's own pick of another listed company is possible through the route, though no screen sends it today; such a plan is stored as a company alone and keeps today's line. A reader found this in the first round. The rule is the builder's and is a question in section 9.
3. **The end-mark rules** of section 2 (`src/components/CommandCenter/hub/planBoardModel.js:115`, `src/components/CommandCenter/hub/planBoardModel.js:122`, `src/components/CommandCenter/hub/planBoardModel.js:133`, `src/components/CommandCenter/hub/planBoardModel.js:182`). A4 says "keeps its own end mark, or gets a full stop", A3 "cut at the last whole word", D5 "no full stop after it". The rest was added after the reviews, so that a sentence never shows two end marks and never drops a letter of the player's: a hanging comma or dash goes; a closing quote or bracket, a picture or a character that draws nothing may stand after the end mark; marks of other scripts count; a hyphen right after a word is the word's own; a figure is not cut at its comma; words that draw nothing are no words (`src/components/CommandCenter/hub/planBoardModel.js:137`). Three readers read this rule, one after another, and each found more; what the last one found and what was left as it is are in the review record and in section 10.
4. **The words' keys** are the catalogue's ids in camel case (`src/components/CommandCenter/hub/planBoardModel.js:101`); an id in any other form has no opening and reads as an area (A4).
5. **A mark on the sentence**, `data-hub-plan-opening`, with its kind, on the row and on the page. The page's top keeps its own older mark.
6. **The guard's tripwire.** The rule 5 guard also refuses any import, in a file the server reaches, whose path is put together as it runs, because no reading can follow it. There is none today. The plan thread may relax it.
7. **The player's copy carries the code and the "sells" line** (`api/_utils/playerExport/model.js:146`). Rule 12 asks for new stored fields in the copy; D11 keeps the id out. Main's copy had left the board's whole row out. This is a question in section 9.

## 7. Tests and planted bugs

Six test files are new and eight were changed, with one fixture. Counts are from the full suite's own run.

| Test file | New or changed | Tests in the full suite |
|---|---|---|
| `api/_utils/directionPlans/row.cameFrom.test.js` | New | 30 |
| `api/_utils/directionPlans/row.test.js` | Changed | 80 |
| `api/_utils/invitedPlayers/playerView.test.js` | Changed | 20 |
| `api/_utils/playerExport/model.test.js` | Changed | 50 |
| `api/_utils/playerRemoval/firestore.test.js` | Changed | 23 |
| `api/forge/shared-research.plainIdeas.route.test.js` | New | 47 |
| `api/forge/shared-research.run.route.test.js` | Changed | 284 |
| `src/components/CommandCenter/CommandCenterHub.guideOpening.jsdom.test.jsx` | New | 32 |
| `src/components/CommandCenter/PlanOpening.jsdom.test.jsx` | New | 90 |
| `src/components/CommandCenter/hub/guideCopy.test.js` | Changed | 108 |
| `src/components/CommandCenter/hub/guideModel.test.js` | Changed | 43 |
| `src/components/CommandCenter/hub/planOpenings.test.js` | New | 194 |
| `src/components/CommandCenter/hubCopy.guard.test.js` | Changed | 74 |
| `src/services/directionPlansService.cameFrom.test.js` | New | 8 |

**Planted bugs.** 149 bugs were planted one at a time in a private copy of the final code, each followed by the tests named for it, and each file put back by editing back. 149 turned a test red. Each first failing row was read: it is the row meant for that bug or, for a few, an earlier row that the same bug also breaks. None was red by a timeout alone.

| Group | Planted | Caught |
|---|---|---|
| 1. The build's own rules: the words, the row, the screen, the copy | 49 | 49 |
| 2. The prompt's rules: prompts, searches, logs, the event record, the stored row | 9 | 9 |
| 3. The first review's fixes | 41 | 41 |
| 4. The second review's fixes | 31 | 31 |
| 5. The third review's fixes | 19 | 19 |

The review record lists every one with the row that caught it.

## 8. Checks run

All on Linux (WSL, Node 20, TZ=UTC) unless said.

| Check | On | Result |
|---|---|---|
| The built words against the words page, by script | `46832a800` | 36 of 36 openings, 2 typed lines, 2 of 2 spares, the guide's line: 0 differences. The fixes changed no word |
| Hidden characters and line ends in every changed file | each commit | 0 files with a hidden character or a carriage return |
| The neighbouring tests (197 files) | `0b67ca7d7` | Exit 0. 195 files passed, 2 skipped; 9,123 tests passed |
| Every test that walks the repository (127 files) | `ede3d6e33` | Exit 0. 8,015 tests passed. They are part of the full suite on the final code too |
| The same 127 files, on the records' first writing | `dba1a3656` | Exit 1: 126 files passed, and one test timed out at 5 seconds in a file this build does not touch (`src/config/backingBetaFlags.test.js`), while another chat's full suite was running on the machine. The same test passed in the full suite on the final code, which holds that commit |
| The build's transformer on the end-mark rules | `66057e6fa` (Windows); the file is the same in the final code | The seven patterns of the quoting rule come out as written, with no `new RegExp(` in the file's output, at the build's browser target. A production build on Linux: exit 0 at `c46384a40`. None of the 63 built files holds these patterns or any opening's words, as expected while the form's switch is off and the build leaves the Plans tab's code out (the cause was not tested by a build with the switch on) |
| The row and the top of the page in a real browser, headless Edge at 320, 390 and 1440 px, eight kinds of plan | `b4609eaf0` | No line runs past its box or the window. The "sells" line stands under the sentence at 13.5 px against 15.5 px. A 140-character thought takes five lines on the row at 390 px. Not looked at again after the review fixes, which changed no screen file |
| The lint gate, whole repository | `c46384a40` | Exit 0 |
| The planted bugs | `c46384a40` | 149 of 149 caught |
| The full suite, before the second review's fixes | `dae9e1344` | Exit 0. Test Files 2091 passed, 16 skipped (2107). Tests 59060 passed, 231 skipped (59291). 816 seconds |
| The full suite, on the last code edit, before main moved the third time | `66057e6fa` | Exit 0. Test Files 2098 passed, 16 skipped (2114). Tests 59327 passed, 231 skipped (59558). 607 seconds |
| The full suite, after the third merge of main | `62bb1a7b3` | Exit 0. Test Files 2098 passed, 16 skipped (2114). Tests 59650 passed, 231 skipped (59881). 682 seconds |
| The full suite, after the fourth merge of main | `1a6ffe1a9` | Exit 0. Test Files 2099 passed, 16 skipped (2115). Tests 59689 passed, 231 skipped (59920). 633 seconds |
| **The full suite, on the final code** | `c46384a40` | **Exit 0. Test Files 2121 passed, 16 skipped (2137). Tests 60707 passed, 231 skipped (60938).** 661 seconds, 8 workers, started 9:07 PM CT (03:07 UTC) |
| Trial merges, by `git merge-tree` | `c46384a40` | `origin/main` at `3afe05322`: nothing left to merge. Drafts 1253, 1094, 1070 and 980: exit 0 each, no conflict, no file in common |

Main moved five times while the build ran. Pull request 1249: seven commits, all in the plan check's own files, one record and its sitting's scripts. Pull request 1250: the directions-3 exam's harness, 27 files, none of this build's. Pull request 1248: the Contrarian's pattern on a plan, 39 files, none of this build's. Pull request 1247: the 2027 market holidays, 9 files, none of this build's. Pull requests 1251 and 1252 together: the pilot audit's other fixes and the archetype's own sentence, 64 files, none of this build's. The prompt says "Whoever merges second takes main in", so `origin/main` was merged into the branch each time, and the closing checks were run again after each of the last three merges. No merge changed a file of this build.

The full suite was run five times, where the go says once: the second and third reviews' findings came in after the first run and changed code, and main moved after each of the next three runs. The run that counts is the fifth, on the final code.

## 9. Questions for the plan thread

1. **An older plan from a sentence that named one company** now opens with the typed-area line: `You asked about "Northline will win the grid." If demand goes up, Northline Grid does more business.` That is item 6 to the letter ("else typed text gives the typed-area line", "Skip the extra field"), and a test pins it. A plan made after this build from such a sentence is a company alone and keeps today's line. Two readers raised it. The older row could be told apart with the form's own stored reading, the field the go said to skip. Which is wanted? A followed plan keeps its row for good; a row not followed leaves after seven days.
2. **On an older plan the line on what the company sells leaves the top of the page.** The older row kept no such line apart from its idea, and D3 draws the under-line "only when it truly is the "sells" line". The page's "What it sells" part further down is unchanged. Accept, or draw the older row's idea under the sentence?
3. **The player's copy** now carries the plan's code and "sells" line (choice 7). Keep, or leave the row's facts out as before?
4. **The guard of choice 2.** Keep?
5. **A thought typed inside its own quote marks** shows two pairs: `You said ""The grid is full."" If you are right, ...`. The player's marks are theirs and are not taken off. No approved rule covers it.
6. **The rule 5 guard walks `api/`.** It does not walk the `scripts` folder or the files at the repository's root: the go's words are "no file under `api/`", and this build searches nothing under `scripts`. Its tripwire is choice 6.
7. **A face typed with marks after the end mark.** "To the moon! :)" is quoted as "To the moon! :)." A4 reads "keeps its own end mark, or gets a full stop", and the words end in the face, so by the letter a full stop follows. A picture after the end mark gets none. The third reader graded this medium. One rule would cover faces and pictures alike: the words have their own end mark when no letter or figure stands after their last one. It is not built, because it is a wider reading than the letter. Wanted?

## 10. Not run, and known limits

- No live site, no live database, no deploy, no preview. No model call.
- The guide's pointer and sheet were not looked at in a real browser. Their words and places are held by tests that draw the whole hub in jsdom, which has no layout.
- The suite was not run on Windows. Windows runs of single files were made under load from other chats' runs and are not quoted here.
- Earlier runs of the planted bugs overlapped other chats' full suites in WSL. The final run, on the final code, waited for the machine's suite lock and held it, so no full suite ran beside it. Each plant ran one or two test files at a time. Each bug failed the same rows on the final code as on the last code edit before main moved.
- The quoting rule's known limits, each found by the third reader, each rare, and none fixed:
  - The cut counts code points. In one unbroken run of more than 140 characters, a flag or an emoji made of several parts can be cut in two, and a letter can lose an accent typed as a mark of its own.
  - Digit groups written with a space are two words at the cut: "1 000" can be cut to "1…", as "1 billion" can.
  - A word that ends exactly at the cut and is followed by two hyphens is not counted as whole. The cut falls one word earlier.
  - The Greek question mark looks like a semicolon and is one to this rule: it is taken off and a full stop takes its place. The same holds for a few scripts whose own end mark Unicode lists with the commas (the Tibetan shad, the Hebrew verse end, the Thai and Khmer section ends).
  - A comma followed by a character that draws nothing is not at the very end, so it stays and a full stop follows it.
- Right-to-left text is quoted by the same rules; where the full stop and the quotes fall on screen was not looked at.
- The third round's fixes (2 files, 63 lines added, 12 removed) were read by no reader. Tests and 19 planted bugs hold them.
- The short-name rule moved without a change and was not run again over the real company lists.
- `eslint .` with the plain config reports `'motion' is defined but never used` in `src/components/CommandCenter/sections/PlanBoard.jsx`. It does so on main too. The gate's config passes.

## 11. Screen files changed, and notes for whoever builds next

**For the monitoring screens chat.** This build changed these screen files, and no other: `sections/PlanBoard.jsx`, `sections/PlanPage.jsx`, `sections/GuidedPage.jsx`, `sections/GuidePlanSheet.jsx`, `hub/planBoardModel.js`, `hub/guideModel.js`, `hub/guideCopy.js`, `hub/hubCopy.js` (all under `src/components/CommandCenter/`), and `src/services/directionPlansService.js`. The function for the slide is `openingOf(row)` (`src/components/CommandCenter/hub/planBoardModel.js:198`): hand it a tab row; `whole` is the sentence, `said` the quoted half (null for an offered direction), `then` the half from "If" on. It needs the row's `cameFrom`, `direction`, `name` and `symbol`.

**For the mount of the catalogue.** Fill the run's list (`api/_utils/directionPlans/run.js:100`) with the catalogue's own ids and texts. The route test pins the list as empty today and will go red at the mount, on purpose. An id with no opening is safe: it reads as an area. The openings' test reads the catalogue's file as text and holds one opening for every id and none beside.

**For Part B.** It starts from main after this merges, on its own go. Nothing of it is here.
