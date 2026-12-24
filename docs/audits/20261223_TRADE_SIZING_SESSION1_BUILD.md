# Sizing a paper trade (beta task 6.2), session 1: the rule at the choice, for one setup on a given book. Build record

Dec 23, 2026. Branch `claude/trade-sizing`, cut fresh from `origin/main` at `260ed4637` (the merge of #1227).
`origin/main` was fetched again before the push and had not moved, so there was nothing to merge. The code this record describes is `75a534029`; the commits after it add this record and the review
record only. Draft pull request on Hold. Nothing is merged, deployed or switched on. $0: no model call, no search, no
vendor call, no read or write of the live database, no request to the live site.

The letter this build answers: the task prompt of Dec 22 (rulings of record 1 to 11) and the page of Dec 23, 7:53 PM
Central, "Phase 0 accepted, Astra's rulings, and the go for session 1" (A1 to A12, P1 to P3, the smaller answers).
Where the two differ, the second rules. The accepted Phase 0 report of Dec 23 is the third source.

Every claim below is marked VERIFIED (read in the code at the line given, or run) or ASSUMED (not checked, with why).
A citation with no mark beside it in a table row carries the row's mark.

## 1. The verdict first

| What | Verdict | Evidence |
|---|---|---|
| The rule at the choice, for one setup on a given book | Built, version `trade-sizing/v0.1-provisional` | `api/_utils/practiceField/tradeSizing.js:488`, `api/_utils/practiceField/tradeSizing.js:75`. VERIFIED |
| Every limit of the go's sections 1 and 2 | Built: seven ceilings at the choice, the eighth listed for the fill | `api/_utils/practiceField/tradeSizing.js:104`, `api/_utils/practiceField/tradeSizing.js:438`. VERIFIED |
| The worked example: standard is 74.726616 shares, $7,510.05 | Held as a test | `api/_utils/practiceField/tradeSizing.test.js:38`. VERIFIED |
| Astra's example: $116 of stressed loss left for the next trade | Held as a test; the next trade is cut to 13.002431 shares | `api/_utils/practiceField/tradeSizing.test.js:181`. VERIFIED |
| One fixture for every Follow it only reason | 32 reasons: 31 in one list, each the smallest change that gives its reason and no other; the 32nd has two inputs of its own | `api/_utils/practiceField/tradeSizing.test.js:401`, section 5. VERIFIED |
| The four properties | Held over 600 made-up cases, fixed seed | `api/_utils/practiceField/tradeSizing.properties.test.js:229`, `api/_utils/practiceField/tradeSizing.properties.test.js:274`, `api/_utils/practiceField/tradeSizing.properties.test.js:395`, `api/_utils/practiceField/tradeSizing.properties.test.js:457`. VERIFIED |
| The one word in `fills.js` | `export`, and nothing else in that file. No pin moved | `api/_utils/practiceField/fills.js:55`, section 11. VERIFIED |
| Pure files; nothing the app runs imports them | Held by a test that walks every folder | `api/_utils/practiceField/tradeSizing.test.js:951`. VERIFIED |
| Guard lists | One named addition (P3, the first of three), nothing loosened. Shown whole in section 12 | `api/_utils/practiceField/plannedLoss.test.js:118`. VERIFIED |
| Tests | 131 rows in the two sizing test files (106 and 25), all pass, on Windows and on Linux | Run. VERIFIED |
| The full suite, once, in WSL | **Green.** 1,982 test files passed, 16 skipped; 52,078 rows passed, 231 skipped, none failed. No pin moved | Run. VERIFIED |
| The lint gate | Exit 0, no warning, whole repository | Run. VERIFIED |
| What the app ships | **Byte-identical** to `main`: 129 built files at the base and at the code commit, each with the same name and the same bytes | Run. VERIFIED |
| Planted bugs, one at a time | 254 planted on the final code: 247 killed, 7 got through, none crashed. Of the 7, five are shown to change nothing and two show no difference on 300,000 random books | Review record, sections 5 and 6. VERIFIED |
| Fresh reviews | Four, on Sonnet 5.6, read-only: three on the build, one on the fixes. None found a size that breaks a limit on input the scan and a book can give | Review record. VERIFIED |
| Open questions | Three, for Astra and the founder. Each is built one way and held by tests | Section 8 |
| Not in session 1 | The check at the fill, several plans in one window, the offline count. Not built, as told | |

## 2. What was built

| File | What |
|---|---|
| `api/_utils/practiceField/tradeSizing.js` (new) | The rule: `sizeTradeOf(...)` and `plannedPositionOf(answer)`. Pure: no clock, no store, no network, no chance |
| `api/_utils/practiceField/tradeSizing.test.js` (new) | The worked examples, Astra's example, every reason with its fixture, the rulings one by one, the guards |
| `api/_utils/practiceField/tradeSizing.properties.test.js` (new) | The four properties over 600 made-up cases |
| `api/_utils/practiceField/__fixtures__/tradeSizingCases.js` (new) | The fixtures, and a second arithmetic in exact fractions that the tests take their expected figures from |
| `api/_utils/practiceField/fills.js` | The word `export` on `costFractionOf` (P2) |
| `api/_utils/practiceField/plannedLoss.test.js` | Its list of importers gains `tradeSizing.js` (P3), and two titles say so |
| `docs/audits/20261223_TRADE_SIZING_SESSION1_BUILD.md`, `..._REVIEW.md` | This record and the review record |

It shows nothing to a player and moves no money. Tasks 6.4 (the choice screen) and 7.1 (the players' books) are its
callers; neither exists yet.

## 3. For tasks 6.4 and 7.1: the exact call, and every answer they must handle

### The call

```js
import { sizeTradeOf, plannedPositionOf } from 'api/_utils/practiceField/tradeSizing.js';

const answer = sizeTradeOf({ setup, option, book, prices: { fallWindow, fallWindowTrusted, dollarVolume }, cost, health, report });
```

| Input | What it is | Who makes it today |
|---|---|---|
| `setup` | The scan's kept setup for the night, as stored. `null` (or left out) means the scan found none | `caseOf` (`api/_utils/setupScan/case.js:43`). VERIFIED |
| `option` | `'low'`, `'standard'` or `'high'` | The choice screen (6.4) |
| `book` | The player's book valued by the caller at one set of prices dated the signal night: `equityCents`, `freeCashCents`, `marksSession`, and `positions`, a list of every open position and every plan chosen and not filled | Task 7.1. Nothing makes it today. ASSUMED: the shape is this rule's own, written in its header |
| `prices.fallWindow` | The 61 bars ending on the signal night | `windowOf(history, signalNight, 61, nights)` (`api/_utils/dailyBars/facts.js:186`). VERIFIED |
| `prices.fallWindowTrusted` | `true` only when the caller has checked that no session of those 61 bars is on the nights' not-trusted list | The caller. Saying nothing is not "trusted" |
| `prices.dollarVolume` | The 20-session average dollar volume ending on the signal night | `dollarVolumeOf(history, signalNight, nights)` (`api/_utils/dailyBars/facts.js:292`). VERIFIED |
| `cost` | The stock's cost tier, and whether it is known | `resolvedCostTier(symbol, snapshot)` (`api/_utils/practiceField/fills.js:71`). VERIFIED |
| `health` | `{ state, checkOwed }`: the plan check's four states (`api/_utils/planChecks/model.js:32`) and whether a check is owed and has not run | The states exist. Nothing produces `checkOwed` today: the caller must. VERIFIED by search |
| `report` | `{ known: true, touches: 'YYYY-MM-DD' }`, or `{ known: false }`, or left out | Nothing produces it today: the caller must. VERIFIED by search |

A position of the book is `{ id, state, shares, stop, price, plannedLossPerShare, allowancePerShare }`: `state` is
`open` or `chosen`; `price` is the current mark of an open position and the planned price paid of a chosen plan;
`shares` is a whole number of micro-shares (six decimals); the planned loss and the allowance are the ones fixed at
admission and made final at the fill (A3, A5). A position may also carry its `symbol`, as the record of a chosen plan
does; the rule does not read it (section 8, question 3). `freeCashCents` is cash that no open position and no chosen
plan has a claim on.

### The answer

Every answer has the same fields (`api/_utils/practiceField/tradeSizing.test.js:878`. VERIFIED).

| Field | Meaning |
|---|---|
| `version`, `plannedLossVersion` | `trade-sizing/v0.1-provisional` and task 5.4's `planned-loss/v0.1-provisional`. Store both with the answer |
| `at` | `'choice'`. Session 2 adds `'fill'` |
| `setup` | Answer one: `{ found, id, symbol, session, family }`. A setup that takes no money is still a setup (ruling 7) |
| `money` | Answer two: `{ answer, reasons }`. `answer` is one of the four below |
| `option` | `{ id, share: { num, den }, budgetUsd }` |
| `entry` | `{ price, mark, basis: 'signal_close', session, costFraction }`. `price` is the price paid (A2) |
| `stop` | `{ price, distance, side, forBook, tie }`. `forBook` is the distance to hand a book whose own band check compares a raw number: the bound itself at a tie (ruling 6) |
| `target` | `{ price, check }`: `check` is `passed`, `failed` or `unknown` |
| `perShare` | `{ usd, parts: { toStop, atr14, overnight, cost }, allowance, fall: { basis, value, date, sessions }, costTier, costFraction }`. `usd` is the planned loss of one share, unrounded. The basis of g is recorded here (ruling 2) |
| `size` | Null unless sized: `{ shares, microShares, usd, plannedLossUsd, toStopUsd, stressedLossUsd }`. **`microShares` is the size of record.** The dollar figures are for showing and are never compared again |
| `limits` | Every limit in the fixed order, each `{ id, role, appliesAt, shares, microShares, usd, limitUsd, usedUsd, roomUsd, perShareUsd }`. `usd` is the position the ceiling allows at the price paid. Null unless every input was usable |
| `binding`, `bindingAll` | The limit named, and every limit that ties with it |
| `stated` | Said, never blocking: `plan_check_owed`, `report_date_unknown` |
| `inputs` | What the answer was worked on: the book's equity, free cash, marks session and position count; the dollar volume with its window; the bars' window |

### The four answers a caller must handle

| `money.answer` | When | What the caller has |
|---|---|---|
| `sized` | Every check passed and the smallest ceiling is at least $1 at the price paid | `size`, `limits`, `binding`. `reasons` is empty |
| `follow_only` | Any reason of section 5. The setup is followed with no money | `reasons`: every reason found, each once, in the fixed order, each naming the input it speaks of. `size` is null. `limits` is filled only when the reason is `no_room` or `size_out_of_range` |
| `locked` | The option is `high` | One reason, `option_locked`, with `because: 'not_offered_in_this_release'`. No other check is made and no number is given |
| `not_asked` | `setup` is null or left out | `setup.found` is false. Nothing else |

Something handed in as `setup` that is not a record (a word, a number) is answered `follow_only` with
`setup_unreadable` and `setup.found: true`: there is a setup, and this rule cannot read it.

### What task 7.1 must store when a player chooses a sized plan

`plannedPositionOf(answer)` (`api/_utils/practiceField/tradeSizing.js:599`. VERIFIED) hands back the book's
record of a plan chosen and not filled yet: `{ id, symbol, state: 'chosen', shares, stop, price, plannedLossPerShare,
allowancePerShare }`. Put back into `book.positions`, the next sizing on the same book counts it in full
(`api/_utils/practiceField/tradeSizing.test.js:235`. VERIFIED). At the fill, task 7.1
makes the planned loss and the allowance final at the actual price paid and freezes them (A3, A5); that is session 2
and task 7.1, not this build.

Three things a caller must know:

1. **The book must not hold this setup's own plan when it is sized.** A book that does is refused
   (`book_holds_this_setup`): the budget and the 20% for one setup would be handed out a second time.
2. **To import the rule, a caller changes one test row.** The row that holds "nothing the app runs imports it" lists
   the rule's only importers (`api/_utils/practiceField/tradeSizing.test.js:955`).
   Tasks 6.4 and 7.1 add their file to that list as a named addition. VERIFIED
3. **A refused fill stays followed with no money (P1).** One fill window: 9:00 AM Central only. The practice book
   today tries again at later slots of the session and gives up at the last (`api/_utils/practiceField/entry.js:237`.
   VERIFIED). Whether a player's book keeps those later tries is task 7.1's to settle; this rule plans for one window.

## 4. The rule as arithmetic

| Step | As built | Where |
|---|---|---|
| Entry E | The price paid: the signal close times (1 + the buying cost). The cost is the book's own function, slippage plus spread (A2) | `api/_utils/practiceField/tradeSizing.js:536`, `api/_utils/practiceField/fills.js:55` |
| g | The worst fall from a close to the next session's low over the last 60 completed sessions, by task 5.4's own `worstFallOf` on the 61 bars. Never fewer than 60 | `api/_utils/practiceField/tradeSizing.js:346`, `api/_utils/practiceField/tradeSizing.js:101` |
| Loss of a share L | Task 5.4's `plannedLossOf`, as written: (E less stop) + ATR14 + E times g + E times the selling cost. Floating point, not rounded | `api/_utils/practiceField/tradeSizing.js:542`, `api/_utils/practiceField/plannedLoss.js:87` |
| Allowance of a share | ATR14 + E times g + the selling cost: the three parts of L below the stop (A5) | `api/_utils/practiceField/tradeSizing.js:549` |
| Budget | Marked equity times 1/300 (low) or 2/300 (standard). Kept as a fraction; never a rounded dollar figure (A1, A12) | `api/_utils/practiceField/tradeSizing.js:78` |
| A ceiling for each limit | What the limit leaves, divided by what one share takes of it, in whole micro-shares, rounded down | `api/_utils/practiceField/tradeSizing.js:193` |
| Shares | The smallest ceiling. Rounded down once, to six decimals, by whole-number division | `api/_utils/practiceField/tradeSizing.js:567` |
| The smallest leg | A size under $1 at the price paid is no size: `no_room`, naming the limit | `api/_utils/practiceField/tradeSizing.js:575`, `api/_utils/practiceField/constants.js:39` |

All VERIFIED. Every number after L is read as the shortest decimal of its double and worked in whole numbers
(`api/_utils/setupEvaluator/evidenceValues.js`). Money limits come from the book's own functions in whole cents: each
share of equity goes down to the cent (`api/_utils/practiceField/money.js:43`) and the cash the
book keeps goes up (`api/_utils/practiceField/money.js:79`), so both roundings make the size
smaller. No floating-point comparison decides a limit. VERIFIED

### The limits, in the fixed order, with the ceiling each gives on the worked example

The example: the scan's pullback, close $100.40, stop $96.7459, ATR $3.0564, mid-size cost 0.10%, g 2.00%, an empty
book of $100,000, the standard option. E = $100.5004. L = $8.9214084.

| # | Limit (`id`) | What it leaves | One share takes | Ceiling, shares | As a position |
|---|---|---|---|---|---|
| 1 | The option's budget (`budget`) | 2/300 of equity: $666.67 | L: $8.9214084 | **74.726616** | $7,510.05 |
| 2 | Cash kept free (`cash_kept_free`) | Free cash less 10% of equity: $90,000 | E: $100.5004 | 895.518823 | $90,000.00 |
| 3 | Planned risk, 3% (`planned_risk`) | 3% of equity less the planned loss of every position and plan: $3,000 | L: $8.9214084 | 336.269775 | $33,795.25 |
| 4 | Distance to stops, 8% (`stop_distance`), a **measure** | 8% of equity less every position's shares times (price less stop, never below zero): $8,000 | E less stop: $3.7545 | 2,130.776401 | $214,143.88 |
| 5 | Joint stressed loss, 8% (`joint_stressed_loss`) | 8% of equity less every position's shares times (distance to the stop + allowance), each share capped at its price: $8,000 | (E less stop) + allowance, capped at E: $8.9214084 | 896.719401 | $90,120.66 |
| 6 | One setup, 20% (`single_position`) | 20% of equity: $20,000 | E: $100.5004 | 199.004183 | $20,000.00 |
| 7 | Daily volume (`daily_volume`) | 0.1% of the 20-session average dollar volume ($97,550,000): $97,550 | E: $100.5004 | 970.642902 | $97,550.00 |
| 8 | Opening volume (`opening_volume`) | 1% of the opening half hour. Not known the night before | | at the fill only | |

VERIFIED: `api/_utils/practiceField/tradeSizing.test.js:111`. The numbers of record
are the idea book's own where it has them (`src/data/practiceFieldSlots.js:30`,
`src/data/practiceFieldSlots.js:32`, `src/data/practiceFieldSlots.js:48`) and this rule's for the two it does not
(`api/_utils/practiceField/tradeSizing.js:92`, `api/_utils/practiceField/tradeSizing.js:93`). VERIFIED

**The limit named as binding** is the first in that order among those that give the smallest size; `bindingAll` lists
every one that ties (`api/_utils/practiceField/tradeSizing.js:571`). The distance
to stops is part of the minimum, so it is checked, and it is never the one named when a limit ties with it: the joint
stressed loss is always at least as tight (`api/_utils/practiceField/tradeSizing.test.js:191`).
The two totals are never added together. VERIFIED

## 5. Every Follow it only reason

An answer lists every reason found, each once, in this order
(`api/_utils/practiceField/tradeSizing.js:118`). A check that needs an input another check found
unusable is not made: a window with no bars is not also called stale. Each row below has a fixture that gives that
reason and no other (`api/_utils/practiceField/tradeSizing.test.js:344`). VERIFIED by running every fixture.

| # | Reason | When | The input it names | The fixture |
|---|---|---|---|---|
| 1 | `setup_unreadable` | The setup has no id or no symbol, or is not a record at all | `setup` | A setup with no id |
| 2 | `option_unknown` | The option is not one of the three by name | `option` | An option nobody ruled |
| 3 | `no_levels` | The setup has no levels | `setup.levels` | A breakout alone, which has no levels |
| 4 | `levels_unusable` | The close, the stop or the average range is not a price; or a check that says it passed sits beside a stop not below the close, a target not above it, or a target plainly nearer than the stop | `setup.levels` | An average range that is not a price |
| 5 | `close_check_unknown` | The scan's close check is missing or not whole | `setup.closeCheck` | A setup with no close check |
| 6 | `price_at_or_below_stop` | The scan's check: the close is at or below the stop | `setup.closeCheck` | A close at or below the stop |
| 7 | `no_target` | The scan's check: no target (ruling 8) | `setup.closeCheck` | The 20-session high is already reached |
| 8 | `price_at_or_above_target` | The scan's check: the close is at or above the target | `setup.closeCheck` | A close at or above the target |
| 9 | `target_nearer_than_stop` | The scan's check: the target is nearer than the stop (ruling 8) | `setup.closeCheck` | A target nearer than the stop |
| 10 | `close_check_failed` | The check failed on something this rule has no word for, or failed and lists nothing | `setup.closeCheck` | A failure with an unknown word |
| 11 | `stop_band_unknown` | The band has no side; or it says inside beside bounds that are not the book's, no distance, a distance outside the bounds, a distance that is not this stop's, or a tie said of a distance that is not at that bound | `setup.stopBand` | Levels with no band reading |
| 12 | `stop_too_close` | The scan's side: the stop is nearer than 3% (ruling 6) | `setup.stopBand` | A stop nearer than 3% |
| 13 | `stop_too_far` | The scan's side: the stop is farther than 8% (ruling 6) | `setup.stopBand` | A stop farther than 8% |
| 14 | `schedule_unknown` | The signal night, the entry session and the scheduled sale are not three dates the calendar has, in that order | `setup.entrySession` | A night the calendar gives no entry session for |
| 15 | `plan_health_unknown` | The plan's health is not one of the four states, or whether a check is owed is said with a word other than true or false | `health.state` or `health.checkOwed` | A plan whose health nobody gave |
| 16 | `plan_strained` | A check found the plan strained (ruling 9) | `health.state` | A strained plan |
| 17 | `plan_broken` | The plan ended as broken (ruling 9) | `health.state` | A broken plan |
| 18 | `report_unreadable` | A report said to be known whose date cannot be read, or one that does not say whether it is known | `report` | A report said to be known, with no date |
| 19 | `report_inside_hold` | A known report from the entry session through the scheduled sale, both included (A8) | `report.touches` | A report on the due session |
| 20 | `cost_unknown` | The cost tier is not known, or is not a cost (A9) | `cost` | A stock with no company size |
| 21 | `fall_unknown` | g cannot be computed: fewer than 61 bars, a price missing, or the bars handed in are not dated sessions, newest first, none twice and none missing | `prices.fallWindow` | A stock before its 61st kept session |
| 22 | `fall_window_stale` | The 61 bars do not end on the signal night | `prices.fallWindow` | A window that ends the night before |
| 23 | `fall_window_not_trusted` | The caller did not say the 61 bars are trusted, or said they are not | `prices.fallWindowTrusted` | A session on the not-trusted list |
| 24 | `daily_volume_unknown` | The dollar volume is not usable or not a positive number (ruling 5) | `prices.dollarVolume` | A session with no usable volume |
| 25 | `daily_volume_stale` | The dollar volume does not end on the signal night | `prices.dollarVolume` | A volume that ends the night before |
| 26 | `book_unknown` | The book is missing, or a field of it is wrong (equity or free cash not whole cents, free cash above equity, equity above about $90 million) | `book` | An equity that is not whole cents |
| 27 | `book_marks_stale` | The book was not valued on the signal night | `book.marksSession` | A book valued the night before |
| 28 | `book_position_unusable` | A position cannot be read, has no name, or its name is used twice. A position is never skipped | `book.positions` | A position with no stop |
| 29 | `book_holds_this_setup` | The book already holds this setup's own plan | `book.positions` | A book holding this setup's plan |
| 30 | `planned_loss_unknown` | The loss of a share cannot be computed, or is past what a number holds | `setup.levels` | Prices too large for a number |
| 31 | `no_room` | Every input is usable and the smallest ceiling is under $1 at the price paid. Names the limit | the limit | A book three cents short of its planned-risk limit |
| 32 | `size_out_of_range` | The size is a count a number cannot hold, or one the book's own share conversion would not hand back exactly | the limit | Two inputs of its own: `api/_utils/practiceField/tradeSizing.test.js:358`, `api/_utils/practiceField/tradeSizing.test.js:365` |

**Stated, never blocking** (`api/_utils/practiceField/tradeSizing.js:136`):
`plan_check_owed` (ruling 9: a check that is owed but has not run does not block) and `report_date_unknown` (A8).
**Locked:** `option_locked` (ruling 1). VERIFIED

## 6. Each ruling, as built

| Ruling | As built | Held by |
|---|---|---|
| 1. Risk options | Low 1/300, standard 2/300, high 3/300 of marked equity. High is answered `locked` with its reason and no number. The stop is the same for every option | `api/_utils/practiceField/tradeSizing.test.js:72` |
| 2. The loss of one share | `plannedLoss.js` as written. g always on the stand-in basis, over 60 completed sessions, never shortened. The basis is in the answer. g not computable: Follow it only | `api/_utils/practiceField/tradeSizing.test.js:158`, `api/_utils/practiceField/tradeSizing.test.js:470` |
| 3. Shares | Budget divided by L, reduced by every limit, rounded down to six decimals, once. Never raised to use a limit | `api/_utils/practiceField/tradeSizing.test.js:829`, `api/_utils/practiceField/tradeSizing.properties.test.js:245` |
| 4. The book's limits | 10%, 3%, 8%, 8%, 20% of marked equity, each checked at the choice. The check at the fill is session 2 | `api/_utils/practiceField/tradeSizing.test.js:817` |
| 5. Liquidity | 0.1% of daily dollar volume at the choice. The 1% opening cap is listed and applied at the fill only. Daily volume unknown: Follow it only | `api/_utils/practiceField/tradeSizing.test.js:549` |
| 6. The stop band | The scan's own `side`, exact at a tie. Outside: Follow it only, saying which side. The stop is never moved. At a tie the book is handed the bound itself | `api/_utils/practiceField/tradeSizing.test.js:710`, `api/_utils/practiceField/tradeSizing.test.js:758` |
| 7. Two answers, never one | `setup` and `money` are separate fields in every answer | `api/_utils/practiceField/tradeSizing.test.js:82` |
| 8. No target, or a target nearer than the stop | No money; the reason says which | Fixtures 7 and 9 of section 5 |
| 9. The plan's health | Strained or broken takes no money. Not checked yet passes; so does holding. A check that is owed is stated and does not block | `api/_utils/practiceField/tradeSizing.test.js:633` |
| 10. Unknown is Follow it only | Every missing, stale or not-trusted input gives no size and is named. Nothing is filled in | `api/_utils/practiceField/tradeSizing.test.js:414` |
| 11. Exact arithmetic | The book's own money functions; whole-number division. No floating-point comparison decides a limit | `api/_utils/practiceField/tradeSizing.test.js:816`, `api/_utils/practiceField/tradeSizing.test.js:996` |
| A1. Marked equity | The budget and every limit are shares of `book.equityCents` as the caller marked it at the choice. Measured again at the fill: session 2 | `api/_utils/practiceField/tradeSizing.test.js:848` |
| A2. Entry is the price paid | Close times (1 + cost); the selling cost stays in `plannedLoss.js`. Standard is 74.726616 shares | `api/_utils/practiceField/tradeSizing.test.js:141` |
| A3. Planned risk, 3% | Every open position, every chosen plan and the proposed trade, each at its planned loss of a share. Four standard budgets and one low budget use the limit up | `api/_utils/practiceField/tradeSizing.test.js:220` |
| A4. Distance to stops, 8% | Shares times (current mark less stop, never below zero); the planned price paid for a plan not filled; the new trade included. Kept as a measure with its own entry | `api/_utils/practiceField/tradeSizing.test.js:174` |
| A5. Joint stressed loss, 8% | As defined. Each share capped at its current value; a position below its stop keeps its allowance; the proposed trade included and capped at its price paid; no credit for spreading. Named `joint_stressed_loss`. The version says provisional | `api/_utils/practiceField/tradeSizing.test.js:265`, `api/_utils/practiceField/tradeSizing.test.js:276` |
| "More risk is blocked. Nothing is sold" | A book that rising prices took over a limit gets `no_room`; the rule has no way to sell | `api/_utils/practiceField/tradeSizing.test.js:252` |
| A6. 20% for one setup | Of marked equity, at the price paid. The engine's 35% cap is not touched | Row 6 of the limits table |
| A7. Sector cap, position count | The calling book's. Not in this rule | The rule reads no sector and counts no positions against a number |
| A8. Report date | Unknown is stated and does not block. Known inside the exposure, entry through the scheduled sale: Follow it only. Checked again at the fill: session 2 | `api/_utils/practiceField/tradeSizing.test.js:653`, `api/_utils/practiceField/tradeSizing.test.js:682` |
| A9. Unknown cost | Follow it only. Never the widest tier | `api/_utils/practiceField/tradeSizing.test.js:559` |
| A10. Daily volume | 0.1% of the average daily dollar volume over 20 completed sessions, the signal night included: the fact's own window | `api/_utils/practiceField/tradeSizing.js:97` |
| A12. Arithmetic | L from `plannedLoss.js` as written; exact decimals after it; shares down to six decimals; the fractions kept exact | Ruling 11's rows |
| P1. One fill window | Stated in the rule's header and in section 3 above. The fill itself is session 2 | |
| P2. The word `export` | Done, on the condition given. Section 11 | |
| P3. Guard lists | One of the three, the one session 1 needs. Section 12 | |
| The date on the not-trusted list | The caller says whether one is in g's 61 bars; if so, or if the caller says nothing, Follow it only | `api/_utils/practiceField/tradeSizing.test.js:593` |

All VERIFIED by the rows cited, which pass.

**A5 is provisional, in plain words.** The joint stressed loss is a stress rule that Astra set: it adds up, for every
share in the book, how far the price is above the stop plus an allowance for a bad opening, and holds the total under
8% of the book. It is not a measured largest loss. Nobody has yet checked it against what a book of real trades would
have lost on its worst day. It gives no credit for holding different stocks, so it treats every position as falling
together. The answer's version says `provisional` for this reason, and stays so until an independent check.

## 7. Where the code chose between two readings

Each is the builder's reading, not the letter. Q marks the three that are put to Astra or the founder (section 8).

| # | The choice | Built as | The other reading |
|---|---|---|---|
| 1 Q | The band and the target at the choice | The scan's own answers on the signal close | Judged again on the price paid |
| 2 Q | A known report date on or before the signal night | Known and outside the exposure: sized, nothing stated | Stated as unknown, or refused |
| 3 | "Current value" capping the new trade's stressed loss | Its planned price paid | The signal close (1.154224 against 1.155378 shares on the test's case) |
| 4 | Cash kept free, 10% | 10% of marked equity, rounded up to the cent | 10% of free cash (591.34 against 626.86 shares on Astra's book) |
| 5 | Daily-volume dollars to shares | At the price paid | At the close (970.64 against 971.61 shares on the example) |
| 6 | A4, the measure, at a tie | Never the one named; listed in `bindingAll` | Named as any other limit |
| 7 | "20 completed sessions" (A10) | The dollar-volume fact's own window, the signal night included | A window this rule cuts itself |
| 8 | Free cash | Cash no position and no chosen plan has a claim on; the caller works it out | The rule subtracts the plans' cost itself |
| 9 | A size under $1 | `no_room`, naming the limit | A size of a few cents |
| 10 | The report window | Entry session through the scheduled sale, both included | Through the due session only |
| 11 | A plan that is `holding` | Passes, as `not_checked` does | Only `not_checked` passes |
| 12 | An option word nobody ruled | `option_unknown` | Treated as standard, or locked |
| 13 | High | Locked before any other check, with no number | Checked, then locked |
| 14 | Equity above about $90 million | `book_unknown`: the book's cent functions are exact only up to there | Sized on a rounded limit |
| 15 | "At or below 8%" | Exactly 8% is within the limit | Strictly below |
| 16 | The opening-volume limit at the choice | Listed, with no numbers, `appliesAt: 'fill'` | Left out of the list |
| 17 | Dollars shown | The engine's rounder on exact products; never compared again | Compared as rounded |
| 18 | `stop.forBook` when the shown distance slipped out by its last digit | The bound itself | The slipped figure |
| 19 | A check that says it passed, or a band that says inside, or a tie | Believed only beside figures it could have been given on: a stop below the close, a target above it and not plainly nearer than the stop, the book's two bounds, this stop's own distance, a tie only at a bound. A record that contradicts itself in one of those ways has no size | Believed as written |
| 20 | A report said to be known, with no date | No size (`report_unreadable`) | Taken for unknown and stated |
| 21 | A setup with no id or symbol | No size (`setup_unreadable`) | Sized, with a record nobody could read back |
| 22 | The scheduled sale | After the entry session | On or after it |
| 23 | A held position's allowance | Above zero and under its planned loss, as a fill makes them | Any number |
| 24 | Free cash above equity | `book_unknown` | Accepted |
| 25 | The 61 bars | Dated sessions, newest first, none twice, none missing | Whatever list the caller hands in |
| 26 | A held share count with more than six decimals | The position is unusable | Rounded to fit |
| 27 | A book that already holds this setup's plan | No size (`book_holds_this_setup`) | Sized a second time |
| 28 | A size the book's own share conversion would not hand back exactly | `size_out_of_range` | Given |
| 29 | A cost of 100% of the price or more | `cost_unknown` | Used |
| 30 | A close check that failed and lists nothing, or passed and lists a failure | Treated as failed, and said | Believed |
| 31 | Whether a check is owed, said with a word other than true or false | `plan_health_unknown` | Read as "not owed" |
| 32 | A date | A day the calendar has, worked from its digits (30 Feb and 31 Jun are not dates). Whether the market was open is the caller's | Any text of that form |
| 33 | "Plainly nearer", and "this stop's own distance" | Within one part in a billion: the scan's check is exact on the stop its rule works out, and this rule reads the stop as stored | Compared to the last digit, which would refuse real setups at an exact tie |
| 34 Q | "One setup" in A6 | One setup, by its id | One stock, whatever setup holds it |

## 8. For Astra and the founder to rule

Three questions. Each is built one way, held by tests, and can be changed in one place.

**Question 1, for Astra: at the choice, are the stop band (ruling 6) and the target (ruling 8) judged on the signal
close, or on the price paid?**

As built: on the signal close, by the scan's own stored answers. Ruling 6 says the scan's own side is exact at a tie.
A2 makes the entry the price paid, which is 0.03% to 0.20% above the close, so near the edges the two readings
disagree. Three cases, each held as a test (a small company, cost 0.20%, close $100, price paid $100.20):

| Stop | Target | Judged on the close | Judged on the price paid | As built |
|---|---|---|---|---|
| $92.05 | far | 7.95% away: inside | 8.13% away: too far | Sized: 49.711178 shares |
| $97.10 | far | 2.90% away: too close | 3.09% away: inside | No size: too close |
| $95.00 | $105.00 | Target as far as the stop: passes | $4.80 of reward against $5.20 of risk: nearer | Sized: 63.729988 shares |

VERIFIED: `api/_utils/practiceField/tradeSizing.test.js:780`,
`api/_utils/practiceField/tradeSizing.test.js:786`,
`api/_utils/practiceField/tradeSizing.test.js:791`.

Neither reading is the looser one throughout. It needs a ruling before session 2: the accepted Phase 0 report judges
the fill on the price actually paid, so if the choice stays on the close, a setup can be sized at night and refused
at 9:00 with the price unchanged.

**Question 2, for Astra or the founder: a "next report" date that has already passed.**

As built, by the letter of A8: a known date outside the exposure is sized and nothing is stated; a date on or before
the signal night is known and outside (`api/_utils/practiceField/tradeSizing.test.js:682`. VERIFIED). A report date
already past usually means the next one is not known yet. The other readings: state it as unknown, which does not
block; or give no size. Nothing produces `report` today, so its producer can settle this too.

**Question 3, for Astra: is "20% for one setup" (A6) a cap on one setup, or on one stock?**

As built: one setup, by its id. A book that holds the same stock under another setup (another family that night, or
the night before) still leaves the new setup its own 20%. Ruling 4 calls the same limit the "single-position cap".
The rule does not read a position's stock today; if the cap is per stock, the book's positions must carry it and the
20% must count what is already held. A7 leaves the position count to the calling book, so whether a player's book can
hold one stock twice at all is task 7.1's. Raised by the fourth reviewer (TSD-10).

## 9. What differs from the accepted Phase 0 report, and why

| What | Accepted report | As built | Why |
|---|---|---|---|
| The reasons | Nine named (`no_levels`, `no_target`, `target_nearer_than_stop`, `stop_too_close`, `stop_too_far`, `plan_strained`, `plan_broken`, `fall_unknown`, `no_room`) and "Follow it only, naming the input" for the rest | 32, section 5 | Each input of step 6 needed its own word so the answer can name it. Three came from the reviews: `setup_unreadable`, `report_unreadable`, `book_holds_this_setup` |
| A4 and A5 | "Definition open", "not defined" | `stop_distance`, a measure with its own entry; `joint_stressed_loss`, a limit | The go, A4 and A5 |
| `limits` | Each `{ id, shares, usd }` | Those three and `role`, `appliesAt`, `microShares`, `limitUsd`, `usedUsd`, `roomUsd`, `perShareUsd` | The go asks for each limit's ceiling on the example; a caller showing "what is used" needs the limit's own dollars |
| `size` | `{ shares, usd, plannedLossUsd, toStopUsd }` | Those and `microShares`, `stressedLossUsd` | Whole micro-shares are the size of record (A12); the stressed loss is what A5 counts |
| `perShare`, `entry` | As listed | Also `allowance` and `costFraction` | Task 7.1 stores the allowance (A5) |
| `inputs.book` | Equity, free cash, marks session | Also the number of positions read | So an answer says how many it counted |
| Stricter reading of inputs | Not said | Section 7, rows 19 to 33 | The reviews: a record that contradicts itself was being sized |
| Files of session 2 | Named | Not built | The go: not in session 1 |

## 10. The worked examples, with every number

All held as tests; every figure was also worked by three reviewers with their own arithmetic.

**The example.** Close $100.40. Mid-size cost 0.10%. E = 100.40 times 1.001 = $100.5004. Stop $96.7459. ATR
$3.0564. g = 2.00% (the fall into the low of 8 Jun 2026). To the stop $3.7545. Overnight 100.5004 times 0.02 =
$2.010008. Selling cost $0.1005004. **L = $8.9214084.** Allowance = 3.0564 + 2.010008 + 0.1005004 = $5.1669084.

| Case | Size | Position | Limit named |
|---|---|---|---|
| Standard, empty $100,000 book | 74.726616 shares | $7,510.05; planned loss $666.67; to the stop $280.56 | budget |
| Low, same book | 37.363308 shares | $3,755.03 | budget |
| High | none | locked | |
| Standard at each cost tier: mega, large, mid, small | 75.935753, 75.586397, 74.726616, 73.063223 shares | | budget |
| Beside four standard positions | 37.366297 shares | $333.36 of planned risk was left | planned_risk |
| Beside four standard and one low | none | three cents of planned risk are left: under $1 | no room: planned_risk |
| After prices alone take the book over a limit | none | nothing is sold | no room |

**Astra's example.** Four positions of 75 shares, bought at $100, stop $95, $3.80 of allowance a share, now at $119.
Marked equity $105,700. Planned risk $2,640 against $3,171. Distance to stops $7,200 against $8,456. Joint stressed
loss $8,340 against $8,456: $116 is left. The next standard trade on that book, each limit's ceiling:

| Limit | Ceiling, shares |
|---|---|
| budget ($704.67) | 78.986033 |
| cash_kept_free | 591.340929 |
| planned_risk | 59.519750 |
| stop_distance | 334.531895 |
| joint_stressed_loss ($116 left) | **13.002431** |
| single_position | 210.347421 |

The size is 13.002431 shares and the joint stressed loss is the limit named. VERIFIED:
`api/_utils/practiceField/tradeSizing.test.js:181`.

**The edges, each a test.** A new trade whose allowance is larger than its price (ATR $96): its stressed loss of a
share is capped at its price paid; alone it is 6.544609 shares, $657.74; on Astra's book 1.154224 shares, $116.
Exactly at a limit is within it: $100 of stressed loss left at $10 a share is 10 shares. Exactly $1 is a size; a
hundredth of a cent under it is no room.

## 11. P2: the word `export` in `fills.js`

Before the edit the whole repository was searched for any test that holds that file's text, a count of its lines, or a
hash that depends on it. Found: the money-rounding scan names the file, and two tests in the folder hold dumps by hash;
neither hash covers the file's text. After the edit the practice-book folder and the scans that name the file were run
on Linux at the first commit: 69 files, 1,976 rows, all passed. No pin moved. A reviewer confirmed the change to the
file is exactly the one word. The full suite is in section 13. VERIFIED

## 12. P3: the guard-list addition, whole

One list, one named addition, nothing loosened. `api/_utils/practiceField/plannedLoss.test.js`, the row that lists who
may import the planned-loss rule:

```diff
-  it('its only importers are this test and the measurement that produced its figures', () => {
+  it('its only importers are this test, the sizing rule that takes the loss of a share from it (task 6.2) and the measurement that produced its figures', () => {
     expect(files.length).toBeGreaterThan(1000);
     expect(importers(files)).toEqual([
-      'api/_utils/practiceField/plannedLoss.test.js', 'scripts/experiments/stop-room/run.mjs', 'scripts/experiments/stop-room/sizes.mjs', 'scripts/experiments/stop-room/stops.mjs',
+      'api/_utils/practiceField/plannedLoss.test.js', 'api/_utils/practiceField/tradeSizing.js',
+      'scripts/experiments/stop-room/run.mjs', 'scripts/experiments/stop-room/sizes.mjs', 'scripts/experiments/stop-room/stops.mjs',
     ]);
```

and the title of the group it sits in, so it no longer says the opposite:

```diff
-describe('nothing the app runs reads it yet (task 6.2 decides)', () => {
+describe('nothing the app runs reads it yet (task 6.2\'s sizing rule does, and nothing the app runs reads that rule)', () => {
```

The other two additions the plan thread allowed (the scan's import guard and the nightly prices' import guard) belong
to session 2 and are not made. No rounding-scan entry was needed: the rule has no rounding call of its own. VERIFIED

## 13. Checks run

All on the code commit `75a534029` unless the row says otherwise. Every row VERIFIED: run, and read.

| Check | Where | Result |
|---|---|---|
| The two sizing test files | Windows, and inside the full suite on Linux | 131 rows, all pass: 106 in `tradeSizing.test.js`, 25 in `tradeSizing.properties.test.js` |
| The same with `plannedLoss.test.js` | Windows | 165 rows, all pass |
| The practice-book folder and the scans that name `fills.js` (P2) | Linux, at the first commit `7d5b67585` | 69 files, 1,976 rows, all passed. No pin moved |
| The full suite, once | Linux (WSL), Node 20, clock in UTC, 8 workers, under the suite lock | Exit 0. 1,982 test files passed and 16 skipped (1,998); 52,078 rows passed and 231 skipped (52,309); none failed. The skipped files are the suite's own: the database-rules file that needs its emulator, the browser rows and the golden-capture rows. None is in the practice-book folder |
| The lint gate, whole repository | Linux | Exit 0, no warning |
| What the app ships | Linux: built at the base `260ed4637` and at the code commit, compared file for file | Both builds exit 0. 129 files each. Every built file has the same name and the same bytes. Run once more on the head that holds these two records before the push; the stop report gives that result |
| Hidden characters | Every new or changed file | None. Line endings as they were: the four new files have no carriage return; `plannedLoss.test.js` keeps its own |
| Planted bugs, one at a time | Snapshots of the code commit, outside the repository | 254 planted on the final code: 247 killed, 7 got through, none crashed. Of the 7, five are shown to change nothing and two show no difference on 300,000 random books |
| Records the scan's own functions make | Scratch script, made-up levels | 40,000 random records: the rule's checks on its inputs fired 0 times, and the scan and the rule disagreed 0 times. 160,000 made at an exact tie: 0 wrong |
| Every fixture gives exactly its one reason | Scratch script | 31 of 31 |
| The dollars an answer shows, against plain floating products | Scratch script, 300,000 random books, all sized | 0 differences |
| The citations of this record | A script resolves each from the text it cites, on the tree with this record | Every citation resolves to exactly one line |

Not run: the full suite on Windows (CI runs Linux); a browser (the build has no screen); any model, search or vendor
call; anything against the live database or the live site.

## 14. Known limits

1. **A5 is provisional** (section 6). A stress rule, not a measured largest loss.
2. **The fill is not checked.** Session 2. Until then a setup sized at night has not been checked against the price
   actually paid, the opening volume, or a book that moved overnight.
3. **The band and the target are judged on the signal close** (section 8, question 1).
4. **The rule believes the book it is handed.** It checks that the book is whole and does not contradict itself; it
   cannot check that the caller valued it truthfully, that free cash is what no plan has a claim on, or that every
   position is in the list.
5. **Health and cost carry no date.** The rule cannot tell a stale one; the caller must pass tonight's.
6. **Nothing produces `health.checkOwed` or `report` today.** The callers must.
7. **A date is checked against the calendar, not against the market's sessions.** The 30th of February is refused; a
   Saturday is not. Whether a date is a market session is the scan's and the caller's.
8. **Equity above $90,071,992.54** is `book_unknown`, and a size above about 70 million shares can be refused as
   `size_out_of_range`: beyond those the book's own cent and share functions are not exact.
9. **L is floating point,** as `plannedLoss.js` writes it. The rule takes that number as written.
10. **One tolerance is a floating-point comparison:** a band's stated distance is believed when it is within one
    part in a billion of this stop's own distance and of the bounds, and a passed check is believed unless its target
    is nearer than the stop by more than that (`api/_utils/practiceField/tradeSizing.js:173`). It decides whether an input is believed.
    It never decides a limit. A record wrong by less than that is believed.
11. **An input whose fields throw when read** (a trap, not a record) makes the rule throw. Stored records cannot do this.
12. **The static guards are name scans.** They read the rule through the repository's lexer and catch a clock, a
    network call, a rounding call or an import by any plain spelling. Four ways past them are known and left: a name
    built while the code runs; a pattern that imports a whole folder without naming the file; a script tag in a web
    page; a file in a folder whose name begins with a dot. A reviewer planted all four and the rows stayed green. The
    rule's own seven imports are held by an exact list, which is the stronger guard.
13. **The fixture's bars are dated on weekdays,** not on the market calendar's sessions. The setup's three sessions
    are the scan's own for that night.

## 15. Seen outside the task, not fixed

- `api/_utils/practiceField/plannedLoss.js`, its header, still says nothing imports it and that task 6.2 decides
  (`api/_utils/practiceField/plannedLoss.js:4`). Ruling 2 says the file is taken as written, so it was left. One line for whoever
  next touches that file.
- On Windows only, four rows in the practice-book folder are red before and after this build (path separators in the
  rounding scan, line endings in the nightly prices' import guard, one timeout). They are green on Linux, which is
  what CI runs. Known, not this build's.

## 16. Disclosures

- **From Phase 0, kept in the record as told:** one printed line of a script's `steps` output held a count from the
  outcome stage (`"followedAcross":{"all":9,"independent":1,"stopped":0}`). It entered nothing: no figure of this
  build comes from it. The 21 stopped cases were not opened.
- **Files read again.** The prompt says not to read a file again unless it changed. This session's context was
  summarized several times, which drops what was read. After each summary the builder read again only what the next
  step needed: its own four sizing files; targeted lines of `plannedLoss.js`, `fills.js`, `money.js`,
  `setupScan/levels.js`, `setupScan/case.js`, `setupEvaluator/evidenceValues.js` and the lexer helper; and sections
  1, 3, 6 to 9 of its own Phase 0 report. No outcome report and nothing under the measurements folder was opened.
- **One reviewer ran `git status --short` in the live worktree,** against the brief. It reads and writes nothing.
  The second brief forbids it by name.
- **The fourth reviewer ran `git apply -R` on a copy inside its own review folder,** to rebuild the rule as it stood
  before the fixes and compare the two. It said so itself. Nothing under the repository was written and no git
  command ran there.
- **The scan's pure functions were called from scratch scripts,** on made-up levels, to check that records the scan
  can make are never refused by the rule's consistency checks: 40,000 random records and 160,000 made at an exact tie
  (a target exactly as far as the stop; a stop exactly 3% or 8% under the close). None was refused, and at every tie
  the book was handed the bound. No stored setup was read.
- **Three parts of the builder's own Phase 0 report were read again** (its steps, its limit order, its answer shape)
  to write section 9.

## 17. Every file changed

Against `main` at `260ed4637`. Six code files: 2,387 lines added, 4 removed. Two records.

| File | Added | Removed | What |
|---|---|---|---|
| `api/_utils/practiceField/tradeSizing.js` | 611 | 0 | New. The rule |
| `api/_utils/practiceField/tradeSizing.test.js` | 1,017 | 0 | New. 106 rows |
| `api/_utils/practiceField/tradeSizing.properties.test.js` | 511 | 0 | New. 25 rows |
| `api/_utils/practiceField/__fixtures__/tradeSizingCases.js` | 243 | 0 | New. Fixtures and the second arithmetic |
| `api/_utils/practiceField/fills.js` | 1 | 1 | The word `export` |
| `api/_utils/practiceField/plannedLoss.test.js` | 4 | 3 | One importer added to the list; two titles |
| `docs/audits/20261223_TRADE_SIZING_SESSION1_BUILD.md` | new | | This record |
| `docs/audits/20261223_TRADE_SIZING_SESSION1_REVIEW.md` | new | | The review record |

None of the eleven fenced files is touched. No file outside `api/_utils/practiceField/` and `docs/audits/` is touched.

The commits, in order:

| Commit | What |
|---|---|
| `7d5b67585` | The rule, its tests and fixtures, the one word, the importer row |
| `6b35acd29` | Rows for the five of the builder's 80 planted bugs that got through |
| `b70c89167` | What the three fresh reviews found |
| `c153c7a44` | What the fourth fresh review found in the fixes |
| `75a534029` | Rows for the three planted bugs that got through the last battery. Tests only |
| after it | These two records |
