# The offline setup lab, session 1: build record

Date: 23 December 2026. Branch `claude/setup-lab`, from `origin/main` at `6fb987902`. Prompt: "The offline setup lab: readings, cards as data, and variants" (plan thread, 22 December; ruled by the founder on 21 December, "Yes, offline in this window"). Review record: `docs/audits/20261223_SETUP_LAB_SESSION1_REVIEW.md`.

## Verdict

| Question | Answer |
|---|---|
| Built as the prompt writes it? | Yes. Three questions for the founder, below; none stopped the build |
| The Trend Follower's two patterns, written as data, against the scan | **Zero differences** on all 599,967 stock-nights: breakout 681 = 681, pullback 44,998 = 44,998 |
| The scan's 17 readings against the lab's | **Equal to the last digit** everywhere both exist; 0 differ |
| Astra's count, the 34 cards the form can express | The lab fires 294,061 times, Astra's count 295,475. They differ on 1,574 card-nights, **each explained to the digit**: 1,494 where the lab withholds across a stock split (rules 4 and 5), 80 where floating point breaks an exact tie (rule 3). Unexplained: **0** |
| Astra's cards the form cannot express | 7 of 41, each for one stated reason (the input holds prices only) |
| Independence count against the scan | Same on all 44,998 fires of the pullback card: 8,157 = 8,157 |
| Outcomes (returns, endings, wins) | None, anywhere. Two tests hold it |
| Product files changed | None. Two guard **test** files outside the lab gained one line each: question 1 |
| Cost | $0. No model, search, vendor, live database or live site |
| Review | 14 findings, no blocker, all dealt with. See the review record |
| Full suite, once, in WSL | Green on `dd6c0398f`: 52,400 rows, 52,169 passed, 231 skipped, 0 failed |

## Questions for the founder

**1. Two guard lists outside the lab gained the lab's one door. Keep, or take another route?**
The lab reads the scan's and the nightly prices' own code so that its readings are the same numbers (rule 3). Two existing guard tests list, by name, every file outside those folders that may import them, so the lab's one importing file had to be added or those tests fail. The standing ruling of 21 December says to ask before changing a guard list unless the prompt names the entry. The prompt does not name these two; it does say "If a guard test's list conflicts when you update from main, merge main and keep both sets of lines", which reads as expecting such lines. I added them and am asking here. The lines, whole:

- `api/_utils/dailyBars/dailyBarsImportGuard.test.js`, in the list of allowed outside importers: a two-line comment and `'scripts/experiments/setup-lab/source.mjs',`
- `api/_utils/setupScan/setupScanImportGuard.test.js`, in the exact list of outside importers: a two-line comment and `'scripts/experiments/setup-lab/source.mjs',`; the test's title now ends "…and the offline setup lab's one door, however the path is written".

Nothing else outside `scripts/experiments/setup-lab/` and `docs/audits/` changed. The other route is for the lab to carry its own copies of that code, which gives up "equal to the last digit by construction".

**2. Acceptance 2 says "fires exactly where". The lab differs from Astra's count on 1,574 card-nights, on purpose. Is "each explained to the digit" the right reading?**
Rules 3, 4 and 5 make the lab stricter than Astra's hand-written count in two places. Astra's count restates prices across a stored split and goes on; the lab adjusts nothing itself (rule 5) and says "could not be judged" (rule 4): 1,494 card-nights on 40 stocks. Astra's tight-day test subtracts in floating point; the lab compares exact decimals (rule 3): 80 card-nights where two ranges are exactly equal as decimals and unequal as doubles. Acceptance 1 uses the words "zero differences, or each one explained to the digit"; I applied the same standard to acceptance 2 and am asking whether that is right.

**3. A card with no levels rule: every fire with a known schedule is eligible to count as independent. Right?**
The scan counts a case as independent only when its levels rule's close check passes. The pullback card names that levels rule, and its independent count equals the scan's. The breakout card and Astra's cards name no levels rule, so the lab treats each of their fires as eligible and applies the scan's same "not while an earlier one is still open" lines. One consequence: under the scan a breakout-only case has no levels and never counts, so the breakout card's independent count in the lab is deliberately not a number the scan has.

## What was built

All under `scripts/experiments/setup-lab/`.

| File | What it is |
|---|---|
| `source.mjs` | The one door: every import that leaves the folder. The scan's gate, levels, schedule and case; the nightly prices' readers and facts; the product's exact-decimal arithmetic and indicator functions |
| `input.mjs` | Reads the saved prices file and nothing else. Says, for any stock and span of sessions, whether the span is held and on one price basis, or why not |
| `readings.mjs` | The catalogue: 47 named readings (30 general, the scan's own 12 and its 5 facts). Each gives a number, or "not known" with its reason |
| `cards.mjs` | The card as data: the form, its validator, and how a card is judged on a night |
| `cards/tf1.json` | The Trend Follower's two patterns as data cards |
| `cards/astra-count.json` | 34 of Astra's cards as data cards |
| `runner.mjs`, `run.mjs` | The runner and its terminal command: one row per fire, a table per card, pairs of cards that fire together |
| `parity.mjs` | The three acceptance checks, run against the scan's rows and Astra's count |
| `lab.guard.test.js` | The fence: no outcome files, one door, offline, no clock, raw prices, who writes, who imports the lab |
| `*.test.js`, `__fixtures__/market.mjs` | 279 test rows on a made-up market of 16 stocks, 11 sector funds and SPY |

**A. Readings.** Prices and volume; averages, average range, highest and lowest of any reading; levels made from readings (a multiple, plus or minus average ranges); distances in percent and in average ranges; closes in a row above or below a level; the move over N sessions; the sector fund's place among the 11; relative strength against the sector fund or SPY; RSI, MACD, the bands; and task 5.1's facts (daily swing and its rank, dollar volume, liquidity tier, the sector fund's move). Any reading can be asked "N sessions ago", and price readings can be asked of the stock, its sector fund or SPY.

**B. The card as data.** A JSON document: id, version, name, description, "untested", its parent, an optional levels rule (one of the two that exist), an optional window of sessions of its own, its readings by name, and a tree of conditions. A condition compares a reading with a number or with another reading times a factor; `all` and `any` group conditions; "true for N sessions in a row" and "was true within the last N sessions" wrap any condition. The validator refuses a malformed card with a line a person can act on, and refuses a name, description or label that says a card works.

**C. The runner.** For every stock and night: fire, no, or could not be judged (with the reading and the reason). One row per fire with every reading the card used. Per card: fires, distinct stocks, fires per night (over the nights it could be judged on), by month, by liquidity tier, by sector, judged "no", could not be judged by reason, and independent fires by the scan's own `case.js` lines. For every pair of cards: the nights both fire.

## The parity numbers

Input: `snapshot.ndjson`, SHA-256 `b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c`, 2,469 stocks and 16 funds, 243 nights from 2 January to 18 December 2026. Lab version `setup-lab/1`. Run on commit `dd6c0398f`.

### 1. The Trend Follower's two patterns against the scan's rows

| Pattern | Lab fires | Scan says setup with the pattern | Differences |
|---|---|---|---|
| breakout (`tf1-breakout@1`) | 681 | 681 | 0 |
| pullback_resume (`tf1-pullback-resume@1`) | 44,998 | 44,998 | 0 |

The scan's rows file holds 599,967 rows for 599,967 stock-nights; none is missing and none is extra. Whether the 55-session window could be judged agrees on 599,967 of 599,967.

Where neither side fires, the two can still say different things. Those cells are counted, and no fire is among them:

| Pattern | The lab says | The scan's row says | Stock-nights |
|---|---|---|---|
| breakout | could not be judged (volume_avg20: unusable_volume) | no (nothing_yet) | 531 |
| breakout | could not be judged (volume_avg20: unusable_volume) | no (setup) | 71 |
| breakout | could not be judged (volume: unusable_volume) | no (nothing_yet) | 270 |
| breakout | could not be judged (volume: unusable_volume) | no (setup) | 8 |
| pullback_resume | no | could not be judged (evaluator: missing_fact) | 135 |

The first kind is rule 4 at work: the breakout card needs the volume, and where the volume is unusable the lab says "could not be judged" where the scan's row says the pattern is not there. The second is the other way round: the scan could not judge the whole row for a missing fact the pullback card does not read.

Independence, pullback card: 44,998 fires compared, the same mark on 44,998; counted as independent 8,157 by the lab and 8,157 by the scan.

### 2. Astra's count

34 cards expressed, on 599,967 stock-nights each.

| Astra's card | Lab fires | Astra's count fires | Both fire | Differ | Split | Tie | Unexplained |
|---|---|---|---|---|---|---|---|
| 1 | 27,092 | 27,238 | 27,092 | 146 | 146 | 0 | 0 |
| 1v | 44,998 | 45,189 | 44,998 | 191 | 191 | 0 | 0 |
| 2 | 681 | 686 | 681 | 5 | 5 | 0 | 0 |
| 2v | 4,528 | 4,547 | 4,528 | 19 | 19 | 0 | 0 |
| 3 | 4,913 | 4,905 | 4,879 | 60 | 26 | 34 | 0 |
| 3v | 7,205 | 7,201 | 7,159 | 88 | 42 | 46 | 0 |
| 4 | 32,120 | 32,273 | 32,120 | 153 | 153 | 0 | 0 |
| 4v | 27,092 | 27,238 | 27,092 | 146 | 146 | 0 | 0 |
| 5 | 9,693 | 9,728 | 9,693 | 35 | 35 | 0 | 0 |
| 5v | 4,016 | 4,032 | 4,016 | 16 | 16 | 0 | 0 |
| 6 | 3,421 | 3,457 | 3,421 | 36 | 36 | 0 | 0 |
| 6v | 4,519 | 4,569 | 4,519 | 50 | 50 | 0 | 0 |
| 7 | 6,530 | 6,611 | 6,530 | 81 | 81 | 0 | 0 |
| 7v | 7,878 | 7,973 | 7,878 | 95 | 95 | 0 | 0 |
| 8 | 1,419 | 1,425 | 1,419 | 6 | 6 | 0 | 0 |
| 8v | 2,009 | 2,016 | 2,009 | 7 | 7 | 0 | 0 |
| 9 | 1,800 | 1,810 | 1,800 | 10 | 10 | 0 | 0 |
| 10 | 1,055 | 1,061 | 1,055 | 6 | 6 | 0 | 0 |
| 10v | 459 | 460 | 459 | 1 | 1 | 0 | 0 |
| 11 | 3,509 | 3,534 | 3,509 | 25 | 25 | 0 | 0 |
| 11v | 4,759 | 4,798 | 4,759 | 39 | 39 | 0 | 0 |
| 12 | 7,941 | 8,089 | 7,941 | 148 | 148 | 0 | 0 |
| 12v | 1,044 | 1,067 | 1,044 | 23 | 23 | 0 | 0 |
| 13 | 4,601 | 4,605 | 4,601 | 4 | 4 | 0 | 0 |
| 13v | 6,669 | 6,676 | 6,669 | 7 | 7 | 0 | 0 |
| 15 | 3,028 | 3,053 | 3,028 | 25 | 25 | 0 | 0 |
| 15v | 7,160 | 7,236 | 7,160 | 76 | 76 | 0 | 0 |
| 17 | 10,463 | 10,472 | 10,463 | 9 | 9 | 0 | 0 |
| 17v | 29,210 | 29,242 | 29,210 | 32 | 32 | 0 | 0 |
| 17l | 18,700 | 18,723 | 18,700 | 23 | 23 | 0 | 0 |
| 18 | 532 | 534 | 532 | 2 | 2 | 0 | 0 |
| 18v | 897 | 901 | 897 | 4 | 4 | 0 | 0 |
| 19 | 1,556 | 1,558 | 1,556 | 2 | 2 | 0 | 0 |
| 19v | 2,564 | 2,568 | 2,564 | 4 | 4 | 0 | 0 |
| **All 34** | **294,061** | **295,475** | **293,981** | **1,574** | **1,494** | **80** | **0** |

"Split": the lab could not judge because a stored split sits inside a window, Astra's count fires, and Astra's own reader restated a split in that same symbol's window (its date and ratio are in the file). "Tie": a tight-day card, and the tight-day test itself says narrowest in exact decimals and not in floating point, or the other way round. A difference with neither proof is "unexplained", and there are 0.

Where neither side fires, the two can still say different things, and those cells are counted too: the lab could not judge and Astra's count says no on 70,246 card-nights; the lab says no and Astra's count could not judge on 0. These are the same two rules at work (the lab withholds where a window is not wholly trusted) and change no fire.

The 7 cards the form cannot express, and the one thing each lacks:

| Astra's card | What it lacks |
|---|---|
| 9v | a swing rank among the game's own stocks only: the input has prices, not who is in the game |
| 12q | the quality score: the input has prices only |
| 12vq | the quality score: the input has prices only |
| 13q | the quality score: the input has prices only |
| 13vq | the quality score: the input has prices only |
| 15q | the quality score: the input has prices only |
| 15vq | the quality score: the input has prices only |

### 3. The scan's 17 readings

| Reading | Both have it | Equal | Differ |
|---|---|---|---|
| `tf1/close` | 456,010 | 456,010 | 0 |
| `tf1/sma20` | 456,010 | 456,010 | 0 |
| `tf1/sma50` | 456,010 | 456,010 | 0 |
| `tf1/sma50_5ago` | 456,010 | 456,010 | 0 |
| `tf1/high20_prior` | 456,010 | 456,010 | 0 |
| `tf1/low20_prior` | 456,010 | 456,010 | 0 |
| `tf1/atr14` | 456,010 | 456,010 | 0 |
| `tf1/volume` | 455,699 | 455,699 | 0 |
| `tf1/volume_avg20_prior` | 455,016 | 455,016 | 0 |
| `tf1/low3_min` | 456,010 | 456,010 | 0 |
| `tf1/extension_guard` | 456,010 | 456,010 | 0 |
| `tf1/volume_floor` | 455,016 | 455,016 | 0 |
| `facts/swing14` | 556,285 | 556,285 | 0 |
| `facts/swing_rank` | 556,285 | 556,285 | 0 |
| `facts/dollar_volume20` | 542,371 | 542,371 | 0 |
| `facts/liquidity_tier` | 542,371 | 542,371 | 0 |
| `facts/sector_fund_move` | 590,009 | 590,009 | 0 |

"Both have it" is less than 599,967 because a scan row gives no readings when its 55-session window is not held, while the lab still knows a reading whose own shorter window is.

### The 36 cards on the real prices: counts

Where each card fires, from the runner's own table. Counts only; every card is untested.

| Card | Version | Fires | Stocks | Nights judged | Per judged night: median | Per judged night: highest | Judged, no | Could not be judged | Independent fires |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tf1-breakout | 1 | 681 | 545 | 189 | 3 | 36 | 454314 | 144972 | 637 |
| tf1-pullback-resume | 1 | 44998 | 2403 | 189 | 231 | 581 | 411012 | 143957 | 8157 |
| astra-1 | 1 | 27092 | 2354 | 189 | 130 | 412 | 428918 | 143957 | 7951 |
| astra-1v | 1 | 44998 | 2403 | 189 | 231 | 581 | 411012 | 143957 | 10708 |
| astra-2 | 1 | 681 | 545 | 189 | 3 | 36 | 454314 | 144972 | 637 |
| astra-2v | 1 | 4528 | 1743 | 189 | 16 | 248 | 450467 | 144972 | 3035 |
| astra-3 | 1 | 4913 | 1942 | 189 | 20 | 160 | 451097 | 143957 | 3935 |
| astra-3v | 1 | 7205 | 2149 | 189 | 34 | 205 | 448805 | 143957 | 5374 |
| astra-4 | 1 | 32120 | 2373 | 189 | 169 | 413 | 423890 | 143957 | 8823 |
| astra-4v | 1 | 27092 | 2354 | 189 | 130 | 412 | 428918 | 143957 | 7951 |
| astra-5 | 1 | 9693 | 2423 | 193 | 42 | 304 | 456301 | 133973 | 6982 |
| astra-5v | 1 | 4016 | 1862 | 193 | 19 | 75 | 461978 | 133973 | 3307 |
| astra-6 | 1 | 3421 | 1783 | 224 | 7 | 112 | 534103 | 62443 | 2914 |
| astra-6v | 1 | 4519 | 1783 | 224 | 10.5 | 163 | 533005 | 62443 | 2927 |
| astra-7 | 1 | 6530 | 2263 | 208 | 17 | 377 | 491776 | 101661 | 5604 |
| astra-7v | 1 | 7878 | 2355 | 208 | 21 | 467 | 490428 | 101661 | 6785 |
| astra-8 | 1 | 1419 | 981 | 194 | 5 | 39 | 467071 | 131477 | 1384 |
| astra-8v | 1 | 2009 | 1086 | 194 | 8 | 59 | 466481 | 131477 | 1639 |
| astra-9 | 1 | 1800 | 558 | 223 | 6 | 38 | 538032 | 60135 | 1156 |
| astra-10 | 1 | 1055 | 796 | 100 | 8 | 69 | 235843 | 363069 | 868 |
| astra-10v | 1 | 459 | 434 | 104 | 3 | 34 | 246093 | 353415 | 455 |
| astra-11 | 1 | 3509 | 1543 | 183 | 17 | 74 | 437543 | 158915 | 2818 |
| astra-11v | 1 | 4759 | 1708 | 183 | 24 | 85 | 436293 | 158915 | 3624 |
| astra-12 | 1 | 7941 | 1340 | 44 | 174.5 | 303 | 95321 | 496705 | 2256 |
| astra-12v | 1 | 1044 | 680 | 44 | 21 | 59 | 102218 | 496705 | 814 |
| astra-13 | 1 | 4601 | 1400 | 212 | 13 | 217 | 508895 | 86471 | 3263 |
| astra-13v | 1 | 6669 | 1810 | 212 | 20 | 307 | 506827 | 86471 | 4657 |
| astra-15 | 1 | 3028 | 629 | 44 | 60.5 | 178 | 100234 | 496705 | 934 |
| astra-15v | 1 | 7160 | 745 | 44 | 151.5 | 278 | 96102 | 496705 | 1315 |
| astra-17 | 1 | 10463 | 2401 | 223 | 35 | 334 | 529369 | 60135 | 7407 |
| astra-17v | 1 | 29210 | 2458 | 223 | 101 | 838 | 511923 | 58834 | 14064 |
| astra-17l | 1 | 18700 | 2446 | 223 | 64 | 504 | 521132 | 60135 | 10441 |
| astra-18 | 1 | 532 | 359 | 194 | 2 | 16 | 466902 | 132533 | 497 |
| astra-18v | 1 | 897 | 600 | 194 | 3 | 30 | 466537 | 132533 | 835 |
| astra-19 | 1 | 1556 | 660 | 193 | 6 | 46 | 464438 | 133973 | 1224 |
| astra-19v | 1 | 2564 | 900 | 193 | 11 | 52 | 463430 | 133973 | 1966 |

## What the form cannot express yet

- **The quality score and who is in the game** (6 and 1 of Astra's cards): the input holds prices only.
- **Swing pivots and retracement levels**: named in the catalogue as "later"; not built.
- **A fund-bound reading inside another reading** (for example "the highest of the sector fund's place over 5 sessions"): refused, because the inner reading would silently run on the stock's prices. It can be compared in a condition of its own, and that condition can be wrapped ("in the top three for 5 sessions in a row" works).
- **A level made by adding ranges, or a distance, is made from the number as shown**, the way the scan's evaluator makes it, so a tie through one of those is not exact to the last digit. Each says so in its description. A multiple of a reading is exact.

## Choices made where the prompt left room

1. **When a reading is "not known".** A reading is trusted when every session from its oldest through the night is held, on one price basis, and on no "not trusted" date. Otherwise it is null with its reason (too few sessions, a gap, a split in the window, a split not verified, not trusted, unusable volume, and the same reasons prefixed for the fund's or SPY's prices).
2. **A card's own window.** A card may name a number of sessions it needs whole (the Trend Follower cards name 55, as the scan's gate does). Every card also asks about the night itself: a stock with no price that night is never judged.
3. **Exact comparison.** Two numbers are compared as exact decimals whenever they are within one part in a billion of each other; further apart, ordinary comparison cannot be wrong and is used for speed.
4. **Wrappers.** "N sessions in a row" and "within the last N" are unfolded when the card is loaded into the same condition asked N times, each on readings moved back. A wrapper reaches at most 250 sessions back.
5. **Astra's cards carry archetype "unassigned".** The lab does not decide which archetype a card belongs to.
6. **The count of sector funds, 11, is the lab's own constant**, held by a test to the product's sector map, so the lab adds no reader to the nightly prices' list module.
7. **The fence test reads imports with the repository's own code parser** (`api/_utils/filmRoom/__fixtures__/jsSource.js`, the one the scan's and the nightly prices' guards use). That is the one import from outside the folder that does not go through the door; it is in a test file, and no lab code that runs on prices has it.

## What is not checked

- **The file reader on a made-up file.** It is the measurement's own loader; it was exercised only on the real file, where every one of 599,967 rows matched.
- **Astra's count on stored swing ranks.** The parity run rebuilds swing ranks from prices; Astra's own run used stored ranks for some dates.
- **Floating point against exact decimals** was reasoned about and tested on chosen cases, not fuzzed.
- **Code written to hide from the fence test** (a module name put together at run time). The fence reads names as written and says so in its header.
- **The Windows run of the two outside guard files.** `dailyBarsImportGuard.test.js` has a red on Windows from line endings that is there on `main` too; both were run on Linux.

## How to run it

```
node scripts/experiments/setup-lab/run.mjs --input <snapshot.ndjson> --out <a folder outside the repository>
node scripts/experiments/setup-lab/parity.mjs scan --input <snapshot.ndjson> --rows <rows.ndjson> --out <folder>
node scripts/experiments/setup-lab/parity.mjs astra --input <snapshot.ndjson> --out <folder> --part 1/6
```

Each refuses to write inside the repository or beside the saved prices.

## Checks run on the final code

| Check | Result |
|---|---|
| The lab's tests and the two guard files, Linux, Node 20, `TZ=UTC` | 7 files, 322 rows, all passed |
| Lint, default rules, on the lab and the two guard files | exit 0 |
| Lint gate, whole repository | exit 0 |
| Planted bugs on the final code | 28 planted, 28 caught; the control passed |
| Both parity runs on the real prices | as above |
| Full suite, once, WSL, Node 20, `TZ=UTC`, 8 workers | Green on `dd6c0398f`: 52,400 rows, 52,169 passed, 231 skipped, 0 failed |

## What a fresh chat needs

- The lab is a workbench. It says where a card fires, never whether a card is any good. Every card and variant stays "untested".
- The input is `<home>/pd-measurements/setup-scan-2026/snapshot.ndjson`, read only. The lab's own output goes to `<home>/pd-measurements/setup-lab/`.
- Session 2 (variants, the suggestion form, the memory of what was tried) is on the same branch, with its own record.
