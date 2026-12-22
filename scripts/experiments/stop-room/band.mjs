// scripts/experiments/stop-room/band.mjs
//
// Beta task 5.4, room below the stop: TODAY'S BAND BESIDE ASTRA'S ONE-RANGE FLOOR. PURE. It counts; it picks neither, and
// it proposes no third band. Every trade here was read in December, so nothing here confirms anything.
//
//   today      the stop sits 3% to 8% below the fill, both ends allowed (practiceFieldSlots.js B5_LINE_DISTANCE.short,
//              imported and never edited; contract.js checks it inclusively)
//   one_range  the stop sits at least one ATR14 below the fill, and at most the same 8%
// The distance is fill − S, compared in exact decimals on the levels' own exact S, so a stop exactly at an end is inside.
// A setup a band refuses is FOLLOW by default; Wait only when a real trigger to qualify again exists (Astra's menu ruling).

import { toDecimal, subtractDecimal, multiplyDecimal, compareDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { TOO_FEW } from '../base-cards-ten-session-replay/tally.mjs';
import { median, mean, percentile, rangeByDay, recoveredBySale, inRanges, viewsOf, COVER } from './views.mjs';

const LINE = PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE.short;

export const BANDS = Object.freeze([
  Object.freeze({ id: 'today', label: 'Today, 3% to 8%' }),
  Object.freeze({ id: 'one_range', label: 'One average range to 8%' }),
]);

const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const SIDES = Object.freeze(['close', 'in', 'far']);

/** 'close', 'in' or 'far', exactly; 'unknown' when the fill, the line or (for the one-range floor) the average range is missing. */
export function sideOf(row, band) {
  if (!isPrice(row.fill) || !row.exactS || (band !== 'today' && !isPrice(row.atr))) return 'unknown';
  const fill = toDecimal(row.fill);
  const distance = subtractDecimal(fill, row.exactS);
  const least = band === 'today' ? multiplyDecimal(fill, toDecimal(LINE.min)) : toDecimal(row.atr);
  if (compareDecimal(distance, least) < 0) return 'close';
  return compareDecimal(distance, multiplyDecimal(fill, toDecimal(LINE.max))) > 0 ? 'far' : 'in';
}

const isFinished = (r) => r.status === 'finished';
const exitDay = (r) => r.trade.exit.session;

/** An average with its range by whole exit days, or "too few" under the replay's own line of 20. */
export function averageOf(rows, value) {
  const kept = rows.filter((r) => typeof value(r) === 'number');
  if (kept.length < TOO_FEW) return { n: kept.length, tooFew: true, mean: null, range: null };
  return { n: kept.length, tooFew: false, mean: mean(kept.map(value)), range: rangeByDay(kept, exitDay, (days) => mean(days.flat().map(value))) };
}

/** The loss at the stop as a share of the fill. */
const lossShare = (r) => (r.fill - r.stop.sale) / r.fill;
/** One figure's middle and 95 of 100 over the four views; a group is its worst stop by that figure. */
const fourWays = (stops, own, value) => Object.fromEntries(Object.entries(viewsOf(stops, stops.filter((r) => own.has(r)), value)).map(([view, rows]) => [view, { n: rows.length, median: median(rows.map(value)), p95: percentile(rows.map(value), COVER) }]));

/** What the stops of a set lost, as a share of the fill, and in average ranges below the line. `own`: the independent rows. */
export function stopLossOf(stops, own = new Set()) {
  const loss = stops.map(lossShare);
  const whole = stops.map(inRanges.whole);
  return {
    stops: stops.length, lostMoreThanPlanned: stops.filter((r) => r.stop.whole > 0).length, medianLoss: median(loss), p95Loss: percentile(loss, COVER),
    medianWhole: median(whole), p95Whole: percentile(whole, COVER), backAtTheLineBySale: recoveredBySale(stops),
    lossViews: fourWays(stops, own, lossShare), wholeViews: fourWays(stops, own, inRanges.whole),
  };
}

/** One set of setups: how many, how they ended, what they returned, what the stops lost. */
export function setOf(rows, own = new Set()) {
  const finished = rows.filter(isFinished);
  const stops = finished.filter((r) => r.stop?.usable === true);
  return {
    setups: rows.length, running: rows.filter((r) => r.status === 'running').length, finished: finished.length,
    byStop: finished.filter((r) => r.trade.exit.kind === 'stop').length, atDeadline: finished.filter((r) => r.trade.exit.kind === 'deadline').length,
    gained: finished.filter((r) => r.ret > 0).length, averageReturn: averageOf(finished, (r) => r.ret), againstFund: averageOf(finished, (r) => r.vsFund),
    ...stopLossOf(stops, own),
  };
}

/** Refused by a band, for a reason we know: an unknown side is neither let in nor taken out. */
const isOutside = (side) => side === 'close' || side === 'far';

/** Both bands over one list of setups: each side of each, and what the one-range floor lets in and takes out. */
export function bandTableOf(rows, own = new Set()) {
  const side = new Map(rows.map((r) => [r.key, { today: sideOf(r, 'today'), one_range: sideOf(r, 'one_range') }]));
  const where = (pick) => rows.filter((r) => pick(side.get(r.key)));
  const sides = (band) => ({ ...Object.fromEntries(SIDES.map((s) => [s, setOf(where((x) => x[band] === s), own)])), unknown: where((x) => x[band] === 'unknown').length });
  return {
    today: sides('today'), one_range: sides('one_range'),
    letIn: setOf(where((x) => x.one_range === 'in' && isOutside(x.today)), own), takenOut: setOf(where((x) => x.today === 'in' && isOutside(x.one_range)), own),
    inBoth: setOf(where((x) => x.today === 'in' && x.one_range === 'in'), own),
  };
}

/** The swing cuts: they split the 491 setups in near thirds by a signal-night fact alone, and read no result. */
export const SWING_CUTS = Object.freeze([
  Object.freeze({ id: 'calm', label: 'Daily swing under 2.3%', from: 0, to: 0.023 }),
  Object.freeze({ id: 'middle', label: '2.3% to 2.9%', from: 0.023, to: 0.029 }),
  Object.freeze({ id: 'jumpy', label: '2.9% and over', from: 0.029, to: Infinity }),
]);

/** Too close, inside and too far under each band, with the loss at the stop on each side, for one slice of setups. */
export function sliceOf(rows, own = new Set()) {
  const cell = (band, s) => {
    const set = rows.filter((r) => sideOf(r, band) === s);
    const loss = stopLossOf(set.filter((r) => isFinished(r) && r.stop?.usable === true), own);
    return { setups: set.length, stops: loss.stops, lostMoreThanPlanned: loss.lostMoreThanPlanned, medianLoss: loss.medianLoss, medianWhole: loss.medianWhole, lossViews: loss.lossViews };
  };
  return { setups: rows.length, ...Object.fromEntries(BANDS.map((b) => [b.id, { ...Object.fromEntries(SIDES.map((s) => [s, cell(b.id, s)])), unknown: rows.filter((r) => sideOf(r, b.id) === 'unknown').length }])) };
}
