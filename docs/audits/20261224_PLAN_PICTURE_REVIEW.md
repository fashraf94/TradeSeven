# Pilot build S3, the plan page's picture data (review record)

Date: Wednesday 23 Dec 2026, US Central. The build record is `docs/audits/20261224_PLAN_PICTURE_BUILD.md`.

| Check | Result |
|---|---|
| Reviewers | Five fresh sessions on Sonnet 5.6, read-only, each on its own full copy of the reviewed commit (`8af673e8e`) |
| Planted defects | 10, two in each copy: all 10 found |
| Findings about the code | 15 were handed to a sixth fresh session told to refute each with a concrete reproduction: 5 confirmed, 9 are notes, 1 refuted in part |
| Gaps in the tests | 11. The code was right each time. Each has a row now |
| The fixes | Read by the sixth session too: 2 small holes found and closed, 1 known limit, 1 comment |
| Planted bugs on the final code | 161 planted one at a time: 155 caught, 6 got through, none crashed. Rows were added for the 6, with no product file changed, and all 6 are caught now |
| The reviewed commit and the final one | Reviewed `8af673e8e`; fixes at `758c7cec5` and `1bd93c667`; the test reviewer's rows at `f6dbf6ce9`; the planted bugs' rows at `390efddc1`; one guard line at `da7837f75` |

## How it was run

Each reviewer got its own extraction of `git archive 8af673e8e` in a separate folder, with the installed packages linked in,
and worked read-only on git and on the shared working tree. Each got the build prompt, its addition and the founder's lines
file word for word, and one lens. The four reading reviewers (A, B, C and E) had the folder's tests withheld, so they judged
the code against the letter and not against the builder's own tests. Two defects were planted in each copy beforehand, each a
real break of the letter. The sixth session worked on a clean copy of the reviewed commit and on a copy of the fixes.

| Reviewer | Lens | Planted in its copy |
|---|---|---|
| A | the steps, against the lines file | the sector step holds when another plan's sector could not be read; T9 and D8 end on "Not set." and not on the approved line |
| B | the numbers and the splits (rules 3 to 5) | a split dated on a weekend is not restated; the three-session low is said across a split |
| C | the owner, the reads, the switch (rules 8 to 11) | no owner check on a form; the database is taken before the switch is looked at |
| E | the states, the one night, the practice run | the cases of another night are drawn; a Diversifier with no picture loses "No finished cases yet" |
| T | the tests | any field is allowed on a step; the row about another night's cases no longer tries one |

**All ten were found**, each with a reproduction.

## The findings about the code

The sixth session's verdict is in the third column: CONFIRMED (it reproduces and departs from the letter), NOTE (it
reproduces; real stored data cannot reach it, or the letter is silent), or REFUTED. Two findings were made by two reviewers
each (A-3 is also E's fourth, A-5 its eighth).

| Finding | What | Verdict | What was done |
|---|---|---|---|
| B-3 | a missing bar or a split with no ratio that is older than the picture's 109 sessions ended the picture under a name that says it is in it | CONFIRMED | The reason is now `split_check_too_short`: the stored check stopped before it had answered for the picture's own days. There is still no picture |
| B-5 | the last volume and the sector fund's two closes were drawn and not compared with the stored row | CONFIRMED | Compared. 18 readings are, and were 15. A Trend Follower's row holds nothing of its fund: a known limit |
| C-4 | a finished form that a plan was already made from was still answered | CONFIRMED | Refused, `form_already_followed`, for one more read on a form. An ended plan's form is refused too |
| E-5, C-3 | the "next report" could be a date that had passed, and it then hid a later one | CONFIRMED | Only a date after the picture's night is the next report |
| E-7 | a split after the picture's night did not withhold the wrong-if's level | CONFIRMED | It does |
| E-3 | with several setups open on one stock, the newest hid the one that is filled and running | NOTE | The one that has run longest is shown |
| C-5 | a damaged stored day asked for thousands of yearly documents | NOTE | A level's day is a real day, no later than the year after the night, or the level is not shown |
| C-6 | the fund's bars were read from the stock's oldest session | NOTE | Read from the fund's own 21 sessions: one document less from February to early June |
| A-3 | on another levels rule the last step has no sentence, also when an earlier step already fails | NOTE | Kept: the ruling is unconditional. Question 2 in the build record |
| A-4 | a found breakout's last step is neither held nor failed | NOTE | Kept: it has no levels rule. Said to the screen (build record §8) |
| A-5 | a form not followed yet whose sector is covered: nothing yet, and no line says why | NOTE | Kept: the letter asks for each half. Question 3 |
| A-6 | of two equal lows the later day is named | NOTE | Kept. A known limit |
| B-4 | a stock with 109 to 121 sessions has no picture | NOTE | Kept. A known limit |
| E-10 | a split check of another night is `split_check_not_held`; a fund that is dropped leaves step 2 its two moves | NOTE | Kept: the moves are the row's |
| E-9 | with a sector that could not be read, the answer has no sentence at all | REFUTED for the answer: its `line` carries the archetype's sentence. NOTE for the step, which has none | Kept. Question 2 |

Reviewer E also listed what the practice script did not check (E-6), and two comments that said more than the code did. The
script now holds each step to its own comparison of the row's numbers, the stop and target drawn, the day's text, the cut of
the volume multiple, the reasons of the two split checks and the join's own count, and works the 17 restated stocks out again
too. It has 12 wrong things put in by hand as controls, and had 8. Its case block is still empty: the saved prices hold no
followed case, so the tests alone hold it.

## The gaps in the tests

Reviewer T broke the code 26 ways and named each that no row noticed. Its other two were the planted ones.

| Finding | What no row held | The row now |
|---|---|---|
| T-1, T-5 | the stop and target drawn, and the reason when one is not there | both against the row's own two and each reason, for 14 worlds |
| T-3 | a covered sector beside one that could not be read | covered wins |
| T-6 | a finished case shown as followed | ended and not followed cases are not there |
| T-7 | a "not trusted" day older than the 60 drawn days | a listed day in the older 49 sessions |
| T-8 | small and reverse splits between sessions | 21 for 20, and one for two |
| T-9 | a split on the day both moves start from | shown on that day, withheld on the next |
| T-10 | six of the seven versions | all seven, by value |
| T-11 | a step's reason and its day | both, for every step of 14 worlds |
| T-12 | a next check that waits on no report and names a company | no report |
| T-13 | that only `on` is on | ten other values are off |
| by reading | a split of a Diversifier's sector fund | its own world: not judged, chart drawn |

## The sixth session on the fixes

| What | What was done |
|---|---|
| on the last night of a year, a split stored just after it was not looked for | the next year's document is read on that night |
| "31 February" was taken for a day | a day must be on the calendar |
| when the stored check stops on something older, a second problem inside the picture's days is not named | kept: the reason given is true. A known limit |
| a comment said "in January" for the fund's second document | it says the year's first 21 sessions |

It also ran the fixed tests against the reviewed code: 16 rows fail, so the fixes are held.

## The planted bugs on the final code

161 wrong changes were planted one at a time in fresh copies of the reviewed and fixed code (`1bd93c667`), and the folder's
tests were run on each. Three results: caught (a test row failed), got through (every row passed), crashed or timed out (run
again, never counted). None crashed or timed out. The copies passed all their rows before and after.

| Where | Planted | Caught | Got through |
|---|---|---|---|
| The steps (`steps.js`) | 41 | 41 | 0 |
| The answer (`picture.js`) | 34 | 34 | 0 |
| The window, the splits, the fund (`window.js`) | 35 | 32 | 3 |
| The bands and the two formats | 8 | 8 | 0 |
| The plan's marks (`plan.js`) | 13 | 13 | 0 |
| The reader (`reader.js`) | 20 | 17 | 3 |
| The switch (`mode.js`) | 2 | 2 | 0 |
| The boundary: a store imported, a model call, a write, a call out in a reached file, a copied average, the invited view importing the folder, a job, the read door opened to a pure file | 8 | 8 | 0 |
| **Total** | **161** | **155** | **6** |

11 of the 161 are reviewer T's own breaks that no row had noticed before; all 11 are caught.

The six that got through were gaps in the tests. The code was right in each case.

| Planted | Why no row failed | The row added |
|---|---|---|
| closes counted under the 20-day average and not the 50-day | no fixture had a close between the two | a stock with one such close, and with one under both |
| the fund's window one session too long | nothing happened on that session | a fund's split on the day both moves start from |
| a problem inside the picture's days hidden by an older one | no fixture had both | two missing bars, and two splits with no ratio, one on each side |
| splits not read back to a level set in an earlier year | the row's level was set in the same year | a night in July 2027 and a level of December 2026 |
| splits not read on to a level set in the next year | the same | a level of 5 Jan 2027 on a December night |
| splits read only to the next session | the row's split was on that session | a split a week after the night |

The six were planted again on the code with those rows (`390efddc1`, 309 rows): **all six caught**. No product file differs between
the two commits and no test row was removed, so the others stand. Three of the boundary's eight ran only in this second run:
the first stopped on a wrong path in the list of bugs itself, not in the code.

One more red row was found by hand, on a trial merge with the Contrarian's open branch: the archetype read's guard lists each
file that names that folder, and the new row on the versions does. It is on the list now, and all 131 files of tests that read
the repository's tree, with this change's own, pass on Linux.

## What was not reviewed by a second model

The last two fixes (`1bd93c667`), made after the sixth session's report, were checked by their own test rows, the practice run
and the planted bugs. No fresh reviewer read them.
