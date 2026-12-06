# Two v0.2 candidates for the base cards, tested on an earlier stretch

**Date:** 5 Dec 2026 · **Branch:** `claude/base-cards-v0-2-candidates`, cut from `main` at `7aef303f` (`main` `f0dd1f70` merged in before the suite) · **Code that produced the counts:** `35bedde3` · **Prompt:** Practice Field chat, 5 Dec 2026 · **Cards:** `docs/design/20261203_PULLBACK_AND_RESUME_BASE_CARDS_V0_1.md`, followed as the ten-session replay followed them (`docs/audits/20261204_BASE_CARDS_TEN_SESSION_REPLAY.md`)
**Status:** RESULTS, with one gap the founder is asked about (Q-1). No product code changed: no file under `api/` or `src/`, no flag, rule or fenced file. This report gives counts only. No real book's holdings, no account id and no book id appear in it.

**Read these first:**
- **Everything that decides a number was committed before the first run request, and nothing changed after it.**
  - `1fa7b4b7` committed the two entry tests, the counting and the eight readings.
  - `eee4b17d` added a line to §6's check, which reads saved bars only.
  - `92b75a4b` committed the reviewer's and the refuter's fixes.
  - `35bedde3` added three test rows the planted-bug battery asked for.
  - The probes and the run used `35bedde3`, with a clean tree.
- **The stretch is 100 nights, 2 Jan to 27 May 2026, not 119.** The calendar of record names no 2025 session, so the prompt's 119 nights could not be built. The founder ruled on 5 Dec 2026: 100 nights, 2 Jan to 27 May.
- **Four of the eleven sector funds have no 5-minute bars, so the headline covers seven sectors.**
  - The requests for XLK (technology), XLV (health care), XLF (financials) and XLE (energy) failed with a network error ("fetch failed"). The rule is one attempt per request, so they were not asked again.
  - That leaves 147 of the field's 377 trades with no fund return: 51 of the Diversifier's 118 and 18 of the Trend Follower's 38.
  - Every "against the sector fund" number below is over the trades in the other seven sectors. So are readings 1, 2, 3, 5, 6 and 8. Readings 4 and 7, the percent return and the result per dollar at risk use every trade.
  - One of the 24 calendar windows (2 to 8 Jan) failed the same way.
  - Q-1 asks whether to re-ask these five requests once.
- **The run window.** Before sending, the run checked every worktree's `scripts/output` for another experiment's `requests.lock` and found none. It started at 7:09 pm Central on 5 Dec and took 41 minutes.
- **No production read.** Today's list is the code's own candidate list (§2).

---

## 1. What the run found, in plain terms

**In plain terms.** Code rebuilt every plan the two cards would have made over 100 nights, 2 Jan to 27 May 2026, and bought each plan that still offered at least 1 to 1 at 10:00 the next morning. That is the card as written (v0.1). Each trade was then followed exactly as the ten-session replay followed it, and run three ways:
- **v0.1** takes every trade.
- **F, the stop floor,** also needs the 10:00 price at least half a signal-day average range above the stop.
- **A, the average check,** also needs the 10:00 price above the signal day's 20-session average.

A trade a candidate skips is still followed on paper. The headline is the trade's percent return minus its sector fund's over the same two moments, in percentage points. No desk chose anything, and no cost was taken off.

| Group | Measure | Baseline, v0.1 | F, the stop floor | A, the average check |
| --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Finished trades | 118 | 96 | 81 |
|  | Share of baseline's trades kept | – | 81.4% | 68.6% |
|  | Average against the sector fund (trades with a fund return) | −0.36 pts (67) | −1.02 pts (58) | −1.16 pts (47) |
|  | Stopped trades that lost more than 1.5 times the planned risk | 36 of 71 (50.7%) | 27 of 60 (45.0%) | 23 of 50 (46.0%) |
| Trend Follower | Finished trades | 38 | 30 | 32 |
|  | Share of baseline's trades kept | – | 78.9% | 84.2% |
|  | Average against the sector fund (trades with a fund return) | +0.06 pts (20) | too few to tell (19) | too few to tell (18) |
|  | Stopped trades that lost more than 1.5 times the planned risk | 10 of 26 (38.5%) | 4 of 19 (21.1%) | 6 of 22 (27.3%) |
| The field | Finished trades | 377 | 305 | 253 |
|  | Share of baseline's trades kept | – | 80.9% | 67.1% |
|  | Average against the sector fund (trades with a fund return) | +0.29 pts (230) | +0.01 pts (197) | −0.30 pts (153) |
|  | Stopped trades that lost more than 1.5 times the planned risk | 98 of 208 (47.1%) | 67 of 163 (41.1%) | 52 of 130 (40.0%) |

- **Neither candidate is supported anywhere.**
  - For the Diversifier and the field, both are **not supported**.
  - For the Trend Follower, both are **too few to tell**: F skips 8 of the card's trades and A skips 6, under the floor of 20.
- **In the Diversifier and the field, the trades each candidate kept did worse against the sector fund than the card's own trades. Where there were enough to tell, the trades it skipped did better than the ones it kept.**
  - In the field, F's kept trades averaged +0.01 pts against the card's +0.29, and its skipped trades +1.95.
  - A's kept trades averaged −0.30 pts, and its skipped trades +1.48.
  - In the Diversifier, F's kept trades averaged −1.02 pts and A's −1.16, against the card's −0.36. A's skipped trades averaged +1.53. F skipped only 9 trades with a fund return, too few to tell.
  - Percent return points the same way over every trade, with no fund taken off. In the field, the card's trades averaged −0.25%, F's −0.69% and A's −0.73%. The trades F skipped averaged +1.62%, and A's +0.74%.
- **F lowers the share of stopped trades that lost more than 1.5 times the planned risk, but by less than the 10-point line.** In the field it falls from 47.1% to 41.1%, 6.0 points. In the Diversifier it falls from 50.7% to 45.0%, 5.7 points.
- **Both candidates keep more than half the card's trades:** F about four in five, A two in three or more.
- **The card as written lagged its sector fund only in the Diversifier:** −0.36 pts over 67 trades. It did not lag in the field (+0.29 pts over 230) or in the Trend Follower (+0.06 pts over 20).
- **The gap above applies to all of this.** No trade in technology, health care, financials or energy is in any "against the sector fund" number. Q-1 sets out what re-asking could and could not change.

**The eight readings and the verdicts.** Each reading uses the trades that finished. Readings 1, 2, 3, 5, 6 and 8 use only those with a fund return. An average over fewer than 20 trades reads "too few to tell".

1. The card as written (v0.1) lagged its sector fund on average on this stretch too.
2. F's trades beat the card's, against the sector fund, by at least 0.25 points on average.
3. The trades F skipped did worse than the ones it kept, by at least 0.25 points against the sector fund.
4. Among trades sold by the stop, the share that lost more than 1.5 times the planned risk is at least 10 points lower under F.
5. A's trades beat the card's, against the sector fund, by at least 0.25 points on average.
6. The trades A skipped did worse than the ones it kept, by at least 0.25 points against the sector fund.
7. Each candidate keeps at least half of the card's trades.
8. Readings 2 and 5 point the same way when a stock is bought only once at a time.

| Group | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | **true** | **not true** | **too few to tell** | **not true** | **not true** | **not true** | **true** (F true, A true) | **true** (F true, A true) |
| Trend Follower | **not true** | **too few to tell** | **too few to tell** | **too few to tell** | **too few to tell** | **too few to tell** | **true** (F true, A true) | **too few to tell** (F too few to tell, A too few to tell) |
| The field | **not true** | **not true** | **not true** | **not true** | **not true** | **not true** | **true** (F true, A true) | **true** (F true, A true) |

| Group | Candidate F, the stop floor | Candidate A, the average check |
| --- | --- | --- |
| Diversifier, all-cash start | **not supported** | **not supported** |
| Trend Follower | **too few to tell** | **too few to tell** |
| The field | **not supported** | **not supported** |

Supported needs a candidate's helps and skips readings true and reading 7 true (both candidates keep half), as §5 reads. With each candidate's own part of reading 7 in its place, the verdicts would be:

| Group | F, own part of reading 7 | A, own part of reading 7 | Same as above |
| --- | --- | --- | --- |
| Diversifier, all-cash start | not supported | not supported | yes |
| Trend Follower | too few to tell | too few to tell | yes |
| The field | not supported | not supported | yes |

**Exact values behind the verdicts**

- **Diversifier, all-cash start**
  - 1. true: average −0.36 pts over 67 trades (exact -0.3566 pts)
  - 2. not true: kept −1.02 pts (58) against baseline −0.36 pts (67): gap −0.67 pts (exact -0.6653 pts)
  - 3. too few to tell: 58 kept, 9 skipped
  - 4. not true: baseline 36 of 71 (50.7%), F 27 of 60 (45.0%): 5.70 points lower under F
  - 5. not true: kept −1.16 pts (47) against baseline −0.36 pts (67): gap −0.80 pts (exact -0.8028 pts)
  - 6. not true: kept −1.16 pts (47) against skipped +1.53 pts (20): gap −2.69 pts (exact -2.6892 pts)
  - 7. true: F: 96 of 118 kept (81.4%); A: 81 of 118 kept (68.6%)
  - 8. true: F: gap −0.67 pts with every trade, −0.61 pts one per stock; A: gap −0.80 pts with every trade, −0.85 pts one per stock
- **Trend Follower**
  - 1. not true: average +0.06 pts over 20 trades (exact 0.0581 pts)
  - 2. too few to tell: 19 kept, 20 baseline
  - 3. too few to tell: 19 kept, 1 skipped
  - 4. too few to tell: 19 stopped under F, 26 under baseline
  - 5. too few to tell: 18 kept, 20 baseline
  - 6. too few to tell: 18 kept, 2 skipped
  - 7. true: F: 30 of 38 kept (78.9%); A: 32 of 38 kept (84.2%)
  - 8. too few to tell: F: counts 19/20 with every trade, 13/14 one per stock; A: counts 18/20 with every trade, 13/14 one per stock
- **The field**
  - 1. not true: average +0.29 pts over 230 trades (exact 0.2920 pts)
  - 2. not true: kept +0.01 pts (197) against baseline +0.29 pts (230): gap −0.28 pts (exact -0.2785 pts)
  - 3. not true: kept +0.01 pts (197) against skipped +1.95 pts (33): gap −1.94 pts (exact -1.9413 pts)
  - 4. not true: baseline 98 of 208 (47.1%), F 67 of 163 (41.1%): 6.01 points lower under F
  - 5. not true: kept −0.30 pts (153) against baseline +0.29 pts (230): gap −0.60 pts (exact -0.5969 pts)
  - 6. not true: kept −0.30 pts (153) against skipped +1.48 pts (77): gap −1.78 pts (exact -1.7830 pts)
  - 7. true: F: 305 of 377 kept (80.9%); A: 253 of 377 kept (67.1%)
  - 8. true: F: gap −0.28 pts with every trade, −0.16 pts one per stock; A: gap −0.60 pts with every trade, −0.82 pts one per stock

## 2. The inputs

**In plain terms.** The run used 100 nights, today's stock list, and EODHD's daily bars, 5-minute bars and results calendar.

- **The stretch.** 100 nights, 2 Jan to 27 May 2026, by the founder's ruling of 5 Dec 2026.
  - The last trade's settlement sale is on 12 Jun 2026, and that is the data edge.
  - The next night, 28 May, would settle on 15 Jun. No price dated 15 Jun or later was read.
- **The list.** Today's list, 131 stocks, plus SPY and the 11 sector funds.
  - The list is the code's own candidate list (`CANDIDATE_UNIVERSE`, kept to the stocks `isUniverseStock` admits). It is the first measurement's `todaysList`, restated at `scripts/experiments/base-cards-v0-2-candidates/run.mjs:93`, and a test row pins the two equal. No production read was needed.
- **The daily bars.** 143 series, 26 Jul 2025 to 12 Jun 2026; all 143 answered.
  - The adapter checks for missing sessions only in the years it maintains (2026 and 2027). So the run checked the 2025 lookback itself. SPY lacks three weekdays (1 Sep, 27 Nov and 25 Dec 2025), all market holidays. No other series lacks any of SPY's 2025 dates.
  - No trade's lookback window holds a gap.
- **Stage 1.** All 100 nights were rebuilt from the daily bars; no stored setup record was used. They hold 1,297 valid pullbacks: the field.
- **The 5-minute bars.** 122 series: SPY, the 11 funds, and the 110 stocks that had a plan at 1 to 1 or better at a close.
  - 118 answered. XLK, XLV, XLF and XLE failed with "fetch failed".
  - A failed fund leaves its trades without a fund return. It changes no trade: the entry, the stop sale and the deadline close come from the stock's own bars.
- **The results calendar.** EODHD's earnings endpoint, the one the app already uses, read with the product's `translateTiming`, in 24 windows of 7 days.
  - 23 answered. The first window, 2 to 8 Jan, failed with "fetch failed".
  - No weekday in the 23 answered windows came back with no row from any exchange.
  - A trade whose hold overlaps the failed window, and that has no other report inside its hold, reads "calendar unknown": 8 of the field's trades.

## 3. The rules as built

**In plain terms.** The three runs differ only in the entry test. Everything else is the ten-session replay's follower, called unchanged.

- **The three runs** (`scripts/experiments/base-cards-v0-2-candidates/entry.mjs:42-51`):
  - **v0.1, the baseline:** `S < P < T`, with reward at least equal to risk at the signal close and at 10:00. Equality qualifies.
  - **F:** the baseline, and `P − S ≥ 0.5 × ATR14`. Equality passes.
  - **A:** the baseline, and `P > SMA20`, the signal day's 20-session average (`SMA_fast`). Equality fails.
  - Every comparison is in exact decimal, as `cards.mjs` compares.
  - Each candidate's trades are a subset of the baseline's, so every trade is followed once and read three ways.
- **The follower** is the ten-session replay's `trades.mjs`, `follow.mjs` and `tally.mjs`, called unchanged:
  - entry at the 10:00 price;
  - sold the morning after a close below the stop;
  - otherwise valued at the due close, ten sessions after the entry session;
  - raw prices only;
  - the split checks as built;
  - one attempt per request.
- **Results inside the hold** come from the calendar. They are recorded and split in the tables, and are not a gate. Each trade records:
  - whether the company reported between the entry and the exit;
  - the session the report was made on (a report on a non-session day counts as the next session);
  - the session whose open first reflects it.
- **The conventions frozen with the code before the first request.** Each one decides a case the prompt leaves open.
  - **Supported** follows §5's letter: a candidate's helps reading (2 or 5) true, its skips reading (3 or 6) true, and reading 7 true, which needs both candidates to keep half (`scripts/experiments/base-cards-v0-2-candidates/counting.mjs:222-227`, `:247`).
    - A variant reads only each candidate's own part of reading 7. It is computed beside the verdicts and gives the same verdict in every group.
  - **Not supported** means at least one of the three readings is not true. **Too few to tell** means none is not true and at least one is too few.
  - **Reading 8:** a gap of exactly 0 counts as a sign of its own.
  - **Reading 7** has the same floor of 20 trades as the averages.
  - **Gaps are rounded to 9 decimals** before they are compared with a line. 0.25 points is 0.0025.
  - **Under one trade per stock,** a candidate's kept and skipped trades need not add up to the baseline's: a kept trade can be one the baseline's rule blocked.

## 4. The tables

**In plain terms.** These are the run's own tables, as the code rendered them, unedited.

- Each group's plans, then every trade, then one trade per stock.
- The baseline's trades by the stop's distance, and by results inside the hold.
- The side table for F and A together, which carries no reading.

Under "Against the sector fund", "With a fund return" counts the trades the averages use. "Without one" counts the trades in the four funds that failed.

### The plans and the trades

| Group | Plans | Not measurable | Under 1 to 1 at the close | No 10:00 price | Fell out at 10:00 | Baseline trades | F would skip at 10:00 | A would skip at 10:00 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | 444 | 35 | 239 | 2 | 50 | 118 | 22 | 37 |
| Trend Follower | 226 | 34 | 127 | 2 | 25 | 38 | 8 | 6 |
| The field | 1297 | 78 | 670 | 6 | 166 | 377 | 72 | 124 |

**No 10:00 price, by kind** (never a trade):

| Group | Kind | Plans |
| --- | --- | --- |
| Diversifier, all-cash start | no_price | 2 |
| Trend Follower | no_price | 2 |
| The field | no_price | 6 |

### Every trade

**The trades**

| Group | Run | Followed | Finished | Not graded (why) | By the stop | At the deadline | Exit at the open (no 10:00 price) | Baseline trades skipped (share) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 118 | 118 | 0 (–) | 71 | 47 | 0 | – |
| Diversifier, all-cash start | F, the stop floor | 96 | 96 | 0 (–) | 60 | 36 | 0 | 22 (18.6%) |
| Diversifier, all-cash start | A, the average check | 81 | 81 | 0 (–) | 50 | 31 | 0 | 37 (31.4%) |
| Trend Follower | Baseline, v0.1 | 38 | 38 | 0 (–) | 26 | 12 | 0 | – |
| Trend Follower | F, the stop floor | 30 | 30 | 0 (–) | 19 | 11 | 0 | 8 (21.1%) |
| Trend Follower | A, the average check | 32 | 32 | 0 (–) | 22 | 10 | 0 | 6 (15.8%) |
| The field | Baseline, v0.1 | 377 | 377 | 0 (–) | 208 | 169 | 0 | – |
| The field | F, the stop floor | 305 | 305 | 0 (–) | 163 | 142 | 0 | 72 (19.1%) |
| The field | A, the average check | 253 | 253 | 0 (–) | 130 | 123 | 0 | 124 (32.9%) |

**Percent return** (raw prices, before cost)

| Group | Run | Finished | Median | Average | 90% range of the average |
| --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 118 | −2.29% | −1.58% | −2.29% to −0.87% |
| Diversifier, all-cash start | F, the stop floor | 96 | −2.49% | −1.91% | −2.61% to −1.18% |
| Diversifier, all-cash start | A, the average check | 81 | −2.61% | −2.28% | −3.07% to −1.47% |
| Trend Follower | Baseline, v0.1 | 38 | −1.96% | −1.75% | −2.77% to −0.72% |
| Trend Follower | F, the stop floor | 30 | −1.90% | −1.38% | −2.62% to −0.16% |
| Trend Follower | A, the average check | 32 | −1.96% | −1.94% | −3.07% to −0.79% |
| The field | Baseline, v0.1 | 377 | −1.68% | −0.25% | −0.74% to +0.26% |
| The field | F, the stop floor | 305 | −1.85% | −0.69% | −1.19% to −0.17% |
| The field | A, the average check | 253 | −1.80% | −0.73% | −1.29% to −0.15% |

**Against the sector fund** (the trade's percent return minus its fund's over the same two moments; the headline)

| Group | Run | With a fund return | Without one | Median | Average | 90% range of the average |
| --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 67 | 51 | −0.94 pts | −0.36 pts | −1.12 pts to +0.46 pts |
| Diversifier, all-cash start | F, the stop floor | 58 | 38 | −1.59 pts | −1.02 pts | −1.75 pts to −0.24 pts |
| Diversifier, all-cash start | A, the average check | 47 | 34 | −1.70 pts | −1.16 pts | −1.94 pts to −0.34 pts |
| Trend Follower | Baseline, v0.1 | 20 | 18 | −0.77 pts | +0.06 pts | −0.89 pts to +1.15 pts |
| Trend Follower | F, the stop floor | 19 | 11 | −0.94 pts | too few to tell | too few to tell |
| Trend Follower | A, the average check | 18 | 14 | −1.05 pts | too few to tell | too few to tell |
| The field | Baseline, v0.1 | 230 | 147 | −0.46 pts | +0.29 pts | −0.15 pts to +0.75 pts |
| The field | F, the stop floor | 197 | 108 | −0.90 pts | +0.01 pts | −0.45 pts to +0.51 pts |
| The field | A, the average check | 153 | 100 | −0.92 pts | −0.30 pts | −0.75 pts to +0.15 pts |

**Per dollar at risk** (shown, not the headline)

| Group | Run | Finished | Share that gained | Median | Average | 90% range of the average | Best | Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 118 | 30.5% | −0.97 | +2.38 | −0.20 to +6.05 | +218.53 | −7.31 |
| Diversifier, all-cash start | F, the stop floor | 96 | 25.0% | −1.04 | −0.77 | −1.02 to −0.51 | +3.99 | −3.47 |
| Diversifier, all-cash start | A, the average check | 81 | 25.9% | −1.07 | −0.86 | −1.13 to −0.58 | +3.99 | −4.27 |
| Trend Follower | Baseline, v0.1 | 38 | 31.6% | −1.16 | −0.79 | −1.30 to −0.26 | +3.80 | −5.00 |
| Trend Follower | F, the stop floor | 30 | 36.7% | −1.00 | −0.31 | −0.78 to +0.19 | +3.80 | −2.56 |
| Trend Follower | A, the average check | 32 | 31.3% | −1.15 | −0.60 | −1.01 to −0.15 | +3.80 | −2.89 |
| The field | Baseline, v0.1 | 377 | 35.3% | −0.83 | +3.34 | +0.92 to +6.29 | +442.35 | −32.70 |
| The field | F, the stop floor | 305 | 33.1% | −0.83 | −0.14 | −0.37 to +0.11 | +16.95 | −6.12 |
| The field | A, the average check | 253 | 33.6% | −0.73 | −0.20 | −0.44 to +0.05 | +12.21 | −6.84 |

**Stopped trades**

| Group | Run | Stopped | Realized loss ÷ planned risk, median (positive is a loss) | Lost more than 1.5 times the planned risk |
| --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 71 | +1.50 | 36 of 71 (50.7%) |
| Diversifier, all-cash start | F, the stop floor | 60 | +1.39 | 27 of 60 (45.0%) |
| Diversifier, all-cash start | A, the average check | 50 | +1.45 | 23 of 50 (46.0%) |
| Trend Follower | Baseline, v0.1 | 26 | +1.33 | 10 of 26 (38.5%) |
| Trend Follower | F, the stop floor | 19 | +1.24 | 4 of 19 (21.1%) |
| Trend Follower | A, the average check | 22 | +1.24 | 6 of 22 (27.3%) |
| The field | Baseline, v0.1 | 208 | +1.44 | 98 of 208 (47.1%) |
| The field | F, the stop floor | 163 | +1.34 | 67 of 163 (41.1%) |
| The field | A, the average check | 130 | +1.33 | 52 of 130 (40.0%) |

**Kept against skipped** (a skipped trade is the baseline's own trade, followed on paper)

| Group | Candidate | Kept / skipped finished | Against the fund: kept average | Skipped average | Kept median | Skipped median | Percent return: kept average | Skipped average | Per dollar at risk: kept average | Skipped average | Stopped beyond 1.5×: kept | Skipped |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | F, the stop floor | 96 / 22 | −1.02 pts | too few to tell | −1.59 pts | +2.21 pts | −1.91% | −0.16% | −0.77 | +16.12 | 27 of 60 (45.0%) | 9 of 11 (81.8%) |
| Diversifier, all-cash start | A, the average check | 81 / 37 | −1.16 pts | +1.53 pts | −1.70 pts | +0.69 pts | −2.28% | −0.06% | −0.86 | +9.47 | 23 of 50 (46.0%) | 13 of 21 (61.9%) |
| Trend Follower | F, the stop floor | 30 / 8 | too few to tell | too few to tell | −0.94 pts | −0.60 pts | −1.38% | too few to tell | −0.31 | too few to tell | 4 of 19 (21.1%) | 6 of 7 (85.7%) |
| Trend Follower | A, the average check | 32 / 6 | too few to tell | too few to tell | −1.05 pts | −0.01 pts | −1.94% | too few to tell | −0.60 | too few to tell | 6 of 22 (27.3%) | 4 of 4 (100.0%) |
| The field | F, the stop floor | 305 / 72 | +0.01 pts | +1.95 pts | −0.90 pts | +0.69 pts | −0.69% | +1.62% | −0.14 | +18.07 | 67 of 163 (41.1%) | 31 of 45 (68.9%) |
| The field | A, the average check | 253 / 124 | −0.30 pts | +1.48 pts | −0.92 pts | +0.28 pts | −0.73% | +0.74% | −0.20 | +10.56 | 52 of 130 (40.0%) | 46 of 78 (59.0%) |

### One trade per stock

Each run's own trades under the replay's rule: a stock a group already holds is not bought again until it is sold. Under the rule, "skipped" is the baseline's one-per-stock trades that the candidate's test fails, so a candidate's kept and skipped trades need not add up to the baseline's: a kept trade can be one the baseline's rule blocked.

**The trades**

| Group | Run | Followed | Finished | Not graded (why) | By the stop | At the deadline | Exit at the open (no 10:00 price) | Baseline trades skipped (share) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 76 | 76 | 0 (–) | 47 | 29 | 0 | – |
| Diversifier, all-cash start | F, the stop floor | 62 | 62 | 0 (–) | 39 | 23 | 0 | 17 (22.4%) |
| Diversifier, all-cash start | A, the average check | 56 | 56 | 0 (–) | 35 | 21 | 0 | 24 (31.6%) |
| Trend Follower | Baseline, v0.1 | 30 | 30 | 0 (–) | 20 | 10 | 0 | – |
| Trend Follower | F, the stop floor | 24 | 24 | 0 (–) | 15 | 9 | 0 | 7 (23.3%) |
| Trend Follower | A, the average check | 26 | 26 | 0 (–) | 17 | 9 | 0 | 4 (13.3%) |
| The field | Baseline, v0.1 | 186 | 186 | 0 (–) | 94 | 92 | 0 | – |
| The field | F, the stop floor | 164 | 164 | 0 (–) | 81 | 83 | 0 | 39 (21.0%) |
| The field | A, the average check | 143 | 143 | 0 (–) | 70 | 73 | 0 | 57 (30.6%) |

**Percent return** (raw prices, before cost)

| Group | Run | Finished | Median | Average | 90% range of the average |
| --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 76 | −1.99% | −0.97% | −1.79% to −0.10% |
| Diversifier, all-cash start | F, the stop floor | 62 | −2.04% | −1.25% | −2.09% to −0.39% |
| Diversifier, all-cash start | A, the average check | 56 | −2.10% | −1.56% | −2.48% to −0.57% |
| Trend Follower | Baseline, v0.1 | 30 | −1.67% | −1.91% | −3.10% to −0.76% |
| Trend Follower | F, the stop floor | 24 | −1.67% | −1.69% | −3.07% to −0.30% |
| Trend Follower | A, the average check | 26 | −1.67% | −1.90% | −3.22% to −0.59% |
| The field | Baseline, v0.1 | 186 | −1.34% | +0.71% | −0.06% to +1.48% |
| The field | F, the stop floor | 164 | −1.35% | +0.07% | −0.65% to +0.79% |
| The field | A, the average check | 143 | −1.44% | −0.13% | −0.89% to +0.66% |

**Against the sector fund** (the trade's percent return minus its fund's over the same two moments; the headline)

| Group | Run | With a fund return | Without one | Median | Average | 90% range of the average |
| --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 43 | 33 | −0.92 pts | −0.08 pts | −0.98 pts to +0.91 pts |
| Diversifier, all-cash start | F, the stop floor | 38 | 24 | −1.43 pts | −0.69 pts | −1.50 pts to +0.22 pts |
| Diversifier, all-cash start | A, the average check | 32 | 24 | −1.43 pts | −0.93 pts | −1.74 pts to −0.03 pts |
| Trend Follower | Baseline, v0.1 | 14 | 16 | −0.34 pts | too few to tell | too few to tell |
| Trend Follower | F, the stop floor | 13 | 11 | −0.08 pts | too few to tell | too few to tell |
| Trend Follower | A, the average check | 13 | 13 | −0.08 pts | too few to tell | too few to tell |
| The field | Baseline, v0.1 | 106 | 80 | −0.47 pts | +0.47 pts | −0.24 pts to +1.21 pts |
| The field | F, the stop floor | 100 | 64 | −0.59 pts | +0.30 pts | −0.42 pts to +1.06 pts |
| The field | A, the average check | 84 | 59 | −0.75 pts | −0.35 pts | −0.92 pts to +0.24 pts |

**Per dollar at risk** (shown, not the headline)

| Group | Run | Finished | Share that gained | Median | Average | 90% range of the average | Best | Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 76 | 30.3% | −0.89 | +3.94 | −0.04 to +9.67 | +218.53 | −7.31 |
| Diversifier, all-cash start | F, the stop floor | 62 | 25.8% | −0.92 | −0.66 | −0.97 to −0.33 | +3.99 | −3.38 |
| Diversifier, all-cash start | A, the average check | 56 | 26.8% | −0.91 | −0.75 | −1.09 to −0.39 | +3.99 | −4.27 |
| Trend Follower | Baseline, v0.1 | 30 | 33.3% | −1.05 | −0.86 | −1.46 to −0.27 | +3.80 | −5.00 |
| Trend Follower | F, the stop floor | 24 | 37.5% | −0.86 | −0.40 | −0.87 to +0.12 | +3.80 | −2.56 |
| Trend Follower | A, the average check | 26 | 34.6% | −0.91 | −0.51 | −0.98 to −0.02 | +3.80 | −2.89 |
| The field | Baseline, v0.1 | 186 | 40.9% | −0.65 | +3.25 | +0.73 to +6.31 | +218.53 | −32.70 |
| The field | F, the stop floor | 164 | 37.8% | −0.62 | +0.16 | −0.18 to +0.53 | +16.95 | −6.12 |
| The field | A, the average check | 143 | 37.1% | −0.60 | −0.00 | −0.35 to +0.35 | +12.21 | −6.84 |

**Stopped trades**

| Group | Run | Stopped | Realized loss ÷ planned risk, median (positive is a loss) | Lost more than 1.5 times the planned risk |
| --- | --- | --- | --- | --- |
| Diversifier, all-cash start | Baseline, v0.1 | 47 | +1.46 | 22 of 47 (46.8%) |
| Diversifier, all-cash start | F, the stop floor | 39 | +1.26 | 15 of 39 (38.5%) |
| Diversifier, all-cash start | A, the average check | 35 | +1.34 | 15 of 35 (42.9%) |
| Trend Follower | Baseline, v0.1 | 20 | +1.33 | 8 of 20 (40.0%) |
| Trend Follower | F, the stop floor | 15 | +1.25 | 4 of 15 (26.7%) |
| Trend Follower | A, the average check | 17 | +1.25 | 5 of 17 (29.4%) |
| The field | Baseline, v0.1 | 94 | +1.47 | 46 of 94 (48.9%) |
| The field | F, the stop floor | 81 | +1.28 | 32 of 81 (39.5%) |
| The field | A, the average check | 70 | +1.30 | 28 of 70 (40.0%) |

**Kept against skipped** (a skipped trade is the baseline's own trade, followed on paper)

| Group | Candidate | Kept / skipped finished | Against the fund: kept average | Skipped average | Kept median | Skipped median | Percent return: kept average | Skipped average | Per dollar at risk: kept average | Skipped average | Stopped beyond 1.5×: kept | Skipped |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | F, the stop floor | 62 / 17 | −0.69 pts | too few to tell | −1.43 pts | +3.80 pts | −1.25% | too few to tell | −0.66 | too few to tell | 15 of 39 (38.5%) | 8 of 9 (88.9%) |
| Diversifier, all-cash start | A, the average check | 56 / 24 | −0.93 pts | too few to tell | −1.43 pts | +0.40 pts | −1.56% | −0.02% | −0.75 | +13.96 | 15 of 35 (42.9%) | 9 of 14 (64.3%) |
| Trend Follower | F, the stop floor | 24 / 7 | too few to tell | too few to tell | −0.08 pts | −0.60 pts | −1.69% | too few to tell | −0.40 | too few to tell | 4 of 15 (26.7%) | 5 of 6 (83.3%) |
| Trend Follower | A, the average check | 26 / 4 | too few to tell | too few to tell | −0.08 pts | −0.60 pts | −1.90% | too few to tell | −0.51 | too few to tell | 5 of 17 (29.4%) | 3 of 3 (100.0%) |
| The field | F, the stop floor | 164 / 39 | +0.30 pts | too few to tell | −0.59 pts | +0.40 pts | +0.07% | +2.86% | +0.16 | +14.87 | 32 of 81 (39.5%) | 17 of 21 (81.0%) |
| The field | A, the average check | 143 / 57 | −0.35 pts | +2.38 pts | −0.75 pts | +0.28 pts | −0.13% | +2.11% | −0.00 | +10.48 | 28 of 70 (40.0%) | 20 of 30 (66.7%) |

### The stop's distance in signal-day average ranges (baseline only)

| Group | Finished | under 0.5: trades, median, average per dollar at risk | 0.5 to 1: trades, median, average per dollar at risk | 1 to 2: trades, median, average per dollar at risk | over 2: trades, median, average per dollar at risk | under 0.5: average against the fund | 0.5 to 1: average against the fund | 1 to 2: average against the fund | over 2: average against the fund |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | 118 | 22, +1.83, +16.12 | 63, −1.16, −0.75 | 28, −0.94, −0.88 | 5, −0.22, too few to tell | too few to tell | −1.60 pts | too few to tell | too few to tell |
| Trend Follower | 38 | 8, −2.63, too few to tell | 22, −0.90, −0.08 | 8, −1.05, too few to tell | 0, –, too few to tell | too few to tell | too few to tell | too few to tell | too few to tell |
| The field | 377 | 72, −0.75, +18.07 | 165, −1.06, +0.06 | 131, −0.73, −0.42 | 9, +0.15, too few to tell | +1.95 pts | −0.05 pts | −0.13 pts | too few to tell |

### Results inside the hold (baseline only; recorded, not a gate)

| Group | Finished | results inside the hold: trades, gained, median and average against the fund | no results inside the hold: trades, gained, median and average against the fund | timing unknown: trades, gained, median and average against the fund | calendar unknown: trades, gained, median and average against the fund | Session the first report inside was made on (trades) |
| --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | 118 | 8, 50.0%, +1.41 pts, too few to tell | 106, 29.2%, −1.15 pts, −0.34 pts | 0, –, –, too few to tell | 4, 25.0%, −2.41 pts, too few to tell | 2: 1, 4: 1, 5: 3, 6: 1, 10: 1, 11: 1 |
| Trend Follower | 38 | 1, 100.0%, +2.46 pts, too few to tell | 36, 27.8%, −0.94 pts, too few to tell | 0, –, –, too few to tell | 1, 100.0%, –, too few to tell | 5: 1 |
| The field | 377 | 50, 58.0%, +2.59 pts, +2.35 pts | 317, 31.9%, −0.59 pts, +0.05 pts | 2, 0.0%, −1.75 pts, too few to tell | 8, 37.5%, −0.67 pts, too few to tell | 1: 1, 2: 10, 3: 3, 4: 8, 5: 9, 6: 4, 7: 2, 8: 4, 9: 3, 10: 4, 11: 2 |

### Side table: F and A together (side table, no reading)

| Group | Finished | Share of baseline kept | Against the fund: median, average, range | Percent return: average | Per dollar at risk: average | Stopped beyond 1.5× |
| --- | --- | --- | --- | --- | --- | --- |
| Diversifier, all-cash start | 77 | 65.3% | −1.70 pts, −1.16 pts, −1.94 pts to −0.34 pts | −2.07% | −0.74 | 19 of 46 (41.3%) |
| Trend Follower | 28 | 73.7% | −1.05 pts, too few to tell, too few to tell | −1.59% | −0.39 | 3 of 18 (16.7%) |
| The field | 239 | 63.4% | −1.00 pts, −0.34 pts, −0.78 pts to +0.12 pts | −0.86% | −0.26 | 45 of 120 (37.5%) |

## 5. The replay's three stop sales (§6)

**In plain terms.** All three closes and all three sale prices are right.

The prompt named three stop sales in the ten-session replay that were made 4.5% to 6% above the prior night's close. Each was checked against the replay's saved bars in its git-ignored output folder. No new request was made.

| Stock | Stop close | Daily raw close against the 15:55 bar's close | Sale | Sale against the 9:55 bar's close | Daily open inside the 9:30 bar |
| --- | --- | --- | --- | --- | --- |
| ABBV | 18 Jun 2026 | 216.49 and 216.50: agree | 22 Jun at 226.325, 4.54% from the stop close | the same price | yes (221.94 and 221.94) |
| CHTR | 1 Sep 2026 | 146.19 and 146.20: agree | 2 Sep at 153.04, 4.69% from the stop close | the same price | yes (147.67 and 147.67) |
| EQIX | 20 Nov 2026 | 968.22 and 968.44: agree | 23 Nov at 1023.91, 5.75% from the stop close | the same price | yes, though the opens differ (1027.54 and 1013.74) |

- **Each sale is the close of the 5-minute bar ending 10:00, and it lies inside the sale day's low and high.** The stocks gapped up from the stop close and were sold at the price 10:00 showed. That is the card's rule, not an error.
- **EQIX's daily open is not its 9:30 bar's open, but it lies inside that bar.** The daily open (1027.54) is the opening auction's print; the bar's open (1013.74) is the feed's first trade. The bar ran from 1013.74 to 1030.46.
- **Adjusted ÷ raw is steady across each stock's three rows,** so no corporate action fell between the stop close and the sale.

## 6. Production paths read

**In plain terms.** This run read nothing from production.

- **Read by this run:** none. No Firestore credential was loaded.
- **Local files read:**
  - the main checkout's `.env.local`, parsed in place for this process only. Only `EODHD_API_KEY` was read, and it was confirmed by name;
  - the ten-session replay's saved bars, for §5 only.

No value, uid or book id was printed, copied, logged or committed.

## 7. The limits

**In plain terms.** This run shows what the card and its two candidates would have done with these prices over one stretch. Its ranges are narrower than they should be, and four sectors are missing from its headline.

- **Four sectors are missing from every "against the sector fund" number.** Technology, health care, financials and energy have no fund return (see the top of this report and Q-1). The headline and readings 1, 2, 3, 5, 6 and 8 cover consumer discretionary, consumer staples, industrials, materials, utilities, real estate and communication services.
- **Today's stock list stands in for each earlier night's.** A stock that joined the list after January is in every night's list; a stock that left it is in none.
- **One stretch of 100 nights is one stretch of market.** The nights run from 2 Jan to 27 May 2026, the stretch just before the ten-session replay's. A different stretch could give different results.
- **Trades on the same stock on nearby nights overlap, so the trades are not independent and the 90% ranges are too narrow.** The one-trade-per-stock tables show the counts with overlaps removed.
- **Results are before cost.**
- **The prompt's limit "levels come from adjusted bars" does not apply to this run.**
  - The levels and the 20-session average are built from EODHD's raw close. The daily adapter maps `close` to the raw close (`api/_utils/setupEvaluator/dailyBarsAdapter.js:177`).
  - Only stage 1's relative strength and correlation use adjusted closes (`scripts/experiments/base-cards-first-measurement/stage1.mjs:30-33`). They decide which stocks the cards rank, not any price a trade is measured against.
  - So S, T, the 20-session average and the follower are all on the raw basis.
- **The 10:00 price is rebuilt from 5-minute bars,** the close of the bar ending 10:00 Eastern. The book fills at its own window's mark, which may differ.

## 8. Surprises

**In plain terms.** Four things the numbers showed that the readings did not ask about. All are counts from this run's saved output, taken after the run. None is a reading.

- **The trades F skips are the closest-stop band, and on this stretch they did best against the fund.**
  - F skips exactly the 72 field trades whose stop sat under half a signal-day average range from the fill. The run checks this trade for trade.
  - Those trades averaged +1.95 pts against the fund (33 with a fund return). The next two bands averaged −0.05 pts and −0.13 pts.
  - Yet more of them lost beyond 1.5 times the planned risk when stopped: 31 of 45 (68.9%).
- **A few trades with a stop cents from the fill set the per-dollar extremes.**
  - The field's best baseline result, +442.35 per dollar at risk, had its stop 16 cents under a $410.45 fill (0.04%).
  - The Diversifier's best, +218.53, had its stop 4.5 cents under a $293.90 fill (0.02%).
  - F removes all of these: the field's best under F is +16.95.
  - The per-dollar averages are shown, not the headline, for this reason.
- **Trades with a results report inside the hold did better.**
  - The field had 50 such trades. 58.0% of them gained, against 31.9% of the 317 without one.
  - Against the fund they averaged +2.35 pts (28 with a fund return), against +0.05 pts (196).
  - This is recorded only. It is not a gate or a candidate.
- **The four failed funds were the first four requests after a quiet spell.**
  - The 5-minute requests began about 15 minutes after the daily requests ended; stage 1 ran in between.
  - The four fund requests went out within 35 ms of each other, and all four failed. The next request went out 73 ms after the fourth and answered, and so did every later 5-minute request.
  - The calendar's first window failed the same way, about 21 minutes after the last 5-minute request.
  - This is consistent with idle connections that the far end had closed and that the process reused. It is a likely cause, not a proven one.

## 9. Founder questions

**In plain terms.** One number forces a choice.

- **Q-1. Should the five failed requests be asked once more?**
  - **The gap.** 147 of the field's 377 trades have no fund return: 51 of the Diversifier's 118 and 18 of the Trend Follower's 38.
    - In the field, by fund: XLE 44, XLK 39, XLF 36, XLV 28.
    - Because whole sectors are missing, the headline is not a random sample of the trades.
  - **What re-asking could not change.**
    - The Trend Follower's verdicts cannot become "supported". F skips 8 of its trades and A skips 6, so readings 3 and 6 stay under the floor of 20 whatever the funds did. Readings 1, 2, 5 and 8 could become decidable, so a verdict could move from "too few to tell" to "not supported".
    - Readings 4 and 7, the percent return and the result per dollar at risk already use every trade.
  - **What re-asking could change.**
    - Each "not supported" now rests on readings that are not true over seven sectors. A flip to "supported" needs both of a candidate's helps and skips readings to turn true once the other four are added.
    - The Diversifier's reading 3 would become decidable: 22 trades F skipped, against 9 with a fund return now.
  - **A cross-check that needs no fund: the percent return of the 147 trades now missing.**
    - In the field, the card's trades averaged +0.06%, F's kept trades −0.46% and A's −0.20%. F's skipped trades averaged +1.49% and A's +0.60%. That is the same direction as the headline over the seven sectors.
    - In the Diversifier, the 51 missing trades lean the other way for F. F's kept trades averaged −2.34% against the card's −2.58%, and F's skipped trades −3.28%.
    - So a flip in the field looks unlikely but is not ruled out. The Diversifier is less settled.
  - **What it would cost.**
    - Four 5-minute requests (126 of the cap of 150) and one calendar request (25 of 30).
    - The fetch counters refuse a second attempt by design (`scripts/experiments/observation-first-paper-test/bars.mjs:41-42`, `scripts/experiments/base-cards-v0-2-candidates/calendar.mjs:87-88`). Re-asking needs a small fetch-only step that admits these five once.
    - The counts would then be re-run from the saved bars with no other request. Nothing in §2 or §5 would change.
    - The 5-minute window reaches back from the moment of the request. So before re-counting, the step would check that each fund's new series still reaches the 10:00 bar of 5 Jan, the first entry session.
  - **The choice:**
    - keep the run as it stands (one attempt per request, the headline over seven sectors); or
    - re-ask these five once outside market hours, re-count, and update this report on this PR.

## 10. How it was checked

**In plain terms.** The code was reviewed, attacked with planted bugs and run against the full test suite. The review and the battery came before the first request. The code was not changed after the run.

- **Review.** One reviewer and one refuter worked on the committed definitions (`1fa7b4b7`). Their fixes are in `92b75a4b`.
  - **Two blockers:**
    - **V2R-1.** The one-trade-per-stock "skipped" cell was a difference of two counts, not the skipped set's own count. It was one wrong number in one table, and no verdict changed.
    - **V2F-1.** "Supported" could read reading 7 as both candidates or each candidate's own part. It is built to the letter (both), and the own-part variant is computed beside it (§3). The two agree in every group.
  - **Minor findings, all fixed:**
    - **V2R-2.** The 2025 lookback had no check for missing sessions. Holes are now found and counted per trade; none were found.
    - **V2R-3.** The run now checks that every baseline entry is followed, with F's skips read from the entries.
    - **V2R-4 and V2F-2.** Rows were missing for the A side, the readings' wiring and other places a bug could hide. They were added.
    - **V2R-5.** The hold's session label was unclear. It now records the session the company reported on, with the session the price first reflects it beside it.
    - **V2R-6.** The prompt's "levels come from adjusted bars" limit is worded otherwise in §7.
    - **V2F-3.** The row for a loss beyond 1.5 times the risk could not tell exact from float comparison. A row at exactly 1.5 times was added.
    - **V2F-4.** A calendar answer cut short by EODHD would go unseen if it were not cut in date order. Nothing shows EODHD cuts its answers. Each window's raw row count is now recorded.
  - **Nits:**
    - V2R-7 and V2F-5 to V2F-8 became the conventions in §3.
    - V2R-8 became a recorded count: the trades within 1e-5 of either line, 0 on the run.
    - V2R-9 rewrote two test rows so they assert what their titles say.
    - Under V2R-10, the stopped trades' loss over planned risk now prints positive, and reading 4 takes its line from `LINES.tame`.
  - **Recount.** The refuter recounted the fixed dry run independently. It matched, apart from 8 trades whose report came after the close, whose hold session moved by design under V2R-5.
  - **What this review was not.** The reviewer and the refuter worked in parallel, as the prompt set them, and each attacked the code on its own. Neither was asked to refute the other's findings one by one. So this review has no CONFIRMED/REFUTED split of the kind `docs/BUILD_RULES.md` describes for a branch of this size. Every finding was fixed or frozen as a convention, apart from two notes inside V2R-10 that called for no change:
    - a report the calendar cannot place reads as outside the hold, which cannot happen on 2026 dates;
    - "exact" means exact against the evaluator's 4-decimal SMA20 and ATR14.

    The fixed code then went through the planted-bug battery below.
- **Test rows.** `scripts/experiments/base-cards-v0-2-candidates/candidates.test.js` has 57 rows. They include:
  - equality passing for F and failing for A;
  - a skipped trade still followed on paper;
  - no night after the stretch's end.
- **Planted bugs.** 48 were planted, more than the prompt's "about 20".
  - All 48 ran on `92b75a4b`, and 44 were caught.
  - Three of the four survivors showed rows that were missing. `35bedde3` added those rows, and a rerun of the four survivors on `35bedde3` caught those three.
  - Adding test rows cannot let a caught bug through, so 47 of 48 are caught on `35bedde3`, each by its intended row.
  - The one that survived decides A in floating point instead of exact decimal. It is equivalent: A compares two plain numbers through their shortest round-trip decimals, which orders them as floats do.
- **The probes.** Both passed on SPY: the daily series reaches 110 sessions before the first night, and the 5-minute bar ending 10:00 on 5 Jan is there.
- **The run's own checks.** No trade is still running, and the latest sale is 12 Jun. Every one of the 377 baseline entries was followed, and F skips exactly the 72 trades of the closest stop band.
- **The suite,** on `120e54e5` (`35bedde3` with `main` `f0dd1f70` merged). It was run in WSL with TZ=UTC and 8 workers.
  - 1,776 test files passed and 16 were skipped.
  - 43,281 tests passed, 0 failed and 229 were skipped. All 57 rows of `candidates.test.js` passed.
  - `lint:gate` exited 0.
- **The build.** `vite build` on `120e54e5` exited 0, as `docs/BUILD_RULES.md` asks of a branch this size.
- **Symbol scan.** This report, its index row and the PR text were scanned for every stock on today's list before commit. The only stocks named are the three the prompt's §6 names.

## 11. Cost

- **Requests made:** 143 daily, 122 five-minute and 24 calendar. Each count includes its probe, and all are under their caps of 160, 150 and 30.
  - The five failed requests count as made: four 5-minute and one calendar.
- **Models and search:** none, so $0.

## 12. Files

- **Scripts:** `scripts/experiments/base-cards-v0-2-candidates/`.
  - `stretch.mjs`, `entry.mjs`, `calendar.mjs`, `counting.mjs`, `render.mjs`, `dry.mjs`, `run.mjs`, `check6.mjs` and `candidates.test.js`.
  - The first measurement's and the replay's code is imported and never edited.
- **The run's output, local and git-ignored:** `scripts/output/base-cards-v0-2-candidates/run-20261205/`.
  - It holds `counts.json`, `trades.json`, `REPORT_TABLES.md`, the request logs, and the founder's readable file, `V0_2_CANDIDATES_FOR_THE_FOUNDER.md`. That file has one page per group and twelve trades per card, and may name stocks.
  - The battery is in `battery/`, and §5's check in `check6/`.
