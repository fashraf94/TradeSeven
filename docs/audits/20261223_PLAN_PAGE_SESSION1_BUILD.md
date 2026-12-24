# Build record: the plan page with "Play the pattern", session 1 of 2 (the screens)

**Date:** 23 Dec 2026. **Branch:** `claude/plan-page`, cut from `main` at `6fb987902`, with `main` at `260ed4637` merged in. **Switches:** `SHARED_RESEARCH_FORM_MODE` and `PLAN_PICTURE_MODE`, both still `'off'`. **Status:** draft pull request on Hold. The founder merges.

**V** = I ran it or read the named line. **A** = I assume it.

## 1. Verdict

| What the go asked to be proved | Result |
|---|---|
| A test for every row of the accepted state table | Each row, on the phone and the wide layout. All pass (V) |
| With the switch off, nothing changes | A whole-app build of `main` (`260ed4637`) and of this branch: the 66 files a browser is sent are the same byte for byte, file names included. Of the 63 debugging maps, 62 are the same. One quotes the changed copy file (section 6) (V) |
| With the switch on and no picture, the page is complete and asks for nothing | Held by rows, and by a row over the app's own code: one place draws the page, and it hands it no chart (V) |
| Three patterns, made by the server's own functions, never by hand | `naturalPullback`, `naturalBreakout`, `naturalTurn`, beside 49 more. A test makes all 52 again and compares (V) |
| The one drawing file's three bounds | Each held by a test (section 4) (V) |
| Planted bugs, one at a time, counted | 65 planted, 65 caught. One of them only after I had repaired a test (the review record, section 6) (V) |
| One fresh reviewer, and a second on the fixes | Both on Sonnet 5.6, read-only. No blocker. The review record has each finding |
| The full suite, once, in WSL, on the merged code | **1 failed**, 52,571 passed, 231 skipped, in 2,001 files. The one ran out of time in the League, in code this branch does not touch, and passes alone (section 5) (V) |

**What a player gets today: nothing new.** The form switch is off. With it on, a plan's page has its "What could go wrong" card beside Confidence, and no chart, until session 2 hands it the picture.

## 2. How it is built

Paths are under `src/components/CommandCenter/`.

| Part | Where |
|---|---|
| Prices and days turned into places on a chart. The only arithmetic | `hub/planChartModel.js` |
| The play as a function of one moment: how many days are on, which step is lit | `hub/planPlayModel.js` |
| The play's one clock | `hub/usePlanPlay.js` |
| The chart, its levels, a step's ring, the small stock-against-fund lines | `sections/PlanChart.jsx` |
| The chart's card, the bar, the steps, the states without a chart | `sections/PlanPlayer.jsx` |
| "What could go wrong" and Confidence | `sections/PlanSideCards.jsx` |
| The page puts them together. It takes `chart` as data, and the app passes none | `sections/PlanPage.jsx` |
| The new lines | `hub/hubCopy.js`, the group `chart` |
| The re-read's cap | `src/hooks/useHubPlans.js` |

- **`pattern` decides whether there is a play, never `state`.** With no pattern the server's own `line` stands where the bar would. The button says "Play the pattern" when `state` is `found`, and "Play the pattern so far" for anything else that plays.
- **The order is the picture's.** A step lights only when the candle of its own `day` is on the chart. A step with no day waits for the last candle. A day already passed is pointed back to, and no candle is taken away.
- **What a step adds to its ring** is chosen by `check`, for the eight checks on `main` today. An unknown check, or a step whose `holds` is empty, gets the ring on its day and nothing else.
- **The levels** come with the step that sets them and stay to the end. The play ends on the two tiles only when both hold a value. With one or none, it ends on its last step.
- **Reduced motion:** no frame is asked for. Play opens on the last frame and a step's button goes to that step.
- **A tile keeps an empty row under its price,** so session 2 can add a percent and nothing moves.

## 3. The re-read's cap

A run that says it is over while the tab is being read asks for the tab once more. If that second read is overtaken too, the hook now waits for the next ordinary read. The case is real: with the cap taken out, the new row reads the tab a fourth time instead of stopping at three (V). Phase 0 had marked it as assumed.

## 4. The drawing file's three bounds

| Bound (the go, answer 4) | Held by |
|---|---|
| (a) Positions, sizes and colors only, never text | `hub/planChartModel.test.js`: every value it returns, for every example at both sizes, at rest and in the play, is a number, a yes or no, a path or a color's name |
| (b) It never decides a fact | The same file: turn `holds` and only the ring's color turns; move `day` and only its place moves; turn every price over and neither does |
| (c) Every number a player reads is a `text` from the answer | `PlanPage.chart.jsdom.test.jsx`: every piece of text with a digit in it, and every label a screen reader is given, at rest, at each step and at the end, is one of the answer's own texts or sentences, a step's number, one of its dates, or an approved line around them |

The chart's one spoken sentence says "60 market days". Every example has 60, and a row holds that.

## 5. Guard additions

Exactly the ones in the accepted report's item 11 for session 1. Each is a named addition. No check is loosened.

| Guard | Added |
|---|---|
| `commandCenterHub.activity.guard.test.js` | `usePlanPlay.js`: one frame request, one frame cancel, and the one effect that stops it on leaving. The three new screens and the two models are held at no activity at all |
| `commandCenterHub.mount.guard.test.js` | `usePlanPlay.js`: `requestAnimationFrame` and `useEffect`, with what it must still refuse |
| `hubCopy.guard.test.js` | Every new line, word for word |
| `CommandCenterHub.plansTab.jsdom.test.jsx` | The three new screens on the list of files that may name the tab's words |
| `portfolioHub.flagOffBundle.test.js` | The six new files, on both of its lists of what must not be in a build with the switch off |
| `src/theme/tokens.guard.test.js`, `motion.guard.test.js` and their two baselines | The six new files, each at zero |

One existing row was changed, because the approved title changed: in `CommandCenterHub.plansBoard.jsdom.test.jsx:240` the card "What would prove it wrong" is now "What could go wrong". The run's own boxes still say "What would prove it wrong": the go does not name them. A question in the stop report.

**The full suite asked for no other list.** Run on `587f80b14`, Node 20.20.2, `TZ=UTC`, 8 workers.

**The one failure.** `src/components/League/backing/backingDark.test.jsx`, the row DARK-M1. Its message is "Test timed out in 5000ms": it took 5,115 milliseconds, and no check in it failed. The machine was busy: the suite took 13 and a half minutes. I ran that file alone, twice on this branch and once on `main`, and all 64 rows passed each time, the whole file in about three seconds. The suite was not run a second time: the go says once.

## 6. The build with the switch off

An explicit production build of `main` (`260ed4637`) and of this branch (`587f80b14`), each from its own clean copy.

| | `main` | This branch |
|---|---|---|
| Files a browser is sent | 66 | 66, the same names and the same bytes |
| One hash over those 66 | `a58c98166d0c97e2…` | `a58c98166d0c97e2…` |
| Debugging maps | 63 | 63. 62 the same, one different |
| One hash over all 129 | `06010b1f8094ea7d…` | `2ec8c093ebdb4d5b…` |

"Play the pattern" stands in none of the 66 files. The commits after `587f80b14` change only `docs/`.

The map that differs, `CommandCenterHub-*.js.map`, holds a copy of the source for debugging. Everything in it is the same but the text of `hub/hubCopy.js`, where the new lines were added. No code a browser runs is different. The Plans tab's record counted the 66 files and not the maps.

## 7. Every line as built

New lines, in `hub/hubCopy.js`. All are the report's drafts as the go changed them.

| Where | Line |
|---|---|
| The bar | "Play the pattern" / "Watch it step by step" · "Play the pattern so far" / "See how far it got" · "Pause" / "Tap a step to jump to it" · "Keep playing" / "Tap a step to jump to it" · "Play it again" / "Or tap any step" |
| Leaving the play | "Back to the plan" |
| A step | "Holds" · "Does not hold" · nothing when it is not known |
| Names on the chart | "Target" · "Stop" · "Last close" · "20-day average" · "50-day average" · "20-session high" |
| Beside the chart's name | "From the close on Mon Dec 21." |
| The wrong-if line | "Below here the idea is wrong" · "Above here the idea is wrong" |
| Under the chart | "Prices before Wed Aug 12 are restated for a stock split." · "Setup first found on Mon Dec 14." |
| The risk card | "What could go wrong" · "If that happens, the idea is wrong." · "CPVL reports next on Thu Jan 28." |
| The chart on its way, or failed | "Loading the chart." · "The chart could not be loaded." and "Try again" |
| No chart | "Your agent has no archetype yet, so there is no pattern to show." · "Your agent's archetype has no pattern to show here yet." · "This stock's price history is too short for the chart." · "Some of this stock's past prices are missing or cannot be trusted, so there is no chart." · "The chart could not be made from the latest prices." |
| For a screen reader only | "Price chart of Northline Grid, 60 market days to Mon Dec 21." · "Step 3. It dipped to its 20-day average." and then the step's own sentence |

Left out as ruled: "The answer comes {day}" and "The plan ends". "20-session low" was kept by the go, but nothing in session 1 draws it: it belongs to the level groups of session 2.

## 8. Choices I made that the go does not name

| Choice | Why |
|---|---|
| A test's date that has come is no longer marked on the chart. Its sentence stays in the risk card | The mark stands ahead of the last candle. For a day that has passed that would be false |
| While a step is lit, the dated line stands on that step's own day | At the pullback's step 3 the ring was on Dec 18 under a label that said Dec 21 |
| In the play a step says "Holds" only from the moment it lights | The list would otherwise give the end away before the candles are on |
| On the wide layout a step that fails says "Does not hold" under its large heading | "It dipped to its 20-day average" stands large, and for a plan that is waiting it is not so |
| With reduced motion the one button goes on by a step at a time after the first press | It was a button that did nothing at the end |
| Only while the play runs, the page's head is dimmed | The mockup's own. It ends with the play |
| With no picture, "What could go wrong" and Confidence stand side by side | An empty place where a chart would be looks like a fault |
| A stop with no target is a line and no box | A box closed on one side looks like a target |
| The mark on the chart for a step nobody could judge is a dashed ring | It is neither gold nor red |

## 9. The local page, the pictures and the recordings

Outside the repository, for the founder: one page that opens from a file and makes no request, 262 pictures (each state at 1440 and 390 wide, at rest, at step 3 and at the end), and six recordings, the three patterns at both widths. The recordings are of the page's own play, taken frame by frame. Each opens and plays in Edge (V).

## 10. What is session 2's

The read of the picture and the request for it · the percents · the page's tabs · the level groups, the key levels and the bands · the prices of the last close and the averages, which have names and no number here because the answer sends no text for them · the two waiting lines for a step that was not judged · the archetype half of Confidence · the gold strip on the board.

## 11. Not checked

- The page inside the running app with the switch on. It was drawn by its own tests, by the hub's own tests without a chart, and on a local page in Edge.
- Safari, a real phone and a real screen reader.
- A stock whose real picture holds something no example does.
- Whether a player understands the play. Nobody but me has pressed it.
