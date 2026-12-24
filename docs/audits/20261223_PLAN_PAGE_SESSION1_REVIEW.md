# Review record: the plan page with "Play the pattern", session 1 of 2

**Date:** 23 Dec 2026. **Branch:** `claude/plan-page`. The build record is `20261223_PLAN_PAGE_SESSION1_BUILD.md`.

## 1. Verdict

| Check | Result |
|---|---|
| Fresh reviewers | Two, both on Sonnet 5.6 and read-only, each on a sealed copy of the code, each given the go and the build prompt word for word. The second read only the fixes |
| What the first found | No blocker. Three "should fix", three small ones, five notes |
| What the second found in the fixes | Nothing wrong. Three gaps in the tests, three notes |
| What was done | Every "should fix" is fixed, each with a test. What is left is in section 5 |
| Planted bugs | 65 planted, 65 caught. One of them only after I had repaired a test (section 6) |

As the go set it: one fresh reviewer, and a second on the fixes. I checked each finding against the code before changing anything, and no third reader was asked to refute them. After the second reading only tests changed, no code (section 6).

## 2. How it was run

| Reviewer | Looked at | Code |
|---|---|---|
| 1 | All of it, by nine lenses: the rulings line by line, truth on the screen, every state, the play and its clock, keyboard and screen reader, the switch, the re-read's cap, the tests, the guards | `373ea08b6` |
| 2 | The fixes, and what they could break | `22a8a70e6` |

## 3. What the first reviewer found

| # | Found | What a player would have seen | Now |
|---|---|---|---|
| 1, should fix | A test's date that has passed was still marked ahead of the last candle. A followed plan does not end on its date, so the server can send it (CONFIRMED on the server's own functions) | "Fri Dec 18" standing in the future, on Dec 21 | No mark, and no line beside it. The sentence stays |
| 2, should fix | The stock-against-fund lines were on the list before any candle was drawn, and also under a step that was not judged (CONFIRMED) | The end of the comparison before it began. Two lines under "Comes after the step before it" | They come with their step, and only when it was judged. The brackets and brighter averages on the chart follow the same rule |
| 2, the same check | Each step said "Holds" from the first moment | The end given away before the candles | Said from the moment the step lights. At rest a screen reader still gets all of them |
| 3, should fix | Eight of the reviewer's nine planted faults in lines, colors and places went unseen by my tests, which read words and marks (CONFIRMED) | Nothing: a gap in the tests | Rows for the lines, the colors and the places. All eight are now caught |
| 4, minor | With reduced motion, the button at the end did nothing, and "Keep playing" jumped from step 2 to step 5 (CONFIRMED) | A dead button | At the end it goes to the first step, and from there on by one step a press |
| 5, minor | Turning a phone, or a window that crosses to the other layout, starts the page afresh | A play that was running is closed | As it is. The whole Command Center does so today. No clock is left running |
| 6, minor | The price tags on the phone were probably too narrow over $100 (CONFIRMED by measuring in Edge: 2 pixels short at $121.35, 14 at $1,456.20) | A price at the very edge of its tag, or past it | The column is wider, and wider again for a longer price. Measured at both |

Also changed from the notes: on the wide layout a step that fails now says "Does not hold" under its large heading.

## 4. What the second reviewer found

| # | Found | Now |
|---|---|---|
| 1 | No test held that an unjudged step adds nothing to the chart itself | A row |
| 2 | "Holds" before its step was tested while the play runs, not while it is paused | A row |
| 3 | The wider column on the phone, and the room for a long stop, were not tested | Two checks |
| Also | A fault of the reviewer's in the clock (a press with reduced motion switched on midway) went unseen. It would have harmed nothing | A check |
| Also | One row that reads all of the app's code passed its five seconds on a busy machine | It reads the code once, and has a minute |

## 5. Left as it is

| Point | Why |
|---|---|
| A step nobody could judge has its heading and no sentence, so the large words "It adds a sector you do not cover" stand alone, in white and with a dashed number | Section 5 of the build prompt: no sentence until the server sends one. Its two waiting lines come with session 2 |
| A plan that is found but has no stop and target (T9, D8) says "That sets the stop and the target" in large letters, with "Does not hold" in red under it on the wide layout | It follows the server's heading and its `holds`. On the phone the server's own sentence stands there instead. A question in the stop report |
| Once a test's date has passed, the page's head still says "Answer by Fri Dec 18" | It is the row's own line, from the server. A question in the stop report |
| "Look only" is not on the page when there is no picture at all | The rule is "wherever the pattern is shown", and nothing is shown |
| "and a breakout on the same day" stands alone, in small letters | It is the server's line, drawn as sent. A question in the stop report |
| The drawing file compares the plan's date with the last day | It decides whether there is a place for the mark, not a fact. No word or number comes out of it. Named in the stop report, because it is close to the letter of answer 4 |
| Within one day of a plan being made, its date can be ahead of the picture's night while the row already counts to the next report | The mark would then have the next report's words beside it. The row's own words are drawn as the go says. Rare, and read from the code only |
| With reduced motion the button says "Keep playing" though nothing travels | The approved words. It does go on |

## 6. Planted bugs

One at a time, on a copy of the merged code (`9f940e5b1`), each put back before the next. "Caught" means a test's own check failed. A run that crashed or timed out would not have counted. There was none.

| Whose | Planted | Caught in the last round | After |
|---|---|---|---|
| Mine, on the first code | 43 | 42 | 43 |
| The first reviewer's eight that my tests had missed | 8 | 8 | 8 |
| Each fix from the first review, taken out again | 9 | 9 | 9 |
| The second reviewer's five that my tests had missed | 5 | 5 | 5 |
| **All** | **65** | **64** | **65** |

| What they broke | Planted |
|---|---|
| The chart: places, colors, lines, tags, the wrong mark or none | 25 |
| The play and its clock: order, the end, pausing, leaving, reduced motion | 13 |
| What the page says and shows, and when: names, tags, numbers, sentences, labels, focus | 19 |
| The re-read's cap | 2 |
| The guards: a second clock, a second frame, a changed line, a changed example, a raw color, a style made too early | 6 |

**The one that got through.** "Reduced motion still plays" was caught before the second review and missed after it. Closing that review's gap, I had put a new check in front of the old one in the same row, and the old one then tested a play that was already stopped. The two now stand apart, each on a play that is running. All seven clock bugs were planted once more on the repaired test and caught. The code was right each time.

The first time round, 41 of my first 43 were caught. The two others were gaps in my tests: five price tags crowded at the top edge, and reduced motion switched on while a play runs. Both have a row now.

**Who read what.** After the second reading only tests changed: five rows or checks, and the repair above. No reviewer has read those.

## 7. Layout, measured in Edge

61 states at 1440 and at 390 wide, on the final code: at rest, at each step, while it runs and at the end. Nothing is wider than the screen, no two pieces of text lie on each other, no text is cut, each price is inside its tag, and each button on the phone is at least 44 pixels high. The measuring was proved first on four planted faults, and found all four.
