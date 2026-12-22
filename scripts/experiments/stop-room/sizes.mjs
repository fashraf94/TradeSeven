// scripts/experiments/stop-room/sizes.mjs
//
// Beta task 5.4, room below the stop: WHAT EACH RULE WOULD HAVE BOUGHT, on a $100,000 book. PURE. A measurement: the
// founder has not chosen a rule, and task 6.2 writes the app's own sizing.
//
// THE RULES, each a planned loss a share:
//   no_room            entry − stop                           (the December replay's plan)
//   measured_trade     entry − stop + k average ranges, k the measured room counted by trade
//   measured_day       the same, k counted by sale day
//   written_window     Astra's written rule, g on real first-window prices
//   written_low        Astra's written rule on the close-to-low stand-in
//   written_open       the written rule on the nightly fact the app already stores (the worst open over 120 sessions): a
//                      comparison, not Astra's rule
//
// THE SIZE: the fewest of four counts of shares, each cut DOWN to six decimals (the engine's own step for a buy,
// mandateConfig.js MANDATE_SHARES_DP), decided on whole numbers so a float never adds a millionth of a share:
//   budget    two thirds of 1% of the book (standard), or one third of 1% (low), ÷ the planned loss a share
//   slot      the book's own limit on one short idea, 20% of the book (practiceFieldSlots.js B1), ÷ the entry price
//   day       0.1% of the 20-session average dollar volume, ÷ the entry price
//   opening   1% of the shares traded from 8:30 to 9:00 am Central on the entry session (all six 5-minute bars)
// An unknown room or an unknown volume is FOLLOW, with the reason. It is never sized on a guess.

import { toDecimal, multiplyDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { MANDATE_SHARES_DP, MANDATE_FRICTION_TIERS } from '../../../api/_utils/mandateConfig.js';
import { plannedLossOf } from '../../../api/_utils/practiceField/plannedLoss.js';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { BOOK_USD } from '../base-cards-ten-session-replay/follow.mjs';
import { median, percentile } from './views.mjs';

/** The dollars at risk, kept as a whole-number fraction: two thirds of 1% of $100,000 is 2,000 ÷ 3. */
export const BUDGETS = Object.freeze({
  standard: Object.freeze({ usd: BOOK_USD / 50, over: 3 }),
  low: Object.freeze({ usd: BOOK_USD / 100, over: 3 }),
});
export const budgetUsd = (b) => b.usd / b.over;
/** 20% of the book in one short idea, 0.1% of the average day's dollars, 1% of the opening half hour's shares. */
export const SLOT_CAP_USD = BOOK_USD * PRACTICE_FIELD_SLOTS.B1_SLOT_CAP_SHARE.short;
export const DAY_CAP_ONE_IN = 1_000;
export const OPENING_CAP_ONE_IN = 100;
/** The widest modelled selling cost of the engine's tiers, as a share of the price (the replay holds no company size). */
export const WIDEST_COST = Math.max(...Object.values(MANDATE_FRICTION_TIERS).map((t) => t.slippageBps + t.spreadProxyBps)) / 10_000;

const STEP = 10n ** BigInt(MANDATE_SHARES_DP);
const pow10 = (n) => 10n ** BigInt(n);

/** amount ÷ per, cut down to six decimals, exactly. `per` is a positive decimal (evidenceValues toDecimal). */
export function sharesDown(amount, per) {
  const a = toDecimal(amount);
  if (a === null || per === null || per.m <= 0n || a.m <= 0n) return 0;
  const shift = a.e - per.e;
  const top = a.m * STEP * (shift > 0 ? pow10(shift) : 1n);
  const bottom = per.m * (shift < 0 ? pow10(-shift) : 1n);
  return Number(top / bottom) / Number(STEP);
}

/** The six rules, given the measured rooms (in average ranges). `written` names the fall each written rule reads. */
export function rulesOf({ measuredTrade, measuredDay }) {
  return [
    { id: 'no_room', label: 'No room (the replay\'s plan)', ranges: 0 },
    { id: 'measured_trade', label: 'Measured room, by trade', ranges: measuredTrade },
    { id: 'measured_day', label: 'Measured room, by exit day', ranges: measuredDay },
    { id: 'written_low', label: 'Written rule, close-to-low stand-in', fall: 'closeToLow' },
    { id: 'written_window', label: 'Written rule, first window', fall: 'firstWindow' },
    { id: 'written_open', label: 'Written rule, stored open fact', fall: 'storedOpen' },
  ];
}

/** The planned loss of one share under a rule: `{ ok: true, perShare }`, or missing with the reason. */
export function perShareOf(rule, row, costFraction = 0) {
  if (rule.fall) {
    const p = plannedLossOf({ entry: row.fill, stop: row.S, atr14: row.atr, fall: row.past[rule.fall], costFraction });
    return p.ok ? { ok: true, perShare: p.perShare } : { ok: false, reason: p.because ?? p.reason };
  }
  return { ok: true, perShare: row.fill - row.S + rule.ranges * row.atr + row.fill * costFraction };
}

/** The room below the line, in average ranges, or null when it cannot be computed. */
export function roomInRangesOf(rule, row) {
  if (!rule.fall) return rule.ranges;
  const p = perShareOf(rule, row);
  return p.ok ? (p.perShare - (row.fill - row.S)) / row.atr : null;
}

/** Would the rule's room have covered this stop? true, false, or null when the room is unknown. Cost sits on both sides. */
export function coveredBy(rule) {
  return (row) => {
    if (!rule.fall) return row.stop.whole / row.atr <= rule.ranges; // read as the percentile was, so its own stop is covered
    const p = perShareOf(rule, row);
    return p.ok ? row.fill - row.stop.sale <= p.perShare : null;
  };
}

/** One entry sized under one rule: `{ follow: null, shares, usd, limit, perShare }` or `{ follow: reason }`. */
export function sizeOfEntry({ row, rule, budget, costFraction = 0, slotCap = true }) {
  const plan = perShareOf(rule, row, costFraction);
  if (!plan.ok) return { follow: `room_unknown:${plan.reason}` };
  if (!row.past.dollarVolume.ok) return { follow: `day_volume_unknown:${row.past.dollarVolume.reason}` };
  if (!row.openingVolume.ok) return { follow: `opening_volume_unknown:${row.openingVolume.reason}` };
  const entry = toDecimal(row.fill);
  const counts = [
    ['budget', sharesDown(budget.usd, multiplyDecimal(toDecimal(plan.perShare), toDecimal(budget.over)))],
    ...(slotCap ? [['slot', sharesDown(SLOT_CAP_USD, entry)]] : []),
    ['day', sharesDown(row.past.dollarVolume.value, multiplyDecimal(entry, toDecimal(DAY_CAP_ONE_IN)))],
    ['opening', sharesDown(row.openingVolume.value, toDecimal(OPENING_CAP_ONE_IN))],
  ];
  let [limit, shares] = counts[0];
  for (const [name, n] of counts) if (n < shares) { limit = name; shares = n; }
  if (!(shares > 0)) return { follow: 'no_shares' };
  return { follow: null, shares, usd: shares * row.fill, limit, perShare: plan.perShare };
}

/** The positions a rule gives a set of entries: the middle, the 10th and 90th of 100, what set the size, and Follow. */
export function positionsOf({ rows, rule, budget, costFraction = 0, slotCap = true }) {
  const sized = rows.map((row) => sizeOfEntry({ row, rule, budget, costFraction, slotCap }));
  const usd = sized.filter((s) => s.follow === null).map((s) => s.usd);
  const tally = (list, keyOf) => list.reduce((o, s) => ({ ...o, [keyOf(s)]: (o[keyOf(s)] ?? 0) + 1 }), {});
  return {
    entries: rows.length, sized: usd.length, median: median(usd), p10: percentile(usd, 0.1), p90: percentile(usd, 0.9),
    setBy: { budget: 0, slot: 0, day: 0, opening: 0, ...tally(sized.filter((s) => s.follow === null), (s) => s.limit) },
    follow: tally(sized.filter((s) => s.follow !== null), (s) => s.follow),
  };
}

/**
 * What the stops cost under a rule, in dollars, before cost: the loss against the PLANNED loss (shares × the planned
 * loss a share). When a cap sets the size, the planned loss is below the budget, so both are given.
 */
export function lossesOf({ stops, rule, budget }) {
  const sized = stops.map((row) => ({ row, s: sizeOfEntry({ row, rule, budget }) })).filter((x) => x.s.follow === null)
    .map(({ row, s }) => ({ planned: s.shares * s.perShare, lost: s.shares * (row.fill - row.stop.sale), beyond: row.fill - row.stop.sale > s.perShare * (1 + 1e-9) }));
  const lost = sized.map((x) => x.lost);
  return {
    stops: stops.length, sized: sized.length, plannedMedian: median(sized.map((x) => x.planned)), lostMedian: median(lost), lostP95: percentile(lost, 0.95),
    lostWorst: lost.length ? Math.max(...lost) : null, beyondPlan: sized.filter((x) => x.beyond).length, beyondBudget: lost.filter((x) => x > budgetUsd(budget)).length,
    worstTimesPlan: sized.length ? Math.max(...sized.map((x) => x.lost / x.planned)) : null,
  };
}
