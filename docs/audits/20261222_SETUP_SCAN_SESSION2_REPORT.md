# Setups across the whole list in 2026: the measurement (beta task 5.2, session 2)

Tuesday 22 Dec 2026, US Central. Branch `claude/setup-scan-measure`. This is a description of what happened. It recommends nothing and
claims no edge.

## Page one, for the founder

| Question | Answer |
|---|---|
| Did the live read go as planned? | **Yes.** One snapshot read (2,971 documents) and one parity read (5,472). Read only, no second read |
| Can nearly every stock be judged? | **Yes, once there are 55 sessions of prices.** On those 189 nights 97.7% of stock-nights were judged |
| How often does a setup appear? | **231 on a typical night**, of 2,469 stocks. 43 of them are independent and pass the check at the close |
| Does the stop fit the 3% to 8% band? | **About half the time.** 56.0% of all setups, 48.4% of the independent ones |
| How did they end? (found through 20 Aug) | **46.1% stopped, 53.7% ran to the time limit**, 0.2% broken by a split |
| Did they beat their sector fund? | **Not shown.** The typical one trailed it; the average is close to zero and its range includes zero |
| Does the scan agree with the 228's own records? | **Yes.** 5,470 of 5,472 verdicts are the same, and the other 2 are explained |
| Does it agree with the card count of 21 Dec? | **Yes.** Its 45,356 valid verdicts were found again exactly; 193 are refused here, for splits |

**Five plain numbers**

1. **Stocks judged a night:** 2,411 of 2,469 (the middle 80% of nights: 2,380 to 2,441).
2. **Setups a night:** 231 (104 to 374). Independent: 43 (18 to 67).
3. **Share not judged:** 2.31% of stock-nights on the 189 nights that could be judged. Over all 243 nights it is 24.02%, because the
   first 54 have too little price history.
4. **Setups whose stop fits the band:** 56.0% of all, 48.4% of the independent ones.
5. **Result against the sector fund**, independent cases, in percentage points: the median is −1.10 (range −1.31 to −0.84) and the
   average +0.22 (range −0.13 to +0.61). 41.3% did better than their fund.

"Independent" means that a stock with a case still open does not count again until that case is over. Numbers in brackets after a
nightly figure hold the middle 80% of nights. A "range" is the middle 90% of 10,000 resamplings.

**Two things to know before reading further**

- **One case ruins the average value per dollar at risk.** ASTH, found on 16 Jul, opened the next day at $44.43 with its stop at $44.429875,
  about a hundredth of a cent away. It then lost 6.3%, which reads as −22,480 per dollar at risk. With it, the average of the independent
  cases is −4.80; without it, +0.61. **Read the medians, not those averages.** Nothing was removed from the tables.
- **I told you something wrong about CTVA.** I said the scan cannot see its spin-off of 1 Oct. It can. The vendor states a split for that
  day (1333 for 200), it is stored, and the scan refused CTVA on all 54 nights whose window holds that day. See "For your ruling".

## The 243 absent documents

2,728 of the snapshot's 2,971 documents were held and 243 were absent. **All 243 are `dailySplitFiles`, one for each session from 2 Jan
to 18 Dec 2026: the whole collection part of the read.** `dailyBars` (2,485) and `dailyBarNights` (243) were all there.

**It was expected.** The backfill of 21 Dec says in its own record that it created "no night files" there, because no night needed
one (`docs/audits/20261217_BUILD_NIGHTLY_BARS_SESSION2.md:320`). It kept each night's split check inside the night's own document, and
all 243 have one. The scan reads it from there. The founder should have been told this before the read, and was not.

2,468 prices were refused by the pin on 18 Dec: one each for 2,468 of the 2,485 symbols. No parity document was absent.

## How often

| Group | All setups | A night, median (P10 to P90) | Independent | A night, median (P10 to P90) |
|---|---:|---:|---:|---:|
| **The whole list** | 45,163 | 231 (104 to 374) | 8,157 | 43 (18 to 67) |
| Liquidity: deep | 9,135 | 47 (20 to 79) | 1,760 | 9 (3 to 16) |
| Liquidity: liquid | 17,304 | 87 (40 to 154) | 3,148 | 16 (6 to 27) |
| Liquidity: thin | 14,736 | 72 (33 to 128) | 2,584 | 13 (5 to 23) |
| Liquidity: very thin | 3,911 | 18 (7 to 40) | 652 | 3 (0 to 7) |
| Daily swing: lowest third | 17,501 | 82 (27 to 180) | 3,001 | 15 (4 to 28) |
| Daily swing: middle third | 14,557 | 73 (36 to 125) | 2,618 | 14 (6 to 23) |
| Daily swing: highest third | 13,105 | 65 (34 to 110) | 2,538 | 13 (6 to 22) |

The eleven sectors are in the tables file. As a share of judged stock-nights they run from 6.9% (materials) to 11.6% (health care); the
whole list is 9.9%. 77 setups have no known liquidity tier.

Nearly all setups are pullbacks (44,482, and 516 that are both kinds). 165 are breakouts alone, which have no levels to check. Of the
44,998 with levels, 20,974 pass the check at the close.

## What could not be judged

| Who said it, and why | Stock-nights, 189 nights | Share |
|---|---:|---:|
| The price check: a session with no price | 4,647 | 1.00% |
| The price check: fewer than 55 sessions of prices | 3,662 | 0.78% |
| The price check: a price step of more than 10% by a split | 1,878 | 0.40% |
| The list: a date on the "not trusted" list | 204 | 0.04% |
| The split answers: a split with no stated ratio | 198 | 0.04% |
| The rule: a fact it needs is missing | 135 | 0.03% |
| The split answers: a small split | 42 | 0.01% |
| **In all** | **10,766 of 466,641** | **2.31%** |

## The stop band

| Setups | With a stop | Nearer than 3% | Inside 3% to 8% | Farther than 8% |
|---|---:|---:|---:|---:|
| All | 44,998 | 24.3% | 56.0% | 19.7% |
| Passed the check at the close | 20,974 | 42.3% | 49.8% | 7.8% |
| Independent | 8,157 | 43.7% | 48.4% | 8.0% |

The 3% to 8% band at the signal close is a reading, and counting it on reserved nights spends no outcome evidence. Those counts stay
descriptive and are never used to tune the band.

## How they ended (found through 20 Aug, prices through 8 Sep)

**Endings by kind and hold length are the headline.** Independent cases first, all cases beside them.

| | Independent | All |
|---|---:|---:|
| Setups | 5,076 | 28,627 |
| Failed a check, or had no levels: not followed | 916 | 18,134 |
| **Followed** | **4,160** | **10,493** |
| Stopped | 1,918 (46.1%; range 43.6% to 48.4%) | 4,849 (46.2%) |
| Ended by the time limit | 2,235 (53.7%; range 51.4% to 56.3%) | 5,621 (53.6%) |
| Broken by a split, no result | 7 (0.2%) | 23 (0.2%) |
| Sessions from the entry to the closing stop, median | 3 | 3 |
| Sessions from the entry to the time limit | 10 | 10 |
| Time limits whose sale session broke | 0 | 2 |

Broken cases are kept apart and are in no average.

## Value per dollar at risk (daily-open proxy)

It is shown separately, and it is never presented as equal to first-window execution. Independent cases.

| | Cases | Median | Its range | Average | Above zero |
|---|---:|---:|---:|---:|---:|
| Stops and time limits, at the sale | 4,153 | −0.42 | −0.59 to −0.21 | −4.80 (+0.61 without ASTH) | 44.1% |
| Stops, at the sale | 1,918 | −1.35 | −1.38 to −1.32 | −13.48 (−1.76 without ASTH) | 2.1% |
| Time limits, at the sale | 2,235 | +1.25 | +1.03 to +1.43 | +2.65 | 80.2% |
| Time limits, at the due close | 2,235 | +1.19 | +1.02 to +1.37 | +2.67 | 80.2% |

**Against the sector fund over the same moments**, in percentage points, independent cases:

| | Cases | Median | Its range | Average | Its range |
|---|---:|---:|---:|---:|---:|
| Stops and time limits, at the sale | 4,153 | −1.10 | −1.31 to −0.84 | +0.22 | −0.13 to +0.61 |
| Stops, at the sale | 1,918 | −3.51 | −3.98 to −3.08 | −4.63 | −5.06 to −4.18 |
| Time limits, at the sale | 2,235 | +2.58 | +2.21 to +2.92 | +4.38 | +3.82 to +4.94 |
| Time limits, at the due close | 2,235 | +2.60 | +2.22 to +2.95 | +4.40 | +3.80 to +5.00 |

Stops lose and time limits gain by the way they are sorted: a case that falls is stopped, and one that does not reaches its time limit.
Neither line says anything alone. Only the first line of each table is about setups as a whole.

**The ranges.** Astra's main one redraws blocks of 12 consecutive signal sessions with all stocks kept together. The 105 signal nights
are 8.8 blocks' worth, so few independent stretches of market stand behind any number here. Whole stocks are redrawn as a separate check, in
the tables file; for the average against the fund that gives 0.00 to +0.43. Both ranges are descriptive.

## Ties on real prices

| Comparison | Made | Exactly equal |
|---|---:|---:|
| The check at the signal close | 44,998 | 0 |
| The stop band at the signal close | 44,998 | 0 |
| The check at the entry price | 12,824 | 0 |
| Each close against the stop | 82,513 | 0 |

Exact decimals and plain arithmetic gave the same answer every time. A price fell exactly on the 20-session high 77 times, on the target 2
times at the entry and 57 times later, and on the halfway mark 41 times. None of those decides anything.

## Against the card count of 21 Dec

| | Stock-nights |
|---|---:|
| Its valid verdicts | 45,356 |
| The same method on this snapshot | 45,356 |
| Refused here: a price step of more than 10% by a split | −183 |
| Refused here: a small split in the window | −10 |
| **Setups in this scan** | **45,163** |

## Against the 228's stored records

5,472 records, 16 Nov to 18 Dec. Every one gave its own answer again when judged today. The verdict is the same on 5,470. The other 2
differ because a price in the kept file is not the one the evening record held (cause D1). **No difference is without a cause.**

| Cause | Stock-nights |
|---|---:|
| D1, a price or volume the rule reads differs between the two files | 5,413 |
| D2 to D6 | 0 each |

D1 is almost always volume, which the vendor revises: 19,287 of the 299,750 bars compared, against 104 with another close. It compares each
evening's record with a file fetched on 21 Dec, and not with the next morning's file that the live job will read. 22 stock-nights
were refused by both, all CTVA. CMCSA, HON and SPGI could not show here: their dates are before the oldest price any of the 24 nights
uses.

## What this is not

- **It confirms nothing for the 228.** Their prices on these dates were already read in December.
- **It is not a trading result.** Entry and sale are the day's opening price, a stand-in. No cost is taken off.
- **Dividends are in no return**, the stock's or the fund's.
- **No outcome after 8 Sep was looked at.** 16,536 setups were found after 20 Aug and none has an outcome. The latest date in any outcome is
  8 Sep.

## For your ruling

**CTVA and the "not trusted" list.** Nothing in this measurement needs CTVA on it: the scan already refuses those nights. Beside it, 8 price
steps of more than 10% have no stored split (AD twice, and STNE, ENHA, MSGK, SUPN, IEP and CHA once each). Every stock-night whose window
holds one was refused, 198 by the night's own split check and 78 by the list. **No judged stock-night and no setup holds such a step.** 9
followed cases met one while they were open, 1 of them independent; none was ended by its stop.

## For the tasks that follow

**The offline setup lab** reads the row file's named readings as they are. How many are held, and why the rest are not, is in the tables
file.

**Session 3's go must rule:**

1. **A night that is never completed.** All 243 nights here are complete, so its cost was not measured.
2. **Facts that are never stored.** 223 of the 243 nights have none stored and 20 do. Here all were computed.
3. **A stock whose sector changes while its case is open.** One fixed list gives each stock one sector, so no change can be seen here.
4. **An entry almost on the stop**, like ASTH. The check at the entry price passes it, because the reward looks huge beside a risk of almost
   nothing. This one is new, and task 6.2 (sizing) needs it too. 21 independent stopped cases lost more than 10 times their risk.

## The files

`C:\Users\fashr\pd-measurements\setup-scan-2026`, outside git. 599,967 rows.

| File | Bytes | SHA-256 |
|---|---:|---|
| `run/rows.ndjson`, the full row file | 3,625,072,230 | `fb79197dba16e0bd7b874797e38489830001c9304d313237b412d48f5bd65f70` |
| `run/briefs.ndjson` | 258,245,575 | `234dc13c37cae449bb6a09632f1dd6271c7f391dcf56571645d12683f1f90f8f` |
| `run/cases.ndjson` | 114,359,800 | `dda5da095cb6b030cc3a3e21ce6e38cb840ba20a548e78ebbdc8892c6d264796` |
| `snapshot.ndjson` | 110,391,396 | `b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c` |

Committed beside this report, under the same name: `_SUMMARY.json`, `_TABLES.md`, `_PARITY.json` and `_PARITY.md`. How it was built is in
`20261222_SETUP_SCAN_SESSION2_BUILD.md`, and what the review found in `20261222_SETUP_SCAN_SESSION2_REVIEW.md`.
