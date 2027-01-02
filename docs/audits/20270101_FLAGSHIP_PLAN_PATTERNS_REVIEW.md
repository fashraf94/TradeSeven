# Flagship game, build 3, first part (the plans rest on chart patterns): review record

Branch `claude/flagship-vs-computer`, on top of `claude/flagship-screens` at `c65706e00` (pull request 1283, on Hold). January 1, 2027 (US Central).

Flash, after playing build 2: a plan's boldness should rest on factors one can look back on, bold plans on riskier chart patterns, safe ones with an eye on the sector and SPY, with a reason for each price, and the pattern replay of Ideas in the plan or on the chart. `docs/FLAGSHIP_GAME_RULES.md`, version 4, says every rule of it.

NON-FENCED. No fenced file is edited and none is called that was not before, no switch is added or flipped, no prompt is touched, nothing is called and nothing is saved. Of the app's own files one test changes: `src/components/CommandCenter/commandCenterHub.mount.guard.test.js:1179-1184, 1197, 1212`.

## 1. Verdict

| Question | Answer |
|---|---|
| Is the review that BUILD_RULES section 2 asks for done? | **No.** This is the builder's own check. The change is over the limit (76 files), so fresh readers who try to prove it wrong are owed before it may merge. They read the whole build once the real past week is in it; until then it is a draft on Hold. |
| Do the patterns say the same as the app's? | VERIFIED for the three it shares with Ideas: `api/_utils/setupEvaluator` and `src/flagship/patterns.js` found the same ones on 289,217 real mornings. |
| Does every sentence about a plan fit its chart? | VERIFIED on 140 weeks played by dice and on 1,600 replays (eight patterns, forty stocks, five mornings). One sentence said too much about a chart nobody has read, and the average under a replay could read one cent off its step. Both are mended and have a test. |
| Does anything of it reach the app outside the game? | VERIFIED: section 4. |
| Do the patterns make a plan better? | No. Section 3. They are reasons for its prices, not a promise. |

## 2. What was checked, and how

| Check | Result |
|---|---|
| The game's own tests | 1,349 in 29 files pass |
| The app's guards on imports, flags and agents | 365 in 11 files pass |
| `npm run lint:gate`, `vite build` | pass |
| A whole week with real taps in a real browser | phone (390 wide) and desktop (1440 wide): no error, 726 to 590 on both |
| The new screens by eye | phones of 360 by 640, 360 by 740 and 390 by 844, desktops of 1280 by 720 and 1440 by 900 |
| Planted mistakes | 1,405 mechanical ones, one at a time in a copy: the rules 530, the sentences and the replay 638, the screens and the Record 237. What got through and changes something for a player has a test now. In the screens most of what got through is a height, a gap or an icon's width |

The builder's own planted mistakes say little about the tests: in build 2 the tests noticed only 9 of the first 70 that somebody else wrote. Writing such mistakes is the first thing the fresh readers are for.

## 3. What real days do to these plans

79,864 mornings of about 500 large US stocks, 2013 to 2018, each day counted from the last close, a normal day as `api/volatility/thresholds.js` measures it. The average of all those stocks stands in for SPY and for every sector fund. What a safe plan watches is not in it.

| | Mornings with a pattern for it | Banks | Gets out | Runs to the close | Ends above its start, with a pattern and without |
|---|---|---|---|---|---|
| Safe | 45.9% | 11.6% | 43.7% | 44.7% | 42.4% and 43.1% |
| Balanced | 38.3% | 5.9% | 20.9% | 73.2% | 47.7% and 48.3% |
| Bold | 16.5% | 1.9% | 8.0% | 90.1% | 46.9% and 49.3% |

So on real days most plans run to the close, and few bank. Corrected on January 2: this said the sample week was much livelier. It has about as many bombs (one normal day up on 13.5% of its 200 stock-days, 13% of real ones), but three of four of its stock-days end higher, so hardly any plan gets out there and its teams make far more points. How a normal day is measured decides how often a bomb goes off, and that is to be settled on a real past week.

## 4. What reaches the app

- "Play the pattern" is the player of Ideas: five files under `src/components/CommandCenter/`, imported as they are by one file of the game, `src/components/Flagship/parts/PatternPlay.jsx`. Two guards name them: the game's (`src/components/Flagship/flagship.guard.test.js`) and the app's (the mount guard above, ten rows added and none changed).
- The game's guard follows every import that is not put off, from `src/main.jsx` on: no file of the game is among them, and none from `src/screens/LeagueScreen.jsx` on either.
- Two builds compared, before and after: the app's main file grows by 54 bytes, its list of files to load ahead and two names it shares. The player moves out of the Command Center's file into one of its own (85 kB), which both load. No other file of the app changes its size.

## 5. Named, not mended

| What | Why it stays |
|---|---|
| Rivals play Balanced all week | In the sample their plans were never theirs. Mended for real weeks in the second part: there each rival's own coach writes them. |
| A chart needs 55 days, and the replay 60 | The sample has them. For a stock that is new on the market the page says "Nobody has read its chart yet", and its plan goes by the usual distances. |
| The lines are those of the evening before | A real stock that opens with a gap can start past some of them; the sample has no such gap. In the second part a plan counts from the opening price on a stock's first day, and on a later day it ends at the opening price when that is past its get-out or bank price. |

## 6. Found after the push

GitHub's run on `9d02075c8` failed in one test of the app's, `api/_utils/researchUniverse.boundary.test.js`: a comment in `src/flagship/sample/slate.js` named a file that only its own module may name. The guards run here before the push did not include it. The second part takes the name out, and before its push every test of the app that reads the whole source tree was run (`docs/audits/20270102_FLAGSHIP_REAL_WEEK_REVIEW.md`, section 4).
