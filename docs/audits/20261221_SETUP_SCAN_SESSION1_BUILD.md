# Beta task 5.2, setups across the whole list: session 1, the pure scan (build record)

Date: Monday 21 Dec 2026, US Central. Branch `claude/setup-scan`, cut from `main` at `6faf7c339`, with `main` at
`ffc4415c4` (PR 1200) and then `34d73dfed` (PR 1207, task 5.4) merged in. Brought up to date on Tuesday 22 Dec with the
founder's two rulings (§4). The review record is `docs/audits/20261221_SETUP_SCAN_SESSION1_REVIEW.md`.

Session 1 is the library only: given a stock's kept prices, it says whether a chart setup is there tonight, fixes the
setup's levels, and can follow it to its ending. Nothing calls it yet. It reads no database and no clock, and it has no
job, flag, store or rule.

| Check | Result |
|---|---|
| Built as the go lists it | Yes. What differs from Phase 0 or the go is in §5, all of it small. The two points that needed a ruling have one |
| Full suite, Linux, 8 workers | On `3ef60373b`, this branch with `main` at `34d73dfed` merged in: Test Files 1900 passed, 16 skipped (1916); Tests 48582 passed, 231 skipped (48813); exit 0 |
| Lint gate, production build | Both pass. Built from clean copies of `main` and of this branch, the app's 66 output files are byte for byte the same (source maps left out). Compared on `eeab00dbc`, before PR 1207 was merged in |
| Planted bugs | 241 planted, 241 caught, none crashed or timed out. The 34 in `levels.js` ran on `eeab00dbc`, the commit of the ties ruling. The other 207 ran before it: the files they are planted in have not changed since, but some of those files call `levels.js`, which has |
| Review | Eight passes in fresh sessions on another model, two of them refuters, then a last look: 36 separate findings, 4 serious, all fixed or kept with a reason. One pass planted 170 bugs of its own and found no defect |
| The game untouched | No file of the game, `setupEvaluator/`, `setupEvidence/`, `setupEvidenceSweep/`, `compute-rankings*` or `dailyBars/`'s product code is changed. Two existing files change, both guard tests, in three places, by additions only (§6) |
| Switch-off check | Nothing to switch off: nothing outside the folder imports it, and a test holds that |
| Allowlist and rules diffs | None: no `vercel.json`, no `firestore.rules`, no flag |

## 1. What was built

Thirteen product files in `api/_utils/setupScan/` and one data module beside it. All are pure functions.

| File | What it does |
|---|---|
| `source.js` | The only door to the nightly prices (task 5.1). It passes on eleven pure functions and constants (`setupScanImportGuard.test.js` pins their names), and no reader that takes a database |
| `constants.js` | Names, versions and reasons |
| `rows.js` | A stock's kept bars and split answers, made into the evaluator's evidence by the three existing functions |
| `gate.js` | The row's answer, in the ruled order (R-1) |
| `levels.js` | The levels, from the Chart view's own `setupLevels.js`; the check at a price; the stop's trigger; the stop band |
| `row.js` | One night's row for one stock |
| `schedule.js` | Entry, due and settlement-sale sessions, from the idea book's own calendar functions |
| `case.js` | The kept setup row, the independence mark, and the two later additions |
| `priceSources.js` | Where the walk's prices come from, each with its label |
| `ending.js` | The fill check and the walk to an ending |
| `fence.js`, `stageB.js` | Which outcomes may be read, and the measurement's outcome stage behind that fence |
| `night.js` | What one night would write, given what is already held |
| `api/_utils/corporateActionsNotTrusted.js` | The six "not trusted" entries, each a span of dates, with a version (R-2). It imports nothing |

Ten test files and one fixture file hold it: 339 rows.

**No model call, no search, no vendor call, no read of the live database and no request to the live site was made.**

## 2. The row, field by field

One row per stock per night, whatever the answer. Id: `{session}_{symbol}_tf1`.

| Field | What it holds |
|---|---|
| `schemaVersion`, `id`, `session`, `symbol`, `sectorId`, `sectorFund` | 1; the id; the night; the stock and its sector |
| `scan` | The versions: the scan's, the rule set's, the levels rule's, the list's, the "not trusted" list's |
| `answer` | `setup`, `nothing_yet` or `not_judged` |
| `pattern`, `patternsSatisfied` | For a setup: the evaluator's own pattern, and every pattern that held |
| `failed`, `failedChecks` | For `nothing_yet`: `regime`, `no_setup` or `extended`, and each failed check as `{ id, pattern }` |
| `why`, `whyBy`, `whyDetail`, `missing` | For `not_judged`: the reason, who said it (`adapter`, `not_trusted`, `splits`, `evaluator`), what was found, and which facts were missing |
| `entry` | The evaluator's record, whole (R-7). It is there even when the row says "could not be judged" |
| `levels`, `levelsWhy` | The levels; or null with `no_levels_rule_for_breakout`, `no_levels`, `not_a_setup` or `not_judged` |
| `facts` | Task 5.1's `swingRank`, `liquidityTier` and `sectorFund`, copied; `source` (`stored` or `computed`); `storedAs` (their document); `notTrusted` (copied facts whose own window touches a listed date) |
| `readings` | 17 numbers under fixed names (`tf1/…` 12, `facts/…` 5), each `{ value, from, to }`. One that cannot be trusted is null with `why`. One that task 5.1 restated across a split says so in `restated` |
| `reserved` | `marketStamp`, `sectorStamp`, `reportInHold`, all null, and `reportInHoldWhy` |
| `computedAt`, `reconstruction` | When it was computed; whether it is a past night computed later |

## 3. The kept setup row (the case), field by field

One per setup, same id. Everything but the last four fields is written on the signal night and never changes.

| Field | What it holds |
|---|---|
| `schemaVersion`, `id`, `symbol`, `signalSession`, `group`, `sectorId`, `sectorFund`, `scan` | Identity and versions. `group` is the signal session |
| `pattern`, `patternsSatisfied`, `checks` | What was met, and every check with its two sides |
| `levels`, `levelsWhy` | The levels, fixed at the signal close (R-4). Null for a breakout alone (R-6) |
| `entrySession`, `dueSession`, `saleSessionIfDue` | The next session; ten sessions after it; the session after that |
| `closeCheck` | `{ passed, failed, tie }` at the signal close: `at_or_below_stop`, `no_target`, `at_or_above_target`, `under_1_to_1`. Read `passed`; never compare `levels.ratio` with 1 again (§8) |
| `stopBand` | `{ side, distance, min, max, tie }`: the stop's distance from the close against the idea book's 3% to 8%. Read `side`; `distance` is for show (§8) |
| `independence` | `{ counts, eligible, first, through }` (§4, Astra 1) |
| `earnings` | `scheduled_as_of` and `actual_release`, both null, each with why (R-10) |
| `createdAt`, `reconstruction` | |
| `followed`, `notFollowedWhy` | Null until the fill check; then true, or false with `no_levels`, `close_check`, `calendar_unsupported`, `fill_check` or `fill_check_not_judged` |
| `fillCheck` | Added once: `{ session, result, price, source, fund, failed, why, tie, computedAt }`. `result` is `passed`, `failed` or `not_judged`. `fund` is `{ symbol, price, source, why }` |
| `ending` | Added once, below |

**The ending:** `{ kind, session, holdSessions, stopCloseOn, why, sale, dueClose, dueCloseBelowStop, targetCloseOn,
halfwayCloseOn, ties, computedAt }`.

- `kind` is `stop`, `time_limit` or `broken`.
- `session` is the close that ended it, or the session it broke on. `holdSessions` counts from the entry session to that
  one, the same way for every kind; a time limit's is 10.
- `sale` is the stop's sale or the settlement sale. `dueClose` is a time limit's value at its due close, kept apart.
- Each of the two is `{ at, session, price, source, move, perRisk, fund, relative, why }`. `source` is the price's label:
  `daily_open_proxy` or `official_close`.

## 4. The rulings and Astra's answers, as built

- **R-1.** The adapter and the evaluator always run and their record is kept. The row's answer is then the first that
  holds: an adapter refusal, a listed span, any split answer other than "none", the evaluator's verdict.
- **R-4.** The walk chooses no price. It is handed dated tables, each price with its label.
- **R-5.** A case ends on its stop, its time limit or as `broken`. The target and the halfway mark are recorded once, by
  close, and end nothing.
- **Astra 1, independence.** A setup is eligible when it passes the close check. The first eligible one covers the stock
  through its scheduled settlement-sale session; the next to count is the first eligible one whose entry session is
  strictly after that. `case.test.js` holds each edge Astra named: a failed fill, an early stop and a broken case do not
  shorten the cover; a covered case does not extend it; an entry on the sale session does not count, and one session
  later does.
- **Astra 2, the fence.** Two locks. The walk and the fill check refuse any setup found from 21 Aug to 18 Dec 2026, and any
  bar or price after 8 Sep for the ones before. The measurement's outcome stage is also handed only setups through 20 Aug
  and prices through 8 Sep. A test rewrites every later bar, split and night and requires the same output.
- **Astra 3, prices.** One source is shipped: the official open, labelled `daily_open_proxy`. A stop's sale takes the next
  session's open as it is. A time limit carries both numbers: the settlement sale at the next open, and the value at the
  due close. The fund is measured over the same moments.
- **Astra 4 and 5.** Nothing is built for them here.
- **The founder's two rulings of 22 Dec** ("Accept both"):
  1. **Ties are decided in exact decimals.** Reward exactly equal to risk qualifies, at the signal close and at the entry
     price (§8). This replaces Phase 0's "on the levels' own numbers" for these two checks.
  2. **A break on the settlement-sale session alone leaves a time limit**, with its sale price marked missing, not `broken`.
     It was built that way, so no code changed (§5, point 10).

## 5. What differs from Phase 0 or the go, and why

1. **`night.js` is not named in the go's list.** It is the pure plan of a night's writes. Without it, "a night computed
   twice changes nothing" and the independence order could not be tested in session 1.
2. **One `answer` field, not an `answer` and a separate `code`.** The code would have repeated it.
3. **A night waits.** The planner plans nothing until the night and its 55-session window are complete with their split
   answers (Phase 0 put this in session 3's job), and until task 5.1's facts for the night are stored. The review showed
   that without it a late price would be frozen as "broken", and late facts as "not held".
4. **The nights go in order.** The caller must say the last night it finished; a night beyond the next one is refused.
   Otherwise a skipped night gives a later setup a wrong independence mark for good. A night whose setups the market
   calendar cannot follow to their sale is refused too.
5. **One case never stops a night.** One that cannot be made or followed rightly is refused, named with why, and tried again
   the next time: `a_later_case_is_held`, `dates_not_its_schedule`, `levels_of_another_rule`, `fund_not_handed`. Anything
   held and unfinished whose stock was not handed in is named in `notHanded`.
6. **A stock that leaves the list** gets no more rows, and its open cases are still followed while its bars are kept (§13).
7. **The fund's entry price is kept with the fill check**, so the stock and the fund start at one moment.
8. **Every comparison with a level is in exact decimals**, where Phase 0 kept the close check and the fill check on floating
   point. The stop's trigger was exact from the review on, as December's was; the two checks follow the ruling of 22 Dec.
   **The stop band's label follows it too.** The question put to the founder was about reward against risk; the band was the
   third line of the same table of ties, so it was moved with the rest. It refuses nothing (§8).
9. **A third guard edit** beyond the two the go names (§6).
10. **A break on the settlement-sale session does not make a time limit `broken`.** Phase 0 §6 says `broken` runs "from the
    entry session itself to the last session read", and the sale session is the last one read. The same section says a time
    limit is "valued at the due session's close", which that break does not touch, and December's replay did the same. So the
    ending stands as a time limit, its due value is kept, and its sale says why it has no price. This departs from the
    letter of Phase 0. **The founder accepted it on 22 Dec.**

## 6. The guard edits, whole

Additions only; nothing removed.

| File | Added |
|---|---|
| `api/_utils/dailyBars/dailyBarsImportGuard.test.js`, `ALLOWED_OUTSIDE` | `api/_utils/setupScan/source.js` and `api/_utils/setupScan/rows.test.js`, with a comment |
| `api/_utils/researchUniverse.boundary.test.js`, `DAILY_LIST_NAMERS` | `api/_utils/setupScan/source.js` |
| `api/_utils/dailyBars/dailyBarsImportGuard.test.js`, the exact list of `list.js`'s importers | `api/_utils/setupScan/source.js` |

**The third line is not one the go names.** The same guard file pins that list exactly, and `source.js` is one of the
importers the go allows, so the first addition could not pass without it.

## 7. The parity proof

The same raw bars go through the 228's own path and through the scan's, and the evaluator's two records must be equal
except for four named fields: `source`, `sourceMeta`, `evidenceClass` and `requestedAsOf` (the facts' own `source` is the
same field). `parity.test.js` holds:

- **22 cases by hand:** a pullback; a breakout; both on one night; no setup; a downtrend; a 2-for-1 split inside the window, on
  tonight, on the second-oldest session and on the oldest; a 1-for-10 reverse split; a 3-for-100 stock dividend; two small
  splits; a missing session inside the window and one older than it; no bar tonight; 54 bars; 55 bars; a zero close; a
  zero low; no volume on a pullback; no volume on a breakout; a pullback too far above its average.
- **39 of the evaluator's own 42 scenarios.** The other three are named: a kept bar cannot hold them (two with no high, one
  with no range).
- **A check that the proof can fail:** one cent on one low, or a split one session apart, is seen.

**Where the two paths part in real data** (Phase 0's D1 to D6). These are not failures of the proof, and session 2's
parity count (R-13) is how they are counted:

| Cause | What happens | Does the row say so? |
|---|---|---|
| **A special dividend above 10%** | The 228 refuses the stock; the scan judges it, because the kept prices hold splits only | **No** |
| A day the store kept no bar for, because one price was not a price | A gap on the scan; a missing fact, or even a verdict, on the 228 | Yes, `missing_bar` |
| A split flagged with no ratio, or no split answer | The adapter's own split check goes quiet; the scan's gate stops the stock | Yes |
| No split answer on the window's oldest session only | The same verdict; the record says the adjusted close is absent there | In `entry` |
| CMCSA, HON and SPGI across their listed dates | On purpose (R-1): the scan says "not trusted" | Yes |
| A bar revised between the evening and the morning file | Different facts, perhaps another verdict | No |

## 8. Exact ties, counted

The Chart view's levels are plain floating point, and an exact tie can land on either side by the last digit. By the ruling of
22 Dec every comparison is made in exact decimals, on the levels' own close, low, range and target. Each still says when it is
a tie and whether floating point would have agreed (`closeCheck.tie`, `fillCheck.tie`, `stopBand.tie`, `ending.ties`).

What floating point got wrong, on made-up plans that sit exactly on a tie:

| Tie | Floating point was wrong | What it did | Now |
|---|---|---|---|
| Reward exactly equal to risk | 932 of 2,860 | Turned the plan away, though the card says "At equality it qualifies" | It qualifies |
| A checked price exactly at the stop | 102 of 715 | Let it through, with next to no risk to measure its result against | Refused |
| A close exactly at the stop, during the hold | 75 of 715 | Stopped the setup | It goes on (since the review) |
| Exactly on the stop band's 3% or 8% line | 166 of 360 | Labelled it outside the band | Inside, as the book counts its own bounds |

**Nothing else moved.** The old and the new code were compared on 91,440 checks and 41,080 band readings, 40,000 plans with
random prices among them. The answers differ on 1,034 checks and 166 band readings, which are exactly the ones the old code had
already marked as wrong, and all of them are ties.

**The numbers kept beside an answer are still the Chart view's own floating point.** At a tie, `levels.ratio` can read just
under 1 on a setup that passed, and `stopBand.distance` just outside a bound on a side that says `inside`. A later reader
takes the answer and does not compare those numbers again. The idea book's own check compares the raw number it is given, so
it would refuse that `distance`.

These are made-up ties. On real prices they should be rare: the range is an average kept to four decimals, so the stop seldom
lands on a whole cent. No real count exists until session 2, which should print it.

## 9. Every "could not be judged" reason and its fixture

All in `gate.test.js`, unless said.

| Reason | Who says it | Fixture |
|---|---|---|
| `missing_bar` | adapter | a missing session inside the window; no bar tonight |
| `insufficient_history` | adapter | 54 bars |
| `basis_discontinuity` | adapter | a 2-for-1 split inside the window |
| The adapter's other refusals | adapter | Each is passed on unchanged and tested by hand-made refusal, since kept bars cannot cause it. A test holds that the two groups together are every refusal the adapter has |
| `not_trusted` | the list | each of the six entries' stocks; the ENHA span; HON on the night itself |
| `split_in_window` | the split answers | a 3-for-100 split tonight, inside, and on the second-oldest session; one dated on a Saturday |
| `split_unverified` | the split answers | a split flagged with no ratio |
| `splits_unknown` | the split answers | a night with no split answer |
| `missing_fact` | evaluator | no volume on a breakout's close |

A setup's own later reasons are in `ending.test.js`: a fill check that cannot be judged (`no_price`, `split`,
`split_unverified`, `splits_unknown`), and a `broken` ending (`gap`, `not_trusted`, `split`, `split_unverified`,
`splits_unknown`, `no_price`).

## 10. F-1: is the date formatter why the calendar is slow?

**Yes.** One profile, on 240 trading days of 2026, three times, in Node 22 on this machine:

| | Time a call |
|---|---|
| `getSessionForDate` as it is | 0.16 ms. It builds three date formatters on every call |
| Building those formatters alone | 0.13 to 0.14 ms, more than 80% of the call |
| With two formatters kept and reused, same answers | 0.017 ms, about nine times faster |

One stock's whole row takes about 9.3 ms, so the 2,469 stocks take about 23 seconds. With kept formatters a row takes 1.1 ms,
about 3 seconds for the list. Phase 0 measured 41 ms a stock; that was on this machine under other load, and its 102 seconds
is better read as an upper end. Either fits the job's 240-second budget.

Nothing was changed: `src/utils/marketCalendar.js` belongs to the game.

## 11. F-2: a correction to task 5.1's record

`docs/audits/20261217_BUILD_NIGHTLY_BARS_SESSION2.md:417` says of ENHA: "the adapter's own check trips at the stored split
of 29 Oct, as at any stored split; that was not run here." **That is not what happens.** ENHA's derived adjusted close is
missing on 26 Oct, and one missing value switches the adapter's split check off for the whole window. So nothing trips on
29 Oct, and the adapter would judge ENHA across a tenfold price step. The scan's own gate stops it: by the listed span, and
by the flagged split. The old record is left as it is.

## 12. For the tasks that will read this

**Task 6.5, how to read tonight's row for a stock.** Read `{session}_{symbol}_tf1` and look at `answer`:

| `answer` | Read next |
|---|---|
| `setup` | `pattern` (`pullback_resume` or `breakout`), `patternsSatisfied`, `levels` or `levelsWhy` |
| `nothing_yet` | `failed` (`regime`, `no_setup` or `extended`), then `failedChecks`, each with its pattern |
| `not_judged` | `why` and `whyBy`. It is not "no setup". No number from `entry` is an answer |

No row at all is a fourth case: the night is not computed yet.

**Task 5.5** fills `reserved.marketStamp` and `reserved.sectorStamp`. A row is never rewritten, so the stamps must be known
before the row is written, or live in a document of their own.

**Task 5.4** gets, for each setup: the stop, its distance from the close and its side of the band, the average range, the
fill, the closes that crossed the stop, and value per dollar at risk with its price's label.

## 13. Known limits

- **Dividends are in no return**, the stock's or the fund's: the prices are raw.
- **Early stops arrive first.** Among live setups, stops are known before time limits, so an average taken before a group's
  due date leans to the losses. Session 2 and any later reader must wait for the due date.
- **A night that is never completed stops the scan** until task 5.1's backfill repairs it, because the nights go in order.
  Session 3 needs a rule for one that cannot be repaired, and for task 5.1's facts that are never stored.
- **The calendar ends with 2027.** From 15 Dec 2027 a night is refused until the calendar is extended.
- **A stock that leaves the list** must still have its bars read while a case of it is open. If task 5.1 stops keeping them,
  the case ends as `broken`, with `gap`.
- **A change to the levels rule** needs a decision about cases still open under the old one: they are refused by name, not
  followed with the new rule.
- **A row is about 4.9 KB** as Firestore counts it (a refusal about 4.1 KB, a case about 1.7 KB before its ending), against
  the 3.8 KB Phase 0 assumed: about 12 MB a night, 3 GB a year.
- **A stock moved to another sector while its case is open** has its case refused by name each night (`fund_not_handed`),
  since one stock is handed in with one fund and its row needs today's. Session 3 must hand in the kept fund as well.

## 14. What session 2 needs from the founder at its run stop

1. A go for one read-only run on the live database, with nothing written.
2. **R-13:** the parity count as its own read-only line: the document count printed first, and a stop if it is above 10,000.

The two rulings this list also asked for, on ties and on a break on the sale session alone, were given on 22 Dec (§4).

What the measurement must also carry, from Astra:

- "Those counts stay descriptive and are never used to tune the band" (the 3% to 8% band on reserved nights).
- Ranges by blocks of 12 consecutive signal sessions with all stocks kept together; whole stocks as a separate check.
- The headline is endings by kind and hold lengths, on independent cases, with all cases beside it. Value per dollar at
  risk stands apart, labelled daily-open proxy.

**Turning the job on** is session 3's work: the store, the job at `35 11,12 * * 2-6`, its flag, the rules and the catch-up
from 21 Dec. None of it exists yet.
