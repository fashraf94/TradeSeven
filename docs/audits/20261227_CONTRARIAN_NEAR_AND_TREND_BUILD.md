# The Contrarian's sentences, how near the floor and the trend: the build record

Sun Dec 27, 2026. Branch `claude/contrarian-near-and-trend`, cut from main at `b0b275397` (pull request 1248 is in it). Ordered by the plan thread's build prompt of Dec 27, 6:18 PM CT. Builder: Claude, Opus 5.6. The plan thread reads the head, then the founder marks the pull request ready and merges.

Four of the Contrarian's sentences say more than they did. On a night with no dip, the sentence says how far the close is above the floor. On a setup, it opens with the trend the stock is in. **The founder approved the words as written on Dec 27, 2026,** after seeing them on the local page (section 10).

## 1. Today's sentence beside the draft

The stocks and their numbers are made up. Main's own code gave the "today" column and this branch gave the drafts, over the same stocks.

| Code | The night | Today | Draft |
|---|---|---|---|
| B1 | Never dipped | Nothing yet. It closed at $76.40 on Mon Dec 21 and never dipped under its $75.42 floor. I am looking for a dip under that floor that closes back above it on active volume. | Nothing yet. It closed at $76.40 on Mon Dec 21, 1.2% above its $75.42 floor, and never dipped under it. I am looking for a dip under that floor that closes back above it on active volume. |
| B1 | The close is exactly the floor | Nothing yet. It closed at $75.42 on Mon Dec 21 and never dipped under its $75.42 floor. (The rest is the same.) | Nothing yet. It closed at $75.42 on Mon Dec 21, at its $75.42 floor, and never dipped under it. (The rest is the same.) |
| B1 | Above the floor by less than 0.1% | Nothing yet. It closed at $75.47 on Mon Dec 21 and never dipped under its $75.42 floor. (The rest is the same.) | Nothing yet. It closed at $75.47 on Mon Dec 21, less than 0.1% above its $75.42 floor, and never dipped under it. (The rest is the same.) |
| R1, R2, R9 | A setup in an uptrend | Setup on Mon Dec 21. It dipped under its 20-session floor | Setup on Mon Dec 21. It is in an uptrend, dipped under its 20-session floor |
| R1, R2, R9 | A setup in a downtrend | The same | Setup on Mon Dec 21. It is in a downtrend, dipped under its 20-session floor |
| R1, R2, R9 | A setup in no clear trend | The same | Setup on Mon Dec 21. It is in no clear trend, dipped under its 20-session floor |
| R1, R2, R9 | The trend is not known | The same | Unchanged |

Everything after "its 20-session floor" in a setup's sentence is as the founder approved it in version 4. B2 and B3 did not change. No R1 can be in an uptrend and no R2 in a downtrend, so no player reads those two.

## 2. Where a player reads them

| Sentence | On the plan's page | In the Monitoring panel |
|---|---|---|
| B1 | Yes | Yes |
| R1, R2, R9 | **No.** The page plays the four steps in the sentence's place (`api/_utils/planPicture/picture.js:178`) | Yes (`api/_utils/planUpdates/panel.js:298`) |

This is how the two places already worked. It means **the trend does not show on the plan's page.** The Monitoring screens are another build, so on main no screen shows the trend yet. Nothing was changed here: the prompt puts the trend in no step, and allows no screen file.

## 3. Is it the Trend Follower's own word? Yes

| The question | The answer | Where |
|---|---|---|
| Who works the trend out? | The evaluator's `deriveRegime`, on its own checks | `api/_utils/setupScan/ct1.js:104`, which imports it at line 43 |
| Where does a Trend Follower's row get its regime? | The same function, on the same checks | `api/_utils/setupEvaluator/tfSetupV1.js:259` and `:286` |
| Over the same days? | Yes, both read 55 sessions through one function | `api/_utils/setupScan/rows.js:53` and `:76` |
| Does it hold on rows? | Yes. The same bars went through both families' own row builders, 1,200 made-up stocks: 434 downtrends, 296 uptrends, 470 with no clear trend. None differed. A smaller version of this is a test. | `api/_utils/archetypeRead/read.test.js`, "is the evaluator's own word" |

**A setup always has its trend.** The scan refuses a stock when any price in the window cannot be used (`api/_utils/setupEvaluator/dailyBarsAdapter.js:204`). 960 damaged windows gave no judged row without a trend. So "trend not known" is a fallback that no night shows today. It is built and tested because the prompt asks for it.

## 4. What was built

| Part | Where | What it does |
|---|---|---|
| The words | `api/_utils/archetypeRead/lines.js`, one block named `VERSION_5` (`VERSION_5_DRAFTS` until the approval); section 17 of the copy of record | B1, its two other forms, and the three openings. The lines version goes from 4 to 5. The read's version stays `archetype-read/1`. Version 4's block and section 16 stay as approved. |
| The gap | `percentOverCutOf` in `api/_utils/archetypeRead/format.js` | The close less the floor, over the floor, in tenths of a percent, cut, on exact decimals. It says apart whether the two are the same number. |
| The trend | `ctTrendOf` in `api/_utils/archetypeRead/families.js` | Takes `ct1/trend` off the stored row when it is one of the three words. Anything else is "not known". |
| Putting them in the sentence | `api/_utils/archetypeRead/read.js` | Swaps the one part of the line. The codes, facts, steps, labels and levels are as they were. |
| The comparison with the copy of record | `scripts/experiments/archetype-read-practice/linesFile.mjs` | Holds section 17 to the block both ways. Section 16's B1 is held to version 4's block alone. |

**Why a new function for the gap.** The folder already had `tenthsCutOf`, which cuts one stored number over another. The gap is a difference of two stored numbers, and taking that difference first in floating point can lose a tenth: a close of 100.10 over a floor of 100 would read 0.0% and not 0.1%. The new function uses the same exact decimals and the same cut.

## 5. Four things the prompt says that came out differently

1. **The prompt's own example is 1.2%, not 1.3%.** $76.40 over $75.42 is 1.2994%. Cut and never rounded up, as the rule says, it prints 1.2%.
2. **A close under its floor was not refused before.** The prompt says such a row is "not understood, as today". Until now B1 would have been said of it. It is not understood now, and a test holds that. The scan cannot make such a row from real prices.
3. **"Trend not known" is on the local page although no night can show it** (section 3). It is marked there as a fallback, with the trend taken off by hand.
4. **Both prices print to the cent, and the gap uses the stored decimals.** A close of 49.8001 over 49.80 reads "closed at $49.80 on Mon Dec 21, less than 0.1% above its $49.80 floor". That is what the rule says, and it needs a price with a part of a cent.

## 6. The planted bugs

38 of 38 caught, on Linux with Node 20, on four copies of the branch at `d1aa1537e`. Each copy was green before and after with nothing planted.

| Where | Planted | Caught |
|---|---|---|
| The gap | 14: rounded, floating point, over the close, over the 20-day average, of the low, the wrong way round, whole percents, a tie not told, a cut of nothing taken for a tie, 0.0% printed, 0.1% said as less than 0.1%, the two other forms changing places, a close under the floor given a gap, a number kept that the sentence does not say | 14 |
| The trend | 11: two trends changing places, dropped from R1, from R2, from R9, given to B3 (which says "It dipped under" too), given to every line, a word like `toString` taken for a trend, a reading with a reason taken for a trend, not known said as no clear trend, read under another name, added at the end and not in its place | 11 |
| The words | 10: a word changed in the block alone, in the copy of record alone, a hint in the words, the trend named in a step, the version left at 4, version 4's B1 still read, a second copy of the drafts, one letter of a Trend Follower line, one letter of a Diversifier line, the gap given a tile's format | 10 |
| What holds them | 3: an example answer the server no longer gives, the comparison blind to section 17, the comparison reading section 16's B1 | 3 |

## 7. The review

One fresh Sonnet 5.6 reader, on a `git archive` copy of `d1aa1537e` with main's code beside it, read-only, without the built-in advisor. It ran two scripts of its own and no test.

| Lens | Result |
|---|---|
| The words are these words and no others | No fault. The code, section 17, the tests and the example answers match the prompt letter for letter. |
| The gap is cut, and exact at a tie | No fault. 172,029 pairs of prices matched its own whole-number arithmetic. |
| No trend word where it should not be | No fault. On 6,000 random windows the trend and the Trend Follower's regime never differed. |
| Nothing a Trend Follower or a Diversifier reads moved | No fault. Main and this branch gave the same answer on 6,000 random windows for each, but for the lines version. |

**One finding, small, confirmed and fixed** (`4e2c89eb8`). A comment in `lines.test.js` said the draft words are typed in two tests. They are typed in three, and in the example answers. A search showed the reader was right. The comment now names every place. There was no other finding, so no second reader was asked to refute one.

The reader also noted the prompt's own 1.3% (section 5, item 1).

## 8. The checks

These are the checks before the approval. Section 10 has the ones after it.

| Check | Result |
|---|---|
| Main brought in | `343194319`, which brought pull request 1247 (the 2027 holidays) after the full suite had run. No conflict, and no file in common. On the merged tree `1508a4134`: lint gate and production build exit code 0; of the 2,057 tests of the folders this touches, 2,056 passed and one ran past its 5 seconds on a busy Windows machine (`planUpdates/notes.test.js`). That file alone passes, 33 of 33. **The full suite was not run again on the merged tree;** GitHub runs it. |
| Full suite, Linux, Node 20, once, after the last code edit, on `4e2c89eb8` | **Exit code 0.** Test Files: 2092 passed, 16 skipped (2108). Tests: 59289 passed, 231 skipped (59520). No row failed. |
| Lint gate and production build, Linux, Node 20, on `4e2c89eb8` | Both exit code 0 |
| The 119 tests that read the whole repository, Linux | 119 files, 7,737 tests passed |
| Every T and D line against main | The 17 lines hash the same on main and here (`4443f1ed…`). A test holds that hash. |
| The rest of each answer against main | On the ten stocks of the local page the plan's page and the panel answer the same as on main, but for the sentence and the lines version |
| Test merges with the open drafts 1251 and 1252 | No conflict, and no file in common |

**Which pinned checks moved, all because the words or their version did:**

| Pin | Where |
|---|---|
| The hash of Part 1's words, which now covers the other forms of B1 and the openings too | `api/_utils/archetypeRead/lines.test.js` |
| The size and hash of the copy of record: 26,683 bytes, `b330a7df…`. Everything before section 17 is still pinned at version 4's 24,698 bytes, `b05705b5…` | `scripts/experiments/archetype-read-practice/linesFile.test.js` |
| How many texts are compared: 62 in their own places (55 before), 152 of the code (145 before) | The same file |
| The lines version, `archetype-read-lines/5` | `lines.test.js`, `read.test.js`, `api/_utils/planPicture/picture.test.js` |
| Two example answers, `B1` and `dipDayAfter` | `src/components/CommandCenter/__fixtures__/planPageAnswers.json` |

The hash of Part 2 (the steps, the titles and the lines the steps share) did **not** move.

## 9. What was not run

- No model call, vendor call, live site, live database or deploy. Cost: $0.
- No browser test of the Monitoring screens: they are another build.
- The full suite on Windows. On Windows, 21 rows of the 119 whole-repository files are red for backslash paths, line ends and two timeouts. All 119 pass on Linux.
- Nobody has seen these words in the app. Both switches they sit behind are off on main: `PLAN_PICTURE_MODE` (`api/_utils/planPicture/mode.js:9`) for the plan's page, and `SHARED_RESEARCH_FORM_MODE` (`src/config/sharedResearchFlags.js:172`) for the Monitoring panel.

## 10. The founder's answer, and what it changed

On Dec 27, 2026 the founder approved the words as they stood on the local page: B1 in its three forms, and the three openings of R1, R2 and R9. Commit `35f993822` holds what followed:

- **No word a player reads changed.** A script hashed every word the lines file gives out, before and after: the same. The pinned hashes of the words did not move, nor did the example answers. The local page's data, made again from the approved code, is the same byte for byte as the data the founder saw.
- **The code:** the block `VERSION_5_DRAFTS` is now `VERSION_5`, and the notes that called its words drafts say they are approved.
- **The copy of record:** section 17 has the approval and its date. Its pinned size and hash moved with that heading: 26,716 bytes, `a46555e9…`.

Main was brought in first, at `0b6220cae`: the pilot audit's fixes (1251), the archetype's own sentence (1252) and the plain plan ideas (1254). No conflict, and no file in common.

| Check, on `35f993822` | Result |
|---|---|
| Full suite, Linux, Node 20, on the approved words with main in | **Exit code 0.** Test Files: 2121 passed, 16 skipped (2137). Tests: 60756 passed, 231 skipped (60987). No row failed. |
| Lint gate and production build, Linux, Node 20 | Both exit code 0 |
| The tests of the lines, the plan's picture, the panel and the archetype's own sentence, Windows | 2,235 tests. One ran past its 5 seconds (`planUpdates/notes.test.js`, as before) and passes alone. |

**If a word changes later:**

1. Change it in `VERSION_5` (`api/_utils/archetypeRead/lines.js`) and in section 17 of `docs/ARCHETYPE_READ_FIXED_LINES_TF_AND_DIVERSIFIER_V1_DEC22_2026.md`.
2. Change it where the tests type it: `lines.test.js`, `read.test.js` and `linesFile.test.js`.
3. Move the pinned hash in `lines.test.js` and the copy's size and hash in `linesFile.test.js`.
4. Write the example answers again: `WRITE_PLAN_PAGE_ANSWERS=1 npx vitest run api/_utils/planPicture/planPageAnswers.test.js`.
