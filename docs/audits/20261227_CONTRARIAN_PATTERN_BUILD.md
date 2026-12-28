# The Contrarian's pattern on a plan: the build record

Sun Dec 27, 2026. Branch `claude/contrarian-pattern`, cut from main at `a18336d37`. Ordered by the plan thread's build prompt of Dec 27 and its written go of the same day (3:38 PM CT, "first look accepted, go"). Builder: Claude, Opus 5.6. The founder approves the words and merges.

A plan followed as a Contrarian now has its pattern: one sentence for the night, four steps that play on the chart, and the same reading in the Monitoring panel. **The founder approved the words as written on Dec 27, 2026,** after seeing them on the local page (section 5). The review has [its own page](20261227_CONTRARIAN_PATTERN_REVIEW.md).

## 1. What a player reads, by code

The stock and its numbers are made up. "Plays to" is how far "Play the pattern" goes.

| Code | The night | The sentence | The four steps |
|---|---|---|---|
| R1 | A setup with a stop and a target | Setup on Mon Dec 21. It dipped under its 20-session floor ($75.42) to $73.10 and closed back above at $76.40, on 1.7 times its usual volume. The stop would sit at $72.74 and the target at $79.43. | Plays to 4. The stop and the target are drawn. |
| R2 | A setup that closed at or above its 20-day average | Setup on Mon Dec 21. It dipped under its 20-session floor ($75.42) and closed back above at $80.90, on 2.1 times its usual volume. It already closed at or above its 20-day average ($79.66), so there is no target. | Plays to 4. The stop is drawn, and step 4 says why there is no target. |
| R9 | A setup whose numbers give no stop | Setup on Mon Dec 21. It dipped under its 20-session floor ($2.51) and closed back above at $2.70, on 1.3 times its usual volume. The numbers of Mon Dec 21 give no stop and target. | Plays to 4. Step 4: "Not set. The numbers of Mon Dec 21 give no stop and target." Nothing is drawn. |
| B1 | It never dipped | Nothing yet. It closed at $76.40 on Mon Dec 21 and never dipped under its $75.42 floor. I am looking for a dip under that floor that closes back above it on active volume. | None. The sentence stands alone. |
| B2 | It dipped and stayed under | Nothing yet. It broke under its $75.42 floor and closed at or under it at $73.60. I do not act on a floor that is still broken. | Plays to 2, which does not hold. |
| B3 | It came back on quiet volume | Nothing yet. It dipped under $75.42 and closed back above, but on 1.1 times its usual volume. My rule needs at least 1.2. | Plays to 3, which does not hold. |
| N1, N2, N3 | Not judged | The shared lines already on main, for example: Not judged on Mon Dec 21. A reading is missing: a price or a volume inside the window. | None. |

Every one carries "Look only" and the label "No results shown yet".

**The night after a setup** is most often a B1 (ruling 3): the sentence says "Nothing yet", "Setup first found on Mon Dec 21." stands under it, and the stop and the target are gone although the setup is still followed. No linking line was written.

## 2. What was built

| Part | Where | What it does |
|---|---|---|
| The words | `api/_utils/archetypeRead/lines.js`, one block named `VERSION_4` (`DRAFTS` until the approval); section 16 of the copy of record | The six sentences, four steps, both titles and the label. The lines version goes from 3 to 4. The read's own version stays `archetype-read/1`. |
| The family's entry | `api/_utils/archetypeRead/families.js` | Turns a stored `ct1` row into a code, its numbers and how far the steps play. It reads what the row says and judges nothing again. A row it does not understand is answered with nothing. |
| The steps and the picture | `api/_utils/planPicture/steps.js`, `picture.js` | The four steps with their numbers, and a check that the numbers in the words are the ones the chart draws. |
| The panel's `pattern.now` | `api/_utils/planUpdates/`, through the same steps | How many steps hold tonight, and the first that does not, with its own line. |
| No replay | `api/_utils/planPicture/held.js`, `model.js` | A plan followed as a Contrarian answers `replay: false` every night, with the code `no_replay_for_this_family`, before anything else is read. |
| The calendar's `afterCheck` | `api/_utils/planUpdates/calendar.js` | A report due today now counts as one a check is set to follow. This is for every archetype. |
| The chart's way to the target | `src/components/CommandCenter/hub/planChartModel.js` | See section 3. |

**The archetype's id** is `contrarian`. It is the code id in `api/_utils/agentArchetypeConfig.js`, which is fenced and was not edited. The family names the id as plain text, as the other two do, and a test reads that file's text to hold the two together. No new file imports it.

**No rule changed.** The scan, what it stores, its thresholds, its stop and its target are as they were. No model call was added, and no file that calls a model imports these reads.

## 3. A mistake in my first look, found on the drawn page

My first look said no screen file needed a change. That was wrong.

The play's last step drew a dashed line from the 20-session high to the target, with the high's name on it, for every pattern. That tells the player where the target comes from. It is true for the Trend Follower and the Diversifier, whose target is that high. A Contrarian's target is its 20-day average, so the picture said something false beside a step that said the right thing.

The line is now drawn only when the target is that high. No right line can be lost by it: for the other two families the scan stores the 20-session high itself as the target (`src/components/Research/ChartRead/setupLevels.js`, `api/_utils/setupScan/levels.js`), and the picture refuses any row whose stored high is not the drawn one (`picture.js`, `differencesOf`). Every Trend Follower and Diversifier example draws as before. I found the fault by looking at the page I built for the founder. The review's first reader found the same one separately, on the code before the fix.

This is the one product file under `src/` that changed. It is the plan page's own chart, not one of the monitoring screens.

## 4. What the go ruled, and where it stands

| Ruling | Done |
|---|---|
| 1. No replay for a Contrarian, with one named code | `no_replay_for_this_family` |
| 2. The draft words in one block, the same in the copy of record, until the founder approves them | Yes. A script held the two to each other and to the founder's lines page: no difference. Approved on Dec 27, 2026 (section 5). |
| 3. The night after a setup as it is, and an eighth view for it | Yes, the eighth view of the local page, "The night after a setup" |
| 4. Four files allowed by name | Only those: `linesFile.mjs` and its test, and the two import guards |
| 5. The sentence in section 10 of the copy of record | Corrected as the go words it |
| One commit holds everything a registered family needs | `9514f21d5`. No commit on the branch leaves a Contrarian's picture or panel stopping with an error. |
| **The scan record's "follow it only" on a strained plan** | **NOT built here**, as the go says |
| The guide's two lines that say an archetype "has no pattern in this pilot" | Not touched. The plan thread carries them. |
| "20-session low" on the chart beside "floor" in the lines | Neither changed. The local page says so in one line. |

## 5. The founder's answer, and what it changed

On Dec 27, 2026 the founder approved the words as they stood on the local page: both titles ("Contrarian, Dip and Reclaim" and "Diversifier, Back Above Its Average"), the label "No results shown yet" for the Diversifier and the Contrarian, the six sentences, the four steps and the line with no target. Commit `407de87b3` holds what followed:

- **No word a player reads changed.** The two pinned hashes of the words did not move, nor did the example answers in `planPageAnswers.json`. The local page's data, made again from the approved code, is the same byte for byte as the data the founder saw.
- **The code:** the block `DRAFTS` is now `VERSION_4`, and the notes that called its words drafts say they are approved.
- **The copy of record:** section 16 has the approval and its date. Section 1 and Part 2's rules still said "No finished cases yet". They now have the approved label (the review's CP-4).
- **The check between the two:** `linesFile.mjs` now holds the label in each of its three places. A test puts the old label back in each, one at a time, and each is found.

**If a word changes later:** it is one edit in the `VERSION_4` block and the same edit in section 16 of the copy of record, in one commit. The label also stands in section 1 and in Part 2's rules. Three things follow from it, and tests turn red until they are done: two pinned hashes in `lines.test.js`, the copy's size and hash in `linesFile.test.js`, and the example answers in `planPageAnswers.json`.

## 6. The planted bugs

Each was one small change in a scratch copy, never in the working tree. Its tests were run and the original put back. The untouched copies were green before and after.

| What was broken | Planted | Caught |
|---|---|---|
| Each code: R1, R2, R9, B1, B2, B3, N | 11 | 11 |
| The words: a draft against its copy, "today" back in a step, the old label, a draft written outside its block, the version left at 3 | 6 | 6 |
| Reading the row: another pattern, a failed check, the checks in another order, a waiting row, other limits, the floor in shares, the wrong archetype | 12 | 12 |
| No model reachable | 2 | 2 |
| The steps and the picture: a family half registered, the drawn numbers' check, two steps swapped | 10 | 10 |
| The replay | 3 | 3 |
| The calendar | 2 | 2 |
| The chart's way to the target: the old line back, and no line for anyone | 2 | 2 |
| **All of them** | **48** | **48** |

One was missed the first time: a waiting row that was read as "Nothing yet". A test was added for it (`999067144`), and the bug was planted again and caught.

## 7. The checks

**After the approval** (commit `407de87b3`, merged on trial with main at `1b527b3ff`, which had moved by one pull request; the merge is clean and the two share no file). Main moved once more while the suite ran, to `2b12e7d0f`, with another exam's harness: that merge is clean too, and shares no file.

| Check | Result |
|---|---|
| Lint gate and production build, Linux, Node 20 | Both exit code 0 |
| Full suite, Linux, Node 20, eight workers, once | **Exit code 0.** Test Files: 2092 passed, 16 skipped (2108). Tests: 59240 passed, 231 skipped (59471). No row failed. |

**Before it, on the build's own code.** GitHub's own run of the whole suite, in four parts, passed on `98a0ea2dc`, so the one row below that ran out of time has a clean full run behind it.

| Check | Result |
|---|---|
| Lint gate, Linux, Node 20 | Exit code 0 |
| Production build, Linux, Node 20 | Exit code 0 |
| The 119 test files that read the whole repository | All pass: 7737 tests |
| Full suite, Linux, Node 20, eight workers, once, on `1fabf8972` | **Exit code 1, for one row that ran out of time.** Test Files: 1 failed, 2084 passed, 16 skipped (2101). Tests: 1 failed, 58859 passed, 231 skipped (59091). |
| That one row | `src/config/backingBetaFlags.test.js`, "EVERY importer of the backing modules is enumerated". It reads every source file and has a 5-second limit. The run took 14 minutes, about three times as long as usual. Alone on the same tree it takes 2 seconds and passed three times out of three. This branch touches neither that file nor what it guards. |
| Trial merge with `origin/main` (`a18336d37`) | Clean. Main had not moved. |
| Trial merge with each of the ten open pull requests | Seven clean. #760, #427 and #422 conflict, and they conflict with main alone too. None of the ten touches a file this branch changes. |
| Words: the code against the copy of record and the lines page | No difference |
| Fenced files | None edited |

## 8. What was not run

- No model call, no vendor call, no live site, no live database, no deploy. The cost was $0.
- No real stock's rows. Every row is made up, and the scan's own files were not opened.
- The pattern on a phone or in Safari. The local page was looked at in one desktop browser, at the desktop width and at 390 pixels.
- The play's own motion. The browser was in the background, so its steps were pressed one by one.
