# The offline setup lab, session 2: review record

Date: 23 December 2026 (the prompt names this file for the 24th; the work was done on the 23rd). Branch `claude/setup-lab`. Build record: `docs/audits/20261224_SETUP_LAB_SESSION2_BUILD.md`.

## Verdict

| Question | Answer |
|---|---|
| Who reviewed | One fresh session on Sonnet 5.6, read-only, on a full copy of the branch at `32af35eb6` |
| Blockers | None |
| What it confirmed | The sheet's counts matched its own recount on 7 sheets; nothing it ran reads past the night; no sheet or message says which card is better; the variant path never writes a rule set |
| Findings | 21. 18 fixed (17 in code with test rows, 1 a stale comment), 2 part fixed with the rest written down as a limit (R2-14, R2-19), 1 a question for the founder (R2-20) |
| Outcome numbers found anywhere in the lab | None |
| Bugs planted by the reviewer | 43 and a control: 32 caught by the tests, 10 got past them, and 1 (a run dated 2027) turned a test red when it should not have, which is finding R2-5. 2 more plants of the fence, moved to another file, also got past |
| The 12 that got past, planted again on the final code | All 12 now caught |
| All of the reviewer's plants again, and plants in the fixes themselves, on the final code | 106 bugs: 106 caught, 0 got past. 7 more changes pass, each as expected: 3 controls, 1 that is ordinary use, 1 that changes no answer, and 2 edits of the saved counts made in step with each other, which no test can tell without the prices |
| Found after the review | 1 fault in one of the fixes, found by the Linux run and fixed (below) |
| What the reviewer did not do | Run the real input, lint, Linux or the full suite. Those are in the build record |

## How the review was run

The reviewer was given the build prompt word for word and a full `git archive` copy of the branch (so whole-repository guard tests read true). It was told to change nothing outside its copy. It read the code against nine questions (one field; the sheet's counts; no outcomes and no look-ahead; the suggestion form and where the lab writes; the memory; the three examples; the committed files; the fence; words) and planted bugs one at a time, restoring each. It recounted seven sheets from the cards' own answers, night by night.

## The findings and what was done

| # | Finding | What was done |
|---|---|---|
| R2-1 | A new value of `null` for a factor was accepted and recorded as "to null", while the card compared with a factor of 1 | **Fixed twice over.** A variant refuses `null` except to take a condition out of a list or to clear the levels rule or the window (`variants.mjs`); and the card form itself refuses a factor written as `null` (`cards.mjs`). Rows for each |
| R2-2 | A variant kept its parent's description, so the committed variants described themselves wrongly (the breakout held for two closes still said "at or above the highest high of the 20 sessions before") | **Fixed.** A variant's description says which version it was made from and which field changed, then gives the parent's sentence as the parent's. The three committed variants were made again. Rows, and a row that holds every committed variant to it |
| R2-3 | The memory kept "lost 37,754" for the pullback above its long average without saying that 36,560 of those were nights the variant could not be judged (rule 4) | **Fixed.** The memory keeps fires lost to a "no" apart from fires lost to "could not be judged", and the same for fires gained; the "tried before" line says both. Rows |
| R2-4 | "The same idea" failed both ways: a label, another reading name or a default written out made a "new" idea; one path naming two different conditions in two versions made one | **Fixed.** An idea is now what the change takes out of what the card asks and what it puts in, read off the two cards as the card form built them, in one way of writing a condition. Eleven rows, one of which checks that every way of writing the example fires on the same stock-nights |
| R2-5 | Recording any run in January, on newer prices or with a later lab version would have turned the suite red | **Fixed.** The three worked examples are pinned to their day and their prices; every other entry is held to its shape and its own arithmetic. A planted January entry on other prices now passes |
| R2-6 | No test called the command itself | **Fixed.** The command takes its loader and its files, and six rows run it whole on the made-up market: nothing kept without `--record`; a suggestion file and a change file never taken for each other; `--stocks` runs the stocks named and no others |
| R2-7 | The fence missed a file-system name handed on by a re-export, a clock read through the machine's calendar, and a new write added to two of the three files that write | **Fixed.** The fence reads re-exports; refuses the machine's calendar; and lists every write call in the lab's code by file, with the check each makes on its output folder first. A write that is not on the list fails. Planted rows for each |
| R2-8 | Nothing tested that a suggestion's old value is checked where the card has nothing written | **Fixed.** Two refused rows and one accepted row |
| R2-9 | Days that do not exist (`2026-13-45`, `2026-02-30`) were accepted as the day of a run | **Fixed.** A day must exist: month, day of that month, leap years. It is arithmetic on the three numbers; no clock is read. Rows for every month's last day |
| R2-10 | Changing one reading can change several conditions, and the sheet did not say which | **Fixed.** The record of a change names the conditions that read a changed reading, and the sheet prints them |
| R2-11 | Changes with no effect (a label, a factor of 1 written out) were accepted as variants; and the file's own header said a single comparison could not be replaced whole when it can | **Fixed.** A change that leaves the card asking exactly what its parent asks is refused. The header now says what is true. That one place in a list can take a group of conditions stays: "held for two closes" is two comparisons in the place of one, and the sheet shows the old value and the new whole |
| R2-12 | A reading brought under the name `__proto__` was listed as added though the card held no such reading | **Fixed.** A new reading's name is checked as the card form checks it |
| R2-13 | A memory file with a broken entry crashed with a program error instead of a line a person can act on | **Fixed.** Every entry is checked when the memory is read: which entry, and what is wrong with it. 32 refused cases in one row |
| R2-14 | The run was recorded before the sheet was written, so a failed sheet and a retry counted twice; the same command twice counted twice; the "tried before" line did not say which input | **Fixed**, except that the two files are still written one after the other and not as one step, which is written down in the build record. The sheet is written first; the same run (one day, one input, the same counts) is kept once; the line names the input |
| R2-15 | `--stocks` with a name the input does not hold gave a sheet of no stocks | **Fixed** in both commands: a name the input does not hold is refused |
| R2-16 | Paths written through a device or network name, and folder names beginning with two dots, passed the "outside the repository" check; from a worktree, the main checkout counted as outside | **Fixed.** Such paths are refused; a name that only begins with two dots is a name inside; any folder that holds a `.git`, or sits under one, is a repository. Rows for each |
| R2-17 | A saved variant edited by hand was reused as if it were still its change | **Fixed.** A saved card that says it is a change must ask what that change asks, or the run is refused |
| R2-18 | What prompted a suggestion was free text ("it won 12% after" was accepted and would have been kept in the memory); a prompt could be written twice; `readings: null` passed | **Fixed.** An id is letters and digits with `-`, `_`, `.` or `:` between them; each prompt once; `null` refused |
| R2-19 | Edits to the committed files that the tests missed: nights moved changed to 1, an outcome inside `promptedBy`, a stray key in an example file; and counts changed in step with each other | **Fixed for the first three.** The fourth cannot be told without the prices, which are not in the repository: written down in the build record, and planted again below, where it survives as expected |
| R2-20 | The breakout "held for two closes" asks volume, trend and stretch on the second night only, so the first close need not have been a breakout night; and funds level with each other share the better place | **A question for the founder**, in the build record and the stop report. The example is built as the prompt writes it |
| R2-21 | A comment said the memory keeps one file; it keeps two | **Fixed** |

## Found after the review

One fault in the fix for R2-16 itself, found by the lab's tests on Linux and not by the reviewer or by me on Windows. The check that the memory is written only to the lab's own two files looked at a path after resolving it; the two systems resolve a path written with two leading slashes differently, so Linux let through `//localhost/c$/x`, which Windows refused. **Fixed** (`tried.mjs`, `assertOwn`: the path is read as written), with the row extended, and planted again below (n27, n27b). On Linux such a path names a plain local folder, so nothing in the repository could have been reached through it; the fault was that the two systems disagreed.

## What the reviewer confirmed right

- **The sheet's counts.** Its recount from the cards' own answers matched on 7 sheets: gains, losses, both kinds of each, a part of the stocks, nights, stocks, and "could not be judged" by reason.
- **The three real sheets** match the memory field for field, and their counts add up.
- **No claims.** No sheet or message says which card is better.
- **No look-ahead.** A reading or a wrapper that reaches forward is refused.
- **Refused as they should be:** path steps that climb out, places past the end of a list, the protected card fields, a parent's reading name used again, a bad window or levels rule.
- **The memory** reads no clock, the same input writes the same bytes, and a run on a part of the stocks is not recorded.

## Planted bugs, on the final code

Each bug was planted alone in a scratch copy of the final code (`2ffe3e466`), the lab's tests were run, and the file was put back. A plant that passes the tests of its own file is run against the whole lab before it is counted as getting past. No row ran out of time.

In all: 45 of the reviewer's plants (45 caught, 0 got past), 61 plants in the fixes (61 caught, 0 got past). 7 more changes pass, each as expected: 3 controls, 1 that is ordinary use, 1 that changes no answer, and 2 edits of the saved counts made in step with each other, which no test can tell without the prices.

**The reviewer's plants, again.** "Review" is what happened in the review, on `32af35eb6`; "Now" is the final code.

| # | The bug | Review | Now |
|---|---|---|---|
| g1 | tried.json: wrong counts that still add up | got past | caught |
| g2 | tried.json: nightsMoved 174 -> 1 | got past | caught |
| g3 | tried.json: an outcome inside promptedBy | got past | caught |
| g4 | a run recorded on a 2027 date | red, wrongly (R2-5) | caught, and rightly now: this plant edits the day of one of the three pinned examples. A new run on a later day passes (g4b below) |
| g5 | example file gains a key the command refuses | got past | caught |
| g6 | variants.json: a variant description edited | caught | caught |
| h1 | re-export of rmSync from fs (guard) | caught | caught |
| h1r | re-export of rmSync from fs, planted in run.mjs | got past | caught |
| h2 | a clock through Intl (guard) | caught | caught |
| h2r | a clock through Intl, planted in run.mjs | got past | caught |
| h3 | a command writes a product rule set (never run by a test) | got past | caught |
| m01 | nights: a gained fire marks the lost flags | caught | caught |
| m02 | lost split read from the parent's code | caught | caught |
| m03 | variant independent fires taken from the parent | caught | caught |
| m04 | default version is parent + 2 | caught | caught |
| m05 | a variant may keep the parent version (<= to <) | caught | caught |
| m06 | "already has this value" check dropped | caught | caught |
| m07 | a parent reading name may be given again | caught | caught |
| m08 | unused readings not deleted | caught | caught |
| m09 | readings may be replaced whole | caught | caught |
| m10 | stocks moved counted twice (sum not union) | caught | caught |
| m11 | sheet accepts a variant of another version | caught | caught |
| m12 | parent could-not-be-judged taken from the variant | caught | caught |
| m13 | stockNights counts all input stocks | got past | caught |
| m14 | a removed condition records from: null | caught | caught |
| m15 | idea ignores what the change puts in | caught | caught |
| m16 | idea ignores what the change takes out | caught | caught |
| m17 | timesTried off by one | caught | caught |
| m18 | date not checked in the entry | caught | caught |
| m19 | any .json inside the repository may be written | caught | caught |
| m20 | partial-stock run recorded | caught | caught |
| m21 | new version is latest, not latest + 1 for an older parent | caught | caught |
| m22 | twin ignores the change | caught | caught |
| m23 | memory stocksMoved takes variant stocks | caught | caught |
| m24 | command records without --record | got past | caught |
| m25 | command runs a suggestion file as a change | got past | caught |
| m26 | command picks the other stocks | got past | caught |
| m27 | command drops the --out sheet check against the input | caught | caught |
| m28 | suggestion old value not compared when card has nothing | got past | caught |
| m29 | any reason accepted | caught | caught |
| m30 | empty promptedBy accepted | caught | caught |
| m31 | suggestion version ignored | caught | caught |
| m32 | change not test-made at validation | caught | caught |
| m33 | suggestion readings dropped | caught | caught |
| m34 | memory keeps no reason or prompts | caught | caught |

**Plants in the fixes.**

| # | The bug | Now |
|---|---|---|
| g8 | tried.json: an entry's idea edited | caught |
| g9 | variants.json: a saved variant's untouched condition edited | caught |
| g10 | variants.json: readBy edited | caught |
| n01 | null accepted for a factor (R2-1) | caught |
| n02 | the card form reads a factor of null as 1 (R2-1) | caught |
| n02b | null also clears a reading param (CLEARABLE widened) | caught |
| n03 | a variant keeps its parent's description (R2-2) | caught |
| n03b | the description names the wrong version | caught |
| n04 | the memory swaps "said no" and "could not be judged" (R2-3) | caught |
| n04b | the memory keeps the parent not-judged as the variant's | caught |
| n04c | the tried-before line drops the not-judged share (R2-3) | caught |
| n04d | the tried-before line does not say which input (R2-14) | caught |
| n05 | the idea is read off the variant alone | caught |
| n05b | the idea ignores a window change | caught |
| n05c | the idea ignores a levels-rule change | caught |
| n06a | what a card asks leaves out the factor (R2-4) | caught |
| n06b | what a card asks keeps the order written | caught |
| n06c | a group inside its own kind is not opened up | caught |
| n06d | "within" is written as "in a row" | caught |
| n06e | what a card asks leaves out its window | caught |
| n06f | what a card asks leaves out the constant | caught |
| n06g | what a card asks leaves out the comparison | caught |
| n06h | an "any" is written as an "all" | caught |
| n06i | a card's items are its whole line | caught |
| n07 | a change that changes nothing is taken as a variant (R2-11) | caught |
| n08a | every fourth year is a leap year (R2-9) | caught |
| n08b | every month has 31 days (R2-9) | caught |
| n08d | no year is a leap year | caught |
| n09a | moved fires need not fit the nights and stocks moved (R2-19) | caught |
| n09b | the two kinds of gained and lost need not add up (R2-19) | caught |
| n09c | an entry may carry a key of its own (R2-13) | caught |
| n09d | a malformed entry is read as it is (R2-13) | caught |
| n09e | promptedBy of an entry is not checked (R2-19) | caught |
| n09f | fires need not add up in an entry | caught |
| n09g | an entry may count more than its stock-nights | caught |
| n09h | an entry's day is not checked when it is read | caught |
| n10a | the same run is recorded twice (R2-14) | caught |
| n10b | the same run is told by its idea and day alone | caught |
| n11 | the run is recorded before the sheet is kept (R2-14) | caught |
| n11b | the command never keeps the sheet | caught |
| n11c | the command keeps the sheet's page only | caught |
| n12 | a stock the input does not hold is dropped, not refused (R2-15) | caught |
| n12b | no stock named is a run of no stocks (R2-15) | caught |
| n12c | the tried command ignores --stocks | caught |
| n13 | a name that begins with two dots counts as outside (R2-16) | caught |
| n14 | a device or network path is read as a plain one (R2-16) | caught |
| n15 | another checkout counts as outside (R2-16) | caught |
| n16 | a saved variant edited by hand is run as its change (R2-17) | caught |
| n16b | the saved twin is found by its labels again | caught |
| n17a | what prompted a suggestion may be a sentence (R2-18) | caught |
| n17b | a prompt may be written twice (R2-18) | caught |
| n17c | a prompt id may hold spaces | caught |
| n18 | the change never says which conditions read a changed reading (R2-10) | caught |
| n18b | the sheet does not say which conditions read it (R2-10) | caught |
| n18c | a wrapper's inner condition is not looked into | caught |
| n19 | a reading may come under a name that is no name (R2-12) | caught |
| n19b | readings of null are read as none (R2-18) | caught |
| n20 | a run on a part of the stocks may be recorded through the command | caught |
| n21 | the sheet does not carry the idea line | caught |
| n27 | the own-files check judges the path after it is resolved, not as written | caught |
| n27b | the own-files check fails with a program error on a path that is no text | caught |

**Changes that pass the tests, and why.**

| # | The change | Now | Why |
|---|---|---|---|
| control2 | control: changes nothing (must survive) | passes, as it should | A control: a change that alters nothing |
| g1b | tried.json: wrong counts edited in step with every count they add up to | **passes: not caught, and cannot be** | A gap that cannot be closed, said in the build record under "not checked": the saved prices are not in the repository, so no test can count a fire again. One count edited alone is caught (g1, g2) |
| g4b | tried.json: a later run added (5 Jan 2027, newer prices, a later lab) | passes, as it should | Recording a run is ordinary use and must not turn the suite red (R2-5) |
| g7 | tried.json: a "no" moved into "could not be judged" for the long-average example | **passes: not caught, and cannot be** | The same gap: the two numbers still add up to the fires lost |
| m00 | control: comment only | passes, as it should | A control: a comment only |
| m00f | control: comment only, whole suite | passes, as it should | The same control, against the whole lab |
| n08c | the test "the month is 12 or less" taken out of the day check (R2-9) | passes, as it should | It changes no answer: a month past 12 has no entry in the table of month lengths, so the day is refused either way. Both versions were asked 1,210,000 days as text, 1,052,700 of them with a month past 12, and never differed |

## What this review does not cover

- The real input: the reviewer did not read it, so it did not count the three examples again from prices. The build record gives those counts, run twice with the same result.
- Session 1's readings and parity, which had their own review.
- Lint, Linux and the full suite, which are in the build record.
