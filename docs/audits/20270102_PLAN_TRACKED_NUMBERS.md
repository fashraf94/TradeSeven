# Review record: the tracked numbers of a followed plan ("Feel alive", part B, page 1)

**Date:** Saturday, January 2, 2027, 3:30 AM CT. **Branch:** `claude/plan-tracked-numbers`. **Read:** `0bc13ae47e32fb1e6df766a26a96a9925a4e909e`, the whole change against main `08d1abf8460a520d74ade28fda8783c0917f865b`: 27 files, 3,971 lines added and 22 removed. **The switch:** `PLAN_TRACKED_NUMBERS_ENABLED`, off.

## Verdict

| Question | Answer |
|---|---|
| Can a player meet any of this today? | No. The switch is off: nothing runs, nothing is read, nothing is sent. No screen draws the piece. |
| Major findings | None, of 58 |
| Findings that stand | 56 confirmed by a refuter (some only in part), 2 refuted as written with a smaller half of each standing |
| Did the numbers themselves come out wrong anywhere? | In one case: an addition whose stored ending never came was walked on as if still held, and gave a result. Mended: no result from its sale day on, with the reason |
| What was done | One round of mends, as the page allows. No reader has read the mends; rows and planted faults hold them |
| Planted faults | 95 planted one at a time in the real files of the final code, 95 seen by a row, each undone |
| What waits on the plan thread | Eleven items, listed at the end. Two of them could change what is built: the door the cases are read through, and a state id the page's list does not have |
| The Linux tail | The lint gate, `vite build` and the full suite run once on this commit, after it is made. Their results are in the pull request and the stop report, not here |

## In plain words

Four fresh readers read the finished build, each for one kind of fault. Four others then tried to prove them wrong, each with a try-out of its own. What they found:

- **An ending that never arrives.** When the pattern scan leaves a held case without an ending (it refuses the case night after night, which only an operator's mistake can cause), the plan's line kept all 100 in past the tenth session and still gave a number, with a sale "ahead" dated in the past. Two readers found it on their own, and a refuter made it happen through the scan's own nightly job. Now the line has no result from the case's sale day on, and says why.
- **After a break.** Once a split or a missing price stops the plan's line, the piece no longer lists a sale "ahead" whose day has come, and a pattern that would have added afterwards says that the line had stopped.
- **The end of the plan.** A "Follow until" day on a weekend cut entries off a day late for a few hours. An entry check made at an open after the plan's end could still name itself as the reason. Both follow the letter now: later case events are ignored.
- **The read.** The prices were read beside the nights. A night that finished between the two reads showed, for that one read, a price as missing that was only late. The nights are read first now. The tracked numbers' own work could also come off the pattern state's deadline when both switches are on: the pattern's reads begin first now.
- **Pilot players.** With the switch on, every tracked read ran for an invited player and was then cut away by their view. No read is made for them now. Page 2 has to undo that line when it names the piece in their view.
- **The guard of the new folder** could not see some forms of a clock, of rounding, of a write and of a cache. It sees them now, and each form is planted in its own rows.
- **The tests were the weakest part.** Of 72 faults the fourth reader planted, 18 were seen by no row. In every one the code was right. The rows are there now, one for each.

Nothing was found in what the switch-off guarantee rests on: with the switch off the route's answers are the same bytes as main's, and what the route newly loads reads no store, clock, key or network when it is loaded.

## How it was done

- **Four fresh readers**, Claude Fable 5.2, each through one lens, each on a copy of its own of the whole repository at the commit under review: a `git archive` with LF files, 7,553 files, without `scripts/experiments`. They read and tried things out in their copy and handed back text. None wrote outside its copy.
- **The reader who changes code came last**, on a copy of its own: what the tests would miss.
- **Four other readers tried to refute the findings**, on fresh copies, one set of findings each, with a concrete try-out for every finding. Only what they could not knock down stands.
- **One round of mends**, then stop, as the page says. The mends were drafted as each set of verdicts came in and changed where a refuter ruled against a draft (reader 4's F8).
- **No model call by any helper.** Counted from each helper's own transcript: the `advisor` tool 0 times in all eight, no subagent started, no git command.

| Lens | Read |
|---|---|
| 1, Astra's rules | The model against Astra's twelve answers and the four defaults. An oracle of its own, written from Astra's text and not from the model, run over 29,100 made-up worlds: 7 differences, all of one kind (its F4). Ten faults planted in the oracle each showed. Input shapes the read can and cannot hand over |
| 2, the read and the wiring | What is read, how often and in what order, measured; every stored field the new code reads and the line that writes it; the deadline; the tab and the route with the switch off and on; what the nine newly loaded files do when they are loaded; who is sent the piece |
| 3, what must not move, the guards, what is sent | The changed files against the frozen folders and files: none touched, and no new importer of the three frozen folders; every changed guard line, sorted by the page's allowed kind; what the folder's own guard can and cannot see; every field of the piece and its size |
| 4, the tests, by mutation | 72 faults planted one at a time in its own copy: 54 seen, 18 not seen (1 the same program, 4 the same today or not reachable, 13 real gaps). Titles against what the rows check |

## The findings

The grade is the reader's own. "Verdict" is the refuter's, with the refuter's grade where it differs.

**58 findings.** By the readers' own grades: no major, 25 small, 33 notes. The refuters confirmed 56, several only in part, and refuted 2 as written (3-F6 and 3-F7; a smaller half of each stands). By the refuters' grades: no major, 23 small, 35 notes. Reader 4's F16 is counted once, as a note; its refuter graded three of its seven parts small. These counts come from a script over the eight saved reports, not from memory.

### Reader 1: Astra's rules

| Id | Grade | What it says | Verdict | What was done |
|---|---|---|---|---|
| 1-F1 | small | A followed case with no stored ending, past its own sale day on a finished night, is walked on as if held: a result, a full position, a sale "ahead" dated in the past | CONFIRMED | Mended: from that day the plan's line has no result, with the reason `addition_ending_not_in`; the stock's and the fund's lines stay whole; an ended plan is not called ended while the ending is out |
| 1-F2 | small | After the plan's line meets a break, the state and the events are those of the moment before: a sale "ahead" with a past day; patterns that came later say nothing | CONFIRMED. The state half is not settled by the letter | Mended: no sale is listed or named once the stored case is over or its day has come; a later pattern that would have added says `plan_line_stopped`. The state stays "full position": the page's fifteen ids have none for this. For the plan thread |
| 1-F3 | small | A pattern found before the follow's New York day is dropped with no reason id | CONFIRMED in part, note: the letter does not ask for that id, and page 2 can tell from two fields that are sent | Nothing. For the plan thread |
| 1-F4 | note | "Ended before any open" is answered before midnight of the "Follow until" day, while the piece names no end yet | CONFIRMED | Nothing: the fill-in the reader proposed can still change before midnight. Written down |
| 1-F5 | note | Before the "Follow until" day has ended, a case whose entry comes after it is "entry check pending"; after midnight it is "after the end" | CONFIRMED, small: a "Follow until" day on a Saturday or Sunday reaches it | Mended: an entry after the "Follow until" day is after the end at once |
| 1-F6 | note | For a plan that began from a setup the ids speak of a starter it does not have | CONFIRMED | Nothing. No plan is stored with a setup today; part C |
| 1-F7 | note | A plan with no pattern family that is strained says "not adding while strained" | CONFIRMED | Mended: a plan with no family says so first |
| 1-F8 | note | Four input shapes make the model throw or give numbers that are not finite. None can come through the read | CONFIRMED as an observation | Nothing |
| 1-F9 | note | Where two reasons are true one id is sent, and the order is the code's | CONFIRMED; small for the second pair: an entry check at an open after the plan's end named itself | Mended: after the end comes first ("Later case events are ignored"), and the order is written in one place |
| 1-F10 | note | An `ended` whose time cannot be read is taken as no end | CONFIRMED | Nothing. The plans' own code never stores one |
| 1-F11 | note | A comment names a function that does not exist | CONFIRMED | The comment names the two that do |
| 1-F12 | note | Two health records at the same moment are decided by the order they come in | CONFIRMED | Nothing: each check writes one record a plan and a night |
| 1-F13 | note | The model takes every case it is handed; "the plan's stock and family" is held by the read | CONFIRMED as an observation | Nothing |
| 1-F14 | note | The pure files import the folder's one door, so loading the model loads the database packages | CONFIRMED as an observation | Nothing. The model does no database work; said here |

### Reader 2: the read and the wiring

| Id | Grade | What it says | Verdict | What was done |
|---|---|---|---|---|
| 2-F1 | small | The same as 1-F1, with its cause: a case the scan refuses night after night stays without an ending, and the nights still finish | CONFIRMED, rebuilt through the scan's own nightly job: "the weightiest of the twelve" | Mended with 1-F1. Before its sale day a refused case still looks like a held one: a limit |
| 2-F2 | small | The same as 1-F2: the state and the event of the moment before the break | CONFIRMED. The event half stands on the letter; the state half the letter does not settle | Mended with 1-F2 |
| 2-F3 | small | A header and a title say a document plans share is read once. The family's state is read once for every plan, and a symbol's year twice when two plans' spans begin in different years | CONFIRMED | The header and the title say what is shared and what is not. The reads are not re-keyed: it costs documents, never a wrong number |
| 2-F4 | small | Two test texts say more than their rows do | CONFIRMED for the first, half of the second | Both reworded |
| 2-F5 | note | Prices and nights are read side by side: a night that lands between them shows a late price as missing for that one read | CONFIRMED | Mended: the nights first, then the prices. Rows land a night before every read in turn |
| 2-F6 | note | Part of each plan's read runs before its first wait, so no deadline can cut it; with both switches on, the pattern's timer started after it | CONFIRMED, small | Mended: the pattern's reads begin first, and the latest night is worked out once for a tab. What stays: the first walk of the calendar in a fresh process, about 45 ms, once |
| 2-F7 | note | A list kept between requests holds the calendar's answers for a day | CONFIRMED. As a break of "No cache" it falls: it holds calendar days, nothing read | The reader's header says which file keeps it |
| 2-F8 | note | At most ten rows are read. A player with more followed and lately ended plans has rows with no piece | CONFIRMED | Nothing. For the plan thread |
| 2-F9 | note | With the switch on, a pilot player's tab makes every tracked read and the piece is then cut by their view | CONFIRMED. "It must be settled before the switch goes on" | Mended: no read for an invited player. Page 2 undoes the line when their view names the piece. For the plan thread |
| 2-F10 | note | A market day whose night is never called complete stops every line that crosses it, for good | CONFIRMED. The letter is kept | Nothing |
| 2-F11 | note | From 2028 on the calendar does not hold today, and the read answers "waiting for the first open" for a plan long past it | CONFIRMED | Mended: not tracked, with the reason `calendar_missing`, and no read |
| 2-F12 | note | A plan that began from a setup has no starter and is still called "starter only" | CONFIRMED | Nothing; as 1-F6 |

### Reader 3: what must not move, the guards, what is sent

| Id | Grade | What it says | Verdict | What was done |
|---|---|---|---|---|
| 3-F1 | note | The cases are reached through a NEW function in the picture's reader, which runs without the picture's switch and hands the scan's door the raw database. Two of the guard lines made for it are call shapes, and one pins a new name: not word for word "the name of an existing export" | CONFIRMED. "It needs the plan thread's word" | Nothing, so that no guard is touched twice. For the plan thread, first in the list |
| 3-F2 | small | Three places in the picture's folder still say it is off and reached one way | CONFIRMED | The two product comments say what is true. The guard's own header and title are left: rewording them is not of the allowed kind. For the plan thread |
| 3-F3 | small | The update panel's guard: one title was reworded, its header and two other lines still say one way in | CONFIRMED | Left, for the same reason. For the plan thread |
| 3-F4 | small | The folder's "no clock" rows cannot fail for three forms of a clock | CONFIRMED | Mended, with each form planted |
| 3-F5 | small | The "no rounding" row cannot fail for five forms of rounding | CONFIRMED | Mended, with each form planted; and a row of the folder's own holds the deepest fall and the split to nine places |
| 3-F6 | small | A write in the reader slips every row when it follows a call and the handle has another name | REFUTED as written (its example was caught); the half that stands, small: a write that is fired and swallowed | Mended: the reader may not call the database at all, may hand it only to named doors, and names no write; twenty planted lines |
| 3-F7 | small | "It keeps nothing between two requests" sees only one file's top-level declarations | REFUTED as small; the half that stands, a note | Mended: every file of the folder, a function's own fields and the global object; the calendar's one list is named |
| 3-F8 | small | A title says "a count or a sum across them"; the row cannot see a sum | CONFIRMED, "the lightest of them" | The title says what the row sees |
| 3-F9 | note | The calendar's list is kept across requests while the reader's header says nothing is kept | CONFIRMED | As 2-F7 |
| 3-F10 | note | The folder's guard walks `api` and `src` only | CONFIRMED | Nothing. A limit |
| 3-F11 | note | The piece copies stored values with no list of what they may be | CONFIRMED | Nothing. The scan's own code and the plans' store hold them |
| 3-F12 | note | The list of patterns has no cap, and the rule stamp was over half of its bytes | CONFIRMED | The rule stamp is off the patterns (the additions' events keep it, as the page asks). No cap: for the plan thread |
| 3-F13 | note | For a plan whose end comes from its company's next report the piece sends that day, labelled `next_report` | CONFIRMED | Nothing. Part A's row already says it in words. For the plan thread |
| 3-F14 | note | Two new imports of `src` from `api` have their guard in effect but no comment saying so | CONFIRMED | The two comments are there |
| 3-F15 | note | The flag-pin guard names this record, which was not in the tree | CONFIRMED | This file |

### Reader 4: the tests, by mutation

| Id | Grade | What it says | Verdict | What was done |
|---|---|---|---|---|
| 4-F1 | small | The helper `near` passes when a line has no result and 0 is wanted | CONFIRMED | Mended in all four files: a number first, then that number |
| 4-F2 | small | No row puts a break on the last open's own day | CONFIRMED; reachable through stored documents | Rows added, for the stock and for the fund alone |
| 4-F3 | small | "An ending by code uses the recorded end time" cannot tell that time from the close day | CONFIRMED | Row added: a check that ran after the next open |
| 4-F4 | small | No row tells the follow's New York day from its UTC day | CONFIRMED | Row added: a follow at nine in the evening |
| 4-F5 | small | No row has two entry checks that did not pass | CONFIRMED | Row added: the state names the later |
| 4-F6 | small | "No result from that day" never looks at the day the case broke | CONFIRMED; on stored data the fault changes a reason id, not a number | Row added |
| 4-F7 | small | No row has a held addition whose sale day is on or after the plan's last open | CONFIRMED; the row for "on the last open" pins the builder's choice | Three rows: the plan's last open before, on and after the sale day |
| 4-F8 | small | The state carries the case's sale day when the plan's own last open comes first; the events leave it out | The fact CONFIRMED, the "wrong" REFUTED, note: the page asks for the full position "with its scheduled sale day", and the day is the stored case's, "never counted again here" | The state sends the stored day, as at the read commit; only the event is left out. A first draft of the mend took the day out of the state and was undone on this verdict. For the plan thread |
| 4-F9 | small | "A pattern found after the end is not listed" has no row at the boundary | CONFIRMED | Rows added: a stop during the session, and one after the close |
| 4-F10 | small | The rows compare ids with the model's own constants, so two ids can change places on the wire | CONFIRMED; three state ids were pinned as written, not four | Every id and the version are pinned as written |
| 4-F11 | small | No row holds that the read hands an empty health history while the check's switch is off | CONFIRMED, note: no stored plan is strained yet | Row added: a plan strained today still adds |
| 4-F12 | note | "A deadline of its own" cannot tell it from the pattern's: both are 1,500 ms | CONFIRMED | Row added: what the waiting is handed |
| 4-F13 | note | No row hands a price of 0 or less | CONFIRMED | Row added |
| 4-F14 | note | No row holds that every trade asks what it costs | CONFIRMED | A file of rows with the cost set to 0.1 |
| 4-F15 | note | Prices handed past the last open: the state is not looked at | CONFIRMED | Row added |
| 4-F16 | note | Seven titles and rows that say more than they check | CONFIRMED, all seven; three of them small | "Keeps its stop and its ten sessions" is two rows now; the row that could not fail is gone; the split and the fall are checked from hand-worked numbers; a player's stop and the first open's own night have rows in the folder; the route test stores a player's stop as the app does. Two are written down: no stored data reaches the reason `addition_held`, and the row "every id was reached" leans on the rows above it |
| 4-F17 | note | A row that walks `api` and `src` had the default five-second limit | CONFIRMED; "not proof against load" | 30 seconds for the three rows that walk. The folder's own slowest row read the imports of every file: 12 seconds on Linux, past 30 on a loaded PC. It reads only the files that name the folder now: under half a second |

## Planted faults

**95 faults were written into the real files of the final code, one at a time; each was seen by a row, and each file was put back byte for byte (checked by hash).** They went into 10 product files. The five the page names are P01 to P06 (a line ended a day late is two: after a stop, and after the "Follow until" day). P44 onward were added in the mend round: one for each mend, and one for each row the readers asked for.

"Rows red" is how many rows of the files run for that fault went red, of how many ran. The last column is the file of the first row that went red.

| Id | The fault | Planted in | Rows red | Seen first by |
|---|---|---|---|---|
| P01 | an entry on the follow's own open: a Friday signal adds to a Monday-morning follow | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P02 | a sale of the starter on the pattern's stop | `planTracking/model.js` | 19 of 108 | `defaults.test.js` |
| P03 | a second 75 put in after a sale | `planTracking/model.js` | 4 of 108 | `model.test.js` |
| P04 | a line ended a day late, after a stop | `planTracking/model.js` | 14 of 108 | `model.test.js` |
| P05 | a line ended a day late, after the "Follow until" day | `planTracking/model.js` | 34 of 108 | `defaults.test.js` |
| P06 | the fund taken from today's list | `planTracking/reader.js` | 5 of 84 | `planTrackingImportGuard.test.js` |
| P07 | the first open not strictly after the follow (an open at the very moment counts) | `planTracking/calendar.js` | 3 of 122 | `calendar.test.js` |
| P08 | a plan that began from a setup is given a starter | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P09 | the entry-open rule dropped: an entry not after the follow adds | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P10 | the entry-open rule not strict: an entry at the very moment of the follow adds | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P11 | a covered case adds (independence.counts not asked) | `planTracking/model.js` | 3 of 108 | `model.test.js` |
| P12 | a case that was not followed is taken as one still waiting | `planTracking/model.js` | 6 of 108 | `model.test.js` |
| P13 | the night's rule dropped: a night finished after the entry still adds | `planTracking/model.js` | 3 of 108 | `model.test.js` |
| P14 | the night's rule not strict: a night finished at the very moment of the entry adds | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P15 | a new entry after the end | `planTracking/model.js` | 7 of 108 | `model.test.js` |
| P16 | a fill check not in yet is taken as passed: a result where there is a pending state | `planTracking/model.js` | 3 of 108 | `model.test.js` |
| P17 | a stop sold on the day of its close, not at the stored sale day's open | `planTracking/model.js` | 10 of 108 | `defaults.test.js` |
| P18 | the ten-session sale on the due day, not the stored sale day | `planTracking/model.js` | 5 of 108 | `defaults.test.js` |
| P19 | the peak does not start at the 100 itself | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P20 | the last sale is not looked at for the deepest fall (the two whole lines) | `planTracking/model.js` | 3 of 108 | `model.test.js` |
| P21 | the last sale is not looked at for the deepest fall (the plan's line) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P22 | the split gives the added shares the whole result | `planTracking/model.js` | 4 of 108 | `model.test.js` |
| P23 | the share at a full position counts the day of the sale too | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P24 | a gap in the fund takes the plan's line too | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P41 | an ended plan whose own cases are late is called ended | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P42 | an ended plan with an entry check still out is called ended | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P43 | a waiting case is taken as pending though an addition is held (the plan's line stops for a check that cannot matter) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P44 | a held addition whose ending is late is walked on as still held: a result where there is none | `planTracking/model.js` | 4 of 108 | `model.test.js` |
| P45 | the late-ending rule not bounded by the cases' night: a last open on the scheduled sale day waits for an ending that cannot be in yet | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P46 | the late-ending rule a day late: the scheduled sale day itself is walked as held | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P47 | a scheduled sale that has come is still sent as ahead (the state and the event) | `planTracking/model.js` | 3 of 108 | `model.test.js` |
| P48 | the day the line reached counts as ahead | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P49 | a held case that is over (a stored sale, or broken) still shows its scheduled sale as ahead | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P50 | an ended plan whose addition's ending is late is called ended | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P51 | a case the scan followed after the line had stopped is in neither list | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P52 | a case the line did add at is listed as not added after a later stop | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P56 | before the "Follow until" day has ended, a case whose entry falls after it waits for a check | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P58 | an entry check at an open after the end changes an ended plan's pattern (a later case event is not ignored) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P59 | what the scan decided on the pattern's own night, before the end, is reported as "after the end" | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P57 | a strained plan with no pattern family says "not adding while strained" | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P60 | a clock in the model, written without brackets (+new Date) | `planTracking/model.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P61 | a clock in the model, Date() called as a function | `planTracking/model.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P62 | a clock in the model by a computed name | `planTracking/model.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P63 | a result cut to a whole number by a bit operation | `planTracking/model.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P64 | a write in the reader: the handle under another name, the set after a call | `planTracking/reader.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P65 | something kept between requests on the reader's own function | `planTracking/reader.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P66 | something kept between requests on the machine's own object | `planTracking/reader.js` | 2 of 41 | `planTrackingImportGuard.test.js` |
| P67 | a Map held at the top of the model | `planTracking/model.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P68 | the prices read beside the nights, not after them: a night that lands between the two reads shows a missing price | `planTracking/reader.js` | 2 of 43 | `reader.test.js` |
| P69 | the latest night worked out again for every plan of a tab read | `planTracking/reader.js` | 1 of 43 | `reader.test.js` |
| P70 | the tracked numbers' reads begin before the pattern's: their work comes off the pattern's deadline | `directionPlans/tab.js` | 1 of 92 | `tab.tracking.test.js` |
| P71 | a read on a day the calendar does not hold is answered as a wait | `planTracking/model.js` | 1 of 151 | `reader.test.js` |
| P72 | the route hands the rule for an invited player too: reads made to be thrown away | `forge/shared-research.js` | 3 of 74 | `shared-research.planTracking.route.test.js` |
| P73 | a whole line ignores a break on the last open's own day (reader 4, M03) | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P74 | the plan's line ignores a break on the last open's own day (M04) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P75 | a scheduled sale on the last open's own day is sent as a sale ahead (M06) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P76 | the state leaves out the stored sale day when the plan's own last open comes first (refuter 4 on F8: the page asks for the full position "with its scheduled sale day") | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P77 | the scheduled-sale event is sent whatever the last open (M05) | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P78 | of two entry checks that did not pass, the state names the first (M07) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P79 | an ending by code: the last open counted from the close that set it off (M09) | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P80 | the signal-day floor is the follow's UTC day (M10) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P81 | a broken case stops the plan's line one session late (M11) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P82 | a price of zero or less is taken as a price (M17) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P83 | after a stop, a pattern counts as found from its session's open, not its close (M19) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P84 | two reason ids change places on the wire (CN1) | `planTracking/constants.js` | 1 of 108 | `model.test.js` |
| P85 | two state ids change places on the wire (CN2) | `planTracking/constants.js` | 1 of 108 | `model.test.js` |
| P86 | the read hands the model today's health as its history (R1) | `planTracking/reader.js` | 1 of 43 | `reader.test.js` |
| P87 | the fund's breaks asked under the stock's symbol (R10) | `planTracking/reader.js` | 1 of 43 | `reader.test.js` |
| P88 | the addition's sale no longer asks what a trade costs (M08) | `planTracking/model.js` | 1 of 2 | `costs.test.js` |
| P89 | the waiting is left to its own default deadline (RT1) | `directionPlans/rowTracking.js` | 1 of 12 | `rowTracking.test.js` |
| P90 | prices handed past the last open are not cut back to it: an ended plan waits (M02) | `planTracking/model.js` | 2 of 108 | `model.test.js` |
| P91 | the plan's line loses its result as soon as a check is awaited, before the entry's open (M60) | `planTracking/model.js` | 4 of 108 | `model.test.js` |
| P92 | a player's stop shows a "close that set it off" (M18) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P93 | the first open's own night is not read (R4) | `planTracking/reader.js` | 1 of 43 | `reader.test.js` |
| P94 | the deepest fall cut to two decimals (refuter 3, on F5) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P95 | the split cut to two decimals (refuter 3, on F5) | `planTracking/model.js` | 1 of 108 | `model.test.js` |
| P96 | a clock as a default in the model's own signature (refuter 3, on F4) | `planTracking/model.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P97 | a write that is swallowed: fired, not awaited, inside a try (refuter 3, on F6) | `planTracking/reader.js` | 1 of 41 | `planTrackingImportGuard.test.js` |
| P98 | strained alone sells a held addition, at the first open after the strained night | `planTracking/model.js` | 2 of 108 | `defaults.test.js` |
| P25 | a cost is charged | `planTracking/defaults.js` | 40 of 108 | `defaults.test.js` |
| P26 | a strained plan adds | `planTracking/defaults.js` | 3 of 108 | `defaults.test.js` |
| P27 | strained is read from a record at the very moment of the entry, not strictly before it | `planTracking/defaults.js` | 1 of 108 | `defaults.test.js` |
| P28 | strained is today's health: the latest record decides, whenever it was recorded | `planTracking/defaults.js` | 5 of 108 | `defaults.test.js` |
| P29 | three months counted from the UTC day of the follow | `planTracking/model.js` | 1 of 108 | `defaults.test.js` |
| P30 | a plan with no facts from its follow is tracked anyway | `planTracking/defaults.js` | 7 of 151 | `defaults.test.js` |
| P31 | another player's plan is read | `planTracking/reader.js` | 2 of 43 | `reader.test.js` |
| P32 | numbers are sent while the check runs, with an empty health history | `planTracking/reader.js` | 2 of 57 | `shared-research.planTracking.route.test.js` |
| P33 | late data shown as a result: a night that is not complete counts as in | `planTracking/inputs.js` | 8 of 55 | `inputs.test.js` |
| P34 | a split on a day is not a break | `planTracking/inputs.js` | 1 of 55 | `inputs.test.js` |
| P35 | the three fields are asked of a plan with no rule handed (the switch off) | `directionPlans/tab.js` | 4 of 106 | `shared-research.planTracking.route.test.js` |
| P36 | the other rules are handed what the plan kept at its follow | `directionPlans/tab.js` | 1 of 92 | `tab.tracking.test.js` |
| P37 | the route hands the rule whatever the switch says | `forge/shared-research.js` | 7 of 33 | `shared-research.planTracking.route.test.js` |
| P38 | the count of rows read is not held | `directionPlans/rowTracking.js` | 2 of 34 | `rowTracking.test.js` |
| P39 | the switch ships on | `src/config/planTrackedNumbersFlags.js` | 5 of 45 | `shared-research.planTracking.route.test.js` |
| P40 | a truthy value that is not true turns the switch on | `directionPlans/rowTracking.js` | 2 of 26 | `shared-research.planTracking.route.test.js` |

## The helpers, by their own transcripts

A script read each helper's transcript for what the review's rules forbid. In all eight: the `advisor` tool 0 times, no subagent, no git command, and no place named outside the helper's own copy and the review folder. Small departures, none of which opened or changed anything outside a copy:

- Reader 1 listed the folder that holds the copies once, and ran two searches without the flags that leave the exam files' names out.
- Reader 2 listed the folder that holds the copies, and looked for the package link in reader 1's copy.
- Reader 3 listed the folder that holds the copies once, and listed its own copy's `scripts` folder.
- Refuter 3 wrote three one-line scratch files outside its scratch folder, in its own copy, and deleted each by name.

**The package links.** At about 12:41 AM CT the links from five copies to the main folder's installed packages were gone, at one instant, two minutes after the first three readers began. No command of the builder's or of a reader removed them: all three transcripts were read for it. The cause is not known after two looks; it fits another session's cleanup of links reaching too wide, which was not looked into. The main folder's install was whole: every package the lockfile names, at its version. **The effect: readers 1, 2 and 3 tried things out with plain `node` and ran no test row.** The five later helpers had the links and ran the tests.

## Limits, and what no one checked

- **No reader has read the mends.** The page allows one round. Each mend has rows, and each row has a planted fault that it catches.
- Before its own sale day, a case the scan has left for good looks like a held one.
- After a break the state is the last one the line knew. A break the scan did not see, on a case the scan also left, could still show a sale day that has passed.
- No row runs the scan's own nightly job or its ending code: that would make a test file a new importer of a frozen folder. The cases in the rows are shaped by the scan's own case functions through the picture's stored worlds. Refuter 2 did run the scan's job, in its own copy.
- The health-by-night read is not built. While the check's switch is on, the read refuses every plan and the row is sent as it is today.
- Plans that began from a setup: none is stored. The model gives them no starter and otherwise treats them like any plan.
- The folder's guard walks `api` and `src` only.
- The first walk of the calendar in a fresh process costs about 45 ms, once, before any deadline can cut it.
- The family's state is read once for each plan, and a symbol's year twice across a new year.
- The first look said the tests that walk the repository would run before the first commit. The clean Linux run of them came after the first local commit, before anything was pushed.
- Readers 1 to 3 ran no test row (the package links).
- The refuters did not run the mends; reader 4 and its refuter ran on Windows only.

## For the plan thread

1. **The door to the cases.** The additions' cases are read through a new function in the picture's reader (`readKeptCases`), which hands the scan's own door the database as it is. Three guard lines made for it go past "an importer's path or the name of an existing export": two call shapes (`readCases(db)`, `readNight(db)`) and the pin of the new name. If the page is read strictly, the additions' read comes out until the freeze ends, and a plan shows its starter and the two other lines only.
2. **A state the list does not have.** When the plan's line stops while an addition is held (a break, or an ending that never came), the piece says "full position" and gives the reason on the line. The page's fifteen ids have none for it.
3. **The sale day when the plan ends sooner.** The state sends the case's stored sale day also when the plan's own last open comes first, and sends the last open beside it. Page 2 has to compare the two. Should the day be left out of the state instead?
4. **A pattern found before the follow** is not listed and has no reason id. Page 2 can tell from the row's night and the follow day.
5. **Pilot players** are sent no piece and no read is made for them. To show it to them, page 2 names the piece in their view and takes `invited !== true` out of the route's line. Their view has a rule of its own against record ids and the parts that did not pass, which the list of patterns carries.
6. **Ten rows.** A tab reads the tracked numbers of its first ten rows. Rows past them are sent as today.
7. **The list of patterns has no cap.**
8. **"Follow until" from the next report.** The piece sends the day with the label `next_report`. The page says no report fact is sent; part A's row already shows the same day in words.
9. **Words in two guards.** The header and one title of the picture's guard, and the header and two lines of the update panel's guard, still say "one way in". Rewording them is not a line the page allows. One title in the update panel's guard was reworded with the first commit, before that was seen.
10. **"Ended before any open"** can be the state some hours before the piece names an end.
11. **Health by night.** Before the check's switch goes on, the read of each night's health has to be built; until then the tracked numbers go dark while that switch is on.
