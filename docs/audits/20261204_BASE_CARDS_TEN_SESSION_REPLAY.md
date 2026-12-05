# The two base cards, followed for ten sessions: what the trades did

**Date:** 4 Dec 2026 · **Branch:** `claude/base-cards-ten-session-replay`, cut from `main` at `01825bcc` · **Code that produced the counts:** `bd99fc12` · **Prompt:** Fable, 4 Dec 2026 · **Cards:** `docs/design/20261203_PULLBACK_AND_RESUME_BASE_CARDS_V0_1.md`, the same cards as the first measurement (`docs/audits/20261203_BASE_CARDS_FIRST_MEASUREMENT.md`)
**Status:** RESULTS. No product code changed: no file under `api/` or `src/`, no flag, rule or fenced file. This report gives counts only. No real book's holdings, no account id and no book id appear in it.

**Read these first:**
- **Everything that decides a number was committed before the first EODHD request, and nothing changed after the run.**
  - `eab102e4` committed the follower, the counting and the five readings.
  - `a1e99776` committed the reviewer's seven fixes.
  - `bd99fc12` committed the refuter's one further fix.
  - The run used `bd99fc12`, with a clean tree.
- **No real Diversifier book-night trade has finished.** The rule is "a trade whose ten sessions are not complete at L is still running". All 8 real book-night trades are still running, and so are 65 of the 80 trades from nights with stored levels. They are counted apart and are in no average. The first draft graded stopped trades before their ten sessions were up. The review caught that as R-1, and it was fixed before any request (see §10).
- **The run window (rule 7).**
  - A first check passed at 5:07 pm Central and was not acted on. A look at the running processes showed that the observation-first round 2 experiment had started its stage 2 at 5:07:46 pm, seconds after its own waiter exited. That stage made Exa and model calls.
  - A second check then waited until no other experiment's process had run for three minutes in a row, and no experiment held a lock. That covered round 2's stage 2 and the desk-choice fixtures' run, which made model calls only and had finished by 5:21 pm.
  - The run started at 5:29 pm Central and took 18 minutes.
- **No production read.** This run reused the first measurement's saved production read and its stage-1 nights, checked by sha256 (§6).

---

## 1. What the replay found, in plain terms

**In plain terms.** Code took every plan the two cards would have made over the first measurement's 119 nights and bought the ones that still offered at least 1 to 1 at 10:00 the next morning. It sold each the morning after a close below the stop. Otherwise it valued each at the close of the book's own deadline, ten sessions after the entry session. Each result is the gain or loss per dollar the plan put at risk. No desk chose anything, and no cost was taken off.

- **Trend Follower: 54 plans became trades, and 44 had finished by 4 Dec.**
  - 36.4% of the finished trades gained (16 of 44).
  - The average result was −0.91 per dollar at risk, plausibly between −2.62 and +0.47. The median was −0.94.
  - 10 trades are still running.
- **Diversifier, on an all-cash start: 170 plans became trades, and 158 had finished.**
  - 43.0% gained (68 of 158).
  - The average was −0.10, plausibly between −0.72 and +0.49. The median was −0.47.
  - 12 trades are still running.
  - On its real book-nights, 8 plans became trades and 0 have finished: all 8 are still running.
- **The field, every valid pullback and not a card: 491 trades, 426 finished.**
  - 38.5% gained.
  - The average was −0.29, plausibly between −0.66 and +0.05.
- **Most trades sold by the stop lost more than the plan allowed:**
  - the Trend Follower, 21 of 28 (75.0%);
  - the Diversifier, 68 of 84 (81.0%);
  - the field, 171 of 237 (72.2%).
- **The two other ways of selling changed little.** Selling everything at the target, or half at the halfway mark, stayed within 0.071 of the card's average with one exception: the Diversifier's target sale averaged 0.104 lower.
- **Trades bought while the stock was not above its 20-day average did worse.**
  - The Diversifier: −0.44 across 52 trades, against +0.06 across 106.
  - The field: −0.95 across 156, against +0.09 across 270.
  - The Trend Follower had 12 such trades, too few to tell.
- **One trade per stock lowers the field's average and the Diversifier's, and raises the Trend Follower's.** The field's falls to −0.60, with a range wholly below zero (−1.14 to −0.11), over 216 finished trades. The Diversifier's falls to −0.40. The Trend Follower's rises from −0.91 to −0.24. Both cards' ranges still include zero.
- **A few trades with a very close stop set the extremes.** 33 of the field's 426 finished trades ended beyond five times their planned risk: 13 below −5 and 20 above +5. 25 of the 33 had a stop less than half the signal day's average range from the fill. The worst lost 40.72 times its planned risk, and its stop sat 0.03% below the fill. This was counted from the saved trades after the run; it is not a reading.

## 2. The inputs

**In plain terms.** The plans are the first measurement's, unchanged. The prices are fresh EODHD bars, fetched once tonight. Every request succeeded.

- **The nights.** The first measurement's 119 nights, 15 June to 2 December 2026, from its stage-1 file. Stored setup levels exist on 12 of them (16 November on). On the other 107, the levels are rebuilt from the saved signal facts. The rebuilt facts were checked against tonight's bars: 411 of 411 trades on rebuilt levels give the same facts.
- **L, the last completed session: 4 December 2026,** by the market calendar at the run.
- **The bar plan: 129 symbols.** These are SPY, the 11 sector funds and the 117 stocks with at least one plan at 1 to 1 or better at the close.
  - **Daily:** 129 requests, 129 series, none failed (cap 160). Every series includes L's row.
  - **5-minute:** 129 requests, one per symbol, 129 series, none failed or empty (cap 150). The first measurement's fetcher was called unchanged.
  - **The 5-minute probe on SPY** returned bars from 9:30 am Eastern on 15 June. The first bar needed ends at 10:00 am on 16 June.
  - One attempt per request; nothing was retried.
- **L's own 10:00 bar was not yet published.** At 5:29 pm Central, 0 of the 129 symbols had L's 9:55 bar. The first measurement saw the same on 3 December. It touches one price: the settlement sale of one deadline trade from the 17 November night, whose sale falls on L. That sale shows the official open, labelled. Its result is taken at the due close, so no result, average or reading uses that price.
- **The wiring proof.** The first measurement priced 1,339 name-nights at the first window, and this run checked each one again.
  - **1,278 give the same class and the same price.** In all 1,339 the class at the close is the same. No name-night priced in both runs gives a different price.
  - **61 differ, for three reasons:**
    - 19 are plans under 1 to 1 at the close, which can never be trades. Their stocks never had a plan at 1 to 1 or better, so they were not in this run's bar plan. With no daily series, the split check reads "basis unknown".
    - 23 come from one stock whose 5-minute fetch failed in the first measurement and succeeded tonight.
    - 19 come from the 2 December night. Its 10:00 bar on 3 December was not yet published when the first measurement fetched.
  - **What the newly priced ones did.** 42 name-nights were priced tonight but not before. 18 of them were at 1 to 1 or better at the close: 14 became trades and 4 fell out at 10:00.
  - That is why these trade counts sit slightly above the first measurement's "still at 10:00" counts: 170 against 168 for the Diversifier on an all-cash start, and 8 against 7 on its real book-nights. The Trend Follower's 54 is unchanged.

## 3. The rules as built

**In plain terms.** A plan becomes a trade only when it offered at least 1 to 1 at the close and still did at 10:00 the next morning. From then on, code holds it with no judgement. It sells the morning after any close below the stop. Otherwise it values the trade at the close of the session the book itself names as the deadline. The halfway mark and the target are only noted.

| Step | As built | Where |
|---|---|---|
| A trade | Levels measurable, the plan qualifying at the close (P = C) and at the first window (P = the raw close of the 5-minute bar ending 10:00 am Eastern on the next session), each by S < P < T and reward ≥ risk, equality qualifying. A missing bar, a failed fetch, a changed price basis or a basis that could not be checked is counted apart and is never a trade. | `trades.mjs` `entryClassOf`; the classes from `base-cards-first-measurement/stage2.mjs checkNight`, called unchanged |
| The levels | S = L − 0.25 × ATR and T = the prior 20-session high, from the signal's own facts, frozen. Compared in exact decimal. | `base-cards-first-measurement/cards.mjs levelsOf`, called unchanged |
| Prices | Raw only. The daily rows go through `mapDailyRows`, and only its raw fields are read: `rawClose`, `open`, `high`. Its `close` prefers the adjusted close, and a dividend after the night would move earlier adjusted closes down and fire stops that never happened. | `follow.mjs rawDailyOf`; `api/_utils/marketDataCache.js:317–347` |
| Entry | At the first-window price. Session 1 is the entry session. Planned risk = fill − S a share. | `follow.mjs followTrade` |
| Stop | A close strictly below S on any session from session 1 on, compared exactly; the sale at the next session's first window. A close exactly at S does not stop. | `follow.mjs` |
| Deadline | See "The book's deadline" below. | |
| Halfway mark | fill + (T − fill) ÷ 2, exactly. The first close at or above it is recorded as "review". Nothing is sold. | `follow.mjs halfwayOf` |
| Target | The first close at or above T is recorded. A touch during the day (the raw high) is recorded apart. Nothing is sold. | `follow.mjs` |
| A missing exit price | The sale session's official open stands in, labelled, and is counted apart. | `follow.mjs saleAt` |
| A split inside the holding | Not graded. A split check that cannot be run is also not graded, counted apart. The check is the first measurement's (`prices.mjs priceBasisChanged`), run on every held session after the entry and on each sale session. | `follow.mjs` |
| Still running | The due session is after L, whatever happened on the way: "a trade whose ten sessions are not complete at L". A close below S seen by L is counted beside it and enters no average. Grading only the stopped ones would count the last nights' losers and not their winners. | `follow.mjs` (review R-1) |
| The result | (exit − fill) ÷ (fill − S): the gain or loss per dollar originally at risk. | `follow.mjs` |
| Trading cost | None. See "Trading cost" below. | |

### The book's deadline

**In plain terms.** The book holds an idea for the session it is bought on and the ten sessions after it. It judges the idea at the eleventh session's close. If that close is below the stop, the deadline still wins: there is one sale, not two.

- `api/_utils/practiceField/windows.js:231–245` (`ideaSchedule`). The entry session is session 0 of the idea's clock. The due session is the entry session plus the slot's length in trading sessions (`sessionAfter`, `:48`). `slotSessions('short')` is `HORIZON_WINDOW_SESSIONS.swing`, which is 10 (`:58`). The liquidation session is the session after the due one, where the settlement sale fills (Amendment E17).
- `api/_utils/practiceField/settlement.js:20–27` and `close.js:793–794`. The idea's result is measured at the due session's close: each holding at that close's mark.
- `settlement.js:10–13` (E7). On the due session, a close below the line is recorded and no separate exit is queued. The due date wins, and the one sale is the settlement sale.

So, in this prompt's numbering, where session 1 is the entry session, the deadline is session 11's close. The settlement sale's own price (the liquidation session's first window) is recorded beside the result in its own table; it is not the result. The follower imports `sessionAfter` and `slotSessions` from the book and does not restate them.

### Trading cost

**In plain terms.** No cost is taken off any trade. The book's cost depends on a company's size, and the replay does not have that.

The book's cost tier comes from the snapshot's market cap (`api/_utils/practiceField/fills.js:16–19`, `resolvedCostTier` at `:71`). A stock with no market cap is refused as `cost_tier_unknown`, never given the widest tier. Neither the stored signal facts nor the EODHD bars carry a market cap, so the book's cost cannot be applied unchanged. Under the prompt's rule, "else none", every result here is before cost.

### Size (not built)

**In plain terms.** Size is worked out on paper only, so the report can say how many shares each trade would have held. It changes no result.

Shares = the smaller of floor(670 ÷ (fill − S)) and floor(cap ÷ fill). The cap is 20,000 for one place and 6,667 for three places. The floor is exact, and a tie goes to the risk limit. For each trade the report keeps the shares, which limit set the size, and the dollars truly at risk (shares × (fill − S)). The trim twin uses the one-place size.

### The twins

**In plain terms.** Two other ways of selling are run on the same trades, beside the card. Neither changes the card's numbers.

- **Target twin.** Sells everything at the first window after the first close at or above T, if that close comes before any stop. Otherwise it does what the card did.
- **Trim twin.** Sells half the shares (rounded down, at the one-place size) at the first window after the first close at or above the halfway mark, if that close comes before any stop. The rest follows the card. A trade sized at one share cannot be trimmed, and is counted as untrimmed.
- On the due session the deadline wins for both twins, as it does for the card (E7). A twin's sale price that cannot be checked for a split is not graded, and is counted apart.

### One trade per stock

**In plain terms.** If a stock qualifies again while an earlier trade in it is still open, the second plan is dropped from this count. Trades are taken in date order, then by symbol.

A trade is held until its sale session: the stop's sale, or the deadline's settlement sale. A trade still running at L blocks the stock until the end. Each book is counted on its own.

### The resample range

**In plain terms.** The range beside each average shows how far the average could move if the same trades had come in a different mix. It is not a forecast.

10,000 draws with replacement, with a fixed seed (20261204, through fmix32). The range is the 5th to the 95th percentile of the draws' averages. Under 20 finished trades, the cell says "too few to tell" and gives no range.

## 4. The tables

**In plain terms.** Each table gives a card, or the field, on three lines:
- the nights with stored levels;
- the nights with rebuilt levels;
- both together.

The readings use the "together" line. A cell with fewer than 20 finished trades says "too few to tell" instead of an average. All results are before cost.

### 4.1 The plans and the trades

**In plain terms.** Most plans never became trades. About half fell short of 1 to 1 at the close, and some more fell out at 10:00 the next morning:
- the field: 491 trades from 1,499 plans;
- the Trend Follower: 54 from 271;
- the Diversifier: 170 from 539, and 8 from 40 on its real book-nights.

Every plan at 1 to 1 or better at the close had a first-window price.

| Group | Levels | Plans | Not measurable | Under 1 to 1 at the close | No first-window price | Fell out at the first window | Trades |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 48 | 4 | 26 | 0 | 6 | 12 |
| Trend Follower | rebuilt levels | 223 | 25 | 142 | 0 | 14 | 42 |
| Trend Follower | together | 271 | 29 | 168 | 0 | 20 | 54 |
| Diversifier, all-cash start | stored levels | 56 | 4 | 25 | 0 | 8 | 19 |
| Diversifier, all-cash start | rebuilt levels | 483 | 36 | 244 | 0 | 52 | 151 |
| Diversifier, all-cash start | together | 539 | 40 | 269 | 0 | 60 | 170 |
| Diversifier, real book-nights | stored levels | 40 | 3 | 23 | 0 | 6 | 8 |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | 0 | 0 | 0 | 0 |
| Diversifier, real book-nights | together | 40 | 3 | 23 | 0 | 6 | 8 |
| The field | stored levels | 268 | 7 | 155 | 0 | 26 | 80 |
| The field | rebuilt levels | 1231 | 55 | 593 | 0 | 172 | 411 |
| The field | together | 1499 | 62 | 748 | 0 | 198 | 491 |

### 4.2 The trades

**In plain terms.** 426 of the field's 491 trades had finished by L. The 65 still running all come from the nights with stored levels, 16 November on, and every real book-night trade is among them. 15 of the 65 had already closed below the stop by L. Like every running trade, they are in no average. No trade went ungraded. No stop sale and no twin's sale needed the open in place of a missing price.

**Followed, finished, still running, not graded**

| Group | Levels | Followed | Finished | Still running | Of those, closed below S by L (in no average) | Not graded | Not graded, why | Exit price missing (open used) | Twin sale price missing (open used: trim / target) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 12 | 2 | 10 | 3 | 0 | – | 0 | 0 / 0 |
| Trend Follower | rebuilt levels | 42 | 42 | 0 | 0 | 0 | – | 0 | 0 / 0 |
| Trend Follower | together | 54 | 44 | 10 | 3 | 0 | – | 0 | 0 / 0 |
| Diversifier, all-cash start | stored levels | 19 | 7 | 12 | 4 | 0 | – | 0 | 0 / 0 |
| Diversifier, all-cash start | rebuilt levels | 151 | 151 | 0 | 0 | 0 | – | 0 | 0 / 0 |
| Diversifier, all-cash start | together | 170 | 158 | 12 | 4 | 0 | – | 0 | 0 / 0 |
| Diversifier, real book-nights | stored levels | 8 | 0 | 8 | 1 | 0 | – | 0 | 0 / 0 |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | 0 | 0 | 0 | – | 0 | 0 / 0 |
| Diversifier, real book-nights | together | 8 | 0 | 8 | 1 | 0 | – | 0 | 0 / 0 |
| The field | stored levels | 80 | 15 | 65 | 15 | 0 | – | 0 | 0 / 0 |
| The field | rebuilt levels | 411 | 411 | 0 | 0 | 0 | – | 0 | 0 / 0 |
| The field | together | 491 | 426 | 65 | 15 | 0 | – | 0 | 0 / 0 |

### 4.3 How they ended

**In plain terms.** A little over half the finished trades ended by the stop:
- the Trend Follower, 28 of 44;
- the Diversifier, 84 of 158;
- the field, 237 of 426.

The rest were valued at the deadline. In 10 of the field's 189 deadline trades, the deadline close was itself below the stop, and the deadline won (E7).

**The card, and each twin by its own sale (finished trades)**

| Group | Levels | Finished | By the stop | At the deadline | Deadline close below S (E7) | Trim twin trimmed | Target-sale twin sold at target | Twin not graded (trim / target) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | 2 | 0 | 0 | 0 | 0 | 0 / 0 |
| Trend Follower | rebuilt levels | 42 | 26 | 16 | 0 | 21 | 11 | 0 / 0 |
| Trend Follower | together | 44 | 28 | 16 | 0 | 21 | 11 | 0 / 0 |
| Diversifier, all-cash start | stored levels | 7 | 4 | 3 | 0 | 3 | 1 | 0 / 0 |
| Diversifier, all-cash start | rebuilt levels | 151 | 80 | 71 | 3 | 55 | 33 | 0 / 0 |
| Diversifier, all-cash start | together | 158 | 84 | 74 | 3 | 58 | 34 | 0 / 0 |
| Diversifier, real book-nights | stored levels | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 |
| Diversifier, real book-nights | together | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 |
| The field | stored levels | 15 | 9 | 6 | 0 | 7 | 1 | 0 / 0 |
| The field | rebuilt levels | 411 | 228 | 183 | 10 | 162 | 79 | 0 / 0 |
| The field | together | 426 | 237 | 189 | 10 | 169 | 80 | 0 / 0 |

### 4.4 The result per dollar at risk

**In plain terms.** The typical trade lost: the median is below zero for both cards and the field. For the Diversifier and the field, the average sits nearer zero than the median, because a few large gains pull it up. Every range includes zero.

The second table grades the deadline trades only, at the next morning's settlement sale. It cannot be set against the first table, which includes the trades sold by the stop.

**Finished trades**

| Group | Levels | Finished | Share that gained | Median | Average | 90% range of the average | Best | Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | 0.0% | −1.63 | too few to tell | too few to tell | −0.52 | −2.75 |
| Trend Follower | rebuilt levels | 42 | 38.1% | −0.94 | −0.87 | −2.62 to +0.54 | +13.24 | −37.06 |
| Trend Follower | together | 44 | 36.4% | −0.94 | −0.91 | −2.62 to +0.47 | +13.24 | −37.06 |
| Diversifier, all-cash start | stored levels | 7 | 57.1% | +0.37 | too few to tell | too few to tell | +3.27 | −2.75 |
| Diversifier, all-cash start | rebuilt levels | 151 | 42.4% | −0.49 | −0.12 | −0.76 to +0.48 | +22.90 | −37.06 |
| Diversifier, all-cash start | together | 158 | 43.0% | −0.47 | −0.10 | −0.72 to +0.49 | +22.90 | −37.06 |
| Diversifier, real book-nights | stored levels | 0 | – | – | too few to tell | too few to tell | – | – |
| Diversifier, real book-nights | rebuilt levels | 0 | – | – | too few to tell | too few to tell | – | – |
| Diversifier, real book-nights | together | 0 | – | – | too few to tell | too few to tell | – | – |
| The field | stored levels | 15 | 46.7% | −0.48 | too few to tell | too few to tell | +6.39 | −2.75 |
| The field | rebuilt levels | 411 | 38.2% | −0.75 | −0.32 | −0.70 to +0.03 | +22.90 | −40.72 |
| The field | together | 426 | 38.5% | −0.73 | −0.29 | −0.66 to +0.05 | +22.90 | −40.72 |

**Beside it: the deadline trades graded at the settlement sale's fill (the liquidation session's first window, E17) instead of the due close**

| Group | Levels | Deadline trades | With a sale price by L | Where the price came from | Median | Average |
| --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 0 | 0 | – | – | too few to tell |
| Trend Follower | rebuilt levels | 16 | 16 | first_window 16 | +1.80 | too few to tell |
| Trend Follower | together | 16 | 16 | first_window 16 | +1.80 | too few to tell |
| Diversifier, all-cash start | stored levels | 3 | 1 | after_L 2, official_open 1 | +3.45 | too few to tell |
| Diversifier, all-cash start | rebuilt levels | 71 | 71 | first_window 71 | +1.28 | +2.30 |
| Diversifier, all-cash start | together | 74 | 72 | after_L 2, first_window 71, official_open 1 | +1.32 | +2.32 |
| Diversifier, real book-nights | stored levels | 0 | 0 | – | – | too few to tell |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | – | – | too few to tell |
| Diversifier, real book-nights | together | 0 | 0 | – | – | too few to tell |
| The field | stored levels | 6 | 1 | after_L 5, official_open 1 | +3.45 | too few to tell |
| The field | rebuilt levels | 183 | 183 | first_window 183 | +1.28 | +2.11 |
| The field | together | 189 | 184 | after_L 5, first_window 183, official_open 1 | +1.28 | +2.12 |

### 4.5 Against the market

**In plain terms.** Each trade is set against its sector fund and SPY over the same two moments, the fill and the exit.
- The typical trade lagged both by under one percentage point: medians from −0.29 to −0.82 points for the cards and the field.
- The averages are within 0.4 points of zero.
- Every finished trade had both benchmark returns.

**The trade's percent return minus its benchmark's, over the same two moments (percentage points)**

| Group | Levels | vs sector fund: trades | median | average | vs SPY: trades | median | average | No sector fund | Without a fund return (no fund, no price or a split) | Without a SPY return |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | −1.55 pts | too few to tell | 2 | −0.59 pts | too few to tell | 0 | 0 | 0 |
| Trend Follower | rebuilt levels | 42 | −0.14 pts | +0.02 pts | 42 | −0.46 pts | −0.25 pts | 0 | 0 | 0 |
| Trend Follower | together | 44 | −0.29 pts | −0.05 pts | 44 | −0.46 pts | −0.27 pts | 0 | 0 | 0 |
| Diversifier, all-cash start | stored levels | 7 | +1.13 pts | too few to tell | 7 | +2.69 pts | too few to tell | 0 | 0 | 0 |
| Diversifier, all-cash start | rebuilt levels | 151 | −0.61 pts | +0.02 pts | 151 | −0.95 pts | +0.28 pts | 0 | 0 | 0 |
| Diversifier, all-cash start | together | 158 | −0.56 pts | +0.01 pts | 158 | −0.74 pts | +0.37 pts | 0 | 0 | 0 |
| Diversifier, real book-nights | stored levels | 0 | – | too few to tell | 0 | – | too few to tell | 0 | 0 | 0 |
| Diversifier, real book-nights | rebuilt levels | 0 | – | too few to tell | 0 | – | too few to tell | 0 | 0 | 0 |
| Diversifier, real book-nights | together | 0 | – | too few to tell | 0 | – | too few to tell | 0 | 0 | 0 |
| The field | stored levels | 15 | +0.15 pts | too few to tell | 15 | +1.37 pts | too few to tell | 0 | 0 | 0 |
| The field | rebuilt levels | 411 | −0.47 pts | +0.06 pts | 411 | −0.97 pts | +0.00 pts | 0 | 0 | 0 |
| The field | together | 426 | −0.44 pts | +0.05 pts | 426 | −0.82 pts | +0.08 pts | 0 | 0 | 0 |

### 4.6 Losses against the plan (A5)

**In plain terms.** Most trades sold by the stop lost more than the plan allowed. The stop sells the morning after a close below S, and by then the price is usually already past S. The median stopped trade lost about 1.5 times its planned risk. The worst lost 40.72 times, on a trade whose stop sat 0.03% below its fill.

**Trades ended by the stop**

| Group | Levels | Stopped | Median | Worst | Lost more than the planned risk | Share |
| --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | −1.63 | −2.75 | 1 | 50.0% |
| Trend Follower | rebuilt levels | 26 | −1.41 | −37.06 | 20 | 76.9% |
| Trend Follower | together | 28 | −1.41 | −37.06 | 21 | 75.0% |
| Diversifier, all-cash start | stored levels | 4 | −2.19 | −2.75 | 3 | 75.0% |
| Diversifier, all-cash start | rebuilt levels | 80 | −1.59 | −37.06 | 65 | 81.3% |
| Diversifier, all-cash start | together | 84 | −1.62 | −37.06 | 68 | 81.0% |
| Diversifier, real book-nights | stored levels | 0 | – | – | 0 | – |
| Diversifier, real book-nights | rebuilt levels | 0 | – | – | 0 | – |
| Diversifier, real book-nights | together | 0 | – | – | 0 | – |
| The field | stored levels | 9 | −1.50 | −2.75 | 5 | 55.6% |
| The field | rebuilt levels | 228 | −1.45 | −40.72 | 166 | 72.8% |
| The field | together | 237 | −1.46 | −40.72 | 171 | 72.2% |

### 4.7 On the way

**In plain terms.** About 4 in 10 finished trades closed at or above the halfway mark while held, a median of 3 to 4 sessions in. About 1 in 5 closed at or above the target. 43 of the field's trades touched the target during a session without ever closing there. None of this sold anything.

**Finished trades, closes while held**

| Group | Levels | Finished | Reached halfway (share) | Median session of halfway | Closed at or above T | Touched T in the day | Touched without a close | Best close, median | Worst close, median | Best close, highest | Worst close, lowest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | 0 (0.0%) | – | 0 (0.0%) | 0 | 0 | −0.70 | −2.50 | −0.68 | −2.62 |
| Trend Follower | rebuilt levels | 42 | 21 (50.0%) | 3 | 11 (26.2%) | 12 | 1 | +0.75 | −1.27 | +14.18 | −24.00 |
| Trend Follower | together | 44 | 21 (47.7%) | 3 | 11 (25.0%) | 12 | 1 | +0.55 | −1.30 | +14.18 | −24.00 |
| Diversifier, all-cash start | stored levels | 7 | 3 (42.9%) | 5 | 1 (14.3%) | 2 | 1 | +0.59 | −1.12 | +4.13 | −2.62 |
| Diversifier, all-cash start | rebuilt levels | 151 | 55 (36.4%) | 4 | 33 (21.9%) | 42 | 9 | +0.51 | −1.05 | +22.90 | −24.00 |
| Diversifier, all-cash start | together | 158 | 58 (36.7%) | 4 | 34 (21.5%) | 44 | 10 | +0.52 | −1.06 | +22.90 | −24.00 |
| Diversifier, real book-nights | stored levels | 0 | 0 (–) | – | 0 (–) | 0 | 0 | – | – | – | – |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 (–) | – | 0 (–) | 0 | 0 | – | – | – | – |
| Diversifier, real book-nights | together | 0 | 0 (–) | – | 0 (–) | 0 | 0 | – | – | – | – |
| The field | stored levels | 15 | 7 (46.7%) | 5 | 1 (6.7%) | 2 | 1 | +0.59 | −1.12 | +6.44 | −2.83 |
| The field | rebuilt levels | 411 | 163 (39.7%) | 4 | 81 (19.7%) | 123 | 42 | +0.81 | −1.09 | +81.45 | −62.78 |
| The field | together | 426 | 170 (39.9%) | 4 | 82 (19.2%) | 125 | 43 | +0.81 | −1.09 | +81.45 | −62.78 |

### 4.8 The twins (paper only)

**In plain terms.** The same finished trades were followed with two other ways of selling. Neither changed the card's averages by much: every gap is 0.071 or less, except the Diversifier's target sale, which averaged 0.104 lower. Neither twin is the card.

**The target sale, beside the card on the same finished trades**

| Group | Levels | Paired trades | Sold at target | Twin median | Card median | Twin average | Card average | Average of (twin − card) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | 0 | −1.63 | −1.63 | too few to tell | too few to tell | too few to tell |
| Trend Follower | rebuilt levels | 42 | 11 | −0.94 | −0.94 | −0.92 | −0.87 | −0.05 |
| Trend Follower | together | 44 | 11 | −0.94 | −0.94 | −0.95 | −0.91 | −0.05 |
| Diversifier, all-cash start | stored levels | 7 | 1 | +0.37 | +0.37 | too few to tell | too few to tell | too few to tell |
| Diversifier, all-cash start | rebuilt levels | 151 | 33 | −0.49 | −0.49 | −0.23 | −0.12 | −0.11 |
| Diversifier, all-cash start | together | 158 | 34 | −0.47 | −0.47 | −0.21 | −0.10 | −0.10 |
| Diversifier, real book-nights | stored levels | 0 | 0 | – | – | too few to tell | too few to tell | too few to tell |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | – | – | too few to tell | too few to tell | too few to tell |
| Diversifier, real book-nights | together | 0 | 0 | – | – | too few to tell | too few to tell | too few to tell |
| The field | stored levels | 15 | 1 | −0.48 | −0.48 | too few to tell | too few to tell | too few to tell |
| The field | rebuilt levels | 411 | 79 | −0.67 | −0.75 | −0.35 | −0.32 | −0.02 |
| The field | together | 426 | 80 | −0.65 | −0.73 | −0.31 | −0.29 | −0.02 |

**The trim, beside the card on the same finished trades**

| Group | Levels | Paired trades | Trimmed | Twin median | Card median | Twin average | Card average | Average of (twin − card) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | 0 | −1.63 | −1.63 | too few to tell | too few to tell | too few to tell |
| Trend Follower | rebuilt levels | 42 | 21 | −0.30 | −0.94 | −0.85 | −0.87 | +0.02 |
| Trend Follower | together | 44 | 21 | −0.53 | −0.94 | −0.88 | −0.91 | +0.02 |
| Diversifier, all-cash start | stored levels | 7 | 3 | +0.37 | +0.37 | too few to tell | too few to tell | too few to tell |
| Diversifier, all-cash start | rebuilt levels | 151 | 55 | −0.37 | −0.49 | −0.20 | −0.12 | −0.07 |
| Diversifier, all-cash start | together | 158 | 58 | −0.33 | −0.47 | −0.17 | −0.10 | −0.07 |
| Diversifier, real book-nights | stored levels | 0 | 0 | – | – | too few to tell | too few to tell | too few to tell |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | – | – | too few to tell | too few to tell | too few to tell |
| Diversifier, real book-nights | together | 0 | 0 | – | – | too few to tell | too few to tell | too few to tell |
| The field | stored levels | 15 | 7 | +0.37 | −0.48 | too few to tell | too few to tell | too few to tell |
| The field | rebuilt levels | 411 | 162 | −0.48 | −0.75 | −0.32 | −0.32 | +0.00 |
| The field | together | 426 | 169 | −0.48 | −0.73 | −0.29 | −0.29 | +0.01 |

### 4.9 Size, as arithmetic only (A4): not built

**In plain terms.** This is worked on paper only. With one place, at most $20,000 in a trade, most trades were held to that limit before the $670 risk limit. The median trade truly risked $450. With three places, at most $6,667 a trade, all but 3 trades were held to the money limit. The median risked $149.

**One place: $670 at risk a trade, at most $20,000 in one trade, on a $100,000 book (not built)**

| Group | Levels | Trades sized | Sized by the risk | Sized by the cap | Zero shares | Median dollars truly at risk |
| --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 12 | 0 | 12 | 0 | $345 |
| Trend Follower | rebuilt levels | 42 | 7 | 35 | 0 | $424 |
| Trend Follower | together | 54 | 7 | 47 | 0 | $406 |
| Diversifier, all-cash start | stored levels | 19 | 2 | 17 | 0 | $329 |
| Diversifier, all-cash start | rebuilt levels | 151 | 36 | 115 | 0 | $455 |
| Diversifier, all-cash start | together | 170 | 38 | 132 | 0 | $431 |
| Diversifier, real book-nights | stored levels | 8 | 2 | 6 | 0 | $423 |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | 0 | 0 | – |
| Diversifier, real book-nights | together | 8 | 2 | 6 | 0 | $423 |
| The field | stored levels | 80 | 15 | 65 | 0 | $392 |
| The field | rebuilt levels | 411 | 94 | 317 | 0 | $464 |
| The field | together | 491 | 109 | 382 | 0 | $450 |

**Three places: $670 at risk a trade, at most $6,667 in one trade, on a $100,000 book (not built)**

| Group | Levels | Trades sized | Sized by the risk | Sized by the cap | Zero shares | Median dollars truly at risk |
| --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 12 | 0 | 12 | 0 | $114 |
| Trend Follower | rebuilt levels | 42 | 0 | 42 | 0 | $141 |
| Trend Follower | together | 54 | 0 | 54 | 0 | $134 |
| Diversifier, all-cash start | stored levels | 19 | 0 | 19 | 0 | $108 |
| Diversifier, all-cash start | rebuilt levels | 151 | 0 | 151 | 0 | $151 |
| Diversifier, all-cash start | together | 170 | 0 | 170 | 0 | $144 |
| Diversifier, real book-nights | stored levels | 8 | 0 | 8 | 0 | $139 |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | 0 | 0 | – |
| Diversifier, real book-nights | together | 8 | 0 | 8 | 0 | $139 |
| The field | stored levels | 80 | 0 | 80 | 0 | $128 |
| The field | rebuilt levels | 411 | 3 | 408 | 0 | $153 |
| The field | together | 491 | 3 | 488 | 0 | $149 |

### 4.10 One trade per stock

**In plain terms.** Here a stock already held by a group is not bought again until it is sold.
- That leaves 252 of the field's 491 trades. 216 of them have finished.
- For the field and the Diversifier the average falls: the field's to −0.60, with a range wholly below zero (−1.14 to −0.11), and the Diversifier's to −0.40. For them, the dropped repeat trades did better than the ones kept.
- For the Trend Follower the average rises, from −0.91 to −0.24. Its dropped repeat trades did worse than the ones kept.
- Both cards' ranges still include zero.

**The same counts when a stock already held by that group is not entered again until it is sold**

| Group | Levels | Followed | Finished | Still running | Of those, closed below S by L | Not graded | By the stop | At the deadline | Share that gained | Median | Average | 90% range | Stopped, lost more than planned | Trim twin average | Target twin average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 11 | 2 | 9 | 2 | 0 | 2 | 0 | 0.0% | −1.63 | too few to tell | too few to tell | 1 of 2 | too few to tell | too few to tell |
| Trend Follower | rebuilt levels | 33 | 33 | 0 | 0 | 0 | 21 | 12 | 36.4% | −0.98 | −0.16 | −0.95 to +0.74 | 16 of 21 | −0.11 | −0.19 |
| Trend Follower | together | 44 | 35 | 9 | 2 | 0 | 23 | 12 | 34.3% | −0.98 | −0.24 | −0.99 to +0.64 | 17 of 23 | −0.20 | −0.27 |
| Diversifier, all-cash start | stored levels | 17 | 7 | 10 | 3 | 0 | 4 | 3 | 57.1% | +0.37 | too few to tell | too few to tell | 3 of 4 | too few to tell | too few to tell |
| Diversifier, all-cash start | rebuilt levels | 95 | 95 | 0 | 0 | 0 | 53 | 42 | 41.1% | −0.49 | −0.46 | −1.41 to +0.43 | 41 of 53 | −0.54 | −0.53 |
| Diversifier, all-cash start | together | 112 | 102 | 10 | 3 | 0 | 57 | 45 | 42.2% | −0.47 | −0.40 | −1.30 to +0.42 | 44 of 57 | −0.48 | −0.47 |
| Diversifier, real book-nights | stored levels | 8 | 0 | 8 | 1 | 0 | 0 | 0 | – | – | too few to tell | too few to tell | 0 of 0 | too few to tell | too few to tell |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | 0 | 0 | 0 | 0 | 0 | – | – | too few to tell | too few to tell | 0 of 0 | too few to tell | too few to tell |
| Diversifier, real book-nights | together | 8 | 0 | 8 | 1 | 0 | 0 | 0 | – | – | too few to tell | too few to tell | 0 of 0 | too few to tell | too few to tell |
| The field | stored levels | 49 | 13 | 36 | 9 | 0 | 9 | 4 | 38.5% | −0.52 | too few to tell | too few to tell | 5 of 9 | too few to tell | too few to tell |
| The field | rebuilt levels | 203 | 203 | 0 | 0 | 0 | 118 | 85 | 36.9% | −0.71 | −0.63 | −1.22 to −0.11 | 83 of 118 | −0.55 | −0.59 |
| The field | together | 252 | 216 | 36 | 9 | 0 | 127 | 89 | 37.0% | −0.71 | −0.60 | −1.14 to −0.11 | 88 of 127 | −0.51 | −0.56 |

### 4.11 A1. The ranking's cost

**In plain terms.** This looks only at nights when more than five names passed a card's gates, and compares the card's top five with the names it left off.
- **The Diversifier, on an all-cash start.** The top five were at 1 to 1 or better at the close slightly more often: 42.9% against 40.8%. Their finished trades did slightly worse: an average of −0.36 against −0.21.
- **The Trend Follower.** The top five were at 1 to 1 or better less often: 22.9% against 28.6%. It had 3 finished trades on each side, too few to tell.

| Card | Levels | All names passing the gates: at least 1 to 1 at the close | The watchlist: the same | Nights with more than five passing | Top five: at least 1 to 1 | Left off: at least 1 to 1 | Top five trades: finished, median, average | Left-off trades: finished, median, average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 51 of 154 (33.1%) | 18 of 44 (40.9%) | 15 | 13 of 36 (36.1%) | 33 of 110 (30.0%) | 0, –, too few to tell | 0, –, too few to tell |
| Trend Follower | rebuilt levels | 61 of 221 (27.6%) | 56 of 198 (28.3%) | 15 | 3 of 34 (8.8%) | 5 of 23 (21.7%) | 3, +0.78, too few to tell | 3, +1.53, too few to tell |
| Trend Follower | together | 112 of 375 (29.9%) | 74 of 242 (30.6%) | 15 | 16 of 70 (22.9%) | 38 of 133 (28.6%) | 3, +0.78, too few to tell | 3, +1.53, too few to tell |
| Diversifier, all-cash start | stored levels | 85 of 222 (38.3%) | 27 of 52 (51.9%) | 78 | 22 of 46 (47.8%) | 58 of 170 (34.1%) | 3, +2.79, too few to tell | 6, +0.69, too few to tell |
| Diversifier, all-cash start | rebuilt levels | 330 of 730 (45.2%) | 203 of 447 (45.4%) | 78 | 132 of 313 (42.2%) | 127 of 283 (44.9%) | 98, −0.53, −0.40 | 83, −0.91, −0.33 |
| Diversifier, all-cash start | together | 415 of 952 (43.6%) | 230 of 499 (46.1%) | 78 | 154 of 359 (42.9%) | 185 of 453 (40.8%) | 101, −0.53, −0.36 | 89, −0.82, −0.21 |

### 4.12 A2. Still above the signal day's 20-session average at entry

**In plain terms.** Trades bought while the stock was not above its 20-day average did worse:
- the Diversifier: an average of −0.44 across 52 trades, against +0.06 across 106;
- the field: −0.95 across 156, against +0.09 across 270.

The Trend Follower had only 12 trades not above the average, too few to tell. No trade lacked the average.

| Group | Levels | Finished | Average unknown | Above: trades, gained, median, average | Not above: trades, gained, median, average |
| --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | 0 | 2, 0.0%, −1.63, too few to tell | 0, –, –, too few to tell |
| Trend Follower | rebuilt levels | 42 | 0 | 30, 43.3%, −0.83, +0.43 | 12, 25.0%, −2.02, too few to tell |
| Trend Follower | together | 44 | 0 | 32, 40.6%, −0.83, +0.30 | 12, 25.0%, −2.02, too few to tell |
| Diversifier, all-cash start | stored levels | 7 | 0 | 6, 50.0%, −0.65, too few to tell | 1, 100.0%, +3.27, too few to tell |
| Diversifier, all-cash start | rebuilt levels | 151 | 0 | 100, 45.0%, −0.26, +0.08 | 51, 37.3%, −1.63, −0.51 |
| Diversifier, all-cash start | together | 158 | 0 | 106, 45.3%, −0.26, +0.06 | 52, 38.5%, −1.57, −0.44 |
| Diversifier, real book-nights | stored levels | 0 | 0 | 0, –, –, too few to tell | 0, –, –, too few to tell |
| Diversifier, real book-nights | rebuilt levels | 0 | 0 | 0, –, –, too few to tell | 0, –, –, too few to tell |
| Diversifier, real book-nights | together | 0 | 0 | 0, –, –, too few to tell | 0, –, –, too few to tell |
| The field | stored levels | 15 | 0 | 9, 33.3%, −0.52, too few to tell | 6, 66.7%, +2.46, too few to tell |
| The field | rebuilt levels | 411 | 0 | 261, 41.4%, −0.50, +0.10 | 150, 32.7%, −1.28, −1.06 |
| The field | together | 426 | 0 | 270, 41.1%, −0.51, +0.09 | 156, 34.0%, −1.25, −0.95 |

### 4.13 A3. The stop's distance in average ranges

**In plain terms.** The closer the stop sat to the fill, the worse the trades did. The distance is measured in the signal day's average daily range. In the field:
- under half a range: −1.06 across 100 trades;
- half a range to one: −0.17 across 160;
- one to two ranges: +0.07 across 158.

| Group | Levels | Finished | under 0.5: trades, median, average | 0.5 to 1: trades, median, average | 1 to 2: trades, median, average | over 2: trades, median, average |
| --- | --- | --- | --- | --- | --- | --- |
| Trend Follower | stored levels | 2 | 1, −2.75, too few to tell | 1, −0.52, too few to tell | 0, –, too few to tell | 0, –, too few to tell |
| Trend Follower | rebuilt levels | 42 | 13, −1.39, too few to tell | 18, −1.02, too few to tell | 10, −0.24, too few to tell | 1, +0.29, too few to tell |
| Trend Follower | together | 44 | 14, −1.88, too few to tell | 19, −0.89, too few to tell | 10, −0.24, too few to tell | 1, +0.29, too few to tell |
| Diversifier, all-cash start | stored levels | 7 | 3, −1.68, too few to tell | 4, +2.85, too few to tell | 0, –, too few to tell | 0, –, too few to tell |
| Diversifier, all-cash start | rebuilt levels | 151 | 40, −1.37, −0.39 | 56, −1.23, −0.43 | 53, +0.10, +0.39 | 2, +0.30, too few to tell |
| Diversifier, all-cash start | together | 158 | 43, −1.39, −0.46 | 60, −1.13, −0.30 | 53, +0.10, +0.39 | 2, +0.30, too few to tell |
| Diversifier, real book-nights | stored levels | 0 | 0, –, too few to tell | 0, –, too few to tell | 0, –, too few to tell | 0, –, too few to tell |
| Diversifier, real book-nights | rebuilt levels | 0 | 0, –, too few to tell | 0, –, too few to tell | 0, –, too few to tell | 0, –, too few to tell |
| Diversifier, real book-nights | together | 0 | 0, –, too few to tell | 0, –, too few to tell | 0, –, too few to tell | 0, –, too few to tell |
| The field | stored levels | 15 | 8, −1.17, too few to tell | 6, +2.85, too few to tell | 1, −0.48, too few to tell | 0, –, too few to tell |
| The field | rebuilt levels | 411 | 92, −1.37, −1.15 | 154, −0.90, −0.23 | 157, −0.29, +0.07 | 8, +0.17, too few to tell |
| The field | together | 426 | 100, −1.37, −1.06 | 160, −0.83, −0.17 | 158, −0.31, +0.07 | 8, +0.17, too few to tell |

## 5. The five readings

**In plain terms.**
- Neither card shows a gain per dollar at risk that its range can tell apart from zero.
- For both cards, most trades sold by the stop lost more than planned.
- The two other ways of selling changed little. The one exception is the Diversifier's target sale, which crossed the 0.10 line by 0.004.
- Trades bought below the 20-day average did worse for the Diversifier and the field. The Trend Follower had too few to tell.

The readings were stated before the run (`eab102e4`). The field is shown for context and is not a card.

| Group | 1. Average above zero, range clear of zero | 2. Over 1 in 3 stopped trades lost more than planned | 3. Target-sale twin differs by over 0.10 | 4. Trim twin differs by over 0.10 | 5. Below-average entries do worse by over 0.20 |
| --- | --- | --- | --- | --- | --- |
| Trend Follower | **not true**: average −0.91, range −2.62 to +0.47, 44 trades | **true**: 21 of 28 (75.0%) | **not true**: twin −0.95, card −0.91, gap −0.05, 44 trades | **not true**: twin −0.88, card −0.91, gap +0.02, 44 trades | too few to tell (12 below, 32 the rest) |
| Diversifier, all-cash start | **not true**: average −0.10, range −0.72 to +0.49, 158 trades | **true**: 68 of 84 (81.0%) | **true**: twin −0.21, card −0.10, gap −0.10, 158 trades | **not true**: twin −0.17, card −0.10, gap −0.07, 158 trades | **true**: below −0.44 (52), the rest +0.06 (106), gap +0.51 |
| Diversifier, real book-nights | too few to tell (0) | too few to tell (0) | too few to tell (0) | too few to tell (0) | too few to tell (0 below, 0 the rest) |
| The field (not a card; for context) | **not true**: average −0.29, range −0.66 to +0.05, 426 trades | **true**: 171 of 237 (72.2%) | **not true**: twin −0.31, card −0.29, gap −0.02, 426 trades | **not true**: twin −0.29, card −0.29, gap +0.01, 426 trades | **true**: below −0.95 (156), the rest +0.09 (270), gap +1.04 |

**Exact values behind the verdicts** (the table shows two decimals):
- **Reading 3, target sale against the card.**
  - The Trend Follower: −0.953 against −0.905, a gap of −0.047.
  - The Diversifier: −0.206 against −0.102, a gap of −0.104. True by 0.004.
  - The field: −0.314 against −0.292, a gap of −0.022.
- **Reading 4, trim against the card.**
  - The Trend Follower: a gap of +0.023.
  - The Diversifier: a gap of −0.071.
  - The field: a gap of +0.007.
- **Reading 5, below the average against the rest.**
  - The Diversifier: −0.441 against +0.065, a gap of +0.506.
  - The field: −0.953 against +0.090, a gap of +1.043.
  - The Trend Follower: 12 trades below, under 20, too few to tell.
- **Reading 1.**
  - The Trend Follower: −0.905, with a range from −2.617 to +0.465.
  - The Diversifier: −0.102, from −0.715 to +0.488.
  - The field: −0.292, from −0.663 to +0.046.
- **Reading 2.**
  - The Trend Follower: 21 of 28.
  - The Diversifier: 68 of 84.
  - The field: 171 of 237.
  - Each is over 1 in 3.

## 6. Production paths read

**In plain terms.** This run read nothing from production. It reused the first measurement's saved copy of its one read-only production read (3 December), which is the same input the first measurement counted from.

- **Read by this run:** none. No Firestore credential was loaded.
- **Reused, unchanged:** the first measurement's `production.json` and its stage-1 `nights.json`. Both were copied into this run's git-ignored folder and checked by sha256 against their sources:
  - production.json, sha256 `6712a9fc95724642847ac599e15c098170c7a34e3d66687c4bf75015bd2be6a8`;
  - nights.json, sha256 `000ec546c5c7c5a3bebb4b885d0e8ca6fd35dbbaa05f505d099f11ee09123cbb`.
- **What that saved read held:** it was taken through the read-only proxy (`scripts/experiments/directions-paper-test/lib.mjs readOnlyDb`), as listed in `docs/audits/20261203_BASE_CARDS_FIRST_MEASUREMENT.md` §7:
  - the drafting close's priced list per night;
  - the stored setup records;
  - the open books;
  - each book's archetype, epochs, daily rows, ideas and idea rows.
- **Local files read:**
  - the main checkout's `.env.local`, parsed in place for this process only. Only `EODHD_API_KEY` was read, and it was confirmed by name.
  - the first measurement's saved daily bars, used only to rebuild the 20-session average for A2 and to check the rebuilt facts.

No value, uid or book id was printed, copied, logged or committed. The report's tables are built from the counts alone, and each was scanned for every stock symbol before it was written.

## 7. The limits

**In plain terms.** This replay shows what the card's rules would have done with these prices over one stretch of market. It does not show what a desk would have chosen, and its ranges are narrower than they should be.

- **Every watchlist is rebuilt by the card's rule, and no desk chose or passed.** The watchlists are the first measurement's, rebuilt night by night from the card's gates and ranking. No model saw them.
- **The entry and exit prices are rebuilt from 5-minute bars, and the book's own window may print a different price.** The first window is the raw close of the 5-minute bar ending 10:00 am Eastern, from EODHD. The book fills at its own window's mark, which may differ.
- **One stretch of 119 nights is one stretch of market.** The nights run from 15 June to 2 December 2026. A different stretch could give different results.
- **Trades on the same stock on nearby nights overlap, so the trades are not independent and the plausible range is too narrow.** A stock that qualifies on three nights in a row gives three trades that mostly hold the same days. The resample treats them as separate, so its range understates the true spread. The one-trade-per-stock table shows how much the counts shrink when overlaps are removed.
- **The Diversifier's real book-nights are few, and every one is still running.** There are 8 book-nights, on two books, from 23 November to 2 December. Each entry's ten sessions end after L, so none of their trades is finished. The same holds for 9 of the 12 nights with stored levels (19 November on).
- **Sizing is arithmetic and is not built.** The size table is worked on paper. No result depends on it.
- **Results are before cost.** The book's cost needs a market cap the replay does not have (see "Trading cost").
- **The levels come from adjusted prices; the trade is followed in raw prices.** S and T come from the signal's facts, and those were built from the first measurement's daily bars, which carry dividend adjustments made up to 3 December. For a stock that paid a dividend after its signal night, the stored S and T sit slightly below the raw prices they are compared with. The first measurement had the same limit.
- **The entry's split check reads the entry session's whole daily row.** This is the first measurement's check, imported unchanged. A split announced for that session is seen at 10:00, slightly earlier than a trader would see it.
- **L's own 10:00 bar was not yet published at the run.** One settlement sale, from the 17 November night, falls on L and shows the official open instead, labelled. It is in no result, average or reading.

## 8. Surprises

**In plain terms.** Five things the numbers showed that the readings did not ask about. All are counts from this run's saved output, taken after the run. None is a reading.

- **A few trades with a very close stop set the extremes.**
  - 33 of the field's 426 finished trades ended beyond five times their planned risk: 13 below −5 and 20 above +5.
  - By stop distance: 25 sat under half the signal day's average range from the fill, 6 between a half and one range, and 2 between one and two.
  - For these 33, the planned risk was between 0.03% and 2.91% of the fill.
  - The worst, −40.72, risked 0.03% of its fill. A small move past such a stop is many times the planned risk.
  - This is why the medians and averages part ways, and why the ranges are wide.
- **One trade per stock gives the field a range wholly below zero:** −1.14 to −0.11, against −0.66 to +0.05 with every trade. For the field and the Diversifier, the repeat trades did better than the first entries. For the Trend Follower they did worse: its average rises from −0.91 to −0.24 without them.
- **The Diversifier's reading 3 is true by 0.004.** Its target sale averaged 0.104 below the card, and the line was 0.10.
- **One trade sold by the stop still gained over five times its risk.** Its stop sat under half a range from the fill, and by 10:00 on the morning of the sale the price was back well above the fill.
- **No real book-night trade has finished.** The real Diversifier book-nights fall between 23 November and 2 December. Their ten sessions end between 9 and 17 December, all after L.

## 9. Founder questions

**In plain terms.** Two numbers force a choice.

- **Q-1. Should the replay run again once the last trades are finished?**
  - 0 of the 8 real book-night trades have finished, and 65 of the 80 stored-level trades are still running.
  - The follower places the last due session at 17 December. That is the 2 December night's entry on 3 December plus ten sessions, by the book's own `sessionAfter` and `slotSessions`.
  - A re-run after 5:05 pm Central on 17 December or later would grade every trade at its due close, with the same code and the same nights.
  - The last settlement-sale prices need the 18 December 10:00 bar. On 3 December, most of that day's 10:00 bars were still unpublished that evening, and on 4 December none were.
  - The choice: re-run on or after 17 December, or leave the real book-nights unmeasured.
- **Q-2. Should a later version of the card set a floor on the stop's distance?**
  - The card has no floor: a plan whose stop sits 0.03% below the fill qualifies.
  - In the field, the 100 finished trades with a stop under half the signal day's average range averaged −1.06. The 160 with a stop between a half and one range averaged −0.17, and the 158 between one and two ranges averaged +0.07.
  - 25 of the 33 results beyond five times the planned risk fall in the closest band.
  - This replay tests no floor.
  - The choice: keep the card as written, or test a floor such as half a range in a later measurement.

## 10. How it was checked

**In plain terms.** The code was reviewed, attacked with planted bugs and run against the full test suite, all before the first request. It was not changed after the run.

- **Review.** One reviewer and one refuter worked on the committed definitions (`eab102e4`).
  - **The reviewer's seven findings**, all fixed in `a1e99776`:
    - **R-1.** A stopped trade was graded before its ten sessions were up. That kept the losers of the last nights and not their winners. The fix follows the prompt's letter: a trade whose deadline falls after L is still running, whatever happened on the way.
    - **R-2.** The settlement sale's price had no split check.
    - **R-3.** The A3 bands were cut in floating point.
    - **R-4.** Readings 3 to 5 compared unrounded floating gaps at their lines.
    - **R-5.** The plans table and A1 did not split stored from rebuilt levels.
    - **R-6.** The market comparison had no split check.
    - **R-7.** Twin sales that used the open were not counted.
  - **The refuter** confirmed all seven on `eab102e4` and confirmed all seven closed on `a1e99776`, with no regression. It found one more: the settlement sale's open stand-in was not counted. That was fixed in `bd99fc12`. It also checked that no running trade reaches any average.
- **Test rows.** `tenSessions.test.js` has 47 rows. The rule-9 row ("no look-ahead") rewrites every bar after a stopped trade's sale and requires the trade to come out unchanged.
- **Planted bugs.** 30 were planted, and 29 were caught. The one that survived lets the trim fire on any session after the halfway close, instead of only on that close's own session. It is equivalent: the trim fires once, on the first session with a halfway close, and that is the session the mark is first recorded.
- **The suite, on `bd99fc12`.** It was run in WSL with TZ=UTC and 8 workers.
  - 1,767 files passed and 16 were skipped.
  - 42,405 tests passed, 0 failed and 229 were skipped.
  - `lint:gate` exited 0.
- **The tables were scanned for every stock symbol** before they were written. So were this report, its index row and the PR text, before commit.

## 11. Files

- Scripts: `scripts/experiments/base-cards-ten-session-replay/`. These are `follow.mjs`, `trades.mjs`, `tally.mjs`, `render.mjs`, `run.mjs`, `dry.mjs` and `tenSessions.test.js`. The first measurement's code is imported and never edited.
- The run's output, local and git-ignored: `scripts/output/base-cards-ten-session-replay/run-20261204/`. It holds `counts.json`, `trades.json`, `wiring.json`, `REPORT_TABLES.md` and the founder's readable file, `TEN_SESSIONS_FOR_THE_FOUNDER.md`. That file has a worked trade, one page per group and twelve examples per card, and may name stocks.
