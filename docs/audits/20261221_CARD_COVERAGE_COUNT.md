# Strategy card coverage at the close

## In plain terms

**Start with card 5, Uncovered sector entry. Follow with card 17, Failed breakdown reclaim.** Beyond cards 1 and 2, these two add 1,671 stock-nights in the game and 17,192 on the full list. Card 5 reaches stocks with no trend. Card 17 also reaches downtrends.

**Card 12, Quality pullback, ranks third on price alone.** It has just 44 eligible closes. Applying the December 21 quality score retrospectively reduces its 810 game fires to 17. Historical scores were unavailable.

The median number of stocks outside an uptrend was **164 of 228** in the game and **1,697 of 2,469** on the full list. Cards 1 and 2 never fired outside an uptrend. The 17 base cards recorded at least one fire on 3,737 of 31,590 such game stock-nights (11.83%) and 37,838 of 331,629 on the list (11.41%). These are lower bounds because some cards lacked inputs.

| Same stock-nights with all 17 cards readable | Cards 1 and 2 | Any of the 17 bases |
| --- | --- | --- |
| Full list | 6,420/104,558 (6.14%) | 21,352/104,558 (20.42%) |
| Game | 773/9,900 (7.81%) | 2,240/9,900 (22.63%) |

**Trend check.** Across 243 closes from January 2 through December 18, 2026, cards 1v and 2 matched `evaluateTfEntry` on all 599,967 stock-nights. Of those, 457,930 had readable windows and 45,356 received a valid verdict. There were zero disagreements. The coverage baseline uses card 1 with both strength gates restored.

This study measures frequency at the close. It uses no subsequent price or outcome. Descriptive counts require no best-of-several penalty. Choosing cards on these dates makes the dates development data. Any later performance comparison needs fresh dates and a comparison plan fixed in advance.

## Which family first

Both lists give the same order using all available dates. The sequence is 5 (Uncovered sector entry), 17 (Failed breakdown reclaim), then 12 (Quality pullback). Each addition counts a stock once per night. At each step a new fire must fall on a stock-night where **every card already selected had a confirmed miss**, starting with 1 and 2. A missing reading cannot count as a miss. Outside uptrend uses the stock’s own state. Each card’s nightly distribution includes all its fires, even those shared with another card.

| List | Step | Card and family | New stock-nights | New outside uptrend | Nights | All fires | Fires per night, median [P10–P90] |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2,469 | 1 | 5 · Diversifier | 9,085 | 8,829 | 193 | 9,728 | 42 [18–91] |
| 2,469 | 2 | 17 · Contrarian | 8,107 | 8,067 | 223 | 10,472 | 35 [13–81] |
| 2,469 | 3 | 12 · Fundamental Investor | 6,097 | 5,486 | 44 | 8,089 | 179.5 [68–280] |
| 228 | 1 | 5 · Diversifier | 944 | 915 | 193 | 1,002 | 4 [1–10] |
| 228 | 2 | 17 · Contrarian | 727 | 722 | 223 | 900 | 2 [0–9] |
| 228 | 3 | 12 · Fundamental Investor | 616 | 561 | 44 | 810 | 18.5 [6–29] |

The three additions cover **23,289** distinct extra stock-nights on the full list and **2,287** in the game. Of those, **22,382** and **2,198** respectively were outside an uptrend. The incremental counts exclude earlier dates on which cards 1 and 2 could not yet be read.

### Do the levels fit the time limit?

Levels are in order when the stop is positive and below the close and the target is above it. The next column also requires reward at least equal to risk. Both shares use all fires. Card 12 has no target, so only its stop can be tested. Stop distance is (close − stop) / close. The band shares use all numeric distances, one per fire for these three cards. Limits are in trading sessions. The 10-session band is short and the 60-session band is long.

| List | Card | Levels in order | Reward ≥ risk | Limit and band | Median stop distance | Inside | Too tight | Too wide |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2,469 | 5 | 7,436/9,728 (76.44%) | 3,243/9,728 (33.34%) | 10 · 3–8% | 5.24% | 6,395/9,728 (65.74%) | 12.65% | 21.61% |
| 2,469 | 17 | 10,272/10,472 (98.09%) | 8,281/10,472 (79.08%) | 10 · 3–8% | 3.43% | 5,019/10,472 (47.93%) | 42.12% | 9.95% |
| 2,469 | 12 | Stop only 8,089/8,089 (100.00%) | — | 60 · 10–25% | 5.78% | 1,381/8,089 (17.07%) | 82.30% | 0.63% |
| 228 | 5 | 786/1,002 (78.44%) | 367/1,002 (36.63%) | 10 · 3–8% | 4.00% | 660/1,002 (65.87%) | 24.65% | 9.48% |
| 228 | 17 | 886/900 (98.44%) | 742/900 (82.44%) | 10 · 3–8% | 2.63% | 339/900 (37.67%) | 58.56% | 3.78% |
| 228 | 12 | Stop only 810/810 (100.00%) | — | 60 · 10–25% | 5.01% | 67/810 (8.27%) | 91.73% | 0.00% |

- **5 · Diversifier.** On the 228, all 915 new stock-nights outside uptrends were in no trend. No observed run lasted longer than one session. Twenty game runs touched a gap or sample edge. Its 10-session stop fit most often of the three, but only 36.63% of all game fires offered reward at least equal to risk. The all-cash assumption leaves the player’s actual book untested.
- **17 · Contrarian.** This was the only one of the three to fire in a known downtrend, with 397 such game fires and 4,827 on the full list. The game’s median stop distance was 2.63%, below the 3% minimum. The price count omits the research case for recovery.
- **12 · Fundamental Investor.** Its median game stop distance was 5.01% against a 10% minimum over 60 sessions. Only 67 of 810 game stops fit. Of 228 current scores, four cleared the quality threshold. The 17 approximate score-filtered fires belong to the separate `12q` row.

### What changes on the same dates?

Cards that require less history get more opportunities to fire over the full period. Requiring all 17 price readings on the same stock-night limits the comparison to October 19 through December 18, a maximum of 44 sessions. **Card 12 then leads both lists.** In this smaller sample the next choices differ. Each number is an incremental gain after the cards to its left.

| List | First after 1 and 2 | Second | Third |
| --- | --- | --- | --- |
| 2,469 | 12 Quality pullback (+7,231) | 17 Failed breakdown reclaim (+2,093) | 7 Lower-band reclaim (+1,319) |
| 228 | 12 Quality pullback (+735) | 13 Quality base breakout (+164) | 17 Failed breakdown reclaim (+159) |

## Scope and controls

The [backfill](20261217_BUILD_NIGHTLY_BARS_SESSION2.md) covered 2,469 stocks and 16 funds on list `b30e8feb106b`. All 243 files were fetched on December 21, 2026, between 06:44:43 and 06:56:35 UTC on the same December 18 basis. These are reconstructed histories. An earlier [November 17 study](20261117_SETUP_FREQUENCY_COUNT.md) saw 9.5% of bars revised within hours. This count cannot measure subsequent revisions to the original closes.

The [card definitions](../../scripts/experiments/card-coverage-count/cards.mjs#L148) measure the price and volume triggers. Cards 4 and 5 assume an all-cash book. Cards 6, 7, 8 and 17 omit the recovery story. Card 14 needs historical announcement dates and release times. Card 16 needs 259 sessions. Their controls are excluded too.

| Card | Minimum sessions | First possible close | Possible nights | Limit (sessions) | Control beside the base |
|---|---:|---|---:|---:|---|
| 1 Pullback and Resume | 55 | Mar 23 | 189 | 10 | Drop both strength tests |
| 2 Breakout | 55 | Mar 23 | 189 | 10 | Drop the extension cap |
| 3 Tight day, then expansion | 55 | Mar 23 | 189 | 5 | Drop the extension cap |
| 4 Pullback, all cash | 55 | Mar 23 | 189 | 10 | Add SPY strength |
| 5 Uncovered sector entry, all cash | 51 | Mar 17 | 193 | 10 | First intraday test |
| 6 Washed-out turn | 20 | Jan 30 | 224 | 10 | Allow consecutive clears |
| 7 Lower-band reclaim | 36 | Feb 24 | 208 | 10 | Any break length, five-session stop |
| 8 Left behind in a strong sector | 50 | Mar 16 | 194 | 10 | Only yesterday below or at the mean |
| 9 Big-mover breakout | 21 | Feb 2 | 223 | 5 | Rank within the 228 |
| 10 Squeeze release | 144 | Jul 30 | 100 | 5 | Yesterday only, 140 bars from Jul 24, 104 nights |
| 11 Deep pullback to the 50-day | 61 | Mar 31 | 183 | 10 | 1% tolerance |
| 12 Quality pullback | 200 | Oct 19 | 44 | 60 | First touch only |
| 13 Quality base breakout | 32 | Feb 18 | 212 | 60 | Measure width with closes |
| 14 After the report | Release timing missing | — | — | — | Excluded with its control |
| 15 Calm uptrend pullback | 200 | Oct 19 | 44 | 60 | Drop the close above the 50-day |
| 16 Steady climber dip | 259 | — | 0 | — | Excluded with its control |
| 17 Failed breakdown reclaim | 21 | Feb 2 | 223 | 10 | Drop volume. Also show the literal ≤1.2× beside corrected ≥1.2× |
| 18 High-swing momentum shift | 50 | Mar 16 | 194 | 5 | Top third |
| 19 Calm base support hold | 51 | Mar 17 | 193 | 60 | Widen the range to 15% |

- **Controls.** `v` denotes a variant. Card 17 uses the corrected volume floor ≥1.2×, `17v` drops that test and `17l` uses the literal ≤1.2×. Only the 17 base rows enter the [union](../../scripts/experiments/card-coverage-count/summary.mjs#L134) or [selection order](../../scripts/experiments/card-coverage-count/summary.mjs#L162).
- **Quality.** Game rows marked `q` or `vq` apply the [current fundamental score](../../api/cron/compute-index-intelligence.js#L1307) ≥70 to earlier dates. All 228 scores came from December 21. This approximation leaves 17 fires on card 12, eight on 13 and six on 15. The price-only rows remain separate.
- **Windows.** [Each window](../../scripts/experiments/card-coverage-count/windows.mjs#L19) ends at the counted close. `windowOf` handles raw bars and recorded splits. Relative strength uses 21 date-matched, split-adjusted closes and the rounded change from `computeRS`. Card 8 requires a change ≤−10%. RSI and MACD use the full unbroken history from the first held close. Card 7 tests a one-bar rise in the histogram.
- **Levels.** [Decimal comparisons](../../scripts/experiments/card-coverage-count/levels.mjs#L24) precede display rounding. Card 11 prints its fixed 5% stop. Its later two-close exit cannot supply a stop at entry. All tables use the [three B5 distance bands](../../src/data/practiceFieldSlots.js). No five-session band exists, so the short band is shown only as a comparison.

The tables below show [the game](#228-stocks), [the full list](#2469-stocks), [exclusions](#source-checks-and-exclusions), [rank sources for every close](#nightly-swing-ranks) and [read controls](#how-the-read-was-controlled).

## 228 stocks

### Stock state

Median number of stocks outside an uptrend on nights with at least one known stock state is **164**. Unknown stock states by reason, in stock-nights — too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55.

Both state tables show fires / readable stock-nights, then median [p10–p90] fires per night × nights with a reading in that state.

| Card | Uptrend | No trend | Downtrend | Unknown |
| --- | --- | --- | --- | --- |
| 1 | 2394/11390 (21.02%) · 10 [4–26] × 189 | 0/20717 (0.00%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | — |
| 1v | 4015/11390 (35.25%) · 19 [9–36] × 189 | 0/20717 (0.00%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | — |
| 2 | 45/11390 (0.40%) · 0 [0–1] × 189 | 0/20717 (0.00%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | — |
| 2v | 288/11390 (2.53%) · 1 [0–4] × 189 | 0/20717 (0.00%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | — |
| 3 | 418/11390 (3.67%) · 2 [0–5] × 189 | 0/20717 (0.00%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | — |
| 3v | 610/11390 (5.36%) · 3 [0–7] × 189 | 0/20717 (0.00%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | — |
| 4 | 2868/11390 (25.18%) · 13 [6–26] × 189 | 0/20717 (0.00%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | — |
| 4v | 2394/11390 (21.02%) · 10 [4–26] × 189 | 0/20717 (0.00%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | — |
| 5 | 76/11390 (0.67%) · 0 [0–1] × 189 | 915/20717 (4.42%) · 4 [1–10] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 11/920 (1.20%) · 0 [0–5] × 12 |
| 5v | 45/11390 (0.40%) · 0 [0–1] × 189 | 362/20717 (1.75%) · 2 [0–4] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 17/920 (1.85%) · 0 [0–6] × 12 |
| 6 | 0/11313 (0.00%) · 0 [0–0] × 189 | 43/20575 (0.21%) · 0 [0–1] × 189 | 254/10773 (2.36%) · 0 [0–4] × 189 | 50/7945 (0.63%) · 1 [0–5] × 35 |
| 6v | 0/11313 (0.00%) · 0 [0–0] × 189 | 72/20575 (0.35%) · 0 [0–1] × 189 | 311/10773 (2.89%) · 1 [0–5] × 189 | 73/7945 (0.92%) · 1 [0–7] × 35 |
| 7 | 7/11313 (0.06%) · 0 [0–0] × 189 | 267/20575 (1.30%) · 1 [0–4] × 189 | 307/10773 (2.85%) · 1 [0–4] × 189 | 61/4313 (1.41%) · 2 [0–12] × 19 |
| 7v | 7/11313 (0.06%) · 0 [0–0] × 189 | 315/20575 (1.53%) · 1 [0–4] × 189 | 373/10773 (3.46%) · 1 [0–5] × 189 | 80/4313 (1.85%) · 3 [0–16] × 19 |
| 8 | 8/11390 (0.07%) · 0 [0–0] × 189 | 65/20717 (0.31%) · 0 [0–1] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 0/1150 (0.00%) · 0 [0–0] × 14 |
| 8v | 17/11390 (0.15%) · 0 [0–0] × 189 | 96/20717 (0.46%) · 0 [0–2] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 0/1150 (0.00%) · 0 [0–0] × 14 |
| 9 | 33/11390 (0.29%) · 0 [0–1] × 189 | 22/20717 (0.11%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 2/7820 (0.03%) · 0 [0–0] × 72 |
| 9v | 94/11390 (0.83%) · 0 [0–2] × 189 | 66/20717 (0.32%) · 0 [0–1] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 17/7820 (0.22%) · 0 [0–1] × 72 |
| 10 | 43/5893 (0.73%) · 0 [0–1] × 100 | 44/10848 (0.41%) · 0 [0–1] × 100 | 0/5857 (0.00%) · 0 [0–0] × 100 | — |
| 10v | 25/6208 (0.40%) · 0 [0–1] × 104 | 20/11291 (0.18%) · 0 [0–1] × 104 | 0/6003 (0.00%) · 0 [0–0] × 104 | — |
| 11 | 6/11192 (0.05%) · 0 [0–0] × 183 | 216/20127 (1.07%) · 1 [0–3] × 183 | 0/10281 (0.00%) · 0 [0–0] × 183 | — |
| 11v | 15/11192 (0.13%) · 0 [0–0] × 183 | 268/20127 (1.33%) · 1 [0–3] × 183 | 0/10281 (0.00%) · 0 [0–0] × 183 | — |
| 12 | 136/2921 (4.66%) · 2 [0–6] × 44 | 674/4808 (14.02%) · 15 [4–24] × 44 | 0/2213 (0.00%) · 0 [0–0] × 44 | — |
| 12v | 15/2921 (0.51%) · 0 [0–1] × 44 | 103/4808 (2.14%) · 2 [0–5] × 44 | 0/2213 (0.00%) · 0 [0–0] × 44 | — |
| 12q | 1/2921 (0.03%) · 0 [0–0] × 44 | 16/4808 (0.33%) · 0 [0–1] × 44 | 0/2213 (0.00%) · 0 [0–0] × 44 | — |
| 12vq | 0/2921 (0.00%) · 0 [0–0] × 44 | 1/4808 (0.02%) · 0 [0–0] × 44 | 0/2213 (0.00%) · 0 [0–0] × 44 | — |
| 13 | 333/11390 (2.92%) · 1 [0–4] × 189 | 338/20717 (1.63%) · 0 [0–5] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 39/5290 (0.74%) · 0 [0–3] × 50 |
| 13v | 438/11390 (3.85%) · 1 [0–5] × 189 | 420/20717 (2.03%) · 1 [0–6] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 52/5290 (0.98%) · 0 [0–3] × 50 |
| 13q | 2/11390 (0.02%) · 0 [0–0] × 189 | 5/20717 (0.02%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 1/5290 (0.02%) · 0 [0–0] × 50 |
| 13vq | 5/11390 (0.04%) · 0 [0–0] × 189 | 7/20717 (0.03%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 1/5290 (0.02%) · 0 [0–0] × 50 |
| 15 | 59/2921 (2.02%) · 0 [0–4] × 44 | 398/4808 (8.28%) · 9.5 [2–16] × 44 | 0/2213 (0.00%) · 0 [0–0] × 44 | — |
| 15v | 59/2921 (2.02%) · 0 [0–4] × 44 | 817/4808 (16.99%) · 16 [10–27] × 44 | 81/2213 (3.66%) · 1.5 [0–4] × 44 | — |
| 15q | 1/2921 (0.03%) · 0 [0–0] × 44 | 5/4808 (0.10%) · 0 [0–1] × 44 | 0/2213 (0.00%) · 0 [0–0] × 44 | — |
| 15vq | 1/2921 (0.03%) · 0 [0–0] × 44 | 21/4808 (0.44%) · 0 [0–1] × 44 | 0/2213 (0.00%) · 0 [0–0] × 44 | — |
| 17 | 6/11390 (0.05%) · 0 [0–0] × 189 | 329/20717 (1.59%) · 1 [0–4] × 189 | 397/10873 (3.65%) · 1 [0–5] × 189 | 168/7820 (2.15%) · 0 [0–7] × 72 |
| 17v | 7/11390 (0.06%) · 0 [0–0] × 189 | 986/20717 (4.76%) · 4 [1–11] × 189 | 1234/10873 (11.35%) · 5 [1–14] × 189 | 469/7820 (6.00%) · 1 [0–15] × 72 |
| 17l | 1/11390 (0.01%) · 0 [0–0] × 189 | 657/20717 (3.17%) · 3 [0–8] × 189 | 837/10873 (7.70%) · 3 [0–10] × 189 | 301/7820 (3.85%) · 0.5 [0–11] × 72 |
| 18 | 0/11390 (0.00%) · 0 [0–0] × 189 | 14/20717 (0.07%) · 0 [0–0] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 1/1150 (0.09%) · 0 [0–0] × 14 |
| 18v | 0/11390 (0.00%) · 0 [0–0] × 189 | 29/20717 (0.14%) · 0 [0–1] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 1/1150 (0.09%) · 0 [0–0] × 14 |
| 19 | 26/11390 (0.23%) · 0 [0–1] × 189 | 235/20717 (1.13%) · 1 [0–3] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 13/920 (1.41%) · 0 [0–3] × 12 |
| 19v | 41/11390 (0.36%) · 0 [0–1] × 189 | 389/20717 (1.88%) · 2 [0–4] × 189 | 0/10873 (0.00%) · 0 [0–0] × 189 | 16/920 (1.74%) · 0 [0–5] × 12 |

### Coverage and overlap

| Set | Unit or stock state | Held | Any readable | Confirmed / held¹ | Unknown | Known misses | Hits / decided | All readable only |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 + 2 | Stock-night | 55404 | 42980 | 2410/55404 (4.35%) | 12424 | 40570 | 2410/42980 (5.61%) | 2410/42980 (5.61%) |
| 1 + 2 | Stock-week | 11628 | 8871 | 1259/11628 (10.83%) | 2761 | 7608 | 1259/8867 (14.20%) | 1259/8867 (14.20%) |
| 1 + 2 | Uptrend | 11390 | 11390 | 2410/11390 (21.16%) | 0 | 8980 | 2410/11390 (21.16%) | 2410/11390 (21.16%) |
| 1 + 2 | No trend | 20717 | 20717 | 0/20717 (0.00%) | 0 | 20717 | 0/20717 (0.00%) | 0/20717 (0.00%) |
| 1 + 2 | Downtrend | 10873 | 10873 | 0/10873 (0.00%) | 0 | 10873 | 0/10873 (0.00%) | 0/10873 (0.00%) |
| 1 + 2 | Unknown | 12424 | 0 | 0/12424 (0.00%) | 12424 | 0 | 0/0 (—) | 0/0 (—) |
| 17 bases | Stock-night | 55404 | 51027 | 7561/55404 (13.65%) | 40183 | 7660 | 7561/15221 (49.67%) | 2240/9900 (22.63%) |
| 17 bases | Stock-week | 11628 | 10708 | 4678/11628 (40.23%) | 6090 | 860 | 4678/5538 (84.47%) | 1165/2025 (57.53%) |
| 17 bases | Uptrend | 11390 | 11390 | 3490/11390 (30.64%) | 5961 | 1939 | 3490/5429 (64.28%) | 968/2907 (33.30%) |
| 17 bases | No trend | 20717 | 20717 | 2805/20717 (13.54%) | 14177 | 3735 | 2805/6540 (42.89%) | 1046/4781 (21.88%) |
| 17 bases | Downtrend | 10873 | 10873 | 932/10873 (8.57%) | 7955 | 1986 | 932/2918 (31.94%) | 226/2212 (10.22%) |
| 17 bases | Unknown | 12424 | 8047 | 334/12424 (2.69%) | 12090 | 0 | 334/334 (100.00%) | 0/0 (—) |

¹ Confirmed / held is a lower bound. A single fire confirms coverage. Otherwise any missing component leaves the unit unknown. Decided-only coverage can skew high. All readable only uses observations where every card in that row’s set can be read. The baseline and 17-base samples here can differ. The opening comparison fixes the same denominator for both. Weeks are per stock, Monday through Sunday, using held trading sessions including partial boundary weeks.

Starting from 1 and 2, each new card must fire against known misses on every selected card. Eligible gaps are those misses for which the added card could be read. Equal gains go to the lower card number. Outside counts known no-trend and downtrend additions. The common sample requires all 17 readings.

| Sample | Step | Card | New stock-nights | Outside uptrend | Eligible gaps | Tied cards |
| --- | --- | --- | --- | --- | --- | --- |
| Available | 1 | 5 Uncovered sector, all cash | 944 | 915 | 40570 | — |
| Available | 2 | 17 Failed breakdown reclaim | 727 | 722 | 39626 | — |
| Available | 3 | 12 Quality pullback | 616 | 561 | 8809 | — |
| Common | 1 | 12 Quality pullback | 735 | 674 | 9127 | — |
| Common | 2 | 13 Quality base breakout | 164 | 93 | 8392 | — |
| Common | 3 | 17 Failed breakdown reclaim | 159 | 159 | 8228 | — |

### Nightly fires

Possible nights use calendar depth alone. Measured nights have at least one readable stock. A readable pair is one stock on one night. Counts include measured zeros. The median averages the two middle counts for even samples. P10 and P90 use nearest rank. Short warm-up counts fires with fewer than 100 closes including tonight. Width tie is the share of squeeze fires with any qualifying two-decimal minimum tied with an earlier width in its window.

| Card | Bars | Possible | Measured | Readable pairs | Fires | Median | P10 | P90 | Min | Max | Short warm-up | Width tie |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 55 | 189 | 189 | 42980 | 2394 | 10 | 4 | 26 | 0 | 71 | — | — |
| 1v | 55 | 189 | 189 | 42980 | 4015 | 19 | 9 | 36 | 4 | 74 | — | — |
| 2 | 55 | 189 | 189 | 42980 | 45 | 0 | 0 | 1 | 0 | 3 | — | — |
| 2v | 55 | 189 | 189 | 42980 | 288 | 1 | 0 | 4 | 0 | 22 | — | — |
| 3 | 55 | 189 | 189 | 42980 | 418 | 2 | 0 | 5 | 0 | 13 | — | — |
| 3v | 55 | 189 | 189 | 42980 | 610 | 3 | 0 | 7 | 0 | 15 | — | — |
| 4 | 55 | 189 | 189 | 42980 | 2868 | 13 | 6 | 26 | 3 | 71 | — | — |
| 4v | 55 | 189 | 189 | 42980 | 2394 | 10 | 4 | 26 | 0 | 71 | — | — |
| 5 | 51 | 193 | 193 | 43900 | 1002 | 4 | 1 | 10 | 0 | 32 | — | — |
| 5v | 51 | 193 | 193 | 43900 | 424 | 2 | 0 | 4 | 0 | 10 | — | — |
| 6 | 20 | 224 | 224 | 50606 | 347 | 0.5 | 0 | 5 | 0 | 19 | 130 | — |
| 6v | 20 | 224 | 224 | 50606 | 456 | 1 | 0 | 7 | 0 | 24 | 179 | — |
| 7 | 36 | 208 | 208 | 46974 | 642 | 1 | 0 | 8 | 0 | 43 | 204 | — |
| 7v | 36 | 208 | 208 | 46974 | 775 | 2 | 0 | 10 | 0 | 46 | 247 | — |
| 8 | 50 | 194 | 194 | 44130 | 73 | 0 | 0 | 2 | 0 | 3 | — | — |
| 8v | 50 | 194 | 194 | 44130 | 113 | 0 | 0 | 2 | 0 | 5 | — | — |
| 9 | 21 | 223 | 223 | 50800 | 57 | 0 | 0 | 1 | 0 | 3 | — | — |
| 9v | 21 | 223 | 223 | 50800 | 177 | 0 | 0 | 3 | 0 | 11 | — | — |
| 10 | 144 | 100 | 100 | 22598 | 87 | 0 | 0 | 2 | 0 | 8 | — | 5/87 (5.75%) |
| 10v | 140 | 104 | 104 | 23502 | 45 | 0 | 0 | 1 | 0 | 6 | — | 0/45 (0.00%) |
| 11 | 61 | 183 | 183 | 41600 | 222 | 1 | 0 | 3 | 0 | 6 | — | — |
| 11v | 61 | 183 | 183 | 41600 | 283 | 1 | 0 | 3 | 0 | 6 | — | — |
| 12 | 200 | 44 | 44 | 9942 | 810 | 18.5 | 6 | 29 | 1 | 44 | — | — |
| 12v | 200 | 44 | 44 | 9942 | 118 | 2 | 0 | 6 | 0 | 9 | — | — |
| 12q | 200 | 44 | 44 | 9942 | 17 | 0 | 0 | 1 | 0 | 2 | — | — |
| 12vq | 200 | 44 | 44 | 9942 | 1 | 0 | 0 | 0 | 0 | 1 | — | — |
| 13 | 32 | 212 | 212 | 48270 | 710 | 2 | 0 | 9 | 0 | 51 | — | — |
| 13v | 32 | 212 | 212 | 48270 | 910 | 2 | 0 | 10 | 0 | 66 | — | — |
| 13q | 32 | 212 | 212 | 48270 | 8 | 0 | 0 | 0 | 0 | 2 | — | — |
| 13vq | 32 | 212 | 212 | 48270 | 13 | 0 | 0 | 0 | 0 | 2 | — | — |
| 15 | 200 | 44 | 44 | 9942 | 457 | 10 | 2 | 17 | 0 | 28 | — | — |
| 15v | 200 | 44 | 44 | 9942 | 957 | 19 | 12 | 29 | 10 | 59 | — | — |
| 15q | 200 | 44 | 44 | 9942 | 6 | 0 | 0 | 1 | 0 | 1 | — | — |
| 15vq | 200 | 44 | 44 | 9942 | 22 | 0.5 | 0 | 1 | 0 | 1 | — | — |
| 17 | 21 | 223 | 223 | 50800 | 900 | 2 | 0 | 9 | 0 | 29 | — | — |
| 17v | 21 | 223 | 223 | 50800 | 2696 | 9 | 3 | 25 | 0 | 69 | — | — |
| 17l | 21 | 223 | 223 | 50800 | 1796 | 6 | 1 | 16 | 0 | 48 | — | — |
| 18 | 50 | 194 | 194 | 44130 | 15 | 0 | 0 | 0 | 0 | 1 | — | — |
| 18v | 50 | 194 | 194 | 44130 | 30 | 0 | 0 | 1 | 0 | 2 | — | — |
| 19 | 51 | 193 | 193 | 43900 | 274 | 1 | 0 | 4 | 0 | 9 | — | — |
| 19v | 51 | 193 | 193 | 43900 | 446 | 2 | 0 | 5 | 0 | 10 | — | — |

### SPY state

Unknown SPY states by reason (stock-nights) — too_few_sessions × 12312.

| Card | Uptrend | No trend | Downtrend | Unknown |
| --- | --- | --- | --- | --- |
| 1 | 782/18401 (4.25%) · 9 [4–16] × 81 | 854/16601 (5.14%) · 10 [3–23] × 73 | 758/7978 (9.50%) · 18 [8–41] × 35 | — |
| 1v | 1720/18401 (9.35%) · 22 [12–32] × 81 | 1329/16601 (8.01%) · 17 [7–33] × 73 | 966/7978 (12.11%) · 23 [10–53] × 35 | — |
| 2 | 24/18401 (0.13%) · 0 [0–1] × 81 | 19/16601 (0.11%) · 0 [0–1] × 73 | 2/7978 (0.03%) · 0 [0–0] × 35 | — |
| 2v | 143/18401 (0.78%) · 1 [0–4] × 81 | 129/16601 (0.78%) · 1 [0–3] × 73 | 16/7978 (0.20%) · 0 [0–1] × 35 | — |
| 3 | 181/18401 (0.98%) · 2 [0–5] × 81 | 167/16601 (1.01%) · 2 [0–5] × 73 | 70/7978 (0.88%) · 1 [0–5] × 35 | — |
| 3v | 283/18401 (1.54%) · 3 [0–7] × 81 | 239/16601 (1.44%) · 3 [0–8] × 73 | 88/7978 (1.10%) · 1 [0–6] × 35 | — |
| 4 | 1176/18401 (6.39%) · 14 [8–21] × 81 | 928/16601 (5.59%) · 11 [4–24] × 73 | 764/7978 (9.58%) · 18 [8–41] × 35 | — |
| 4v | 782/18401 (4.25%) · 9 [4–16] × 81 | 854/16601 (5.14%) · 10 [3–23] × 73 | 758/7978 (9.50%) · 18 [8–41] × 35 | — |
| 5 | 400/18401 (2.17%) · 4 [2–9] × 81 | 454/16609 (2.73%) · 5 [2–13] × 73 | 137/7980 (1.72%) · 3 [1–7] × 35 | 11/910 (1.21%) · 2.5 [0–6] × 4 |
| 5v | 153/18401 (0.83%) · 2 [0–3] × 81 | 169/16609 (1.02%) · 2 [0–4] × 73 | 85/7980 (1.07%) · 2 [0–6] × 35 | 17/910 (1.87%) · 4 [2–7] × 4 |
| 6 | 114/18290 (0.62%) · 0 [0–4] × 81 | 114/16478 (0.69%) · 0 [0–5] × 73 | 69/7893 (0.87%) · 1 [0–6] × 35 | 50/7945 (0.63%) · 1 [0–5] × 35 |
| 6v | 149/18290 (0.81%) · 1 [0–6] × 81 | 143/16478 (0.87%) · 1 [0–6] × 73 | 91/7893 (1.15%) · 1 [0–8] × 35 | 73/7945 (0.92%) · 1 [0–7] × 35 |
| 7 | 205/18290 (1.12%) · 1 [0–6] × 81 | 221/16478 (1.34%) · 2 [0–7] × 73 | 155/7893 (1.96%) · 1 [0–14] × 35 | 61/4313 (1.41%) · 2 [0–12] × 19 |
| 7v | 241/18290 (1.32%) · 2 [0–7] × 81 | 273/16478 (1.66%) · 2 [0–9] × 73 | 181/7893 (2.29%) · 2 [0–19] × 35 | 80/4313 (1.85%) · 3 [0–16] × 19 |
| 8 | 40/18401 (0.22%) · 0 [0–2] × 81 | 29/16611 (0.17%) · 0 [0–1] × 73 | 4/7980 (0.05%) · 0 [0–0] × 35 | 0/1138 (0.00%) · 0 [0–0] × 5 |
| 8v | 70/18401 (0.38%) · 0 [0–3] × 81 | 37/16611 (0.22%) · 0 [0–2] × 73 | 6/7980 (0.08%) · 0 [0–1] × 35 | 0/1138 (0.00%) · 0 [0–0] × 5 |
| 9 | 24/18441 (0.13%) · 0 [0–1] × 81 | 29/16629 (0.17%) · 0 [0–1] × 73 | 2/7980 (0.03%) · 0 [0–0] × 35 | 2/7750 (0.03%) · 0 [0–0] × 34 |
| 9v | 91/18441 (0.49%) · 0 [0–3] × 81 | 60/16629 (0.36%) · 0 [0–2] × 73 | 9/7980 (0.11%) · 0 [0–1] × 35 | 17/7750 (0.22%) · 0 [0–1] × 34 |
| 10 | 41/7910 (0.52%) · 1 [0–3] × 35 | 40/8812 (0.45%) · 0 [0–3] × 39 | 6/5876 (0.10%) · 0 [0–1] × 26 | — |
| 10v | 21/7910 (0.27%) · 0 [0–1] × 35 | 21/9716 (0.22%) · 0 [0–2] × 43 | 3/5876 (0.05%) · 0 [0–1] × 26 | — |
| 11 | 98/18393 (0.53%) · 1 [0–3] × 81 | 90/16597 (0.54%) · 1 [0–3] × 73 | 34/6610 (0.51%) · 1 [0–2] × 29 | — |
| 11v | 122/18393 (0.66%) · 1 [0–3] × 81 | 115/16597 (0.69%) · 1 [0–3] × 73 | 46/6610 (0.70%) · 1 [0–4] × 29 | — |
| 12 | — | 430/4066 (10.58%) · 22 [16–32] × 18 | 380/5876 (6.47%) · 15.5 [3–25] × 26 | — |
| 12v | — | 47/4066 (1.16%) · 2 [1–5] × 18 | 71/5876 (1.21%) · 2 [0–6] × 26 | — |
| 12q | — | 5/4066 (0.12%) · 0 [0–1] × 18 | 12/5876 (0.20%) · 0 [0–1] × 26 | — |
| 12vq | — | 1/4066 (0.02%) · 0 [0–0] × 18 | 0/5876 (0.00%) · 0 [0–0] × 26 | — |
| 13 | 246/18423 (1.34%) · 2 [0–6] × 81 | 389/16625 (2.34%) · 2 [0–14] × 73 | 36/7980 (0.45%) · 1 [0–2] × 35 | 39/5242 (0.74%) · 1 [0–4] × 23 |
| 13v | 309/18423 (1.68%) · 3 [1–8] × 81 | 500/16625 (3.01%) · 3 [0–16] × 73 | 49/7980 (0.61%) · 1 [0–3] × 35 | 52/5242 (0.99%) · 1 [0–5] × 23 |
| 13q | 5/18423 (0.03%) · 0 [0–0] × 81 | 2/16625 (0.01%) · 0 [0–0] × 73 | 0/7980 (0.00%) · 0 [0–0] × 35 | 1/5242 (0.02%) · 0 [0–0] × 23 |
| 13vq | 5/18423 (0.03%) · 0 [0–0] × 81 | 6/16625 (0.04%) · 0 [0–0] × 73 | 1/7980 (0.01%) · 0 [0–0] × 35 | 1/5242 (0.02%) · 0 [0–0] × 23 |
| 15 | — | 238/4066 (5.85%) · 11.5 [5–23] × 18 | 219/5876 (3.73%) · 7.5 [1–17] × 26 | — |
| 15v | — | 420/4066 (10.33%) · 18 [14–55] × 18 | 537/5876 (9.14%) · 20 [11–29] × 26 | — |
| 15q | — | 2/4066 (0.05%) · 0 [0–1] × 18 | 4/5876 (0.07%) · 0 [0–1] × 26 | — |
| 15vq | — | 3/4066 (0.07%) · 0 [0–1] × 18 | 19/5876 (0.32%) · 1 [0–1] × 26 | — |
| 17 | 267/18441 (1.45%) · 2 [0–8] × 81 | 337/16629 (2.03%) · 3 [0–10] × 73 | 130/7980 (1.63%) · 2 [0–7] × 35 | 166/7750 (2.14%) · 2.5 [0–11] × 34 |
| 17v | 924/18441 (5.01%) · 9 [3–23] × 81 | 910/16629 (5.47%) · 10 [3–26] × 73 | 398/7980 (4.99%) · 8 [2–20] × 35 | 464/7750 (5.99%) · 9.5 [2–29] × 34 |
| 17l | 657/18441 (3.56%) · 6 [2–14] × 81 | 573/16629 (3.45%) · 5 [1–16] × 73 | 268/7980 (3.36%) · 6 [1–19] × 35 | 298/7750 (3.85%) · 5 [1–23] × 34 |
| 18 | 5/18401 (0.03%) · 0 [0–0] × 81 | 4/16611 (0.02%) · 0 [0–0] × 73 | 5/7980 (0.06%) · 0 [0–1] × 35 | 1/1138 (0.09%) · 0 [0–1] × 5 |
| 18v | 7/18401 (0.04%) · 0 [0–0] × 81 | 12/16611 (0.07%) · 0 [0–1] × 73 | 10/7980 (0.13%) · 0 [0–1] × 35 | 1/1138 (0.09%) · 0 [0–1] × 5 |
| 19 | 103/18401 (0.56%) · 1 [0–3] × 81 | 118/16609 (0.71%) · 1 [0–4] × 73 | 40/7980 (0.50%) · 1 [0–4] × 35 | 13/910 (1.43%) · 3 [1–6] × 4 |
| 19v | 155/18401 (0.84%) · 2 [0–4] × 81 | 191/16609 (1.15%) · 2 [0–5] × 73 | 84/7980 (1.05%) · 2 [0–5] × 35 | 16/910 (1.76%) · 4 [1–7] × 4 |

### Simultaneous fires

Cells count shared stock-nights. Diagonal counts all fires. Confirmed alone requires known misses for all other bases. Unresolved alone has no observed co-fire but at least one unknown. Controls omit their own parent when checking uniqueness.

| Card | Confirmed alone | Unresolved alone | 1 | 1v | 2 | 2v | 3 | 3v | 4 | 4v | 5 | 5v | 6 | 6v | 7 | 7v | 8 | 8v | 9 | 9v | 10 | 10v | 11 | 11v | 12 | 12v | 12q | 12vq | 13 | 13v | 13q | 13vq | 15 | 15v | 15q | 15vq | 17 | 17v | 17l | 18 | 18v | 19 | 19v |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0 | 0 | 2394 | 2394 | 29 | 29 | 150 | 150 | 2394 | 2394 | 45 | 32 | 0 | 0 | 2 | 2 | 0 | 0 | 8 | 15 | 16 | 11 | 4 | 5 | 75 | 10 | 0 | 0 | 49 | 60 | 0 | 0 | 35 | 35 | 0 | 0 | 1 | 2 | 1 | 0 | 0 | 8 | 16 |
| 1v | 226 | 763 | 2394 | 4015 | 37 | 37 | 254 | 254 | 2868 | 2394 | 75 | 44 | 0 | 0 | 7 | 7 | 8 | 17 | 8 | 16 | 24 | 17 | 6 | 12 | 134 | 15 | 1 | 0 | 67 | 81 | 1 | 2 | 58 | 58 | 1 | 1 | 5 | 6 | 1 | 0 | 0 | 25 | 40 |
| 2 | 2 | 3 | 29 | 37 | 45 | 45 | 4 | 4 | 33 | 29 | 4 | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 8 | 17 | 7 | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 16 | 22 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |
| 2v | 44 | 135 | 29 | 37 | 45 | 288 | 4 | 19 | 33 | 29 | 5 | 2 | 0 | 0 | 1 | 1 | 0 | 0 | 33 | 94 | 11 | 5 | 0 | 0 | 2 | 0 | 0 | 0 | 57 | 82 | 0 | 0 | 2 | 2 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 2 | 2 |
| 3 | 50 | 175 | 150 | 254 | 4 | 4 | 418 | 418 | 181 | 150 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 18 | 0 | 0 | 0 | 14 | 14 | 0 | 0 | 5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3v | 80 | 299 | 150 | 254 | 4 | 19 | 418 | 610 | 181 | 150 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 2 | 2 | 2 | 0 | 0 | 0 | 18 | 0 | 0 | 0 | 50 | 57 | 0 | 0 | 5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 4 | 5 | 397 | 2394 | 2868 | 33 | 33 | 181 | 181 | 2868 | 2394 | 75 | 44 | 0 | 0 | 4 | 4 | 0 | 0 | 8 | 15 | 17 | 12 | 4 | 5 | 84 | 10 | 1 | 0 | 56 | 68 | 0 | 0 | 39 | 39 | 1 | 1 | 1 | 2 | 1 | 0 | 0 | 15 | 25 |
| 4v | 0 | 0 | 2394 | 2394 | 29 | 29 | 150 | 150 | 2394 | 2394 | 45 | 32 | 0 | 0 | 2 | 2 | 0 | 0 | 8 | 15 | 16 | 11 | 4 | 5 | 75 | 10 | 0 | 0 | 49 | 60 | 0 | 0 | 35 | 35 | 0 | 0 | 1 | 2 | 1 | 0 | 0 | 8 | 16 |
| 5 | 68 | 664 | 45 | 75 | 4 | 5 | 14 | 14 | 75 | 45 | 1002 | 0 | 2 | 3 | 23 | 23 | 0 | 0 | 5 | 16 | 12 | 7 | 0 | 0 | 119 | 0 | 3 | 0 | 65 | 79 | 1 | 1 | 59 | 59 | 2 | 2 | 7 | 14 | 7 | 4 | 8 | 0 | 0 |
| 5v | 13 | 123 | 32 | 44 | 1 | 2 | 0 | 0 | 44 | 32 | 0 | 424 | 0 | 0 | 2 | 2 | 0 | 0 | 0 | 0 | 3 | 0 | 107 | 56 | 62 | 62 | 1 | 1 | 3 | 4 | 0 | 0 | 36 | 36 | 0 | 0 | 8 | 21 | 13 | 0 | 0 | 134 | 229 |
| 6 | 79 | 255 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 347 | 347 | 3 | 6 | 5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 1 | 2 | 1 | 2 | 4 | 0 | 0 |
| 6v | 97 | 340 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 347 | 456 | 3 | 6 | 9 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 1 | 2 | 1 | 2 | 5 | 0 | 0 |
| 7 | 127 | 435 | 2 | 7 | 1 | 1 | 0 | 0 | 4 | 2 | 23 | 2 | 3 | 3 | 642 | 642 | 0 | 0 | 1 | 1 | 1 | 0 | 0 | 1 | 16 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 23 | 0 | 0 | 44 | 141 | 97 | 1 | 2 | 3 | 3 |
| 7v | 162 | 515 | 2 | 7 | 1 | 1 | 0 | 0 | 4 | 2 | 23 | 2 | 6 | 6 | 642 | 775 | 0 | 0 | 1 | 1 | 1 | 0 | 0 | 1 | 16 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 30 | 0 | 0 | 59 | 173 | 114 | 1 | 2 | 3 | 3 |
| 8 | 9 | 59 | 0 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 9 | 0 | 0 | 73 | 73 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| 8v | 14 | 93 | 0 | 17 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 5 | 9 | 0 | 0 | 73 | 113 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| 9 | 3 | 39 | 8 | 8 | 8 | 33 | 1 | 2 | 8 | 8 | 5 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 57 | 57 | 1 | 0 | 0 | 0 | 4 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 9v | 12 | 126 | 15 | 16 | 17 | 94 | 1 | 2 | 15 | 15 | 16 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 57 | 177 | 3 | 1 | 0 | 0 | 8 | 0 | 0 | 0 | 3 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| 10 | 13 | 29 | 16 | 24 | 7 | 11 | 0 | 2 | 17 | 16 | 12 | 3 | 0 | 0 | 1 | 1 | 0 | 0 | 1 | 3 | 87 | 44 | 1 | 0 | 4 | 1 | 0 | 0 | 19 | 27 | 1 | 2 | 1 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 10v | 4 | 17 | 11 | 17 | 3 | 5 | 0 | 0 | 12 | 11 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 44 | 45 | 0 | 0 | 2 | 0 | 0 | 0 | 8 | 14 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 11 | 30 | 152 | 4 | 6 | 0 | 0 | 0 | 0 | 4 | 4 | 0 | 107 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 222 | 126 | 23 | 23 | 1 | 1 | 0 | 1 | 0 | 0 | 6 | 6 | 0 | 0 | 10 | 19 | 9 | 0 | 0 | 7 | 38 |
| 11v | 46 | 202 | 5 | 12 | 0 | 0 | 0 | 0 | 5 | 5 | 0 | 56 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 126 | 283 | 19 | 15 | 2 | 1 | 0 | 0 | 0 | 0 | 3 | 3 | 0 | 0 | 9 | 23 | 14 | 0 | 0 | 2 | 15 |
| 12 | 223 | 0 | 75 | 134 | 1 | 2 | 18 | 18 | 84 | 75 | 119 | 62 | 0 | 2 | 16 | 16 | 0 | 0 | 4 | 8 | 4 | 2 | 23 | 19 | 810 | 118 | 17 | 1 | 36 | 47 | 0 | 1 | 457 | 457 | 6 | 6 | 11 | 14 | 3 | 1 | 1 | 28 | 65 |
| 12v | 22 | 0 | 10 | 15 | 0 | 0 | 0 | 0 | 10 | 10 | 0 | 62 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 23 | 15 | 118 | 118 | 1 | 1 | 0 | 0 | 0 | 0 | 71 | 71 | 0 | 0 | 7 | 7 | 0 | 0 | 0 | 28 | 65 |
| 12q | 9 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 2 | 17 | 1 | 17 | 1 | 0 | 1 | 0 | 1 | 6 | 6 | 6 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 12vq | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 13 | 148 | 389 | 49 | 67 | 16 | 57 | 14 | 50 | 56 | 49 | 65 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 3 | 19 | 8 | 0 | 0 | 36 | 0 | 0 | 0 | 710 | 710 | 8 | 8 | 28 | 29 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 2 | 2 |
| 13v | 196 | 499 | 60 | 81 | 22 | 82 | 14 | 57 | 68 | 60 | 79 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 8 | 27 | 14 | 1 | 0 | 47 | 0 | 1 | 0 | 710 | 910 | 8 | 13 | 32 | 33 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 2 | 2 |
| 13q | 0 | 7 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8 | 8 | 8 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 13vq | 1 | 9 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 1 | 0 | 0 | 1 | 0 | 1 | 0 | 8 | 13 | 8 | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 15 | 0 | 0 | 35 | 58 | 1 | 2 | 5 | 5 | 39 | 35 | 59 | 36 | 0 | 0 | 10 | 10 | 0 | 0 | 0 | 0 | 1 | 0 | 6 | 3 | 457 | 71 | 6 | 0 | 28 | 32 | 0 | 0 | 457 | 457 | 6 | 6 | 7 | 10 | 3 | 0 | 0 | 28 | 65 |
| 15v | 461 | 0 | 35 | 58 | 1 | 2 | 5 | 5 | 39 | 35 | 59 | 36 | 2 | 2 | 23 | 30 | 0 | 0 | 0 | 0 | 3 | 1 | 6 | 3 | 457 | 71 | 6 | 0 | 29 | 33 | 0 | 0 | 457 | 957 | 6 | 22 | 30 | 64 | 34 | 0 | 0 | 28 | 65 |
| 15q | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 0 | 6 | 0 | 0 | 0 | 0 | 0 | 6 | 6 | 6 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 15vq | 15 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 0 | 6 | 0 | 0 | 0 | 0 | 0 | 6 | 22 | 6 | 22 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| 17 | 149 | 670 | 1 | 5 | 0 | 1 | 0 | 0 | 1 | 1 | 7 | 8 | 1 | 1 | 44 | 59 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 9 | 11 | 7 | 0 | 0 | 1 | 1 | 0 | 0 | 7 | 30 | 0 | 1 | 900 | 900 | 0 | 0 | 0 | 17 | 23 |
| 17v | 355 | 2124 | 2 | 6 | 0 | 1 | 0 | 0 | 2 | 2 | 14 | 21 | 2 | 2 | 141 | 173 | 0 | 0 | 0 | 0 | 0 | 0 | 19 | 23 | 14 | 7 | 0 | 0 | 1 | 1 | 0 | 0 | 10 | 64 | 0 | 1 | 900 | 2696 | 1796 | 0 | 0 | 41 | 49 |
| 17l | 206 | 1454 | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 1 | 7 | 13 | 1 | 1 | 97 | 114 | 0 | 0 | 0 | 0 | 0 | 0 | 9 | 14 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 34 | 0 | 0 | 0 | 1796 | 1796 | 0 | 0 | 24 | 26 |
| 18 | 3 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | 2 | 2 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 15 | 15 | 0 | 0 |
| 18v | 7 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8 | 0 | 4 | 5 | 2 | 2 | 1 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 15 | 30 | 0 | 0 |
| 19 | 15 | 195 | 8 | 25 | 1 | 2 | 0 | 0 | 15 | 8 | 0 | 134 | 0 | 0 | 3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 2 | 28 | 28 | 0 | 0 | 2 | 2 | 0 | 0 | 28 | 28 | 0 | 0 | 17 | 41 | 24 | 0 | 0 | 274 | 274 |
| 19v | 22 | 282 | 16 | 40 | 1 | 2 | 0 | 0 | 25 | 16 | 0 | 229 | 0 | 0 | 3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 38 | 15 | 65 | 65 | 0 | 0 | 2 | 2 | 0 | 0 | 65 | 65 | 0 | 0 | 23 | 49 | 26 | 0 | 0 | 274 | 446 |

### Persistence

Length in consecutive sessions × runs. Missing data breaks a run and censors its adjacent edge. Both means both edges are censored.

| Card | Complete | Left only | Right only | Both |
| --- | --- | --- | --- | --- |
| 1 | 1 × 526, 2 × 235, 3 × 184, 4 × 86, 5 × 46, 6 × 15, 7 × 9, 8 × 1, 9 × 3, 10 × 2, 11 × 1 | 1 × 1, 2 × 4, 3 × 2, 4 × 1 | 1 × 10, 2 × 4, 3 × 4, 4 × 1 | — |
| 1v | 1 × 643, 2 × 323, 3 × 325, 4 × 164, 5 × 85, 6 × 38, 7 × 13, 8 × 11, 9 × 7, 10 × 6, 12 × 3, 13 × 1, 14 × 1 | 1 × 1, 2 × 6, 3 × 3, 4 × 2 | 1 × 16, 2 × 6, 3 × 5, 4 × 1 | — |
| 2 | 1 × 43, 2 × 1 | — | — | — |
| 2v | 1 × 207, 2 × 33, 3 × 2, 4 × 1 | — | 1 × 3, 2 × 1 | — |
| 3 | 1 × 393, 2 × 11 | — | 1 × 3 | — |
| 3v | 1 × 559, 2 × 22, 3 × 1 | — | 1 × 4 | — |
| 4 | 1 × 575, 2 × 260, 3 × 222, 4 × 112, 5 × 60, 6 × 17, 7 × 9, 8 × 3, 9 × 5, 10 × 3, 11 × 1, 12 × 1, 14 × 1 | 1 × 1, 2 × 4, 3 × 2, 4 × 1 | 1 × 13, 2 × 5, 3 × 4, 4 × 1 | — |
| 4v | 1 × 526, 2 × 235, 3 × 184, 4 × 86, 5 × 46, 6 × 15, 7 × 9, 8 × 1, 9 × 3, 10 × 2, 11 × 1 | 1 × 1, 2 × 4, 3 × 2, 4 × 1 | 1 × 10, 2 × 4, 3 × 4, 4 × 1 | — |
| 5 | 1 × 982 | 1 × 6 | 1 × 14 | — |
| 5v | 1 × 420 | 1 × 2 | 1 × 2 | — |
| 6 | 1 × 326 | 1 × 2 | 1 × 19 | — |
| 6v | 1 × 231, 2 × 80, 3 × 9, 4 × 1 | 1 × 3, 2 × 1 | 1 × 19, 2 × 5 | — |
| 7 | 1 × 642 | — | — | — |
| 7v | 1 × 774 | — | 1 × 1 | — |
| 8 | 1 × 73 | — | — | — |
| 8v | 1 × 113 | — | — | — |
| 9 | 1 × 41, 2 × 6, 3 × 1 | — | 1 × 1 | — |
| 9v | 1 × 102, 2 × 28, 3 × 4 | 1 × 1 | 1 × 4, 2 × 1 | — |
| 10 | 1 × 87 | — | — | — |
| 10v | 1 × 45 | — | — | — |
| 11 | 1 × 221 | — | 1 × 1 | — |
| 11v | 1 × 282 | — | 1 × 1 | — |
| 12 | 1 × 102, 2 × 49, 3 × 72, 4 × 32, 5 × 20, 6 × 4, 8 × 2 | 1 × 6, 2 × 2, 3 × 4, 4 × 1, 5 × 2 | 1 × 14, 2 × 14, 3 × 16 | — |
| 12v | 1 × 113 | 1 × 3 | 1 × 2 | — |
| 12q | 1 × 2, 2 × 1, 3 × 2, 4 × 1 | — | 3 × 1 | — |
| 12vq | — | — | 1 × 1 | — |
| 13 | 1 × 707 | — | 1 × 3 | — |
| 13v | 1 × 907 | — | 1 × 3 | — |
| 13q | 1 × 8 | — | — | — |
| 13vq | 1 × 13 | — | — | — |
| 15 | 1 × 57, 2 × 24, 3 × 37, 4 × 16, 5 × 15, 6 × 2, 8 × 1 | 1 × 4, 2 × 1, 3 × 4, 5 × 1 | 1 × 9, 2 × 7, 3 × 12 | — |
| 15v | 1 × 45, 2 × 16, 3 × 23, 4 × 17, 5 × 10, 6 × 8, 7 × 5, 8 × 2, 9 × 1, 10 × 2, 11 × 2, 12 × 1, 13 × 1, 15 × 1, 16 × 2, 21 × 1, 25 × 1, 26 × 1 | 1 × 7, 2 × 1, 3 × 4, 4 × 1, 5 × 6, 6 × 4, 9 × 1, 11 × 1, 13 × 1, 17 × 1, 18 × 1 | 1 × 5, 2 × 11, 3 × 15, 4 × 8, 5 × 9, 6 × 3, 7 × 3, 8 × 1, 12 × 2, 14 × 1, 18 × 1 | — |
| 15q | 3 × 2 | — | — | — |
| 15vq | 6 × 1, 16 × 1 | — | — | — |
| 17 | 1 × 766, 2 × 55, 3 × 3, 4 × 3 | 1 × 2 | 1 × 1 | — |
| 17v | 1 × 1850, 2 × 314, 3 × 51, 4 × 12, 5 × 1, 6 × 1 | 1 × 3, 2 × 1 | 1 × 1 | — |
| 17l | 1 × 1320, 2 × 191, 3 × 22, 4 × 5, 5 × 1 | 1 × 1, 2 × 1 | — | — |
| 18 | 1 × 14 | — | 1 × 1 | — |
| 18v | 1 × 29 | — | 1 × 1 | — |
| 19 | 1 × 272 | 1 × 1 | 1 × 1 | — |
| 19v | 1 × 444 | 1 × 1 | 1 × 1 | — |

### Levels and stop bands at the close

A usable stop is positive and below the close. A qualifying target also exceeds the close with reward at least risk. Level shares use all fires. A dash marks no target test. Distances include every numeric stop. Band cells show inside / tight / wide among distances, bounds inclusive. Bold marks an exact horizon match. Five sessions have no exact slot and † marks short for comparison.

| Card | Limit | Usable stop | With target | In order | Qualifying | Distance n | Min | Median | Max | short 10d (3.00%–8.00%) | medium 30d (6.00%–15.00%) | long 60d (10.00%–25.00%) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 10 | 2394/2394 (100.00%) | 2245 | 2245/2394 (93.78%) | 999/2394 (41.73%) | 2394 | 0.52% | 4.00% | 23.65% | **58.40% / 30.95% / 10.65%** | 20.59% / 78.07% / 1.34% | 6.22% / 93.78% / 0.00% |
| 1v | 10 | 4015/4015 (100.00%) | 3836 | 3836/4015 (95.54%) | 1906/4015 (47.47%) | 4015 | 0.45% | 3.77% | 23.65% | **57.11% / 34.25% / 8.64%** | 18.51% / 80.57% / 0.92% | 4.38% / 95.62% / 0.00% |
| 2 | 10 | 45/45 (100.00%) | 0 | — | — | 45 | 1.09% | 2.36% | 6.51% | **37.78% / 62.22% / 0.00%** | 4.44% / 95.56% / 0.00% | 0.00% / 100.00% / 0.00% |
| 2v | 10 | 288/288 (100.00%) | 0 | — | — | 288 | 0.97% | 3.79% | 26.81% | **49.65% / 36.11% / 14.24%** | 23.26% / 74.31% / 2.43% | 9.03% / 90.63% / 0.35% |
| 3 | 5 | 418/418 (100.00%) | 381 | 381/418 (91.15%) | 207/418 (49.52%) | 418 | 0.97% | 2.31% | 16.16% | 32.06% / 66.03% / 1.91% † | 3.83% / 95.93% / 0.24% | 0.96% / 99.04% / 0.00% |
| 3v | 5 | 610/610 (100.00%) | 441 | 441/610 (72.30%) | 215/610 (35.25%) | 610 | 0.88% | 2.55% | 16.16% | 36.07% / 62.13% / 1.80% † | 5.25% / 94.59% / 0.16% | 0.82% / 99.18% / 0.00% |
| 4 | 10 | 2868/2868 (100.00%) | 2707 | 2707/2868 (94.39%) | 1252/2868 (43.65%) | 2868 | 0.52% | 3.90% | 23.65% | **58.12% / 32.22% / 9.66%** | 19.67% / 79.18% / 1.15% | 5.44% / 94.56% / 0.00% |
| 4v | 10 | 2394/2394 (100.00%) | 2245 | 2245/2394 (93.78%) | 999/2394 (41.73%) | 2394 | 0.52% | 4.00% | 23.65% | **58.40% / 30.95% / 10.65%** | 20.59% / 78.07% / 1.34% | 6.22% / 93.78% / 0.00% |
| 5 | 10 | 1002/1002 (100.00%) | 786 | 786/1002 (78.44%) | 367/1002 (36.63%) | 1002 | 1.36% | 4.00% | 24.64% | **65.87% / 24.65% / 9.48%** | 21.26% / 77.74% / 1.00% | 3.89% / 96.11% / 0.00% |
| 5v | 10 | 424/424 (100.00%) | 413 | 413/424 (97.41%) | 308/424 (72.64%) | 424 | 1.36% | 3.73% | 18.33% | **65.57% / 28.07% / 6.37%** | 16.75% / 83.02% / 0.24% | 3.07% / 96.93% / 0.00% |
| 6 | 10 | 347/347 (100.00%) | 315 | 315/347 (90.78%) | 59/347 (17.00%) | 347 | 2.35% | 6.44% | 35.60% | **61.67% / 3.46% / 34.87%** | 48.13% / 44.09% / 7.78% | 20.46% / 78.39% / 1.15% |
| 6v | 10 | 456/456 (100.00%) | 389 | 389/456 (85.31%) | 63/456 (13.82%) | 456 | 2.35% | 7.03% | 36.27% | **55.70% / 2.63% / 41.67%** | 50.88% / 38.82% / 10.31% | 26.10% / 72.37% / 1.54% |
| 7 | 10 | 642/642 (100.00%) | 623 | 623/642 (97.04%) | 431/642 (67.13%) | 642 | 0.33% | 2.97% | 24.57% | **41.74% / 50.93% / 7.32%** | 13.40% / 85.51% / 1.09% | 4.05% / 95.95% / 0.00% |
| 7v | 10 | 775/775 (100.00%) | 756 | 756/775 (97.55%) | 556/775 (71.74%) | 775 | 0.18% | 2.87% | 24.57% | **39.87% / 53.29% / 6.84%** | 12.39% / 86.71% / 0.90% | 3.35% / 96.65% / 0.00% |
| 8 | 10 | 73/73 (100.00%) | 73 | 73/73 (100.00%) | 35/73 (47.95%) | 73 | 2.42% | 10.88% | 35.52% | **26.03% / 1.37% / 72.60%** | 63.01% / 12.33% / 24.66% | 54.79% / 42.47% / 2.74% |
| 8v | 10 | 113/113 (100.00%) | 113 | 113/113 (100.00%) | 57/113 (50.44%) | 113 | 2.42% | 10.13% | 35.52% | **32.74% / 1.77% / 65.49%** | 61.06% / 16.81% / 22.12% | 46.90% / 49.56% / 3.54% |
| 9 | 5 | 57/57 (100.00%) | 57 | 57/57 (100.00%) | 57/57 (100.00%) | 57 | 4.68% | 5.83% | 10.09% | 96.49% / 0.00% / 3.51% † | 47.37% / 52.63% / 0.00% | 1.75% / 98.25% / 0.00% |
| 9v | 5 | 177/177 (100.00%) | 177 | 177/177 (100.00%) | 177/177 (100.00%) | 177 | 3.62% | 4.67% | 10.09% | 98.87% / 0.00% / 1.13% † | 15.25% / 84.75% / 0.00% | 0.56% / 99.44% / 0.00% |
| 10 | 5 | 87/87 (100.00%) | 87 | 87/87 (100.00%) | 59/87 (67.82%) | 87 | 1.46% | 4.70% | 13.58% | 77.01% / 14.94% / 8.05% † | 24.14% / 75.86% / 0.00% | 2.30% / 97.70% / 0.00% |
| 10v | 5 | 45/45 (100.00%) | 45 | 45/45 (100.00%) | 34/45 (75.56%) | 45 | 1.46% | 4.32% | 7.43% | 84.44% / 15.56% / 0.00% † | 13.33% / 86.67% / 0.00% | 0.00% / 100.00% / 0.00% |
| 11 | 10 | 222/222 (100.00%) | 222 | 222/222 (100.00%) | 222/222 (100.00%) | 222 | 5.00% | 5.00% | 5.00% | **100.00% / 0.00% / 0.00%** | 0.00% / 100.00% / 0.00% | 0.00% / 100.00% / 0.00% |
| 11v | 10 | 283/283 (100.00%) | 283 | 283/283 (100.00%) | 283/283 (100.00%) | 283 | 5.00% | 5.00% | 5.00% | **100.00% / 0.00% / 0.00%** | 0.00% / 100.00% / 0.00% | 0.00% / 100.00% / 0.00% |
| 12 | 60 | 810/810 (100.00%) | 0 | — | — | 810 | 1.47% | 5.01% | 22.99% | 73.95% / 11.11% / 14.94% | 31.98% / 67.04% / 0.99% | **8.27% / 91.73% / 0.00%** |
| 12v | 60 | 118/118 (100.00%) | 0 | — | — | 118 | 1.91% | 3.93% | 14.12% | 77.97% / 19.49% / 2.54% | 16.10% / 83.90% / 0.00% | **1.69% / 98.31% / 0.00%** |
| 12q | 60 | 17/17 (100.00%) | 0 | — | — | 17 | 3.20% | 5.71% | 14.18% | 82.35% / 0.00% / 17.65% | 29.41% / 70.59% / 0.00% | **5.88% / 94.12% / 0.00%** |
| 12vq | 60 | 1/1 (100.00%) | 0 | — | — | 1 | 9.40% | 9.40% | 9.40% | 0.00% / 0.00% / 100.00% | 100.00% / 0.00% / 0.00% | **0.00% / 100.00% / 0.00%** |
| 13 | 60 | 710/710 (100.00%) | 0 | — | — | 710 | 2.88% | 6.00% | 15.20% | 92.39% / 0.28% / 7.32% | 50.42% / 49.44% / 0.14% | **1.55% / 98.45% / 0.00%** |
| 13v | 60 | 910/910 (100.00%) | 0 | — | — | 910 | 2.88% | 6.48% | 16.29% | 82.75% / 0.22% / 17.03% | 61.21% / 38.57% / 0.22% | **3.74% / 96.26% / 0.00%** |
| 13q | 60 | 8/8 (100.00%) | 0 | — | — | 8 | 5.47% | 6.69% | 9.88% | 87.50% / 0.00% / 12.50% | 75.00% / 25.00% / 0.00% | **0.00% / 100.00% / 0.00%** |
| 13vq | 60 | 13/13 (100.00%) | 0 | — | — | 13 | 5.47% | 7.35% | 9.88% | 69.23% / 0.00% / 30.77% | 84.62% / 15.38% / 0.00% | **0.00% / 100.00% / 0.00%** |
| 15 | 60 | 457/457 (100.00%) | 0 | — | — | 457 | 0.02% | 5.84% | 23.31% | 40.48% / 27.57% / 31.95% | 44.20% / 50.55% / 5.25% | **19.04% / 80.96% / 0.00%** |
| 15v | 60 | 957/957 (100.00%) | 0 | — | — | 957 | 0.01% | 4.81% | 23.31% | 44.62% / 33.44% / 21.94% | 35.01% / 61.76% / 3.24% | **11.81% / 88.19% / 0.00%** |
| 15q | 60 | 6/6 (100.00%) | 0 | — | — | 6 | 6.90% | 8.19% | 10.67% | 50.00% / 0.00% / 50.00% | 100.00% / 0.00% / 0.00% | **16.67% / 83.33% / 0.00%** |
| 15vq | 60 | 22/22 (100.00%) | 0 | — | — | 22 | 3.39% | 5.56% | 10.67% | 86.36% / 0.00% / 13.64% | 45.45% / 54.55% / 0.00% | **4.55% / 95.45% / 0.00%** |
| 17 | 10 | 900/900 (100.00%) | 886 | 886/900 (98.44%) | 742/900 (82.44%) | 900 | 0.49% | 2.63% | 16.59% | **37.67% / 58.56% / 3.78%** | 9.00% / 90.89% / 0.11% | 1.33% / 98.67% / 0.00% |
| 17v | 10 | 2696/2696 (100.00%) | 2680 | 2680/2696 (99.41%) | 2321/2696 (86.09%) | 2696 | 0.42% | 2.28% | 16.59% | **30.16% / 67.36% / 2.49%** | 5.93% / 93.99% / 0.07% | 0.96% / 99.04% / 0.00% |
| 17l | 10 | 1796/1796 (100.00%) | 1794 | 1794/1796 (99.89%) | 1579/1796 (87.92%) | 1796 | 0.42% | 2.10% | 16.23% | **26.39% / 71.77% / 1.84%** | 4.40% / 95.55% / 0.06% | 0.78% / 99.22% / 0.00% |
| 18 | 5 | 15/15 (100.00%) | 15 | 15/15 (100.00%) | 8/15 (53.33%) | 15 | 4.78% | 9.24% | 23.02% | 33.33% / 0.00% / 66.67% † | 73.33% / 13.33% / 13.33% | 40.00% / 60.00% / 0.00% |
| 18v | 5 | 30/30 (100.00%) | 30 | 30/30 (100.00%) | 14/30 (46.67%) | 30 | 2.90% | 8.47% | 23.02% | 40.00% / 3.33% / 56.67% † | 73.33% / 20.00% / 6.67% | 26.67% / 73.33% / 0.00% |
| 19 | 60 | 274/274 (100.00%) | 0 | — | — | 274 | 0.64% | 4.75% | 11.26% | 71.90% / 17.88% / 10.22% | 30.66% / 69.34% / 0.00% | **1.82% / 98.18% / 0.00%** |
| 19v | 60 | 446/446 (100.00%) | 0 | — | — | 446 | 0.64% | 5.98% | 14.48% | 62.11% / 11.43% / 26.46% | 49.78% / 50.22% / 0.00% | **9.87% / 90.13% / 0.00%** |

### Missing readings

One primary reason per card and stock-night. A separate levels column counts fires without printable levels.

| Card | Missing | Reason × stock-nights | Level gaps |
| --- | --- | --- | --- |
| 1 | 12424 | too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55 | — |
| 1v | 12424 | too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55 | — |
| 2 | 12424 | too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55 | — |
| 2v | 12424 | too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55 | — |
| 3 | 12424 | too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55 | — |
| 3v | 12424 | too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55 | — |
| 4 | 12424 | too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55 | — |
| 4v | 12424 | too_few_sessions × 12312, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55 | — |
| 5 | 11504 | too_few_sessions × 11400, disputed_CMCSA × 2, disputed_HON × 51, disputed_SPGI × 51 | — |
| 5v | 11504 | too_few_sessions × 11400, disputed_CMCSA × 2, disputed_HON × 51, disputed_SPGI × 51 | — |
| 6 | 4798 | too_few_sessions × 4332, disputed_CMCSA × 224, disputed_HON × 122, disputed_SPGI × 120 | — |
| 6v | 4798 | too_few_sessions × 4332, disputed_CMCSA × 224, disputed_HON × 122, disputed_SPGI × 120 | — |
| 7 | 8430 | too_few_sessions × 7964, disputed_CMCSA × 224, disputed_HON × 122, disputed_SPGI × 120 | — |
| 7v | 8430 | too_few_sessions × 7964, disputed_CMCSA × 224, disputed_HON × 122, disputed_SPGI × 120 | — |
| 8 | 11274 | too_few_sessions × 11172, disputed_CMCSA × 2, disputed_HON × 50, disputed_SPGI × 50 | — |
| 8v | 11274 | too_few_sessions × 11172, disputed_CMCSA × 2, disputed_HON × 50, disputed_SPGI × 50 | — |
| 9 | 4604 | too_few_sessions × 4560, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21 | — |
| 9v | 4604 | too_few_sessions × 4560, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21 | — |
| 10 | 32806 | too_few_sessions × 32604, disputed_CMCSA × 2, disputed_HON × 100, disputed_SPGI × 100 | — |
| 10v | 31902 | too_few_sessions × 31692, disputed_CMCSA × 2, disputed_HON × 104, disputed_SPGI × 104 | — |
| 11 | 13804 | too_few_sessions × 13680, disputed_CMCSA × 2, disputed_HON × 61, disputed_SPGI × 61 | — |
| 11v | 13804 | too_few_sessions × 13680, disputed_CMCSA × 2, disputed_HON × 61, disputed_SPGI × 61 | — |
| 12 | 45462 | too_few_sessions × 45372, disputed_CMCSA × 2, disputed_HON × 44, disputed_SPGI × 44 | — |
| 12v | 45462 | too_few_sessions × 45372, disputed_CMCSA × 2, disputed_HON × 44, disputed_SPGI × 44 | — |
| 12q | 45462 | too_few_sessions × 45372, disputed_CMCSA × 2, disputed_HON × 44, disputed_SPGI × 44 | — |
| 12vq | 45462 | too_few_sessions × 45372, disputed_CMCSA × 2, disputed_HON × 44, disputed_SPGI × 44 | — |
| 13 | 7134 | too_few_sessions × 7068, disputed_CMCSA × 2, disputed_HON × 32, disputed_SPGI × 32 | — |
| 13v | 7134 | too_few_sessions × 7068, disputed_CMCSA × 2, disputed_HON × 32, disputed_SPGI × 32 | — |
| 13q | 7134 | too_few_sessions × 7068, disputed_CMCSA × 2, disputed_HON × 32, disputed_SPGI × 32 | — |
| 13vq | 7134 | too_few_sessions × 7068, disputed_CMCSA × 2, disputed_HON × 32, disputed_SPGI × 32 | — |
| 15 | 45462 | too_few_sessions × 45372, disputed_CMCSA × 2, disputed_HON × 44, disputed_SPGI × 44 | — |
| 15v | 45462 | too_few_sessions × 45372, disputed_CMCSA × 2, disputed_HON × 44, disputed_SPGI × 44 | — |
| 15q | 45462 | too_few_sessions × 45372, disputed_CMCSA × 2, disputed_HON × 44, disputed_SPGI × 44 | — |
| 15vq | 45462 | too_few_sessions × 45372, disputed_CMCSA × 2, disputed_HON × 44, disputed_SPGI × 44 | — |
| 17 | 4604 | too_few_sessions × 4560, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21 | — |
| 17v | 4604 | too_few_sessions × 4560, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21 | — |
| 17l | 4604 | too_few_sessions × 4560, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21 | — |
| 18 | 11274 | too_few_sessions × 11172, disputed_CMCSA × 2, disputed_HON × 50, disputed_SPGI × 50 | — |
| 18v | 11274 | too_few_sessions × 11172, disputed_CMCSA × 2, disputed_HON × 50, disputed_SPGI × 50 | — |
| 19 | 11504 | too_few_sessions × 11400, disputed_CMCSA × 2, disputed_HON × 51, disputed_SPGI × 51 | — |
| 19v | 11504 | too_few_sessions × 11400, disputed_CMCSA × 2, disputed_HON × 51, disputed_SPGI × 51 | — |

## 2,469 stocks

### Stock state

Median number of stocks outside an uptrend on nights with at least one known stock state is **1697**. Unknown stock states by reason, in stock-nights — too_few_sessions × 132970, no_bar_tonight × 7562, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14.

Both state tables show fires / readable stock-nights, then median [p10–p90] fires per night × nights with a reading in that state.

| Card | Uptrend | No trend | Downtrend | Unknown |
| --- | --- | --- | --- | --- |
| 1 | 27238/126301 (21.57%) · 131 [60–235] × 189 | 0/211615 (0.00%) · 0 [0–0] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | — |
| 1v | 45189/126301 (35.78%) · 232 [106–373] × 189 | 0/211615 (0.00%) · 0 [0–0] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | — |
| 2 | 686/126074 (0.54%) · 3 [0–8] × 189 | 0/211122 (0.00%) · 0 [0–0] × 189 | 0/119719 (0.00%) · 0 [0–0] × 189 | — |
| 2v | 4547/126074 (3.61%) · 16 [6–50] × 189 | 0/211122 (0.00%) · 0 [0–0] × 189 | 0/119719 (0.00%) · 0 [0–0] × 189 | — |
| 3 | 4905/126301 (3.88%) · 20 [6–50] × 189 | 0/211615 (0.00%) · 0 [0–0] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | — |
| 3v | 7201/126301 (5.70%) · 35 [10–74] × 189 | 0/211615 (0.00%) · 0 [0–0] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | — |
| 4 | 32273/126301 (25.55%) · 169 [74–273] × 189 | 0/211615 (0.00%) · 0 [0–0] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | — |
| 4v | 27238/126301 (21.57%) · 131 [60–235] × 189 | 0/211615 (0.00%) · 0 [0–0] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | — |
| 5 | 768/126301 (0.61%) · 3 [0–9] × 189 | 8855/211615 (4.18%) · 38 [17–88] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | 105/9860 (1.06%) · 0 [0–0] × 145 |
| 5v | 611/126301 (0.48%) · 3 [0–7] × 189 | 3322/211615 (1.57%) · 16 [7–31] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | 99/9860 (1.00%) · 0 [0–0] × 145 |
| 6 | 3/126004 (0.00%) · 0 [0–0] × 189 | 521/211153 (0.25%) · 1 [0–8] × 189 | 2319/119631 (1.94%) · 5 [1–32] × 189 | 614/85855 (0.72%) · 0 [0–7] × 224 |
| 6v | 5/126004 (0.00%) · 0 [0–0] × 189 | 892/211153 (0.42%) · 2 [0–14] × 189 | 2860/119631 (2.39%) · 7 [1–39] × 189 | 812/85855 (0.95%) · 0 [0–10] × 224 |
| 7 | 54/126004 (0.04%) · 0 [0–1] × 189 | 2583/211153 (1.22%) · 8 [1–30] × 189 | 3158/119631 (2.64%) · 8 [1–44] × 189 | 816/46586 (1.75%) · 0 [0–1] × 208 |
| 7v | 56/126004 (0.04%) · 0 [0–1] × 189 | 3005/211153 (1.42%) · 9 [2–34] × 189 | 3909/119631 (3.27%) · 10 [2–50] × 189 | 1003/46586 (2.15%) · 0 [0–1] × 208 |
| 8 | 170/126301 (0.13%) · 0 [0–3] × 189 | 1252/211615 (0.59%) · 5 [1–16] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | 3/12325 (0.02%) · 0 [0–0] × 159 |
| 8v | 301/126301 (0.24%) · 1 [0–5] × 189 | 1711/211615 (0.81%) · 7 [1–21] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | 4/12325 (0.03%) · 0 [0–0] × 159 |
| 9 | 973/126074 (0.77%) · 4 [1–12] × 189 | 630/211122 (0.30%) · 2 [0–7] × 189 | 0/119719 (0.00%) · 0 [0–0] × 189 | 207/83726 (0.25%) · 0 [0–4] × 223 |
| 10 | 388/58560 (0.66%) · 3 [0–9] × 100 | 673/107986 (0.62%) · 3 [0–16] × 100 | 0/73180 (0.00%) · 0 [0–0] × 100 | — |
| 10v | 192/62199 (0.31%) · 1 [0–4] × 104 | 268/112388 (0.24%) · 1 [0–7] × 104 | 0/74839 (0.00%) · 0 [0–0] × 104 | — |
| 11 | 218/124193 (0.18%) · 1 [0–3] × 183 | 3316/205879 (1.61%) · 17 [7–29] × 183 | 0/113071 (0.00%) · 0 [0–0] × 183 | — |
| 11v | 331/124193 (0.27%) · 2 [0–4] × 183 | 4467/205879 (2.17%) · 23 [12–42] × 183 | 0/113071 (0.00%) · 0 [0–0] × 183 | — |
| 12 | 1487/24424 (6.09%) · 31 [9–65] × 44 | 6602/47499 (13.90%) · 147.5 [57–238] × 44 | 0/32905 (0.00%) · 0 [0–0] × 44 | — |
| 12v | 145/24424 (0.59%) · 3 [1–7] × 44 | 922/47499 (1.94%) · 18.5 [5–35] × 44 | 0/32905 (0.00%) · 0 [0–0] × 44 | — |
| 13 | 2338/126301 (1.85%) · 8 [2–26] × 189 | 2050/211615 (0.97%) · 4 [0–26] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | 217/56755 (0.38%) · 0 [0–1] × 212 |
| 13v | 3452/126301 (2.73%) · 13 [3–41] × 189 | 2862/211615 (1.35%) · 6 [1–35] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | 362/56755 (0.64%) · 0 [0–1] × 212 |
| 15 | 399/24424 (1.63%) · 7 [2–19] × 44 | 2654/47499 (5.59%) · 53 [19–104] × 44 | 0/32905 (0.00%) · 0 [0–0] × 44 | — |
| 15v | 399/24424 (1.63%) · 7 [2–19] × 44 | 5782/47499 (12.17%) · 121.5 [93–192] × 44 | 1055/32905 (3.21%) · 20.5 [13–37] × 44 | — |
| 17 | 73/126074 (0.06%) · 0 [0–1] × 189 | 3277/211122 (1.55%) · 14 [4–34] × 189 | 4827/119719 (4.03%) · 19 [5–48] × 189 | 2295/83726 (2.74%) · 0 [0–33] × 223 |
| 17v | 108/126301 (0.09%) · 0 [0–2] × 189 | 9803/211615 (4.63%) · 45 [15–103] × 189 | 13433/120014 (11.19%) · 51 [19–133] × 189 | 5898/84012 (7.02%) · 1 [0–91] × 223 |
| 17l | 33/126074 (0.03%) · 0 [0–1] × 189 | 6509/211122 (3.08%) · 29 [8–71] × 189 | 8587/119719 (7.17%) · 33 [11–96] × 189 | 3594/83726 (4.29%) · 1 [0–50] × 223 |
| 18 | 0/126074 (0.00%) · 0 [0–0] × 189 | 523/211122 (0.25%) · 2 [0–6] × 189 | 0/119719 (0.00%) · 0 [0–0] × 189 | 11/12284 (0.09%) · 0 [0–0] × 159 |
| 18v | 0/126074 (0.00%) · 0 [0–0] × 189 | 885/211122 (0.42%) · 3 [0–10] × 189 | 0/119719 (0.00%) · 0 [0–0] × 189 | 16/12284 (0.13%) · 0 [0–0] × 159 |
| 19 | 193/126301 (0.15%) · 1 [0–3] × 189 | 1333/211615 (0.63%) · 5 [2–14] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | 32/9860 (0.32%) · 0 [0–0] × 145 |
| 19v | 328/126301 (0.26%) · 1 [0–5] × 189 | 2191/211615 (1.04%) · 10 [4–22] × 189 | 0/120014 (0.00%) · 0 [0–0] × 189 | 49/9860 (0.50%) · 0 [0–0] × 145 |

### Coverage and overlap

| Set | Unit or stock state | Held | Any readable | Confirmed / held¹ | Unknown | Known misses | Hits / decided | All readable only |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 + 2 | Stock-night | 599967 | 457930 | 27493/599967 (4.58%) | 142995 | 429479 | 27493/456972 (6.02%) | 27436/456915 (6.00%) |
| 1 + 2 | Stock-week | 125919 | 94528 | 14217/125919 (11.29%) | 31657 | 80045 | 14217/94262 (15.08%) | 14181/94226 (15.05%) |
| 1 + 2 | Uptrend | 126301 | 126301 | 27493/126301 (21.77%) | 170 | 98638 | 27493/126131 (21.80%) | 27436/126074 (21.76%) |
| 1 + 2 | No trend | 211615 | 211615 | 0/211615 (0.00%) | 493 | 211122 | 0/211122 (0.00%) | 0/211122 (0.00%) |
| 1 + 2 | Downtrend | 120014 | 120014 | 0/120014 (0.00%) | 295 | 119719 | 0/119719 (0.00%) | 0/119719 (0.00%) |
| 1 + 2 | Unknown | 142037 | 0 | 0/142037 (0.00%) | 142037 | 0 | 0/0 (—) | 0/0 (—) |
| 17 bases | Stock-night | 599967 | 544390 | 80753/599967 (13.46%) | 436008 | 83206 | 80753/163959 (49.25%) | 21352/104558 (20.42%) |
| 17 bases | Stock-week | 125919 | 114239 | 49766/125919 (39.52%) | 66374 | 9779 | 49766/59545 (83.58%) | 11595/21374 (54.25%) |
| 17 bases | Uptrend | 126301 | 126301 | 38750/126301 (30.68%) | 71137 | 16414 | 38750/55164 (70.25%) | 7959/24373 (32.65%) |
| 17 bases | No trend | 211615 | 211615 | 27899/211615 (13.18%) | 146674 | 37042 | 27899/64941 (42.96%) | 10335/47377 (21.81%) |
| 17 bases | Downtrend | 120014 | 120014 | 9939/120014 (8.28%) | 80325 | 29750 | 9939/39689 (25.04%) | 3058/32808 (9.32%) |
| 17 bases | Unknown | 142037 | 86460 | 4165/142037 (2.93%) | 137872 | 0 | 4165/4165 (100.00%) | 0/0 (—) |

¹ Confirmed / held is a lower bound. A single fire confirms coverage. Otherwise any missing component leaves the unit unknown. Decided-only coverage can skew high. All readable only uses observations where every card in that row’s set can be read. The baseline and 17-base samples here can differ. The opening comparison fixes the same denominator for both. Weeks are per stock, Monday through Sunday, using held trading sessions including partial boundary weeks.

Starting from 1 and 2, each new card must fire against known misses on every selected card. Eligible gaps are those misses for which the added card could be read. Equal gains go to the lower card number. Outside counts known no-trend and downtrend additions. The common sample requires all 17 readings.

| Sample | Step | Card | New stock-nights | Outside uptrend | Eligible gaps | Tied cards |
| --- | --- | --- | --- | --- | --- | --- |
| Available | 1 | 5 Uncovered sector, all cash | 9085 | 8829 | 429479 | — |
| Available | 2 | 17 Failed breakdown reclaim | 8107 | 8067 | 420394 | — |
| Available | 3 | 12 Quality pullback | 6097 | 5486 | 93890 | — |
| Common | 1 | 12 Quality pullback | 7231 | 6594 | 98138 | — |
| Common | 2 | 17 Failed breakdown reclaim | 2093 | 2092 | 90907 | — |
| Common | 3 | 7 Lower-band reclaim | 1319 | 1318 | 88814 | — |

### Nightly fires

Possible nights use calendar depth alone. Measured nights have at least one readable stock. A readable pair is one stock on one night. Counts include measured zeros. The median averages the two middle counts for even samples. P10 and P90 use nearest rank. Short warm-up counts fires with fewer than 100 closes including tonight. Width tie is the share of squeeze fires with any qualifying two-decimal minimum tied with an earlier width in its window.

| Card | Bars | Possible | Measured | Readable pairs | Fires | Median | P10 | P90 | Min | Max | Short warm-up | Width tie |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 55 | 189 | 189 | 457930 | 27238 | 131 | 60 | 235 | 20 | 412 | — | — |
| 1v | 55 | 189 | 189 | 457930 | 45189 | 232 | 106 | 373 | 76 | 585 | — | — |
| 2 | 55 | 189 | 189 | 456915 | 686 | 3 | 0 | 8 | 0 | 36 | — | — |
| 2v | 55 | 189 | 189 | 456915 | 4547 | 16 | 6 | 50 | 2 | 249 | — | — |
| 3 | 55 | 189 | 189 | 457930 | 4905 | 20 | 6 | 50 | 0 | 159 | — | — |
| 3v | 55 | 189 | 189 | 457930 | 7201 | 35 | 10 | 74 | 0 | 204 | — | — |
| 4 | 55 | 189 | 189 | 457930 | 32273 | 169 | 74 | 273 | 45 | 413 | — | — |
| 4v | 55 | 189 | 189 | 457930 | 27238 | 131 | 60 | 235 | 20 | 412 | — | — |
| 5 | 51 | 193 | 193 | 467790 | 9728 | 42 | 18 | 91 | 3 | 308 | — | — |
| 5v | 51 | 193 | 193 | 467790 | 4032 | 19 | 8 | 35 | 0 | 75 | — | — |
| 6 | 20 | 224 | 224 | 542643 | 3457 | 7 | 1 | 43 | 0 | 114 | 1328 | — |
| 6v | 20 | 224 | 224 | 542643 | 4569 | 11 | 2 | 54 | 0 | 165 | 1771 | — |
| 7 | 36 | 208 | 208 | 503374 | 6611 | 17 | 4 | 85 | 0 | 382 | 2094 | — |
| 7v | 36 | 208 | 208 | 503374 | 7973 | 21 | 6 | 104 | 1 | 473 | 2494 | — |
| 8 | 50 | 194 | 194 | 470255 | 1425 | 5 | 1 | 18 | 0 | 39 | — | — |
| 8v | 50 | 194 | 194 | 470255 | 2016 | 8 | 1 | 23 | 0 | 59 | — | — |
| 9 | 21 | 223 | 223 | 540641 | 1810 | 6 | 2 | 17 | 0 | 38 | — | — |
| 10 | 144 | 100 | 100 | 239726 | 1061 | 8 | 1 | 24 | 0 | 69 | — | 82/1061 (7.73%) |
| 10v | 140 | 104 | 104 | 249426 | 460 | 3 | 0 | 11 | 0 | 34 | — | 17/460 (3.70%) |
| 11 | 61 | 183 | 183 | 443143 | 3534 | 17 | 8 | 30 | 0 | 74 | — | — |
| 11v | 61 | 183 | 183 | 443143 | 4798 | 24 | 12 | 44 | 0 | 87 | — | — |
| 12 | 200 | 44 | 44 | 104828 | 8089 | 179.5 | 68 | 280 | 54 | 310 | — | — |
| 12v | 200 | 44 | 44 | 104828 | 1067 | 22 | 8 | 41 | 4 | 60 | — | — |
| 13 | 32 | 212 | 212 | 514685 | 4605 | 13 | 3 | 45 | 0 | 217 | — | — |
| 13v | 32 | 212 | 212 | 514685 | 6676 | 20 | 4 | 63 | 1 | 307 | — | — |
| 15 | 200 | 44 | 44 | 104828 | 3053 | 61.5 | 21 | 109 | 13 | 179 | — | — |
| 15v | 200 | 44 | 44 | 104828 | 7236 | 153.5 | 118 | 244 | 102 | 282 | — | — |
| 17 | 21 | 223 | 223 | 540641 | 10472 | 35 | 13 | 81 | 3 | 334 | — | — |
| 17v | 21 | 223 | 223 | 541942 | 29242 | 101 | 47 | 249 | 14 | 839 | — | — |
| 17l | 21 | 223 | 223 | 540641 | 18723 | 64 | 26 | 156 | 3 | 505 | — | — |
| 18 | 50 | 194 | 194 | 469199 | 534 | 2 | 0 | 6 | 0 | 16 | — | — |
| 18v | 50 | 194 | 194 | 469199 | 901 | 3 | 0 | 10 | 0 | 30 | — | — |
| 19 | 51 | 193 | 193 | 467790 | 1558 | 6 | 3 | 17 | 0 | 46 | — | — |
| 19v | 51 | 193 | 193 | 467790 | 2568 | 11 | 5 | 25 | 1 | 52 | — | — |

### SPY state

Unknown SPY states by reason (stock-nights) — too_few_sessions × 133326.

| Card | Uptrend | No trend | Downtrend | Unknown |
| --- | --- | --- | --- | --- |
| 1 | 10801/195950 (5.51%) · 117 [70–222] × 81 | 10541/176987 (5.96%) · 143 [48–235] × 73 | 5896/84993 (6.94%) · 146 [87–320] × 35 | — |
| 1v | 21989/195950 (11.22%) · 271 [149–405] × 81 | 15757/176987 (8.90%) · 197 [98–362] × 73 | 7443/84993 (8.76%) · 188 [109–380] × 35 | — |
| 2 | 325/195540 (0.17%) · 3 [1–9] × 81 | 291/176576 (0.16%) · 3 [0–7] × 73 | 70/84799 (0.08%) · 2 [0–4] × 35 | — |
| 2v | 2141/195540 (1.09%) · 22 [7–56] × 81 | 2016/176576 (1.14%) · 17 [9–49] × 73 | 390/84799 (0.46%) · 10 [4–15] × 35 | — |
| 3 | 2481/195950 (1.27%) · 25 [10–51] × 81 | 1737/176987 (0.98%) · 19 [6–44] × 73 | 687/84993 (0.81%) · 16 [3–41] × 35 | — |
| 3v | 3683/195950 (1.88%) · 42 [15–77] × 81 | 2624/176987 (1.48%) · 35 [11–57] × 73 | 894/84993 (1.05%) · 21 [4–59] × 35 | — |
| 4 | 15011/195950 (7.66%) · 181 [101–276] × 81 | 11305/176987 (6.39%) · 154 [63–243] × 73 | 5957/84993 (7.01%) · 146 [88–328] × 35 | — |
| 4v | 10801/195950 (5.51%) · 117 [70–222] × 81 | 10541/176987 (5.96%) · 143 [48–235] × 73 | 5896/84993 (6.94%) · 146 [87–320] × 35 | — |
| 5 | 3553/196101 (1.81%) · 37 [20–69] × 81 | 4323/177124 (2.44%) · 51 [21–102] × 73 | 1754/85014 (2.06%) · 43 [9–101] × 35 | 98/9551 (1.03%) · 23 [6–46] × 4 |
| 5v | 1523/196101 (0.78%) · 17 [8–31] × 81 | 1587/177124 (0.90%) · 21 [10–36] × 73 | 826/85014 (0.97%) · 21 [7–36] × 35 | 96/9551 (1.01%) · 16.5 [12–51] × 4 |
| 6 | 1023/196513 (0.52%) · 5 [1–37] × 81 | 1011/177400 (0.57%) · 8 [1–35] × 73 | 822/85028 (0.97%) · 10 [1–65] × 35 | 601/83702 (0.72%) · 10 [2–44] × 35 |
| 6v | 1350/196513 (0.69%) · 7 [2–47] × 81 | 1348/177400 (0.76%) · 11 [1–52] × 73 | 1079/85028 (1.27%) · 14 [1–82] × 35 | 792/83702 (0.95%) · 14 [3–61] × 35 |
| 7 | 2113/196029 (1.08%) · 17 [6–66] × 81 | 2236/177039 (1.26%) · 17 [5–71] × 73 | 1464/84930 (1.72%) · 16 [4–129] × 35 | 798/45376 (1.76%) · 30 [1–119] × 19 |
| 7v | 2518/196029 (1.28%) · 20 [7–73] × 81 | 2693/177039 (1.52%) · 21 [6–81] × 73 | 1778/84930 (2.09%) · 21 [4–171] × 35 | 984/45376 (2.17%) · 33 [1–133] × 19 |
| 8 | 712/196141 (0.36%) · 7 [1–20] × 81 | 560/177156 (0.32%) · 5 [1–18] × 73 | 152/85018 (0.18%) · 2 [0–11] × 35 | 1/11940 (0.01%) · 0 [0–1] × 5 |
| 8v | 1072/196141 (0.55%) · 11 [3–29] × 81 | 732/177156 (0.41%) · 8 [2–19] × 73 | 211/85018 (0.25%) · 3 [1–16] × 35 | 1/11940 (0.01%) · 0 [0–1] × 5 |
| 9 | 803/196823 (0.41%) · 8 [2–20] × 81 | 695/177586 (0.39%) · 7 [2–21] × 73 | 128/85104 (0.15%) · 3 [0–9] × 35 | 184/81128 (0.23%) · 5 [1–9] × 34 |
| 10 | 519/83720 (0.62%) · 12 [4–25] × 35 | 484/93501 (0.52%) · 9 [2–25] × 39 | 58/62505 (0.09%) · 1 [0–7] × 26 | — |
| 10v | 204/83760 (0.24%) · 4 [1–11] × 35 | 237/103099 (0.23%) · 4 [1–11] × 43 | 19/62567 (0.03%) · 0 [0–2] × 26 | — |
| 11 | 1670/195689 (0.85%) · 19 [9–32] × 81 | 1342/176813 (0.76%) · 16 [8–29] × 73 | 522/70641 (0.74%) · 19 [6–30] × 29 | — |
| 11v | 2255/195689 (1.15%) · 25 [13–45] × 81 | 1814/176813 (1.03%) · 23 [9–44] × 73 | 729/70641 (1.03%) · 27 [9–41] × 29 | — |
| 12 | — | 4223/42886 (9.85%) · 236.5 [168–298] × 18 | 3866/61942 (6.24%) · 139.5 [63–265] × 26 | — |
| 12v | — | 424/42886 (0.99%) · 21.5 [8–41] × 18 | 643/61942 (1.04%) · 22.5 [8–43] × 26 | — |
| 13 | 1645/196820 (0.84%) · 16 [5–37] × 81 | 2534/177712 (1.43%) · 18 [5–92] × 73 | 212/85185 (0.25%) · 5 [1–14] × 35 | 214/54968 (0.39%) · 6 [0–22] × 23 |
| 13v | 2412/196820 (1.23%) · 23 [9–46] × 81 | 3538/177712 (1.99%) · 27 [7–124] × 73 | 369/85185 (0.43%) · 7 [2–22] × 35 | 357/54968 (0.65%) · 9 [2–40] × 23 |
| 15 | — | 1703/42886 (3.97%) · 94.5 [47–146] × 18 | 1350/61942 (2.18%) · 52 [19–97] × 26 | — |
| 15v | — | 3619/42886 (8.44%) · 198 [135–268] × 18 | 3617/61942 (5.84%) · 130 [113–182] × 26 | — |
| 17 | 3020/196823 (1.53%) · 30 [12–66] × 81 | 3585/177586 (2.02%) · 45 [12–81] × 73 | 1615/85104 (1.90%) · 31 [13–83] × 35 | 2252/81128 (2.78%) · 45.5 [23–114] × 34 |
| 17v | 9306/197252 (4.72%) · 91 [49–213] × 81 | 9560/178014 (5.37%) · 99 [38–254] × 73 | 4623/85314 (5.42%) · 125 [45–189] × 35 | 5753/81362 (7.07%) · 114 [52–312] × 34 |
| 17l | 6271/196823 (3.19%) · 58 [29–149] × 81 | 5955/177586 (3.35%) · 60 [21–154] × 73 | 3005/85104 (3.53%) · 73 [22–158] × 35 | 3492/81128 (4.30%) · 67 [31–213] × 34 |
| 18 | 192/195729 (0.10%) · 2 [0–5] × 81 | 225/176743 (0.13%) · 2 [0–8] × 73 | 109/84824 (0.13%) · 3 [0–9] × 35 | 8/11903 (0.07%) · 2 [0–3] × 5 |
| 18v | 322/195729 (0.16%) · 3 [0–9] × 81 | 399/176743 (0.23%) · 4 [1–12] × 73 | 167/84824 (0.20%) · 4 [1–12] × 35 | 13/11903 (0.11%) · 2 [0–5] × 5 |
| 19 | 680/196101 (0.35%) · 6 [3–17] × 81 | 611/177124 (0.34%) · 7 [2–18] × 73 | 235/85014 (0.28%) · 6 [2–13] × 35 | 32/9551 (0.34%) · 7.5 [3–14] × 4 |
| 19v | 1054/196101 (0.54%) · 11 [5–24] × 81 | 985/177124 (0.56%) · 11 [4–25] × 73 | 480/85014 (0.56%) · 12 [6–28] × 35 | 49/9551 (0.51%) · 11 [7–20] × 4 |

### Simultaneous fires

Cells count shared stock-nights. Diagonal counts all fires. Confirmed alone requires known misses for all other bases. Unresolved alone has no observed co-fire but at least one unknown. Controls omit their own parent when checking uniqueness.

| Card | Confirmed alone | Unresolved alone | 1 | 1v | 2 | 2v | 3 | 3v | 4 | 4v | 5 | 5v | 6 | 6v | 7 | 7v | 8 | 8v | 9 | 10 | 10v | 11 | 11v | 12 | 12v | 13 | 13v | 15 | 15v | 17 | 17v | 17l | 18 | 18v | 19 | 19v |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0 | 0 | 27238 | 27238 | 431 | 431 | 1866 | 1866 | 27238 | 27238 | 508 | 465 | 1 | 2 | 16 | 17 | 0 | 0 | 99 | 169 | 106 | 118 | 157 | 841 | 89 | 371 | 547 | 208 | 208 | 31 | 45 | 13 | 0 | 0 | 64 | 120 |
| 1v | 1410 | 9680 | 27238 | 45189 | 519 | 519 | 3105 | 3105 | 32273 | 27238 | 733 | 602 | 3 | 5 | 46 | 48 | 169 | 300 | 104 | 226 | 139 | 218 | 297 | 1391 | 141 | 526 | 747 | 386 | 386 | 68 | 103 | 33 | 0 | 0 | 191 | 326 |
| 2 | 19 | 79 | 431 | 519 | 686 | 686 | 77 | 77 | 462 | 431 | 16 | 11 | 0 | 0 | 6 | 6 | 0 | 0 | 137 | 44 | 22 | 0 | 0 | 25 | 0 | 156 | 232 | 6 | 6 | 4 | 4 | 0 | 0 | 0 | 3 | 3 |
| 2v | 533 | 2173 | 431 | 519 | 686 | 4547 | 77 | 402 | 462 | 431 | 50 | 17 | 0 | 0 | 14 | 14 | 0 | 0 | 973 | 89 | 38 | 0 | 0 | 78 | 2 | 500 | 823 | 11 | 11 | 8 | 8 | 0 | 0 | 0 | 4 | 4 |
| 3 | 444 | 2042 | 1866 | 3105 | 77 | 77 | 4905 | 4905 | 2206 | 1866 | 103 | 26 | 1 | 1 | 1 | 3 | 24 | 38 | 14 | 36 | 22 | 9 | 8 | 121 | 3 | 139 | 195 | 30 | 30 | 1 | 2 | 1 | 0 | 0 | 9 | 14 |
| 3v | 812 | 3665 | 1866 | 3105 | 77 | 402 | 4905 | 7201 | 2206 | 1866 | 109 | 26 | 1 | 1 | 3 | 5 | 24 | 38 | 78 | 49 | 24 | 9 | 8 | 125 | 3 | 367 | 536 | 30 | 30 | 2 | 3 | 1 | 0 | 0 | 9 | 14 |
| 4 | 53 | 4300 | 27238 | 32273 | 462 | 462 | 2206 | 2206 | 32273 | 27238 | 733 | 602 | 1 | 3 | 26 | 27 | 0 | 0 | 99 | 178 | 114 | 135 | 186 | 879 | 92 | 423 | 617 | 215 | 215 | 41 | 62 | 20 | 0 | 0 | 106 | 182 |
| 4v | 0 | 0 | 27238 | 27238 | 431 | 431 | 1866 | 1866 | 27238 | 27238 | 508 | 465 | 1 | 2 | 16 | 17 | 0 | 0 | 99 | 169 | 106 | 118 | 157 | 841 | 89 | 371 | 547 | 208 | 208 | 31 | 45 | 13 | 0 | 0 | 64 | 120 |
| 5 | 960 | 6195 | 508 | 733 | 16 | 50 | 103 | 109 | 733 | 508 | 9728 | 0 | 17 | 28 | 178 | 181 | 0 | 0 | 200 | 201 | 71 | 0 | 0 | 1155 | 0 | 331 | 511 | 341 | 341 | 50 | 113 | 62 | 126 | 198 | 0 | 0 |
| 5v | 72 | 968 | 465 | 602 | 11 | 17 | 26 | 26 | 602 | 465 | 0 | 4032 | 0 | 0 | 6 | 7 | 0 | 0 | 6 | 6 | 3 | 1759 | 1089 | 563 | 563 | 18 | 29 | 200 | 200 | 111 | 218 | 105 | 0 | 0 | 659 | 1151 |
| 6 | 909 | 2394 | 1 | 3 | 0 | 0 | 1 | 1 | 1 | 1 | 17 | 0 | 3457 | 3457 | 34 | 51 | 67 | 67 | 7 | 0 | 0 | 0 | 0 | 6 | 0 | 0 | 2 | 1 | 30 | 25 | 42 | 17 | 27 | 42 | 0 | 0 |
| 6v | 1214 | 3129 | 2 | 5 | 0 | 0 | 1 | 1 | 3 | 2 | 28 | 0 | 3457 | 4569 | 34 | 51 | 110 | 110 | 12 | 0 | 0 | 0 | 0 | 12 | 0 | 1 | 3 | 2 | 49 | 26 | 43 | 17 | 45 | 70 | 0 | 0 |
| 7 | 1293 | 4409 | 16 | 46 | 6 | 14 | 1 | 3 | 26 | 16 | 178 | 6 | 34 | 34 | 6611 | 6611 | 3 | 8 | 9 | 8 | 0 | 7 | 6 | 87 | 3 | 8 | 13 | 34 | 134 | 630 | 1563 | 930 | 16 | 29 | 8 | 11 |
| 7v | 1643 | 5213 | 17 | 48 | 6 | 14 | 3 | 5 | 27 | 17 | 181 | 7 | 51 | 51 | 6611 | 7973 | 3 | 8 | 9 | 8 | 0 | 7 | 6 | 90 | 4 | 8 | 13 | 35 | 170 | 818 | 1947 | 1126 | 16 | 29 | 9 | 13 |
| 8 | 280 | 973 | 0 | 169 | 0 | 0 | 24 | 24 | 0 | 0 | 0 | 0 | 67 | 110 | 3 | 3 | 1425 | 1425 | 0 | 0 | 0 | 6 | 4 | 22 | 0 | 0 | 0 | 0 | 15 | 1 | 1 | 0 | 59 | 83 | 0 | 0 |
| 8v | 386 | 1418 | 0 | 300 | 0 | 0 | 38 | 38 | 0 | 0 | 0 | 0 | 67 | 110 | 8 | 8 | 1425 | 2016 | 0 | 1 | 1 | 11 | 7 | 31 | 1 | 0 | 0 | 0 | 17 | 2 | 3 | 1 | 69 | 100 | 0 | 0 |
| 9 | 108 | 1290 | 99 | 104 | 137 | 973 | 14 | 78 | 99 | 99 | 200 | 6 | 7 | 12 | 9 | 9 | 0 | 0 | 1810 | 33 | 7 | 2 | 2 | 74 | 0 | 3 | 28 | 0 | 0 | 3 | 3 | 0 | 67 | 67 | 0 | 0 |
| 10 | 171 | 343 | 169 | 226 | 44 | 89 | 36 | 49 | 178 | 169 | 201 | 6 | 0 | 0 | 8 | 8 | 0 | 1 | 33 | 1061 | 429 | 1 | 1 | 99 | 2 | 140 | 201 | 36 | 57 | 6 | 6 | 0 | 6 | 13 | 1 | 1 |
| 10v | 66 | 146 | 106 | 139 | 22 | 38 | 22 | 24 | 114 | 106 | 71 | 3 | 0 | 0 | 0 | 0 | 0 | 1 | 7 | 429 | 460 | 0 | 0 | 36 | 0 | 50 | 79 | 9 | 20 | 4 | 4 | 0 | 4 | 7 | 0 | 0 |
| 11 | 300 | 2551 | 118 | 218 | 0 | 0 | 9 | 9 | 135 | 118 | 0 | 1759 | 0 | 0 | 7 | 7 | 6 | 11 | 2 | 1 | 0 | 3534 | 2191 | 368 | 368 | 1 | 4 | 27 | 27 | 143 | 354 | 209 | 0 | 0 | 67 | 242 |
| 11v | 619 | 3585 | 157 | 297 | 0 | 0 | 8 | 8 | 186 | 157 | 0 | 1089 | 0 | 0 | 6 | 6 | 4 | 7 | 2 | 1 | 0 | 2191 | 4798 | 275 | 229 | 2 | 5 | 20 | 20 | 134 | 351 | 216 | 0 | 0 | 22 | 95 |
| 12 | 3066 | 8 | 841 | 1391 | 25 | 78 | 121 | 125 | 879 | 841 | 1155 | 563 | 6 | 12 | 87 | 90 | 22 | 31 | 74 | 99 | 36 | 368 | 275 | 8089 | 1067 | 312 | 418 | 3053 | 3053 | 81 | 171 | 90 | 25 | 49 | 206 | 410 |
| 12v | 225 | 0 | 89 | 141 | 0 | 2 | 3 | 3 | 92 | 89 | 0 | 563 | 0 | 0 | 3 | 4 | 0 | 1 | 0 | 2 | 0 | 368 | 229 | 1067 | 1067 | 6 | 6 | 438 | 438 | 58 | 101 | 43 | 0 | 0 | 206 | 410 |
| 13 | 708 | 2669 | 371 | 526 | 156 | 500 | 139 | 367 | 423 | 371 | 331 | 18 | 0 | 1 | 8 | 8 | 0 | 0 | 3 | 140 | 50 | 1 | 2 | 312 | 6 | 4605 | 4605 | 221 | 222 | 14 | 14 | 0 | 1 | 7 | 13 | 17 |
| 13v | 1018 | 3896 | 547 | 747 | 232 | 823 | 195 | 536 | 617 | 547 | 511 | 29 | 2 | 3 | 13 | 13 | 0 | 0 | 28 | 201 | 79 | 4 | 5 | 418 | 6 | 4605 | 6676 | 237 | 238 | 19 | 19 | 0 | 3 | 13 | 13 | 17 |
| 15 | 0 | 0 | 208 | 386 | 6 | 11 | 30 | 30 | 215 | 208 | 341 | 200 | 1 | 2 | 34 | 35 | 0 | 0 | 0 | 36 | 9 | 27 | 20 | 3053 | 438 | 221 | 237 | 3053 | 3053 | 38 | 70 | 32 | 0 | 0 | 206 | 410 |
| 15v | 3906 | 1 | 208 | 386 | 6 | 11 | 30 | 30 | 215 | 208 | 341 | 200 | 30 | 49 | 134 | 170 | 15 | 17 | 0 | 57 | 20 | 27 | 20 | 3053 | 438 | 222 | 238 | 3053 | 7236 | 161 | 387 | 226 | 0 | 0 | 206 | 410 |
| 17 | 1913 | 7566 | 31 | 68 | 4 | 8 | 1 | 2 | 41 | 31 | 50 | 111 | 25 | 26 | 630 | 818 | 1 | 2 | 3 | 6 | 4 | 143 | 134 | 81 | 58 | 14 | 19 | 38 | 161 | 10472 | 10472 | 0 | 8 | 15 | 88 | 115 |
| 17v | 4725 | 22128 | 45 | 103 | 4 | 8 | 2 | 3 | 62 | 45 | 113 | 218 | 42 | 43 | 1563 | 1947 | 1 | 3 | 3 | 6 | 4 | 354 | 351 | 171 | 101 | 14 | 19 | 70 | 387 | 10472 | 29242 | 18723 | 8 | 15 | 239 | 285 |
| 17l | 2812 | 14523 | 13 | 33 | 0 | 0 | 1 | 1 | 20 | 13 | 62 | 105 | 17 | 17 | 930 | 1126 | 0 | 1 | 0 | 0 | 0 | 209 | 216 | 90 | 43 | 0 | 0 | 32 | 226 | 0 | 18723 | 18723 | 0 | 0 | 149 | 168 |
| 18 | 81 | 220 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 126 | 0 | 27 | 45 | 16 | 16 | 59 | 69 | 67 | 6 | 4 | 0 | 0 | 25 | 0 | 1 | 3 | 0 | 0 | 8 | 8 | 0 | 534 | 534 | 0 | 0 |
| 18v | 146 | 387 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 198 | 0 | 42 | 70 | 29 | 29 | 83 | 100 | 67 | 13 | 7 | 0 | 0 | 49 | 0 | 7 | 13 | 0 | 0 | 15 | 15 | 0 | 534 | 901 | 0 | 0 |
| 19 | 74 | 1045 | 64 | 191 | 3 | 4 | 9 | 9 | 106 | 64 | 0 | 659 | 0 | 0 | 8 | 9 | 0 | 0 | 0 | 1 | 0 | 67 | 22 | 206 | 206 | 13 | 13 | 206 | 206 | 88 | 239 | 149 | 0 | 0 | 1558 | 1558 |
| 19v | 127 | 1559 | 120 | 326 | 3 | 4 | 14 | 14 | 182 | 120 | 0 | 1151 | 0 | 0 | 11 | 13 | 0 | 0 | 0 | 1 | 0 | 242 | 95 | 410 | 410 | 17 | 17 | 410 | 410 | 115 | 285 | 168 | 0 | 0 | 1558 | 2568 |

### Persistence

Length in consecutive sessions × runs. Missing data breaks a run and censors its adjacent edge. Both means both edges are censored.

| Card | Complete | Left only | Right only | Both |
| --- | --- | --- | --- | --- |
| 1 | 1 × 5821, 2 × 2876, 3 × 2071, 4 × 894, 5 × 441, 6 × 191, 7 × 104, 8 × 49, 9 × 37, 10 × 15, 11 × 4, 12 × 2 | 1 × 32, 2 × 40, 3 × 33, 4 × 18, 5 × 3, 6 × 1, 7 × 1, 11 × 1, 16 × 1 | 1 × 76, 2 × 54, 3 × 56, 4 × 9, 5 × 4, 6 × 13, 7 × 3, 9 × 1 | — |
| 1v | 1 × 6716, 2 × 3657, 3 × 3658, 4 × 1777, 5 × 937, 6 × 433, 7 × 238, 8 × 125, 9 × 99, 10 × 53, 11 × 20, 12 × 13, 13 × 4, 14 × 7, 15 × 3, 17 × 1, 18 × 1 | 1 × 36, 2 × 46, 3 × 63, 4 × 27, 5 × 4, 6 × 2, 7 × 1, 11 × 1, 16 × 1 | 1 × 91, 2 × 74, 3 × 63, 4 × 11, 5 × 6, 6 × 13, 7 × 3, 9 × 1 | — |
| 2 | 1 × 630, 2 × 20, 3 × 1 | 1 × 2 | 1 × 11 | — |
| 2v | 1 × 3094, 2 × 505, 3 × 101, 4 × 16, 5 × 2, 9 × 1 | 1 × 4 | 1 × 45, 2 × 4 | — |
| 3 | 1 × 4611, 2 × 118, 3 × 3 | 1 × 5, 2 × 1 | 1 × 36, 2 × 3 | — |
| 3v | 1 × 6677, 2 × 219, 3 × 7 | 1 × 8, 2 × 1 | 1 × 47, 2 × 4 | — |
| 4 | 1 × 6351, 2 × 3126, 3 × 2476, 4 × 1145, 5 × 599, 6 × 248, 7 × 134, 8 × 54, 9 × 56, 10 × 25, 11 × 10, 12 × 3, 13 × 1, 14 × 1 | 1 × 34, 2 × 41, 3 × 34, 4 × 19, 5 × 3, 6 × 1, 7 × 1, 11 × 1, 16 × 1 | 1 × 79, 2 × 58, 3 × 58, 4 × 9, 5 × 4, 6 × 13, 7 × 3, 9 × 1 | — |
| 4v | 1 × 5821, 2 × 2876, 3 × 2071, 4 × 894, 5 × 441, 6 × 191, 7 × 104, 8 × 49, 9 × 37, 10 × 15, 11 × 4, 12 × 2 | 1 × 32, 2 × 40, 3 × 33, 4 × 18, 5 × 3, 6 × 1, 7 × 1, 11 × 1, 16 × 1 | 1 × 76, 2 × 54, 3 × 56, 4 × 9, 5 × 4, 6 × 13, 7 × 3, 9 × 1 | — |
| 5 | 1 × 9591 | 1 × 47 | 1 × 90 | — |
| 5v | 1 × 4010 | 1 × 12 | 1 × 10 | — |
| 6 | 1 × 3369 | 1 × 8 | 1 × 80 | — |
| 6v | 1 × 2454, 2 × 720, 3 × 154, 4 × 17 | 1 × 8, 2 × 4 | 1 × 80, 2 × 23, 3 × 1 | — |
| 7 | 1 × 6555 | 1 × 26 | 1 × 30 | — |
| 7v | 1 × 7909 | 1 × 26 | 1 × 38 | — |
| 8 | 1 × 1423 | — | 1 × 2 | — |
| 8v | 1 × 2013 | 1 × 1 | 1 × 2 | — |
| 9 | 1 × 1176, 2 × 202, 3 × 48, 4 × 4, 5 × 2, 9 × 1 | 1 × 7 | 1 × 34, 2 × 2, 5 × 1 | 1 × 1 |
| 10 | 1 × 1041 | 1 × 18 | 1 × 2 | — |
| 10v | 1 × 455 | 1 × 4 | 1 × 1 | — |
| 11 | 1 × 3525 | 1 × 4 | 1 × 5 | — |
| 11v | 1 × 4790 | 1 × 2 | 1 × 6 | — |
| 12 | 1 × 1030, 2 × 612, 3 × 774, 4 × 279, 5 × 148, 6 × 63, 7 × 12, 8 × 14, 9 × 5, 10 × 3, 11 × 1, 12 × 1 | 1 × 69, 2 × 34, 3 × 43, 4 × 13, 5 × 6, 6 × 5, 7 × 1, 8 × 2, 9 × 1 | 1 × 90, 2 × 77, 3 × 78, 4 × 12, 5 × 5, 6 × 4 | — |
| 12v | 1 × 1039 | 1 × 22 | 1 × 6 | — |
| 13 | 1 × 4585 | 1 × 10 | 1 × 10 | — |
| 13v | 1 × 6644 | 1 × 20 | 1 × 12 | — |
| 15 | 1 × 459, 2 × 230, 3 × 280, 4 × 118, 5 × 52, 6 × 19, 7 × 4, 8 × 4, 9 × 3, 12 × 1 | 1 × 32, 2 × 13, 3 × 15, 4 × 2, 5 × 3, 6 × 2, 7 × 1 | 1 × 35, 2 × 22, 3 × 33, 4 × 4, 5 × 2 | — |
| 15v | 1 × 352, 2 × 163, 3 × 182, 4 × 98, 5 × 76, 6 × 43, 7 × 29, 8 × 30, 9 × 19, 10 × 13, 11 × 24, 12 × 17, 13 × 13, 14 × 3, 15 × 7, 16 × 6, 17 × 3, 18 × 5, 19 × 4, 20 × 1, 21 × 4, 25 × 1, 26 × 2, 28 × 2, 33 × 1 | 1 × 37, 2 × 19, 3 × 28, 4 × 20, 5 × 30, 6 × 37, 7 × 11, 8 × 9, 9 × 7, 10 × 6, 11 × 6, 12 × 12, 13 × 6, 14 × 3, 17 × 7, 18 × 4, 19 × 5, 21 × 4, 22 × 2, 27 × 1, 30 × 1, 36 × 2 | 1 × 29, 2 × 34, 3 × 50, 4 × 31, 5 × 18, 6 × 15, 7 × 19, 8 × 7, 9 × 4, 10 × 3, 11 × 1, 12 × 3, 13 × 1, 14 × 5, 15 × 2, 16 × 1, 18 × 1, 21 × 1, 25 × 1, 31 × 1, 38 × 1 | — |
| 17 | 1 × 8846, 2 × 659, 3 × 55, 4 × 7, 5 × 1 | 1 × 49, 2 × 6 | 1 × 45, 2 × 2 | — |
| 17v | 1 × 20232, 2 × 3314, 3 × 541, 4 × 102, 5 × 16, 6 × 4, 7 × 1 | 1 × 112, 2 × 21, 3 × 9 | 1 × 41, 2 × 6, 3 × 2 | — |
| 17l | 1 × 13847, 2 × 1901, 3 × 254, 4 × 43, 5 × 6, 6 × 1 | 1 × 77, 2 × 9, 3 × 2 | 1 × 3 | — |
| 18 | 1 × 517 | 1 × 2 | 1 × 15 | — |
| 18v | 1 × 868 | 1 × 3 | 1 × 30 | — |
| 19 | 1 × 1553 | 1 × 4 | 1 × 1 | — |
| 19v | 1 × 2560 | 1 × 7 | 1 × 1 | — |

### Levels and stop bands at the close

A usable stop is positive and below the close. A qualifying target also exceeds the close with reward at least risk. Level shares use all fires. A dash marks no target test. Distances include every numeric stop. Band cells show inside / tight / wide among distances, bounds inclusive. Bold marks an exact horizon match. Five sessions have no exact slot and † marks short for comparison.

| Card | Limit | Usable stop | With target | In order | Qualifying | Distance n | Min | Median | Max | short 10d (3.00%–8.00%) | medium 30d (6.00%–15.00%) | long 60d (10.00%–25.00%) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 10 | 27238/27238 (100.00%) | 25501 | 25501/27238 (93.62%) | 11481/27238 (42.15%) | 27238 | 0.12% | 5.18% | 57.90% | **57.15% / 19.12% / 23.73%** | 37.57% / 59.19% / 3.24% | 13.32% / 86.48% / 0.20% |
| 1v | 10 | 45189/45189 (100.00%) | 43081 | 43081/45189 (95.34%) | 21079/45189 (46.65%) | 45189 | 0.09% | 4.67% | 60.70% | **55.99% / 24.29% / 19.71%** | 32.46% / 65.05% / 2.48% | 10.69% / 89.18% / 0.14% |
| 2 | 10 | 686/686 (100.00%) | 0 | — | — | 686 | 0.13% | 2.86% | 10.44% | **45.04% / 54.37% / 0.58%** | 5.83% / 94.17% / 0.00% | 0.15% / 99.85% / 0.00% |
| 2v | 10 | 4547/4547 (100.00%) | 0 | — | — | 4547 | 0.08% | 4.40% | 78.48% | **50.87% / 29.03% / 20.10%** | 28.22% / 67.23% / 4.55% | 12.45% / 86.76% / 0.79% |
| 3 | 5 | 4905/4905 (100.00%) | 4377 | 4377/4905 (89.24%) | 2489/4905 (50.74%) | 4905 | 0.11% | 3.03% | 51.70% | 45.69% / 49.24% / 5.08% † | 12.33% / 87.30% / 0.37% | 2.32% / 97.61% / 0.06% |
| 3v | 5 | 7201/7201 (100.00%) | 5139 | 5139/7201 (71.37%) | 2633/7201 (36.56%) | 7201 | 0.08% | 3.19% | 64.37% | 47.48% / 45.87% / 6.65% † | 13.93% / 85.22% / 0.85% | 3.29% / 96.57% / 0.14% |
| 4 | 10 | 32273/32273 (100.00%) | 30411 | 30411/32273 (94.23%) | 13903/32273 (43.08%) | 32273 | 0.12% | 4.94% | 57.90% | **56.91% / 21.41% / 21.68%** | 35.07% / 62.12% / 2.81% | 11.92% / 87.91% / 0.17% |
| 4v | 10 | 27238/27238 (100.00%) | 25501 | 25501/27238 (93.62%) | 11481/27238 (42.15%) | 27238 | 0.12% | 5.18% | 57.90% | **57.15% / 19.12% / 23.73%** | 37.57% / 59.19% / 3.24% | 13.32% / 86.48% / 0.20% |
| 5 | 10 | 9728/9728 (100.00%) | 7436 | 7436/9728 (76.44%) | 3243/9728 (33.34%) | 9728 | 0.20% | 5.24% | 63.20% | **65.74% / 12.65% / 21.61%** | 36.78% / 60.12% / 3.10% | 11.09% / 88.54% / 0.37% |
| 5v | 10 | 4032/4032 (100.00%) | 3940 | 3940/4032 (97.72%) | 2628/4032 (65.18%) | 4032 | 0.31% | 5.10% | 27.17% | **67.09% / 14.01% / 18.90%** | 36.14% / 61.83% / 2.03% | 10.02% / 89.88% / 0.10% |
| 6 | 10 | 3457/3457 (100.00%) | 2993 | 2993/3457 (86.58%) | 631/3457 (18.25%) | 3457 | 1.65% | 8.67% | 66.59% | **43.56% / 1.33% / 55.11%** | 58.95% / 25.31% / 15.74% | 36.39% / 60.92% / 2.69% |
| 6v | 10 | 4569/4569 (100.00%) | 3699 | 3699/4569 (80.96%) | 676/4569 (14.80%) | 4569 | 1.65% | 9.19% | 66.59% | **38.83% / 1.05% / 60.12%** | 60.04% / 21.36% / 18.60% | 40.47% / 55.99% / 3.55% |
| 7 | 10 | 6610/6611 (99.98%) | 6414 | 6413/6611 (97.00%) | 4325/6611 (65.42%) | 6611 | 0.00% | 3.72% | 50.16% | **48.90% / 38.06% / 13.04%** | 22.61% / 75.48% / 1.91% | 7.22% / 92.63% / 0.15% |
| 7v | 10 | 7972/7973 (99.99%) | 7771 | 7770/7973 (97.45%) | 5583/7973 (70.02%) | 7973 | 0.00% | 3.62% | 57.46% | **47.89% / 39.91% / 12.20%** | 21.28% / 76.97% / 1.74% | 6.48% / 93.31% / 0.20% |
| 8 | 10 | 1425/1425 (100.00%) | 1425 | 1425/1425 (100.00%) | 884/1425 (62.04%) | 1425 | 1.37% | 11.94% | 48.43% | **19.23% / 0.28% / 80.49%** | 61.19% / 8.00% / 30.81% | 61.26% / 34.25% / 4.49% |
| 8v | 10 | 2016/2016 (100.00%) | 2012 | 2012/2016 (99.80%) | 1219/2016 (60.47%) | 2016 | 0.44% | 11.05% | 48.43% | **23.91% / 0.50% / 75.60%** | 61.81% / 11.26% / 26.93% | 55.01% / 41.07% / 3.92% |
| 9 | 5 | 1810/1810 (100.00%) | 1810 | 1810/1810 (100.00%) | 1810/1810 (100.00%) | 1810 | 4.44% | 6.24% | 15.93% | 88.23% / 0.00% / 11.77% † | 60.39% / 39.56% / 0.06% | 2.98% / 97.02% / 0.00% |
| 10 | 5 | 1061/1061 (100.00%) | 1061 | 1061/1061 (100.00%) | 801/1061 (75.49%) | 1061 | 0.24% | 4.82% | 28.37% | 65.79% / 17.72% / 16.49% † | 31.95% / 66.35% / 1.70% | 8.39% / 91.42% / 0.19% |
| 10v | 5 | 460/460 (100.00%) | 460 | 460/460 (100.00%) | 394/460 (85.65%) | 460 | 0.30% | 4.37% | 21.11% | 70.00% / 19.35% / 10.65% † | 24.35% / 75.00% / 0.65% | 3.91% / 96.09% / 0.00% |
| 11 | 10 | 3534/3534 (100.00%) | 3534 | 3534/3534 (100.00%) | 3534/3534 (100.00%) | 3534 | 5.00% | 5.00% | 5.00% | **100.00% / 0.00% / 0.00%** | 0.00% / 100.00% / 0.00% | 0.00% / 100.00% / 0.00% |
| 11v | 10 | 4798/4798 (100.00%) | 4798 | 4798/4798 (100.00%) | 4798/4798 (100.00%) | 4798 | 5.00% | 5.00% | 5.00% | **100.00% / 0.00% / 0.00%** | 0.00% / 100.00% / 0.00% | 0.00% / 100.00% / 0.00% |
| 12 | 60 | 8089/8089 (100.00%) | 0 | — | — | 8089 | 0.29% | 5.78% | 53.65% | 60.81% / 9.89% / 29.30% | 41.87% / 52.44% / 5.69% | **17.07% / 82.30% / 0.63%** |
| 12v | 60 | 1067/1067 (100.00%) | 0 | — | — | 1067 | 0.31% | 4.47% | 25.55% | 69.07% / 17.24% / 13.68% | 29.52% / 69.63% / 0.84% | **6.00% / 93.91% / 0.09%** |
| 13 | 60 | 4605/4605 (100.00%) | 0 | — | — | 4605 | 0.39% | 6.12% | 30.53% | 86.95% / 2.13% / 10.92% | 53.03% / 46.30% / 0.67% | **3.26% / 96.68% / 0.07%** |
| 13v | 60 | 6676/6676 (100.00%) | 0 | — | — | 6676 | 0.39% | 6.81% | 34.37% | 72.87% / 1.47% / 25.66% | 66.85% / 31.94% / 1.21% | **8.07% / 91.82% / 0.10%** |
| 15 | 60 | 3053/3053 (100.00%) | 0 | — | — | 3053 | 0.01% | 5.96% | 31.64% | 38.00% / 26.40% / 35.60% | 43.33% / 50.28% / 6.39% | **22.34% / 77.40% / 0.26%** |
| 15v | 60 | 7236/7236 (100.00%) | 0 | — | — | 7236 | 0.00% | 4.58% | 31.64% | 41.02% / 34.29% / 24.70% | 34.08% / 61.93% / 3.99% | **14.77% / 84.78% / 0.44%** |
| 17 | 10 | 10472/10472 (100.00%) | 10272 | 10272/10472 (98.09%) | 8281/10472 (79.08%) | 10472 | 0.16% | 3.43% | 35.32% | **47.93% / 42.12% / 9.95%** | 19.01% / 80.03% / 0.95% | 4.86% / 95.02% / 0.11% |
| 17v | 10 | 29242/29242 (100.00%) | 28968 | 28968/29242 (99.06%) | 24622/29242 (84.20%) | 29242 | 0.16% | 3.05% | 35.32% | **44.63% / 49.03% / 6.34%** | 13.76% / 85.77% / 0.47% | 2.94% / 97.01% / 0.05% |
| 17l | 10 | 18723/18723 (100.00%) | 18654 | 18654/18723 (99.63%) | 16317/18723 (87.15%) | 18723 | 0.21% | 2.86% | 25.39% | **42.82% / 52.95% / 4.23%** | 10.75% / 89.06% / 0.19% | 1.82% / 98.17% / 0.01% |
| 18 | 5 | 534/534 (100.00%) | 534 | 534/534 (100.00%) | 214/534 (40.07%) | 534 | 2.97% | 10.10% | 39.38% | 28.09% / 0.19% / 71.72% † | 65.92% / 13.11% / 20.97% | 49.06% / 49.25% / 1.69% |
| 18v | 5 | 901/901 (100.00%) | 901 | 901/901 (100.00%) | 364/901 (40.40%) | 901 | 2.27% | 8.87% | 39.38% | 38.85% / 0.78% / 60.38% † | 66.81% / 19.64% / 13.54% | 37.51% / 61.38% / 1.11% |
| 19 | 60 | 1556/1558 (99.87%) | 0 | — | — | 1558 | -0.25% | 4.93% | 15.31% | 72.27% / 16.88% / 10.85% | 34.21% / 65.73% / 0.06% | **1.86% / 98.14% / 0.00%** |
| 19v | 60 | 2566/2568 (99.92%) | 0 | — | — | 2568 | -0.25% | 6.22% | 15.31% | 60.24% / 11.14% / 28.62% | 52.30% / 47.62% / 0.08% | **11.60% / 88.40% / 0.00%** |

### Missing readings

One primary reason per card and stock-night. A separate levels column counts fires without printable levels.

| Card | Missing | Reason × stock-nights | Level gaps |
| --- | --- | --- | --- |
| 1 | 142037 | too_few_sessions × 132970, no_bar_tonight × 7562, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 1v | 142037 | too_few_sessions × 132970, no_bar_tonight × 7562, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 2 | 143052 | too_few_sessions × 132970, no_bar_tonight × 7562, unusable_volume × 1015, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 2v | 143052 | too_few_sessions × 132970, no_bar_tonight × 7562, unusable_volume × 1015, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 3 | 142037 | too_few_sessions × 132970, no_bar_tonight × 7562, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 3v | 142037 | too_few_sessions × 132970, no_bar_tonight × 7562, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 4 | 142037 | too_few_sessions × 132970, no_bar_tonight × 7562, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 4v | 142037 | too_few_sessions × 132970, no_bar_tonight × 7562, split_in_window × 198, gap_in_window × 1103, disputed_CMCSA × 2, disputed_HON × 55, disputed_SPGI × 55, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 5 | 132177 | too_few_sessions × 123128, no_bar_tonight × 7562, split_in_window × 190, gap_in_window × 1101, disputed_CMCSA × 2, disputed_HON × 51, disputed_SPGI × 51, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 5v | 132177 | too_few_sessions × 123128, no_bar_tonight × 7562, split_in_window × 190, gap_in_window × 1101, disputed_CMCSA × 2, disputed_HON × 51, disputed_SPGI × 51, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 6 | 57324 | too_few_sessions × 46815, no_bar_tonight × 7562, split_in_window × 466, gap_in_window × 1962, disputed_CMCSA × 224, disputed_HON × 122, disputed_SPGI × 120, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 6v | 57324 | too_few_sessions × 46815, no_bar_tonight × 7562, split_in_window × 466, gap_in_window × 1962, disputed_CMCSA × 224, disputed_HON × 122, disputed_SPGI × 120, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 7 | 96593 | too_few_sessions × 86084, no_bar_tonight × 7562, split_in_window × 466, gap_in_window × 1962, disputed_CMCSA × 224, disputed_HON × 122, disputed_SPGI × 120, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 7v | 96593 | too_few_sessions × 86084, no_bar_tonight × 7562, split_in_window × 466, gap_in_window × 1962, disputed_CMCSA × 224, disputed_HON × 122, disputed_SPGI × 120, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 8 | 129712 | too_few_sessions × 120666, no_bar_tonight × 7562, split_in_window × 188, gap_in_window × 1102, disputed_CMCSA × 2, disputed_HON × 50, disputed_SPGI × 50, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 8v | 129712 | too_few_sessions × 120666, no_bar_tonight × 7562, split_in_window × 188, gap_in_window × 1102, disputed_CMCSA × 2, disputed_HON × 50, disputed_SPGI × 50, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 9 | 59326 | too_few_sessions × 49279, no_bar_tonight × 7562, unusable_volume × 1301, split_in_window × 113, gap_in_window × 967, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21, disputed_ENHA × 24, disputed_MSGK × 22, disputed_CBSH × 14 | — |
| 10 | 360241 | too_few_sessions × 351314, no_bar_tonight × 7562, split_in_window × 253, gap_in_window × 818, disputed_CMCSA × 2, disputed_HON × 100, disputed_SPGI × 100, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 10v | 350541 | too_few_sessions × 341573, no_bar_tonight × 7562, split_in_window × 257, gap_in_window × 847, disputed_CMCSA × 2, disputed_HON × 104, disputed_SPGI × 104, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 11 | 156824 | too_few_sessions × 147727, no_bar_tonight × 7562, split_in_window × 210, gap_in_window × 1109, disputed_CMCSA × 2, disputed_HON × 61, disputed_SPGI × 61, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 11v | 156824 | too_few_sessions × 147727, no_bar_tonight × 7562, split_in_window × 210, gap_in_window × 1109, disputed_CMCSA × 2, disputed_HON × 61, disputed_SPGI × 61, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 12 | 495139 | too_few_sessions × 486876, no_bar_tonight × 7562, split_in_window × 164, disputed_CMCSA × 2, gap_in_window × 381, disputed_HON × 44, disputed_SPGI × 44, disputed_MSGK × 39, disputed_CBSH × 14, disputed_ENHA × 13 | — |
| 12v | 495139 | too_few_sessions × 486876, no_bar_tonight × 7562, split_in_window × 164, disputed_CMCSA × 2, gap_in_window × 381, disputed_HON × 44, disputed_SPGI × 44, disputed_MSGK × 39, disputed_CBSH × 14, disputed_ENHA × 13 | — |
| 13 | 85282 | too_few_sessions × 76369, no_bar_tonight × 7562, split_in_window × 150, gap_in_window × 1053, disputed_CMCSA × 2, disputed_HON × 32, disputed_SPGI × 32, disputed_ENHA × 35, disputed_MSGK × 33, disputed_CBSH × 14 | — |
| 13v | 85282 | too_few_sessions × 76369, no_bar_tonight × 7562, split_in_window × 150, gap_in_window × 1053, disputed_CMCSA × 2, disputed_HON × 32, disputed_SPGI × 32, disputed_ENHA × 35, disputed_MSGK × 33, disputed_CBSH × 14 | — |
| 15 | 495139 | too_few_sessions × 486876, no_bar_tonight × 7562, split_in_window × 164, disputed_CMCSA × 2, gap_in_window × 381, disputed_HON × 44, disputed_SPGI × 44, disputed_MSGK × 39, disputed_CBSH × 14, disputed_ENHA × 13 | — |
| 15v | 495139 | too_few_sessions × 486876, no_bar_tonight × 7562, split_in_window × 164, disputed_CMCSA × 2, gap_in_window × 381, disputed_HON × 44, disputed_SPGI × 44, disputed_MSGK × 39, disputed_CBSH × 14, disputed_ENHA × 13 | — |
| 17 | 59326 | too_few_sessions × 49279, no_bar_tonight × 7562, unusable_volume × 1301, split_in_window × 113, gap_in_window × 967, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21, disputed_ENHA × 24, disputed_MSGK × 22, disputed_CBSH × 14 | — |
| 17v | 58025 | too_few_sessions × 49279, no_bar_tonight × 7562, split_in_window × 113, gap_in_window × 967, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21, disputed_ENHA × 24, disputed_MSGK × 22, disputed_CBSH × 14 | — |
| 17l | 59326 | too_few_sessions × 49279, no_bar_tonight × 7562, unusable_volume × 1301, split_in_window × 113, gap_in_window × 967, disputed_CMCSA × 2, disputed_HON × 21, disputed_SPGI × 21, disputed_ENHA × 24, disputed_MSGK × 22, disputed_CBSH × 14 | — |
| 18 | 130768 | too_few_sessions × 120666, no_bar_tonight × 7562, unusable_volume × 1056, split_in_window × 188, gap_in_window × 1102, disputed_CMCSA × 2, disputed_HON × 50, disputed_SPGI × 50, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 18v | 130768 | too_few_sessions × 120666, no_bar_tonight × 7562, unusable_volume × 1056, split_in_window × 188, gap_in_window × 1102, disputed_CMCSA × 2, disputed_HON × 50, disputed_SPGI × 50, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 19 | 132177 | too_few_sessions × 123128, no_bar_tonight × 7562, split_in_window × 190, gap_in_window × 1101, disputed_CMCSA × 2, disputed_HON × 51, disputed_SPGI × 51, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |
| 19v | 132177 | too_few_sessions × 123128, no_bar_tonight × 7562, split_in_window × 190, gap_in_window × 1101, disputed_CMCSA × 2, disputed_HON × 51, disputed_SPGI × 51, disputed_ENHA × 39, disputed_MSGK × 39, disputed_CBSH × 14 | — |

## Source checks and exclusions

**Missing bars.** Of 599,967 stock-nights, 592,405 had a bar and 7,562 were marked `not_in_file`. Of the missing bars, 6,568 preceded a stock’s first appearance. Another 994 were gaps across 27 stocks. No gap was bridged. All 3,888 fund bars were present.

**Missing derived closes.** The [backfill report](20261217_BUILD_NIGHTLY_BARS_SESSION2.md) used a denominator of 593,808. Counting the held files resolves it into 589,936 stock observations and 3,872 fund observations after each symbol’s first bar. All **308** missing adjustments were on **19 stocks** (8 indicated, 300 unknown). No fund adjustments were missing. Strength readings reject windows with missing adjustments. Other cards can use a raw window if it passes its own checks.

**Share classes.** The backfill recorded 214 GEFB, 212 MKCV and 171 HEIA observations under unmapped codes. None were remapped here. The three canonical classes had all 729 bars, so those exclusions caused zero additional gaps.

**Disputed events.** The [exclusion windows](../../scripts/experiments/card-coverage-count/windows.mjs#L10) cover the entire disputed span. ENHA and MSGK have mismatched dates, CBSH has a possible unlisted stock dividend, and CMCSA, HON and SPGI have spin-off-like ratios. The table counts 3,812 excluded base-card readings on the list, including 2,452 in the game. A single event can invalidate several cards across several dates. No stored value was repaired. The histories contain 48 exact stock split records. Other exact splits follow the app’s restatement.

| Stock | First date | Last date | Held bars in span | Base readings excluded |
| --- | --- | --- | --- | --- |
| ENHA | 2026-10-26 | 2026-10-29 | 4 | 499 |
| MSGK | 2026-10-26 | 2026-10-27 | 2 | 623 |
| CBSH | 2026-12-01 | 2026-12-01 | 1 | 238 |
| CMCSA | 2026-01-05 | 2026-01-05 | 1 | 478 |
| HON | 2026-06-29 | 2026-06-29 | 1 | 989 |
| SPGI | 2026-07-01 | 2026-07-01 | 1 | 985 |

## Nightly swing ranks

**January 2–November 19 (223 nights)** used `swingOf` and `rankSwings` in memory. The first 14 sessions lacked the 15 bars needed to rank any stock. **November 20–December 18 (20 nights)** used stored `swingRank` values. Of 49,380 stored entries, 49,043 had a rank. Reconstructing those 20 nights produced **zero differences** in availability, value, reason or peer count. No missing stored rank was replaced.

The list rank keeps the original peers even when an event later disqualifies a stock’s card reading. Game ranked counts the separate 228-stock ranking used by `9v`. All other rank gates, including card 15, use the full list.

| Session | Source | List ranked | Game ranked | Differences |
| --- | --- | --- | --- | --- |
| 2026-01-02 | rebuilt | 0 | 0 | — |
| 2026-01-05 | rebuilt | 0 | 0 | — |
| 2026-01-06 | rebuilt | 0 | 0 | — |
| 2026-01-07 | rebuilt | 0 | 0 | — |
| 2026-01-08 | rebuilt | 0 | 0 | — |
| 2026-01-09 | rebuilt | 0 | 0 | — |
| 2026-01-12 | rebuilt | 0 | 0 | — |
| 2026-01-13 | rebuilt | 0 | 0 | — |
| 2026-01-14 | rebuilt | 0 | 0 | — |
| 2026-01-15 | rebuilt | 0 | 0 | — |
| 2026-01-16 | rebuilt | 0 | 0 | — |
| 2026-01-20 | rebuilt | 0 | 0 | — |
| 2026-01-21 | rebuilt | 0 | 0 | — |
| 2026-01-22 | rebuilt | 0 | 0 | — |
| 2026-01-23 | rebuilt | 2389 | 228 | — |
| 2026-01-26 | rebuilt | 2389 | 228 | — |
| 2026-01-27 | rebuilt | 2389 | 228 | — |
| 2026-01-28 | rebuilt | 2390 | 228 | — |
| 2026-01-29 | rebuilt | 2390 | 228 | — |
| 2026-01-30 | rebuilt | 2390 | 228 | — |
| 2026-02-02 | rebuilt | 2390 | 228 | — |
| 2026-02-03 | rebuilt | 2390 | 228 | — |
| 2026-02-04 | rebuilt | 2390 | 228 | — |
| 2026-02-05 | rebuilt | 2390 | 228 | — |
| 2026-02-06 | rebuilt | 2390 | 228 | — |
| 2026-02-09 | rebuilt | 2390 | 228 | — |
| 2026-02-10 | rebuilt | 2390 | 228 | — |
| 2026-02-11 | rebuilt | 2391 | 228 | — |
| 2026-02-12 | rebuilt | 2392 | 228 | — |
| 2026-02-13 | rebuilt | 2392 | 228 | — |
| 2026-02-17 | rebuilt | 2391 | 228 | — |
| 2026-02-18 | rebuilt | 2391 | 228 | — |
| 2026-02-19 | rebuilt | 2392 | 228 | — |
| 2026-02-20 | rebuilt | 2392 | 228 | — |
| 2026-02-23 | rebuilt | 2392 | 228 | — |
| 2026-02-24 | rebuilt | 2392 | 228 | — |
| 2026-02-25 | rebuilt | 2394 | 228 | — |
| 2026-02-26 | rebuilt | 2395 | 228 | — |
| 2026-02-27 | rebuilt | 2396 | 228 | — |
| 2026-03-02 | rebuilt | 2397 | 228 | — |
| 2026-03-03 | rebuilt | 2397 | 228 | — |
| 2026-03-04 | rebuilt | 2399 | 228 | — |
| 2026-03-05 | rebuilt | 2399 | 228 | — |
| 2026-03-06 | rebuilt | 2399 | 228 | — |
| 2026-03-09 | rebuilt | 2399 | 228 | — |
| 2026-03-10 | rebuilt | 2401 | 228 | — |
| 2026-03-11 | rebuilt | 2401 | 228 | — |
| 2026-03-12 | rebuilt | 2401 | 228 | — |
| 2026-03-13 | rebuilt | 2401 | 228 | — |
| 2026-03-16 | rebuilt | 2401 | 228 | — |
| 2026-03-17 | rebuilt | 2401 | 228 | — |
| 2026-03-18 | rebuilt | 2402 | 228 | — |
| 2026-03-19 | rebuilt | 2402 | 228 | — |
| 2026-03-20 | rebuilt | 2403 | 228 | — |
| 2026-03-23 | rebuilt | 2403 | 228 | — |
| 2026-03-24 | rebuilt | 2403 | 228 | — |
| 2026-03-25 | rebuilt | 2404 | 228 | — |
| 2026-03-26 | rebuilt | 2404 | 228 | — |
| 2026-03-27 | rebuilt | 2404 | 228 | — |
| 2026-03-30 | rebuilt | 2404 | 228 | — |
| 2026-03-31 | rebuilt | 2404 | 228 | — |
| 2026-04-01 | rebuilt | 2406 | 228 | — |
| 2026-04-02 | rebuilt | 2406 | 228 | — |
| 2026-04-06 | rebuilt | 2406 | 228 | — |
| 2026-04-07 | rebuilt | 2406 | 228 | — |
| 2026-04-08 | rebuilt | 2406 | 228 | — |
| 2026-04-09 | rebuilt | 2406 | 228 | — |
| 2026-04-10 | rebuilt | 2407 | 228 | — |
| 2026-04-13 | rebuilt | 2407 | 228 | — |
| 2026-04-14 | rebuilt | 2407 | 228 | — |
| 2026-04-15 | rebuilt | 2407 | 228 | — |
| 2026-04-16 | rebuilt | 2407 | 228 | — |
| 2026-04-17 | rebuilt | 2408 | 228 | — |
| 2026-04-20 | rebuilt | 2408 | 228 | — |
| 2026-04-21 | rebuilt | 2407 | 228 | — |
| 2026-04-22 | rebuilt | 2407 | 228 | — |
| 2026-04-23 | rebuilt | 2407 | 228 | — |
| 2026-04-24 | rebuilt | 2408 | 228 | — |
| 2026-04-27 | rebuilt | 2408 | 228 | — |
| 2026-04-28 | rebuilt | 2412 | 228 | — |
| 2026-04-29 | rebuilt | 2412 | 228 | — |
| 2026-04-30 | rebuilt | 2412 | 228 | — |
| 2026-05-01 | rebuilt | 2412 | 228 | — |
| 2026-05-04 | rebuilt | 2412 | 228 | — |
| 2026-05-05 | rebuilt | 2412 | 228 | — |
| 2026-05-06 | rebuilt | 2416 | 228 | — |
| 2026-05-07 | rebuilt | 2416 | 228 | — |
| 2026-05-08 | rebuilt | 2416 | 228 | — |
| 2026-05-11 | rebuilt | 2416 | 228 | — |
| 2026-05-12 | rebuilt | 2417 | 228 | — |
| 2026-05-13 | rebuilt | 2417 | 228 | — |
| 2026-05-14 | rebuilt | 2419 | 228 | — |
| 2026-05-15 | rebuilt | 2419 | 228 | — |
| 2026-05-18 | rebuilt | 2420 | 228 | — |
| 2026-05-19 | rebuilt | 2420 | 228 | — |
| 2026-05-20 | rebuilt | 2422 | 228 | — |
| 2026-05-21 | rebuilt | 2424 | 228 | — |
| 2026-05-22 | rebuilt | 2425 | 228 | — |
| 2026-05-26 | rebuilt | 2425 | 228 | — |
| 2026-05-27 | rebuilt | 2425 | 228 | — |
| 2026-05-28 | rebuilt | 2426 | 228 | — |
| 2026-05-29 | rebuilt | 2426 | 228 | — |
| 2026-06-01 | rebuilt | 2426 | 228 | — |
| 2026-06-02 | rebuilt | 2426 | 228 | — |
| 2026-06-03 | rebuilt | 2428 | 228 | — |
| 2026-06-04 | rebuilt | 2429 | 228 | — |
| 2026-06-05 | rebuilt | 2428 | 228 | — |
| 2026-06-08 | rebuilt | 2428 | 228 | — |
| 2026-06-09 | rebuilt | 2428 | 228 | — |
| 2026-06-10 | rebuilt | 2429 | 228 | — |
| 2026-06-11 | rebuilt | 2429 | 228 | — |
| 2026-06-12 | rebuilt | 2429 | 228 | — |
| 2026-06-15 | rebuilt | 2431 | 228 | — |
| 2026-06-16 | rebuilt | 2431 | 228 | — |
| 2026-06-17 | rebuilt | 2431 | 228 | — |
| 2026-06-18 | rebuilt | 2431 | 228 | — |
| 2026-06-22 | rebuilt | 2431 | 228 | — |
| 2026-06-23 | rebuilt | 2431 | 228 | — |
| 2026-06-24 | rebuilt | 2434 | 228 | — |
| 2026-06-25 | rebuilt | 2436 | 228 | — |
| 2026-06-26 | rebuilt | 2437 | 228 | — |
| 2026-06-29 | rebuilt | 2437 | 228 | — |
| 2026-06-30 | rebuilt | 2437 | 228 | — |
| 2026-07-01 | rebuilt | 2438 | 228 | — |
| 2026-07-02 | rebuilt | 2439 | 228 | — |
| 2026-07-06 | rebuilt | 2440 | 228 | — |
| 2026-07-07 | rebuilt | 2441 | 228 | — |
| 2026-07-08 | rebuilt | 2441 | 228 | — |
| 2026-07-09 | rebuilt | 2442 | 228 | — |
| 2026-07-10 | rebuilt | 2443 | 228 | — |
| 2026-07-13 | rebuilt | 2443 | 228 | — |
| 2026-07-14 | rebuilt | 2443 | 228 | — |
| 2026-07-15 | rebuilt | 2443 | 228 | — |
| 2026-07-16 | rebuilt | 2443 | 228 | — |
| 2026-07-17 | rebuilt | 2445 | 228 | — |
| 2026-07-20 | rebuilt | 2446 | 228 | — |
| 2026-07-21 | rebuilt | 2446 | 228 | — |
| 2026-07-22 | rebuilt | 2449 | 228 | — |
| 2026-07-23 | rebuilt | 2449 | 228 | — |
| 2026-07-24 | rebuilt | 2449 | 228 | — |
| 2026-07-27 | rebuilt | 2449 | 228 | — |
| 2026-07-28 | rebuilt | 2449 | 228 | — |
| 2026-07-29 | rebuilt | 2450 | 228 | — |
| 2026-07-30 | rebuilt | 2450 | 228 | — |
| 2026-07-31 | rebuilt | 2450 | 228 | — |
| 2026-08-03 | rebuilt | 2450 | 228 | — |
| 2026-08-04 | rebuilt | 2452 | 228 | — |
| 2026-08-05 | rebuilt | 2452 | 228 | — |
| 2026-08-06 | rebuilt | 2452 | 228 | — |
| 2026-08-07 | rebuilt | 2452 | 228 | — |
| 2026-08-10 | rebuilt | 2452 | 228 | — |
| 2026-08-11 | rebuilt | 2452 | 228 | — |
| 2026-08-12 | rebuilt | 2452 | 228 | — |
| 2026-08-13 | rebuilt | 2452 | 228 | — |
| 2026-08-14 | rebuilt | 2452 | 228 | — |
| 2026-08-17 | rebuilt | 2453 | 228 | — |
| 2026-08-18 | rebuilt | 2453 | 228 | — |
| 2026-08-19 | rebuilt | 2455 | 228 | — |
| 2026-08-20 | rebuilt | 2455 | 228 | — |
| 2026-08-21 | rebuilt | 2455 | 228 | — |
| 2026-08-24 | rebuilt | 2455 | 228 | — |
| 2026-08-25 | rebuilt | 2455 | 228 | — |
| 2026-08-26 | rebuilt | 2456 | 228 | — |
| 2026-08-27 | rebuilt | 2456 | 228 | — |
| 2026-08-28 | rebuilt | 2456 | 228 | — |
| 2026-08-31 | rebuilt | 2456 | 228 | — |
| 2026-09-01 | rebuilt | 2456 | 228 | — |
| 2026-09-02 | rebuilt | 2456 | 228 | — |
| 2026-09-03 | rebuilt | 2456 | 228 | — |
| 2026-09-04 | rebuilt | 2456 | 228 | — |
| 2026-09-08 | rebuilt | 2457 | 228 | — |
| 2026-09-09 | rebuilt | 2457 | 228 | — |
| 2026-09-10 | rebuilt | 2457 | 228 | — |
| 2026-09-11 | rebuilt | 2457 | 228 | — |
| 2026-09-14 | rebuilt | 2457 | 228 | — |
| 2026-09-15 | rebuilt | 2457 | 228 | — |
| 2026-09-16 | rebuilt | 2457 | 228 | — |
| 2026-09-17 | rebuilt | 2457 | 228 | — |
| 2026-09-18 | rebuilt | 2457 | 228 | — |
| 2026-09-21 | rebuilt | 2457 | 228 | — |
| 2026-09-22 | rebuilt | 2457 | 228 | — |
| 2026-09-23 | rebuilt | 2456 | 228 | — |
| 2026-09-24 | rebuilt | 2456 | 228 | — |
| 2026-09-25 | rebuilt | 2456 | 228 | — |
| 2026-09-28 | rebuilt | 2456 | 228 | — |
| 2026-09-29 | rebuilt | 2458 | 228 | — |
| 2026-09-30 | rebuilt | 2458 | 228 | — |
| 2026-10-01 | rebuilt | 2458 | 228 | — |
| 2026-10-02 | rebuilt | 2458 | 228 | — |
| 2026-10-05 | rebuilt | 2458 | 228 | — |
| 2026-10-06 | rebuilt | 2458 | 228 | — |
| 2026-10-07 | rebuilt | 2458 | 228 | — |
| 2026-10-08 | rebuilt | 2458 | 228 | — |
| 2026-10-09 | rebuilt | 2455 | 228 | — |
| 2026-10-12 | rebuilt | 2453 | 228 | — |
| 2026-10-13 | rebuilt | 2453 | 228 | — |
| 2026-10-14 | rebuilt | 2454 | 228 | — |
| 2026-10-15 | rebuilt | 2455 | 228 | — |
| 2026-10-16 | rebuilt | 2455 | 228 | — |
| 2026-10-19 | rebuilt | 2455 | 228 | — |
| 2026-10-20 | rebuilt | 2455 | 228 | — |
| 2026-10-21 | rebuilt | 2455 | 228 | — |
| 2026-10-22 | rebuilt | 2455 | 228 | — |
| 2026-10-23 | rebuilt | 2455 | 228 | — |
| 2026-10-26 | rebuilt | 2453 | 228 | — |
| 2026-10-27 | rebuilt | 2453 | 228 | — |
| 2026-10-28 | rebuilt | 2453 | 228 | — |
| 2026-10-29 | rebuilt | 2453 | 228 | — |
| 2026-10-30 | rebuilt | 2453 | 228 | — |
| 2026-11-02 | rebuilt | 2453 | 228 | — |
| 2026-11-03 | rebuilt | 2452 | 228 | — |
| 2026-11-04 | rebuilt | 2452 | 228 | — |
| 2026-11-05 | rebuilt | 2453 | 228 | — |
| 2026-11-06 | rebuilt | 2453 | 228 | — |
| 2026-11-09 | rebuilt | 2453 | 228 | — |
| 2026-11-10 | rebuilt | 2455 | 228 | — |
| 2026-11-11 | rebuilt | 2455 | 228 | — |
| 2026-11-12 | rebuilt | 2454 | 228 | — |
| 2026-11-13 | rebuilt | 2456 | 228 | — |
| 2026-11-16 | rebuilt | 2455 | 228 | — |
| 2026-11-17 | rebuilt | 2455 | 228 | — |
| 2026-11-18 | rebuilt | 2455 | 228 | — |
| 2026-11-19 | rebuilt | 2455 | 228 | — |
| 2026-11-20 | stored | 2455 | 228 | 0 |
| 2026-11-23 | stored | 2455 | 228 | 0 |
| 2026-11-24 | stored | 2453 | 228 | 0 |
| 2026-11-25 | stored | 2453 | 228 | 0 |
| 2026-11-27 | stored | 2453 | 228 | 0 |
| 2026-11-30 | stored | 2454 | 228 | 0 |
| 2026-12-01 | stored | 2451 | 228 | 0 |
| 2026-12-02 | stored | 2450 | 228 | 0 |
| 2026-12-03 | stored | 2450 | 228 | 0 |
| 2026-12-04 | stored | 2450 | 228 | 0 |
| 2026-12-07 | stored | 2450 | 228 | 0 |
| 2026-12-08 | stored | 2451 | 228 | 0 |
| 2026-12-09 | stored | 2452 | 228 | 0 |
| 2026-12-10 | stored | 2452 | 228 | 0 |
| 2026-12-11 | stored | 2451 | 228 | 0 |
| 2026-12-14 | stored | 2453 | 228 | 0 |
| 2026-12-15 | stored | 2453 | 228 | 0 |
| 2026-12-16 | stored | 2453 | 228 | 0 |
| 2026-12-17 | stored | 2453 | 228 | 0 |
| 2026-12-18 | stored | 2451 | 228 | 0 |

## How the read was controlled

The successful run used [`fac51bc6d`](https://github.com/fashraf94/TradeSeven/commit/fac51bc6d70f2adb20ceb7b166293fa2508097ea) on `codex/card-coverage-count`. The [restricted reader](../../scripts/experiments/card-coverage-count/source.mjs#L56) is unchanged from the first draft. It accepts only the declared IDs and field masks, rejects repeats, and exposes no store write method. The [CLI](../../scripts/experiments/card-coverage-count/run.mjs#L41) stops by default. It loads credentials locally only in live mode.

| Collection | Maximum documents | Fields needed |
|---|---:|---|
| `dailyBarFiles` | 243 | Nightly price file, session, list version and fetch time |
| `dailyBarNights` | 243 | Session, completion, split answers and facts status |
| `dailySplitFiles` | 243 | Dates and rejected or stated splits, including absent files |
| `dailyBars` | 2,485 | Splits only. The yearly price map is excluded. |
| `dailyRiskFacts` | 49,380 | 20 × 2,469 identities, list version and swing rank |
| `peerRankings` | 228 | Ticker, current fundamental composite score and computation time |
| **Maximum for one pass** | **52,822** | Distinct keys including lookups for absent documents. Actual billable reads are unknown. |

Each live attempt followed separate approval. No live documents were written. The first attempt stopped before the metadata checkpoint, with at most 486 distinct metadata keys attempted and an unknown number completed. The second stopped at the same stage with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. Neither produced a data file.

The experiment’s live CLI selects the Firebase SDK’s REST transport with `FIRESTORE_PREFER_REST=true` for its own process. The completed pass also used Node’s `--use-system-ca` to include the Windows trust store. TLS verification stayed on. Neither the shared initializer nor any mask, cutoff, ID list or key limit changed.

The [trend comparison](../../scripts/experiments/card-coverage-count/experiment.mjs#L8) checked each satisfied pattern and the union of 1v and 2 against `evaluateTfEntry` before requesting ranks or scores. All 266 input files stayed in the Git-ignored `scripts/experiments/card-coverage-count/snapshot.local/` directory. Rebuilt ranks remained in memory. Only aggregates appear here.

## Changes outside the experiment and audit folders

Each added line contains exactly `'scripts/experiments/card-coverage-count/source.mjs',`. These are the only changes outside `scripts/experiments/card-coverage-count/` and `docs/audits/`.

| File | Added | Removed | Line and purpose |
|---|---:|---:|---|
| [api/_utils/dailyBars/dailyBarsImportGuard.test.js](../../api/_utils/dailyBars/dailyBarsImportGuard.test.js#L47) | 2 | 0 | 47 in `ALLOWED_OUTSIDE` and [99](../../api/_utils/dailyBars/dailyBarsImportGuard.test.js#L99) in the expected list importers |
| [api/_utils/researchUniverse.boundary.test.js](../../api/_utils/researchUniverse.boundary.test.js#L150) | 1 | 0 | 150 in `DAILY_LIST_NAMERS` |
| **Total** | **3** | **0** | No changes to existing rows, regular expressions or matching logic |

**Deletion check.** The earlier seven-removal display could not be reproduced against the branch base. The net diff against `e4d3f072a` contains zero deletions. The six-file follow-up commit replaced 24 lines across newly added experiment files and this audit, including seven in the audit itself. Removing just these three entries in memory reproduced both original guard files byte for byte. Earlier revisions to the new scripts included replacing a local duplicate-key tracker in `source.mjs`, reusing `factsOf` in `cards.mjs`, revising fixtures in `coverage.test.js` and renaming a timestamp variable in `report.mjs`. Those files are additions relative to main. The false import was a comment in `summary.mjs`. Only the comment was reworded.

## Offline verification

| Suite | Passed | Failed |
|---|---:|---:|
| Card coverage fixtures | 29 | 0 |
| Daily bars import guard | 30 | 0 |
| Research universe boundary | 48 | 0 |
| Unmodified trend evaluator golden suite | 63 | 0 |
| **Total** | **170** | **0** |

All four suites ran again before the completed pass on an LF export verified against the pushed commit. An initial Windows checkout had inserted carriage returns into the exact log-text check. No expectation was relaxed. The cross-revision golden comparison against `e4d3f072a` passed with unchanged semantics and thresholds. The Vite build passed during the original reader review. Running the CLI without authorization stopped with exit code 2 and created no snapshot.

The synthetic 243-session test passed all 729 stock-night trend comparisons, including 189 valid verdicts. A separate test exercises all 52,822 planned keys against in-memory fakes. It also checks the masks and the split between price inputs and subsequent overlays. Synthetic counts say nothing about actual frequency. The fixtures reject a missing simultaneous pattern, a future price or split access, duplicate reads, unsupported keys and data beyond the cutoff.

After the pass, the stock and SPY state totals, persistence lengths, missing readings and band shares reconciled across all 41 game rows and 34 full-list rows. Both overlap matrices were symmetric, and each diagonal matched the corresponding fire count.

## My reading

I would test 5 first for stocks with no trend and 17 next for downtrends. On the game list, just 36.63% of card 5’s fires offered reward at least equal to risk, while 58.56% of card 17’s stops were too tight.

I would hold 12 for a longer sample with dated quality scores and a check of its 60-session stop.

Before menu use, measure coverage after the actual book and research checks, repeated alerts, and the share passing both band and reward tests on fresh dates.
