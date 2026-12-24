# Sizing a paper trade (beta task 6.2), session 2: the price paid, the check at the fill, several plans in one window, the offline count. Build record

Dec 24, 2026. Branch `claude/trade-sizing-fill`, cut fresh from `origin/main` at `ed45caed1` (the merge of #1230;
session 1's #1231 is in it). `origin/main` was merged in once, at `3567ce189` (another build's merge, #1229), with no conflict. The code this record describes is `07f49d76cb9a06286fd596aaa33c2473b1b5e8c9`; the commits after it add
this record and the review record only. Draft pull request on Hold. Nothing is merged, deployed or switched on. $0: no
model call, no search, no vendor call, no read or write of the live database, no request to the live site, no deploy.

The letter this build answers: the page of Dec 23, 11:06 PM Central, "Astra's review of session 1, and the go for
session 2" (Astra's three rulings with her cases; what to build, items 1 to 5; the tests asked for by name; what the
session ends with). Under it, still binding: rulings A1 to A12 and P1 to P3 of the go for session 1, and the task
prompt's rulings of record 1 to 11. Where pages differ, the later one rules.

Every claim below is marked VERIFIED (read in the code at the line given, or run) or ASSUMED (not checked, with why).
A citation with no mark beside it in a table row carries the row's mark.

## 1. The verdict first

| What | Verdict | Evidence |
|---|---|---|
| Ruling 1: the money answer is judged on the price paid, at the choice and at the fill | Built. The band, the target and the order are asked of the scan's own exact functions at the price paid, with the setup's own stop and target | `api/_utils/practiceField/tradeSizing.js:415`, `api/_utils/practiceField/tradeSizing.js:417`, `api/_utils/practiceField/tradeSizing.js:418`. VERIFIED |
| Astra's three cases at a price paid of $100.20 | Reproduced, to her figures: 8.1337% away, Follow it only; 3.0938% away, sized, 79.737186 shares; $4.80 of reward against $5.20 of risk, Follow it only | `api/_utils/practiceField/tradeSizing.test.js:932`, `api/_utils/practiceField/tradeSizing.test.js:941`, `api/_utils/practiceField/tradeSizing.test.js:958`. VERIFIED |
| Astra's test: $100.20 with a stop of $92.184 is exactly 8% | It passes, and the book is handed 0.08 itself. Floating point alone writes 0.08000000000000006 | `api/_utils/practiceField/tradeSizing.test.js:967`. VERIFIED |
| The three edge fixtures | Fixed first: each fixture's low is now the one its stop is worked out from, through the scan's own functions. A record whose stored stop is not the one its rule works out is refused | `api/_utils/practiceField/__fixtures__/tradeSizingCases.js:113`, `api/_utils/practiceField/tradeSizing.test.js:1128`. VERIFIED |
| Ruling 2: a report date, by the session it affects | Built: before the entry (stated, sized), the entry through the scheduled sale (Follow it only), after the sale (sized, nothing stated), said to be known but unreadable (Follow it only) | `api/_utils/practiceField/tradeSizing.js:476`, `api/_utils/practiceField/tradeSizing.test.js:863`. VERIFIED |
| Ruling 3: the 20% is for one stock across the book | Built. Astra's example gives 24.875522 shares | `api/_utils/practiceField/tradeSizing.js:619`, `api/_utils/practiceField/tradeSizing.test.js:392`. VERIFIED |
| The rule's version | Moved on to `trade-sizing/v0.2-provisional`. Still provisional | `api/_utils/practiceField/tradeSizing.js:123`. VERIFIED |
| The check at the fill | Built: `fillTradeOf`. One window, 9:00 AM Central. The worked example fills 52 shares of the 74.726616 chosen, held by the opening half hour | `api/_utils/practiceField/tradeSizingFill.js:69`, `api/_utils/practiceField/tradeSizingFill.test.js:693`. VERIFIED |
| Several plans in one fill window | Built: `fillWindowOf`. One book as it stood, every other plan reserved in full, the same answer in every order. The fills together are checked against every limit before any is committed, each limit twice: the book after the window keeps it, and the fills take no room that was freed that morning (section 6). **Known, and for Astra to rule before task 7.1: on a book that is full on a limit, two plans that both open higher are refused together over a rounding remainder, in about a quarter of the windows measured (question 1)** | `api/_utils/practiceField/tradeSizingBook.js:133`, `api/_utils/practiceField/tradeSizingBook.test.js:189`. VERIFIED |
| The offline count | Run on the saved file, and once more on the final code after the reviews: the same figures both times (101 seconds on six processes the second time). Trend Follower: 45,163 setups. With the cost unknown none is sized (the saved file holds no company size, so the count cannot tell a stock's cost tier). With no cost 10,204 are sized; with the widest cost 9,770. Section 8 | Run. VERIFIED |
| The four tests Astra asks for by name | Each exists, at the choice and at the fill. Section 6 names the rows | VERIFIED |
| The two guard lists | Three named entries in the two files, nothing loosened. Shown whole in section 12. One entry more than the go lists: see section 11, question 3 | `api/_utils/setupScan/setupScanImportGuard.test.js:82`, `api/_utils/dailyBars/dailyBarsImportGuard.test.js:80`. VERIFIED |
| The scan's folder | No `export` was added. Nothing in it changed but the allow-list in its guard | `git diff --stat ed45caed1 07f49d76c -- api/_utils/setupScan`: one file, its guard: 8 lines added to its allow-list and one row title extended. VERIFIED |
| Pure files; nothing the app runs imports them | Held by a test that walks every folder, one for each new file, and one that holds the count's door shut: no file outside the count's own folder imports from it | `api/_utils/practiceField/tradeSizing.test.js:1363`, `api/_utils/practiceField/tradeSizing.test.js:1384`. VERIFIED |
| No words for a player | Reasons are codes. No sentence is written | Read. VERIFIED |
| Tests | 297 rows in this build's five test files, all pass, on Windows and on Linux: the rule 128, its properties 27, the fill 55, the window 44, the count 43. The two guards' 43 rows pass on Linux | Run. VERIFIED |
| The full suite, once, in WSL, after merging `origin/main` | **Green.** 2,018 test files passed, 16 skipped; 54,096 rows passed, 231 skipped, none failed. 472 seconds. Run once, at `07f49d76c`, which has `origin/main` merged in, after looking that no other chat's suite or planted-bug run was loading the PC | Run. VERIFIED |
| The lint gate | Exit 0, no warning, whole repository (`eslint . --config eslint.gate.config.js --max-warnings 0`), at `07f49d76c` | Run. VERIFIED |
| What the app ships | **Byte-identical** to `main`: 129 built files at `origin/main` (`3567ce189`) and 129 at `07f49d76c`, each with the same name and the same bytes | Run. VERIFIED |
| Planted bugs, one at a time | 589 planted on the final code, one at a time: 574 killed, 15 got through, none crashed. Ten of the 15 are shown to change nothing, three touch only dollars shown and change no answer on 300,000 made-up inputs, two take out a guard that no built case reaches | Review record, sections 6 and 7. VERIFIED |
| Fresh reviews | Eight fresh sessions on Sonnet 5.6, read-only: six on the build and two on the fixes. One real fault was found, in the window, and is fixed. 49 findings: 33 fixed, 1 partly fixed, 3 written into this record for tasks 6.4 and 7.1, 1 left as a known limit, 11 put as questions | Review record. VERIFIED |
| Open questions | Sixteen, question 1 to rule before task 7.1, for Astra and the founder. Each is built one way and held by tests | Section 11 |
| Not in this build | The choice screen and its words (task 6.4), the players' books and their store (task 7.1). No caller exists yet | |

## 2. What was built

| File | What |
|---|---|
| `api/_utils/practiceField/tradeSizing.js` | The rule, now asked at two moments: `sizeAt(asked, moment)`. `sizeTradeOf` asks it at the choice. The three changes of section 4 |
| `api/_utils/practiceField/tradeSizingFill.js` (new) | The check at the fill: `fillTradeOf`, `filledPositionOf`, `FILL_WINDOW` |
| `api/_utils/practiceField/tradeSizingBook.js` (new) | Several plans in one window: `fillWindowOf` |
| `api/_utils/practiceField/tradeSizing.test.js` | The choice: the worked examples, Astra's cases, every reason with its fixture, the guards |
| `api/_utils/practiceField/tradeSizing.properties.test.js` | The four properties over made-up cases, fixed seed |
| `api/_utils/practiceField/tradeSizingFill.test.js` (new) | The fill |
| `api/_utils/practiceField/tradeSizingBook.test.js` (new) | The window |
| `api/_utils/practiceField/__fixtures__/tradeSizingCases.js` | The fixtures, now made with the scan's own level functions, and the second arithmetic in exact fractions |
| `api/_utils/practiceField/__fixtures__/tradeSizingMadeUp.js` (new) | The made-up cases the property rows draw, shared by three test files |
| `api/_utils/setupScan/setupScanImportGuard.test.js` | Two named additions to its allow-list (section 12). Not this build's file |
| `api/_utils/dailyBars/dailyBarsImportGuard.test.js` | One named addition to its allow-list (section 12). Not this build's file |
| `scripts/experiments/trade-sizing-count/` (new, eight files) | The offline count: `source.mjs` (its one door), `count.mjs` (pure), `file.mjs`, `worker.mjs`, `render.mjs`, `run.mjs`, `count.test.js`, `__fixtures__/world.mjs` |
| `docs/audits/20261224_TRADE_SIZING_SESSION2_BUILD.md`, `..._REVIEW.md` | This record and the review record |

Unchanged from session 1: `plannedLoss.js`, `fills.js`, `plannedLoss.test.js`. It shows nothing to a player and moves
no money. Tasks 6.4 (the choice screen) and 7.1 (the players' books) are its callers; neither exists yet.

## 3. For tasks 6.4 and 7.1: the exact calls, every answer they must handle, and what 7.1 must store

### The call at the choice (task 6.4, the night before the entry)

```js
import { sizeTradeOf, plannedPositionOf } from 'api/_utils/practiceField/tradeSizing.js';

const answer = sizeTradeOf({ setup, option, book, prices: { fallWindow, fallWindowTrusted, dollarVolume }, cost, health, report });
```

`api/_utils/practiceField/tradeSizing.js:859`. VERIFIED

| Input | What it is | Who makes it today |
|---|---|---|
| `setup` | The scan's kept setup for the night, as stored, under the scan's own id (`{session}_{symbol}_{family}`): one whose id names another night or stock has no size. The family is held to the scan's form only (a word with no underscore in it); which families the scan has is not asked (question 14). `null` (or left out) means the scan found none | `caseOf` (`api/_utils/setupScan/case.js:43`). VERIFIED |
| `option` | `'low'`, `'standard'` or `'high'` | The choice screen (6.4) |
| `book` | The player's book valued by the caller at the signal night's prices: `equityCents`, `freeCashCents`, `marksSession` (the signal night), and `positions`, every open position and every plan chosen and not filled | Task 7.1. Nothing makes it today. ASSUMED: the shape is this rule's own, written in its header |
| `prices.fallWindow` | The 61 bars ending on the signal night | `windowOf(history, signalNight, 61, nights)` (`api/_utils/dailyBars/facts.js:186`). VERIFIED |
| `prices.fallWindowTrusted` | `true` only when the caller has checked that no session of those 61 bars is on the nights' not-trusted list. Saying nothing is not "trusted" | The caller. The offline count asks the scan's own gate (`scripts/experiments/trade-sizing-count/count.mjs:73`) |
| `prices.dollarVolume` | The 20-session average dollar volume ending on the signal night (A10) | `dollarVolumeOf(history, signalNight, nights)` (`api/_utils/dailyBars/facts.js:292`). VERIFIED |
| `cost` | The stock's cost tier, and whether it is known | `resolvedCostTier(symbol, snapshot)` (`api/_utils/practiceField/fills.js:71`). VERIFIED |
| `health` | `{ state, checkOwed }`: the plan check's four states and whether a check is owed and has not run | The states exist. Nothing produces `checkOwed` today: the caller must |
| `report` | **The session the next company report AFFECTS** (ruling 2): `{ known: true, touches: 'YYYY-MM-DD' }`, or `{ known: false }`, or left out. A report released after a close affects the NEXT session, and handing that session in is the caller's job: the rule cannot tell a release time from a date | Nothing produces it today: the caller must |

A position of the book is `{ id, symbol, state, shares, stop, price, plannedLossPerShare, allowancePerShare, option? }`. A
chosen plan's record also carries `target`, `reservedCents` and `version`: the fill reads the first two (below).
`symbol` is now required, written the one way the research list writes it (capital letters and digits, a hyphen before
a share class, as in `BRK-B`). `state` is `open` or `chosen`. `price` is the current mark of an open position and the
planned price paid of a chosen plan. `shares` is a whole number of micro-shares (six decimals). The planned loss and
the allowance of a share are the ones fixed at admission and made final at the fill (A3, A5). `freeCashCents` is cash
that no open position and no chosen plan has a claim on. At the choice the book must NOT hold this setup's own plan.

### The call at the fill (task 7.1, 9:00 AM Central on the entry session)

```js
import { fillTradeOf, filledPositionOf, FILL_WINDOW } from 'api/_utils/practiceField/tradeSizingFill.js';

const answer = fillTradeOf({
  setup, book, prices, cost, health, report,
  fill: { window: FILL_WINDOW, session, price, openingVolume: { ok: true, value, session } },
});
```

`api/_utils/practiceField/tradeSizingFill.js:69`. VERIFIED

| Input | What changes from the choice |
|---|---|
| `fill.window` | `'0900_central'`, the one window (P1). Any other is refused: `fill_unreadable` |
| `fill.session` | The plan's entry session. Another session is refused: `fill_unreadable` |
| `fill.price` | The fill's own price, BEFORE the cost. The rule works the price paid from it: price × (1 + the cost) |
| `fill.openingVolume` | The shares traded in the opening half hour: `{ ok: true, value, session }`, or `{ ok: false, reason }`. `session` is the session whose open the reading is of, and it must be the plan's entry session: a reading of another session, or one that does not say whose it is, is not this morning's (`opening_volume_unknown` because `another_session`; `api/_utils/practiceField/tradeSizingFill.test.js:321`). Unknown is no fill (ruling 5) |
| `option` | Not handed in. It is read from the book's own record of the chosen plan, so a fill is never worked on another budget than the one chosen (`api/_utils/practiceField/tradeSizing.js:709`) |
| `book` | The book AS IT STOOD BEFORE THE WINDOW, valued again at the window's prices (A1): `marksSession` is the entry session; equity and every open position's `price` are that morning's; `positions` holds every open position, every other chosen plan, and this plan's own record exactly as `plannedPositionOf` made it. **The rule checks that it is:** the record's `stop` and `target` must be the setup's own, and its `reservedCents` must be its shares at its planned price paid. A record that says otherwise makes the book unusable, named (`api/_utils/practiceField/tradeSizingFill.test.js:441`). `freeCashCents` still leaves out every reservation, this plan's own included: the rule gives this plan's claim back itself, and free cash with that claim is never more than the equity (`api/_utils/practiceField/tradeSizingFill.test.js:480`) |
| `setup`, `prices` | As at the choice: the stored setup, and the 61 bars and the dollar volume ending on the signal night |
| `cost`, `health`, `report` | As known NOW. A cost that has become unknown refuses (A9). A report now known inside the exposure refuses (A8). A plan since found strained or broken refuses (ruling 9) |

### The call for a whole window (task 7.1, when several chosen plans fill the same morning)

```js
import { fillWindowOf } from 'api/_utils/practiceField/tradeSizingBook.js';

const window = fillWindowOf({ book, plans: [{ setup, fill, prices, cost, health, report }, /* one a plan */] });
// { version, at: 'fill_window', usable, why, answers, combined }
```

`api/_utils/practiceField/tradeSizingBook.js:133`. VERIFIED. **A caller with more than one plan in a window must use this
call, not `fillTradeOf` plan by plan:** only this one checks the fills together.

### The answer (the same fields at the choice and at the fill)

Every answer has the same fields (`api/_utils/practiceField/tradeSizing.test.js:1255`. VERIFIED).
New or changed in session 2 is in bold.

| Field | Meaning |
|---|---|
| `version`, `plannedLossVersion` | **`trade-sizing/v0.2-provisional`** and task 5.4's `planned-loss/v0.1-provisional`. Store both with the answer |
| `at` | `'choice'` or **`'fill'`** |
| `setup` | Answer one: `{ found, id, symbol, session, family }`. A setup that takes no money is still a setup (ruling 7) |
| `money` | Answer two: `{ answer, reasons }`. `answer` is one of the four below |
| `option` | `{ id, share: { num, den }, budgetUsd }` |
| **`plan`** | At the fill only: the chosen plan as the book recorded it, `{ option, shares, microShares, reservedUsd }`. Null at the choice |
| `entry` | `{ price, mark, basis, session, costFraction }`. `price` is the price paid (A2). **`mark` is the signal close at the choice (`basis: 'signal_close'`) and the fill's own price at the fill (`basis: 'fill_price'`)** |
| `stop` | **`{ price, basis, distance, side, forBook, tie, scan }`. `distance` and `side` are on the price paid (`basis: 'price_paid'`). `forBook` is the distance to hand a book whose own band check compares a raw number: the bound itself at a tie. `scan` is the scan's own reading on the signal close, `{ side, distance, tie }`: reported, never a reason by itself** |
| `target` | **`{ price, basis, check, reward, risk, tie, scan }`. `check` is the money answer's own, on the price paid: `passed`, `failed` or `unknown`. `reward` and `risk` are dollars a share from the price paid, for show: the verdict is `check` with its `tie`, and at a tie the two are shown as the one number they exactly are. `scan` is the scan's close check as stored: `passed`, `failed` or `unknown`** |
| `perShare` | `{ usd, parts: { toStop, atr14, overnight, cost }, allowance, fall, costTier, costFraction }`. `usd` is the planned loss of one share, unrounded. **At the fill these are the FINAL figures, at the actual price paid (A3, A5)** |
| `size` | Null unless sized: `{ shares, microShares, usd, plannedLossUsd, toStopUsd, stressedLossUsd }`. **`microShares` is the size of record.** The dollar figures are for showing and are never compared again |
| `limits` | Every limit in the fixed order, each `{ id, role, appliesAt, shares, microShares, usd, limitUsd, usedUsd, roomUsd, perShareUsd }`. **Nine now: `opening_volume` and `chosen_size` carry numbers at the fill only** |
| `binding`, `bindingAll` | The limit named, and every limit that ties with it |
| `stated` | Said, never blocking: `plan_check_owed`, `report_date_unknown` |
| `inputs` | What the answer was worked on: the book, the dollar volume, the bars' window, **`report: { known, touches, place }` with `place` one of `before_entry`, `inside_hold`, `after_hold`, and `fill: { window, session, price, openingVolumeShares }` at the fill** |

### Every answer a caller must handle

| Where | `money.answer` | When | What the caller has |
|---|---|---|---|
| Choice or fill | `sized` | Every check passed and the smallest ceiling is at least $1 at the price paid | `size`, `limits`, `binding`. `reasons` is empty. At the choice: the size to offer. At the fill: the size to fill |
| Choice or fill | `follow_only` | Any reason of section 9. The setup is followed with no money. **A refused fill is this answer** | `reasons`: every reason found, each once, in the fixed order, each naming the input it speaks of. `size` is null. `limits` is filled only when the reason is `no_room` or `size_out_of_range` |
| Choice; at the fill only if the book's record of the plan says `high` | `locked` | The option is `high` | One reason, `option_locked`. No other check is made and no number is given |
| Choice or fill | `not_asked` | `setup` is null or left out | `setup.found` is false. Nothing else |

A reason of a price check says its basis: `signal_close` when the scan's own close check failed, `price_paid` when the
money answer's check failed, with `price`, `distance` and `bound`, **so a caller can later say the cost was counted**
(for the choice screen's sentence, which is task 6.4's and the founder's to approve).

| A window's answer | When | What the caller does |
|---|---|---|
| `usable: false`, `why: 'plans_missing'`, `'plan_unnamed'` or `'plan_twice'` | The list of plans cannot be read: none, one with no setup id, one setup twice | Nothing is answered. Fix the call |
| `usable: true`, `combined: null` | No plan had a size | Commit nothing. Each answer has its reasons |
| `usable: true`, `combined.kept: true` | The fills together keep every limit and take no room that was freed that morning | Commit exactly the answers that are `sized`, each at its `size.microShares` |
| `usable: true`, `combined.kept: false` | The fills together pass a limit, or take room that was freed that morning | **Commit nothing.** Every answer that had a size is now `follow_only` with `window_over_limit`: its `limits` names each limit once, and its `stocks` the stocks whose 20% it is. `combined.limits` shows each row; `combined.checked` shows the sizes that were checked together |

A row of `combined.limits` is `{ id, symbol, kept, withinLimit, withinReserved, limitUsd, usedUsd, roomUsd, aboveReservedUsd,
freeBeforeUsd }`. `withinLimit`: the book after the window (`usedUsd`) is within the limit (`limitUsd`). `withinReserved`:
what the fills take above their own plans' reservations (`aboveReservedUsd`) fits in the room no plan had a claim on
before the window (`freeBeforeUsd`). `kept` is both. `symbol` is the stock of a 20% row, and null in the other rows
(`api/_utils/practiceField/tradeSizingBook.js:95`. VERIFIED). **A plan of the window
that is still in the book and is not handed in stays counted at what it reserved,** exactly as one that is refused.

`fillTradeOf` and `sizeTradeOf` never throw on any input. `sizeAt` throws one `TypeError` when it is handed a moment
that is neither the choice nor a fill, which only a programming mistake can do
(`api/_utils/practiceField/tradeSizing.js:687`. VERIFIED).

### What task 7.1 must store

**When a player chooses a sized plan.** `plannedPositionOf(answer)` (`api/_utils/practiceField/tradeSizing.js:870`.
VERIFIED) hands back the book's record of a plan chosen and not filled yet:

`{ id, symbol, state: 'chosen', option, shares, stop, target, price, plannedLossPerShare, allowancePerShare, reservedCents, version }`

- Put it into `book.positions`. The next sizing on the same book counts it in full, and the 20% for its stock counts it.
- Take `reservedCents` off the book's free cash. It is the plan's claim: its shares at its planned price paid, rounded
  UP to the cent.
- Keep `option`: the fill reads it. Keep `shares`: the fill is never above it.
- **The stored record is the rule's truth, so task 7.1 must keep it from being written again after the choice.** The
  fill catches a record changed in one field. A record changed consistently (its option, its shares and its claim
  together) is believed, and fills at the changed size: the rule cannot tell it from a real one. The second look at the
  fixes showed this (S2H-5). `version` is stored and is not read at the fill (question 15).
- **Store the record as it is handed back, and change nothing in it.** The fill holds it to the setup: another `stop` or
  `target` than the setup's own, or a `reservedCents` that is not its shares at its planned price paid, and the fill is
  refused with the book named unusable. `version` is the rule that made the record.
- Store the whole answer beside it (both versions, `entry`, `stop`, `target`, `perShare`, `size`, `limits`, `binding`,
  `stated`, `inputs`): it is the record of what the player was shown, and of the cost having been counted.

**At the fill, when the answer is `sized`.** `filledPositionOf(answer)` (`api/_utils/practiceField/tradeSizingFill.js:81`.
VERIFIED) hands back the record of the position the fill opens:

`{ id, symbol, state: 'open', option, shares, stop, target, price, pricePaid, plannedLossPerShare, allowancePerShare, version }`

- It REPLACES the chosen record: the plan's reservation is given back to free cash and the fill's cost is taken, by the
  book's own money functions.
- `plannedLossPerShare` and `allowancePerShare` are FINAL here, at the actual price paid, and are frozen (A3, A5). Never
  work them out again.
- `price` is the position's mark at the fill (the fill's own price). Mark it again at each later valuation. `pricePaid`
  is what a share cost, and does not change.
- `pricePaid` is the exact product of the fill's price and (1 + the cost), read as the nearest number. The engine's own
  floating product (`fills.js`) can sit a last digit from it: never test the two for equality.
- The record carries no cash figure: what the fill cost is the book's own money functions' to work out from the shares
  and the price paid. The distance to hand a book whose band check compares a raw number is `stop.forBook` in the stored
  ANSWER, not in the record.
- **A book that keeps whole cents checks its cash floor once more, on its own figures, before it commits a window.**
  The window's cash row adds each fill's exact dollars (a fill of 20.645993 shares at $103.5034 is $2,136.93047). Two
  fills that meet the cash limit exactly can leave the book one cent under its floor once each fill's cash is rounded
  to a whole cent (question 16).

**At the fill, when the answer is `follow_only`.** The setup stays followed with no money (P1). Remove the chosen
record, give its reservation back, and store the reasons. Whether a player's book tries again at a later slot is task
7.1's to settle: this rule answers one window.

Seven things a caller must know:

1. **At the choice the book must not hold this setup's own plan; at the fill it must hold it, chosen, with its option.**
   Either way round is refused and named (`book_holds_this_setup`, `plan_not_chosen`).
2. **Every position needs its stock's symbol, written one way.** One without it makes the whole book unusable
   (`book_position_unusable`): a position is never skipped.
3. **To import the rule, a caller changes one test row.** The row that holds "nothing the app runs imports it" lists
   the three files' only importers (`api/_utils/practiceField/tradeSizing.test.js:1363`). Tasks 6.4 and 7.1
   add their file to that list as a named addition. VERIFIED
4. **A book that tries a refused fill again later in the session** would need the rule asked again with that window's
   name, and today the rule knows one window only.
5. **The opening half hour's reading must say its session.** One that does not is refused, as one of another morning is.
6. **The count's folder is not a way in.** The offline count's door passes the rule on, so a row holds that no file
   outside `scripts/experiments/trade-sizing-count/` imports from that folder
   (`api/_utils/practiceField/tradeSizing.test.js:1384`). A caller imports the rule's own files. VERIFIED
7. **A whole window can come back refused, and on a full book that is common.** When the fills of a window fail
   together, every fill that had a size is answered Follow it only with `window_over_limit`, and none is committed. On
   a book that is full on a joint limit, two plans that both open above their planned price were refused this way in
   about a quarter of the windows measured, each over a remainder of millionths of a dollar (section 6; question 1).

## 4. The three changes to the rule at the choice, as built

### Ruling 1: the money answer is judged on the price paid

With E the price paid, S the setup's own stop and T its own target, the money answer's own check is: S < E < T; T less
E at least E less S; 0.03 ≤ (E less S) ÷ E ≤ 0.08.

| What the ruling says | As built | Where |
|---|---|---|
| "The scan's own answers on the signal close stay what they are... Its close check must still pass." | The stored close check is read first. A setup it failed has no money, said on the basis `signal_close`, and is not judged again on the price paid | `api/_utils/practiceField/tradeSizing.js:377`, `api/_utils/practiceField/tradeSizing.js:773`. VERIFIED |
| "The money answer gets its own check, on the planned price paid at the choice and on the actual price paid at the fill." | One function, called at both moments. The price paid is the mark × (1 + the cost): the signal close at the choice, the fill's price at the fill | `api/_utils/practiceField/tradeSizing.js:766`, `api/_utils/practiceField/tradeSizing.js:285`. VERIFIED |
| "Use the setup's own stop and target throughout. Never move either to qualify. The planned-loss allowance is not part of the target comparison." | The scan's `checkAt` is handed the price paid and the setup's own levels, unchanged. The allowance is not an input to it | `api/_utils/practiceField/tradeSizing.js:417`, `api/_utils/practiceField/tradeSizing.test.js:1040`. VERIFIED |
| "The scan's band side on the close is no longer a reason for Follow it only by itself. It stays in the answer as the scan's own, reported." | `stop.scan` reports it. No reason is added for it. A stop too close on the close and inside the band on the price paid is sized (Astra's second case) | `api/_utils/practiceField/tradeSizing.js:398`, `api/_utils/practiceField/tradeSizing.test.js:1080`. VERIFIED |
| "Each reason says its basis (the price paid), with the distance and the bound" | `{ code, input: 'entry.price', basis: 'price_paid', price, distance, bound }` | `api/_utils/practiceField/tradeSizing.js:428`. VERIFIED |
| "An unchanged price and cost tier must give the same band and target answers at the choice and at the fill." | It is the same function on the same numbers. Held on the worked example, on each of Astra's cases, and over the made-up cases | `api/_utils/practiceField/tradeSizingFill.test.js:54`. VERIFIED |
| "Compare in exact decimals, as the scan does, and hand the book the bound itself at a tie." | Both comparisons are the scan's own exact ones. `stop.forBook` is the bound itself at a tie | `api/_utils/practiceField/tradeSizing.js:442`. VERIFIED |
| "Use the scan's own exported functions where they do what is needed... Change nothing else in the scan's folder." | `checkAt` and `stopBandOf` were already exported and do what is needed. No `export` was added. The scan's folder is unchanged but for its guard's allow-list | `api/_utils/practiceField/tradeSizing.js:116`. VERIFIED |
| "Fix the three edge fixtures first... Make each fixture's inputs agree with one another, through the scan's own functions." | Done first. A fixture asks for a stop and is given the low that the scan's rule makes that stop from; its levels, close check and band reading are then the scan's own functions' answers. A review then found two more inputs that did not agree (the order rows' low sat above their close, and a changed close left the dollar volume as it was): each is made to agree now | `api/_utils/practiceField/__fixtures__/tradeSizingCases.js:116`, `api/_utils/practiceField/__fixtures__/tradeSizingCases.js:113`. VERIFIED |

**Astra's three cases,** at a price paid of $100.20 (close $100, cost 0.20%, a small company; range 3.0564, worst fall 2%):

| Stop | Target | On the close (the scan's own, reported) | On the price paid | Money answer | Astra's figure |
|---|---|---|---|---|---|
| $92.05 | $120 | 7.95% away, inside the band | 8.1337% away | Follow it only: `stop_too_far`, basis `price_paid`, distance 0.081337, bound 0.08 | 8.1337% away, Follow it only. **Same** |
| $97.10 | $120 | 2.90% away, too close | 3.0938% away | Sized: **79.737186 shares**. Loss of a share 3.10 + 3.0564 + 2.004 + 0.2004 = 8.3608; $666.666… ÷ 8.3608 | 3.0938% away, sized, 79.737186 shares. **Same** |
| $95.00 | $105 | 5.00 either way: passes at a tie | $4.80 of reward against $5.20 of risk | Follow it only: `target_nearer_than_stop`, basis `price_paid`, distance 4.8, bound 5.2 | $4.80 against $5.20, Follow it only. **Same** |

Rows: `api/_utils/practiceField/tradeSizing.test.js:932`, `api/_utils/practiceField/tradeSizing.test.js:941`, `api/_utils/practiceField/tradeSizing.test.js:958`. VERIFIED by running them. No
difference from Astra's figures was found, so there are no inputs and no difference to show.

**The exact boundaries, each on the price paid** (the tests Astra asks for by name):

| Boundary | At the choice | At the fill |
|---|---|---|
| Exactly 8% | $100.20 with a stop of $92.184: sized, the book handed 0.08 (`api/_utils/practiceField/tradeSizing.test.js:967`) | A fill at $100.50 pays $100.701; a stop of $92.64492 is exactly 8% under it: it fills (`api/_utils/practiceField/tradeSizingFill.test.js:135`) |
| Exactly 3% | $100.20 with a stop of $97.194: sized, the book handed 0.03 (`api/_utils/practiceField/tradeSizing.test.js:992`) | A fill at $99.50 pays $99.699; a stop of $96.70803 is exactly 3% under it: it fills (`api/_utils/practiceField/tradeSizingFill.test.js:156`) |
| The target exactly as far as the stop | $5.20 either way: sized (`api/_utils/practiceField/tradeSizing.test.js:1000`) | $5.701 either way: it fills (`api/_utils/practiceField/tradeSizingFill.test.js:170`) |

VERIFIED by running them.

### Ruling 2: a report date, by the session it affects

| The report's affected session | Astra's treatment | As built |
|---|---|---|
| Before the entry session | State `report_date_unknown`. Sizing allowed | Stated, sized. `inputs.report.place` is `before_entry` |
| The entry session through the scheduled sale, both included | Follow it only | `report_inside_hold`, with the date and the two ends |
| After the scheduled sale | Sizing allowed, nothing stated | Sized, nothing stated. `place` is `after_hold` |
| Said to be known, but unreadable | `report_unreadable`. Follow it only | `report_unreadable`: a date that is not a date the calendar has, or a report that does not say whether it is known |
| Not known (left out, or `known: false`) | (A8) stated, does not block | Stated `report_date_unknown`, sized |

`api/_utils/practiceField/tradeSizing.js:476`; rows `api/_utils/practiceField/tradeSizing.test.js:863`
and `api/_utils/practiceField/tradeSizing.test.js:893` (the "stale report
dates" Astra asks for by name: a known date already before the entry session is a report already out, so the next
one's date is not known). At the fill it is checked again with what is known then
(`api/_utils/practiceField/tradeSizingFill.test.js:517`). VERIFIED

"The input is the affected trading session... That is the caller's to hand in correctly, and the record says so." It
is said in the rule's header, in section 3 above, and held by a row: a report released after the signal night's close,
handed in as the ENTRY session, is caught; handed in as the signal night, it is not.

### Ruling 3: the 20% is for one stock across the book

Room left = the larger of zero and (20% of marked equity less what the book already has in that stock). Open positions
count at their current marks, chosen plans at their planned prices paid. The room is divided by the proposed price paid
and the shares are rounded down (`api/_utils/practiceField/tradeSizing.js:647`. VERIFIED).

**Astra's example:** a $100,000 book with $10,000 held and $7,500 chosen in the same stock has $2,500 left, which at
$100.5004 is **24.875522 shares**. As built: the limit shows $20,000, used $17,500, room $2,500, a share $100.5004,
24.875522 shares, and that is the size (`api/_utils/practiceField/tradeSizing.test.js:392`).
VERIFIED. **Same.**

| What the ruling says | As built | Where |
|---|---|---|
| "Every position must carry a usable stock symbol, written one way. One without it makes the book unusable, named." | A symbol is capital letters and digits, with one hyphen before a share class. Anything else (none, small letters, a dot class) makes the book unusable: `book_position_unusable`, naming the position | `api/_utils/practiceField/tradeSizing.js:241`, `api/_utils/practiceField/tradeSizing.test.js:431`. VERIFIED |
| "At the fill, the plan's own reservation is replaced, never counted twice." | At the fill the plan's own chosen record is left out of every sum, its claim on cash is given back, and its chosen size is the ceiling `chosen_size` | `api/_utils/practiceField/tradeSizing.js:611`, `api/_utils/practiceField/tradeSizingFill.test.js:340`. VERIFIED |
| "The refusal of a book that already holds this setup's own plan stays." | It stays, at the choice. At the fill a book that holds it as an OPEN position has filled it already and is refused the same way | `api/_utils/practiceField/tradeSizing.js:586`. VERIFIED |
| "Whether a book may hold one stock twice at all is still task 7.1's. The cap holds either way." | Another setup in the same stock is capped, never refused for that | `api/_utils/practiceField/tradeSizing.test.js:463`. VERIFIED |
| "The rule's version moves on with these changes and stays provisional." | `trade-sizing/v0.2-provisional` | `api/_utils/practiceField/tradeSizing.js:123`. VERIFIED |

## 5. The check at the fill, step by step on one worked example

The fill is the choice's rule asked again on what is true at the window (`api/_utils/practiceField/tradeSizing.js:686`. VERIFIED).

**The night before.** The scan's pullback: close $100.40, stop $96.7459, target $108.40, range (ATR14) 3.0564, worst
fall 2%. A mid-size company (cost 0.10% a side). The standard option. A book of $100,000 holding 100 shares of another
stock, bought at $100 with a stop of $96. Chosen: **74.726616 shares**, reserving $7,510.06.

**The morning.** The stock opens at $101.80. The held shares are marked at $103, so the book is worth $100,300. The
opening half hour of the entry session trades 5,200 shares.

| Step | The arithmetic | Result |
|---|---|---|
| 1. The price paid | $101.80 × 1.001 | **$101.9018** |
| 2. The order | $96.7459 < $101.9018 < $108.40 | Passes |
| 2. The target | $108.40 less $101.9018 = $6.4982 of reward; $101.9018 less $96.7459 = $5.1559 of risk | Passes: 6.4982 ≥ 5.1559 |
| 2. The band | $5.1559 ÷ $101.9018 | 5.0597%: inside 3% to 8% |
| 3. The loss of a share, final | 5.1559 to the stop + 3.0564 of range + 2.038036 for the worst fall (101.9018 × 2%) + 0.1019018 to sell (101.9018 × 0.10%) | **$10.3522378** (the allowance below the stop: $5.1963378) |
| 4. The book, marked again | Equity $100,300. Free cash $82,489.94, with the plan's own $7,510.06 given back | |
| 4a. The budget | $100,300 × 2 ÷ 300 = $668.67 to lose; ÷ 10.3522378 | 64.591509 shares |
| 4b. Cash kept free | $82,489.94 + $7,510.06 less 10% of $100,300 = $79,970; ÷ 101.9018 | 784.775146 |
| 4c. Planned risk (3%) | $3,009 less the held shares' $888.88 = $2,120.12; ÷ 10.3522378 | 204.798232 |
| 4d. Distance to stops (8%, a measure) | $8,024 less the held shares' $700 = $7,324; ÷ 5.1559 | 1,420.508543 |
| 4e. Joint stressed loss (8%) | $8,024 less the held shares' $1,188.88 = $6,835.12; ÷ (5.1559 + 5.1963378) | 660.255312 |
| 4f. One stock (20%) | $20,060, and the book has none of this stock; ÷ 101.9018 | 196.856188 |
| 4g. Daily volume (0.1%) | 0.1% of $97,550,000 = $97,550; ÷ 101.9018 | 957.294179 |
| 4h. The opening half hour (1%) | 5,200 shares ÷ 100 | **52** |
| 4i. The size chosen | The plan's own record | 74.726616 |
| 5. The fill | The smallest of the nine | **52 shares, $5,298.89, planning to lose $538.32.** Held by `opening_volume` |
| 6. The record | `filledPositionOf`: 52 shares, stop $96.7459, target $108.40, mark $101.80, price paid $101.9018, loss of a share $10.3522378, allowance $5.1963378, the rule's version | Final, frozen |

Rows: `api/_utils/practiceField/tradeSizingFill.test.js:624` and the seven rows under it; each
of the nine ceilings is worked a second way, in exact fractions, by the test. VERIFIED by running them.

With a busier open the budget would hold it, at 64.591509 shares: fewer than the 74.726616 chosen, because at the
higher price a share plans to lose more. A size is only ever reduced at the fill.

| What item 2 of the go says | As built | Where |
|---|---|---|
| "One window, 9:00 AM Central." | `FILL_WINDOW`. Any other window, another session than the entry session, or a price that is not a price: `fill_unreadable`, naming which | `api/_utils/practiceField/tradeSizingFill.js:32`, `api/_utils/practiceField/tradeSizingFill.test.js:554`. VERIFIED |
| "Equity is marked again (A1)." | The book handed in must be valued on the entry session; one still valued on the signal night is `book_marks_stale`. Every limit is a share of that morning's equity | `api/_utils/practiceField/tradeSizing.js:750`, `api/_utils/practiceField/tradeSizingFill.test.js:257`. VERIFIED |
| "The price paid is the actual one. The band, the target and the order are checked on it." | Section 4, ruling 1: the same check, on the fill's price × (1 + the cost) | `api/_utils/practiceField/tradeSizingFill.test.js:131`. VERIFIED |
| "The 3%, the 8% and the joint stressed loss are final at the fill (A3 to A5), the 20% is per stock" | Each is worked on the loss of a share and the allowance at the actual price paid, on the book as marked that morning. The record a fill hands back carries those final figures | `api/_utils/practiceField/tradeSizingFill.test.js:664`, `api/_utils/practiceField/tradeSizingFill.test.js:377`. VERIFIED |
| "the opening-volume cap of 1% of the opening half hour applies and may only reduce" | One share in a hundred of those traded. It is one more ceiling: it can only lower the smallest | `api/_utils/practiceField/tradeSizing.js:658`, `api/_utils/practiceField/tradeSizingFill.test.js:284`. VERIFIED |
| Ruling 5: "Opening volume unknown at the fill: no fill." | `opening_volume_unknown`, with why. A reading of another session than the entry session, or one that does not say its session, is unknown too | `api/_utils/practiceField/tradeSizing.js:747`, `api/_utils/practiceField/tradeSizing.js:745`. VERIFIED |
| "the report is checked again (A8), an unknown cost refuses (A9)" | Both are asked again with what is handed in at the fill | `api/_utils/practiceField/tradeSizingFill.test.js:530`. VERIFIED |
| "A size is only ever reduced at the fill, never raised." | The chosen size is itself a ceiling, last in the order. Held over the made-up cases on a changed morning | `api/_utils/practiceField/tradeSizingFill.test.js:795`. VERIFIED |
| "A refused fill stays followed with no money, and its reason is named." | `follow_only`, `setup.found` true, `size` null, every reason listed | `api/_utils/practiceField/tradeSizingFill.test.js:600`. VERIFIED |
| "Nothing is sold to make room." | The three files read a book and answer. None writes, sells or changes a position | Read. VERIFIED |

## 6. Several plans in one fill window (A11)

| What A11 and item 3 say | As built | Where |
|---|---|---|
| "One book as it stood before the window" | Every plan is answered by `fillTradeOf` on the same book object, unchanged | `api/_utils/practiceField/tradeSizingBook.js:143`. VERIFIED |
| "every other plan reserved in full" | When one plan is answered, every other chosen plan is counted at the shares and the planned prices it was chosen with, whatever its own fill does that morning | `api/_utils/practiceField/tradeSizingFill.test.js:358`, `api/_utils/practiceField/tradeSizingBook.test.js:216`. VERIFIED |
| "No increase above the chosen amount" | `chosen_size` | `api/_utils/practiceField/tradeSizingBook.test.js:243`. VERIFIED |
| "room freed that morning is not handed out again" / "No redistribution of what one plan does not use" | Each plan is answered beside the others' whole reservations, so a plan alone never takes another's room. **And the fills together are held to it:** what they take above their own plans' reservations must fit in the room no plan had a claim on before the window. A plan that is cut, refused or not handed in stays counted at what it reserved | `api/_utils/practiceField/tradeSizingBook.js:93`, `api/_utils/practiceField/tradeSizingBook.test.js:234`, `api/_utils/practiceField/tradeSizingBook.test.js:558`. VERIFIED |
| "The answer does not depend on the order the plans are handed in." | Each plan is worked alone on the same book, and the answers come back in the order of the setups' ids. Held on all six orders of three plans, and over made-up windows | `api/_utils/practiceField/tradeSizingBook.test.js:831`. VERIFIED |
| "The combined fills are checked against every limit before any is committed." | After every plan is answered, the book after the window is put together (every position that is not one of the window's reservations, plus every fill at its own price paid) and checked against the cash floor, the 3%, the 8% of distance to the stops, the 8% of joint stressed loss, and the 20% for each stock a fill is in. Each of those limits is checked twice: the book after the window keeps it (`withinLimit`), and no freed room is used (`withinReserved`) | `api/_utils/practiceField/tradeSizingBook.js:66`, `api/_utils/practiceField/tradeSizingBook.test.js:879`. VERIFIED |
| The exact boundary of the second check | Two fills that take exactly the room that was free of every claim are kept, the limit met to the cent. With one cent less free they are refused together | `api/_utils/practiceField/tradeSizingBook.test.js:445`. VERIFIED |
| A fill at its planned price, in a window that fails | Refused with the others: none is committed (question 1) | `api/_utils/practiceField/tradeSizingBook.test.js:576`. VERIFIED |
| "one stock's exposure shared across plans in the same window" (asked for by name) | Five rows: two plans in a stock the book already holds, on an unchanged morning, a higher open, a book worth less, and a stock already at its 20% | `api/_utils/practiceField/tradeSizingBook.test.js:254`. VERIFIED |

**When the combined check fails.** Each plan is answered beside the others' PLANNED figures. A fill takes more of a
joint limit than its plan reserved when a share costs more, or plans to lose more, that morning than the night before:
at a higher price paid. One such fill alone always fits in the room no plan had claimed, because its own check counted
every other plan at what it reserved. Two such fills can each pass alone and pass a limit together. A changed equity
alone refuses nothing. The worked case in the tests: two plans, each held by the
daily volume at 49.487621 shares, each planning to lose $542.65 at that morning's price against $450.29 as planned,
beside positions already using $1,999.98 of the 3%. Each alone has $549.73 of room and takes $542.65. Together
they use **$3,085.29 against $3,000** (the parts above are each rounded to the cent). As built, **no fill of that window is committed**: each is
answered Follow it only with `window_over_limit`, naming `planned_risk`
(`api/_utils/practiceField/tradeSizingBook.test.js:346`. VERIFIED). Nothing is reduced by a rule of this
build's making, and nothing is sold. This is question 1 of section 11.

**On a book that is full on a limit, a rounding remainder is enough (found by the second look at the window, and
measured again on this code).** A book is full on a joint limit when the last plan chosen was cut by it: the room no
plan has claimed is then only what rounding that plan's shares down to six decimals left over. The measured book:
three standard positions, FIXT chosen at 74.726616 shares (held by its budget), then OTHR chosen and cut by the 3% to
37.36555 shares. Both were planned at $100.40. The next morning each opens between $100.41 and $102.00, every pair of
prices a cent apart: 25,600 windows, and in every one both plans fill when answered alone.

| Book | Windows | Refused together | Largest amount over the limit |
|---|---|---|---|
| Full on the 3% (the book above) | 25,600 | 6,564 (25.6%) | $0.0000068 |
| Full on the joint stressed loss (one position beside: 100 shares at $200, stop $134) | 25,600 | 5,578 (21.8%) | $0.0000065 |
| Room to spare (the same position with its stop at $135, and at $136) | 25,600 each | 0 | |
| The second plan cut by the cash floor | 25,600 | 0 | |

At $100.41 and $100.42 the book after the two fills plans to lose $3,000.0000047 against $3,000. Both fills are
refused, and the row shows `limitUsd: 3000, usedUsd: 3000` beside `withinLimit: false`: the dollars shown are rounded
to the cent and the two checks are exact. With FIXT at its planned $100.40 and OTHR at $100.42, both fill
(`api/_utils/practiceField/tradeSizingBook.test.js:475`. VERIFIED by running it. The
table is from a scratch script run on this code, not from a test). Why it happens: a plan held by its budget takes its
budget less a rounding remainder, at the choice and again at the fill, and the two remainders differ; the plan beside
it may take all the room no plan claimed. None of it is a floating-point effect. The arithmetic is exact, and the
limit is passed, by less than a thousandth of a cent. Whether a window should be refused over that is question 1 of
section 11, to rule before task 7.1 calls the window. No rule was changed for it in this build.

**When the fills take freed room.** A plan that takes no fill that morning (found broken, refused for a report, its
opening volume unknown, or not handed in) leaves room: its reservation is still in the book and its fill is not. The
first reviews of this session found two fills that opened higher taking that room: each passed alone, and the book
after the window was inside every limit. That is the handing out again that A11 forbids, so the second check refuses
it. The worked case in the tests: a book $100 above its cash floor, three plans of the same size, the third found
broken. The two fills cost $200 more than they reserved. The book after the window is $4,824.52 INSIDE the cash limit,
because the third plan's $4,924.52 is not spent; but only $100 was free of every claim before the window. **No fill of
that window is committed** (`api/_utils/practiceField/tradeSizingBook.test.js:558`:
five ways the third takes no fill). With $300 free before the window the same two fills are kept, whatever the third
does (`api/_utils/practiceField/tradeSizingBook.test.js:603`). Two properties hold
this together, each a row over 435 made-up windows: a window that uses no freed room is always within its limits
(`api/_utils/practiceField/tradeSizingBook.test.js:879`), and whether the others fill never
depends on a plan that takes no fill, found broken or not handed in at all
(`api/_utils/practiceField/tradeSizingBook.test.js:901`). VERIFIED by running them.

## 7. The limits, in the fixed order

`api/_utils/practiceField/tradeSizing.js:158`. VERIFIED

| # | Limit | The number of record | Changed in session 2 |
|---|---|---|---|
| 1 | `budget` | The option's share of marked equity: 1/300 (low), 2/300 (standard); ÷ the loss of a share | Equity is marked again at the fill; the loss of a share is the fill's |
| 2 | `cash_kept_free` | Free cash less 10% of equity (rounded up to the cent); ÷ the price paid | At the fill the plan's own claim is given back first |
| 3 | `planned_risk` | 3% of equity, less what every open position and chosen plan planned to lose; ÷ the loss of a share | At the fill the plan's own reservation is left out |
| 4 | `stop_distance` | 8% of equity, less every position's distance to its stop; ÷ this trade's distance. A measure: reported and checked, never the one named | The same |
| 5 | `joint_stressed_loss` | 8% of equity, less every position's distance plus allowance, each share capped at its price; ÷ this trade's. Provisional | The same |
| 6 | `single_position` | **20% of equity for ONE STOCK across the book, less what the book already has in it;** ÷ the price paid | Ruling 3 |
| 7 | `daily_volume` | 0.1% of the 20-session average dollar volume; ÷ the price paid | No |
| 8 | `opening_volume` | **At the fill: one share in a hundred of those traded in the opening half hour** | Applied now |
| 9 | `chosen_size` | **At the fill: the size the plan was chosen with** | New |

The size is the smallest ceiling, rounded down to six decimals once. The limit named is the first in this order among
those that give the smallest size; `bindingAll` lists every one that ties.

## 8. The offline count

**What it is.** How many of the setups the scan would have kept over 2026 are sized, and how many are Follow it only,
by reason. From the measurement's saved file on this PC (`snapshot.ndjson`, 110,391,396 bytes, SHA-256
`b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c`; 2,469 stocks, 243 nights through Dec 18, 2026).
Counts only. **Run twice, and the two runs agree in every figure.** The first run was on the code as first built
(`f15a36272`): 624 seconds on six processes, on a busy machine (the go expected about five minutes). The reviews then
changed the rule, so the count was run once more on the final code (`07f49d76c`): 101 seconds on six processes,
alone on the machine. That is the code this record describes. The second run is the one of record. Its two files are kept outside the
repository, in `C:\Users\fashr\pd-measurements\trade-sizing\count-20261224-final\` (`count.json`, `count.md`); the
first run's are beside it, in `count-20261224\`. Compared key by key, with every record's keys put in one order: the
count's version, the rule's version, the research list, the saved file's name, size and hash, the nights, each family's
planned nights and the whole tally are the same. VERIFIED by running the comparison.

**How.** For each family the scan registers, the count runs the scan's own plan of a night, night by night, with
outcomes switched off (`scripts/experiments/trade-sizing-count/count.mjs:188`),
and sizes each kept setup six ways: three cost cases × two options, on an EMPTY book of $100,000 valued on the setup's
signal night, the plan "not checked yet", no report date known. Every figure is checked against Phase 0: 45,163 Trend
Follower setups and 20,974 that pass the scan's close check, both to the digit. VERIFIED by the run.

**No outcome is read.** The plan is asked for no outcomes and handed no night facts; a night on which it reports a fill
check or an ending stops the run (`scripts/experiments/trade-sizing-count/count.mjs:189`). The prices handed to each
sizing end on the setup's signal night. A test rewrites every bar after a night and shows the setups through that night
unchanged (`scripts/experiments/trade-sizing-count/count.test.js:251`). A "not trusted" date AFTER a setup's signal night is not asked about
(`scripts/experiments/trade-sizing-count/count.test.js:301`). No file of an earlier run is opened: the count
reads the one saved file and nothing else. The 21 stopped cases are not opened. VERIFIED

**The three cost cases** (A9): "cost unknown" sizes nothing: an unknown cost is Follow it only in the product, and the
saved file holds no company size, so the count cannot tell any stock's cost tier. "No cost" is a named tier of
zero. "Widest cost" is the book's widest named tier, 0.20% a side (5 + 15 basis points), with the cost on both sides:
in the price paid, and in the selling cost of the loss of a share. Neither of the last two makes a stock eligible in
the product.

### The table: Trend Follower (`tf1`), the standard option, every setup

45,163 setups over 243 nights; 8,157 are independent cases. The scan's own answers on the signal close: the close
check passed for 20,974, failed for 24,024, no levels for 165.

|  | Cost unknown | No cost | Widest cost (0.20% a side) |
|---|---:|---:|---:|
| Setups | 45,163 | 45,163 | 45,163 |
| **Sized** | **0** | **10,204** | **9,770** |
| **Follow it only** | **45,163** | **34,959** | **35,393** |
| first reason: cost unknown | 20,974 | 0 | 0 |
| first reason: the target is nearer than the stop, on the signal close | 21,923 | 21,923 | 21,923 |
| first reason: no target, on the signal close | 2,101 | 2,101 | 2,101 |
| first reason: no levels | 165 | 165 | 165 |
| first reason: the stop is too close, on the price paid | 0 | 8,880 | 7,220 |
| first reason: the stop is too far, on the price paid | 0 | 1,643 | 1,627 |
| first reason: the target is nearer than the stop, on the price paid | 0 | 0 | 2,114 |
| first reason: the price paid is at or above the target | 0 | 0 | 3 |
| first reason: fewer than 61 sessions of prices | 0 | 231 | 225 |
| first reason: the dollar volume is not usable | 0 | 16 | 15 |
| carries "cost unknown", first or not | 45,163 | 0 | 0 |
| sized, held by the budget | 0 | 9,967 | 9,553 |
| sized, held by the daily volume | 0 | 237 | 217 |
| states that no report date is known, sized or not (never a refusal) | 45,163 | 45,163 | 45,163 |

Each column adds up: sized plus Follow it only is the setups; the first-reason rows add to Follow it only; the two
"held by" rows add to sized. With the low option the sized counts are the same (10,204 and 9,770) and fewer are held by
the daily volume (124 and 117).

### The other tables, in short

| Family, setups | Cost unknown: sized | No cost: sized | Widest cost: sized |
|---|---:|---:|---:|
| Trend Follower (`tf1`), every setup: 45,163 | 0 | 10,204 | 9,770 |
| Trend Follower, independent cases only: 8,157 | 0 | 3,796 | 3,658 |
| Diversifier (`dv1`), every setup: 9,693 | 0 | 2,066 | 1,940 |
| Diversifier, independent cases only: 2,652 | 0 | 1,681 | 1,578 |

The Diversifier's close check passed for 3,234 of its 9,693 and failed for 6,459. The full output, every table for
both options, is the file `count.md` beside `count.json` in the folder above.

### Reading it

- **The first column sizes nothing because the COUNT cannot tell a stock's cost,** not because the product cannot. The
  book reads a stock's cost tier from its company size (`api/_utils/practiceField/fills.js:71`), and the saved file
  holds no company size. In the product a stock whose size is known has a known cost, and one whose size is not known
  is Follow it only (A9). (The first draft of this record said "in the product today, nothing is sized". That was
  wrong; a review caught it.)
- **The other two columns do not fence the product in.** They put the cost at nothing and at the widest tier. A setup
  can be refused with no cost (its stop too close), pass at a tier between the two, and be refused at the widest (its
  target nearer than its stop): a close of $100 with a stop of $97.05 and a target of $103.20 is one.
- **Every answer counted is the choice's, the night before the entry.** The check at the 9:00 AM Central fill is not
  counted: the next morning's price, the opening half hour's volume and what is known by then can still cut or refuse
  every setup counted as sized.
- **Within its column, "Sized" is the most that could be sized.** The book is empty, the plan is taken as not checked
  yet, and no report date is taken as known: whatever a real book, a checked plan, a known report or the next
  morning's fill would refuse is left out. The count's own report now says each of these at its head.
- **Of the 20,974 Trend Follower setups that pass the scan's close check, about half are sized** (10,204 with no cost,
  9,770 with the widest). The largest single reason for the rest is the stop band: with no cost 8,880 stops are closer
  than 3% and 1,643 farther than 8%.
- **The cost moves setups both ways, as ruling 1 expects.** With the widest cost, 1,660 fewer setups are too close
  (8,880 down to 7,220: the price paid is farther from the stop) and 2,117 lose their target check on the price paid
  (2,114 with the target nearer than the stop, 3 at or above the target).
- **Liquidity holds few:** 237 sized setups in 10,204 are held by the daily volume at the standard option.
- The count is of setups, not of trades a player would make: each is sized alone, on an empty book. A real book's
  joint limits would cut more.

## 9. Every Follow it only reason

An answer lists every reason found, each once, in this order (`api/_utils/practiceField/tradeSizing.js:174`).
A check that needs an input another check found unusable is not made. Thirty-six reasons: the 32 of session 1 and four
of the fill. Each of the choice's has a fixture that gives that reason and no other
(`api/_utils/practiceField/tradeSizing.test.js:480`). VERIFIED by running every fixture.

| # | Reason | When | Session 2 |
|---|---|---|---|
| 1 | `setup_unreadable` | The setup has no id or no usable symbol, is not a record at all, or its id does not name its own night and stock in the scan's form (`{session}_{symbol}_{family}`, the family a word with no underscore) | The symbol must be written one way; the id is held to the record |
| 2 | `fill_unreadable` | At the fill: the window is not the one window, the session is not the entry session, or the price is not a price. Names which | **New** |
| 3 | `option_unknown` | The option is not one of the three by name. At the fill: the book's record of the plan carries none | Read from the book at the fill |
| 4 | `no_levels` | The setup has no levels | |
| 5 | `levels_unusable` | A figure is not a price, the levels' rule is not one the scan works a stop out by, the stored stop is not the stop that rule works out, or a close check that says it passed does not pass when the scan's own check is asked again | **Changed:** the scan's own functions decide |
| 6 | `close_check_unknown` | The scan's close check is missing or not whole | |
| 7 | `price_at_or_below_stop` | The price is at or below the stop. Basis `signal_close` (the scan's check) or `price_paid` (the money answer's) | **Two bases** |
| 8 | `no_target` | No target (ruling 8). Basis `signal_close` | |
| 9 | `price_at_or_above_target` | The price is at or above the target. Either basis | **Two bases** |
| 10 | `target_nearer_than_stop` | The target is nearer than the stop (ruling 8). Either basis; on the price paid with the reward and the risk | **Two bases** |
| 11 | `close_check_failed` | The check failed on something this rule has no word for, or failed and lists nothing | |
| 12 | `stop_band_unknown` | The stored band reading has no side, or a side the scan's own function does not give on these levels | **Changed** |
| 13 | `stop_too_close` | The stop is nearer than 3% of the PRICE PAID. Says the distance and the bound | **Changed:** ruling 1 |
| 14 | `stop_too_far` | The stop is farther than 8% of the PRICE PAID. Says the distance and the bound | **Changed:** ruling 1 |
| 15 | `schedule_unknown` | The signal night, the entry session and the scheduled sale are not three dates in that order | |
| 16 | `plan_health_unknown` | The plan's health is not one of the four states, or whether a check is owed is said with another word than true or false | |
| 17 | `plan_strained` | A check found the plan strained (ruling 9) | Asked again at the fill |
| 18 | `plan_broken` | The plan ended as broken (ruling 9) | Asked again at the fill |
| 19 | `report_unreadable` | A report said to be known whose date cannot be read, or one that does not say whether it is known | Ruling 2 |
| 20 | `report_inside_hold` | A known report from the entry session through the scheduled sale, both included | Ruling 2; asked again at the fill |
| 21 | `cost_unknown` | The cost tier is not known, or is not a cost (A9) | Asked again at the fill |
| 22 | `fall_unknown` | g cannot be computed: fewer than 61 bars, a price missing, or bars that are not dated sessions in order | |
| 23 | `fall_window_stale` | The 61 bars do not end on the signal night | |
| 24 | `fall_window_not_trusted` | The caller did not say the 61 bars are trusted, or said they are not | |
| 25 | `daily_volume_unknown` | The dollar volume is not usable, not a positive number, or not of 20 sessions | |
| 26 | `daily_volume_stale` | The dollar volume does not end on the signal night | |
| 27 | `opening_volume_unknown` | At the fill: the opening half hour's volume is not known (ruling 5), or the reading is of another session than the entry session, or does not say whose it is. Says why | **New** |
| 28 | `book_unknown` | The book is missing, or a field of it is wrong. At the fill: free cash with the plan's own claim given back is more than the equity | The fill's half |
| 29 | `book_marks_stale` | The book was not valued on the signal night (the choice) or on the entry session (the fill) | The fill's session |
| 30 | `book_position_unusable` | A position cannot be read, has no name, has no usable symbol, or its name is used twice. At the fill: the plan's own record is not the one the choice made (another stop or target than the setup's own, or a claim on cash that is not its shares at its planned price paid). A position is never skipped | **Changed:** ruling 3 |
| 31 | `book_holds_this_setup` | At the choice: the book already holds this setup's own plan. At the fill: it holds it as an open position | The fill's half |
| 32 | `plan_not_chosen` | At the fill: the book holds no chosen plan of this setup | **New** |
| 33 | `planned_loss_unknown` | The price paid or the loss of a share cannot be computed, or is past what a number holds | |
| 34 | `no_room` | Every input is usable and the smallest ceiling is under $1 at the price paid. Names the limit | |
| 35 | `size_out_of_range` | The size is a count a number cannot hold, or one the book's own share conversion would not hand back exactly | |
| 36 | `window_over_limit` | Several plans in one window: the fills together pass a limit, or take room that was freed that morning. Names each limit once, and the stocks whose 20% it is | **New** |

The four a choice can never give are listed apart (`api/_utils/practiceField/tradeSizing.js:196`), and a row
holds that no answer of the choice gives one (`api/_utils/practiceField/tradeSizing.test.js:555`).
**Stated, never blocking:** `plan_check_owed`, `report_date_unknown`. **Locked:** `option_locked`. VERIFIED

## 10. Where the code chose between two readings

Each is built one way and held by tests. The ones that are a question for Astra or the founder are marked, and are in
section 11.

| # | The place | The reading built | The other reading | Why |
|---|---|---|---|---|
| 1 | Which of the scan's functions to use for the check at a price | The exported `checkAt` at the price paid, and the exported `stopBandOf` with the price paid in the place of the close. No `export` added | Adding `export` to an inner function of `levels.js` | The go: "Use the scan's own exported functions where they do what is needed." They do |
| 2 | The price paid as a number | The exact product, read as the nearest number: a close of 100 at 0.20% is 100.2 and nothing beside it | The engine's floating product, which can sit a last digit from it | Astra's E = $100.20 is that exact number; the scan's exact functions then read it as she does |
| 3 | When the price-paid check runs | Only for a setup whose stored close check passed | Judge every setup again on the price paid | "Its close check must still pass." A setup the scan failed says so on the basis `signal_close`. **Question 6** |
| 4 | What a stored record is believed for | Only what the scan's own functions give again: the stop, a passed close check, the band side | Trust the stored figures | Session 1's three edge fixtures showed the gap: a stored stop the scan would not rebuild |
| 5 | "A usable stock symbol, written one way" | The research list's form: capitals and digits, a hyphen before a share class | Any non-empty text; or normalising `brk.b` to `BRK-B` | Two writings of one stock would be counted as two stocks, so the rule reads one and refuses the rest. **Question 4** |
| 6 | Where `chosen_size` stands in the order of limits | Last | First | When the fill is the chosen size and another limit ties, the limit is named, not the plan |
| 7 | The option at the fill | Read from the book's own record of the plan | Handed in again by the caller | "A size is only ever reduced": a caller cannot fill on a larger budget than the one chosen. **Question 5** |
| 8 | The plan's own claim on cash at the fill | Given back before the cash floor is taken off | Left reserved, and the fill paid from other cash | "the plan's own reservation is replaced, never counted twice" |
| 9 | The fill's inputs | The opening half hour's volume in SHARES, one share in a hundred; the fill's price before the cost | Dollar volume; a price that already holds the cost | Ruling 5 says "1% of the opening half hour"; a share count needs no price. A2: the rule works the price paid itself, the same way at both moments |
| 10 | A failed combined check | No fill of the window is committed | Cut the fills to fit; or commit them in some order until one does not fit | A11 says the fills are "checked against every limit before any is committed" and gives no rule for cutting; an order would break "does not depend on the order". **Question 1** |
| 11 | Liquidity caps for several plans in one stock | Each order has its own 0.1% and 1% | One cap for the stock across the window | A10 and ruling 5 speak of "the order". **Question 2** |
| 12 | A report with no schedule to place it against | The report is read, not placed; the schedule is the reason said | Refuse for the report too | One thing wrong is named once |
| 13 | A limit's room when the book is already over it | Shown as it is, below zero | Shown as zero | The caller can see by how much rising prices took the book over |
| 14 | A window that cannot be read | Nothing is answered: `usable: false` with why | Answer the plans that can be read | An answer in a window the rule could not read whole would not be order-independent |
| 15 | A plan record whose option is `high` | Answered `locked` at the fill | Refused as unknown | It is the choice's own answer for that option |
| 16 | A reason shadowed by another unusable input | Not said: a window with no bars is not also called stale | Every reason, however reached | Session 1's rule, kept |
| 17 | Another setup in the same stock | Capped by the 20%, never refused for that | Refused | "Whether a book may hold one stock twice at all is still task 7.1's. The cap holds either way." |
| 18 | The other plans of a window, when one is answered | Counted at their PLANNED figures | Counted at that morning's figures | "every other plan reserved in full". It is why the combined check can fail: **question 1** |
| 19 | A price paid at or below the stop | Said once; no loss of a share is worked out | Also said as an unknown planned loss | One thing wrong is named once |
| 20 | What `combined.checked` lists | The sizes that were checked together, also when the check failed | Only committed fills | The record of a refused window shows what was refused |
| 21 | The scan's guard list | Two named entries: the count's door, and the rule with its fixture | Only the count's door | The rule cannot call `checkAt` without the entry. **Question 3** |
| 22 | The count: which plan | The scan's own plan of a night, with no night facts and outcomes off | Re-reading the stored cases of an earlier run | An earlier run's files hold outcomes, which the go forbids opening |
| 23 | The count: which families | Both registered families, shown apart | Trend Follower only | Phase 0's question 10 says "stored setups"; both families keep them. **Question 7** |
| 24 | The count: the book | An EMPTY book of $100,000 for every setup | A running book | A running book needs outcomes to know what closed. **Question 7** |
| 25 | The count: "widest cost" | The book's widest NAMED tier (small: 0.20% a side) | The engine's `unknown` tier | The same figures; the book never gives an unknown tier a cost. "No cost" is a named tier of zero |
| 26 | The count: a setup with several reasons | Counted under its FIRST reason in the rule's order, so the rows add up; and "carries cost unknown, first or not" counts it wherever it stands | Counted under every reason | A table that adds up, with cost unknown as its own line as A9 asks |
| 27 | The count: which nights | Every night the scan's plan does not wait for (243) | Phase 0's 189 "judged nights" | Early nights are planned and keep no setup; the setup counts match Phase 0 to the digit |
| 28 | The count: a "not trusted" date inside the 61 bars | Asked of the scan's own gate | A list of the count's own | One list of record |
| 29 | A thin stock | Sized at a few dollars when that is what 0.1% of its volume allows (the smallest leg is $1) | Refused as too small | The book's own smallest leg, kept |
| 30 | "Room freed that morning is not handed out again", for the fills together | What the fills take above their own plans' reservations must fit in the room no plan had a claim on before the window, limit by limit | Check only the book after the window | The letter's words. A first review found two fills that opened higher taking a broken plan's room, with the book after the window inside every limit. **Question 1** |
| 31 | A fill under its reservation beside one above its own | Each plan's excess is counted by itself and never below zero: what one plan does not use does not pay for another's excess | Net the two | "No redistribution of what one plan does not use" |
| 32 | A plan of the window that takes no fill | It stays counted at what it reserved, whether it is refused that morning or not handed in at all | Its room comes free | The same words; and the answer must not depend on which plans a caller hands in |
| 33 | The book's record of the plan, at the fill | It must be the one the choice made: the setup's own stop and target, and a claim that is its shares at its planned price paid | Trust the record | "Never move either to qualify": a record on another stop would fill a plan on levels it was not chosen on |
| 34 | The opening half hour's reading | It says its session, and that session is the entry session | Trust the caller's reading | Ruling 10: "Any input missing, stale or not trusted: no size, with the input named." **Question 9** |
| 35 | A setup's id | It must name the setup's own night, stock and family | Any word | The 20% is for one stock: an id that names another stock leaves which stock untold |
| 36 | The risk and the reward shown at a tie | The one number they exactly are | The floating difference, which can sit a last digit off and seem to contradict the verdict | The verdict is the exact check; what is shown must not argue with it |
| 37 | A report date strictly between the signal night and the entry session (a weekend day, a holiday) | The table's first row: before the entry session, stated, sized | Refuse it as unreadable: it is no trading session | The letter's table, to the letter. **Question 8** |
| 38 | The count's first column | "Cost unknown": the saved file holds no company size | Guess a tier from the price or the volume | A9: an unknown cost is Follow it only, and nothing is filled in |
| 39 | A family word the scan does not have (an id ending `_zzz`) | Sized like any other, and named as it stands. The family is held to the scan's form only | Size only `tf1` and `dv1` | The rule reads no list of families, and the rulings speak of "a setup". The Contrarian's family is waiting on Hold: whether its setups take paper money under this rule is not ruled. **Question 14** |
| 40 | The rule's version on a stored plan | Stored, and not read at the fill | Refuse a plan chosen under another version | A version that moves overnight would refuse every plan chosen the night before. **Question 15** |
| 41 | The distance shown when the price paid is exactly the stop | Nothing | The floating figure, a last digit above nothing | The verdict is the exact check; what is shown must not argue with it |
| 42 | The fills of a window that together pass a limit by a rounding remainder | Refused together, as any other window that passes a limit | Compare to the cent, or cut each fill back to what its own plan reserved | Ruling 11 asks for exact arithmetic, and A11 gives no rule for cutting. Measured in section 6. **Question 1** |
| 43 | The cash of a fill in the window's cash row | Its exact dollars, as in every other row and in the fill's own check | Its whole cents, rounded up as a plan's claim is | A row in whole cents would refuse a window over a cent the exact figures do not spend. **Question 16** |

## 11. For Astra and the founder to rule

Each is built one way, held by tests, and can be changed in one place. The first five decide something a player's
book would feel; the rest are small.

**Question 1, for Astra, to rule before task 7.1 calls the window: when the fills of one window fail together, which
fills are refused?** Built: none is committed. Every plan that had a size is answered Follow it only with
`window_over_limit`, also a plan that took nothing above its own reservation. It can fail two ways: the fills together
pass a limit, or they take room that was freed that morning (a plan that opened higher takes more than it reserved
while another plan takes no fill). Either way it takes two fills that each take more of one limit than their own plans
reserved, which a fill does at a higher price paid than planned.

**The second look measured how often, and it is not rare on a full book.** A book is full on a joint limit when the
last plan chosen was cut by that limit: the room left is then only what rounding that plan's shares down left over, a
few millionths of a dollar. Two plans on such a book that both open above their planned price each round to another
remainder at the new price, and together they can pass the limit by less than that. Measured on the code as it stands
(section 6): 6,564 of 25,600 windows refused on a book full on the 3%, and 5,578 of 25,600 on a book full on the joint
stressed loss, every one of them over less than $0.000007. With room to spare: 0 of 25,600. With one of the two at its
planned price: kept. In dollars and cents the refused row shows the limit met exactly. This is the letter as built
(each plan beside the others reserved in full; the fills together against every limit; exact arithmetic), and I have
changed no rule for it.

Readings, none of them built: (a) refuse only the fills that took more than they reserved, and commit the rest, which
never depends on the order; (b) cut every fill by the same share until they fit; (c) answer each plan beside the
others' morning figures instead of their planned ones, which makes the answer depend on what the other plans do;
(d) when the fills together pass a limit, cut each fill back to what its own plan had reserved of that limit and check
again, so that no fill gets room two of them asked for; (e) compare the fills together in whole cents, so that a
remainder under a cent refuses nothing, which needs Astra to say the limits are meant to the cent (ruling 11 asks for
exact arithmetic). A11 gives no rule for cutting, so the build refuses and names the limits. My recommendation: (d).
It keeps every sentence of A11, never passes a limit, never depends on the order, and never refuses a window over a
remainder; its cost is that each such fill is a little smaller than it would be alone. It is not built and not tested.

**Question 2, for Astra: are the two liquidity caps for one order or for one stock?** Built: for one order. Two plans
in the same stock in one window can together take twice 0.1% of the daily dollar volume and twice 1% of the opening
half hour. A10 and ruling 5 speak of "the order". If task 7.1 never lets a book hold two plans in one stock, the
question does not arise.

**Question 8, for Astra: a report date that falls between the signal night and the entry session.** Ruling 2's table
says "Before the entry session: state `report_date_unknown`. Sizing allowed", and "the input is the affected trading
session". A date strictly between the two sessions (a Saturday, a holiday) is no trading session. Built to the
table's letter: it is before the entry session, so it is stated and the setup is sized. The other reading: a date that
is no session cannot be "the affected trading session", so the caller has handed in something wrong, and the answer is
`report_unreadable`, Follow it only. A report released on a Saturday affects the Monday entry: under the letter, a
caller that hands in the Saturday gets a size where the Monday would have refused. My recommendation: the other
reading. It is one line.

**Question 9, for Astra or the founder: the opening half hour's reading must say which session it is of.** Built after
a review: a reading that names another session than the entry session, or names none, is refused as
`opening_volume_unknown`. The letter does not ask for it in so many words; ruling 10 ("Any input missing, stale or not
trusted: no size, with the input named") is why. It puts one more field on task 7.1's caller.

**Question 6, for Astra: a setup whose close check failed is not judged again on the price paid.** "Its close check
must still pass." Built: such a setup has no money and says so on the basis `signal_close`. It is the largest line of
the count: 24,024 of the Trend Follower's 45,163 setups.

**Smaller, each built one way:**

- **Question 3: the scan's guard list has two named entries where the go for session 1 listed the planned-loss guard
  and the fills' `export`.** The go for session 2 allows "the two guard-list additions already allowed (the scan's and
  the nightly prices' import guards)". The scan's guard needed the count's door AND the rule with its fixture, because
  the rule now calls the scan's `checkAt`. Both are named additions; nothing is loosened. Section 12 shows them whole.
- **Question 4: "a usable stock symbol, written one way"** is read as the research list's own form (`BRK-B`). The rule
  cannot tell `BRKB` from `BRK-B`: a book that writes one stock two ways would have it counted as two stocks. Task 7.1
  must write symbols the list's way.
- **Question 5: at the fill the option is read from the book's own record of the plan,** not handed in again.
- **Question 7: the count sizes each setup alone on an empty book, for both families,** and reports counts only: not
  how large the sizes are. Phase 0's question 10 also spoke of the sizes' spread; the go for session 2 says "Counts
  only", and that is what was built.
- **Question 10: a report handed in as `{ known: false }` beside a date** is read as not known, and the date is not
  looked at.
- **Question 11: the book's cash is checked only as far as the rule needs:** free cash is never more than the equity,
  and at the fill free cash with the plan's own claim given back is never more than the equity. That every claim and
  every position add up to the equity is the book's own bookkeeping, task 7.1's.
- **Question 12: what the fill's record carries.** No cash figure, and not the distance for the book's own band check
  (`stop.forBook` is in the stored answer). Task 7.1 may want either in the record.
- **Question 13: a stored band reading that is missing, or is not the one the scan's function gives on the stored
  levels, still refuses** (`stop_band_unknown`), though the band side itself is no longer a reason. It is read as a
  record that contradicts itself (ruling 10), not as the scan's band deciding the money.
- **Question 14: a family the scan does not have.** The rule holds a setup's id to the scan's form (its night, its
  stock, a family word with no underscore) and reads no list of families: an id ending `_zzz` is sized like any other.
  The other reading sizes only `tf1` and `dv1`. The Contrarian's family is waiting on Hold; whether its setups take
  paper money under this rule has not been ruled. (Its levels must also be of a rule this build knows, or it has no
  size.)
- **Question 15: the rule's version on a stored plan** is stored and not read at the fill: a plan chosen under an older
  version is filled by the current rule. Refusing it instead would refuse every plan chosen the night before a version
  moves.
- **Question 16: the window's cash row adds each fill's exact dollars, and a book keeps whole cents.** A fill of
  20.645993 shares at $103.5034 costs $2,136.93047. The second look's case: two fills that together meet the cash
  limit exactly, to the cent. If task 7.1 takes each fill's cash from the book rounded UP to the cent, the way a plan's
  claim is, the book ends one cent under its floor (run: free cash of $10,145.31, a floor of $10,000.00, the two fills
  $5,008.91 in whole cents against $5,008.90). Rounded to the nearest cent, that case lands on the floor; two fills that
  each cost an exact half cent could still end one cent under it. Built: exact, as every other row. Task 7.1 must check
  the floor once more on its own whole-cent figures before it commits. (Section 3 says so under what 7.1 must store.)

## 12. The guard-list additions, whole

Two files that are not this build's. Three named entries, nothing loosened, nothing removed. Both files keep their
line endings. After a review, one row's title in the scan's guard was extended to name this build's two additions, and
the comment in the nightly prices' guard was reworded (it had said "never the store", and the readers do read the
database they are handed: the saved file, never the live store). No entry and no other title changed.

`api/_utils/setupScan/setupScanImportGuard.test.js`, in the list of the files outside the scan's folder that may
import it (`api/_utils/setupScan/setupScanImportGuard.test.js:82` and
`api/_utils/setupScan/setupScanImportGuard.test.js:91`):

```diff
       'api/_utils/planPicture/__fixtures__/worlds.js', 'api/_utils/planPicture/reader.js', 'api/_utils/planPicture/source.js',
+      // Beta task 6.2 (sizing a paper trade; the plan thread's go of 23 Dec 2026, P3): the rule judges a setup at a price with
+      // the scan's own exact check and stop band (levels.js), and its fixture makes its setups with the scan's own levels.
+      // Pure files. Nothing the app runs imports them.
+      'api/_utils/practiceField/__fixtures__/tradeSizingCases.js', 'api/_utils/practiceField/tradeSizing.js',
       'api/cron/setup-scan.js', 'api/cron/setup-scan.test.js',
       // The offline setup lab (the plan thread's prompt of 22 Dec 2026): its one door. A hand-run workbench that reads the
       // measurement's saved file and takes the scan's gate, levels, schedule, case and row as they are. Nothing in the app imports it.
       'scripts/experiments/setup-lab/source.mjs',
       'scripts/experiments/setup-scan-2026/source.mjs',
+      // Beta task 6.2, session 2 (the offline count of sized setups): its one door. A hand-run count that reads the
+      // measurement's saved file and takes the scan's families, each one's plan of a night and its gate as they are, with no
+      // outcome asked for. Nothing in the app imports it.
+      'scripts/experiments/trade-sizing-count/source.mjs',
       'scripts/setup-scan-night.mjs', 'scripts/setup-scan-night.test.js', 'test/rules/setupScanStore.rules.mjs',
```

The same file's row title, extended (`api/_utils/setupScan/setupScanImportGuard.test.js:71`). Its middle,
unchanged, is cut short here:

```diff
-  it('nothing outside the folder uses it but the nightly job, [...], the plan page\'s picture (pilot build S3) and the offline setup lab\'s one door, however the path is written', () => {
+  it('nothing outside the folder uses it but the nightly job, [...], the plan page\'s picture (pilot build S3), the offline setup lab\'s one door, the sizing rule with its fixture (beta task 6.2) and the offline count\'s one door, however the path is written', () => {
```

`api/_utils/dailyBars/dailyBarsImportGuard.test.js`, at the end of `ALLOWED_OUTSIDE`
(`api/_utils/dailyBars/dailyBarsImportGuard.test.js:80`):

```diff
   'api/_utils/planPicture/__fixtures__/worlds.js',
+  // Beta task 6.2, session 2 (the offline count of sized setups; the plan thread's go of 23 Dec 2026, P3): its one door
+  // (hand-run and offline: the two readers, which read the database they are handed, here the measurement's saved file and
+  // never the live store; and the facts' own functions for the 61-session window and the 20-session dollar volume).
+  'scripts/experiments/trade-sizing-count/source.mjs',
 ]);
```

The merge of `origin/main` brought another build's change to a different row of the scan's guard (its file added to the "not trusted" list's row): both builds' lines are there. VERIFIED: both guard files pass on Linux line endings (13 rows and 30 rows).

## 13. Checks run

| Check | Where | Result |
|---|---|---|
| This build's rows | Windows, Node 22 | 254 rows in the four sizing test files (128, 27, 55, 44) and 43 in the count's: all pass. The two guards: 13 pass, and 29 of 30 (the one red is the Windows-only row of section 15, not this build's) |
| The same, on Linux | WSL, Node 20, `TZ=UTC`, at `07f49d76c` | In the full suite all 297 rows pass, and the two guards' 13 and 30. Before it, the practice-book folder, the count and the two guards run alone: 70 test files, 2,145 rows, all pass (at the merge commit `80d68c171`, before the last rows were added) |
| The full suite, once, after merging `origin/main` | WSL, Node 20, `TZ=UTC`, 8 workers, under the suite lock, at `07f49d76c` | **Green.** 2,018 test files passed, 16 skipped; 54,096 rows passed, 231 skipped, none failed. 472 seconds. Run once, at `07f49d76c`, which has `origin/main` merged in, after looking that no other chat's suite or planted-bug run was loading the PC |
| On the head that holds the records | WSL | The test files that read the docs folder, with the practice-book folder, the count and the two guards, are run again on the head that holds this record, and what the app ships is built again there. Those results are in the pull request's description and in the stop report: they cannot be written into a file of the commit they check |
| The lint gate | WSL, whole repository | Exit 0, no warning, whole repository (`eslint . --config eslint.gate.config.js --max-warnings 0`), at `07f49d76c` |
| What the app ships | WSL, `vite build` of `origin/main` and of the head | **Byte-identical** to `main`: 129 built files at `origin/main` (`3567ce189`) and 129 at `07f49d76c`, each with the same name and the same bytes |
| Hidden characters | The nineteen files | None hidden, and no unicode escape written by a tool. The non-ASCII characters are the signs ×, ÷, −, ≤, Σ, the ellipsis, arrows and box lines, in comments and row titles |
| Line endings | The nineteen files, as committed | LF in every one (`git ls-files --eol`). On this PC's working tree git checks the two guard files out with CRLF; this build's own seventeen are LF there too |
| The count on the saved file | Windows, six processes | Twice: 624 seconds on the first code, 101 seconds on the final code. Every figure the same (section 8) |
| Planted bugs on the final code | Windows, four snapshots, in rounds under the suite lock | 589 planted on the final code, one at a time: 574 killed, 15 got through, none crashed. Ten of the 15 are shown to change nothing, three touch only dollars shown and change no answer on 300,000 made-up inputs, two take out a guard that no built case reaches |
| Citations | This record | Every `path:line` is rendered by a script from the text of the line at `07f49d76c`: a text on no line, or on more than one, stops the render. 126 citations |
| No pin moved | | No text or hash pin was changed, and the full suite shows none red. The word `export` was added nowhere in the scan's folder |

## 14. Known limits

- **A5 is still provisional.** The joint stressed loss is a stress rule, not a measured largest loss. The version says so.
- **No caller exists.** Tasks 6.4 and 7.1 are not built. Every input is a fixture, was made by the scan's own pure
  functions on made-up levels, or (in the count) is the scan's own plan on the saved prices.
- **No real book was read.** A player's book does not exist yet. The book's shape is this rule's own, written in its
  header: task 7.1 must make it so.
- **The opening half hour's share volume has no producer.** Nothing in the repository reads it today. Task 7.1 must
  find it, and say which session's open it is; until it does, every fill is refused as `opening_volume_unknown`, by
  ruling 5.
- **Which session a company report affects has no producer either.** The rule takes a date and cannot tell a release
  time from it.
- **One fill window.** A book that tries again later in the session is task 7.1's (P1).
- **The count is of setups sized alone.** It says nothing of what a running book would take, and nothing of results:
  no outcome was read.
- **The count cannot tell a stock's cost tier:** the saved file holds no company size. Its first column is the answer
  for a stock whose cost is not known, not the product's answer for every stock.
- **A window that fails its combined check refuses every sized fill,** also one that took nothing above its own
  reservation (question 1). On a book that is full on a joint limit this is common: about a quarter of the windows
  measured in which two plans both open above their planned price, each over a remainder of millionths of a dollar
  (section 6).
- **The window's cash row is exact and a book keeps whole cents:** two fills can leave a book one cent under its cash
  floor once each fill's cash is rounded (question 16).
- **A stored plan changed consistently is believed** (section 3, what task 7.1 must store).
- **Near a tie that is not exact, the two figures shown can agree to every digit while the verdict is "failed".** The
  reward and the risk an answer shows are for show; the verdict is the exact check. The second look built such inputs
  by making the target mirror the stop (S2H-6); a real target and range should very rarely land there.
- **A reason's `because` and `failed` pass on the caller's own words as given.** The rule writes no sentence; what a
  caller writes into a fact's "why" comes back as it went in.
- **The float clamp on the distance handed to the book is not shown to be reachable.** It covers a distance that
  floating point puts just outside the band while the exact check passes with no tie. In 42,084 fills built within
  three last digits of the 3% and 8% bounds, none needed it. It stays as a guard; two planted bugs that take it out get
  through, and the review record says so.

## 15. Seen outside the task, not fixed

- **`api/_utils/dailyBars/dailyBarsImportGuard.test.js`, the row "the library logs in run.js only ...": red on this
  PC's Windows checkout, green on Linux.** The checkout has CRLF line endings and the row reads its files line by
  line. It is not this build's row (this build added one entry to another row's list), it passes on Linux and in a
  tree with LF endings, and it was red on Windows before this build. Seen in every Windows run of this session. Not
  fixed.
- Nothing else. The known flake in `gemmaClient.test.js` under eight workers did not show in this run.

## 16. Disclosures

- **The count was run twice, where the go says once.** The first run was on the code as first built. The reviews then
  changed the rule, so a count on the final code was the honest one to report. The two agree in every figure
  (section 8). No outcome was read either time, and neither opened a file of an earlier run.
- **The first draft of this record said "in the product today, nothing is sized". That was wrong,** and a reviewer
  caught it before anything was pushed: the count cannot tell a stock's cost tier, the product can. The record and the
  count's own report were corrected.
- **My first rerun of the planted bugs was queued the wrong way.** Its jobs looked at the shared suite lock before
  starting and did not hold it, and another chat was taking that lock in short bursts for its own run. I stopped my
  jobs before any had started, and ran every planted bug in rounds, each round holding the lock. The final
  battery's figures are all from rounds that held the lock.
- **One second-look reviewer (S2H) started its first three planted-bug runs while the lock was held.** It said so
  itself. None of its results was a crash or a timeout, and every plant of its list was run again by the builder
  under the lock (the review record, section 7).
- **One reviewer's list of tests was widened for the final run.** S2F's plant G01 (an app file reaching the rule
  through the count's door) got through the three test files that reviewer ran, which leave out the rule's own guard
  row. With that file in the list it is caught. Both results are in the review record.
- **Three scratch scripts measured things no test holds,** and their figures are quoted as measurements, not as rows:
  the full-book windows of section 6 (25,600 windows a book), the float clamp on the distance handed to the book
  (42,084 fills within three last digits of the 3% and 8% bounds: 0 where the clamp changes anything), and the stop of
  a record opened at an exact tie (252 ties: in 87 the floating product of the price paid and the bound is not the
  stop, which is why the record carries the setup's own stop).
- **After this chat's context was shortened mid-session, I read parts of my own files again** to judge the second
  look's findings, where the letter says not to read a file twice.
- **No fresh reviewer saw the last two commits of code** (the second look's fixes and rows). The planted bugs and the
  full suite ran on them.
- **A fourth scratch measurement is in the review record** (section 7): the three planted bugs that touch only
  dollars shown, each compared with the rule on 300,000 made-up inputs. It wrote three changed copies of the rule into
  a snapshot outside the repository and removed them; nothing was written to the branch.
- **Before the full suite I looked for other chats' jobs,** as the letter asks: the Linux side was idle and no
  Windows `node` process was using the processor. The suite then ran alone under the lock.

## 17. Every file changed

Nineteen files of code and tests, and the two records. `git diff --stat origin/main 07f49d76c`: 19 files,
4,938 lines added, 606 removed. VERIFIED by running it.

| File | | What |
|---|---|---|
| `api/_utils/practiceField/tradeSizing.js` | changed | The rule. Astra's three changes at the choice. The same rule asked at the fill: the plan's own reservation replaced, the chosen size a ceiling, the opening half hour's cap, the report and the cost checked again. The record of a chosen plan |
| `api/_utils/practiceField/tradeSizingFill.js` | new | The call at the fill, `fillTradeOf`, for the one window, and the record of the position a fill opens |
| `api/_utils/practiceField/tradeSizingBook.js` | new | The call for a whole window, `fillWindowOf`: every plan on one book, then the fills together against every limit, each limit twice |
| `api/_utils/practiceField/tradeSizing.test.js` | changed | 128 rows: the choice, the three changes, Astra's cases, every Follow it only reason, and "nothing the app runs imports it" |
| `api/_utils/practiceField/tradeSizing.properties.test.js` | changed | 27 rows over made-up inputs |
| `api/_utils/practiceField/tradeSizingFill.test.js` | new | 55 rows: the fill, step by step, the unchanged-price cases, the exact boundaries on the price paid, a report checked again |
| `api/_utils/practiceField/tradeSizingBook.test.js` | new | 44 rows: the window, every order, one stock shared across plans, the fills together, made-up windows worked a second way |
| `api/_utils/practiceField/__fixtures__/tradeSizingCases.js` | changed | The worked example and its edges, made by the scan's own functions so that each fixture's inputs agree; a plan at the fill |
| `api/_utils/practiceField/__fixtures__/tradeSizingMadeUp.js` | new | Made-up inputs and windows from a fixed seed, and the second way of working the sums (exact fractions) |
| `scripts/experiments/trade-sizing-count/source.mjs` | new | The count's one door: what it takes from the measurement's loader, the nightly prices, the scan, the book's constants and the rule |
| `scripts/experiments/trade-sizing-count/count.mjs` | new | The count itself: the scan's own plan night by night with outcomes switched off, each kept setup sized six ways |
| `scripts/experiments/trade-sizing-count/file.mjs` | new | The saved file: its nights and stocks, its hash, a share of it |
| `scripts/experiments/trade-sizing-count/render.mjs` | new | The tables |
| `scripts/experiments/trade-sizing-count/run.mjs` | new | The run by hand: the stocks shared out over processes, the two files written into a new folder |
| `scripts/experiments/trade-sizing-count/worker.mjs` | new | One process of the run |
| `scripts/experiments/trade-sizing-count/count.test.js` | new | 43 rows, on made-up prices |
| `scripts/experiments/trade-sizing-count/__fixtures__/world.mjs` | new | The made-up prices and their saved file |
| `api/_utils/setupScan/setupScanImportGuard.test.js` | changed | Its allow-list: the rule with its fixture, and the count's door. One row title extended. Section 12 |
| `api/_utils/dailyBars/dailyBarsImportGuard.test.js` | changed | Its allow-list: the count's door. Section 12 |
| `docs/audits/20261224_TRADE_SIZING_SESSION2_BUILD.md` | new | This record |
| `docs/audits/20261224_TRADE_SIZING_SESSION2_REVIEW.md` | new | The review record |

Not changed: `plannedLoss.js`, `fills.js`, `money.js`, `constants.js`, anything in the scan's folder but its guard's
list, the market calendar, and each of the eleven fenced files. VERIFIED: `git diff --stat origin/main 07f49d76c`
lists the nineteen files above and no other.
