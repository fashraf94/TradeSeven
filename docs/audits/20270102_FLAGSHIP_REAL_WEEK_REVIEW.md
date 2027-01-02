# Flagship game, build 3, second part (a real past week against the computer): review record

Branch `claude/flagship-vs-computer`, on top of the first part (`9d02075c8`, `docs/audits/20270101_FLAGSHIP_PLAN_PATTERNS_REVIEW.md`). January 2, 2027 (US Central).

Flash, after playing the sample week: "I would love to start building the cpu version." This part lets a player choose a real week that is over and play it against three teams of the computer. `docs/FLAGSHIP_GAME_RULES.md`, version 5, says every rule of it.

NON-FENCED. No fenced file is edited and no fenced function is called, no switch is added or flipped, no prompt is touched, there is no model call and no new route, and nothing is saved. No file of the app outside the game changes in this part.

## 1. Verdict

| Question | Answer |
|---|---|
| Is the review that BUILD_RULES section 2 asks for done? | **No.** This is the builder's own check. Both parts together are far over the limit, so fresh readers who try to prove them wrong are owed before the pull request may leave Hold. |
| Has a real week been played on real prices? | **No.** This session may not call the app or a preview, so every price in its tests and in its browser was made up. The first real prices come in on a person's own screen. What that rests on is in section 4. |
| Do the plan thread's conditions for the prices hold? | VERIFIED by tests, one by one: section 2. |
| Does the sample week still do what it did? | VERIFIED: it ends 726 to 590, every sentence and number of it is the same, and it asks nobody for anything. |
| Is it a fair game? | VERIFIED on 1,152 weeks: section 5. |

## 2. The conditions for the prices, one by one

| Condition | Where it is kept |
|---|---|
| The session never calls the route. Only a person's browser does, and only after choosing a real week behind `?flagship=1` | Every test answers from `src/flagship/__fixtures__/feed.js`. `src/components/Flagship/weeks.jsdom.test.jsx`: nothing is asked on the first page, in a whole sample week, or after going back to the sample |
| A fixed most-requests, in the code | `src/flagship/real/prices.js:26`, 100. `prices.test.js`: also with more stocks than today, and whichever weeks are played |
| At most 24 a minute for requests that reach the route, half a second after an answer the CDN served, both in one constant | The same line: 2.6 seconds and half a second. At 2.5 a 25th request could fall into the route's minute, whose two ends both count. Only the header's own word `HIT` counts as served by the CDN (`prices.js:37`) |
| Stop at the first refusal or failure, no second pass, the sample week with a line that says so | `prices.js:64`. Eight kinds of failure in `prices.test.js`, seven on the screen in `weeks.jsdom.test.jsx` |
| Memory only | `src/components/Flagship/flagship.guard.test.js:98-103`: one word of all that could save, send or write down anything is allowed in the whole game, `fetch`, once, in `prices.js`, for one address |
| No file under `api`, no database, no model call; the sample calls nothing | No file under `api` in the change. The guard above, and the sample played from its first page to its last bell |
| The pull request says what a week costs at most | Section 3 |

## 3. What one real week costs the price feed

100 requests, and **300 units when none of the answers is at hand**: 50 for the days of the 50 series and 250 for their bars. `src/flagship/real/route.test.js` counts it by running the app's own route, `api/stocks/historical.js`, inside the test with a made-up feed behind it. If the very last answer has no bars, the route asks the feed for days as well, and it is 301.

- **The price of a request**, 1 unit for days and 5 for bars, is from the repo's own count (`docs/audits/20261007_EODHD_CALL_CENSUS.md:147`) and from what a web search shows of the feed's documentation. Its site could not be opened from here, so that is not verified at the source.
- **The path:** `timeframe=5m` goes straight to the feed's bars (`api/stocks/historical.js:22-27`). It is not the way around that the route takes for one-minute bars. When the feed has no bars the route sends days, and the game stops there.
- **Another page load** costs 300 again at most. Within the hour the route still has the days; it keeps bars for five minutes only.
- **While a real week loads,** six requests a minute are left for the player's own charts. When they take more, the game gives way.

## 4. What was checked, and how

| Check | Result |
|---|---|
| The game's own tests | 1,515 in 42 files pass |
| The app's own tests that read the source tree: who may import what, which words and names may stand where | 12,901 in 162 files pass |
| `npm run lint:gate`, `vite build` | pass |
| Two whole real weeks with real taps in a real browser, on made-up prices | December 14 to 18 on a phone (390 wide), December 28 to 31 on a desktop (1440 wide): each stops where it should, stands still while it is paused, asks 100 times, and there is no error |
| Every screen by eye | 88 pictures: four moments of a real week, phone and desktop. Two things did not look right, team names that were cut and a cup nobody has played in, and are mended |
| Prices that stop, at request 12 and at request 70 | the sample week is back, the line on top says at which stock, and nothing more is asked |
| The app's own price route, run inside a test with a made-up feed behind it | a whole week passes at the game's pace and is never turned away. Six requests of the player's own in the same minute are all served; when there are more, the game gives way |
| The reading of a chart | tried on 24,494 charts of real stocks, 2013 to 2018 |
| Planted mistakes | Mechanical ones, one at a time in a copy. 526 in how prices come in and become a week: the tests noticed 482, and what got through changes nothing, or a constant by one. About 200 in the engine's clock and its teams of the computer: what got through there led to one new test and four stricter ones (what each team decides at 2:00 PM, every stop of a real week, a plan that is changed later in the day, where a first day's plan counts from), and those notice them now. The rest is used by the sample alone, whose own tests hold it, or changes nothing |

Three things came out of these checks that would have stopped a real week, and are mended:

- The game first asked for half hours. The feed's documentation names bars of one minute, five minutes and one hour, so it now asks for five-minute bars and makes its half hours from them.
- At 2.5 seconds between two requests the route could have counted 25 in one minute, and six requests of the player's own would have ended the week. It is 2.6 now.
- A phone that shows another app can cut a request off on its way. So on a phone or a tablet nothing is asked while the game is not on the screen, and its screen stays on until all the prices are in (`src/components/Flagship/parts/useAwake.js`): a phone that nobody touches goes dark by itself, and nothing would have come in until somebody picked it up again. Safari on an iPhone can stay on since iOS 16.4; an older one goes dark as before.

The builder's own planted mistakes say little about the tests: in build 2 the tests noticed only 9 of the first 70 that somebody else wrote. Writing such mistakes is the first thing the fresh readers are for.

## 5. What real weeks are like

192 weeks of 2013 to 2018 with each of the six coaches, 1,152 in all, on real daily prices that are free to use. Thirteen of the forty stocks are not in those prices, so another one stands in for each, and every stock's moves are scaled to the normal day it has in the sample. SPY and each sector's fund are the average of their stocks. The half hours are drawn between each day's real prices, because no older ones are free to use. The player takes the first stock on the board each time and sides with one of the two agents by chance.

| | |
|---|---|
| That player wins | 48 to 55% of the weeks, with every coach |
| Points of a team in a week | 132 on average, half of them between -15 and 279. The sample week, where three of four stock-days end higher, gives 726 and 590 |
| One day's gap between the two teams | usually up to 130 points, to either side |
| Of a week's 35 plans | 2 to 3 bank their points, 6 to 9 get out, 20 to 26 run to the close |
| Bombs of a team in a week | 4 to 5 BaggerBombs (3 and 5 in the sample week), one Double Bagger, a TenBagger in one week of five |
| The chance to win on the screen | with two days left, where it said 25%, 22% were won; 42 and 39; 57 and 62; 75 and 77; 92 and 93 |

## 6. Named, not mended

| What | Why it stays |
|---|---|
| A week stops for good at the first failure, and the page has to be loaded again to try once more | That is the condition it was allowed under. On a phone a lost connection is enough. |
| Whether a preview has the key of the price feed | Nobody here can see it. Without it the first request fails and the sample week is back. |
| Whether the feed's plan allows showing its prices to invited players | With Flash and the plan thread. The sample week stays whole and the one the game opens on. |
| The app's own charts ask the same route for half hours (`src/components/Research/useResearchData.js:260`, `src/components/Research/Sheet/battleChart.js:37`) | The feed's documentation does not name them. If it has none, those charts show days. Not verified, not this build's to change, and named to the plan thread. |
| What the two agents say about a company, and how good a business is | Still a sample, and the line on top says so. |
| A real week is always the group's first one | No table is carried on into another week. |
