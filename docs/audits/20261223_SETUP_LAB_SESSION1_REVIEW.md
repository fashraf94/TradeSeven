# The offline setup lab, session 1: review record

Date: 23 December 2026. Branch `claude/setup-lab`. Build record: `docs/audits/20261223_SETUP_LAB_SESSION1_BUILD.md`.

## Verdict

| Question | Answer |
|---|---|
| Who reviewed | One fresh session on Sonnet 5.6, read-only, on a full copy of the branch at `c6094d102` |
| Blockers | None |
| Findings | 14. 12 fixed in code with a test each, 1 fixed by re-running on the final code, 1 part-fixed and part written down as a limit |
| Outcome numbers found anywhere in the lab | None |
| Bugs planted by the reviewer | 33: 24 caught by the tests, 9 got past them |
| The 9 that got past, planted again on the final code | All 9 now caught |
| Bugs planted in the fixes themselves | 19, all caught; 1 change that alters nothing, planted as a control, passed as it should |
| What the reviewer did not do | Run the real input, lint, or the full suite. Those are in the build record |

## How the review was run

The reviewer was given the build prompt word for word, a full `git archive` copy of the branch (so whole-repository guard tests read true), and the two parity files from the run on the real prices. It was told to change nothing outside its copy. It read the code against nine questions (look-ahead and outcomes, "not known is said", exactness, the card form, the runner and independence, parity honesty, the fence test, planted bugs, claims and comments) and planted bugs one at a time, restoring each.

## The findings and what was done

| # | Finding | What was done |
|---|---|---|
| R1-1 | A reading that says itself whose prices it reads (the sector fund's move, its place, the relative strength, the swing's rank) gave a silently wrong number when put inside another reading: it ran on the stock's prices | **Fixed.** Such a reading is refused inside another, with a line saying what to do instead (`readings.mjs`, `paramOf`). Six test rows |
| R1-2 | A reading built over the relative strength was remembered per session, but the fund's trust depends on the night asked, so the answer could depend on what was asked before | **Fixed** by the same refusal. One row asks in both orders and gets the same answer |
| R1-3 | The MACD crashed when its first average was longer than its second | **Fixed.** It needs the longer of the two; before that it says "too few sessions". One row |
| R1-4 | A stock with no price that night could fire a card that names no window of its own and reads only SPY | **Fixed.** Every card asks about the night itself. One row, which also counts the fires |
| R1-5 | The sector fund's place did not require all 11 funds in the input | **Fixed.** With one missing it is "not known", with its reason. One row |
| R1-6 | Nights a card could not be judged on for any stock were counted as nights of no fires in "fires per night" | **Fixed.** The median and the highest are over nights the card could be judged on; the table says how many those are. One row shows the difference |
| R1-7 | Exactness was lost through a level made from another reading (`times`, `plus_ranges`, the two distances) | **Part fixed.** `times` now carries the exact value, so "volume at least 3 times its average" is a tie when it is one. The other three are made from the number as shown, the way the scan's evaluator makes them, and each says so in its description. One row |
| R1-8 | Fire rows carried no stamp, and nothing recorded the cards as run | **Fixed.** The rows file opens with a line saying which input, which lab, which cards, how many rows and "untested"; a fourth file keeps the cards exactly as run. One row |
| R1-9 | The two classes that explain a difference from Astra's count were not verified: a classifier that over-explained would have passed | **Fixed.** A split class now needs Astra's own reader to have restated a split in that same symbol's window; a tie class needs a tight-day card and the tight-day test itself to say the two different things, in the right direction. Anything else is "unexplained". Two unit rows, two rows for a fund's and SPY's split |
| R1-10 | The saved scan parity file predated the last code change | **Fixed** by re-running both parity runs once on the final code. The numbers in the build record are from that run |
| R1-11 | One terminal line was unclear, and "lab could not judge, Astra says no" was not counted | **Fixed.** Both cells where neither side fires are counted and printed, and they are in the build record |
| R1-12 | The fence test could be slipped past: a comment inside an import, a dynamic import, more file-writing calls, more clocks | **Fixed.** The fence now reads imports with the repository's own code parser, refuses a load it cannot follow, allows a lab file only named readers of the file system (two writers for the three files that write), refuses any mention of `Date`, timers and file times, and checks that nothing else under `scripts/` names the lab. Planted rows for each. What it does not claim is in its header: code written to hide from a reader of source |
| R1-13 | Nine planted bugs got past the tests | **Fixed.** A test row for each; all nine planted again and caught (table below) |
| R1-14 | A condition's label could say a card "works"; a wrapper's size had no bound | **Fixed.** Labels are checked like names; a wrapper may reach at most 250 sessions back, and a card may unfold into at most 5,000 comparisons. Five rows |

## What the reviewer confirmed right

- No outcome number anywhere: no return, ending, win or loss in any table, row or log.
- Deciding whether a card fires reads nothing dated after the night.
- Both Trend Follower cards match the product's rule set line by line, and about 20 of Astra's cards were read side by side with the hand-written code.
- The independence rule matches the scan's `case.js` line for line.
- The scan parity compares the lab against the scan's saved rows, not against itself.
- On the real data: all 1,494 split differences have a restated split, and all 80 tie differences are exactly equal as decimals.

## Planted bugs

The reviewer's 33, by result, then the nine that got past, planted again on the final code.

| # | Planted bug | In the review | On the final code |
|---|---|---|---|
| 1, 2, 5 to 18, 20, 21, 24 to 26, 31, 32, 35 | (24 bugs across readings, the input reader, cards, the runner, parity) | caught | not planted again |
| 3 | A close level with the level counted as above it when a tie does not count | got past | caught |
| 4 | Two sector funds level with each other pushed apart | got past | caught |
| 19 | The relative strength never asks whether the fund's window is held | got past | caught |
| 22 | Any "could not be judged" classed as a split | got past | caught |
| 23 | Any tight-day difference classed as a tie | got past | caught |
| 27 | The oldest session's split answer not asked | got past | caught (stock and fund) |
| 28 | An average range of zero read as a distance of 0 | got past | caught |
| 30 | An unknown level inside a count of closes ends the count | got past | caught |
| 34 | "No price tonight" not said | got past (the reviewer judged it changed the reason at most) | caught |

Numbers 29 and 33 were the reviewer's own blanks (33 was a control that changes nothing).

Planted in the fixes, on the final code, 19 in all, every one caught: a fund-bound reading accepted inside another (two ways); the MACD needing the second average only; a place among fewer than 11 funds; `times` dropping its exact value; a card with no window not asking about tonight; a label saying the card works (two ways); a wrapper of any reach; no bound on comparisons; unjudged nights counted as nights of no fires; the rows' first line not saying "untested"; a split class with nothing restated; a tie class for any card, or without the direction; the exact tight-day test dropping ties; a tie asked without all seven bars; a fund's split looked for on the stock's window; the fund's oldest split answer not asked.

## What this review does not cover

- Session 2 (variants, suggestions, the memory of what was tried) has its own review and its own record.
- The reviewer read the file loader lightly and did not open the two guard files outside the lab.
- Floating point against exact decimals was reasoned about, not fuzzed.
