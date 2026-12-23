# Beta task 5.2, setups across the whole list: session 5's review (the Contrarian's pattern, card 17)

Date: Wednesday 23 Dec 2026, US Central (the file carries the date the prompt gave it). Branch `claude/setup-scan-contrarian`. The build's own record is
`20261224_SETUP_SCAN_SESSION5_BUILD.md`.

## 1. The verdict

| Question | Answer |
|---|---|
| Can it be merged? | By the review, yes: no blocker, and every finding that should be fixed is fixed and was read again by a later session. The founder decides and merges. **Merging makes the third family run the next morning** (build record, section 8) |
| Who looked | Seven fresh sessions on Sonnet 5.6, in four passes, each on a full copy of the commit of its own and reading git only: three areas on the first commit; two that tried to show the findings false and read the fixes; one last lens that also planted bugs; one on the last lens's findings and their fix. The builder ran on Fable 5.2 (the prompt names Opus 5.6) |
| Blockers | None |
| Findings | 32, and one question. **8 that should be fixed, all fixed** (J-1, M-1, M-2, R-1, S-1, S-2, S-3, T-1). 24 notes: 18 fixed, 6 left as they are and written down (P-1, P-2, J-2, J-4, R-7, S-5). Five of the eight were about an earlier fix or its rows (R-1 about J-1's, S-1 and S-3 about M-5's, S-2 about M-2's, T-1 about R-1's), which is why each fix was read again by a later session. No finding was shown false |
| Planted bugs | The builder's battery on the final code: **115 of 115 caught.** The reviewers planted their own: every one that passed has a row now, but two that the made-up market cannot show (section 5) |

The reviewers had the prompt's own words as their standard, not the builder's summary of them. Each worked on a full copy of the commit of its own, apart from the working folder, and read git only.

## 2. The first round: three areas (commit `0c1be44e6`)

**Area P: the pattern and its two levels.** No blocker, nothing that should be fixed. This reviewer worked the pattern out again in whole-number arithmetic of their own and compared it with the family over 2,500 generated markets, many of them at ties:
the answer, the reason, the failed checks, the floor, both averages, the volume floor, the stop, the target and why there is none. No mismatch (457 setups, 90 of them without a target). They planted six bugs of their own in the family's file; its rows caught all six.

| Id | Weight | Finding | What was done |
|---|---|---|---|
| P-1 | note | The target is the evaluator's average, rounded to four decimals. With prices finer than a cent, an average above the close by less than half a ten-thousandth is rounded to the close, and the setup gets no target | Kept: rule 3 says the average is called, and the count uses the same. Now said in `ct1.js`. In 2026 it took no target away: none of the list's 168 setups without a target has its rounded average exactly at its close (build record, section 9, limit 6) |
| P-2 | note, on the prompt's wording | "Unusable volume is `unusable_volume`, as it is for `tf1`'s breakout": a stored `tf1` row says `missing_fact` for it. `unusable_volume` is the count's word | `ct1` keeps the name the prompt gives. `tf1` is not changed (rule 2). Said in `ct1.js` and in the build record (section 2; section 9, limit 13): a note for the founder |

**Area J: the nightly job with three families.** No blocker. This reviewer made every call of the store fail, for each family, with the family first, in the middle and last in the register: the other families' nights were always the bytes of a clean run, the failed family was named,
the next clean run ended with what one clean run writes, and no planted message reached the answer or the log. Against main's own code, on three made-up markets, `tf1` and `dv1` were the same bytes with two families and with three, and with two the order and number of database operations were main's.

| Id | Weight | Finding | What was done |
|---|---|---|---|
| J-1 | should fix | The count line (`scripts/setup-scan-night.mjs`) did not let the families fail apart: with one family's series or night unreadable it printed the project's name and threw. No family was shown and the unreadable one was not named. Rule 9 ends "and the count line shows it" | Fixed: each family is read apart. The unreadable one is said in one line by the error's name and code, the others are printed as they are, exit code 1. Rows added |
| J-2 | note, the founder's call | The count line shows a family that failed as behind, not as failed. If nothing was due when it failed, it shows three healthy blocks and exit code 0, though the job answered 500 | Left: the store keeps no word of a failure, and rule 1 says nothing changes in the store. Written down as a question (build record, section 8; section 9, limit 8) |
| J-3 | note | A comment in `run.js` said a failed read of the prices stops the run. It does not: every family is answered `failed` at the step `read`, and the prices are not read again | The comment is corrected and a row holds the behaviour, which is main's |
| J-4 | note | The families share one run's time. A failure that takes minutes can leave the families after it `out_of_time` in that run. If a night were slow enough, the last family would get no turn | Left: the budget is session 3's and rule 9 allows one change in `run.js`. Written down with the arithmetic (build record, section 9, limit 12) |
| J-5 | note | Three rows could not fail on this change: a last assertion that read a database the loop never used; the rows for a family's failed writes, which hold session 3's older catch; and a count line row that never looked at the run's answer | The first and third are fixed. The second is kept and said for what it is: rule 9 needs the older catch as much |

**Area M: the offline measurement, the parity and the held-back dates.** No blocker. This reviewer traced rule 8 through the run: the first stage runs with outcomes off, the second is handed setups through 20 Aug only, the counter of endings asks the fence again, and removing either guard fails a row. They found no path that computes or prints an outcome of a later setup.

| Id | Weight | Finding | What was done |
|---|---|---|---|
| M-1 | should fix | A stop or target that differed between the scan and the count was only counted, by its name. Nothing said for which stock on which night, and it was not among the differences | Fixed: each is listed with its stock, its night, what differs and both numbers (`parity.levelsApartAt`) |
| M-2 | should fix | Two things the prompt asks to be proved had rows that could not fail: comparing only the first two setups passed, and so did a control with every night's count at zero | Fixed: the row moves the last setup and one in the middle; each control's nights and nightly spread are counted again in the test, one stock and night at a time |
| M-3 | note | "How many differences come from the window alone" was answered in stock-nights (8,024). The prompt's paragraph is about found setups | The fires among them are now a number of their own (171) |
| M-4 | note | The check that the count gives its own recorded figures again was switched on only when the very list object was handed in | It is switched on by what the list holds, in any order. Rows added |
| M-5 | note | For a fire of the count on a night the scan refused for its window, the stop and target were never compared | They are now: the family's own levels on the count's 21 sessions against the count's. All 171 are the same |
| (a question) | | "Setups a night (median and range), by the trend's state": only totals for each state | A night's median and range for each state added |

The same reviewer planted one more bug that no row caught and did not count it as a gap: looking for a stored split 55 sessions back, not 21, when a difference is put down to a split. It could differ only where the scan on the count's 21 sessions still refuses for a split and the stored split lies 22 to 55 sessions back, which the made-up market does not have. On the real run the 120 nights put down to a split are the first 20 after each of six splits, as they should be (build record, section 5).

## 3. The second round: refute the findings, read the fixes (commit `7ade28ad7`)

Two fresh sessions, each on a copy of its own of the commit with the fixes, were given the prompt, the first round's findings and what was done about each. They were asked to show each finding false, with a reproduction, and then to read the fixes as new code.

- **None of the twelve findings was false.** Two were overstated in a detail: J-4's "above roughly 125 s a night" is 112 s (the build record gives the arithmetic), and M-4's "no test covers it" held only for the path through `run.mjs`.
- **P-1's figure was checked on the trial rows:** 8,148 setups, none with its rounded average at its close.
- **The fixes held where they were meant to.** With nothing failing, the count line prints the same lines and exit codes as before the fix, in every world tried. What these reviewers found was at the fixes' edges and in their rows:

| Id | Weight | Finding | What was done |
|---|---|---|---|
| R-1 | should fix | The count line read a family's three documents under one catch. One unreadable night summary threw away the series already read, and the `STUCK` line with it, and said "nothing is known of this family" | Fixed: each document is read apart. A series that was read is said as it is, a stuck night with it, and the summary that could not be read is said by its night |
| R-2 | note | The corrected comment in `run.js` was wrong in two places: the order of the reads, and that every later family is `failed` (one the run's time leaves no night for is `out_of_time`) | The comment is rewritten |
| R-3 | note | The sentence on rounding in `ct1.js` was false for a close finer than four decimals | Rewritten. In 2026 no setup has such a close |
| R-4 | note | "A stored `tf1` row says `missing_fact` for the same thing" holds only when `tf1` needs the volume | Rewritten |
| R-5 | note | "The job's log says why" is wrong for a failure of this hand-run read: the job never sees it | The words now say the error is the read's own, from this machine |
| R-6 | note | Two planted bugs in the count line passed every row (a waiting night's unreadable summary taken as none; the same for a night asked for by its date), and no row had a stuck night with an unreadable summary | Rows added for each |
| R-7 | note, as on main | A stored summary of another shape stops the count line with an error | Left and written down (build record, section 9, limit 14) |
| S-1 | should fix | No row sent a differing level on a fire of the window through the run. Three planted bugs passed: never comparing, not handing the result on, comparing the scan with itself | Fixed: the count's answers can be handed to the comparison, and a row hands one that says another stop and another target |
| S-2 | should fix | M-2's fix was partial: comparing only the second half of the setups passed | Fixed: a row moves every setup's stop and expects each one named |
| S-3 | should fix | When a fire of the window had another stop, both new counts dropped it and its numbers were not given | Fixed: each comparison is counted where it is made, and one that differs is counted and listed with both numbers |
| S-4 | note | A difference in the band or in the reward alone printed two identical pairs of numbers | Each side's reward and band are in the record now |
| S-5 | note | A level that differs on a setup both found is not among the differences of the answers. And if both sides found a stop unusable, the comparison would still call it apart | Both left. The first is meant, and is now said in the file. The second is session 4's function, unchanged; no level is apart |

## 4. The third round: the last lens (commit `a4a66d74a`)

A sixth fresh session, the last lens and the one that changes code, worked on a copy of its own of the commit with the second round's fixes. It tried to refute the second round's twelve findings, read the fixes as new code, and then planted bugs of its own, one at a time.

- **None of the twelve findings was false.**
- **The count line, with nothing failing:** 40 cases of world and argument print the same lines and exit codes before the fix and after it. It still only reads: every write method was wrapped to throw, and none was called.
- **Every single unreadable document, pairs of them, and all at once,** in 4,880 runs: the planted message is never printed, the other families' lines do not change, the exit code is 1, and what was read is kept. But for one shape, T-1.
- **`run.js` and `ct1.js`:** only comments changed in the second round's fixes. Rule 8: nothing new computes an outcome.
- **Its own planted bugs: 45 planted, 42 caught, 3 survived, none crashed** (T-4).

| Id | Weight | Finding | What was done |
|---|---|---|---|
| T-1 | should fix | The count line, when a night asked for by its date has no summary and the family's waiting night's summary cannot be read: the exit code was 1 and no line said which read failed. It came in with R-1's fix | Fixed: the wait is said there in its own line, with the reason that could not be read. A row added |
| T-2 | note | One sentence of the new comment in `run.js` was false: a family whose night waits never reads the prices, so it is not failed with them | The comment is corrected |
| T-3 | note | With every series unreadable, each line still said "the other families are said as they are" | The line now ends "each other family has its own lines". A row with every series away |
| T-4 | note | Three of its planted bugs passed every row: the volume held against the stored floor and not the exact product (the same for whole-number volumes; decimal ones can part them); the trend's word kept as `unknown` on a window that could not be read; a level record that gave the scan's reward as the count's | A row for each. All three are caught now |

### The last pass (commit `3c07d6c1c`)

A seventh fresh session had the third round's findings and what was done about each. All six items (T-1, T-2, T-3 and the three planted bugs that had survived) were confirmed on the code before the fix. None was refuted.

- **No read that fails goes unsaid now.** It ran every subset of the documents a healthy read attempts, in nine worlds, with five arguments and all three families: 10,608 runs, 10,563 of them with a failed read, 30,840 failed reads of a document in all. Each was said, for a stuck family and for one that is not. Every such run ended with exit code 1. A family with no failed read printed what it prints in a healthy run. The planted message never appeared.
- **With nothing failing,** 45 runs gave the same lines and exit codes as before the fix. No import changed, and nothing is written.
- **The three planted bugs that had survived, and the T-1 line taken out again:** the new rows catch all four.
- **`run.js`:** only the comment changed. With the prices unreadable, a family in the middle failed alone (`tf1:waiting | dv1:failed@read | ct1:waiting`), three families due all failed with one read, and with no time left the later ones were `out_of_time`.

| Id | Weight | Finding | What was done |
|---|---|---|---|
| U-1 | note | The count line's header comment still had the words T-3 was about | Reworded |
| U-2 | note | A planted bug of its own passed every row: a stuck family's unreadable wait said a second time, under a night asked for that has no summary. The code was right | A row added, and the bug is in the battery now |
| U-3 | note | The last sentence of the new comment in `run.js` was too broad: a family that finishes a night and then waits has read the prices | Reworded: it speaks of a family that comes to no such read |
| U-4 | note | The new row's comment on the volume said the nearest double "is under" the product. That is true of the numbers as they print, which is how the family compares them, and not of the binary values | The comment says so now |

These four went in as commit `76334bb08`: a comment in each of the two product files, one test comment and one more row. No fresh session read that commit, nor the merge of main after it (`78d4b51a9`): section 6.

## 5. Planted bugs

**The builder's battery, on the final code (`78d4b51a9`): 115 planted, 115 caught.** Each was planted alone in a copy of the commit of its own, in Linux, and the rows that should answer it were run. With nothing planted the same rows are green. A bug counts as caught only when a row fails on what it checks: a file that does not load, or a row that times out, is run again and never counted.

| Where | Planted | Caught |
|---|---|---|
| Check 1: a dip under the floor | 5 | 5 |
| Check 2: a close back above it | 3 | 3 |
| Check 3: active volume | 6 | 6 |
| Rule 7: exact at a tie | 2 | 2 |
| The three kinds of "nothing yet" | 9 | 9 |
| The stop | 7 | 7 |
| The target | 6 | 6 |
| Rule 5: not judged, each reason by name | 11 | 11 |
| The register: the first night, the family's own rules, its cases followed | 5 | 5 |
| Rule 8: the held-back dates | 5 | 5 |
| Rule 9: the families fail apart, in the job | 9 | 9 |
| The count line | 13 | 13 |
| The measurement and the comparison with the count | 34 | 34 |
| **All** | **115** | **115** |

- 114 were caught by a row that failed. One, "the year's plan follows its cases", was stopped by the date fence itself before any row ran: the run refuses an outcome after 20 Aug. It is counted as caught, and said here for what it is.
- The battery grew with the review: 82 of 82 on the first commit reviewed (`0c1be44e6`), 110 of 110 after the second round's fixes (`a4a66d74a`), 114 of 114 after the third's (`3c07d6c1c`), 115 of 115 on the final code. Every bug a reviewer planted that passed the rows is in it now, but the one below.

**The reviewers' own planted bugs:**

| Round | Planted by | Result | What was done |
|---|---|---|---|
| 1 | Area P | 6 planted in the family's file, 6 caught | |
| 1 | Area M | Four passed: comparing only the first two setups; a control with every night at zero; a control's nightly spread left out above 1,500 fires; and a stored split looked for 55 sessions back and not 21 | Rows for the first two (M-2). The last two are left: the made-up market has no control with 1,500 fires and no split 22 to 55 sessions back, so neither can show there. On the real run the controls' nightly figures are in the record and the 120 split nights are as they should be (section 2) |
| 2 | Both reviewers | Six passed: two in the count line (R-6), three in the comparison on the count's window (S-1), one that compared only the second half of the setups (S-2) | A row for each |
| 3 | The last lens | 45 planted, 42 caught, 3 passed (T-4) | A row for each |
| The last pass | | 5 planted, 4 caught, 1 passed (U-2) | A row added |

## 6. What no reviewer checked

- The live database and Vercel: the job's time and memory there, and the real count line.
- The real 2026 run: the reviewers were kept from the saved prices and the results. The real totals, the real comparison and the files' hashes are the builder's, made twice (build record, section 5).
- The last commit of notes (`76334bb08`) and the merge of main after it (`78d4b51a9`). The commit changes a comment in `scripts/setup-scan-night.mjs` and one in `api/_utils/setupScan/run.js`, a test comment, and adds one row. The merge brought the archetype's read (pull request 1221); the one file both sides had changed is the scan's import guard, in different places, and both sets of lines are kept. On that merged commit the builder ran the planted bugs again (115 of 115), the scan's, the count line's, the measurement's and the archetype read's tests, the full suite, the emulator suite, lint and the build (build record, section 1).
- The times of the job on a quiet machine: other sessions' work was running when they were measured (build record, section 6).
