# Build record: a direction that ends with no plan names the companies the research found

**Date:** Wednesday, December 30, 2026, 2:00 AM CT. **Branch:** `claude/companies-found-no-plan`, a draft pull request on Hold, cut from `origin/main` at `fbe228f51`, with main taken in twice: at `041936fb1` (the directions switch, pull request 1267) and at `ef092806c` (the Plans tab for a listed account with no idea book, pull request 1268). **The code of this change is frozen at** `e6dc091e2143ceed1ba1b08f66a17b064627672b`; what follows it takes main in the second time and changes this record. "The page" is the build page of 29 Dec 2026, 4:07 PM CT. "The go" is the page of 29 Dec 2026, 6:30 PM CT, which wins where the two differ and holds the founder's yes to the seven lines. **Cost:** $0: no model call, no database, no request to the live app.

No switch is touched. The form's switch (`SHARED_RESEARCH_FORM_MODE`) decides who has directions at all, and it stays as main has it: `'allowlist'`, which is the founder's accounts today (ASSUMED: the comment beside the switch says so; the live setting was not read). So they see this on the merge, and an invited player gets it with the form. The guide's switch is off on main, so its half of this build is drawn for nobody yet.

Lines are those of `e6dc091e2`, and each was read in this session (VERIFIED). What was taken from a record instead says so (ASSUMED).

| Asked | Result |
|---|---|
| The line, the names, the tap (page 3; go 3 and 4) | **Done.** The seven approved lines stand letter for letter, and there is no other new word for a player (section 1) |
| Which companies may be named (page 4; go 2 and 3) | **Done**, by code alone, and counted over all 2,469 companies of the wider list (section 3) |
| Where the names are kept (go 3) | On the run, by the write that closes it. That write never fails for the names. **It can wait for them, 1.5 seconds at the most, where the go says never:** section 5 |
| Every other ending | **As it was**, letter for letter (section 2) |
| What must not move (page 5) | **None of it moved** (section 4) |
| The guide's screen and its strip (go 1 and 3) | **Built.** Drawn for nobody until the guide's switch goes on. **In three cases the strip says neither of the lines the go names:** section 5 |
| Tests, planted faults, keyboard, pictures (page 7; go 5) | **Done** (sections 6 and 8) |
| Review (go 1) | **Done**: nine readers, 27 findings, none left without a decision (section 7) |
| The area's words, any switch | **Left out**, as the go says |
| One question for the founder | The name reader the page asks for takes one word for a whole name (section 9) |

## 1. What a player sees now

A player types "Airlines". The research names right companies and still opens no plan.

| | Before | Now |
|---|---|---|
| The line | "The research did not find a company to make a plan for." | "The research found companies in this direction, but did not make a plan for any of them." With one name: "The research found a company in this direction, but did not make a plan for it." |
| Under it | Nothing | "Pick one to make it your next direction." (one name: "You can make it your next direction."), and up to three buttons, each with a ticker and a short name: "DAL Delta Air Lines" |
| A tap | | The company goes in the direction box, and the focus with it. Nothing starts and nothing is spent until the player presses "Find plans" |
| Today's two directions used | | The names as plain text, without the line that asks for a pick. The box says why, as before |

The names are the same when the app is opened again or on another device, for as long as the ended run is shown. A run that ended before this build shows the line it always had. The names stand in `src/components/CommandCenter/sections/RunPanel.jsx:108`, and what a tap does in `src/components/CommandCenter/sections/DirectionBox.jsx:45`.

With the guide on, a tap opens the guide's own direction screen: the company in its box, the focus there, and beside it the thought the last run began with. The strip over it says "No plan this time." in the place of "Nothing this time.", and sends the player to the companies only while they are buttons (`src/components/CommandCenter/sections/GuidedWork.jsx:115`, `src/components/CommandCenter/hub/guideModel.js:53`, `src/components/CommandCenter/hub/guideCopy.js:52`).

## 2. Every ending with no plan

Made from the table in `api/_utils/directionPlans/runEnding.test.js`, 56 ways a run can end with no finished plan. "Kept" is a run on which the closing write kept companies.

| Its code | Its line | With companies kept |
|---|---|---|
| `no_company` | The research did not find a company to make a plan for. | **The new line, and the names** (`api/_utils/directionPlans/run.js:413`) |
| `first_look_failed` (a search of the first look failed) | The research did not find a company to make a plan for. | **The new line, and the names** |
| `no_company`, `first_look_failed` | None of this area's companies was found on the list. | The same line, no names |
| `no_company`, `first_look_failed` | No company on the list is paid in this idea's money flow. | The same line, no names |
| `first_look_failed` | The research could not finish its first look, so no plan was made. | The same line, no names |
| `nothing_verified`, `none_finished` | None of the plans could be finished. | The same line, no names |
| `not_researchable` | That is a view on the whole market. Name an area or a company and your agents can look for who gets paid. | The same line, no names |
| `not_researchable` | That is too wide to search honestly. Name an area, a product or a company. | The same line, no names |
| `not_researchable` | Your agents can research an idea, an area or a stock. Say what you want to look at. | The same line, no names |
| `not_researchable`, `no_plan` (two endings the lines have no words for) | The research did not find a company to make a plan for. | The same line, no names |
| `closed` | This direction was closed before a plan was made. | The same line, no names |
| `month` | This month's research is used up, so your agents stopped before a plan was made. | The same line, no names |
| `week` | This direction was left unfinished for a week, so it was closed. What finished is kept. | The same line, no names |

The whole answer was written down on main's code and on this one: of 61 endings, each also a week later and with its direction given back, and of six runs that go on, each also a week later. That is 195 answers, and none differs by a letter.

## 3. Which companies

`api/_utils/directionPlans/named.js`, by code alone. All of these hold:

1. The first look named it as one of the area's own companies and kept it without a plan for one of the page's five reasons, and for no other (`api/_utils/directionPlans/named.js:51`).
2. It is on the session's list.
3. Its name stands in what the research read: in a sourced finding of this session, or in the title of its page. Its ticker alone is not enough (`api/_utils/directionPlans/named.js:105`). What our own code writes in front of a finding does not count (`api/_utils/directionPlans/named.js:120`).
4. What a tap writes is read back, by the reader a start uses, as that one company (`api/_utils/directionPlans/named.js:146`).

Of two companies with one short name the first stands. Three at the most, in the order the first look named them.

**The count over the whole wider list, 2,469 companies.** A tap writes the listed name for 2,362 and the ticker alone for 107. For none is the text read as another company, and there is none for which neither works.

**The name test over the whole wider list.** The listed name in a sentence names its company for 2,468 of them. The one it does not name is RH, which is listed under its ticker. The ticker alone, in 24 forms a source can write it, named one company in 59,256 questions: Thomson Reuters, because that sentence ended with "| Reuters". The rule as built was asked beside the rule the founder approved, for every listed name with 71 kinds of neighbour in the sentence, 175,299 questions: they agree on every one. Over 79,038 questions of other shapes they differ on 94, all a possessive after the name ("CVS Health's"), which the rule as built reads now. What our own code writes in front of a finding was written by the app's own writer for every company, in up to eleven spellings, 37,810 findings: none names its company; with nothing taken out 27,812 would. Another company's name names a company in 88 of 66,601 questions, each by the reader the page names (section 9).

**Where they are kept.** The findings are in the research record and not in the session, so the closing write does not have them at hand. It reads that record once, beside its transaction, and keeps `run.named`, symbols and names only (`api/_utils/directionPlans/store.js:284`). It does so only for the one ending that can name companies, and only when the first look found any. It waits 1.5 seconds at the most (`api/_utils/directionPlans/store.js:257`). A record that is missing, late or another player's, and any fault on the way, give no names, and the run closes with the line it always had.

## 4. What did not move

- The six folders the page names, `scripts/experiments`, the eleven fenced files, every rules file, index and switch: none is in the difference.
- The run's `ending` codes. Its log line gained `named`, a count (`api/_utils/directionPlans/run.js:533`).
- **The player's copy of their data** holds nothing of a run's own block, before this build and now: the direction, its form and what was found are in the copy by their own names, and the companies kept on the run are not. `api/_utils/playerExport/__fixtures__/copySeed.js` now has a session with such a run, its companies marked as words that must stay out; `model.test.js` and `firestore.test.js` beside it hold that.
- **The removal of a player** deletes the session whole. `api/_utils/playerRemoval/firestore.test.js` shows it for a session with such a run.
- **An invited player** is sent `named` because `api/_utils/invitedPlayers/playerView.js:146` names it, field by field.

## 5. Two departures from the go's letter, and what was chosen where the pages left it open

**Two places where this build does not keep to the go's letter.** Both are the founder's to overrule.

1. **The close can wait, for 1.5 seconds at the most.** The go says "Closing the run never waits on the names." It also accepts that the names are "written once by the closing write", and the facts they are read in stand in another document. So that document has to be read before the run can close. It is read only for the one ending that can name companies, and only when the first look found any. When it is late, missing or broken, the run closes without names, and names nobody later either. The 1.5 seconds are the limit the tab has for its offers, and they hold for the whole close, however often the store runs the closing write again. What the wait can cost stands in section 9. The way without any wait is to close the run first and to add the names in a second write.
2. **The guide's strip says neither of its other two lines in three cases where the names are plain text.** The go says "Where they are plain text, the strip says one of its other two lines." In all three the strip does what it does on main. With older plans to choose from, the guide is at its next part, and the strip speaks of those plans. Where no direction can be given for another reason than today's two being used (the month's research is used up, or paid research is off), it is silent: "Try another direction." and "You can give another direction tomorrow." would both be untrue. Where a search of the first look failed (`first_look_failed`), it is silent: its words are for a look that came to its end. The guide's switch is off, so nobody sees any of this yet.

**Chosen where the two pages left it open.**

1. **What stands on a button.** The ticker first and in bold, then the short name: "**DAL** Delta Air Lines". Where the short name is the ticker, the ticker once. A screen reader hears what stands on the button and then the whole listed name.
2. **A double press.** A tap takes the focus to the box, beside the button that starts a direction. So any start within half a second after a tap is held back, whatever it was pressed with, and a return key still held down from the tap sends nothing (`src/hooks/useHubPlans.js:77`).
3. **The whole listed name counts only where it is no part of another company's.** "Vertex" in "Vertex Pharmaceuticals" and "Block, Inc." in "H&R Block, Inc." name nobody by the first of the page's two ways. The second way, the reader the page names, stands to the letter.
4. **A company the first look marked as losing is not named under its other share class** either.
5. **The record is read beside the closing transaction**, not through it: a read that fails inside one can take the close down with it (`api/_utils/directionPlans/store.js:263`).
6. **In the guide.** The names also show after a first look in which a search failed. A tap takes the place of a newer thought typed at the same place and not sent. In the guide's box the caret stands after the company, as in today's box. The small bar of a run over the guide's example says the line without the names.
7. **While a start is on its way** the names stay, as buttons that cannot be pressed, with the line over them: the offered directions do the same.
8. **After a start that did not go through** its line stays under the box when a company is tapped, as it does when an offered direction is picked. "Try again" then sends the company, as a press of its own.
9. **A run that ended before this build, or whose closing write never came,** shows the line it always had.
10. **35 files, where the page counted about eight:** 19 of code, 16 of tests and made-up data. The go added the guide's own screens, the view of an invited player, and the tests of the copy and the removal of a player's data.

## 6. Tests and planted faults

**The rows.** Six new test files, rows in seven that were there, and three files of made-up data. A row that goes over a whole list says so in its title.

| File | Rows | What it holds |
|---|---|---|
| `api/_utils/directionPlans/named.test.js` | 107 | The rule, reason by reason and shape by shape; every company of the wider list by its ticker, by its listed name and by what a tap writes |
| `api/_utils/directionPlans/runEnding.test.js` | 156, most of them main's own | The table of endings (section 2): each with no, one, two and three companies kept |
| `api/forge/shared-research.namedCompanies.route.test.js` | 48 | A direction run through the real route to its end, for the founder and for an invited player: the names, the closing write, each way the record can fail, the log |
| `src/services/directionPlansService.named.test.js` | 3 | What the app takes from the answer |
| `src/hooks/useHubPlans.named.jsdom.test.jsx` | 5 | A tap fills the box and asks nothing of the server; the second half of a double press |
| `src/components/CommandCenter/CommandCenterHub.plansNamed.jsdom.test.jsx` | 46 | Today's screen: the lines, the buttons, the focus, plain text while no start is possible |
| `src/components/CommandCenter/CommandCenterHub.guideNamed.jsdom.test.jsx` | 34 | The guide's screen: the strip, the tap, the thought beside the box |

**The faults planted on purpose.** Each is put in as its module is loaded, so no file on disk is changed and there is nothing to undo. A fault counts as seen only when a row fails by its own words, never by running out of time, and never by a row that only the fault itself put there (a list read from the code grows by one, and so do its rows). A run with nothing planted passes all 657 rows. 157 were planted on the last code, and 156 were seen. The one that was not changes nothing: it asks for names on a run that opened plans, and such a run never comes to the step that names any.

The five the page names:

| Fault | Rows that see it | One of them |
|---|---|---|
| A ticker alone passes | 22 | found only by its ticker, which a source wrote for another company: the line as it was, and nothing kept |
| A payer passes | 2 | kept as payer: never, also where another entry has one of the five |
| A company marked as losing passes | 8 | proposed, and the link did not hold up: named; marked as losing on the way: never |
| A tap starts a run, in today's box | 12 | a tap on DAL: "Delta Air Lines Inc" is in the box, the focus with it, and nothing is asked of the server |
| The same, with the wait for a double press taken out as well | 32 | the second press of a double one, on the button that has just come on, is no start; a press after it is the player's own |
| A tap starts a run, in the guide | 12 | a tap on DAL: the direction's own screen, "Delta Air Lines Inc" in its box, the focus there, and the thought the run began with beside it; nothing is sent |
| A fourth name | 1 | three at the most, in the order the first look named them; one that does not pass gives its place to the next |

What the planted faults taught here: two pieces of the rule were seen by no row. One was a check for companies that are on the list but not traded any more, the other took out a company that the first look has twice. Neither decided anything: what a tap writes is empty for such a company, and of two companies with one short name the later step keeps the first. Both were taken out and not given a test. The page's third fault was planted in one place at first, the list of reasons, and the company stayed out all the same, because a second place keeps a losing company out too. Only the row that names the five reasons saw it. Planted in both places it lets the company through, and eight rows see it, two of them on the real route by the names a player would get.

## 7. The review

`docs/BUILD_RULES.md` asks for a review by several readers where a change touches ten files or more. This one did it as the go says: fresh Sonnet 5.6 readers, read-only, without the built-in advisor, each on a full copy of the commit of its own, and each finding handed to another one whose task was to disprove it by running the code. The environment's own review command was not used, because the go names how the review is done.

- **Round 1**, five readers on `41685ba4f`: A the name rule, B the closing write and what is sent, C today's screens, D the guide's screens, E the guards, the comments and the rules.
- **Round 2**, two readers on `9590817e2`, the mends of round 1 first: G the server, H the screens. Nothing they found changed what a player sees.
- **Round 3**, one reader on `73d2b0d77`, F: can the tests fail? It planted 102 faults of its own, and the tests saw 96. Three of the other six would have changed what a player sees, and have a row now. Of the other three one piece was needless and went, and two change nothing.
- **Round 4**, one reader on `7353bc602`, I: the mends of round 3, and every comment of the change against the code. It planted ten faults, and all were seen. It found one sentence of a comment untrue and nothing else, and here the review ended. The mend of that sentence was read by the builder alone.

**27 findings**, by the readers' own grades 3 MAJOR, 10 MINOR and 14 NOTE. The refuters confirmed 21, one half of another, and disproved 5. Sixteen are mended. Ten stay as they are, each for the reason in its row, and one that was disproved got a word all the same.

| Id | Grade | What was found | Disproved? | Decision |
|---|---|---|---|---|
| A1 | MAJOR | A listed name inside another company's: "Vertex Pharmaceuticals" named Vertex, "H&R Block, Inc." named Block | CONFIRMED, MINOR | Mended: the whole listed name counts only where it is no part of another company's. The first mend lost two right readings (Crown Holdings, Vertex); the builder's own sweep found that, and the second mend loses none |
| A2 | MINOR | A ticker beside "&" or "-" was not taken out ("AAL&DAL&UAL") | CONFIRMED, MINOR | Mended |
| A3 | NOTE | "ECO tankers" names ECO; "CVS. Health stocks rose" kept the ticker | First half REFUTED, second CONFIRMED | The second is mended |
| A4 | NOTE | The existing reader reads some names wrongly, eighteen companies | CONFIRMED, as the page asks | Stays; put to the founder (section 9) |
| A5 | NOTE | Two companies with one short name, OBDC and OWL | CONFIRMED, as the go asks | Stays; a comment is mended |
| B1 | MINOR | A read between the last step's write and the closing write shows today's line | CONFIRMED, MINOR | Stays (section 9) |
| B2 | NOTE | The 1.5 seconds counted anew at each try of the store's | CONFIRMED, NOTE | Mended: once per close |
| B3 | NOTE | "Discard" in the older research sheet changes the line and drops the names | CONFIRMED, NOTE | Stays; the change of line is main's |
| C1 | MINOR | The focus was lost when one company of several left the list | CONFIRMED, NOTE | Mended |
| C2 | NOTE | Any start within half a second after a tap is held back | REFUTED as a fault | Stays |
| C3 | NOTE | The line of an earlier start that did not go through stays after a tap | REFUTED as a fault | Stays: an offered direction does the same |
| D1 | MINOR | In the guide, the held-back half of a double press brought an old error back under the company | CONFIRMED, MINOR | Mended |
| D2 | NOTE | While a start is on its way the names are buttons that cannot be pressed | REFUTED as a fault | Stays: the offered directions do the same |
| E1 | MAJOR | `named.test.js` imported a module that `planOpenings.test.js` forbids it | CONFIRMED, MAJOR | Mended in the test; no guard list touched |
| E2 | MAJOR | `named.test.js` named a module that `researchUniverse.boundary.test.js` forbids it | CONFIRMED, MAJOR | Mended in the test; no guard list touched |
| E3 | MINOR | A comment said too much of the reasons that are not named | CONFIRMED, NOTE | Mended |
| E4 | NOTE | The comment on the dependency-surface guard stood on the wrong import | CONFIRMED, NOTE | Mended |
| E5 | NOTE | The header of `PlanParts.jsx` does not list two new exports | REFUTED | A word was added all the same |
| G1 | MINOR | A colon of the finding's own hides the name before it | CONFIRMED, MINOR | Stays (section 9): nothing stored says who wrote those words, and a mend would let our own count where the stored name of a company is another one |
| G2 | MINOR | A mark "loses" that the second step gives to a company it was not asked about is not read | CONFIRMED, NOTE | Stays (section 9): it is kept nowhere |
| G3 | NOTE | The names are worked out inside the closing transaction | REFUTED as a fault | Stays: at the most 12 findings, 10 titles and 24 companies, 0.1 seconds |
| H1 | NOTE | In the guide, after a start that did not go through, today's box can hold that start's words and not the company tapped later | CONFIRMED, NOTE | Stays (section 9): main's own rule, the same for typed words |
| F1 | MINOR | No row saw the companies in another order than the first look's, when their reasons are kept in another one | CONFIRMED, MINOR | Mended: a row |
| F2 | MINOR | No row held that a listed name counts with its capitals only ("each vertex of the mesh" is not Vertex) | CONFIRMED, MINOR | Mended: a row |
| F3 | MINOR | No row saw the line count the companies that were kept, and not those the answer holds | CONFIRMED, MINOR | Mended: a row |
| F4 | NOTE | The rows for a double press leaned on the speed of the machine | CONFIRMED, NOTE | Mended: the clock stands still in them |
| I1 | NOTE | A comment said the list of the area's companies joins two share classes; the later step does | CONFIRMED, NOTE | Mended: words of a comment only |

A refuter met one more, a NOTE: a company name of the model's that holds a colon itself ("Emirates: Delta Air Lines") lets the words after that colon count. It stays.

What the readers checked and found right: the seven approved lines letter for letter, and no other new word; the two lines that must stay; the order, the limit of three and the choice between two share classes; every form of a bare ticker they tried; each way a record can fail at the close; the same names in every answer; the log; what an invited player is sent; the label a screen reader is told; and that nothing of section 5 of the page is in the difference.

## 8. Checks at the end

| Check | What it showed |
|---|---|
| Full suite, WSL Ubuntu, Node 20, 8 workers, `TZ=UTC`, once, on `e6dc091e2` | **Green at the first go:** 68,220 rows pass, none fails, 231 are skipped, none of them in a file of this change; 2,201 files, 14 minutes |
| Lint gate on every file this change touches | Clean on all 35 files; no hidden character and no mixed line ends in any of them |
| `vite build` on a clean copy of `e6dc091e2` | Passes, 4,358 modules, with the four CSS warnings main has. With the hashes in the file names taken out, one of 66 output files differs from a build of main: the Command Center's own, 2.4 kB larger. The CSS is the same. So it is for the merged tree against main at `ef092806c` |
| Every other ending against main | Of 195 whole answers written down on main's code, none differs by a letter (section 2) |
| Planted faults on the last code | 157 were planted on the last code, and 156 were seen. The one that was not changes nothing: it asks for names on a run that opened plans, and such a run never comes to the step that names any |
| Keyboard and mouse, in Edge, at 390, 768 and 1440 px | 402 checks, 134 at each width, none other than wanted. Tab goes through the companies in their order, and back. Enter, a click and a double click put the company in the box, with the focus there and the caret after it, and send nothing. No button is lower than 44 px, and nothing is cut. Run on `9590817e2`; no file that draws a screen has changed since |
| Touch, in Edge as a phone (390 px) and a tablet (768 px) | 90 checks, none other than wanted. One tap puts the company in the box, with the focus and the caret, and sends nothing. A double tap on the company sends nothing, and neither does a second tap where the box's button stands, 52 to 89 ms after the first. A tap on that button later is one start. With the half second taken out on purpose, 12 of the 90 fail: each time a direction was started |
| Pictures, from made-up data | 54, 18 states at each width: one, three and very long names; both directions used; a tap that writes the name and one that writes the ticker; beside offered directions and beside older plans; the guide's screens; and the screen as it was before. Taken on `7353bc602`; after it only the words of a comment changed |
| Trial merges with every open draft | At 1:53 AM CT, in memory, with the ten other open pull requests: none changes a file of this change. Seven merge cleanly; three (760, 427 and 422) conflict, and they conflict with main alone too. The one that is on Hold beside this one, 1269, was also put together with it and with 1268, before that was merged, and the tests of all that the three share pass on Linux: 19,192 rows in 331 files, 12 skipped |
| Main | At `ef092806c` when this was written, and in this branch since `cf6a30b51`. It moved after the full suite had run, by pull request 1268: five files, none of them of this change. On the merged tree the lint gate, the build and the 195 answers were run again, and on Linux every test of the folders either side touches and every test that walks the repository: 28,532 rows in 569 files pass, none fails, 12 are skipped |

## 9. Known limits, and what was not run

**Names that are read wrongly, by the reader the page tells this build to use.** `namesStockOf` finds a company by a part of its name that no other listed company has, or has first. So a text about another company can pass for it. Over the whole wider list, each company's listed name and its shorter forms were asked about every other company that shares a word with them, 66,601 questions: in 88 another company is read, and all 88 by that reader alone. The companies read there are eighteen: Apple ("Apple Hospitality REIT"), The Coca-Cola Company, Morgan Stanley, Blackstone, Brookfield, both classes of HEICO, First BanCorp., First Bancorp, The Bancorp, City Holding, Federated Investors, Gold.com, Banco Bradesco, Sociedad Quimica y Minera, Navios Maritime Partners, Liberty Capital and Nova. Beside them: a headline "Still the Best Buy Now?" as Best Buy, "| Reuters" at the end of a page's title as Thomson Reuters, "H & R Block" written with spaces as Block, and "Vertex (VRTX)" as the company listed as "Vertex".

The same reader takes one word of a name for the whole of it, where no other listed company has that word. That is what the page wants for "Delta". But for 172 companies the word is an ordinary one, and a headline writes every word with a capital: "News" is read as News Corp, "Exchange" as Intercontinental Exchange, "Paper" as International Paper, "Income" as Realty Income, "Target" as Target. ("Ordinary" by one measure: the project's own papers write the word in small letters at least five times.) For these, a ticker read wrongly and any headline with that word would be enough.

It takes two faults at once to show a wrong name: the first look must have named that company as one of the area's own as well. A rule against it would be a new one, and that is the founder's to ask for.

**What code cannot tell, it leaves out.**
- 70 companies are called by their ticker, letter for letter: CSX, CME and RTX among them. "CSX" alone in a source names nobody, because it may be the ticker of anything; "CSX Corporation" names it.
- RH is listed under its ticker, so it is never named.
- 27 pairs or groups of the list share a short name. All but one are share classes of one company. The one is OBDC and OWL, two companies, of which only the first shows.
- The word before a ticker may end with a point ("ST. JOE"), so "Leonardo. DRS rose" is read as Leonardo DRS.
- A name before a colon in a finding about a product or a link between companies does not count. Our own code writes the company a finding is about in front of it ("Delta Air Lines: ..."), and no source said those words. A sentence with a colon of its own ("Delta Air Lines said one thing: ...") looks the same once it is stored. The page's title often holds the name as well.

**Moments in which today's line shows although companies were found.**
- A read of the tab that falls between the last step's write and the closing write. The device that ran the direction has the names from its own answer; another one has them when it reads again.
- After "Discard" or "This answered my question" in the older research sheet, which only the founder's accounts have. Those give an ended run another line on main too.
- When the store cannot be read for 1.5 seconds at the moment of the close. That run names nobody, then or later. The first look's last step may also use up to 28 of its request's 30 seconds (`api/forge/shared-research.js:149`). Where it did, and the store is slow as well, the wait can cost the request its closing write. The run then still reads as ended, with today's line, as after any closing write that is lost on main. The player's next direction closes it (`api/_utils/directionPlans/store.js:160`), and that write looks for no names. The job that finishes runs would close it sooner, and it is switched off on main (`src/config/directionPlansFlags.js:26`).

**A mark that is kept nowhere.** The second step of the first look is asked about the companies the first step proposed. If its answer also marks another company of the area as losing, no document keeps that mark, so the company can still be named. The page's rule asks for the reason the form keeps, and is met. The lines never say that a company gains. Keeping the mark would take a new field on the stored form, written in `api/forge/shared-research.js` or in `api/_utils/sharedResearch/form.js`.

**With the guide on, one case in which older words come back.** A direction given at one place does not go through; the player taps a company, goes back twice and skips the guide. Today's box then holds the words of the direction that did not go through, with the line that says so, and not the company. That is main's own rule for the words of a start that is not settled, and it does the same with words typed at another place.

**A line of main that can be wrong in the same way, not changed here.** A direction whose one listed company was marked as losing ends with "None of this area's companies was found on the list." The go keeps that line letter for letter.

**Not run.** The live app, the live database and every model: nothing here was tried on a real direction. No phone in the hand and no screen reader program: the pictures, the keyboard and the touches are Edge on this PC, and what a screen reader hears is read from the page's own labels. No cost was measured, because nothing here costs: one more read of one document at the close, for a direction that ends this way.
