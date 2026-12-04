# The two base cards, first measurement: watchlists and the 1-to-1 floor at the close and the first window

**Date:** 3 Dec 2026 · **Read against:** `main` at `68ca146f` · **Branch:** `claude/base-cards-first-measurement` · **Prompt:** Fable (the Practice Field chat), 3 Dec 2026 · **Cards:** `docs/design/20261203_PULLBACK_AND_RESUME_BASE_CARDS_V0_1.md` (the archetype chat's v0.1, committed unchanged)
**Status:** RESULTS. No product code changed. Counts only: no real book's holdings, no account id and no book id appear here.

**Read these first (prompt rules 2 and 5):**
- **One guard list was edited, in the same commit as the file it names.** `api/_utils/setupEvidence/setupEvidenceImportGuard.test.js` now lists `scripts/experiments/base-cards-first-measurement/readProduction.mjs` by its exact name in `ALLOWED_OUTSIDE` (commit `b6384202`). The guard fails any file outside the store that names the `setupEvidence` collection, and this reader names it because it reads the stored setup records. One other test outside the experiment's folder was changed: the registry census below, after the run and on the founder's ruling (Q-2).
- **One row of the full suite was red until the founder ruled (Q-2). On that ruling, the reader is now listed by exact filename.** The row is `api/_utils/practiceField/registryPresence.test.js` › "2. the registry is written at TWO sites…".
  - It failed with "expected [ …(7) ] to deeply equal [ …(6) ]".
  - That row is a census: it lists every product file under `api/`, `scripts/` and `src/` that names the Practice Field book registry.
  - This reader names it once, `practiceFieldBooks/_registry`, to read which books are live. It never writes it.
  - Rule 2 allows a listing only when an import guard fails because a script imports a module it reads. This reader imports nothing that names the registry: it names the stored document itself. So the census was first left red and put to the founder.
  - The Directions paper test's listing in the same file was a different row (row 1). Its script imports `buildIdeaBookDoc`, which is the exception as written.
  - **The founder's ruling (4 Dec):** list the reader, with the reason that it reads the registry and never writes it. Row 2 now lists `scripts/experiments/base-cards-first-measurement/readProduction.mjs` with that reason. Like the founder script, it is also pinned to read the registry with `.get()` and never to write it.
  - The reader itself was not changed, so the committed code is still the code that produced the counts.
- **The 5-minute bars came through an existing product function, called and never edited.** `fetchIntradayCandles` (`api/_utils/marketDataCache.js:871`) takes `{ interval: '5m', hoursBack }` and turns `hoursBack` into the request's `from` and `to` (`:882–886`). That is its one way to reach a past range. The probe proved it reaches far enough: ABBV returned 9,226 bars, the earliest at 9:30 am Eastern on 15 Jun, a day before the needed bar (9:55 am on 16 Jun, the first night's next session). The path has no timeout of its own.
- **The first probe failed and was not retried.** It was AAPL, at 6:42:39 pm Central, and it failed with a transport error ("fetch failed") 70 ms after it was sent. That was 12 idle minutes after the last daily request, so a reused idle connection is the likely cause. It says nothing about what the function can reach. The run's own STOP rule had treated any probe failure as rule 5's STOP. The fetch was instead resumed in a fresh process with the next symbol as the probe. Every AAPL first-window cell reads "fetch failed".

---

## 1. What the measurement found, in plain terms

**In plain terms.** For each of the 119 sessions before 3 Dec, code rebuilt what each card would have put on its watchlist that night. It then asked whether each plan offered at least as much reward (to the prior 20-day high) as risk (to a stop just under the pullback low): first at the close, then at 10:00 the next morning. No desk was involved.

- **Trend Follower: 271 names watched over 119 nights; 74 of the 242 measurable plans (30.6%) offered at least 1 to 1 at the close.**
  - Of those 74, 73 had a 10:00 price, and **54 of the 73 (74.0%)** still offered at least 1 to 1 at the next morning's first window.
  - Its watchlist held a median of 2 names a night and was empty on 21 nights.
- **Diversifier: on an all-cash start, 539 names watched; 230 of 499 measurable plans (46.1%) offered at least 1 to 1 at the close.**
  - **168 of the 225 with a 10:00 price (74.7%)** still did at the first window.
  - On the real Diversifier book-nights (only 8: the founder's book on 7 nights, book 3 on 1), the watchlists held 40 names. **14 of 37 measurable plans (37.8%)** were at least 1 to 1 at the close, and 7 of the 10 with a 10:00 price still were.
- **None of the three readings holds, for either card or population.**
  - The Trend Follower's watchlist was empty on 17.6% of nights; the Diversifier's on none.
  - The lowest close share was 30.6%, above the 1-in-4 line.
  - The strongest single gate was the Trend Follower's 10-session "rising" trend, which alone removes 59.4% of valid pullbacks, below 8 in 10.
- **The Trend Follower's ranking picks the plans with the least room.**
  - Across all 1,499 valid pullbacks, 47.9% of measurable close plans were at least 1 to 1. On its watchlist the share was 30.6%.
  - The prior high was already reached at the close for 10.7% of its watchlist names, against 4.1% of all valid pullbacks.
- **The Diversifier's 0.75 overlap test excluded nothing.** It was tested on the founder's book's 7 invested nights, 211 candidates, all with enough history. The highest overlap seen was 0.508 and the median 0.326. On an all-cash start only sector leadership chooses, and the watchlist held 5 names on 94 of 119 nights.
- **About three in four close-qualified plans still qualify at 10:00, and about four in five at the official open.**
  - This holds on every watchlist and across all valid pullbacks.
  - The plans that fail at 10:00 mostly fall under 1 to 1. For the Trend Follower: 14 under 1 to 1, and 5 at or below the stop.
- **The reconstructed 10:00 price sits close to what the live books really paid.**
  - 13 of the 24 real fills could be compared. The paid price minus the reconstructed one had a median of +0.12%, ranging from −0.63% to +0.77%.
  - No 1-to-1 decision would change.
  - The other 11 fills are on 3 Dec. The provider had not yet published that morning's 5-minute bars for those stocks when they were fetched that evening.
- **The rebuilt setups match the stored ones and the setup count.**
  - Stored against rebuilt: the verdict and the pattern list agree on 1,572 of 1,572 stored records.
  - The cross-check: 1,242 valid pullbacks in this run against 1,242 in the setup count, over 109 shared sessions, with 0 name-sessions differing.

**There are no desk passes.** The prompt measures the two cards as written, before any desk acts on them. No model was called (rule 6), so no desk chose a name, passed on one, sized it or bought it. Every watchlist here is what the card's gates and ranking would have put in front of a desk.

---

## 2. How it ran

**In plain terms.** The definitions, the counting and the three readings were committed before anything was read from production or fetched (rule 9). The production read and the daily bars came first. The 5-minute bars came in a second process after the first probe failed at transport. Every count was then computed from the files on disk, after the review's fixes were committed.

- **The branch** was cut from `origin/main` at `68ca146f` after `git fetch origin`. The tree was clean at the start.
- **Before any read or request:**
  - `b6384202` (6:29 pm Central) holds the definitions (`cards.mjs`), the counting and the three readings (`counts.mjs`), stage 1, stage 2, the reader and the fetcher, with 36 test rows.
  - Dry runs on invented bars (`dryRun.mjs`) came first. They read nothing from production and sent no request.
- **The run window (rule 8).** 3 Dec was a trading day, and the run began at 6:30 pm Central, after 5:05 pm. Before fetching, the run checked every worktree's `scripts/output` for another experiment's `requests.lock`. There was none.
- **The production read** came at 6:30 pm, through the read-only proxy (§7).
- **The daily bars:**
  - 143 requests, from 6:30:33 to 6:30:46 pm, under the cap of 160. SPY went first as a probe, and its series ended on L.
  - None failed. One request per symbol, never retried.
- **Stage 1** covered all 119 nights and was written to disk at 6:42:39 pm.
- **The 5-minute bars:**
  - The first probe (AAPL) failed at transport, as set out above.
  - The fetch resumed in a fresh process (`run.mjs --fetch-only`). Its plan came from stage 1 on disk and its fill symbols from the run's own `production.json`, with no second production read.
  - The 110 remaining requests went out from 6:46:54 to 6:48:54 pm. Each answered 9,207 to 9,325 bars. 111 requests in all, under the cap of 150; 1 failed.
- **The review's fixes** were committed as `b2f6df1d` (6:54 pm), before any count was computed on real data (§9).
- **The full computation** read the production read, the bars and stage 1 from disk (`run.mjs --from-disk`). Stage 1 was recomputed and its records written to disk; stage 2 read them back. No request was sent and no production path read.
- **After the first full count:**
  - The refuter's remaining fixes (`3c104fc7`) changed labels and columns only. A diff of the counts before and after shows two things. AAPL's 23 first-window gaps across valid pullbacks moved from "not fetched" to "fetch failed". A dead field was removed. No usable price, share or reading changed.
  - `d41d84db` changed only the readable file's text. The tables below come from the run at `d41d84db`.

---

## 3. The inputs

**In plain terms.** The stocks are the book's own candidate list. On 66 of the 119 nights that list was read from the drafting close that stored it, and it matched today's list name for name. Daily bars came for every stock, the eleven sector funds and SPY. 5-minute bars came only for the stocks that reached a watchlist, plus the stocks of the real fills.

- **L** is 2026-12-03 (`setup-frequency/storeReplay.mjs lastCompletedSessionAt`). The nights are the 119 sessions before it, 2026-06-15 to 2026-12-02, on the calendar of record (`run.mjs:89`). Each night's next session is inside the data; the last night's is L itself.
- **The candidate list** is the book's own, built as the book builds it (`api/_utils/practiceField/agentSources.js:67`, `candidatesOf`):
  - the curated universe (`api/_utils/mandateCandidateUniverse.js` `CANDIDATE_UNIVERSE`) filtered by `isUniverseStock` (`api/_utils/practiceField/symbols.js`);
  - that gives 131 names today (`run.mjs:144`, `todaysList`).
- **Where the stored list was used:**
  - On a night where a live book's drafting close stored its priced list, `mandateUniverseSnapshots/{night}_close` was read through `candidatesOf`. That was 66 nights, 14 Aug to 2 Dec.
  - On all 66 it was today's 131 names exactly: no name extra, no name missing.
  - Today's list stood in on the other 53 nights: 48 with no snapshot, and 5 whose snapshot was not a drafting close.
- **A Diversifier book's list** leaves out the names that book holds or has pending (`namesTakenByBook`, `agentSources.js:87`), as `candidatesOf` does.
- **The daily bars:**
  - One long series per symbol, 2026-01-06 to 2026-12-03, through the store's own request function (`api/_utils/eodhdDailyWindow.js` `fetchDailyPayload`).
  - That covers 160 calendar days before the first night: the evaluator's warm-up, and 61 closes for 60 returns.
  - 143 symbols: SPY, the eleven sector funds (`api/_utils/rankingConfig.js` `STOCK_UNIVERSE` keys) and 131 stocks. The real fills' stocks were all on the list.
- **The 5-minute bars:**
  - 108 symbols that reached at least one watchlist (either card, either population), plus the real fills' stocks.
  - **3 of the 111 symbols were fetched only because a live book filled them.** §5's check of the reconstructed price needs their 10:00 bars, but none of the three reached a watchlist. Rule 5 names only watchlist symbols; this is the one place the run went beyond it, and it is stated here.
- **Setup inputs, labelled per input (prompt §2):**
  - Stored setup records were read for the 12 nights the store holds, 16 Nov to 2 Dec. On each of those nights every list name had one: 1,572 records.
  - On the other 107 nights every setup was rebuilt from bars dated on or before the night, through the store's own chain (`setup-frequency/storeReplay.mjs replayOne`).
  - The identity readings (relative strength, sector, trend, correlation) are always Rebuilt; no stored copy of them exists.
- **The live books** were the three open books in `practiceFieldBooks/_registry`:

  | Book | Archetype | Nights in the window | Real fills |
  |---|---|---|---|
  | The founder's book | Diversifier | 7 (23 Nov to 2 Dec) | 10 |
  | Book 2 | Trend Follower | 1 | 4 |
  | Book 3 | Diversifier | 1 (2 Dec) | 10 |

  Each book has a single epoch; an idea book cannot change archetype (refuter, §9). Population A is therefore the founder's book and book 3: 8 book-nights. 7 are invested; book 3's one night is all cash.

---

## 4. The definitions as built

**In plain terms.** Every setting is the card's own, and none was tuned. The arithmetic is the product's: the setup verdict from the evaluator, relative strength from `computeRS` and `computeRSTrend`, and correlation from `correlationMath`. Equality at exactly 1 to 1 is compared in exact decimal, as the cards ask.

| What | As built | Where |
|---|---|---|
| A valid pullback | The verdict is `valid` and `patternsSatisfied` includes `pullback_resume`. A valid breakout alone is a plain "no pullback". These are evidence gaps, counted by kind: unknown, refused, missing, or a stored record dated another session ("stale"). | `cards.mjs:55` |
| The facts | C is the close. L is the lowest of the three dated pullback lows. A is the 14-bar ATR. H is the 20-session swing high. All four are the record's own raw facts. | `cards.mjs:69` |
| The levels | S = L − 0.25 × A and T = H, in exact decimal (`evidenceValues.js`). Unavailable when an input is missing, A ≤ 0, S ≤ 0 or S ≥ C. With H ≤ C: "prior high already reached", and no ratio. | `cards.mjs:90` |
| A plan at P | It qualifies when S < P < T and (T − P) ≥ (P − S), compared exactly; equality qualifies. | `cards.mjs:106` |
| Trend Follower: market | `computeRS(stock, SPY, 20).change` above 0 | `cards.mjs:149`, `api/_utils/indexIntelligence.js:185` |
| Trend Follower: sector | `computeRS(stock, sector fund, 20).change` above 0. The fund is the stock's sector ETF, from `TICKER_TO_SECTOR`. | `cards.mjs:168` |
| Trend Follower: renewed strength | `computeRSTrend(stock, SPY, 10).trend` is "rising". With fewer than 10 aligned closes the reading is unknown, never a failed gate (computeRSTrend alone would answer "flat"). | `cards.mjs:149`, `indexIntelligence.js:208` |
| Trend Follower: ranking | Market change, highest first; then sector change, highest first; then the symbol, A to Z | `cards.mjs:184` |
| Diversifier: sector leadership | The same stock/sector-fund 20-session change, above 0 | `cards.mjs:241` |
| Diversifier: exposure | The summed share of invested equity (cash left out) in the candidate's sector, in the book's own sector vocabulary (`classificationOf`) | `cards.mjs:218` |
| Diversifier: overlap | Σ weight × max(0, corr). The same stock held counts 1. Correlation is the 60 returns from the trailing 61 closes matched on date, with `computeReturnsSeries('pct')` and `pearson`. The gate passes below 0.75. | `cards.mjs:197`, `:218`, `api/_utils/correlationMath.js:114`, `:134` |
| Diversifier: book fit unknown | Holdings unknown, a holding with no sector, the candidate with no sector, or any pair thin: no watchlist place | `cards.mjs:218` |
| Diversifier: ranking | Lower exposure, then lower overlap, then higher sector leadership, then the symbol | `cards.mjs:247` |
| The gate walk | Each gate alone counts known fails, with unknowns beside them. In order, the first unknown or failing gate is the outcome. | `cards.mjs:265` |
| The watchlist | The passing names, ranked, first five; no reward floor before ranking | `cards.mjs:285` |
| Holdings and weights | Each open filled idea's own row at the night's close: quantities × marks. An idea admitted but not filled is pending: its names are taken, not held. | `readProduction.mjs:90`, `stage1.mjs:43` |
| Captured late | Captured after 6:00:00.000 pm Eastern on its own session's day, compared to the millisecond | `stage1.mjs:50` |
| The first window | The raw close of the 5-minute bar starting 9:55 am Eastern on the next session, matched by its exact start instant from the engine's slot geometry (`mandateSessionSlots.js resolveSessionSlots`, `open30`). No neighbouring bar stands in. | `prices.mjs:29`, `:37` |
| The official open | The next session's raw `open` | `prices.mjs:48` |
| Price basis | The store's split check, replayed at the next session (three outcomes below). | `prices.mjs:61` |
| The three readings | R1: empty units × 2 > units. R2: close-qualified × 4 < measurable. R3: some gate's lone fails × 10 > valid × 8. | `counts.mjs:18` |

Price basis has three outcomes:
- **Changed:** the replay refuses with `basis_discontinuity` dated the next session itself.
- **Unchanged:** the check ran over the newest pair and did not trip there.
- **Unknown:** the check could not run. An unknown basis is never read as "no split".

**Where this run reads the prompt one way among several:**
1. **Relative strength is aligned by date.** The rankings job (`api/cron/compute-index-intelligence.js`) aligns by position; the prompt asks for date. The closes are on the job's basis (`mapDailyRows` `close`, adjusted-preferred). All 143 daily series carry the same 230 dates (6 Jan to 3 Dec), so the two alignments give the same pairs here.
2. **A stale stored record is an evidence gap.** The card adds this; the prompt does not list it. A stored record dated another session never counts as that night's setup.
3. **A Diversifier book's own held and pending names are not its candidates,** as the product's drafting does (`namesTakenByBook`). The product also takes the contract names of a filled, still-open idea whose shares are gone. This reader does not, but on these 8 book-nights every filled leg was still held, so the two sets are the same.
4. **The first window across all valid pullbacks covers only the stocks whose 5-minute bars were fetched** (rule 5). It is shown beside the watchlist's count but is not like for like: a stock never on any watchlist is "not fetched". The official open covers every valid pullback.
5. **The real fills' paid price includes the book's trading cost.** The receipt's mark is the quote before that cost; both are shown against the reconstructed price.
6. **Population A's readings are read on book-nights with known holdings** (all 8 here). R3 for the overlap gate is also read on invested book-nights only (7), as §3.3 assesses the 0.75 test only there.

---

## 5. What was counted (§6)

**In plain terms.** Each card has its funnel: stocks on the list, valid pullbacks, readings known, passing every gate, on the watchlist. Then come each gate alone and in order, the close and the first window, the nights, and the stop's distance. Stored and rebuilt nights are counted apart and together, and each valid pullback's own input label is counted apart. The Diversifier's two populations are never added together.

No night mixed stored and rebuilt setups: the 12 stored nights were stored for every name. So "Stored or mixed nights" below means stored nights. The 131 records captured late all belong to one night, 16 Nov.

### Inputs

| Item | Value |
| --- | --- |
| L (last completed session) | 2026-12-03 |
| Nights | 119: 2026-06-15 → 2026-12-02 |
| Today's candidate list | 131 names |
| Nights on a stored list (a drafting close) | 66 |
| Nights by setup input | rebuilt 107; stored 12 |
| Stored setup records | read 2964; kept 1572; other rule set 0; outside the nights 228; outside the list 1164 |
| Live books | the founder's book (diversifier; 7 nights in the window; 10 fills); book 2 (momentum_chaser; 1 nights in the window; 4 fills); book 3 (diversifier; 1 nights in the window; 10 fills) |
| Daily requests | 143 made of 143 planned (cap 160); failed 0 |
| 5-minute requests | 111 made of 111 planned (cap 150); failed 1; 108 watchlist symbols |

### Trend Follower

**The funnel**

| Units | Count | Stocks on the list | Valid pullbacks | Usable identity readings | Passing every gate | On the watchlist |
| --- | --- | --- | --- | --- | --- | --- |
| Rebuilt nights | 107 | 14017 | 1231 | 1231 | 248 | 223 |
| Stored or mixed nights | 12 | 1572 | 268 | 268 | 159 | 48 |
| All nights | 119 | 15589 | 1499 | 1499 | 407 | 271 |

**Each gate** (of all valid pullbacks; unknown readings beside, never inside)

| Gate | Removes alone | Unknown alone | Removes in the card's order | Unknown in order |
| --- | --- | --- | --- | --- |
| stock/SPY 20-session change > 0 | 283 of 1499 (18.9%) | 0 | 283 | 0 |
| stock/sector-fund 20-session change > 0 | 492 of 1499 (32.8%) | 0 | 304 | 0 |
| stock/SPY 10-session trend rising | 891 of 1499 (59.4%) | 0 | 505 | 0 |

**The close and the first window** (first window = the reconstructed 10:00 price)

| Names | Count | Measurable | Prior high reached | Unavailable | Close ≥ 1 to 1 (of measurable) | First window still ≥ 1 to 1 (of close-qualified with a price) | No 9:55 bar | Not fetched | Fetch failed | Basis changed | Basis unknown | Official open still ≥ 1 to 1 | Open: no price | Open: basis changed or unknown |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Watchlist | 271 | 242 | 29 | 0 | 74 of 242 (30.6%) | 54 of 73 (74.0%) | 1 | 0 | 0 | 0 | 0 | 58 of 74 (78.4%) | 0 | 0 |
| All valid pullbacks | 1499 | 1437 | 62 | 0 | 689 of 1437 (47.9%) | 445 of 621 (71.7%) | 10 | 50 | 8 | 0 | 0 | 548 of 689 (79.5%) | 0 | 0 |

**By setup input** (each valid pullback's own label; a record captured after 6:00 pm Eastern on its session's day apart)

| Setup input | Valid pullbacks | Passing every gate | On the watchlist | Watchlist: close ≥ 1 to 1 | Watchlist: first window still ≥ 1 to 1 | All valid: close ≥ 1 to 1 |
| --- | --- | --- | --- | --- | --- | --- |
| Stored record, captured on time | 263 | 159 | 48 | 18 of 44 (40.9%) | 12 of 17 (70.6%) | 104 of 256 (40.6%) |
| Stored record, captured late | 5 | 0 | 0 | 0 of 0 | 0 of 0 | 2 of 5 (40.0%) |
| Rebuilt today | 1231 | 248 | 223 | 56 of 198 (28.3%) | 42 of 56 (75.0%) | 583 of 1176 (49.6%) |

**Nights.** Units with an empty watchlist: 21 of 119 (17.6%). Watchlist names per unit: least 0, median 2, most 5.

**The stop's distance** (C − S) ÷ C, all measurable plans: least 0.52%, median 3.63%, most 17.27%; under 3%: 535 of 1437 (37.2%).

**The three readings**

| # | Reading | Holds? |
| --- | --- | --- |
| R1 | A card's watchlist is empty on more than half the nights | no |
| R2 | Fewer than 1 in 4 measurable close plans are at least 1 to 1 | no |
| R3 | A single gate removes more than 8 in 10 valid pullbacks | no |

### Diversifier · B. all-cash start

**The funnel**

| Units | Count | Stocks on the list | Valid pullbacks | Usable identity readings | Passing every gate | On the watchlist |
| --- | --- | --- | --- | --- | --- | --- |
| Rebuilt nights | 107 | 14017 | 1231 | 1231 | 778 | 483 |
| Stored or mixed nights | 12 | 1572 | 268 | 268 | 229 | 56 |
| All nights | 119 | 15589 | 1499 | 1499 | 1007 | 539 |

**Each gate** (of all valid pullbacks; unknown readings beside, never inside)

| Gate | Removes alone | Unknown alone | Removes in the card's order | Unknown in order |
| --- | --- | --- | --- | --- |
| stock/sector-fund 20-session change > 0 | 492 of 1499 (32.8%) | 0 | 492 | 0 |
| weighted positive overlap < 0.75 | 0 of 1499 (0.0%) | 0 | 0 | 0 |

**The close and the first window** (first window = the reconstructed 10:00 price)

| Names | Count | Measurable | Prior high reached | Unavailable | Close ≥ 1 to 1 (of measurable) | First window still ≥ 1 to 1 (of close-qualified with a price) | No 9:55 bar | Not fetched | Fetch failed | Basis changed | Basis unknown | Official open still ≥ 1 to 1 | Open: no price | Open: basis changed or unknown |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Watchlist | 539 | 499 | 40 | 0 | 230 of 499 (46.1%) | 168 of 225 (74.7%) | 2 | 0 | 3 | 0 | 0 | 183 of 230 (79.6%) | 0 | 0 |
| All valid pullbacks | 1499 | 1437 | 62 | 0 | 689 of 1437 (47.9%) | 445 of 621 (71.7%) | 10 | 50 | 8 | 0 | 0 | 548 of 689 (79.5%) | 0 | 0 |

**By setup input** (each valid pullback's own label; a record captured after 6:00 pm Eastern on its session's day apart)

| Setup input | Valid pullbacks | Passing every gate | On the watchlist | Watchlist: close ≥ 1 to 1 | Watchlist: first window still ≥ 1 to 1 | All valid: close ≥ 1 to 1 |
| --- | --- | --- | --- | --- | --- | --- |
| Stored record, captured on time | 263 | 228 | 55 | 27 of 51 (52.9%) | 17 of 22 (77.3%) | 104 of 256 (40.6%) |
| Stored record, captured late | 5 | 1 | 1 | 0 of 1 (0.0%) | 0 of 0 | 2 of 5 (40.0%) |
| Rebuilt today | 1231 | 778 | 483 | 203 of 447 (45.4%) | 151 of 203 (74.4%) | 583 of 1176 (49.6%) |

**Nights.** Units with an empty watchlist: 0 of 119 (0.0%). Watchlist names per unit: least 1, median 5, most 5.

**The stop's distance** (C − S) ÷ C, all measurable plans: least 0.52%, median 3.63%, most 17.27%; under 3%: 535 of 1437 (37.2%).

**The three readings**

| # | Reading | Holds? |
| --- | --- | --- |
| R1 | A card's watchlist is empty on more than half the nights | no |
| R2 | Fewer than 1 in 4 measurable close plans are at least 1 to 1 | no |
| R3 | A single gate removes more than 8 in 10 valid pullbacks | no |

### Diversifier · A. real book-nights

**The funnel**

| Units | Count | Stocks on the list | Valid pullbacks | Usable identity readings | Passing every gate | On the watchlist |
| --- | --- | --- | --- | --- | --- | --- |
| All book-nights | 8 | 999 | 243 | 243 | 206 | 40 |
| Invested book-nights | 7 | 868 | 211 | 211 | 182 | 35 |
| the founder's book | 7 | 868 | 211 | 211 | 182 | 35 |
| book 3 | 1 | 131 | 32 | 32 | 24 | 5 |

**Each gate** (of all valid pullbacks; unknown readings beside, never inside)

| Gate | Removes alone | Unknown alone | Removes in the card's order | Unknown in order |
| --- | --- | --- | --- | --- |
| stock/sector-fund 20-session change > 0 | 37 of 243 (15.2%) | 0 | 37 | 0 |
| weighted positive overlap < 0.75 | 0 of 243 (0.0%) | 0 | 0 | 0 |

**The close and the first window** (first window = the reconstructed 10:00 price)

| Names | Count | Measurable | Prior high reached | Unavailable | Close ≥ 1 to 1 (of measurable) | First window still ≥ 1 to 1 (of close-qualified with a price) | No 9:55 bar | Not fetched | Fetch failed | Basis changed | Basis unknown | Official open still ≥ 1 to 1 | Open: no price | Open: basis changed or unknown |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Watchlist | 40 | 37 | 3 | 0 | 14 of 37 (37.8%) | 7 of 10 (70.0%) | 4 | 0 | 0 | 0 | 0 | 13 of 14 (92.9%) | 0 | 0 |
| All valid pullbacks | 243 | 235 | 8 | 0 | 77 of 235 (32.8%) | 38 of 47 (80.9%) | 20 | 8 | 2 | 0 | 0 | 69 of 77 (89.6%) | 0 | 0 |

**By setup input** (each valid pullback's own label; a record captured after 6:00 pm Eastern on its session's day apart)

| Setup input | Valid pullbacks | Passing every gate | On the watchlist | Watchlist: close ≥ 1 to 1 | Watchlist: first window still ≥ 1 to 1 | All valid: close ≥ 1 to 1 |
| --- | --- | --- | --- | --- | --- | --- |
| Stored record, captured on time | 243 | 206 | 40 | 14 of 37 (37.8%) | 7 of 10 (70.0%) | 77 of 235 (32.8%) |

**Book-nights with unknown holdings** (book fit unknown for every candidate; counted beside, never as an empty watchlist): 0.

**Nights.** Units with an empty watchlist: 0 of 8 (0.0%). Watchlist names per unit: least 5, median 5, most 5.

**The stop's distance** (C − S) ÷ C, all measurable plans: least 0.71%, median 3.73%, most 14.74%; under 3%: 78 of 235 (33.2%).

**The three readings**

| # | Reading | Holds? |
| --- | --- | --- |
| R1 | A card's watchlist is empty on more than half the nights | no |
| R2 | Fewer than 1 in 4 measurable close plans are at least 1 to 1 | no |
| R3 | A single gate removes more than 8 in 10 valid pullbacks | no |

**R3 for the overlap gate on invested book-nights only** (prompt §3.3: the 0.75 test is assessed only there; an all-cash night passes it by construction): it removes 0 of 211 (0.0%) valid pullbacks; R3 does not hold on invested book-nights.

### The overlap test (population A, invested book-nights only)

| Item | Count |
| --- | --- |
| Book-nights | 8 |
| … with known holdings | 8 |
| … with invested holdings | 7 |
| Candidates on invested book-nights | 211 |
| … with enough history to compute overlap | 211 |
| … without | 0 (none) |
| Excluded by the 0.75 test | 0 |

### Stored against rebuilt (names whose setup input was a stored record)

| Item | Agree |
| --- | --- |
| Stored names used | 1572 |
| … captured late (after 6:00 pm Eastern on their own session day) | 131 |
| … with a rebuilt record beside them | 1572 |
| Verdict | 1572 of 1572 (100.0%) |
| Pattern list | 1572 of 1572 (100.0%) |
| C | 1570 of 1572 (99.9%) |
| L | 1403 of 1572 (89.2%) |
| A (ATR) | 986 of 1572 (62.7%) |
| H (prior high) | 1566 of 1572 (99.6%) |

### Cross-check against the setup count

Sessions both cover: 109; name-sessions both cover: 14279. Valid pullbacks: this run 1242, the setup count 1242; name-sessions that differ: 0.

### Missing inputs

| Kind | Count |
| --- | --- |
| first window: 5-minute bars not fetched (the symbol reached no watchlist) | 98 |
| first window: no 9:55 bar (valid pullbacks) | 20 |
| first window: the one 5-minute request for the symbol failed (not retried) | 23 |
| setup record: refused:basis_discontinuity | 49 |

### The check of the reconstructed price (real fills in the live books)

| Item | Value |
| --- | --- |
| Real fills | 24 (by window: open30 24) |
| … with a reconstructed price for the same window | 13 |
| Executed − reconstructed, % of reconstructed | least -0.625, median 0.121, most 0.773 (n 13) |
| Receipt mark (before friction) − reconstructed, % | least -0.654, median 0.091, most 0.742 (n 13) |
| Executed − official open, % | least -1.316, median -0.040, most 0.990 (n 24) |
| The session before's levels | measurable 24 |
| 1-to-1 decisions that could be compared | 13 |
| … that the real price would change | 0 |

### By session

TF = Trend Follower; DB = Diversifier, all-cash start. "close-q" = measurable plans at least 1 to 1 at the close; "fw" = of those with a first-window price, still at least 1 to 1.

| Night | Setup input | List | Stocks | Valid | TF usable | TF pass | TF watch | TF close-q / meas. | TF fw | DB usable | DB pass | DB watch | DB close-q / meas. | DB fw |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-06-15 | rebuilt | today | 131 | 12 | 12 | 4 | 4 | 0/3 | 0/0 | 12 | 9 | 5 | 0/3 | 0/0 |
| 2026-06-16 | rebuilt | today | 131 | 7 | 7 | 0 | 0 | 0/0 | 0/0 | 7 | 4 | 4 | 2/4 | 2/2 |
| 2026-06-17 | rebuilt | today | 131 | 4 | 4 | 0 | 0 | 0/0 | 0/0 | 4 | 3 | 3 | 3/3 | 2/3 |
| 2026-06-18 | rebuilt | today | 131 | 6 | 6 | 2 | 2 | 1/1 | 1/1 | 6 | 5 | 5 | 4/4 | 4/4 |
| 2026-06-22 | rebuilt | today | 131 | 7 | 7 | 1 | 1 | 0/0 | 0/0 | 7 | 5 | 5 | 2/4 | 1/2 |
| 2026-06-23 | rebuilt | today | 131 | 7 | 7 | 1 | 1 | 1/1 | 1/1 | 7 | 2 | 2 | 1/2 | 1/1 |
| 2026-06-24 | rebuilt | today | 131 | 11 | 11 | 3 | 3 | 2/3 | 1/2 | 11 | 6 | 5 | 4/5 | 3/4 |
| 2026-06-25 | rebuilt | today | 131 | 14 | 14 | 3 | 3 | 0/2 | 0/0 | 14 | 5 | 5 | 1/4 | 0/1 |
| 2026-06-26 | rebuilt | today | 131 | 7 | 7 | 3 | 3 | 1/3 | 1/1 | 7 | 5 | 5 | 1/5 | 1/1 |
| 2026-06-29 | rebuilt | today | 131 | 13 | 13 | 7 | 5 | 0/5 | 0/0 | 13 | 9 | 5 | 0/5 | 0/0 |
| 2026-06-30 | rebuilt | today | 131 | 9 | 9 | 7 | 5 | 1/4 | 1/1 | 9 | 7 | 5 | 1/4 | 1/1 |
| 2026-07-01 | rebuilt | today | 131 | 14 | 14 | 5 | 5 | 2/4 | 1/2 | 14 | 7 | 5 | 2/4 | 0/2 |
| 2026-07-02 | rebuilt | today | 131 | 18 | 18 | 4 | 4 | 1/4 | 1/1 | 18 | 13 | 5 | 2/5 | 1/2 |
| 2026-07-06 | rebuilt | today | 131 | 21 | 21 | 5 | 5 | 0/5 | 0/0 | 21 | 14 | 5 | 2/5 | 0/2 |
| 2026-07-07 | rebuilt | today | 131 | 10 | 10 | 1 | 1 | 0/0 | 0/0 | 10 | 6 | 5 | 0/4 | 0/0 |
| 2026-07-08 | rebuilt | today | 131 | 9 | 9 | 0 | 0 | 0/0 | 0/0 | 9 | 6 | 5 | 3/5 | 2/3 |
| 2026-07-09 | rebuilt | today | 131 | 14 | 14 | 0 | 0 | 0/0 | 0/0 | 14 | 9 | 5 | 3/4 | 3/3 |
| 2026-07-10 | rebuilt | today | 131 | 26 | 26 | 2 | 2 | 1/2 | 1/1 | 26 | 19 | 5 | 3/5 | 2/3 |
| 2026-07-13 | rebuilt | today | 131 | 21 | 21 | 2 | 2 | 1/2 | 0/1 | 21 | 11 | 5 | 1/5 | 0/1 |
| 2026-07-14 | rebuilt | today | 131 | 11 | 11 | 2 | 2 | 0/2 | 0/0 | 11 | 8 | 5 | 3/5 | 2/3 |
| 2026-07-15 | rebuilt | today | 131 | 10 | 10 | 1 | 1 | 0/0 | 0/0 | 10 | 6 | 5 | 3/4 | 1/3 |
| 2026-07-16 | rebuilt | today | 131 | 24 | 24 | 0 | 0 | 0/0 | 0/0 | 24 | 14 | 5 | 1/4 | 0/1 |
| 2026-07-17 | rebuilt | today | 131 | 16 | 16 | 3 | 3 | 0/3 | 0/0 | 16 | 10 | 5 | 0/5 | 0/0 |
| 2026-07-20 | rebuilt | today | 131 | 13 | 13 | 4 | 4 | 1/4 | 1/1 | 13 | 7 | 5 | 2/5 | 2/2 |
| 2026-07-21 | rebuilt | today | 131 | 16 | 16 | 4 | 4 | 2/4 | 2/2 | 16 | 10 | 5 | 3/5 | 3/3 |
| 2026-07-22 | rebuilt | today | 131 | 17 | 17 | 5 | 5 | 2/5 | 2/2 | 17 | 10 | 5 | 2/5 | 1/2 |
| 2026-07-23 | rebuilt | today | 131 | 18 | 18 | 9 | 5 | 1/5 | 1/1 | 18 | 12 | 5 | 3/5 | 3/3 |
| 2026-07-24 | rebuilt | today | 131 | 22 | 22 | 8 | 5 | 0/5 | 0/0 | 22 | 14 | 5 | 0/5 | 0/0 |
| 2026-07-27 | rebuilt | today | 131 | 26 | 26 | 10 | 5 | 0/5 | 0/0 | 26 | 17 | 5 | 0/5 | 0/0 |
| 2026-07-28 | rebuilt | today | 131 | 17 | 17 | 3 | 3 | 0/1 | 0/0 | 17 | 6 | 5 | 1/4 | 1/1 |
| 2026-07-29 | rebuilt | today | 131 | 18 | 18 | 5 | 5 | 2/4 | 0/2 | 18 | 11 | 5 | 3/4 | 1/3 |
| 2026-07-30 | rebuilt | today | 131 | 6 | 6 | 4 | 4 | 2/4 | 1/2 | 6 | 5 | 5 | 3/5 | 2/3 |
| 2026-07-31 | rebuilt | today | 131 | 8 | 8 | 3 | 3 | 1/3 | 1/1 | 8 | 5 | 5 | 3/5 | 2/3 |
| 2026-08-03 | rebuilt | today | 131 | 9 | 9 | 2 | 2 | 1/2 | 1/1 | 9 | 4 | 4 | 3/4 | 3/3 |
| 2026-08-04 | rebuilt | today | 131 | 19 | 19 | 1 | 1 | 0/1 | 0/0 | 19 | 11 | 5 | 4/5 | 4/4 |
| 2026-08-05 | rebuilt | today | 131 | 14 | 14 | 0 | 0 | 0/0 | 0/0 | 14 | 6 | 5 | 4/5 | 4/4 |
| 2026-08-06 | rebuilt | today | 131 | 17 | 17 | 0 | 0 | 0/0 | 0/0 | 17 | 11 | 5 | 4/5 | 3/4 |
| 2026-08-07 | rebuilt | today | 131 | 13 | 13 | 0 | 0 | 0/0 | 0/0 | 13 | 5 | 5 | 4/5 | 3/4 |
| 2026-08-10 | rebuilt | today | 131 | 17 | 17 | 0 | 0 | 0/0 | 0/0 | 17 | 12 | 5 | 2/3 | 2/2 |
| 2026-08-11 | rebuilt | today | 131 | 15 | 15 | 0 | 0 | 0/0 | 0/0 | 15 | 9 | 5 | 3/5 | 3/3 |
| 2026-08-12 | rebuilt | today | 131 | 14 | 14 | 0 | 0 | 0/0 | 0/0 | 14 | 9 | 5 | 4/5 | 4/4 |
| 2026-08-13 | rebuilt | today | 131 | 17 | 17 | 0 | 0 | 0/0 | 0/0 | 17 | 9 | 5 | 2/4 | 2/2 |
| 2026-08-14 | rebuilt | stored | 131 | 12 | 12 | 1 | 1 | 0/0 | 0/0 | 12 | 8 | 5 | 3/4 | 3/3 |
| 2026-08-17 | rebuilt | stored | 131 | 9 | 9 | 1 | 1 | 1/1 | 0/1 | 9 | 6 | 5 | 5/5 | 3/5 |
| 2026-08-18 | rebuilt | stored | 131 | 16 | 16 | 1 | 1 | 0/1 | 0/0 | 16 | 9 | 5 | 2/5 | 1/2 |
| 2026-08-19 | rebuilt | stored | 131 | 23 | 23 | 4 | 4 | 1/3 | 1/1 | 23 | 18 | 5 | 1/4 | 1/1 |
| 2026-08-20 | rebuilt | stored | 131 | 19 | 19 | 4 | 4 | 0/4 | 0/0 | 19 | 13 | 5 | 1/3 | 1/1 |
| 2026-08-21 | rebuilt | stored | 131 | 15 | 15 | 4 | 4 | 0/4 | 0/0 | 15 | 10 | 5 | 2/5 | 2/2 |
| 2026-08-24 | rebuilt | stored | 131 | 12 | 12 | 2 | 2 | 0/2 | 0/0 | 12 | 6 | 5 | 3/5 | 3/3 |
| 2026-08-25 | rebuilt | stored | 131 | 10 | 10 | 4 | 4 | 1/4 | 0/1 | 10 | 7 | 5 | 1/5 | 0/1 |
| 2026-08-26 | rebuilt | stored | 131 | 12 | 12 | 1 | 1 | 1/1 | 0/1 | 12 | 6 | 5 | 3/5 | 2/3 |
| 2026-08-27 | rebuilt | stored | 131 | 9 | 9 | 2 | 2 | 0/2 | 0/0 | 9 | 6 | 5 | 1/4 | 0/1 |
| 2026-08-28 | rebuilt | stored | 131 | 10 | 10 | 2 | 2 | 0/2 | 0/0 | 10 | 6 | 5 | 1/5 | 1/1 |
| 2026-08-31 | rebuilt | stored | 131 | 16 | 16 | 4 | 4 | 2/4 | 2/2 | 16 | 9 | 5 | 3/5 | 2/3 |
| 2026-09-01 | rebuilt | stored | 131 | 11 | 11 | 1 | 1 | 1/1 | 1/1 | 11 | 8 | 5 | 2/5 | 2/2 |
| 2026-09-02 | rebuilt | stored | 131 | 17 | 17 | 5 | 5 | 1/5 | 0/1 | 17 | 13 | 5 | 3/5 | 2/3 |
| 2026-09-03 | rebuilt | stored | 131 | 18 | 18 | 4 | 4 | 0/4 | 0/0 | 18 | 16 | 5 | 2/5 | 2/2 |
| 2026-09-04 | rebuilt | stored | 131 | 13 | 13 | 2 | 2 | 1/2 | 1/1 | 13 | 8 | 5 | 3/5 | 0/3 |
| 2026-09-08 | rebuilt | stored | 131 | 5 | 5 | 1 | 1 | 1/1 | 1/1 | 5 | 4 | 4 | 3/4 | 2/3 |
| 2026-09-09 | rebuilt | stored | 131 | 9 | 9 | 0 | 0 | 0/0 | 0/0 | 9 | 5 | 5 | 4/5 | 3/4 |
| 2026-09-10 | rebuilt | stored | 131 | 7 | 7 | 0 | 0 | 0/0 | 0/0 | 7 | 5 | 5 | 2/5 | 1/2 |
| 2026-09-11 | rebuilt | stored | 131 | 11 | 11 | 0 | 0 | 0/0 | 0/0 | 11 | 9 | 5 | 1/5 | 0/1 |
| 2026-09-14 | rebuilt | stored | 131 | 18 | 18 | 1 | 1 | 0/1 | 0/0 | 18 | 15 | 5 | 1/5 | 0/1 |
| 2026-09-15 | rebuilt | stored | 131 | 11 | 11 | 2 | 2 | 0/2 | 0/0 | 11 | 9 | 5 | 1/5 | 1/1 |
| 2026-09-16 | rebuilt | stored | 131 | 7 | 7 | 3 | 3 | 1/2 | 1/1 | 7 | 6 | 5 | 2/4 | 2/2 |
| 2026-09-17 | rebuilt | stored | 131 | 13 | 13 | 3 | 3 | 1/3 | 1/1 | 13 | 11 | 5 | 2/5 | 2/2 |
| 2026-09-18 | rebuilt | stored | 131 | 7 | 7 | 1 | 1 | 0/1 | 0/0 | 7 | 5 | 5 | 3/5 | 1/3 |
| 2026-09-21 | rebuilt | stored | 131 | 9 | 9 | 2 | 2 | 1/2 | 1/1 | 9 | 7 | 5 | 1/4 | 0/1 |
| 2026-09-22 | rebuilt | stored | 131 | 8 | 8 | 3 | 3 | 0/2 | 0/0 | 8 | 7 | 5 | 2/4 | 2/2 |
| 2026-09-23 | rebuilt | stored | 131 | 5 | 5 | 2 | 2 | 0/2 | 0/0 | 5 | 4 | 4 | 2/4 | 1/2 |
| 2026-09-24 | rebuilt | stored | 131 | 5 | 5 | 1 | 1 | 1/1 | 1/1 | 5 | 3 | 3 | 2/3 | 2/2 |
| 2026-09-25 | rebuilt | stored | 131 | 9 | 9 | 1 | 1 | 1/1 | 1/1 | 9 | 5 | 5 | 3/5 | 3/3 |
| 2026-09-28 | rebuilt | stored | 131 | 6 | 6 | 2 | 2 | 1/2 | 1/1 | 6 | 5 | 5 | 3/5 | 3/3 |
| 2026-09-29 | rebuilt | stored | 131 | 4 | 4 | 1 | 1 | 1/1 | 1/1 | 4 | 3 | 3 | 2/3 | 2/2 |
| 2026-09-30 | rebuilt | stored | 131 | 3 | 3 | 0 | 0 | 0/0 | 0/0 | 3 | 2 | 2 | 2/2 | 2/2 |
| 2026-10-01 | rebuilt | stored | 131 | 4 | 4 | 0 | 0 | 0/0 | 0/0 | 4 | 3 | 3 | 1/3 | 1/1 |
| 2026-10-02 | rebuilt | stored | 131 | 11 | 11 | 4 | 4 | 1/4 | 1/1 | 11 | 9 | 5 | 2/5 | 2/2 |
| 2026-10-05 | rebuilt | stored | 131 | 13 | 13 | 3 | 3 | 1/2 | 1/1 | 13 | 10 | 5 | 0/4 | 0/0 |
| 2026-10-06 | rebuilt | stored | 131 | 10 | 10 | 1 | 1 | 0/1 | 0/0 | 10 | 7 | 5 | 1/5 | 1/1 |
| 2026-10-07 | rebuilt | stored | 131 | 12 | 12 | 1 | 1 | 0/1 | 0/0 | 12 | 7 | 5 | 3/4 | 3/3 |
| 2026-10-08 | rebuilt | stored | 131 | 10 | 10 | 1 | 1 | 0/1 | 0/0 | 10 | 5 | 5 | 2/5 | 1/2 |
| 2026-10-09 | rebuilt | stored | 131 | 10 | 10 | 2 | 2 | 1/2 | 0/1 | 10 | 7 | 5 | 1/4 | 1/1 |
| 2026-10-12 | rebuilt | stored | 131 | 9 | 9 | 1 | 1 | 0/1 | 0/0 | 9 | 6 | 5 | 1/5 | 1/1 |
| 2026-10-13 | rebuilt | stored | 131 | 7 | 7 | 0 | 0 | 0/0 | 0/0 | 7 | 5 | 5 | 1/5 | 1/1 |
| 2026-10-14 | rebuilt | stored | 131 | 8 | 8 | 2 | 2 | 1/2 | 1/1 | 8 | 4 | 4 | 2/3 | 2/2 |
| 2026-10-15 | rebuilt | stored | 131 | 4 | 4 | 3 | 3 | 1/1 | 1/1 | 4 | 4 | 4 | 1/2 | 1/1 |
| 2026-10-16 | rebuilt | stored | 131 | 4 | 4 | 1 | 1 | 0/1 | 0/0 | 4 | 2 | 2 | 0/2 | 0/0 |
| 2026-10-19 | rebuilt | stored | 131 | 1 | 1 | 1 | 1 | 0/1 | 0/0 | 1 | 1 | 1 | 0/1 | 0/0 |
| 2026-10-20 | rebuilt | stored | 131 | 2 | 2 | 1 | 1 | 1/1 | 0/1 | 2 | 1 | 1 | 1/1 | 0/1 |
| 2026-10-21 | rebuilt | stored | 131 | 7 | 7 | 2 | 2 | 1/2 | 1/1 | 7 | 3 | 3 | 1/3 | 1/1 |
| 2026-10-22 | rebuilt | stored | 131 | 5 | 5 | 1 | 1 | 0/0 | 0/0 | 5 | 1 | 1 | 0/0 | 0/0 |
| 2026-10-23 | rebuilt | stored | 131 | 6 | 6 | 2 | 2 | 1/2 | 1/1 | 6 | 2 | 2 | 1/2 | 1/1 |
| 2026-10-26 | rebuilt | stored | 131 | 9 | 9 | 2 | 2 | 0/1 | 0/0 | 9 | 6 | 5 | 0/4 | 0/0 |
| 2026-10-27 | rebuilt | stored | 131 | 3 | 3 | 0 | 0 | 0/0 | 0/0 | 3 | 2 | 2 | 1/2 | 1/1 |
| 2026-10-28 | rebuilt | stored | 131 | 8 | 8 | 1 | 1 | 0/0 | 0/0 | 8 | 7 | 5 | 3/4 | 2/3 |
| 2026-10-29 | rebuilt | stored | 131 | 6 | 6 | 1 | 1 | 0/0 | 0/0 | 6 | 4 | 4 | 2/3 | 1/2 |
| 2026-10-30 | rebuilt | stored | 131 | 8 | 8 | 3 | 3 | 1/2 | 1/1 | 8 | 6 | 5 | 2/5 | 1/2 |
| 2026-11-02 | rebuilt | stored | 131 | 6 | 6 | 0 | 0 | 0/0 | 0/0 | 6 | 2 | 2 | 0/2 | 0/0 |
| 2026-11-03 | rebuilt | stored | 131 | 7 | 7 | 1 | 1 | 1/1 | 0/1 | 7 | 2 | 2 | 2/2 | 0/2 |
| 2026-11-04 | rebuilt | stored | 131 | 12 | 12 | 2 | 2 | 0/1 | 0/0 | 12 | 4 | 4 | 0/3 | 0/0 |
| 2026-11-05 | rebuilt | stored | 131 | 7 | 7 | 5 | 5 | 0/5 | 0/0 | 7 | 5 | 5 | 0/5 | 0/0 |
| 2026-11-06 | rebuilt | stored | 131 | 9 | 9 | 4 | 4 | 3/4 | 2/3 | 9 | 4 | 4 | 3/4 | 2/3 |
| 2026-11-09 | rebuilt | stored | 131 | 17 | 17 | 7 | 5 | 1/5 | 1/1 | 17 | 9 | 5 | 1/5 | 1/1 |
| 2026-11-10 | rebuilt | stored | 131 | 24 | 24 | 12 | 5 | 0/5 | 0/0 | 24 | 15 | 5 | 2/5 | 2/2 |
| 2026-11-11 | rebuilt | stored | 131 | 21 | 21 | 3 | 3 | 1/2 | 1/1 | 21 | 10 | 5 | 1/4 | 1/1 |
| 2026-11-12 | rebuilt | stored | 131 | 12 | 12 | 1 | 1 | 0/1 | 0/0 | 12 | 9 | 5 | 1/5 | 1/1 |
| 2026-11-13 | rebuilt | today | 131 | 13 | 13 | 1 | 1 | 1/1 | 1/1 | 13 | 6 | 5 | 3/5 | 2/3 |
| 2026-11-16 | stored | today | 131 | 5 | 5 | 0 | 0 | 0/0 | 0/0 | 5 | 1 | 1 | 0/1 | 0/0 |
| 2026-11-17 | stored | today | 131 | 6 | 6 | 1 | 1 | 1/1 | 1/1 | 6 | 5 | 5 | 5/5 | 4/5 |
| 2026-11-18 | stored | today | 131 | 14 | 14 | 2 | 2 | 2/2 | 1/2 | 14 | 12 | 5 | 4/5 | 3/4 |
| 2026-11-19 | stored | today | 131 | 14 | 14 | 8 | 5 | 5/5 | 3/5 | 14 | 12 | 5 | 5/5 | 2/4 |
| 2026-11-20 | stored | today | 131 | 12 | 12 | 11 | 5 | 3/5 | 2/3 | 12 | 11 | 5 | 5/5 | 4/5 |
| 2026-11-23 | stored | today | 131 | 23 | 23 | 21 | 5 | 2/5 | 1/2 | 23 | 21 | 5 | 2/5 | 1/1 |
| 2026-11-24 | stored | today | 131 | 34 | 34 | 31 | 5 | 0/3 | 0/0 | 34 | 32 | 5 | 1/5 | 1/1 |
| 2026-11-25 | stored | stored | 131 | 41 | 41 | 36 | 5 | 1/4 | 1/1 | 41 | 39 | 5 | 0/3 | 0/0 |
| 2026-11-27 | stored | today | 131 | 39 | 39 | 26 | 5 | 0/5 | 0/0 | 39 | 34 | 5 | 0/4 | 0/0 |
| 2026-11-30 | stored | today | 131 | 28 | 28 | 11 | 5 | 1/5 | 1/1 | 28 | 23 | 5 | 0/5 | 0/0 |
| 2026-12-01 | stored | today | 131 | 20 | 20 | 5 | 5 | 2/5 | 2/2 | 20 | 15 | 5 | 3/5 | 2/2 |
| 2026-12-02 | stored | stored | 131 | 32 | 32 | 7 | 5 | 1/4 | 0/0 | 32 | 24 | 5 | 2/4 | 0/0 |

**Population A by session** (the Diversifier, real book-nights; a book's own held and pending names are not its candidates)

| Night | Book | Holdings | Valid | Usable | Pass | Watch | Close-q / meas. | Fw |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-23 | the founder's book | invested | 23 | 23 | 21 | 5 | 4/5 | 1/4 |
| 2026-11-24 | the founder's book | invested | 34 | 34 | 32 | 5 | 0/5 | 0/0 |
| 2026-11-25 | the founder's book | invested | 41 | 41 | 39 | 5 | 1/4 | 1/1 |
| 2026-11-27 | the founder's book | invested | 36 | 36 | 31 | 5 | 0/4 | 0/0 |
| 2026-11-30 | the founder's book | invested | 27 | 27 | 22 | 5 | 3/5 | 3/3 |
| 2026-12-01 | the founder's book | invested | 20 | 20 | 15 | 5 | 2/5 | 2/2 |
| 2026-12-02 | the founder's book | invested | 30 | 30 | 22 | 5 | 2/5 | 0/0 |
| 2026-12-02 | book 3 | cash only | 32 | 32 | 24 | 5 | 2/4 | 0/0 |

---

## 6. The three readings (§7)

**In plain terms.** The three readings were set before the run, and none of them holds. Neither card is too quiet. The prior high leaves at least 1 in 4 plans at 1 to 1 or better. No single gate removes more than 8 in 10 valid pullbacks.

| Reading | Trend Follower | Diversifier, all-cash start | Diversifier, real book-nights |
|---|---|---|---|
| R1. Watchlist empty on more than half the units | **Not true**: 21 of 119 nights (17.6%) | **Not true**: 0 of 119 | **Not true**: 0 of 8 book-nights |
| R2. Fewer than 1 in 4 measurable close plans at least 1 to 1 | **Not true**: 74 of 242 (30.6%) | **Not true**: 230 of 499 (46.1%) | **Not true**: 14 of 37 (37.8%) |
| R3. A single gate alone removes more than 8 in 10 valid pullbacks | **Not true**: the most is the "rising" trend gate, 891 of 1,499 (59.4%) | **Not true**: the most is sector leadership, 492 of 1,499 (32.8%) | **Not true**: the most is sector leadership, 37 of 243 (15.2%). On invested book-nights the overlap gate removes 0 of 211. |

No change to a card or a setting is proposed.

---

## 7. Production paths read

**In plain terms.** Production was read once, through the read-only proxy (`scripts/experiments/directions-paper-test/lib.mjs readOnlyDb`), which has no write method. The dry runs read nothing from production. The later steps read the run's own saved copy of that read.

| Path | Reads | What |
|---|---|---|
| `mandateUniverseSnapshots/{night}_close` | 119 document reads | The drafting close's priced list, per night |
| `setupEvidence` | 1 query, field-masked; 2,964 documents | The stored setup records. 1,572 were kept: the window's nights, the current rule set, the list's names. |
| `practiceFieldBooks/_registry` | 1 | The open books |
| `mandates/{book}` | 3 | Each book's archetype, owner and creation time |
| `mandates/{book}/epochs` | 3 queries, field-masked | Each epoch's archetype |
| `mandates/{book}/dailyRows` | 3 queries, field-masked | The ideas open at each close |
| `mandates/{book}/ideas` | 3 queries, field-masked | Each idea's entry and names |
| `mandates/{book}/ideas/{idea}/rows` | 8 queries | Quantities and marks at each close; the inception row's legs |

Local files read:
- the main checkout's `.env.local`, parsed in place for this process only, with each key confirmed by name;
- the cockpit week-1 labels dump, to identify the founder's book (the uid stays in memory);
- the setup count's replay (`run-20261117/replay.json`), for the cross-check.

No value, uid or book id was printed, copied, logged or committed. Every written file was scanned for each id read before it was written.

---

## 8. The checks on the code

**In plain terms.** 63 test rows check the definitions against the cards' own worked example and the prompt's edges, and prove that stage 1 cannot see a later bar. A battery of 30 planted bugs then tested whether those rows notice when the code is wrong. 29 were caught. The one that was not cannot change a result: the store's own window already does that job.

- **The rows (`baseCards.test.js`, 63):**
  - The card's example: S = $97.60 and T = $104.00, giving 1.67 to 1 at the close, exactly 1 to 1 at $100.80, and under 1 to 1 at $101.50.
  - An exact non-dyadic boundary (4.77 and 2.2: 6.875 qualifies, 6.876 does not).
  - The Diversifier's example: overlap 0.78 against 0.21.
  - 61 matched closes against 60.
  - The three readings at their exact thresholds.
  - The funnel, the gate tallies and the overlap test.
  - The 9:55 instant in winter and summer, with no neighbouring bar.
  - The split check's three outcomes.
  - The review's fixes.
- **No look-ahead (rule 10), shown by structure:**
  - Stage 1 reads every series through `cutAt`, which keeps only rows dated on or before the night.
  - Rows after the night tripled, or removed, give the same record byte for byte. A control, a row on the night changed, does change it. The night is chosen as the first autumn night with a valid pullback, so the proof exercises the readings.
  - Stage 1's imports are pinned.
  - Stage 2 reads stage 1's records back from disk.
- **The battery** ran in its own snapshot of the final commit, with each mutant judged by vitest's exit code and a load failure counted as broken, not killed. Of 30 mutants, **29 were killed, 1 survived, 0 broke**:
  - in `cards.mjs`: 19 mutants;
  - in `stage1.mjs`: 4;
  - in `counts.mjs`: 6;
  - in `prices.mjs`: 1.
- **The survivor: the evaluator handed rows after the night.**
  - It is equivalent. The store's chain cuts the series itself: `replayOne` keeps rows dated up to `requestWindowOf(session).to` (`storeReplay.mjs:35`), and that is the session itself (`api/_utils/setupEvidence/acquire.js:58`).
  - Every row of the look-ahead test reaches the mutated line.
- **One earlier mutant was redesigned.** The first battery's "1-to-1 compare in floating point" survived because it still subtracted in exact decimal. The true floating-point mutant, which subtracts in doubles, is killed by the 4.77/2.2 row; the final battery carries that version.
- **ESLint is clean on the folder.** The full Linux suite and `lint:gate` results are in §12.

---

## 9. The review

**In plain terms.** One reviewer read the code and one refuter tried to disprove each finding, each in its own snapshot. Most findings were about what the counts kept apart. One was a stage-2 crash and one a split check read wrongly. All confirmed ones were fixed before any count was computed, except labels and columns, which changed after and are listed.

| # | Finding | Refuter | What was done |
|---|---|---|---|
| 1 | Population A's book-nights with unknown holdings counted as empty watchlists (R1) and inside R3 | Confirmed | Counted only on known book-nights, the unknown ones beside (`counts.mjs:165`). None were unknown here. |
| 2 | "Captured late" never counted apart in the funnel or the plans | Partly | Each valid pullback carries its own label (stored on time, stored late, capture time unknown, rebuilt), counted apart (`counts.mjs:42`) |
| 3 | A night with any stored record counted as "stored" | Confirmed | The per-input split above. No night here was mixed. |
| 4 | Stage 2 threw on a stored valid pullback with no daily series | Confirmed | The split check returns "unknown" with no series. No daily request failed here. |
| 5 | An unknown split check read as "no split" | Confirmed | Three outcomes (`prices.mjs:61`); "basis unknown" counted beside, never a failed plan. None here. |
| 6 | The first window across all valid pullbacks covers only fetched stocks | Partly | Kept, by rule 5; stated as not like for like (§4, item 4) |
| 7 | A book's current archetype used for all its nights | Refuted | An idea book has one epoch, written at creation |
| 8 | Captured late dropped the seconds | Confirmed | Compared to the millisecond. No stored record changed class (131 late either way). |
| 9 | The fill check's label with no record; no population A by session; population A's list size counted taken names; the taken set narrower than the product's | Confirmed | Label, rows and list size fixed. The taken set is unchanged, because the fix needs a second production read; on this data the two sets are equal (§4, item 3). |
| A | The official open's missing prices not shown beside its share | (refuter) | Columns added (`3c104fc7`) |
| B | A failed 5-minute request labelled "never on a watchlist" | (refuter) | Its own class, "fetch failed" (`3c104fc7`) |

---

## 10. The limits

**In plain terms.** Everything here is rebuilt after the fact from bars as the provider serves them today. Only 8 nights of real Diversifier books exist. Nothing was traded.

- **No watchlist was stored, so every watchlist is rebuilt.** Each is what the card's gates and ranking give on the night's data, not a record of a desk's screen.
- **The first-window price is rebuilt from 5-minute bars.** It is the close of the bar starting 9:55 am Eastern, fetched today. Against the 13 real fills that could be compared, the paid price differed from it by a median of +0.12%, ranging from −0.63% to +0.77%.
- **The relative-strength readings are rebuilt, and the provider may have revised bars since.**
  - On the 1,572 stored records, the stored and rebuilt verdicts and pattern lists all agree.
  - C agrees exactly on 1,570 and H on 1,566.
  - L agrees on 1,403, the largest difference 2.3%. A (the ATR) agrees on 986, the largest difference 6.9%.
- **Today's sector map stands in for the night's own,** for both the fund and the Diversifier's sector vocabulary. **Today's candidate list stands in on 53 of the 119 nights.** On the other 66 the stored list was read, and it matched today's name for name.
- **The real Diversifier book-nights are few:** 8 in all. The founder's book has 7 invested nights; book 3 has 1 all-cash night. The overlap test rests on 7 book-nights of one book.
- **No desk chose or passed, nothing was sized or filled, and no trade was followed after entry.** A plan "qualifying" means its reward to the prior high is at least its risk to the stop at that price. It says nothing about what happened next.
- **The last night's first window is mostly missing.** The 5-minute bars for the morning of 3 Dec had been published for 30 of the 110 fetched stocks when they were fetched (6:47 to 6:49 pm Central). All 20 "no 9:55 bar" cases across valid pullbacks fall on 2 Dec. Each stock was asked once (rule 5), so this was not repaired. 4 of the 14 close-qualified watchlist plans of population A are among them.
- **AAPL has no 5-minute bars:** its one request failed (above).

---

## 11. Surprises

**In plain terms.** The overlap test never came close to its cutoff. The Trend Follower's own ranking lowers its 1-to-1 share. The stored list never differed from today's.

- **The 0.75 overlap test never bit.** The highest overlap on any invested book-night was 0.508; the median was 0.326. The founder's book's holdings did not move closely enough with any candidate for the test to matter.
- **Ranking by the strongest relative strength picks the most extended pullbacks.**
  - The Trend Follower's watchlist had a lower 1-to-1 share at the close (30.6%) than the field it chose from (47.9%).
  - Its names had already reached the prior high more often (10.7% against 4.1%).
- **The stored list was identical to today's on all 66 nights it exists,** so the list in effect never changed over the window.
- **The rebuilt ATR differs from the stored one on more than a third of stored records,** by up to 6.9%. Yet the verdicts never differ. Revised bars move the levels, not the setups.
- **The provider had published 3 Dec's 5-minute bars for only 30 of 110 stocks** by about 6:48 pm Central that evening.
- **The first 5-minute probe failed at transport** after 12 idle minutes, though the function itself reaches well past the window's start.

---

## 12. The full suite, the merged tree and the readable file

**In plain terms.** The first full Linux suite had one red row, the registry census. On the founder's ruling (Q-2) the reader is now listed there. `main` had moved by then, so it was merged in. On the merged tree with the listing, the full suite has no failing row.

- **The first full suite** ran on `6f3e3e11` (the commit that added this report), in WSL, with `TZ=UTC` and 8 workers.
  - 42,321 rows: 42,091 passed, 1 failed, 229 pending. It took 408 s.
  - The one failure was `api/_utils/practiceField/registryPresence.test.js` row 2, described at the top.
  - The experiment's own rows passed: `baseCards.test.js` (63) and `setupEvidenceImportGuard.test.js` (75).
  - The lint gate (`npm run lint:gate`) passed on `6f3e3e11` and on `6a6e0642`.
- **The merge.** By 4 Dec, `main` had moved from `68ca146f` to `f7084ca5` (PRs #1156–#1158, the chart's rule strip and setup levels). It was merged into this branch.
  - Every file `main` changed is under `src/` or `docs/`.
  - None of them is imported by the experiment's scripts, which import only from `api/` and `scripts/`.
  - So the merge changes no input to the counts.
- **The census listing**, on the founder's ruling:
  - With nothing planted, the census file passes all 10 rows.
  - Each of four planted bugs turned row 2 red: the read turned into a set, a write added beside the read, the read no longer a `.get()`, and the listing removed.
- **The full suite on the merged tree with the listing** ran on `59e5b40f`, in WSL, with `TZ=UTC` and 8 workers.
  - 42,587 rows: 42,358 passed, **0 failed**, 229 pending. It took 409 s.
  - The census file passed all 10 of its rows. The experiment's own rows passed too: `baseCards.test.js` (63) and `setupEvidenceImportGuard.test.js` (75).
- **The commit that adds these results** changes only this report's text, so the suite was not run again. The lint gate ran on that commit before the push.

**The readable file** is local and not committed: `scripts/output/base-cards-first-measurement/run-20261203/BASE_CARDS_FOR_THE_FOUNDER.md`. It names stocks and the founder's book's holdings (rule 11) and has:
- "How to read this";
- one page per card and population, with the archetype chat's two questions answered;
- ten example nights per card, chosen by position (nights 1, 14, 27 … 119), with each name's close, stop, target and ratio at the close, 10:00 and the open, and what happened;
- the Diversifier's real book-nights, with holdings and each night's first-ranked name;
- the check of the reconstructed price, fill by fill.

---

## 13. Founder questions

**In plain terms.** Two questions, both ruled by the founder on 4 Dec. There is no re-fetch, and the reader is listed in the registry census.

- **Q-1. Re-fetch 3 Dec's 5-minute bars? Ruled: no re-fetch.** The counts stand as they are, with the last night's first window and those 11 fills missing.

  The question as asked: For 80 of the 110 fetched stocks, the morning of 3 Dec was not yet published when the bars were fetched. The last night's first window (2 Dec, then 10:00 on 3 Dec) is therefore missing for most stocks: 4 of population A's 14 close-qualified watchlist plans, and 11 of the 24 real fills in the check. A re-fetch would be a second request per stock, which rule 5 forbids. The counts stand as they are unless the founder rules otherwise.
- **Q-2. The registry census (`registryPresence.test.js` row 2): list this reader, or change it? Ruled: the first option, built.** Row 2 lists the reader by exact filename, with the reason that it reads the registry and never writes it. It also pins the reader to a `.get()` of the registry and to no write of it. The reader is unchanged.

  The question as asked: the row is red because `readProduction.mjs` names `practiceFieldBooks/_registry` to read the live books. Rule 2 did not allow listing it. There are two ways to turn the row green:
  - **List the reader in row 2 by its exact filename**, `scripts/experiments/base-cards-first-measurement/readProduction.mjs`, with a reason line like the founder script's ("reads the registry, never writes it"). Like the other readers, it would get a row assertion that it never writes the registry.
  - **Rewrite the reader** so it finds the live books another way, for example the idea-book mandates by status. That would need a second production read before the counts could be re-made.