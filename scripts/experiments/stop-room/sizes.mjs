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
import { median, percentile, rangeByDay, stockDayOf, dayOf, both, COVER } from './views.mjs';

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
const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isShare = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1;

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
    { id: 'written_open', label: 'Written rule, stored open fact', fall: 'storedOpen', comparison: true },
  ];
}

/** The planned loss of one share under a rule: `{ ok: true, perShare }`, or missing with the reason. */
export function perShareOf(rule, row, costFraction = 0) {
  if (!isShare(costFraction)) return { ok: false, reason: 'cost_missing' };
  if (rule.comparison) {
    // The stored worst open is not one of the written rule's two bases, so its sum is made here and never by plannedLoss.js.
    const g = row.past[rule.fall];
    if (!g.ok) return { ok: false, reason: g.reason };
    if (!isPrice(row.atr)) return { ok: false, reason: 'atr14_missing' };
    return { ok: true, perShare: row.fill - row.S + row.atr + row.fill * g.value + row.fill * costFraction };
  }
  if (rule.fall) {
    const p = plannedLossOf({ entry: row.fill, stop: row.S, atr14: row.atr, fall: row.past[rule.fall], costFraction });
    return p.ok ? { ok: true, perShare: p.perShare } : { ok: false, reason: p.because ?? p.reason };
  }
  if (typeof rule.ranges !== 'number') return { ok: false, reason: 'room_not_measured' };
  if (rule.ranges > 0 && !isPrice(row.atr)) return { ok: false, reason: 'atr14_missing' };
  return { ok: true, perShare: row.fill - row.S + (rule.ranges > 0 ? rule.ranges * row.atr : 0) + row.fill * costFraction };
}

/** The room below the line, in average ranges, or null when it cannot be computed. */
export function roomInRangesOf(rule, row) {
  if (!rule.fall) return rule.ranges ?? null;
  const p = perShareOf(rule, row);
  return p.ok ? (p.perShare - (row.fill - row.S)) / row.atr : null;
}

/** A sale exactly at the plan is inside it: the float sums of the two sides can differ in their last digit. */
const HAIR = 1e-9;

/** Would the rule's room have covered this stop? true, false, or null when the room is unknown. Cost sits on both sides. */
export function coveredBy(rule) {
  return (row) => {
    if (!rule.fall && typeof rule.ranges !== 'number') return null;
    if (!rule.fall) return row.stop.whole / row.atr <= Math.max(0, rule.ranges); // read as the percentile was, so its own stop is covered
    const p = perShareOf(rule, row);
    return p.ok ? row.fill - row.stop.sale <= p.perShare * (1 + HAIR) : null;
  };
}

/**
 * One entry sized under one rule: `{ follow: null, shares, usd, limit, below, perShare }` or `{ follow: reason }`. `limit`
 * is what set the size; `below` names every cap that allows less than the budget would buy, the tightest or not.
 */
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
  return { follow: null, shares, usd: shares * row.fill, limit, below: counts.slice(1).filter(([, n]) => n < counts[0][1]).map(([name]) => name), perShare: plan.perShare };
}

/**
 * The positions a rule gives a set of entries: the middle (of all, and of the independent cases among them), the 10th and
 * 90th of 100, what set the size, how often each cap allowed less than the budget, and Follow. `own`: the independent rows.
 */
export function positionsOf({ rows, own = new Set(), rule, budget, costFraction = 0, slotCap = true }) {
  const sized = rows.map((row) => ({ own: own.has(row), ...sizeOfEntry({ row, rule, budget, costFraction, slotCap }) }));
  const alone = sized.filter((s) => s.own && s.follow === null).map((s) => s.usd);
  const usd = sized.filter((s) => s.follow === null).map((s) => s.usd);
  const tally = (list, keyOf) => list.reduce((o, s) => ({ ...o, [keyOf(s)]: (o[keyOf(s)] ?? 0) + 1 }), {});
  return {
    entries: rows.length, sized: usd.length, median: median(usd), independent: { sized: alone.length, median: median(alone) }, p10: percentile(usd, 0.1), p90: percentile(usd, 0.9),
    setBy: { budget: 0, slot: 0, day: 0, opening: 0, ...tally(sized.filter((s) => s.follow === null), (s) => s.limit) },
    below: Object.fromEntries(['slot', 'day', 'opening'].map((k) => [k, sized.filter((s) => s.follow === null && s.below.includes(k)).length])),
    follow: tally(sized.filter((s) => s.follow !== null), (s) => s.follow),
  };
}

/**
 * What the stops cost under a rule, in dollars, before the selling cost: the loss against the PLANNED loss (shares × the
 * planned loss a share), in the four views. When a cap sets the size the planned loss is below the budget, so both are
 * given. A stock and day, or a day, is its worst dollar loss; one that holds a stop with no size is UNDECIDED, counted
 * apart and in neither the middle nor the 95 of 100. `lostWorst` and `worstTimesPlan` are over every stop that could be
 * sized, whatever else its day holds. A day is past its plan when any of its stops is, as views.mjs coverageOf reads it: a known
 * one settles it, else an unknown leaves it out of `planOf`. `ranges`: the 95 of 100 with its range by day.
 */
export function lossesOf({ stops, independent = [], rule, budget, ranges = false }) {
  const costOf = (row) => {
    const s = sizeOfEntry({ row, rule, budget });
    if (s.follow !== null) return null;
    const a = row.fill - row.stop.sale;
    return { planned: s.shares * s.perShare, lost: s.shares * a, beyond: a > s.perShare * (1 + HAIR) };
  };
  const view = (rows, keyOf) => {
    const by = new Map();
    for (const r of rows) {
      const c = costOf(r);
      const had = by.get(keyOf(r));
      const inside = c === null ? null : !c.beyond;
      if (had === undefined) { by.set(keyOf(r), { day: dayOf(r), cost: c, inside }); continue; }
      had.inside = both(had.inside, inside);
      had.cost = c === null || had.cost === null ? null : c.lost > had.cost.lost ? c : had.cost;
    }
    const groups = [...by.values()];
    const each = rows.map(costOf).filter((c) => c !== null);
    const known = groups.filter((g) => g.cost !== null).map((g) => ({ day: g.day, ...g.cost }));
    const lost = known.map((x) => x.lost);
    return {
      of: by.size, sized: known.length, undecided: by.size - known.length, plannedMedian: median(known.map((x) => x.planned)), lostMedian: median(lost), lostP95: percentile(lost, COVER),
      ...(ranges ? { lostP95Range: rangeByDay(known, (x) => x.day, (days) => percentile(days.flat().map((x) => x.lost), COVER)) } : {}),
      lostWorst: each.length ? Math.max(...each.map((c) => c.lost)) : null, beyondPlan: groups.filter((g) => g.inside === false).length, planOf: groups.filter((g) => g.inside !== null).length, beyondBudget: lost.filter((x) => x > budgetUsd(budget)).length,
      worstTimesPlan: each.length ? Math.max(...each.map((c) => c.lost / c.planned)) : null,
    };
  };
  return { trade: view(stops, (r) => r.key), stockDay: view(stops, stockDayOf), day: view(stops, dayOf), independent: view(independent, (r) => r.key) };
}
