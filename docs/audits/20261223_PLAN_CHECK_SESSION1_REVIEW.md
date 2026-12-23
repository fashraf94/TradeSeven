# Beta task 3.2, the check on a followed plan: session 1's review record

Date: 22 Dec 2026, US Central. Branch `claude/plan-check`. The build record is
`20261223_PLAN_CHECK_SESSION1_BUILD.md`; its section 4 holds the questions for the founder that this review raised.

## 1. The verdict first

| Check | Result |
|---|---|
| A fresh session on a different model reviewed the build, read-only | Yes: Opus, on a full copy of commit `e0380d1b0` with no git history, with the rulings and the build prompt word for word and none of the builder's reasoning |
| What it found | No blocker. 16 "should fix" and 7 notes: 23 findings. It looked for an input that lets a model end a plan and found none |
| Each finding checked by a second reader told to refute it | Yes: Sonnet, on the same copy. 13 confirmed, 6 confirmed in part, 4 refuted |
| What was done | The 19 findings confirmed whole or in part: all changed in code; four of them also leave a question for the founder, because the fix needs words or a rule only the founder can give (R-5, R-7, R-9, R-15). The 4 refuted findings: 1 left as it is (R-17), 3 changed anyway (R-19, R-21, R-22) |
| The reviewer's planted bugs | 16 planted, 8 not caught by the tests as they were (B1 to B8). All 8 now have a row and are in the battery |
| Planted bugs on the final code | 126 planted one at a time on a copy of the final commit (`c88281ca5`): 126 caught, 0 not caught, 0 crashed |
| Limits broken by the reviewers | Two, both small and both reported by the reviewer that made them: files written to the session's scratch folder, outside the copy under review (section 6). Nothing in the repository was touched by either |

## 2. How the review was run

- **The copy.** A full archive of commit `e0380d1b0` (all 7,110 files) in a scratch folder, with no git history and no
  build record in it. A partial copy would redden the whole-repository guard tests.
- **The brief.** The build prompt's rules and the founder's rulings word for word, the Phase 0 report, the folder to
  review, and the limits: read-only on the repository, no network, no database, no model, no git write, scratch files
  only inside the copy. The brief gave no summary of what the builder believed was right.
- **The reviewer** read the code, wrote its own probes against `runCheck`, and planted 16 bugs of its own choosing.
- **The second reader** got the 23 findings, the same letters, and the instruction to refute each: run the input, find
  the letter the finding names, and say whether the letter is in fact broken.
- **The builder** then fixed what stood, in commit `6b78307ec`, merged main, made one further change the merge showed
  was needed (`c88281ca5`, section 5), and ran every planted bug again on the final code.

## 3. The 23 findings

"Letter" means the sentence of the build prompt, the rulings or the accepted Phase 0 report that the finding rests on.
Where a finding quoted a model-style sentence that the check now removes, the sentence is described here, not printed.

| # | The finding, in short | Second reader | What was done |
|---|---|---|---|
| R-1 | After a split whose stored ratio is a rounded number (1 for 3), a close exactly at the level did not end the plan, or ended it with the wrong word ("below" where "at" is right) | Confirmed in part: the misses stand; one example was display rounding only | **Fixed.** The restated level is now a cent value, rounded half up in whole-number arithmetic, and the same cent value is tested and shown. Rows for ratios 1/3, 1/6, 1/7 and 4/3 |
| R-2 | The model's own sentence could tell the player that the plan had ended or that the wrong-if was met, and could be several sentences | Confirmed | **Fixed.** A sentence that speaks of the plan, the wrong-if or the player, or that is more than one sentence, is refused and code's line is shown. Step two's instructions say so too. Rows on the line, the update and "what we know" |
| R-3 | One report that never got its figures used up the three brought-forward checks, so the stock's own report got none | Confirmed | **Fixed.** Each gap counts its own three checks, by its name, stock and report |
| R-4 | A report on the day the player followed the stock was ignored, though the wake job wakes a check for it | Confirmed | **Fixed.** A report counts by the wake job's own rule. The case shape page changed with it |
| R-5 | A price test that cannot run (a split with no ratio, a not-trusted day) was shown as "Nothing new", and the plan became `holding` | Confirmed in part: stands for those two; weaker for a missing middle day, where the letter was met | **Fixed as far as a ruling allows; a question.** The result is now `data_gap`, named for its cause, with no line, because none is approved. A missing day is now tested when its price comes in. Build record, question 2 |
| R-6 | An unusual move on a strained plan's rest check was lost: not read by the next check, and its approved line not said | Confirmed, and shown also after a budget refusal and a failed reading | **Fixed.** A move stays new until a reading that finished; a rest check with a move says the approved "moved" line, once |
| R-7 | A strained plan with a gap that lasts stayed on its rest check for good and never read the news again | Confirmed: two accepted sentences conflict; needs a ruling | **Fixed as built, and a question.** A plan never rests two checks running. Build record, question 4 |
| R-8 | "Five calm market days" could take eight, because a rest check that held items was not counted | Confirmed | **Fixed.** A rest check counts as calm ("paid or free") |
| R-9 | After three brought-forward checks only a late report became a standing gap; the others lost their line and the player was shown nothing, even when an item had been found | Confirmed | **Fixed in part; a question.** The update now carries the items with no line. What line to say is the founder's: build record, questions 1 and 8 |
| R-10 | A refusal because too many reservations were open at once was told as "This month's research budget is used up" | Confirmed in part: the line was false; the reason code alone was within rule 6 | **Fixed.** Its own gap name, the "could not finish its reading" line, and the check is tried again the next market day. Build record, question 7 |
| R-11 | The record did not hold what a search found, nor the question asked | Confirmed in part: pages a verdict rested on were kept; the others and the question were not | **Fixed.** The record holds the question and every found page's title, link, source and date |
| R-12 | Headlines past the twentieth were marked as seen when the reading failed | Confirmed in part: the behaviour stands; the letter is Phase 0's, not the one quoted | **Fixed.** They are marked only when step one finished |
| R-13 | The record said a headline was handed to step one when it was not | Confirmed | **Fixed.** The flag is set from what was really sent |
| R-14 | When the sector fund's symbol changed between two checks, the fund's "move" compared two different funds | Confirmed | **Fixed.** No move is stated when the symbol changed. A split of the fund or of SPY is still not restated: a known limit for session 2's reader (build record, section 7) |
| R-15 | A model's sentence about reported figures did not have to say "earnings per share"; and the words code puts in `{title}` and `{publication}` for a report and a move were never approved | Confirmed | **Fixed in part; a question.** The sentence must say "earnings per share" or is refused. Code's own filler now says "earnings per share". The filler words are the founder's to approve: build record, question 3 |
| R-16 | Eight small planted bugs were not caught by the tests | Confirmed: all eight planted again by the second reader, all green, with a control that failed | **Fixed.** A row for each (section 4) |
| R-17 | "No report is missed" in the collision test is stronger than the test shows | **Refuted:** the test does what addition 5 asks; the second reader ran a check whose own read lacked the report, and the next check picked it up | Left as it is. The cases the reviewer had in mind were R-3 and R-4, both fixed |
| R-18 | A read-through found beside a gap added an entry to "what we know", though the result was `data_gap` | Confirmed | **Fixed.** An entry is added only when the result is `read_through` or `strained`. That such a check leaves the health as it was follows ruling 7's order: build record, question 4 |
| R-19 | A search was made for a flagged move even when a flagged headline with its own text sat beside it | **Refuted, arguable:** ruling 4 allows it; Phase 0's wording does not | **Changed anyway** to Phase 0's wording, which costs less. Build record, question 9 |
| R-20 | A large move whose sector fund's move is not stored read "Nothing new" | Confirmed | **Fixed.** It is a gap by name (`moves_not_stored`). It has no approved line: build record, question 2 |
| R-21 | A headline could be paid for twice if the vendor left it out of one read and returned it in a later one | **Refuted:** the code followed Phase 0's words | **Changed anyway.** A headline once read stays read; the list holds 300 and the ones no longer returned leave first |
| R-22 | The "no clock" guard missed a clock inside a template literal and a bare `Date()`; the "where a hit is made" guard skipped `check.js` | **Refuted as a breach:** the shipped code had neither; the holes were real | **Changed anyway.** All three holes closed, each with a planted bug |
| R-23 | The replay "prints" nothing (a test only compared a line); and a one-letter quote was accepted | Confirmed in part: the first stands; no letter sets a least length | **Fixed.** The replay's test prints the line each run. A quote under ten characters is refused (the builder's choice of ten) |

**What the reviewer checked and found sound:** only code ends a plan (it tried 24 more model sentences of its own); no
text that failed a check is kept anywhere; paid-step failures become gaps; the price test's days, first hit and
one-cent-short cases; the number rule on sentences; `intervals.js` with the input left out; the next check's date; the
approved lines word for word; the fixture's hand counts; one check for one plan and one night.

## 4. The reviewer's planted bugs

Sixteen, of its own choosing. Eight were caught by the tests as they were (B9 to B16). Eight were not:

| # | The planted bug | What it would have done | The row that now catches it |
|---|---|---|---|
| B1 | the not-trusted list is asked from the last day tested, not from the level's day | check.test.js > the "not trusted" list is handed in by the caller: listed days, or a list that was not read, make the price test a gap by name; another kind of wrong-if never asks |
| B2 | the level is restated only for splits after the last day tested | free.test.js > a split before the last day tested still restates the level: the level is always restated from its own day |
| B3 | a day whose price is not in is marked as tested | free.test.js > a day whose price was not in is tested when it comes in, however many later days were tested meanwhile |
| B4 | the price test is skipped on a strained plan's rest check | check.test.js > code's price test does not rest: a close at the level on a rest turn ends the plan |
| B5 | the sentence's numbers may come from any handed item | check.test.js > a number that is only in another item's text removes the sentence |
| B6 | an unreadable step-one answer is kept in the record | check.test.js > an answer that could not be read is kept nowhere: not step one's, not step two's, not a refused claim's |
| B7 | a report is marked read after a refused reservation | check.test.js > the record marks as handed only what step one was really sent: not what did not fit in twenty, and nothing when no call was made |
| B8 | the search's cost is left out of the check's cost | check.test.js > a search is recorded as it was asked, with each page it found, its source and its date (rule 10); its cost is in the check's cost |

The second reader planted B1 to B8 again, one at a time, and confirmed that each was green then and that each did real
harm on an input: B1 and B2 would have ended a plan that should not end.

## 5. One more change, after the merge of main

Merging main showed a red row in a test this branch's own runs had not included: the setup scan's guard that only the
scan may read the "not trusted" list (`api/_utils/setupScan/setupScanImportGuard.test.js`). The price test read that
file directly. No ruling names that guard, so it was not edited. The pure check now takes the list's answer from its
caller, as it takes every other reading, and with none handed in a price wrong-if is a gap by name, never tested on a
guess. Two planted bugs were added for it. The guard entry session 2 will need is the build record's question 5.

This change was made after the fresh review, so the reviewers did not see it. It is 2 lines of logic in `free.js`, one
passed-through input in `check.js`, and the replay's builder for it; its rows and planted bugs are in the final runs.

## 6. Limits the reviewers broke

Both were told to write nothing outside the copy under review.

- **The reviewer** wrote five scratch items into the session's scratch folder beside the copy: a backup of the folder
  it was planting in, a backup of `intervals.js`, one kept file, its planting script and that script's output. It
  listed them itself. They were its working backups; none is in the repository.
- **The second reader** wrote one file of file hashes to the same scratch folder, noticed, and deleted it. It reported
  that itself.

Neither made a network, database, vendor or model call or a git write, by their own reports; the copy has no git and
no credentials in it. Both left the copy's files matching their before-state, which the second reader checked by hash
for 17 files and the builder did not rely on: the fixes were made in the real worktree, and the final battery ran on a
fresh copy of the final commit.

## 7. Planted bugs on the final code

Every planted bug was run again after the last change to the code, on a full copy of commit `c88281ca5`: the
builder's 79 (twelve re-cut to fit the changed code), the reviewer's B1 to B8, 37 written for the fixes above and 2 for
section 5's change. **126 planted, one at a time, on a copy of the final commit: 126 caught, 0 not caught, 0 crashed, 0 not planted. Baseline 312 tests, exit 0.** The table by rule is in the build record, section 11.

The review's own probes were not re-run by the reviewers on the fixed code: each confirmed finding has a row in the
tests that fails on the old behaviour (its planted bug is the proof), and that is what stands in for a second look. A
reader who wants an independent second look at the fixes should ask for one before session 2's go.
