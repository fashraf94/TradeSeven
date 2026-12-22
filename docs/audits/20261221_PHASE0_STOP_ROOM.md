# Phase 0: room below the stop (beta task 5.4)

**Date:** 21 Dec 2026 · **Status:** read-only, STOPPED for the founder's "go" · **Cost:** $0
**Checkout:** branch `claude/optimistic-hugle-b14a1a`, HEAD `5341c44a6fb1427464c334280649e225a03c4fb2`, the same commit as `origin/main` after `git fetch origin`; tree clean. `claude/stop-room` is not cut yet; it will be cut from `main` after "go".
**What was touched:** nothing in the repo, no vendor call, no live database, no secret. All numbers came from scratch scripts outside the repo, run on the saved replay folder. They are Phase 0 estimates: the build will recompute them with tested code.
**Marks:** VERIFIED means read at that line, or computed from the saved files, in this session. ASSUMED means not checked. Every `file:line` below is VERIFIED unless it is marked ASSUMED. Times are US Central.

## 1. Verdict table

| # | Question | Answer | Your default |
|---|---|---|---|
| 1 | The saved replay | Found. Both input hashes match the 4 Dec record. | Accepted |
| 2 | What one stop holds | Everything needed, for all 237. The group and the sale day's open and low come from two other files in the same folder. | Accepted |
| 3 | Only stops already read | 237 stops, 121 of them independent, about 279 short of 400. | **Challenged:** 208 more stops already sit on this machine |
| 4 | Two parts, and the unit | Use the signal day's average range (ATR14). | Accepted |
| 5 | Measured room | 1.50 average ranges covers 95 of 100 stops, plausibly 1.30 to 2.27. Counted by exit day it is 2.56. | Accepted |
| 6 | The written rule | It can be built. True first-window prices exist for only 91 of the 237. | Accepted, with the gap said |
| 7 | Position sizes | $6,709 under the written rule with the stand-in, $10,775 with the measured room, $29,394 with no room. | Accepted, two definitions needed |
| 8 | The band | Astra's band counts reproduce. | **Challenged in one cell:** "recovered afterwards" breaks rule 8a |
| 9 | What is kept | Stop paths outside git, summary in git. | Accepted |
| 10 | Code for 6.2 | One small pure module. Fits one session, with the review. | Accepted |
| 11 | The write list | 14 files. No store, handler, schedule, rules or switch. | **Challenged:** one line in a test's allowed-files list is unavoidable, and 14 files makes the full review mandatory |

## 2. The control totals

Before measuring anything, the script had to reproduce the known numbers. All VERIFIED.

| Number | Expected | Got |
|---|---|---|
| Trades, finished, ended by the stop, lost more than planned | 491, 426, 237, 171 | the same |
| Median loss at the stop, times the plan | 1.46 | 1.46 |
| Exit days; distinct stock and sale dates | 68; 162 | the same |
| Today's band: too close, inside, too far | 351, 131, 9 | the same |
| One-ATR rule: inside, let in, taken out | 192, 82, 21 | the same |
| The replay's own overlap rule, finished | 216 | 216 |
| Astra's independent cases, finished | 205 | 205, when "scheduled last session" is the settlement-sale session (`liquidationSession`). With the due session it is 208. |
| Dates where the open understated the fall | 53 of 162 | 53 under one reading: the sale fell from the breaking close, and the open sat above the sale. I tried nine readings and two gave 53, so Astra should confirm it. The open sat above the sale on 81 of 162 dates in all. |

The replay code is unchanged since the commit that made the file (`git diff bd99fc12 HEAD` is empty for `follow.mjs`, `trades.mjs`, `cards.mjs`, `prices.mjs`, `evidenceValues.js` and `windows.js`).

## 3. The eleven answers

### 1. The saved replay

- **Folder:** `.claude/worktrees/base-cards-ten-session-replay-5ccaab/scripts/output/base-cards-ten-session-replay/run-20261204`, 269 files.
- **Inputs match** section 6 of the 4 Dec record: `production.json` `6712a9fc…2be6a8`, `nights.json` `000ec546…123cbb`.
- **Other files' SHA-256:**
  - `trades.json` `752d4281a648b5a81e31cc5b73e7084d437cc0ec873516f9cb8c9b2a75f1984f`
  - `counts.json` `ed51cc5381097510041b527d99f56a9b8ce29f4aefb47d79beecfa605bf8dcf3`
  - `stage2.json` `468442b53a7bfbe7558e9ae94eba4c2c9543483b294e16bb79d710476ebd6b77`
- **Bars:** 129 daily and 129 five-minute files. Every file's hash is in `replay-manifest.sha256` (itself `f2f192ae74206c6134fd2ba25b94abdd9dc2c1f8e863b87212d9827998834f4d`).
- **The build will read:** `trades.json`, `inputs/nights.json`, `counts.json` (control totals only), and the daily and 5-minute bars of the traded stocks. `production.json` and `stage2.json` are hashed, not read.

### 2. What one stopped trade holds

`trades.json` is written at `run.mjs:346` from `follow.mjs:138` `followTrade`.

- **In it, for all 237, none missing:** the fill, the stop line S, every close to the one that broke the line, the sale session, the sale price, and the signal day's ATR14 (`run.mjs:293`).
- **The kind of sale price:** all 237 are the first-window price, the 5-minute bar ending 9:00 AM Central (10:00 Eastern). None used the official open.
- **Not in it:**
  - the group, rebuilt from `nights.json` by `trades.mjs:30` `plansOf`: Trend Follower 28, Diversifier (all-cash) 84, real book-nights 0, the field 237. The groups overlap.
  - the sale day's open and low, in the daily bars.
- **Price basis:** S sits on raw prices. The signal-night close equals the raw close on all 237, and the low equals the raw three-day low on 424 of 426 finished trades; the other two differ by under 0.001 of an average range. So the 4 Dec record's limit "the levels come from adjusted prices" does not hold here. The 5 Dec record says the same of its own run (`dailyBarsAdapter.js:177`).

### 3. Only the stops already read

- **237 stops, 121 independent.** The independent ones fall on 59 exit days. Astra wants about 400, so this is about 279 short.
- **37 of the 121 (70 of the 237) were sold on or after 25 Sep.** The December replay already read them, so rule 8a allows them. Astra should say whether they belong in the measured room.
- **The 65 running trades are not finished.** The band counts use only their fill, S and ATR14. One control total (the replay's own overlap rule) also read a mark December had already stored on them: whether they had closed below the line by 4 Dec. No new price of theirs was used.
- **Challenge.** The brief says more stops can only come from task 5.2. The 5 Dec earlier-stretch run holds **208 more field stops**, 94 of them with one trade per stock, from nights of 2 Jan to 27 May, with 9:00 AM prices, all before the reserved dates (`docs/audits/20261205_BASE_CARDS_V0_2_CANDIDATES_EARLIER_STRETCH.md:212`, `:297`). It would bring the independent count to roughly 210, at no cost. I did not open its data.

**The two stand-ins against the real sale, 237 stops**

| Stand-in | Median gap | 5th to 95th percentile | Reads |
|---|---|---|---|
| The official open | +0.04% | −1.6% to +2.0% | Fair on average, but above the real sale in 122 of 237, so it often hides loss |
| The day's low | −1.2% | 5th percentile −3.7% | Below the real sale in all 237, so it never hides loss, and it overstates it by about 0.4 of an average range |

### 4. The two parts of the shortfall

Shortfall = S less the sale price. Part one = S less the breaking close. Part two = the breaking close less the sale. A minus means the price recovered.

| In average ranges (ATR14) | Median | Average | 95 of 100 are at or under | Worst | Above zero |
|---|---|---|---|---|---|
| Part one: line to close | 0.28 | 0.43 | 1.39 | 4.25 | 237 of 237 |
| Part two: close to sale | −0.04 | −0.02 | 0.91 | 2.23 | 117 of 237 |
| Whole | 0.41 | 0.42 | 1.50 | 4.03 | 171 of 237 |

- **The typical loss beyond the plan is the closing break itself, not the night after it.** From the breaking close to the 9:00 AM sale the price fell in 117 cases and did not in 120, and the average move was near zero. The overnight part matters in the tail.
- **The unit: average ranges.** This is the 95-of-100 figure at three stop distances:

| Unit | Stop under 0.5 ATR away (76) | 0.5 to 1 (96) | 1 to 2 (63) |
|---|---|---|---|
| Times the planned risk | 22.8 | 2.5 | 1.2 |
| Average ranges | 1.5 | 1.4 | 2.2 |
| Percent of the fill | 4.3% | 4.8% | 4.2% |

- Planned risk is unusable when the stop is close. Percent of the fill is steady by distance but not by stock: it runs from 3.6% to 11.9% between calm and jumpy stocks, against 1.3 to 2.6 in average ranges. Only 2 stops sat beyond 2 average ranges, too few to read.
- Dollars a share will be shown but not used.

### 5. The measured rule

Room that would have covered 95 of 100 stops, in average ranges. The range comes from resampling whole exit days.

| Counted by | Rows | Room | Plausible range |
|---|---|---|---|
| Trade | 237 | 1.50 | 1.30 to 2.27 |
| Stock and exit day (its worst stop) | 162 | 1.50 | 1.32 to 2.15 |
| Exit day (its worst stop) | 68 | 2.56 | 1.50 to 2.81 |
| Independent case | 121 | 1.50 | 1.27 to 2.21 |

**Honestly:** the range is wide. It says "between about 1.3 and 2.3 average ranges", not "1.5". The figure rests on about a dozen of the worst stops, and it was measured on the same stops it is checked against. By day it is higher because a day counts as covered only when all its stops are.

### 6. The written rule

Planned loss a share = (entry less stop) + ATR14 + entry × g + cost. **The rule's text comes from the brief: I found no copy of the 11 Dec ruling in the repo.** g ends at the signal night, the last completed session before entry. Cost sits on both sides of the coverage test, so it cancels there.

| Basis for g | Stops it can be computed for | Covered, by trade | By stock and date | By exit day | Independent | Median room (ATR) | Worst loss ÷ planned loss |
|---|---|---|---|---|---|---|---|
| No room (the replay's plan) | 237 | 66 (27.8%) | 49 of 162 | 10 of 68 | 40 of 121 | 0 | 40.7 |
| Measured room, 1.50 ATR | 237 | 226 (95.4%) | 155 of 162 | 62 of 68 | 115 of 121 | 1.50 | 1.73 |
| Written, close to first window, 60 sessions | **91** | 91 (100%) | 68 of 68 | 31 of 31 | 49 of 49 | 2.14 | 0.82 |
| Written, close to low, 60 sessions (Astra's stand-in) | 237 | 235 (99.2%) | 160 of 162 | 66 of 68 | 120 of 121 | 2.85 | 1.01 |
| Written, close to open, 120 sessions (the stored fact) | 222 | 217 (97.7%) | 148 of 152 | 61 of 64 | 109 of 111 | 2.20 | 1.27 |

- **First window:** the saved 5-minute bars start on 15 June, so 60 past mornings exist only for nights from 9 September. 146 stops are missing it and are not shortened. The 5 Dec run's bars could fill many of them (98 of the stocks have a 5-minute file in both folders).
- **The stored open fact:** 13 stops lack 120 sessions of saved history, and 2 have a split indicated in the window.
- **How they differ:** on the 91 stops with every basis, the median g is 3.4% (first window), 5.5% (close to low) and 3.1% (stored open). The stand-in was at or above the first-window g on all 91.
- **The stand-in's room against the measured room.** Its middle room is 2.85 average ranges. The measured room is 1.50 counted by stop (up to 2.27) and 2.56 counted by exit day (up to 2.81). So it is nearly twice the by-stop figure and a little above the by-day one. The extra room is what makes positions smaller (answer 7).
- **What 6.2 must compute itself:** the worst close-to-low fall over 60 sessions. The stored fact (`facts.js:282` `overnightDropsOf`, window at `constants.js:153`) keeps opens over 120 sessions and holds no lows. The kept bars hold them, and `facts.js:186` `windowOf(…, 61, …)` gives the right window with splits handled. ATR14 needs nothing new: the function behind the stored swing fact (`facts.js:218` `swingOf`), run on the saved raw bars, matched the replay's ATR within 0.05% on all 426 finished trades.
- **The modelled selling cost** is `api/_utils/practiceField/fills.js:55` (`costFractionOf`) and `:65` (`modelledSaleProceeds`), with the tiers at `api/_utils/mandateConfig.js:196`: 3, 5, 10 or 20 hundredths of a percent by company size. A stock with no market cap is refused at entry. The replay holds no market cap, so I show zero and the widest tier as the two ends.

### 7. Position sizes

A $100,000 book, 426 finished entries, shares cut to six decimals, no cost. Middle figure, with the 10th to 90th percentile.

| Rule | Standard budget ($666.67) | Low budget ($333.33) | Over the book's own 20% slot limit, standard |
|---|---|---|---|
| No room (the replay's plan) | $29,394 ($15,093 to $86,251) | $14,697 | 330 of 426 |
| Measured room, 1.50 ATR | $10,775 ($6,593 to $15,755) | $5,387 | 7 |
| Written, stand-in (close to low) | $6,709 ($3,906 to $9,522) | $3,355 | 0 |
| Written, stored open fact (396 entries) | $8,196 ($3,811 to $12,102) | $4,098 | 0 |
| Written, first window (149 later entries, not like for like) | $8,089 ($4,450 to $11,998) | $4,044 | 0 |

With the widest cost, the stand-in's $6,709 becomes $6,577.

- **The caps.** "Opening window" can mean two things, so I counted both.
  - 0.1% of the 20-session average dollar volume (`facts.js:292`) and 1% of the volume from 8:30 to 9:00 AM never bind once any room is included. With no room and the standard budget they bind on 3 and 4 of 426.
  - 1% of the single last 5-minute bar (8:55 to 9:00 AM) binds on 1 of 426 under the stand-in and 12 under the measured room.
- **Volume unknown:** none of the 426. So the answer would be Follow for unknown volume 0 times.
- **`sizeOf` does not fit** (`follow.mjs:87`): it uses whole shares, a $670 budget, no room and one dollar cap. The build needs its own small sizing step. The engine already cuts buys to six decimals the same way (`mandateExecution.js:62`), but does not export that function.
- **A cap the brief leaves out:** the short slot's 20% of the book (`practiceFieldSlots.js:30`).

### 8. The band

Distance is measured from the fill, and both ends are allowed, as the book does (`contract.js:229`). These are descriptions of trades already read in December. They confirm nothing.

| | Today, 3% to 8% | One ATR to 8% | Let in by one-ATR | Taken out by one-ATR |
|---|---|---|---|---|
| Setups inside, of 491 | 131 | 192 | 82 | 21 |
| Refused: too close, too far | 351, 9 | 290, 9 | – | – |
| Finished; ended by the stop | 116; 44 | 157; 62 | 62; 31 | 21; 13 |
| Gained | 44.0% | 45.2% | 41.9% | 28.6% |
| Average return; against the sector fund | −0.23%; +0.03 pts | +0.25%; +0.64 pts | +0.30%; +0.96 pts | −2.26%; −1.76 pts |
| Stops: lost more than planned | 35 of 44 | 43 of 62 | 18 of 31 | 10 of 13 |
| Stops: middle loss, percent of the fill | 4.8% | 3.7% | 3.1% | 6.5% |
| Stops: back at or above the line by the sale | 9 | 19 | 13 | 3 |

For the refused sides: today's too-close group has 190 stops, a middle loss of 2.6% of the fill, and 133 of 190 beyond plan. The too-far group has 3 stops, too few to read.

The averages carry no range yet and include overlapping trades. On independent cases only: today's band has 49 finished, 20 by the stop, averaging +0.08 points against the sector fund; one ATR to 8% has 56 finished, 20 by the stop, averaging +0.70. Those counts are small.

**The middle setup's stop** sits 2.26% below the fill, or 0.87 of an average range.

**Too close / inside / too far, by daily swing and by group**

| | Setups | Today, 3% to 8% | One ATR to 8% |
|---|---|---|---|
| ATR14 ÷ close under 2.3% | 170 | 154 / 16 / 0 | 94 / 76 / 0 |
| 2.3% to 2.9% | 164 | 119 / 44 / 1 | 97 / 66 / 1 |
| 2.9% and over | 157 | 78 / 71 / 8 | 99 / 50 / 8 |
| Trend Follower | 54 | 46 / 7 / 1 | 40 / 13 / 1 |
| Diversifier, all-cash start | 170 | 121 / 47 / 2 | 111 / 57 / 2 |
| Diversifier, real book-nights | 8 | 6 / 2 / 0 | 4 / 4 / 0 |
| The field | 491 | 351 / 131 / 9 | 290 / 192 / 9 |

The report will add the loss at the stop on each side of these splits.

- **A fixed cut is the honest one.** `rankSwings` (`facts.js:357`) ranks a stock against the whole list that night. This folder holds only the stocks that had a plan, so a rank here would not be the app's rank. The cuts above split these setups into thirds using signal-night facts only, no results.
- **One cell is blocked: "how many recovered afterwards".** The follower stops reading at the stop (`follow.mjs:187`), so December never read later closes, and some fall in the reserved dates. I did not open them. "Back at or above the line by the sale" is already in the record and is shown instead.
- **Astra should see this before ruling.** On the earlier stretch, 2 Jan to 27 May, a floor of half an average range was tested. The 72 trades it skipped averaged +0.87 points against the sector fund, and the 305 it kept −0.46 (5 Dec record, section 1). That was a different rule, half an ATR with no 8% ceiling, so it is not a direct test of this one. It is a reason not to read the averages above as support for either rule.
- **Astra's menu ruling goes in the record as given:** a refused setup is Follow by default; Wait only when a real trigger to qualify again exists; the band is never widened because the position is smaller.

### 9. What is kept

- **Outside git:** one row per stop, 237 rows, under `scripts/output/stop-room/` (ignored by git), with its size and SHA-256 in the record. It names stocks and carries vendor prices; the earlier replays kept those out of git too.
- **In git:** a compact summary with counts and percentiles, no stock named. A committed full file is not better.

### 10. Code for task 6.2

It fits one session, including the review `BUILD_RULES` section 2 requires (ASSUMED).

- **`api/_utils/practiceField/plannedLoss.js`**, with a version name. Pure. Nothing imports it until 6.2, and a test row will hold that.
- **Two functions:**
  - the worst fall over 60 sessions, from bars handed in, on a named basis (`first_window` or `close_to_low`), never below zero;
  - the planned loss a share, from the entry, stop, ATR14, g with its basis, and the cost fraction.
- **Missing:** each answers "missing" with a reason when an input is missing.
- **No rounding inside it.** The money-rounding scan (`api/_utils/mandateMoneyRounding.scan.test.js`) covers this folder and refuses new raw rounding. I searched the folder-walking tests beside it and found none that pins the folder's file list; that the full suite stays green is ASSUMED until it runs.
- **Left to 6.2:** sizing and the band, because the founder has not chosen them.

### 11. The write list

**Added**
- `scripts/experiments/stop-room/`: `stops.mjs`, `views.mjs`, `sizes.mjs`, `band.mjs`, `render.mjs`, `run.mjs`, `stopRoom.test.js`
- `api/_utils/practiceField/plannedLoss.js` and `plannedLoss.test.js`
- `docs/audits/20261221_STOP_ROOM.md`, `docs/audits/20261221_STOP_ROOM_SUMMARY.json` and this Phase 0 report

**Changed**
- `docs/README.md`: the index rows.
- **`api/_utils/dailyBars/dailyBarsImportGuard.test.js`: one line.** The brief requires calling `facts.js`, and this test refuses any file outside task 5.1 that imports it unless the file is on its list. The card coverage count added the same kind of line. It is a test's list, not a player or database allowlist. One line is enough only if exactly one experiment file imports `facts.js`, so the build is held to that.

**The review.** This is 14 files, above the 10-file line. So the build includes the review by several independent reviewers with every finding challenged, an explicit `vite build`, planted bugs, and a written review record (one more file under `docs/audits/`).

**Confirmed:** no store, no handler, no schedule entry, no database allowlist entry, no rules change, no switch, no fenced file.

**Sharing files:** tasks 5.2 and 3.1 have no pushed branch yet (`claude/setup-scan`, `claude/plan-wake-job`), so I could not compare. Task 5.2 will probably need the same guard list and README, so expect a one-line merge conflict there.

## 4. Questions for Astra (paste as they are)

> We measured the 237 stops of the 4 Dec replay. 121 are independent by your rule. A room of 1.50 average ranges below the stop covers 95 of 100 stops, plausibly 1.3 to 2.3. Counted by exit day, where a day needs all its stops covered, it is 2.56, plausibly 1.5 to 2.8. Your written rule with the close-to-low stand-in covers 235 of 237. Please rule on seven points.
>
> 1. **Independent cases.** Your count of 205 comes back when "scheduled last session" is the settlement-sale session, the day after the due close. With the due session it is 208. Your 53 of 162 comes back when it means "the sale fell from the breaking close, and the open sat above the sale". Are both right? Default: yes to both.
> 2. **The size of the rule.** The stand-in sets aside a middle room of 2.85 average ranges. The measured room is 1.50 by stop and 2.56 by exit day. A standard position is about $6,700 under the stand-in and $10,800 under the 1.50. ATR14 and g both hold some of the same overnight move. Is that margin intended for paper? Default: yes, as you wrote it, with the measured room beside it.
> 3. **More stops already on disk.** The 5 Dec run on 2 Jan to 27 May holds 208 more field stops, 94 with one trade per stock, with 9:00 AM Central prices, all before the reserved dates. May we (a) use its earlier 5-minute bars as past prices, so the first-window rule can be computed for more than 91 stops, and (b) measure its stops as a second, separate table? Default: yes to both, never pooled into the first number.
> 4. **Reserved dates.** 70 of the 237 stops (37 of the 121) were sold on or after 25 Sep. December already read them. Do they stay in the measured room? Default: yes, with the figure shown both ways.
> 5. **"Recovered afterwards".** December stopped reading at the sale, so later closes were never read. Default: show only "back at or above the line by the sale". If you want more, we propose "any close at or above the line between the sale and the due session", only for trades due before 25 Sep (151 of the 237).
> 6. **Two size definitions.** Is the "opening window" 8:30 to 9:00 AM Central, or the single last 5-minute bar of it? And does the book's own limit of 20% in one short idea apply as a third cap? Default: the full half hour, and yes.
> 7. **The one-ATR floor.** For the record, no verdict: against the sector fund, finished trades inside one ATR to 8% averaged +0.64 points (157), and inside 3% to 8% +0.03 (116). On independent cases: +0.70 (56) and +0.08 (49). On the earlier stretch a different floor, half an ATR with no ceiling, skipped 72 trades that averaged +0.87 and kept 305 that averaged −0.46. Do you want anything else shown beside today's band? Default: no, all of these facts in the report.

## 5. Limits of these numbers

- One stretch of market, 68 exit days, stops only.
- The entry and sale prices are rebuilt from 5-minute bars; the book's own window may print a different price.
- The past prices behind g for October and November nights fall inside the reserved dates. They are history before each entry, not results.
- The vendor's 5-minute volume may not hold every trade. The bars from 8:30 to 9:00 AM held a middle 8% of the day's volume. ASSUMED good enough for a cap that almost never binds.
