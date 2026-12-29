# Review record: monitoring in tabs, the screens (sessions 1 and 2)

**Date:** 28 and 29 Dec 2026. **Branch:** `claude/monitoring-tabs-screens`, draft pull request 1257. **Reviewed:** the whole branch against main `35955c146`, 102 files, at `fee9e47ea`; then every mend and the two meeting points with Plain plan ideas, Part B, up to `9295a6a46`. The build record is `20261228_MONITORING_TABS_SCREENS_BUILD.md`; "the go" and "the prompt" are named there.

The go asks for this review: "fresh Sonnet 5.6 readers on a copy of the tree made with `git archive`, read-only, with at least these lenses", and `docs/BUILD_RULES.md` §2 asks that every finding goes to a reviewer who is told to refute it. The counts are made by scripts from two lists of the findings, one for the first round and one for the later ones.

## 1. Verdict

**Nothing in this review blocks the merge. Every point that was confirmed as MEDIUM is fixed, and none was confirmed as HIGH.**

| | |
|---|---|
| Rounds | Seven. The first read the whole branch, the other six the mends. The last mend was tried again by the reader who had found its fault, and it found nothing more |
| Points | 76: 46 in the first round, 30 in the later ones |
| Fixed | 56, among them all 11 MEDIUM ones |
| Left, with the reason | 13 (section 6, and "Left" in section 4's tables), none above LOW |
| Asked | 4, as questions to the plan thread |
| Refuted | 3 |
| HIGH | One was raised (MW1), and it is refuted: the server cannot send the state it needs |

## 2. How it was run

**The copies.** In the first round one `git archive` copy of `fee9e47ea` for each of the 20 readers and checkers, each in a folder of its own, without `scripts/experiments`, `docs/design` and most of `docs/audits`. The later rounds got copies of their own of the commit they read. Afterwards each copy was compared with its commit by hash in all changed files: all the same.

**What they got.** The go and the first go, the prompt, the correction, the founder's approved cards, session 1's stop report, the change as a diff, a file list, and a page of what the builder chose knowingly. They were told to change nothing, to run single test files or a small script in a scratch folder of their copy, and to open nothing outside it.

**The ten parts.** The eight lenses of the go and two more: state and the order of events, and whether what was asked for is built and nothing that was forbidden.

**The check.** Ten other fresh readers, one for each part. Each got the findings and one order: to refute them, with a case of its own that runs. A finding stands only where that failed. Where the checker's grade differs from the reader's, the checker's counts.

**What they did,** from their own transcripts, read by a script: 686 tool calls in the first round and 335 in the later ones, by 30 readers and checkers. Nobody used the `advisor` tool or started another agent, and no call opened anything under `scripts/experiments` or a file with secrets. All of them are Sonnet 5.6.

## 3. The first round's findings

A note is something that the reader named and did not raise as a finding; its checker was asked about it too.

**MW: every word against the lines files**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MW1 | HIGH | On a strained plan "What built up" can say "Nothing is going wrong." | REFUTED | none | The server cannot send it: a check that found news which bears on the idea sets the plan's state to holding (`api/_utils/planChecks/check.js`) |
| MW2 | LOW | "Why now" says a date where the card says a weekday | CONFIRMED | LOW | Fixed. The weekday within seven days. An older move keeps its date, because a weekday alone would name the wrong week |
| MW3 | LOW, unsure | "Then: its 20-session high, {price}." is on no card | CONFIRMED | LOW | Fixed. The approved line "Its 20-session high, {price}. {x}% above the last close." stands in every place of the list |
| MW4 | a note | The day of a coming first check leaves out "{agent} checks your plan." | CONFIRMED | none | Left. A fact, no fault: the title says it already ("{agent}'s first check") |
| MW5 | a note | The signature under this week's page says the agent's name before "still writing this week" | CONFIRMED IN PART | none to LOW | Left. It is the locked drawing's own form. Named to the founder |
| MW6 | a note | "High", "Report" and "Sector fund" are on no card | CONFIRMED | none to LOW | Left. They are the locked drawing's own labels in the small charts. Named to the founder |

**MN: null against none**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MN1 | MEDIUM | An older plan with no check inside the calendar's months takes the whole section down | CONFIRMED | MEDIUM | Fixed. "What built up" then shows its heading and no picture. There are no approved words for it |
| MN2 | LOW | A later check is called the first one when the older ones are before the calendar's months | CONFIRMED | LOW | Fixed. "First check" is said only when the follow itself is on the calendar |
| MN2b | the checker's own | For the same reason a check of a plan that may have been strained that day can say "Nothing is going wrong." | CONFIRMED | LOW to MEDIUM | Fixed. Without the follow on the calendar, an older check says only that it was a check |
| MN3 | LOW | A missing research level hides the whole slide "What built up" | CONFIRMED IN PART | none | Left. No rule is broken. The slide's picture stands on that level, and a test holds it on purpose |
| MN4 | LOW | When tonight's close cannot be read, the first night's known distances vanish from the table too | CONFIRMED | LOW | Fixed. They stay. Tonight's side of the table is empty, and the approved sentence under it says that tonight's numbers could not be read |
| MN5 | LOW, unsure | "It reports {day}." beside the agent also for a far, expected date of a company around the stock | CONFIRMED IN PART | LOW | A question. No approved words say "expected" in that place |

**MP: what a player may see**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MP1 | LOW | A past check still says "Nothing is going wrong." after the plan has ended | CONFIRMED IN PART | LOW at most | Left. It is dated history, and the last-words card allows it |
| MP2 | LOW | A code that this build does not know breaks the row (a newer server, an older open tab) | CONFIRMED | LOW | Fixed. An unknown kind of day is left out, an unknown state says "Not known this time", and an unknown level refuses the replay |
| MP3 | LOW, unsure | The research level that the panel shows is not in the player's copy | CONFIRMED IN PART | none | A question. Ruling 12 names three fields and not this one; the gap is older than this change |

**MD: days and today**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MD1 | MEDIUM | The picture of the plan's test says "Answer by {day}" for a day that has passed | CONFIRMED | MEDIUM | Fixed. The day alone stands there then. The sentence under it says "Its answer was due {day}." |
| MD2 | LOW | An open plan keeps yesterday's days when the player comes back on another day | CONFIRMED | LOW | Fixed. It is read again with the next read of the tab, once the market day is another one |
| MD2b | a note | "Today" on the Calendar is worked out when the list is drawn, so a page left open over midnight rings yesterday until it is drawn again | CONFIRMED | LOW, close to none | Left. It breaks no rule, and the hub's parts may hold no timer. The next read of the tab puts it right |
| MD3 | LOW | "No check was due this week." is left out after some gaps in which none was due | CONFIRMED IN PART | LOW, close to none | Left. The answer does not say which kind of gap it was. Nothing untrue is said |

**MR: the replay's numbers against the example**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MR1 | LOW | "Next hurdles" drops the 50-day average also when it is the next one above the price | CONFIRMED | LOW | Fixed. An average that is still ahead stays. The 20-session high gives way in its place |
| MR2 | LOW, unsure | After a stop break or a target hit that the price has turned back from, "Next hurdles" shows that level as not reached | CONFIRMED IN PART | LOW | A question. It says where the price is tonight. No two sentences there contradict each other |
| MR3 | a note | Every distance is a percent of the last close, also "above the plan's stop" | REFUTED | none | That is the handover's own rule |

**MK: keys and screen readers**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MK1 | MEDIUM | After an answer, coming back to the Plan tab takes the focus from the tab's name | CONFIRMED IN PART | MEDIUM | Fixed. What an answer did is said once. Another tab, another answer, and it is read on |
| MK2 | MEDIUM | After the replay was closed once, its button takes the focus on every return to the tab | CONFIRMED | MEDIUM | Fixed. It takes it once, on the way back from the replay |
| MK3 | LOW | "Try again" goes away under the focus, which falls to the top of the page | CONFIRMED | LOW | Fixed. The focus goes to the row, or to the replay's way back |
| MK4 | LOW | The slides' frame can have the focus and show no ring | CONFIRMED | LOW | Fixed. The ring is drawn inside it |
| MK5 | LOW | Two badges, and the marks of "What built up", have names that do not tell them apart | CONFIRMED IN PART | LOW | Fixed. A badge is described by its part, a mark by its day and its state |
| MK6 | LOW | The price chart's days can be asked by mouse and tap only | CONFIRMED IN PART | LOW | Left. No page asks for keys there, and the chart says its span and its last day in words |
| MK7 | LOW | Phone targets under 44 px that no page names | CONFIRMED IN PART | LOW | Fixed. Words, views, round buttons, dots and the calendar's switches take a press past their edge. What stays small is named in section 6 |
| MK8 | the checker's own | A replay that is loading, refused or failed takes the focus again on every return to the tab | CONFIRMED | LOW | Fixed. With MK2 |

**MO: every door that used to lead to Ideas or to the Following half of Plans**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MO-1 | MEDIUM | A followed plan's page left open takes over the Plans section | CONFIRMED IN PART | MEDIUM | Fixed. It closes as the player comes to Monitoring. The other ways out of it are main's and stay |
| MO-2 | LOW | Back from a plan that has left the list opens nothing, and nothing opens by itself afterwards | CONFIRMED IN PART | LOW | Fixed. A plan that is no more in the list is open no more (the same cause as MS6) |
| MO-3 | LOW, unsure | "Back to plans" on a followed plan's page leads to Monitoring | CONFIRMED | none | A question. The go asks for the way. No approved words say "Back to Monitoring" |
| MO-4 | the checker's own | Right after the first Follow, Monitoring says "You are not following any plans yet." | CONFIRMED | MEDIUM | Fixed. It says that plans are loading until the list has the new one |

**MF: the app with the form switch off, against main**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MF1 | MEDIUM | With the switch off the stylesheet has one rule that main's has not | CONFIRMED | MEDIUM | Fixed. The style's value is written in two parts now, and a new check in `portfolioHub.flagOffBundle.test.js` goes red on the next one |
| MF2 | MEDIUM | A book owner's short rows can keep the phone's form on a desktop (the same as MS1) | CONFIRMED | MEDIUM | Fixed. With MS1 |

**MS: state, order of events, React's rules**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MS1 | MEDIUM | The short rows are never measured when the plans are read after the Overview was drawn | CONFIRMED | MEDIUM | Fixed. The list is a part of its own, drawn once there are rows, and measures itself then |
| MS2 | MEDIUM | After "This update is no longer here." none of the three answers can be read | CONFIRMED | LOW | Fixed. A press on an answer reads on, and that line goes |
| MS3a | MEDIUM | Coming back to the Plan tab brings back an answer's line that the player had read on from | CONFIRMED | MEDIUM | Fixed. With MK1 |
| MS3b | MEDIUM | The replay's button takes the focus again (the same as MK2) | CONFIRMED | LOW | Fixed. With MK2 |
| MS4 | LOW | A quiet read that was asked before an answer lands after it and takes the answer away | CONFIRMED | LOW | Fixed. Such a read changes nothing any more |
| MS5 | LOW | The Calendar can show one month while the names belong to another | CONFIRMED | LOW | Fixed. A tab holds the slide it was opened on, and the frame follows a slide that has another place now |
| MS6 | LOW | No plan opens on arrival when the open one has left the list | CONFIRMED | LOW | Fixed. With MO-2 |

**MC: is what was asked for built, and nothing that was forbidden**

| Id | Reader's grade | What was found | Checked | Grade after the check | What was done |
|---|---|---|---|---|---|
| MC1 | LOW | Several names at the Calendar's foot are not cut on a phone | CONFIRMED | LOW | Fixed. They are cut with "…", as the card says; the sentence after them stays whole. One name alone is never cut |
| MC2 | LOW | With only an ended plan's row left, the pilot's Overview has no "Open Plans" | CONFIRMED | LOW | Fixed. It stands under that row while nothing is followed |
| MC3 | LOW, unsure | Words joined by a hyphen call no picture | REFUTED | none | The approved page splits words the same way |

## 4. The later rounds: the mends, read again

A mend is new code, so it was read again by a fresh reader, until a round found nothing. That was right: seven times a mend made a new, smaller fault. No round after the first found anything HIGH.

| Round | What was read | By | Points | Made by the mend before it |
|---|---|---|---|---|
| 2 | Every mend of round 1, and the two meeting points with Part B, at `41b71e67b` | Three readers, two checkers | 14 | FS1 |
| 3 | The mends of round 2, at `0224909bc` | One reader | 4 | GS1 |
| 4 | The mends of round 3, at `7aebaaeef` | One reader | 4 | HS2 |
| 5 | The mend of round 4, at `b7b743848` | One reader | 1 | IS1 |
| 6 | The mend of round 5, at `988af90f8` | One reader | 2 | JS1, JS2 |
| 7 | What the last measuring found, and the last additions, at `11208fb19`; then their mends, at `69114ee46` and `9295a6a46` | One reader, three times | 5 | KS1, KS2 |

**How each point was checked.** In round 2 two other fresh readers were told to refute the findings. From round 3 on, the reader ran each case before writing it down, and I ran it again: a point that is mended has a test that goes red without the mend. GS1 and GS3 were checked by reading the code.

### Round 2: every mend of the first round, and the two meeting points with Part B

| Id | Reader's grade | What was found | Grade after the check | Made by | What was done |
|---|---|---|---|---|---|
| FS1 | MEDIUM | An answer that comes while the player is on another tab, on another slide or in the replay goes unseen | MEDIUM | the mend before it | Fixed. Its line waits on the slide of the check until the player has seen it there and reads on |
| FS2 | MEDIUM | Right after a Follow the pilot's Overview says "You are not following any plans yet." until the list is read again | LOW | main | Fixed. The list that is held, and each read that was on its way, are marked as older than the follow |
| FS3 | the checker's own | The same in Monitoring when the plan's page is left before the answer to Follow came | LOW | this branch | Fixed. With FS2 |
| FS-note | a note | After a replay is closed the focus goes to the line of a new answer | none | this branch | Left. No fault: that line is what came last |
| FM1 | LOW | Agent Notes says "Nothing this week." of a week whose only entry has a code this build does not know | LOW | this branch | Fixed. Such an entry says nothing, and the week is not called quiet |
| FM2 | LOW | A source whose codes this build does not know has a title of a dot alone | LOW | this branch | Fixed. It has no title then |
| FB1 | LOW | One test asks for an attribute under its old name, so it could not fail | LOW | this branch | Fixed. It asks for today's name |
| CF2-1 | the checker's own | "No check was due this week." of a week with a day of an unknown kind | LOW | this branch | Fixed. It is not said then |
| CF2-2 | the checker's own | "Report dates further ahead are not read yet." for a reason this build does not know, in two places | LOW | this branch | Fixed. Nothing is said for such a reason. The rule was written twice and is one now |
| CF2-3 | the checker's own | "Was this useful?" with neither an answer nor buttons, when the stored mark is unknown | LOW | this branch | Fixed. It is not asked then |
| CF2-4 | the checker's own | A month whose only day is of an unknown kind is called quiet | LOW, close to none | this branch | Fixed. It is not called so |
| CF2-5 | the checker's own | An unknown reason of the pattern's wait, an unknown request and an unknown week leave their places empty | none | this branch | Left. Nothing untrue is said |
| M1 | the builder's own | On small phones the press area of one of the Calendar's switches reaches over the line above it | LOW | this branch | Fixed. It reaches no further than its own row. Found by a hit test in a browser |
| M2 | the builder's own | On small phones the month's height moves when a kind of day is switched off | LOW | this branch | Fixed. The row keeps the height of its fullest day. Found by measuring in a browser |

The readers also confirmed that the addition's points 1 to 4 are met, and that every mend of the first round holds the fault it names.

**A check of the whole class.** FM1 and FM2 have one cause: a code this build does not know, sent by a newer server to an older open page. So I put an unknown code in the place of each of the 232 codes the server's answers hold, one at a time, and compared the words on the screen. After the mends nothing untrue is said for any of them, and nothing breaks.

### Round 3: the mends of round 2

| Id | Reader's grade | What was found | Grade after the check | Made by | What was done |
|---|---|---|---|---|---|
| GS1 | LOW | After another section and back, a line that was read stands on the slide of the check once more | LOW | the mend before it | Left. It is true, and one press goes on from it. The other way round an answer nobody saw would be lost |
| GS2 | LOW | The hub was closed while Follow was out: the next hub says "You are not following any plans yet." until its own read is in | LOW | main | Fixed. The kept list is marked also then. Left: a hub opened again before Follow answered, which is rare and as on main |
| GS3 | LOW | "Following 0 of 5" right after a Follow, for a player whose only row is an ended plan | LOW | main | Left. The count is the server's, one read behind, as on main |
| GS4 | LOW | The line of a refusal ("This plan changed since you opened it.") is taken away by a second read of the plan | LOW | this branch | Fixed. First by holding that read back, and since the fourth round by letting it keep the line |

The reader undid 17 pieces of these mends one at a time, and each time a test went red.

### Round 4: the mends of round 3

| Id | Reader's grade | What was found | Grade after the check | Made by | What was done |
|---|---|---|---|---|---|
| HS1 | LOW | The same, when the refusal's own read had failed first | LOW | this branch | Fixed. Each read that is asked for after such a refusal keeps its line until the plan has been read |
| HS2 | LOW | The read that was held back is not made up for when the first one comes to nothing: the row stays on the old plan | LOW | the mend before it | Fixed. No read is held back any more |
| M3 | the builder's own | Two reads of the plan are out at once and the older one lands last: the row goes back to the older plan | LOW | this branch | Fixed. An older revision never takes a newer one's place. Found by the random orders |
| M4 | the builder's own | A list that lands while a row is being opened, or while a press is out, is not compared with that row afterwards | LOW, close to none | this branch | Left. It takes a nightly check inside that second. The next read of the list compares it |

**The random orders.** Three points in a row were about the order in which answers and reads come in. So I stopped thinking up orders and had a script make them: a press, a nightly check, coming back to the app, reading on, closing and opening a row, a second plan, each request's answer in any order or cut off, with a few rules checked after every step. 80,000 orders for each version of the hook:

| Version of the hook | Times a rule was broken |
|---|---|
| Before round 3 | 3,591 |
| After round 3's mend | 396 |
| After round 4's mend | 0 |

### Round 5: the mend of round 4

| Id | Reader's grade | What was found | Grade after the check | Made by | What was done |
|---|---|---|---|---|---|
| IS1 | LOW | The refusal's own read failed and the player comes back on a later day: its line still stands beside the new panel | LOW | the mend before it | Fixed. The line is kept only by a read that is asked for on the day of the refusal |

This reader wrote a wider test of its own: also a new market day, marks, "Check again", a check that ends the plan, another player signing in, and server errors. It found IS1 with it. The mend it proposed, to keep the line by the day the panel was read, lost the line again in the likeliest case: the row left open over night and a press in the morning (16 times in 15,309 orders). The mend that was made is by the day of the refusal: no rule broken in 15,582 orders of that same test.

### Round 6: the mend of round 5

| Id | Reader's grade | What was found | Grade after the check | Made by | What was done |
|---|---|---|---|---|---|
| JS1 | LOW | Two reads of the plan are out at once and the second brings what stands already: it shuts a replay that the player opened in between | LOW | the mend before it | Fixed. A read that another one has passed counts only when it brings something newer |
| JS2 | LOW, very rare | The same with a read that was asked for the day before: the days are counted from yesterday until the next read | LOW, close to none | the mend before it | Fixed. With JS1: the same plan counts as newer only when it was read on a later day |

The reader also said what the random orders lacked: a replay whose answer comes late, and two rules. A read that brings nothing newer takes no replay away, and the days never go back. With these, and with a start in the middle of a refusal, the script finds both points by itself: a rule broken 38 times in 16,203 orders on the version before, and never in 45,306 after the mend. The mend is one rule in place of round 4's: a read that another one has passed counts only when it brings a newer revision, or the same one read on a later market day.

The same reader then tried to break that rule. Both cases were gone, and it found nothing more: not by hand, and not in 12,352 further orders with one more rule of its own (at the end the days are counted from today). So the reading of these mends ended there.

### Round 7: what the last measuring found, and the last additions

| Id | Reader's grade | What was found | Grade after the check | Made by | What was done |
|---|---|---|---|---|---|
| M5 | the builder's own | On a phone the price marks of checks a day or two apart lie over each other: a press on the middle of one can choose another | LOW | this branch | Fixed. A press means the mark it is nearest to. Found by real clicks on every mark |
| KS1 | LOW | A press between two price marks can still choose the one farther from the finger: the nearest was measured in the drawing's own units, and on a phone the chart stands up to twice as high | LOW | the mend before it | Fixed. It is measured on the screen |
| M6 | the builder's own | At 320 px, in Inter only, the room at the ends of the longest slide name lies over the two arrows beside it and takes their press | LOW | this branch | Fixed. On the smallest phones the open name has no such room. Found by the sweep in the second font |
| M7 | the builder's own | A press on the price chart that comes right after a move of the mouse is dropped when it means the day that stood there before | LOW, close to none | this branch | Fixed. It is held against what was picked last, drawn yet or not. Found by real clicks |
| KS2 | LOW | A press on the newest day holds that day: when the next day's price comes while the slide is open, the line stays behind | LOW | the mend before it | Fixed. The newest day is no pick, so the line goes on with the days to come |

Before the end I measured the finished code once more: a second sweep in Inter, and real clicks on every price mark. That brought mends of my own, so a fresh reader read them, together with the test rows written since round 6 and main's newest change (the offered directions, pull request 1263), which meets this branch in one file. It found KS1 in the mend of the price marks and nothing in the rest. The same reader then tried each mend again. The second time it found KS2. The third time it found nothing, in 14 orders of a press, a move of the mouse and a day that comes, and the reading ended there.

In the browser I clicked 4,080 times all round the marks, at six widths in both fonts. Six clicks chose a mark up to 1.3 px farther than the nearest, which is the rounding of a mouse's place, and all others the nearest. With the distance in the drawing's own units again it was 50 of 952, up to 4.8 px farther.

## 5. Planted bugs

Two lists, 416 bugs: 114 of session 1 and 302 of session 2, one for each rule that a test is said to hold. A script puts one bug into the module as it is loaded, so the working tree is not touched, runs the tests named for it, and says which went red. A run with nothing planted goes first, so that a red test is the bug's doing. On the final code every bug was planted once more: all 416 are seen, and with nothing planted all 3,536 tests of those files pass.

An earlier run over the whole of session 2's list found five that were not seen. Four were rules that no test held any more, three of them since a later mend, and one bug ran against the wrong test file. None was a fault of the app. `3e6ac0214` holds the four rows for them, and `a07bb568d` one for the sixth round's mend. The bugs of round 7's mends came last: ten, for the price marks, the press on the chart, the newest day and the longest name.

## 6. What is left, and why

| Id | What stays | Why |
|---|---|---|
| MW4 | The day of a coming first check says its title and what it reads, and not the card's "{agent} checks your plan." | The title says it already |
| MW5, MW6 | The signature with the agent's name; the labels "High", "Report" and "Sector fund" | They are the locked drawing's own words, on no card. The founder sees them on the local page |
| MN3 | Without a stored research level "What built up" says "Not known this time" | Its picture stands on that level |
| MP1 | A past check's own line after the plan has ended | It is dated history, and the card allows it |
| MD2b | A page left open over midnight rings yesterday as today until the tab is read again | The hub's parts may hold no timer |
| MD3 | After some gaps "No check was due this week." is left out | The answer does not say which kind of gap it was |
| MK6 | The price chart's single days by mouse and tap only | No page asks for keys. The chart says its span and its last day in words |
| MK7, in part | On a phone a calendar day is about 45 by 29 px, its switch between two things about 38 px high, and on phones of 320 and 360 px the dots about 36 and the open slide's name 18 px. The price marks of checks a day or two apart stand 6 to 14 px apart, less than a finger's width | A month has six weeks on one slide. A press on the open slide's name leads nowhere new. A press means the nearest mark, and the line under the chart says its day |

The five points that the later rounds left (FS-note, CF2-5, GS1, GS3, M4) have their reason in section 4.

**Four questions for the plan thread** (MN5, MP3, MR2, MO-3) are in the stop report. Nothing was built for them.

## 7. The limits of this review

- No reader looked at the app in a browser: they may not start one. Sizes and pictures were measured and looked at by the builder (build record, section 7).
- No real screen reader, no phone, no Safari and no Firefox.
- The readers saw no main build. That comparison is the builder's (build record, section 7).
- jsdom lets a hidden part take the focus and a browser does not. Three findings on the focus (MK1, MK2, MK8) rest on an emulation of the browser's rule, and so do the tests that hold their fixes.
