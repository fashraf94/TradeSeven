// api/_utils/setupScan/ending.js
//
// Beta task 5.2, session 1 — THE FILL CHECK AND THE WALK TO AN ENDING (Phase 0, question 6; rulings R-4 and R-5), pure.
// December's definitions (scripts/experiments/base-cards-ten-session-replay/follow.mjs), on kept daily bars.
//
// THE FILL CHECK, once the entry session is in: S < P < T and reward at least risk at the entry price P. It passes, fails
// with the check that failed, or cannot be judged (a split answer, a listed date or no price on the entry session), and
// the three are never merged.
//
// THE WALK of a followed case, session by session from the entry session:
//   broken       no close, a listed date, or a split answer other than `none`, on any session up to the price that ends it:
//                the frozen raw levels cannot be compared across it. Counted apart; it has no result
//   stop         the first close STRICTLY below S; sold at the next session's stop-sale price
//   time_limit   the due session; the settlement sale at the next session's price. Beside it, apart, the value at the due
//                session's own close (December's valuation). On the due session the date wins: a close below S there is
//                noted, and is no stop
//   the target and the halfway mark are recorded once each, by close, and end nothing (R-5)
// An ending is given only once its last price is in (the sale session). It is then the same whenever it is computed after,
// as long as every night read was complete: a late bar would read as a gap, so night.js waits for complete nights.
//
// THE PRICES ARE HANDED IN, each with its source's label (priceSources.js): the entry's, each sale's and the due value's,
// the stock's and the fund's. The entry's two are kept with the fill check, and the ending measures from those, so the
// stock and the fund start at one moment, once. What this file reads off the kept bars is the closes that decide a stop,
// the target and the halfway mark. THE FUND is measured over the same two moments, from the same tables; a split of the
// fund's inside the hold, or a missing price, leaves the comparison null with why, and the stock's own ending stands.
//
// THE FENCE comes first (fence.js): nothing here runs for a setup whose outcome may not be read, or on a bar or a price
// dated after its last one. And nothing is read after `readThrough`, the last session the caller has.

import { notTrustedIn } from '../corporateActionsNotTrusted.js';
import { splitAnswerAt } from './source.js';
import { assertOutcomeAllowed } from './fence.js';
import { checkAt, closedBelowStop, ofAKnownRule, reachedHalfway } from './levels.js';
import { exactSplitsIn } from './rows.js';
import { onItsSchedule, scheduleOf } from './schedule.js';

const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** The labelled price a table holds for a session, or null. A price with no label, or a label with no price, is refused. */
function priceIn(table, session) {
  const p = table?.[session];
  if (p === undefined || p === null) return null;
  if (!isPrice(p.price) || typeof p.source !== 'string' || p.source === '') throw new TypeError(`setupScan ending: the price handed in for ${session} has no label or no value`);
  return p;
}

const tablesOf = (prices) => [prices.entry, prices.stopSale, prices.settlementSale, prices.dueClose].flatMap((t) => [t?.stock, t?.fund]);

/** The date of every bar and price this call was handed, and the last session it may read, for the fence. */
function* datesOf({ history, fundHistory, prices, readThrough }) {
  yield readThrough;
  yield* history.byDate.keys();
  if (fundHistory) yield* fundHistory.byDate.keys();
  for (const t of tablesOf(prices)) if (t) yield* Object.keys(t);
}

const SPLIT_WHY = Object.freeze({ exact: 'split', indicated: 'split_unverified', unknown: 'splits_unknown' });

/**
 * Why a symbol's raw prices cannot be compared from `after` (the session before) to `session`, or null: a listed date, an
 * exact split dated in between or on it, or any other split answer than `none`.
 */
function basisBreakOn({ symbol, history, nights, after, session }) {
  if (notTrustedIn(symbol, session, session)) return 'not_trusted';
  if (exactSplitsIn(history, after, session).length > 0) return SPLIT_WHY.exact;
  return SPLIT_WHY[splitAnswerAt(history, session, nights).kind] ?? null;
}

function guard(kase, args) {
  if (args.history.symbol !== kase.symbol || (args.fundHistory && args.fundHistory.symbol !== kase.sectorFund)) throw new TypeError(`setupScan ending: ${kase.id} was handed another symbol's bars`);
  assertOutcomeAllowed(kase.signalSession, datesOf(args));
  if (kase.levels && !ofAKnownRule(kase.levels)) throw new TypeError(`setupScan ending: the levels of ${kase.id} are another rule's`);
  // the fence reads the signal's date, so the dates the case is followed on must be that signal's own
  if (!onItsSchedule(kase)) throw new TypeError(`setupScan ending: the dates of ${kase.id} are not its schedule's`);
}

/**
 * The fill check of a case waiting for one, or null while its entry session is not in.
 * @param {{ kase: object, history: object, fundHistory: object|null, nights: Map, prices: object, readThrough: string, computedAt: string }} a
 */
export function fillCheckOf({ kase, history, fundHistory, nights, prices, readThrough, computedAt }) {
  guard(kase, { history, fundHistory, prices, readThrough });
  const session = kase.entrySession;
  if (session > readThrough) return null;
  const said = (fields) => ({ session, price: null, source: null, fund: null, failed: [], why: null, tie: null, computedAt, ...fields });
  const why = basisBreakOn({ symbol: kase.symbol, history, nights, after: kase.signalSession, session });
  const p = priceIn(prices.entry.stock, session);
  if (why || p === null) return said({ result: 'not_judged', why: why ?? 'no_price' });
  const { passed, failed, tie } = checkAt(p.price, kase.levels);
  const f = priceIn(prices.entry.fund, session);
  const fund = { symbol: kase.sectorFund, price: f?.price ?? null, source: f?.source ?? null, why: f ? null : fundHistory ? 'no_price' : 'not_held' };
  return said({ result: passed ? 'passed' : 'failed', price: p.price, source: p.source, fund, failed, tie });
}

/** The fund's move from its price kept with the fill check to `exit`, or why there is none. `sessions`: the hold, entry to exit. */
function fundMoveOf({ kase, fundHistory, nights, sessions, exit }) {
  const symbol = kase.sectorFund;
  const none = (why, on = null) => ({ symbol, move: null, from: null, to: null, why, on });
  if (!fundHistory) return none('not_held');
  for (let i = 1; i < sessions.length; i += 1) {
    const why = basisBreakOn({ symbol, history: fundHistory, nights, after: sessions[i - 1], session: sessions[i] });
    if (why) return none(why, sessions[i]);
  }
  const from = kase.fillCheck.fund;
  if (from.price === null || exit === null) return none('no_price', from.price === null ? sessions[0] : sessions[sessions.length - 1]);
  return { symbol, move: exit.price / from.price - 1, from: { price: from.price, source: from.source }, to: { price: exit.price, source: exit.source }, why: null, on: null };
}

/**
 * Walk a followed case to its ending:
 *   kind               'stop' | 'time_limit' | 'broken'
 *   session            the close that ended it (the stop's, the due one), or the session it broke on
 *   holdSessions       sessions from the entry session to that one, the same count for every kind (the time limit's is 10);
 *                      a sale comes one session later
 *   stopCloseOn        the close below the stop, when one ended the walk
 *   sale               the stop's sale or the settlement sale; null when broken
 *   dueClose           a time limit's value at the due close, kept apart from its sale; else null
 *   dueCloseBelowStop  a time limit's: was that close below the stop
 * @returns {{ ending: object|null, readThrough: string, stopTriggeredOn: string|null }} `ending` null while it is open;
 *   `stopTriggeredOn`: a close below the stop already seen, whose sale session is not in yet
 */
export function endingOf({ kase, history, fundHistory, nights, prices, readThrough, computedAt }) {
  guard(kase, { history, fundHistory, prices, readThrough });
  if (kase.followed !== true || kase.fillCheck?.result !== 'passed') throw new TypeError(`setupScan ending: ${kase.id} is not followed`);
  const { holding } = scheduleOf(kase.signalSession);
  const { levels } = kase;
  const fill = kase.fillCheck.price;
  const observed = { targetCloseOn: null, halfwayCloseOn: null };
  const ties = [];
  const last = holding.length - 1;
  const open = (stopTriggeredOn = null) => ({ ending: null, readThrough, stopTriggeredOn });
  const ended = (fields) => ({
    ending: { stopCloseOn: null, why: null, sale: null, dueClose: null, dueCloseBelowStop: null, ...observed, ties, computedAt, ...fields },
    readThrough,
    stopTriggeredOn: null,
  });

  /** One priced moment: the stock's move and its value per dollar at risk, and the fund's over the same moments. */
  const valueAt = (at, held, stock, fundExit) => {
    const session = held[held.length - 1];
    if (stock === null) return { at, session, price: null, source: null, move: null, perRisk: null, fund: null, relative: null, why: 'no_price' };
    const move = stock.price / fill - 1;
    const fund = fundMoveOf({ kase, fundHistory, nights, sessions: held, exit: fundExit });
    return {
      at, session, price: stock.price, source: stock.source, move, perRisk: (stock.price - fill) / (fill - levels.stop),
      fund, relative: fund.move === null ? null : move - fund.move, why: null,
    };
  };
  const sessions = [kase.signalSession, ...holding, kase.saleSessionIfDue];
  const breakOn = (session) => (isPrice(history.byDate.get(session)?.close) ? basisBreakOn({ symbol: kase.symbol, history, nights, after: sessions[sessions.indexOf(session) - 1], session }) : 'gap');

  for (let i = 0; i <= last; i += 1) {
    const session = holding[i];
    if (session > readThrough) return open();
    const why = breakOn(session);
    if (why) return ended({ kind: 'broken', session, holdSessions: i, why });
    const { close } = history.byDate.get(session);
    if (observed.halfwayCloseOn === null && reachedHalfway(close, fill, levels.target)) observed.halfwayCloseOn = session;
    if (observed.targetCloseOn === null && close >= levels.target) observed.targetCloseOn = session;
    const { below, tie } = closedBelowStop(close, levels);
    if (tie) ties.push({ session, ...tie });

    if (i === last) {
      const saleSession = kase.saleSessionIfDue;
      if (saleSession > readThrough) return open();
      const dueClose = valueAt('due_close', holding, priceIn(prices.dueClose.stock, session), priceIn(prices.dueClose.fund, session));
      // the settlement sale is checked like any other price; a break there leaves it without one and never unmakes the time limit
      const saleBreak = breakOn(saleSession);
      const sale = valueAt('settlement_sale', [...holding, saleSession], saleBreak ? null : priceIn(prices.settlementSale.stock, saleSession), priceIn(prices.settlementSale.fund, saleSession));
      if (saleBreak) sale.why = saleBreak;
      return ended({ kind: 'time_limit', session, holdSessions: i, sale, dueClose, dueCloseBelowStop: below });
    }
    if (below) {
      const saleSession = holding[i + 1];
      if (saleSession > readThrough) return open(session);
      const price = priceIn(prices.stopSale.stock, saleSession);
      const saleBreak = breakOn(saleSession) ?? (price === null ? 'no_price' : null);
      if (saleBreak) return ended({ kind: 'broken', session: saleSession, holdSessions: i + 1, stopCloseOn: session, why: saleBreak });
      const sale = valueAt('stop_sale', holding.slice(0, i + 2), price, priceIn(prices.stopSale.fund, saleSession));
      return ended({ kind: 'stop', session, holdSessions: i, stopCloseOn: session, sale });
    }
  }
  throw new Error('setupScan ending: the walk ran past its due session');
}
