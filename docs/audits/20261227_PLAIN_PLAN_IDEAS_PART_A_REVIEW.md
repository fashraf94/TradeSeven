# Review record: plans that open with the idea in plain words, Part A

**Date:** 27 Dec 2026. **Branch:** `claude/plain-plan-ideas`. **Reviewed:** the whole of Part A, 29 files against main. The build record is `20261227_PLAIN_PLAN_IDEAS_PART_A_BUILD.md`; "the go", "the prompt" and "the words page" are named there.

The prompt asks for this review: "The review is mandatory at this size: fresh Sonnet 5.6 readers on a `git archive` copy, read-only". Lines are those of `c46384a40`, filled in by a script.

## 1. Verdict

| | |
|---|---|
| Readers | **7 fresh Sonnet 5.6 readers, in three rounds**, each on a `git archive` copy with no `scripts/experiments` folder, read-only. Round 1: four readers on the first build commit. Round 2: two readers on the first round's fixes. Round 3: one reader on the one rule the second round's fixes rewrote |
| Findings, by the readers' own grades | **45: 0 HIGH, 14 MEDIUM, 31 LOW.** One reader noted that its MEDIUM (PS-2) is HIGH if rule 12 is read word for word; it is fixed |
| Checked by the builder, one by one | **45 CONFIRMED, 0 REFUTED**, 0 left ungraded |
| What was done | 32 fixed. 5 fixed in part, with what is left said in the tables of section 3 and in section 6. 3 behave as the go rules, are pinned by tests, and go to the plan thread as questions. 5 are left as they are, all from the third round: one is a question for the plan thread (PZ-2) and four are rare cases named as limits |
| Planted bugs, on the final code | **149 planted one at a time; 149 caught**; 0 red by a timeout alone; 149 files put back. Section 5 |
| Read by no reader | The third round's fixes: 2 files, 63 lines added and 12 removed, in the quoting rule and its tests. Tests and 19 planted bugs hold them |
| The readers' limits | No reader called the `advisor` tool, wrote a file, ran a program or named `scripts/experiments`. Five calls by two first-round readers went outside the brief; section 2 names them |

## 2. How it was run

**The copies.** Each round's copy was made with `git archive <commit> -- . ':(exclude)scripts/experiments'`, and the folder's absence was checked. Each of the 29 changed files in each copy was compared with the commit by hash: none differed. The readers got the copy, the change as a diff, the prompt, the go and the words page word for word, and a file list. They were told to open nothing outside their folder, to walk no folder tree, to run nothing, and by name not to use the `advisor` tool.

| Round | Copy of | Readers and what each read for |
|---|---|---|
| 1 | `46832a800`, the first build commit | Reader 1 (PR): can an opening or the offer's id reach a prompt, a search, a log line or the event record; the fill step's bytes. Reader 2 (PS): is anything stored today changed; the player's copy and removal. Reader 3 (PW): what a player may read. Reader 4 (PT): do the tests fail when the code is wrong |
| 2 | `dae9e1344`, with the first round's fixes and main taken in | Reader 5 (PX): the three production files the fixes changed. Reader 6 (PY): do the tests the fixes added or rewrote fail when the code is wrong |
| 3 | `ede3d6e33`, with the second round's fixes and main taken in again | Reader 7 (PZ): the rule that quotes a player's own words, and its tests |

Two of the prompt's lenses are Part B's and had nothing to read: "can a refused or missing line ever show something untrue" and "the spend record and the cap". Part B is not built.

**Checking.** Each finding was checked as its reader finished: the code line was read, and where the finding gives an input, the input was run. For the quoting rule a script cut the rule's own lines out of the file as git holds it and ran the readers' examples through it, as read and as fixed. Round 2: 16 examples, 14 changed by the fixes; the two that did not are PX-5's, whose fix is the comment; three controls stayed the same. Round 3: 42 examples, the reader's own and variants of them. What the reader said the code gives, it gives. 7 were changed by the fixes, all PZ-1's; four controls stayed the same. Findings are counted in this record by a script, from one list that holds each finding's grade and verdict.

**The readers' own runs, from their transcripts.** A script read every tool call of all seven readers.

| Round | Tool calls | `advisor` | Writes or programs run | Calls naming `scripts/experiments` | Outside the brief |
|---|---|---|---|---|---|
| 1 | 219 | 0 | 0 | 0 | Reader 1 ran four `grep -r` commands inside the copy's `api` and `src` folders, against the brief's rule on folder walks; none reached the copy's `scripts` folder. Reader 2 opened one oversized search result that the tool had saved outside the folder |
| 2 | 81 | 0 | 0 | 0 | None. Reader 5 reported one oversized result saved outside the folder and did not open it. Reader 6 ran four searches over the copy's whole `api` folder with the search tool, which the brief allows |
| 3 | 10 | 0 | 0 | 0 | None |

**The builder's own slips**, for the record. Early in the first look, two searches named the whole `scripts` folder; the go rules on them ("Nothing more is needed"). Rule 13 says scripts are run by path, with no `node -e`: a few one-line `node -e` or `node -p` reads of scratch files were made (a version print, a look at a JSON file's keys, a parse check), and three scratch files were written with a shell heredoc. None touched the repository. The go says "a fresh Sonnet 5.6 reader"; seven were used. When the third round's fixes changed the text of seven planted bugs, the script that gave them their new text matched by id and also overwrote a planted bug of another list that shares an id. It was put back from the earlier copy before any run, and all 149 were checked to apply to the final code.

## 3. The findings

### Round 1

| Id | Reader | Grade | What the reader found | Checked | What was done |
|---|---|---|---|---|---|
| PR-1 | 1 | MEDIUM | The guard read only each `api/` file's own import lines; a server file could reach the openings through a third file under `src/` | CONFIRMED | Fixed. The guard walks from every file of the server along its imports, to any depth |
| PR-2 | 1 | LOW | Some direct imports were not seen: one in backticks, one with a comment before its path | CONFIRMED | Fixed. The house parser reads the imports |
| PR-3 | 1 | LOW | The written-out check did not look for `You said "`, nor in pages of data; `scripts/` and the root are not walked | CONFIRMED | Fixed in part: the words and the pages of data. `scripts/` and the root are not walked (question 6) |
| PR-4 | 1 | LOW | Only the run's start and step answers were read for the id | CONFIRMED | Fixed. Every answer the route gives is read; round 2 added more kinds (PY-4) |
| PS-1 | 2 | MEDIUM | An older plan from a sentence that named one company now gets the typed-area opening | CONFIRMED | As ruled (item 6), pinned by a test. Question 1 |
| PS-2 | 2 | MEDIUM | `cameFrom.kind` and `sells` are new stored fields of a plan and were not in the player's copy. The reader's own note: HIGH if rule 12 is read word for word | CONFIRMED | Fixed. The code and the sells line are in the copy; the id is not (D11). Question 3 |
| PS-3 | 2 | LOW | The removal had no test row for the new fields | CONFIRMED | Fixed. A row holds that they go with their session |
| PS-4 | 2 | LOW, unsure | A player's own pick of a company the research did not put forward still got an opening saying it gains | CONFIRMED | Fixed. Such a plan is a company alone. Question 4 |
| PW-1 | 3 | MEDIUM | A comma or a dash after the player's end mark gave a doubled end mark | CONFIRMED | Fixed |
| PW-2 | 3 | MEDIUM | Words ending in a closing quote mark or bracket after their own end mark got a second full stop; quoted pastes double the quotes | CONFIRMED | Fixed for the second full stop (round 2 finished it at the cut, PX-1). The doubled quotes are question 5 |
| PW-3 | 3 | LOW | A long dash was not treated as a dash | CONFIRMED | Fixed |
| PW-4 | 3 | LOW | End marks of other scripts were not seen | CONFIRMED | Fixed |
| PW-5 | 3 | LOW | On an older plan the line on what the company sells leaves the top of the page | CONFIRMED | As ruled (D3), pinned by a test. Question 2 |
| PW-6 | 3 | LOW | An older plan from one company typed as a sentence now gets an opening (the same as PS-1) | CONFIRMED | As ruled (item 6). Question 1 |
| PT-1 | 4 | MEDIUM | The "no route" row never tested a missing route | CONFIRMED | Fixed. The row builds a form with no route block |
| PT-2 | 4 | LOW | No row for a followed plan on the Plans tab's row | CONFIRMED | Fixed |
| PT-3 | 4 | LOW | "A company alone keeps today's line" was only tried with no sells line | CONFIRMED | Fixed |
| PT-4 | 4 | LOW | The rule 5 guard was narrow | CONFIRMED | Fixed, with PR-1 to PR-3; round 2 widened it again (PY-2, PY-6, PY-7) |
| PT-5 | 4 | LOW | The catalogue reader missed an id written in another form | CONFIRMED | Fixed |
| PT-6 | 4 | LOW, unsure | The walking rows could run past the test's time limit on a loaded machine | CONFIRMED | Handled. The files are read once and the walking rows have 180 seconds. Confirmed as a risk: the walk took about 22 seconds on a loaded Windows machine |

Reader 4 also listed three gaps without numbers: no row read the guide's own cells for an older plan, no row read what the screen sends, and no row held rule 4's "stored fields are untouched". All three were closed with rows before the second round, and the second round then tightened two of them (PY-1, PY-5).

### Round 2

| Id | Reader | Grade | What the reader found | Checked | What was done |
|---|---|---|---|---|---|
| PX-1 | 5 | MEDIUM | At the cut, a kept part ending in `."` or `.)` kept its full stop before the "…" (against D5) | CONFIRMED | Fixed. An end mark the cut leaves goes with what closes after it |
| PX-2 | 5 | MEDIUM | A picture, or a character that draws nothing, after the player's end mark hid the mark, and a second full stop was added | CONFIRMED | Fixed |
| PX-3 | 5 | LOW | Only the plain comma, colon and semicolon were taken as hanging; another script's comma got a full stop after it | CONFIRMED | Fixed |
| PX-4 | 5 | LOW | A hyphen or minus sign that is part of the last word was dropped: "rated below A-" read "A." | CONFIRMED | Fixed. One hyphen right after a word stays |
| PX-5 | 5 | LOW | The comment said words of marks alone are left as typed; the code and its test give them a full stop | CONFIRMED | Fixed in the comment. The code follows A4: words with no end mark get a full stop |
| PX-6 | 5 | LOW | A whole word ending exactly at character 140, before a comma or a full stop, was dropped (A3: the last whole word) | CONFIRMED | Fixed. A figure is still never cut at its comma |
| PY-1 | 6 | MEDIUM | The row "nothing the hub sends holds a word of the sentence" missed most ways: other addresses were not recorded, percent-written words did not match, Follow was never pressed | CONFIRMED | Fixed. Every request to any address is recorded, read both ways, and Follow is pressed |
| PY-2 | 6 | MEDIUM | The written-out scan read the server's files and not the app's files the server reaches | CONFIRMED | Fixed |
| PY-3 | 6 | MEDIUM | The row "a company the player picked from the context names" built no such list, so a rule that counted that list would pass | CONFIRMED | Fixed. Rows for the context names, the waiting names and the peers, each on its list |
| PY-4 | 6 | LOW | "Every answer the route gives" never asked for the picture, the panel's presses, the form's own step, the other list or the notice; statuses were only counted | CONFIRMED | Fixed in part: each is asked and its status pinned. The picture's switch is off in that file, so its answer is the one that says so; a new form is not opened |
| PY-5 | 6 | LOW | The rule 4 rows work by key name, compare three fields of the form, and compare new code with new code | CONFIRMED | Fixed in part: held by value too, and over the whole stored session. It still compares this build with itself; what main stored before is held by main's own suites, which pass unchanged |
| PY-6 | 6 | LOW | The guard did not see the words' file read as text, nor a `require` under another name | CONFIRMED | Fixed for a name written in the code. A path put together from pieces stays beyond any reading |
| PY-7 | 6 | LOW | `You said "` was not found when the quote mark is written with a backslash before it | CONFIRMED | Fixed |
| PY-8 | 6 | LOW | The followed plan's page was held to fewer lines than the page to choose from | CONFIRMED | Fixed |

Reader 5 judged the first round's guard (a company the research did not put forward gets no opening) and the player's copy sound, with no finding.

### Round 3

Reader 7 read one rule, the quoting of the player's own words, because the second round's fixes had rewritten it and nobody had read the rewrite. Every finding was run and holds. The one the reader was unsure of (PZ-9) was settled in the server's code: typed words are trimmed of spaces only (`api/_utils/sharedResearch/session.js:64`), so words made of invisible characters are kept. The same line strips curly brackets from typed words, so one of the reader's examples for PZ-1 cannot occur; the others can.

Five findings are left as they are. Each is a case few people type, and none shows anything untrue: at worst a full stop follows a typed face, a cut falls one word early, or a cut number reads "1…". The rule had been changed after each of two readings, and a third rewrite for these cases would again be code no reader has read. They are named in the build record's section 10, and the typed face is its question 7.

| Id | Reader | Grade | What the reader found | Checked | What was done |
|---|---|---|---|---|---|
| PZ-1 | 7 | MEDIUM | Only the two plain closing brackets counted after the player's end mark. A wide bracket of another script got a full stop after it, kept its full stop at the cut, and cost a whole word past the cut | CONFIRMED | Fixed. A closing bracket of any script counts, in all three places |
| PZ-2 | 7 | MEDIUM | A face typed with marks after the end mark, as in "To the moon! :)", gets a full stop after it | CONFIRMED | Left as it is: by A4's letter the words end in the face, so a full stop follows. A row pins it, and it is question 7 for the plan thread |
| PZ-3 | 7 | LOW | At the cut a full stop stays before the "…" when a space or a picture stands after it; the comment said no full stop stands before the mark of a cut | CONFIRMED | Fixed in part: the comment says what is done, and two rows pin it. What is typed stays: D5 forbids a full stop after the "…", and the picture or the spaced closing mark is the player's own |
| PZ-4 | 7 | LOW | At the cut, a word followed by two hyphens typed for a dash is not counted as whole, and goes | CONFIRMED | Left as it is: the cut falls one word earlier, and nothing typed is changed. A limit in the build record |
| PZ-5 | 7 | LOW | The Greek question mark has the semicolon's shape: it is taken off, and a full stop takes its place | CONFIRMED | Left as it is: the two cannot be told apart without knowing the language. A limit in the build record, with the few scripts whose own end mark Unicode lists with the commas |
| PZ-6 | 7 | LOW | Digit groups written with a space ("1 000") are two words at the cut, so a thousand can be cut to "1…" | CONFIRMED | Left as it is: "1 billion" is cut the same way, and the "…" follows the 1. A limit in the build record |
| PZ-7 | 7 | LOW | The cut counts code points: in one unbroken run of more than 140 characters a flag can be cut in two, and a letter can lose its accent | CONFIRMED | Left as it is. A limit in the build record |
| PZ-8 | 7 | LOW | The comment said the words never end in two marks; a comma before a picture, or before a character that draws nothing, stays, and a full stop follows | CONFIRMED | Fixed in part: the comment says what is done, and a row pins the comma before a picture. The comma before a character that draws nothing is a limit in the build record |
| PZ-9 | 7 | LOW, unsure | Words made only of characters that draw nothing gave `You said "."`, which looks like empty quotes | CONFIRMED | Fixed. The server does keep such words (it trims spaces only). On the screen they are no words: nothing opens the plan |
| PZ-10 | 7 | MEDIUM | The row "a true minus sign and a figure" put a letter after the sign, so it passed whatever the rule said of the sign | CONFIRMED | Fixed. The row tests the sign alone, and a planted bug turns it red |
| PZ-11 | 7 | LOW | Four rules had no row: the "…" before a hyphen, a character that draws nothing at the cut, a square bracket past the cut, and the two hyphens no keyboard has | CONFIRMED | Fixed. A row for each, and planted bugs |

The reader found both loops of the rule sound (each pass returns or works on a shorter text) and no pattern that can run long on a few hundred characters.

## 4. What the builder found

- **The build's transformer rewrote two of the new rules.** Written with a look-ahead, two patterns of the quoting rule came out of the build as `new RegExp(...)` calls. They would have worked the same. They were rewritten so the build keeps them as written, and a script confirms that all seven patterns of the rule stay as written in the final code.
- **A figure at the cut.** The second round asked that a word ending exactly at the cut be kept when a comma follows it. Done to the letter, "1,000" cut after "1" would read as "1…". The rule keeps the word only when the marks after it are followed by a space, and a row holds it.
- **A fix that was not made.** For PZ-4 the first idea was one more branch in a pattern that already repeats. On a long row of hyphens that shape can take a very long time to fail. It was dropped before it was written.
- **Two of the builder's own new rows were wrong at first** (a path written wrongly, and ids that differ between two runs) and were corrected before the first commit that holds them.
- **Main moved five times** during the build (pull requests 1249, 1250, 1248 and 1247, then 1251 and 1252 together). Each time main was merged into the branch and the closing checks were run on the merged code.

## 5. The planted bugs

Every bug was planted alone, in a private copy of `c46384a40` in WSL, followed by the tests named for it; the file was then put back by writing its own text back. "Caught" means a test went red, on a row that was read and fits the bug, and not by a timeout alone. 149 planted, 149 caught. Not caught: none.

**List 1. The build's own rules: the words, the row, the screen, the copy** (49 planted, 49 caught)

| Planted bug | In | Caught by |
|---|---|---|
| W1 curly quotes around the player's words | `hubCopy.js` | hubCopy.guard.test.js: every line of the table, and none beside them |
| W2 one opening reworded by one letter | `hubCopy.js` | planOpenings.test.js: copper-gold-and-steel |
| W3 an opening held under a key that is no id's | `hubCopy.js` | planOpenings.test.js: the words' table holds a sentence under each id's key, and under no other key |
| W4 a spare reworded | `hubCopy.js` | planOpenings.test.js: each as approved, in a list of its own |
| W5 the typed-area line reworded | `hubCopy.js` | planOpenings.test.js: neither is in the catalogue, neither is among the thirty-six, and no plan opens with one |
| W7 the catalogue gains an id that has no sentence | `lines.js` | planOpenings.test.js: the catalogue's file is read: thirty-six rows, every one in the file's one form, thirty-six ids, all different |
| M1 a full stop after the mark of a cut | `planBoardModel.js` | planOpenings.test.js: words of 140 characters or fewer are said whole, with their mark; one more and they are cut |
| M2 the cut falls inside a word | `planBoardModel.js` | planOpenings.test.js: the cut is at the last whole word, "…" is the mark that ends it, and no full stop follows inside the quotes |
| M3 a word that ends exactly at the cut is dropped | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is kept; a comma or a full stop left at the end goes |
| M4 the cut is one character later | `planBoardModel.js` | planOpenings.test.js: pinned: past 140 characters |
| M5 an offered plan gets the typed-area line | `planBoardModel.js` | planOpenings.test.js: ai-data-center-chips |
| M6 a plan from a company alone gets an opening | `planBoardModel.js` | planOpenings.test.js: only a company or a ticker: nothing opens the plan |
| M7 a name every object has is taken for an opening | `planBoardModel.js` | planOpenings.test.js: the control: an id with no sentence, and a sentence under a key no id has, are each seen |
| M8 the id's key is not made camelCase | `planBoardModel.js` | planOpenings.test.js: the words' table holds a sentence under each id's key, and under no other key |
| M9 a comma left at the end gets a full stop after it | `planBoardModel.js` | planOpenings.test.js: a comma, which ends nothing |
| G1 rule 5: a file under api/ imports the openings' words | `row.js` | planOpenings.test.js: no file of the server reaches the openings' words or the function that makes the sentence, by any chain of imports |
| G2 rule 5: a file under api/ imports the function that makes the sentence | `tab.js` | planOpenings.test.js: no file of the server reaches the openings' words or the function that makes the sentence, by any chain of imports |
| G3 rule 5: a file under api/ holds an opening written out | `row.js` | planOpenings.test.js: and none holds an opening written out, in a prompt, a line, a page of data or anywhere else: no file of the server, a test included, and no file of the app that the server reaches |
| G4 a screen file reads the spares | `planBoardModel.js` | planOpenings.test.js: no file of the app reads the list: only the words' table names it |
| S1 the start does not keep the offer's id | `store.js` | shared-research.plainIdeas.route.test.js: keeps the offer's id beside `run` in each plan's session, never inside it, and the research is given the offer's words |
| S2 the row is not given the session's offer id | `shared-research.js` | shared-research.plainIdeas.route.test.js: each finished row says it came from that offer and keeps its company's own "sells" line; the tab sends both, to choose and once followed |
| S3 a run's other plans do not carry the offer id | `fanOut.js` | shared-research.plainIdeas.route.test.js: keeps the offer's id beside `run` in each plan's session, never inside it, and the research is given the offer's words |
| R1 a typed thought is stored as an area | `row.js` | row.cameFrom.test.js: a sentence routed as an idea: {"read":"sentence","route":"idea"} is "thought"; with an offer's id it is "offered" and keeps the id |
| R2 one company named in a sentence is stored as an area | `row.js` | row.cameFrom.test.js: a sentence routed to one company: {"read":"sentence","route":"one_company"} is "company"; with an offer's id it is "offered" and keeps the id |
| R3 the sells line is the first candidate's, not the chosen company's | `row.js` | row.cameFrom.test.js: the chosen company's own line, never another candidate's; null when it has none, while `idea` falls back to the question as before |
| R4 the stored sells falls back to the form's question | `row.js` | row.cameFrom.test.js: the chosen company's own line, never another candidate's; null when it has none, while `idea` falls back to the question as before |
| R5 an older row's idea is sent as its sells line | `row.js` | row.cameFrom.test.js: a row that keeps them: handed on as kept |
| R6 an older row matches an offer by its first words, not exactly | `row.js` | row.cameFrom.test.js: an older row whose words are exactly an offer's text is that offer; any other typed words are an area; no typed words, a company |
| R7 a ticker is stored as an area | `row.js` | row.cameFrom.test.js: a ticker: {"read":"ticker","text":"TDWR","route":null} is "company"; with an offer's id it is "offered" and keeps the id |
| V1 the invited players' list does not name sells | `playerView.js` | playerView.test.js: every name the view keeps, pinned |
| V2 the invited players' list does not name cameFrom | `playerView.js` | playerView.test.js: every name the view keeps, pinned |
| V3 the invited players' list does not name the offer id | `playerView.js` | playerView.test.js: every name the view keeps, pinned |
| V4 an invited player is not sent the two facts (at the route) | `playerView.js` | shared-research.plainIdeas.route.test.js: each finished row says it came from that offer and keeps its company's own "sells" line; the tab sends both, to choose and once followed |
| C1 the client does not read cameFrom | `directionPlansService.js` | directionPlansService.cameFrom.test.js: offered, on a row of either kind, from the server's own answers |
| C2 the client reads the row's idea as its sells line | `directionPlansService.js` | directionPlansService.cameFrom.test.js: no line on what the company sells: none, and never the row's `idea` in its place |
| C3 the client's list of kinds holds one the server never sends | `directionPlansService.js` | directionPlansService.cameFrom.test.js: the closed list is the server's own, no more and no less: the reader keeps no code that the server never sends |
| W6 the guide's new line reworded | `guideCopy.js` | guideCopy.test.js: F2, a plan that opens with its idea: What has to happen, and who gains if it does. Under it is what Quanta sells here. |
| X1 the offer's id goes in a player's copy | `model.js` | model.test.js: holds every text the player made or was shown, and none we hold back |
| P1 the page's under-line is the row's idea when the server sent no sells line | `PlanPage.jsx` | PlanOpening.jsdom.test.jsx: an older plan with typed words |
| P2 the page keeps the quoted line under an opening | `PlanPage.jsx` | PlanOpening.jsdom.test.jsx: an offered direction |
| P3 the page cuts a long thought | `PlanPage.jsx` | PlanOpening.jsdom.test.jsx: a long typed thought is said whole on the page: nothing is cut |
| P4 the page's sentence wears the chart's own mark | `PlanPage.jsx` | PlanOpening.jsdom.test.jsx: the sentence's mark is its own, never the name of the chart's top |
| B1 the board's row keeps the quoted line under an opening | `PlanBoard.jsx` | PlanOpening.jsdom.test.jsx: an offered direction |
| B2 the board's row does not cut a long thought | `PlanBoard.jsx` | PlanOpening.jsdom.test.jsx: a long typed thought is cut at a whole word, with "…" inside the quotes and no full stop after it; the rest of the sentence is whole |
| B3 the board's row draws the sells line under the sentence | `PlanBoard.jsx` | PlanOpening.jsdom.test.jsx: an offered direction |
| U1 the guide's pointer says the sells line is under it when it is not | `guideModel.js` | guideModel.test.js: the first pointer says which of its three lines is true of the plan: an opening over the line on what the company sells, an opening alone, or neither |
| U2 the guide's pointer has the new line for a plan from a company alone | `guideModel.js` | guideModel.test.js: four pointers in their order; a place that is not on the page is skipped, and the last is always there |
| U3 the guide's page says the whole new line whatever the plan has | `GuidedPage.jsx` | CommandCenterHub.guideOpening.jsdom.test.jsx: an opening with no line on what the company sells: only the first sentence, and nothing is said to be under it |
| U4 the guide's sheet quotes the thought a second time | `GuidePlanSheet.jsx` | CommandCenterHub.guideOpening.jsdom.test.jsx: a typed thought: beside the thought stands the half of the plan's opening from "If" on, and the thought is quoted once |

**List 2. The prompt's rules: prompts, searches, logs, the event record, the stored row** (9 planted, 9 caught)

| Planted bug | In | Caught by |
|---|---|---|
| L5 rule 5: the route logs the sentence a plan opens with | `shared-research.js` | shared-research.plainIdeas.route.test.js: no sentence of an opening is stored or sent: the server keeps a code, an id and the company's line |
| F1 rule 3: one word of the fill step's prompt changes | `formPrompt.js` | formPrompt.pin.test.js: system:fill/game/no-partner |
| R8 rule 4: the stored idea loses its fallback to the form's question | `row.js` | row.cameFrom.test.js: the chosen company's own line, never another candidate's; null when it has none, while `idea` falls back to the question as before |
| L1 rule 5: the offer's id goes into the direction's text, and so into the prompts | `shared-research.js` | shared-research.plainIdeas.route.test.js: keeps the offer's id beside `run` in each plan's session, never inside it, and the research is given the offer's words |
| L2 rule 5: the offer's id is in the run's log line | `run.js` | shared-research.plainIdeas.route.test.js: the id never reaches a prompt, a search, a log line, the event record or any document but the research session; no answer of the run names it |
| L3 rule 5: the start's answer names the offer's id | `shared-research.js` | shared-research.plainIdeas.route.test.js: the id never reaches a prompt, a search, a log line, the event record or any document but the research session; no answer of the run names it |
| L4 rule 5: the event record's entries carry the offer's id | `model.js` | shared-research.plainIdeas.route.test.js: the id never reaches a prompt, a search, a log line, the event record or any document but the research session; no answer of the run names it |
| S4 an id the run's list does not hold is stored all the same | `shared-research.js` | shared-research.plainIdeas.route.test.js: an id the list does not hold: refused, and nothing is kept |
| R9 an older row with no typed words is read as an area | `row.js` | row.cameFrom.test.js: an older row whose words are exactly an offer's text is that offer; any other typed words are an area; no typed words, a company |

**List 3. The first review's fixes** (41 planted, 41 caught)

| Planted bug | In | Caught by |
|---|---|---|
| E1 PW-1: the player's end mark is looked for before a hanging mark is taken off | `planBoardModel.js` | planOpenings.test.js: a dash after a full stop |
| E2 PW-1: a hanging mark is never taken off | `planBoardModel.js` | planOpenings.test.js: a comma, which ends nothing |
| E3 PW-2: a quote mark or a bracket after the end mark is not allowed for | `planBoardModel.js` | planOpenings.test.js: a quote mark closing after the full stop |
| E4 PW-2: a bracket alone is not allowed for after the end mark | `planBoardModel.js` | planOpenings.test.js: a bracket closing after the full stop |
| E5 PW-3: only the short dash is a hanging dash | `planBoardModel.js` | planOpenings.test.js: a long dash, which ends nothing |
| E6 PW-4: only the three plain marks end a sentence | `planBoardModel.js` | planOpenings.test.js: a full stop of another script |
| E7 the cut leaves a dash or an end mark before its own mark | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is kept; a comma or a full stop left at the end goes |
| E8 the cut leaves a long dash before its own mark | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is kept; a comma or a full stop left at the end goes |
| E9 words of spaces alone open a plan | `planBoardModel.js` | planOpenings.test.js: the control: an id with no sentence, and a sentence under a key no id has, are each seen |
| E10 a thing that is no text is read as the player's words | `planBoardModel.js` | planOpenings.test.js: words of spaces alone are no words: nothing opens the plan, and nothing is thrown for a thing that is no text |
| E11 words that are nothing but marks are quoted as a full stop alone | `planBoardModel.js` | planOpenings.test.js: nothing but dashes |
| H1 PR-1: a file of the server loads the sentence's function by an import in backticks | `lines.js` | planOpenings.test.js: no file of the server reaches the openings' words or the function that makes the sentence, by any chain of imports |
| H2 PR-2: a file of the app that the server imports hands the sentence's function on | `sharedResearch.js` | planOpenings.test.js: no file of the server reaches the openings' words or the function that makes the sentence, by any chain of imports |
| H3 PR-2: a file of the server imports the guide's model, which hands the function on | `lines.js` | planOpenings.test.js: no file of the server reaches the openings' words or the function that makes the sentence, by any chain of imports |
| H4 PR-3: a file of the server holds the typed thought's line written out | `lines.js` | planOpenings.test.js: and none holds an opening written out, in a prompt, a line, a page of data or anywhere else: no file of the server, a test included, and no file of the app that the server reaches |
| H5 PT-4: a page of data under api/ holds an opening written out | `rulesDeployRecord.unfilled.json` | planOpenings.test.js: and none holds an opening written out, in a prompt, a line, a page of data or anywhere else: no file of the server, a test included, and no file of the app that the server reaches |
| H6 PR-1: a file of the server loads a module by a path put together as it runs | `lines.js` | planOpenings.test.js: and no file it reaches loads a module by a path no reading can follow: nothing is passed that cannot be read |
| H7 PR-1: a test under api/ imports the sentence's function itself | `row.cameFrom.test.js` | planOpenings.test.js: no file under api/ or functions/, a test included, names either file in an import of its own |
| H8 PT-5: a row of the catalogue is written with its id in double quotes | `lines.js` | planOpenings.test.js: the catalogue's file is read: thirty-six rows, every one in the file's one form, thirty-six ids, all different |
| K1 PT-1: a form with no route block throws | `row.js` | row.cameFrom.test.js: a sentence with no route (a form that was never read): {"read":"sentence","route":null} is "area"; with an offer's id it is "offered" and keeps the id |
| K2 PS-4: a company the research did not put forward still gets an opening | `row.js` | row.cameFrom.test.js: a plan whose company the research did not put forward (a company the player picked from the context names) is a company, whatever the words were and whatever offer began its run |
| K3 PS-4: any form with candidates counts, whichever company was chosen | `row.js` | row.cameFrom.test.js: a plan whose company the research did not put forward (a company the player picked from the context names) is a company, whatever the words were and whatever offer began its run |
| K4 PS-4: the guard comes after the offer's id, so an offered plan skips it | `row.js` | row.cameFrom.test.js: a plan whose company the research did not put forward (a company the player picked from the context names) is a company, whatever the words were and whatever offer began its run |
| K5 PS-4: only a candidate that has a 'sells' line counts | `row.js` | row.cameFrom.test.js: a candidate is put forward whatever else it holds: without its "sells" line, and whoever chose it |
| Y1 PS-2: the copy's row facts carry the offered direction's id | `model.js` | model.test.js: holds every text the player made or was shown, and none we hold back |
| Y2 PS-2: the copy leaves out the company's 'sells' line | `model.js` | model.test.js: holds every text the player made or was shown, and none we hold back |
| Y3 PS-2: the copy leaves out where the plan came from | `model.js` | model.test.js: where a direction started: the place and the player's own words, on the form that has them; on one that began without, no word of it |
| Y4 PS-2: the copy's list of kinds loses one | `model.js` | model.test.js: the copy's list of kinds is the row's own list |
| Y5 PS-2: the copy takes a kind the row never keeps | `model.js` | model.test.js: a row that keeps something else in their place: that fact is left out, the other stays, and nothing is refused |
| Y6 PS-2: the copy takes the whole row for the board | `model.js` | model.test.js: holds every text the player made or was shown, and none we hold back |
| Y7 PS-2: a 'sells' that is no text goes into the copy | `model.js` | model.test.js: a row that keeps something else in their place: that fact is left out, the other stays, and nothing is refused |
| Q1 PT-2: only a plan to choose opens with the sentence on the board | `PlanBoard.jsx` | PlanOpening.jsdom.test.jsx: a followed plan, an offered direction: the same |
| Q2 PT-2: only a plan to choose opens with the sentence on its page | `PlanPage.jsx` | PlanOpening.jsdom.test.jsx: a followed plan, an offered direction: the same |
| Q3 PT-3: the page draws the 'sells' line under a plan that has no opening | `PlanPage.jsx` | PlanOpening.jsdom.test.jsx: a ticker alone, whose row keeps what the company sells |
| A1 PR-4: the run read back names the offer's id | `shared-research.js` | shared-research.plainIdeas.route.test.js: of every answer the route gives, only the tab's names the offer's id: in its list of offers, and on a row as where the plan came from |
| T1 rule 4: the offer's id is stored in a fourth place, on the row itself | `row.js` | shared-research.plainIdeas.route.test.js: rule 4: the new facts stand in three places of the research session and nowhere else; the form and the followed plan hold none of them |
| T2 rule 4: a plan from an offer stores another row than the same words typed (no 'sells' line) | `row.js` | shared-research.plainIdeas.route.test.js: each finished row says it came from that offer and keeps its company's own "sells" line; the tab sends both, to choose and once followed |
| T3 rule 4: a plan from an offer stores another idea than the same words typed | `row.js` | shared-research.plainIdeas.route.test.js: rule 4: the stored test, the stored question, the row and the followed plan are what the same words typed would have stored; only where the plan came from differs |
| N1 rule 5 at the screen: the plan's page sends the sentence in a request | `PlanPage.jsx` | CommandCenterHub.guideOpening.jsdom.test.jsx: nothing the hub sends holds a word of the sentence |
| N2 the guide's sheet shows the whole sentence beside a typed thought, so the thought is quoted twice | `GuidePlanSheet.jsx` | CommandCenterHub.guideOpening.jsdom.test.jsx: a typed thought: beside the thought stands the half of the plan's opening from "If" on, and the thought is quoted once |
| N3 the guide's pointer says a line is under the sentence when none is | `guideModel.js` | CommandCenterHub.guideOpening.jsdom.test.jsx: an opening with no line on what the company sells: only the first sentence, and nothing is said to be under it |

**List 4. The second review's fixes** (31 planted, 31 caught)

| Planted bug | In | Caught by |
|---|---|---|
| X1 PX-1: at the cut, a full stop before a closing quote mark stays before the mark of a cut | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is kept; a comma or a full stop left at the end goes |
| X2 PX-1: the end a cut leaves is cleaned once, not until a word is reached | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is kept; a comma or a full stop left at the end goes |
| X3 PX-2: a picture after the player's end mark hides the mark, and a second full stop is added | `planBoardModel.js` | planOpenings.test.js: a picture after an exclamation mark |
| X4 PX-2: a character that draws nothing after the end mark hides the mark | `planBoardModel.js` | planOpenings.test.js: an exclamation sign drawn as a picture |
| X5 PX-2: a flag after the end mark hides the mark | `planBoardModel.js` | planOpenings.test.js: a flag after an exclamation mark |
| X6 PX-2: a skin tone after the end mark hides the mark | `planBoardModel.js` | planOpenings.test.js: a picture with a skin tone after a full stop |
| X7 PX-2: a space between the end mark and a picture hides the mark | `planBoardModel.js` | planOpenings.test.js: a picture after an exclamation mark |
| X8 PX-3: only the plain comma, colon and semicolon hang; another script's comma gets a full stop after it | `planBoardModel.js` | planOpenings.test.js: a wide comma |
| X9 PX-4: a hyphen that is the last word's own is taken for a dash and dropped | `planBoardModel.js` | planOpenings.test.js: a hyphen that is the last word's own |
| X10 PX-4: two hyphens typed for a dash stay, and a full stop follows them | `planBoardModel.js` | planOpenings.test.js: two hyphens typed for a dash |
| X11 PX-4: a hyphen right after a full stop or a comma stays | `planBoardModel.js` | planOpenings.test.js: a hyphen right after a full stop |
| X12 PX-4: a true minus sign standing apart is no dash | `planBoardModel.js` | planOpenings.test.js: a true minus sign standing apart |
| X13 PX-4: a hyphen with nothing before it counts as a word's own | `planBoardModel.js` | planOpenings.test.js: nothing but dashes and a space |
| X14 PX-6: a word that ends exactly at the cut before a comma is dropped (only a space ends a word) | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is whole when a comma and a space follow it |
| X15 PX-6: a figure is cut at its comma (a thousand reads as a one) | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is kept; a comma or a full stop left at the end goes |
| X16 PX-6: a word left open with a hyphen is cut before its hyphen | `planBoardModel.js` | planOpenings.test.js: and is no whole word when a hyphen that is the word's own, then a space follows it: it goes too |
| X17 words past the cut that are nothing but marks are quoted as the mark of a cut alone | `planBoardModel.js` | planOpenings.test.js: words past the cut that are nothing but marks are cut as typed: the mark of a cut is added, and nothing is left empty |
| X18 a space is left before the mark of a cut | `planBoardModel.js` | planOpenings.test.js: words past the cut that are nothing but marks are cut as typed: the mark of a cut is added, and nothing is left empty |
| X19 a square bracket closing after the end mark is not allowed for | `planBoardModel.js` | planOpenings.test.js: a square bracket closing after the full stop |
| X26 PY-2: a file of the app that the server imports holds an opening written out | `sharedResearch.js` | planOpenings.test.js: and none holds an opening written out, in a prompt, a line, a page of data or anywhere else: no file of the server, a test included, and no file of the app that the server reaches |
| X27 PY-6: a file of the server reads the words' file as text | `startedFrom.js` | planOpenings.test.js: and none names either file in its code at all: not in a path it reads as text, nor in a call under another name |
| X28 PY-7: a file of the server holds a typed line's opening with its quote mark written with a backslash | `startedFrom.js` | planOpenings.test.js: and none holds an opening written out, in a prompt, a line, a page of data or anywhere else: no file of the server, a test included, and no file of the app that the server reaches |
| X20 PY-3: a company from the context names counts as one the research put forward | `row.js` | row.cameFrom.test.js: a plan whose company the research did not put forward (a company the player picked from the context names) is a company, whatever the words were and whatever offer began its run |
| X21 PY-3: a company still waiting to be looked at counts as put forward | `row.js` | row.cameFrom.test.js: a plan whose company the research did not put forward (a company still waiting to be looked at) is a company, whatever the words were and whatever offer began its run |
| X22 PY-3: a company among the form's peers counts as put forward | `row.js` | row.cameFrom.test.js: a plan whose company the research did not put forward (a company among the peers the form names) is a company, whatever the words were and whatever offer began its run |
| X23 PY-8: a followed plan's page draws the row's idea under the sentence when no sells line was sent | `PlanPage.jsx` | PlanOpening.jsdom.test.jsx: a followed plan, an older plan with typed words: the same |
| X24 PY-1: Follow sends words of the sentence to the route | `directionPlansService.js` | CommandCenterHub.guideOpening.jsdom.test.jsx: nothing the hub sends holds a word of the sentence |
| X25 PY-1: Follow also sends the sentence to another address, percent-written | `directionPlansService.js` | CommandCenterHub.guideOpening.jsdom.test.jsx: nothing the hub sends holds a word of the sentence |
| X29 PY-5: the offer's id is kept a third time, under another name | `store.js` | shared-research.plainIdeas.route.test.js: rule 4: the new facts stand in three places of the research session and nowhere else; the form and the followed plan hold none of them |
| X30 the player's copy takes another field of the row in place of the sells line | `model.js` | model.test.js: holds every text the player made or was shown, and none we hold back |
| X31 PY-4: a Stop from the picture's panel on a revision that moved answers 200 with nothing stopped | `answer.js` | shared-research.plainIdeas.route.test.js: of every answer the route gives, only the tab's names the offer's id: in its list of offers, and on a row as where the plan came from |

**List 5. The third review's fixes** (19 planted, 19 caught)

| Planted bug | In | Caught by |
|---|---|---|
| Z1 PZ-1: only the plain brackets close the words after their end mark; a wide bracket gets a full stop after it | `planBoardModel.js` | planOpenings.test.js: a wide bracket closing after a full stop of its script |
| Z2 PZ-1: at the cut, only the plain brackets go with the end mark before them | `planBoardModel.js` | planOpenings.test.js: at the cut, a wide bracket closing after a full stop of its script |
| Z3 PZ-1: past the cut, only the plain brackets end a word | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is whole when a wide closing bracket and a space follow it |
| Z4 PZ-11: past the cut, a square bracket ends no word | `planBoardModel.js` | planOpenings.test.js: a word that ends exactly at the cut is whole when a square closing bracket and a space follow it |
| Z5 PZ-9: words of characters that draw nothing open a plan | `planBoardModel.js` | planOpenings.test.js: words of characters that draw nothing are no words either: nothing opens the plan; one letter among them is words |
| Z6 PZ-9: words that only end in a character that draws nothing are no words | `planBoardModel.js` | planOpenings.test.js: an exclamation sign drawn as a picture |
| Z7 PZ-10: past the cut, a true minus sign counts as a dash that ends the word | `planBoardModel.js` | planOpenings.test.js: and is no whole word when a true minus sign that is the word's own, then a space follows it: it goes too |
| Z8 PZ-11: past the cut, the hyphen no keyboard has counts as a dash that ends the word | `planBoardModel.js` | planOpenings.test.js: and is no whole word when a hyphen no keyboard has, then a space follows it: it goes too |
| Z9 PZ-11: past the cut, the hyphen that never breaks counts as a dash that ends the word | `planBoardModel.js` | planOpenings.test.js: and is no whole word when a hyphen that never breaks, then a space follows it: it goes too |
| Z10 PZ-11: the hyphen no keyboard has, right after a word, hangs like a dash and goes | `planBoardModel.js` | planOpenings.test.js: the same hyphen as the last word's own |
| Z11 PZ-11: the hyphen that never breaks, right after a word, hangs like a dash and goes | `planBoardModel.js` | planOpenings.test.js: the same hyphen as the last word's own, too |
| Z12 PZ-11: the hyphen no keyboard has, standing apart, is no dash | `planBoardModel.js` | planOpenings.test.js: a hyphen no keyboard has, standing apart |
| Z13 PZ-11: the hyphen that never breaks, standing apart or doubled, is no dash | `planBoardModel.js` | planOpenings.test.js: a hyphen that never breaks, standing apart |
| Z14 PZ-11: a hyphen right after the mark of words that trail off counts as the word's own | `planBoardModel.js` | planOpenings.test.js: a hyphen right after the mark of words that trail off |
| Z15 PZ-11: at the cut, a character that draws nothing after the end mark keeps the end mark before the mark of a cut | `planBoardModel.js` | planOpenings.test.js: at the cut, the mark that sets the way the writing runs, after a full stop |
| Z16 PZ-2: a face typed with marks after the end mark counts as a picture, and no full stop follows it | `planBoardModel.js` | planOpenings.test.js: a face typed with marks after an exclamation mark |
| Z17 PZ-3: at the cut, a space between the end mark and a closing quote mark is crossed, and both go | `planBoardModel.js` | planOpenings.test.js: at the cut, an angle quote mark closing after a full stop and a space, which all stay |
| Z18 PZ-3: at the cut, a picture after the end mark goes with it | `planBoardModel.js` | planOpenings.test.js: at the cut, a picture after an exclamation mark, which stays |
| Z19 PZ-8: a picture at the end hangs like a comma and goes, with the comma before it | `planBoardModel.js` | planOpenings.test.js: a picture after an exclamation mark |


## 6. Limits

- A reading finds what a reader thinks to try. The quoting rule was read three times, and each reader found more. Nobody claims it is right for every string a person can type. It is held to this: nothing of the player's is dropped or changed inside the quotes but marks at the very end, one full stop is added when there is no end mark, and "…" stands where the words were cut. The cases known to fall outside that are the four limits of the third round.
- The third round's fixes were read by no reader.
- The guard on rule 5 reads names and words as they are written. A path or a sentence put together from pieces as the program runs is beyond it; an import whose path is built that way is refused outright in any file the server reaches.
- The rule 4 rows compare this build with itself (a run from an offer against the same words typed). That the stored form is what main stored before is held by main's own suites, which pass unchanged in the full suite.
- In the route's "every answer" row the picture's switch is off, so the picture's answer is the one that says so; and no new form is opened there.
- The readers ran nothing. Every "red" in this record is the builder's run.
