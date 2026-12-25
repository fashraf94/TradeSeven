# Review record: the onboarding guide, sessions 1 and 2

**Date:** 25 Dec 2026. **Branch:** `claude/onboarding-guide`. The build record is `20261225_ONBOARDING_GUIDE_BUILD.md`. Lines are those of `4a54e4676`, the last commit before the records. The app's own code is the same since `4a54e4676`: the commits after that one change only tests.

## 1. Verdict

| Check | Result |
|---|---|
| Fresh reviewers | Thirteen, all on Sonnet 5.6, each with a file list and its own copy of the code. Four read the whole change, each with one lens. Four read only the fixes, round after round. One tried the tests. Four were told to refute what the others had found |
| What they found | 78 findings: 11 MAJOR, 47 MINOR, 18 NOTE, and 2 without a grade. Some name the same thing as another. Rounds 1 to 4 gave 30, 15, 13, 4, the reader of the tests 8, the reader of the last lens's commit 5, the late refuters 3 |
| The verdicts | Each finding was handed to a reader who was told to refute it: 68 CONFIRMED, 5 CONFIRMED in part, 5 REFUTED |
| What was done | 46 led to a change in the app, 21 to a test that was missing. 10 are left on purpose, each with its reason. 1 needed nothing |
| Planted bugs on the final code | 254 in three lists (173, 70 and 11), each planted alone. 252 were caught. The other two are nothing a player could meet: one cannot happen, one changes nothing (section 10) |
| The rule on exam files | Kept. A script went through every command of all of them: no search and no copy left the reader's own copy of the code, and none names an exam file |

## 2. How it was run

| Reviewer | Looked at | Code |
|---|---|---|
| Letter | Every approved word and every ruling of the go, against what the screen says and when | `738e9fcf5` |
| State | What this visit remembers, answers that come late, two accounts, the focus | `738e9fcf5` |
| Page | The pointers, the example, After Follow, the phone | `738e9fcf5` |
| Switch | The guide's switch off, the guards, the player's copy | `738e9fcf5` |
| Refuter A, refuter B | Told to refute the four's findings, each with a concrete reproduction, on the code before and after the first fixes | `738e9fcf5`, `6cb9e40c9` |
| Fixes 1 | Only the first fixes, with its own planted bugs | `6cb9e40c9` |
| Fixes 2, two readers | Only the second fixes: one read the thoughts, Meet and the names, the other the pointers, the counts and the Follow | `b949b306c` |
| Fixes 3 | Only the third fixes | `a62ccc8d1` |
| Tests | Only whether the tests turn red when the code is wrong | `c71927591` |
| The reader of the third fixes again | Told to refute what the reader of the tests had found. Then the small commit that came of it, and its tests | `a62ccc8d1`, `d749e851b` |
| Refuter R, refuter S | Told to refute the findings of rounds 2 to 4, each on the code before its fix and after it. S also the five of the reader above, on that small commit | `6cb9e40c9`; `b949b306c`, `a62ccc8d1`, `d749e851b`; and `41c17e80d` |
| The same two, last | The two small commits after that. Each was told to refute what the other had found | `2b78c167e` with its tests (`55451a8b3`); `4a54e4676` |

- **Isolation** (`docs/BUILD_RULES.md` section 2): each had an archive of the commit in a folder of its own, made without `scripts/experiments` and without any file whose name holds "cases.", "answer_key" or "KEY_SOURCES". Each was told to use no git, no network and not the worktree. One ran `git --version` once, and read the saved output of its own commands outside its copy. It said so itself. Refuter R kept its helper scripts for a while in the folder above its copies, and removed them. The copies were not touched.
- **The reader that tries the tests came last of the lenses,** on its own copy of `c71927591`. After it three small commits changed the app: `d749e851b` (four files, ten lines), read by the reader of the third fixes; `2b78c167e` (three files, ten lines), read by refuter S; and `4a54e4676` (one line), read by refuter R. All others after it change only tests.
- **A slip of mine:** I had told that other reader that its first copy held `c71927591`. It held the commit before, `a62ccc8d1`. I found it because it named a line that does not stand there in `c71927591`, and then matched every copy with its commit by git's own hashes: the others held what this table says. What it means for a verdict is said in section 9.
- **The findings of rounds 2 to 4 got their refuters late.** Until then each had been seen by the one who found it and by me, in a test that failed before the fix. The house rule asks for a reader who is told to refute it, so two fresh ones did that at the end. Their verdicts stand in sections 4 to 7 and in section 9.
- I tried to refute each finding myself before I changed anything, and wrote a test that failed first for each fix.

## 3. The first round: what four readers found

A letter stands for the reader: L letter, S state, P page, G switch. The verdict is the refuter's, on the code before the fix.

| # | Grade | What was wrong | Verdict | Now |
|---|---|---|---|---|
| L1 | MAJOR | A stock was called by its company's legal name: "The The Boeing Company plan" | CONFIRMED | Its short name, in two goes (`hub/guideModel.js:227`) |
| L2, P7 | MAJOR, MINOR | On a phone the strip showed bare numbers: no names, and no "Step 2 of 5" | CONFIRMED | "Step 2 of 5" stands beside them |
| S1 | MAJOR | A pick that was saved was believed for good, also after the player had changed the archetype elsewhere | CONFIRMED | It stands beside the very read it was ahead of, and goes with the next (`hub/guideModel.js:132`) |
| S2, P1 | MINOR, MAJOR | "Back" before Follow's answer: no mark was written, so the guide could return a week after that plan was stopped | CONFIRMED for "Back" and for another plan. REFUTED for another of the hub's tabs | The mark is written as soon as the tab shows the plan (`sections/GuidedWork.jsx:100`). After Follow is not shown then, a choice (build record, section 5) |
| L3 | MINOR | "Open one" for a single plan, or the other way round, while the board's rows were still on their way | CONFIRMED | Counted with the run's own plans. That fix caused X below |
| L4 | MINOR | The comforting line was held back when a company had been left out for the month's money | CONFIRMED | It is said, as the go has it |
| L5 | MINOR | "While they work" stood through the minute's limit, when nobody works | CONFIRMED | It rests, and its place is kept |
| L6, S5 | MINOR, MINOR | A plan followed while the run still worked: the run was not drawn at the end, and the plans that finished meanwhile stayed held back | CONFIRMED | The run is drawn there when it still had something to show |
| L7, P8 | MINOR, MINOR | "This is where the plans you follow live." stood over the plans to choose from as well | CONFIRMED | Only over the half it is about |
| S3 | MINOR | A save that failed while another tab was open was forgotten: "You can change it later." under a pick that was not saved | CONFIRMED | The visit keeps it |
| S4 | MINOR | The failure of a start stood over another place's thought, and "Back" lost what was typed | CONFIRMED | Fixed in two goes: A1, F1 and F6 below |
| S6 | MINOR | A lock the server had named held until a reload | CONFIRMED | As S1 |
| P2 | MINOR | "You follow it" for a plan that had been stopped elsewhere already | CONFIRMED | Its own page says so |
| P3 | MINOR | A chart that came took the focus out of the pointer's card, and Escape stopped working | CONFIRMED | The new card has it at once |
| P4 | MINOR | A chart that came late never got its pointer | CONFIRMED | It is the next one (`hub/guideModel.js:202`) |
| P5 | MINOR | Playing one plan's pattern hid "No pattern here" on another plan | CONFIRMED | The two are remembered apart |
| L8, P6 | NOTE, MINOR | The Diversifier's example says "Your plans do not cover Materials." | REFUTED as a fault. One narrow case is true: a Follow still unanswered while the example stands over a second plan | **Left.** The app's own sentence for that step, under "Example" and "These prices are made up." |
| P9 | NOTE | The first pointer is not announced to a screen reader, and its dots have no words | CONFIRMED | **Left.** It comes as the page opens and must not take the focus. The dots' words would be new ones |
| L9 | NOTE | The check day on "You follow it" could be one that has passed since | CONFIRMED | Read from the board's row, which is read again when the player comes back to the app |
| G1 | MINOR | The guard's exception for the example's data let a line written by hand through | True only for text that no screen draws | The whole table is held to the reader's answers |
| G2 | MINOR | The guard on the marks could be passed with a variable, or by another name for the store | CONFIRMED | Closed, and the bare call `mark?.(` with it. A name put together from pieces still passes: that is on purpose, not by mistake |
| G3 | MINOR | The switch-off row did not see a part of the guide in a file that nobody had listed | CONFIRMED | The lists are held against the disk |
| G4 | NOTE | With the switch off the stylesheet had one rule more | CONFIRMED | Gone. A row holds it |
| G5 | NOTE | With both switches on, the browser's mark is read for a player outside the pilot | CONFIRMED: one read, no write, nothing drawn | **Left.** The tab's answer comes later than the hub |
| G6 | NOTE | No test held that the copy has the thought for each company of a run | CONFIRMED, a gap in the tests | Held, with three companies |

**30 findings by their grades: 4 MAJOR, 20 MINOR, 6 NOTE.** Five of them name the same thing as another, so 25 are different.

## 4. The second round: what the refuters and the reader of the fixes found

A and B stand for the refuters, F for the reader of the first fixes.

| # | Grade | What was wrong | Verdict | Now |
|---|---|---|---|---|
| X (B) | none given: "the most serious" | **"Open it."** over an empty board, for up to a day: a run that stood still for a week is still sent, and its finished plan has left the board. Caused by the fix for L3 | CONFIRMED, and MAJOR for R as well | A plan is waited for only when the tab's last read did not know of the run's end yet (`hub/guideModel.js:34`) |
| A1 | MAJOR | A start that failed after the player had gone back to the places was told to nobody. Caused by the fix for S4 | CONFIRMED | It is said over the places too (`sections/GuidedWork.jsx:118`) |
| F1, A3 | MAJOR, MINOR | An old failure stood over a changed thought of the same place, and "Try again" would have sent the two together | CONFIRMED | Each start knows the thought it was made with |
| F6, S4's rest | NOTE | Opening another place lost what was typed at the first | CONFIRMED | Each place keeps its own thought and direction |
| P1's rest (B) | none given | A pointer that went by itself left the focus on nothing | CONFIRMED | The page has it |
| B3 | MINOR | "No pattern here" was left out on a second plan after "found its pattern" on the first | CONFIRMED | Remembered apart (`hub/guideModel.js:190`) |
| F2, B4 | MINOR, MINOR | After a late chart "Want to keep watching it?" came twice | CONFIRMED | Each pointer is said once |
| A2 | MINOR | "Your pick was not saved." over a pick the agent's record names by now | CONFIRMED | Said only of a pick that is still to be saved |
| F3, L1's rest | MINOR | Names cut too far ("You follow Southern.") or not far enough ("... American Depositary Shares") | CONFIRMED | Tried on every name the server knows, 2,459 of them. J6 and R1 below are what this left |
| F4 | MINOR | Three tests could not fail | CONFIRMED, one of the three by reading | Each can now, and has a planted bug |
| A5 | NOTE | The agent's record changed for another reason while a save was out: the server's lock, or the saved pick, was dropped | CONFIRMED, both ways | It stands beside the reads as they are when the answer comes |
| A4, F5 | NOTE, NOTE | A save the server never answers keeps Continue busy, also after another tab | CONFIRMED | **Left.** The browser gives such a request up by itself, or a reload does |

**15 findings,** of which 12 are different: by their grades 2 MAJOR, 7 MINOR, 4 NOTE, and two without a grade, the first of which I count as MAJOR. Each was reproduced by the reader who found it, by me in a test that failed before the fix, and by refuter R on the code before the fix. R found every fixed one gone on `41c17e80d`.

## 5. The third round: what two readers of the second fixes found

J read the thoughts, Meet and the names. K read the pointers, the counts and the Follow.

| # | Grade | What was wrong | Verdict | Now |
|---|---|---|---|---|
| J1 | MAJOR | A start that the server refused because another browser's run was at work took the typed thought and direction with it, and said nothing | CONFIRMED, and MAJOR for S as well, though narrow | The words stay, and the server's line is said over that run (`sections/GuidedWork.jsx:124`) |
| J2 | MAJOR, "a narrow path" | A thought that was emptied and typed again was cut loose from its direction. After "Skip the guide", "Try again" would have been a new press, without the thought | CONFIRMED. S would call it MINOR | Today's box gets the direction and the thought as they read now (`hub/guideModel.js:105`) |
| J3 | MINOR | After "Skip the guide" the line about a failed start stood over another place's words | CONFIRMED | Today's box has the words of the start that failed |
| J4 | MINOR | A start whose answer was lost, and whose run was over by the next read, left its used words standing | CONFIRMED | The server has them, so they are done with (`hub/guideModel.js:95`) |
| J5 | MINOR | A lock that the server named while the player was on another of the hub's tabs could go by unsaid | CONFIRMED for a game. A League week was not tried | It is said when they come back. With that lock gone again: "Your pick was not saved. Try again." |
| J6 | MINOR | Short names kept legal words ("You follow British American Tobacco p.l.c..") | CONFIRMED, and that the row over all names could not fail for them | The rule knows them now (`hub/guideModel.js:220`), and a name with a full stop of its own gets no second one |
| J7 | MINOR | Three things could be undone and no test noticed | CONFIRMED, all three | Each is gone, or has a test of its own. M1 and M2 below are what was left of it |
| J8 | NOTE | While a start is out, "Find plans" is busy at another place too, and no line says why | REFUTED as a fault: it behaves so, and the request is given up after 35 seconds | **Left.** As on every button of the app that waits for an answer |
| K1 | MINOR, "nearly MAJOR" | A chart that came late took the card from under a player who was reading it: on another plan's page, or on the same page opened again | CONFIRMED, both ways | The card that stands stays until the player goes on. A page that opens with nothing left to say but the Follow waits for its chart (`sections/GuidedPage.jsx:137`) |
| K2 | MINOR | A run that began after the first Follow was not drawn at the guide's end | CONFIRMED | It is (`sections/GuidedWork.jsx:191`) |
| K3 | MINOR | The test meant for that could not fail | CONFIRMED | K2's row can |
| K4 | NOTE | Nothing held the count under "Want to keep watching it?" once another plan had left the board | CONFIRMED, a gap in the tests | A row holds it |
| K5 | NOTE | On the very first read, a plan that finishes between the server's two reads is counted at the next read only | REFUTED: not shown to happen | **Left.** Not shown to happen; a few milliseconds wide; today's tab has the same |

**13 findings: 2 MAJOR, 8 MINOR, 3 NOTE.** I reproduced each one that could be shown, in a test that failed before the fix. The verdicts are refuter S's, on the code before the fix. S found every fixed one gone on `41c17e80d`.

## 6. The fourth round: what the reader of the third fixes found

| # | Grade | What was wrong | Verdict | Now |
|---|---|---|---|---|
| M1 | MINOR | A direction that was sent as it stood lost its place in today's box to one typed after it, once the server had refused it. Caused by the fix for J7 | CONFIRMED | Sending counts as working on it (`sections/GuidedWork.jsx:143`) |
| M2 | MINOR | No test held that an old refusal is not said any more after another run | CONFIRMED | A row holds it |
| M3 | MINOR | What was typed about another place and never sent was gone when the guide ended without "Skip the guide" | CONFIRMED | Today's box has it, with its thought (`src/hooks/useHubPlans.js:219`) |
| M4 | NOTE | With the last pointer standing, a visit to another of the hub's tabs can bring a late chart's pointer first | REFUTED as a fault: it behaves so, and nothing is lost | **Left.** Each time the page opens it starts at the first pointer the player has not seen, and none is said twice |

**4 findings: 3 MINOR, 1 NOTE.** The verdicts are refuter S's as well.

## 7. What the late refuters found themselves

| # | Grade | What was wrong | Verdict | Now |
|---|---|---|---|---|
| R1 | MINOR | "News Corp B" was said as "News". Found by R; left by the fix for F3 | CONFIRMED | It is "News Corp". I read the short names through once more, and three others were cut too far: People Incorporated, Pool Corporation and TMC the metals company. They keep their legal word (`hub/guideModel.js:223`) |
| R2 | NOTE | The row over all names had moved to another test file, and asked for 1,000 names there in place of 2,000. Found by S | True for one commit, `55451a8b3`. REFUTED for the code of today: the move lost nothing | It asks for 2,000 again |
| R3 | NOTE | "Joint Stock Company Kaspi.kz" was said whole: its legal form stands in front. Found by S | CONFIRMED | "Kaspi.kz". No other name begins that way |

S ran R1 on the code before and after its fix. It read the whole of `2b78c167e`, with planted bugs of its own, and found no other fault in it. R then went over all names with the old rule and the new one: five say something else now, the four of R1 and Kaspi.kz, and none is worse.

## 8. What I found myself

- **On the re-read of my own files** (they had changed, and my memory of this work was condensed more than once): an answer that came after another account had signed in on the same browser wrote that account's marks beside its own; and in a browser that keeps nothing it took the other account's "Skip the guide" away. Fixed, with a test of the marks by themselves (`hub/useGuideMarks.js:53`).
- **In a real browser,** before the reviewers: the ring round the idea cut into the lines beside it; the example jumped by a line when the run ended; on a plan with nothing to play the pointer's card lay over its own "Play the example"; and on the phone a lighter strip stood at the edge of Meet. All four were fixed before the first round.
- **With the planted bugs,** first on the code of the fourth round (`a62ccc8d1`): 145 of 156 were caught. Of the other 11, six needed a test, two had one that only crashed, two are caught by another file than the one I had named, and one hit a check that could never matter. That check is gone. One of the rows that had caught some of the 145 leaned on how fast this PC draws. I mended that row and planted all 173 again on `c71927591`: 167 were caught. Five of the six others had been caught before only by the row that leaned on speed. Each of the six has a row of its own now, which fails with its bug and passes without it. One of them had tried a player who does not have the Plans tab at all. It tries the owner of a book now.
- **While writing one of those tests** I found a fault, a narrow one. A start is cut. The player types a direction about another place. Another browser's run goes by, and the guide ends with a plan followed there. Today's box then had the older direction, and the newer one was lost. What the box gets is now kept in step in one place (`sections/GuidedWork.jsx:121`), with tests that failed first.
- **With the tests that walk the whole repository,** before the one full run. I had run this branch's tests on a tree merged with the two nearest drafts, and one check was red. So I ran every test that reads the repository's files, 119 of them. Three things were mine. One test of the guide read the server's list of patterns and another its list of all companies, and both lists may be read by named files only. And Meet read the switch that hides the League, whose readers are listed by name. No list was changed for it: the two checks stand beside the plan page's reader and beside the company list now, and the loadouts' scope, which reads that switch already, tells Meet (`PerGameLoadoutScope.jsx:43`).

## 9. The last lens: do the tests fail when the code is wrong?

This reader planted 39 bugs, one at a time, on `c71927591`, and ran the guide's own tests against each: 18 stayed green. **None of its findings is a fault of the app.** Each is something the code does right and no test would have noticed. A letter and a number below: T, the finding.

Another reader, the one of the third fixes, was told to refute them. It planted each bug itself in the code before the new tests, and all but two of them again in the code after. Those two are of T8, its time ran out, and my own run holds them. It would call all eight MINOR: a gap in the tests hurts no player.

| # | Grade | What no test would have noticed | Verdict | Now |
|---|---|---|---|---|
| T1 | MAJOR | The parts that come in one after another never come by themselves, only at a tap | CONFIRMED | A row with the movement on and nobody tapping |
| T2 | MAJOR | After "Skip the guide", today's box keeps the thought although its words were taken out, or an offered direction was picked. The server would then keep a thought that the plan did not start from | CONFIRMED, both | A row for each |
| T3 | MAJOR | The strip and "You brought a thought" do not wait for the run's last tick | CONFIRMED | A row that holds every frame while it looks |
| T4 | MINOR | A new line (Shift and Enter), or Enter while a word is still being put together, sends the direction, or leaves the thought | CONFIRMED, all three | One row for both boxes and both keys |
| T5 | MINOR | Escape with no pointer on the page ends the pointers for good | CONFIRMED | Held while a pattern plays, and while a chart is on its way |
| T6 | MINOR | The small run over the example says "ready" before its last tick has lit | CONFIRMED | In T3's row |
| T7 | MINOR | Meet: "not saved" stands over another pick; the cards can be pressed while a pick is being saved; a change goes out before the week is known | CONFIRMED for the first two. **REFUTED** for the third: no player can get there | A row for the first two. For the third there is no way in: with the week unknown no card can be pressed, and once it is known it stays known for that account |
| T8 | MINOR | The direction's box: no limit to its length; its words can be changed while they are on their way; "Try again" after a plain no | CONFIRMED, all three | In the two new rows on the boxes, and in the row on what each place asks |

**One of the 18 led to a change in the app.** The small run's figure over the example could have gone on moving under a sheet of the hub, and no test would have noticed. The reader counted that as no finding, because no sheet could lie there. One can: the research agent's own, from the hub's header. The refuter says the same. While writing the row I looked at every figure the guide moves. Two did go on moving under a sheet: the one beside the direction's box, and the one after the first Follow. They rest now, as the others do (`d749e851b`: four files, ten lines), and a row holds each of the five. In a real browser each of the two was drawn 60 times a second under a sheet before, and not once now.

The refuter then read that small commit and its tests. It found nothing wrong in the app's ten lines, and five things in the tests. U, the finding. Refuter S tried to refute the five, on the code they were seen on and on the code after.

| # | Grade | What was wrong | Verdict | Now |
|---|---|---|---|---|
| U1 | MINOR | T3's row could go red on a slow computer. It kept the browser's frames back with a stand-in put there too late: the movement library takes the browser's own function as it is loaded | CONFIRMED. With 0.7 seconds of waiting before the first look, the tick had lit | Both large test files put a gate before that function before anything is loaded, and the eight rows that look at a movement half way hold every frame while they look (`41c17e80d`) |
| U2 | MINOR | T1's row had the same risk | CONFIRMED | As U1. It waits 0.7 seconds with the frames held, and only then lets them go |
| U3 | MINOR | An older row, on the example's first days, went red in four of its runs | CONFIRMED on the code its finder had, `a62ccc8d1`. That copy was one commit older than I meant, and in the next one I had mended that row already | It uses the same gate now |
| U4 | NOTE | Two checks on Escape stand in rows whose names do not say so | CONFIRMED | The names say it |
| U5 | NOTE | One check covers a pattern with not one step to play, which the server does not send | CONFIRMED | **Left.** The code asks for it, so a test holds it |

The ten planted bugs that these eight rows answer for were planted once more on `41c17e80d`, and every one was caught. All 484 tests of the guide, as they are on `4a54e4676`, also pass on a Linux held to one processor: none takes longer than three seconds.

## 10. Planted bugs

Each was planted alone, in a copy of its own, and taken out by editing back. It counts as caught only when a test failed on what that test checks. One that only crashes a test or runs it out of time does not count.

**The first list, 173 bugs.** 79 of them belong to the report's own table of tests: section 8 of the build record has them row by row. The other 94:

| Planted bug | In | Caught by |
|---|---|---|
| The saved pick is asked before the record for ever | `guideModel.js` | guideModel, guideStart |
| A save that failed is forgotten | `GuideMeet.jsx` | guideStart |
| A save on its way is sent twice | `GuideMeet.jsx` | guideStart |
| A failed start is said over another thought | `GuidedWork.jsx` | guideStart |
| "Back" loses what was typed | `GuidedWork.jsx` | guideStart |
| The run that goes on is not drawn at the end | `GuidedWork.jsx` | guidePlans |
| The run is drawn at the end for everybody | `GuidedWork.jsx` | guidePlans |
| A lock the server named holds for ever | `guideModel.js` | guideModel, guideStart |
| "You follow it" for a plan that is stopped already | `GuidedPage.jsx` | guidePlans |
| Back from a plan that is stopped already, the guide's end stands | `GuidedPage.jsx` | guidePlans |
| A chart that comes takes the focus out of the card | `GuidedPage.jsx` | guidePlans |
| The pointer of a chart that comes late is not the next one | `guideModel.js` | guideModel, guidePlans |
| A pattern played on one plan hides "No pattern here" on another | `guideModel.js` | guideModel, guidePlans |
| On a phone the strip says neither the names nor the step | `GuideParts.jsx` | guideStart |
| A stock is named by its company's legal name | `guideModel.js` | guideModel, guidePlans |
| A plan whose row is not here yet is not counted | `guideModel.js` | guideModel |
| A word handed to the marks is written into the browser | `useGuideMarks.js` | commandCenterHub.mount.guard |
| The store is reached by another name | `useGuideMarks.js` | commandCenterHub.mount.guard |
| The player's copy has the thought on the first company only | `model.js` | model |
| The thought beside the plan is shown again after it was closed | `GuidedWork.jsx` | guidePlans |
| The thought beside the plan is shown for a run this visit did not see | `GuidedWork.jsx` | guidePlans |
| Another account finds the visit of the one before | `GuideScope.jsx` | guideStart, guidePlans |
| An answer that comes after the account changed is the new one's | `GuideScope.jsx` | guideStart |
| "You named it" for an agent without a name | `GuideMeet.jsx` | guideStart |
| "replaces your agent's traits" for an unchanged pick | `GuideMeet.jsx` | guideStart |
| "go back and open another one" with one plan | `GuidedPage.jsx` | guidePlans |
| "See them" for one plan | `GuideExample.jsx` | guidePlans |
| What a press costs, the wrong way round | `GuideThought.jsx` | guideStart |
| "Try again" in today's box loses the thought | `DirectionBox.jsx` | guideStart |
| The player's copy leaves the thought out | `model.js` | model |
| The sheet stands over another of the tab's sheets | `GuidedWork.jsx` | guidePlans |
| The pointers of a player who was asked for no note | `GuidedPage.jsx` | guidePlans |
| What was typed about one place shows at another | `guideModel.js` | guideStart |
| A thought about another place takes the place of the last one | `guideModel.js` | guideStart |
| A start that failed once the player had gone back is told to nobody | `GuidedWork.jsx` | guideStart |
| A start that failed is said over the same place's other thought | `GuidedWork.jsx` | guideStart |
| A direction goes along with the thought it was sent with, not as that reads now | `guideModel.js` | guideStart, guideModel |
| An old failure is said over the places after a run | `GuideScope.jsx` | guideStart |
| An emptied thought goes along as an empty one | `guideModel.js` | guideStart |
| The words outlast the run they led to | `guideModel.js` | guideStart |
| The thought stands open again after the run | `GuideScope.jsx` | guideStart |
| "not saved" is said over a pick the record holds by now | `GuideMeet.jsx` | guideStart |
| A saved pick stands beside the record as it was at the press | `GuideMeet.jsx` | guideStart |
| The server's lock stands beside the record as it was at the press | `GuideMeet.jsx` | guideStart |
| The pointer a press on Play answered stands again | `GuidedPage.jsx` | guidePlans |
| A walk that ended by a press on Play leaves no mark | `GuidedPage.jsx` | guidePlans |
| The mark is written while the pattern still plays | `GuidedPage.jsx` | guidePlans |
| The walk is over before the chart's own pointer came | `GuidedPage.jsx` | guidePlans |
| A card that goes with the focus in it leaves it on nothing | `GuidedPage.jsx` | guidePlans |
| One that was gone past is not said once its chart comes | `guideModel.js` | guideModel, guidePlans |
| "Open it" over a board the plan has left | `guideModel.js` | guideModel, guideStart |
| The strip is not told what the tab's read knew | `GuidedWork.jsx` | guideStart |
| The pointer on Follow counts plans that left the board | `GuidedPage.jsx` | guidePlans |
| Southern Company is called "Southern" | `guideModel.js` | guideModel, researchDirectory |
| A name loses its Group and Holding | `guideModel.js` | researchDirectory |
| A name keeps its kind of share | `guideModel.js` | researchDirectory |
| A run that ended while "You follow" stood is not drawn at the end | `GuidedPage.jsx` | guidePlans |
| The end asks for the run as it is by then | `GuidedPage.jsx` | guidePlans |
| Another browser's run takes the typed words with it | `GuideScope.jsx` | guideStart |
| A start that a run was in the way of is not answered | `GuidedWork.jsx` | guideStart |
| "You can start another" though both of today are used | `GuidedWork.jsx` | guideStart |
| The refusal comes into the page with its words, and is not heard | `GuidedWork.jsx` | guideStart |
| Today's box has the direction typed last under the line of the one that failed | `guideModel.js` | guideStart |
| Today's box has the direction typed first | `guideModel.js` | guideStart |
| Today's box is filled once, and not with every change | `GuidedWork.jsx` | guideStart |
| A direction the server has leaves its thought's screen open | `guideModel.js` | guideStart |
| A direction the server has takes what was typed about the other places with it | `guideModel.js` | guideStart |
| Another thought typed there since goes with the one that was sent | `guideModel.js` | guideModel |
| A run that is seen before its start is answered leaves the words | `GuideScope.jsx` | guideStart |
| Nobody hears that the server has the direction | `GuideScope.jsx` | guideStart |
| A lock that lands while the player is away takes the pick with it, unsaid | `GuideMeet.jsx` | guideStart |
| The Follow is asked for before the chart came | `GuidedPage.jsx` | guidePlans |
| An archetype with no pattern waits for a chart that says nothing | `GuidedPage.jsx` | guidePlans |
| A chart that comes takes the card from under the player | `GuidedPage.jsx` | guidePlans |
| The walk is over before the next plan's chart came | `GuidedPage.jsx` | guidePlans |
| The Follow they went on to goes while the chart loads | `guideModel.js` | guidePlans |
| A run begun after the Follow is not drawn at the end | `GuidedWork.jsx` | guidePlans |
| Two full stops after a name that has its own | `guideCopy.js` | guideCopy |
| A name keeps its "p.l.c." | `guideModel.js` | researchDirectory |
| A name keeps its "Rep 100" | `guideModel.js` | researchDirectory |
| A name ends in "&" | `guideModel.js` | researchDirectory |
| The direction typed last is the one of the place typed first | `guideModel.js` | guideStart, guideModel |
| A thought alone empties today's box | `guideModel.js` | guideModel, guideStart |
| A start that is settled goes on deciding today's box | `GuidedWork.jsx` | guideStart |
| A direction that is sent is not the one they worked on last | `GuidedWork.jsx` | guideStart |
| What was typed about another place is gone once the server has the one that was sent | `useHubPlans.js` | guideStart |
| Today's box has the sent words again as what is next | `guideModel.js` | guideStart, guideModel |
| The walk does not know which card stands | `GuidedPage.jsx` | guidePlans |
| Today's box is told nothing of what was typed in the guide | `GuidedWork.jsx` | guideStart |
| The day is sent after it has passed | `row.js` | shared-research.guideGroundwork.route, pageCheckDay, directionPlansService.startedFrom |
| A followed row says the day its research set, not the plan's own | `row.js` | shared-research.guideGroundwork.route |
| Left out of an invited player's list | `playerView.js` | shared-research.guideGroundwork.route, playerView |
| Today counts as passed | `row.js` | shared-research.guideGroundwork.route, pageCheckDay, row |
| The screen's reader does not read it | `directionPlansService.js` | directionPlansService.startedFrom |

**The second list, 70 bugs,** made for the last lens: that reader's own and eight of mine. 68 were caught. "Cannot happen": no player can get there. "Changes nothing": what the player sees and what is sent stay the same with it.

| In | Bugs | What was broken |
|---|---|---|
| `GuideThought.jsx` | 14 | Shift and Enter leaves the thought. Enter while a word is put together sends the direction. The direction has no limit. The direction can be changed while it is on its way. A second press while the start is out counts as a new one. "Try again" after a plain no. The line on the two directions also when the server's number is another. "Name the thing first" stays while they type. Own words have no limit. A tap does not bring the direction's three parts. Shift and Enter sends the direction. The figure beside the direction moves on under a sheet. The thought about a place has no limit. Enter while a word is put together leaves the thought |
| `GuidedWork.jsx` | 13 | What today's box will have is not kept in step on the thought's screen. The same on the places' screen. The small run's figure moves on under a sheet. "Back" from the direction skips the thought. "Skip the guide" stays at the end. The focus does not go back to "Play the example". The sheet leaves the focus nowhere. The focus is lost as the thought's screen goes. The focus is lost as the example goes by itself. The strip and the sheet do not wait for the last tick. A run that waits for its turn counts as one that stands still. "Play the example" stays while it plays. The direction's screen is not told of a sheet |
| `GuidedPage.jsx` | 12 | "Play the example" for a player whose guide is over. Any Follow brings the screen of the first one. Escape with no pointer there ends the pointers. Ticks that are still to light are not counted as something to show after the Follow. "Open the {stock} plan" leaves the guide's end standing. The Evidence tab is named also when it has no source. The heading after the Follow takes the focus on every return. The first pointer takes the focus from the page. After a pattern the next pointer does not take the focus. The day after the Follow is the page's own, not the board's newer one. The example over the page leaves the focus nowhere. The screen after the Follow is not told of a sheet |
| `GuideMeet.jsx` | 8 | "not saved" stands over another pick. The cards can be pressed while a pick is being saved. A change goes out before the week is known **(cannot happen)**. The note opens over another of the hub's tabs. Today's card while the agent's record is on its way. The line for a pattern under a game's lock without one. The research agent on Meet moves on under a sheet. The archetype on Meet moves on under a sheet |
| `guideModel.js` | 6 | With the League hidden Meet waits for ever. The sheet shows the run's last plan, not its first. Any error with a lock's word counts as a lock. The other plan can be the one just followed. "Next" always goes to the first pointer that is left. A pattern with not one step to play is pointed at |
| `GuidePlanSheet.jsx` | 4 | The plan's test keeps its own full stop on the sheet, so there are two. Own words are told "Tomorrow there is a new one in the feed.". The sheet's button always counts one plan. A tap does not bring the sheet's rows |
| `GuideExample.jsx` | 4 | The small run says "ready" before its last tick. The small run says "ready" over the server's own line **(changes nothing)**. A company that failed gets ticks in the small run. The small run's figure works though nobody does |
| `GuideParts.jsx` | 2 | The parts never come by themselves, only at a tap. A step that is done looks like the present one |
| `DirectionBox.jsx` | 2 | Today's box, emptied, keeps the thought. A picked offer keeps the thought |
| `PlansTab.jsx` | 1 | The strip is not brought into view at the end |
| `GuideScope.jsx` | 1 | A start that is still out is forgotten when a run is seen |
| `PlanChart.jsx` | 1 | On the example's chart the day of a step is empty |
| `guideExamples.js` | 1 | A new line of words inside the example's answers |
| `GuideFollowed.jsx` | 1 | The figure after the Follow moves on under a sheet |

**The third list, 11 bugs,** for the last three commits. All were caught.

| In | Bugs | What was broken |
|---|---|---|
| `guideModel.js` | 8 | One of the five names that keep their legal word loses it: News Corp, People Incorporated, TMC the metals company, Southern Company, Pool Corporation, each alone. A name of one word keeps its legal form. "Joint Stock Company" stays in front. An archetype is offered that has no pattern |
| `PerGameLoadoutScope.jsx` | 2 | The scope never says that the League is hidden, so Meet waits for an answer nobody asks for. The scope always says so, so Meet never waits |
| `families.js` (the server's) | 1 | The plan page's reader has no pattern for an archetype the guide offers |

**Which code each was planted on.** The app's code changed three times after the first list had run. The bugs in the files that a later commit had changed were planted again after it, and caught again: 62 of the first list (`d749e851b` had changed their files) on `4a54e4676`, and the 73 of both lists in `guideModel.js` and `GuideMeet.jsx` on `2b78c167e` or later. `4a54e4676` itself changed one line, the rule on names: the bugs about names, and all others of that file that need only its quick tests, 25 in all, were planted once more on it. Four more were planted again because their own test had changed.

## 11. Limits

- The screens and their movement were looked at in Edge on this PC, at 1440, 390 and 320 px. Not on a real phone, and not in Safari.
- Nothing was tried against the live server: the local page answers every read itself, with answers the server's own tests hold.
- The reviewers are one model family, as the builder is.
