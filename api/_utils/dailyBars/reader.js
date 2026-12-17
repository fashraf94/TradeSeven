// api/_utils/dailyBars/reader.js
//
// Beta task 5.1 — THE BAR READER (build prompt section 3.3; the Phase 0 report's session 1). One server-side function:
// a symbol's kept bars, to any depth held, with each bar's fetch stamp and source, oldest to newest or newest first.
// Nothing caps the depth (the evaluator's 55 bars belong to the evaluator). Tasks 5.2 to 5.5 read the bars through this
// and nothing else; the second reader, one night's facts, comes with the facts in session 2.
//
// Two shapes:
//   readBars        the store's own bar: the raw open, high, low, close and volume (rule 6, the raw basis), the
//                   vendor's adjusted close beside them, the fetch time and the source, keyed by `date`; with every
//                   recorded later difference and adjusted-only change in the range.
//   asAdapterRows   the rows the existing adapter takes (setupEvaluator/dailyBarsAdapter.js buildDailyEvidence: newest
//                   first, `rawClose` the basis, `adjustedClose` for its split check). Built by the existing row mapper
//                   (marketDataCache.js mapDailyRows) and attachAdjustedClose from the vendor-shaped row each bar was
//                   kept from, so the shape is the mapper's and never a copy; the fetch stamp and source ride along.
//
// A read changes nothing. A missing year document is said (`years`), never filled.

import { mapDailyRows } from '../marketDataCache.js';
import { attachAdjustedClose } from '../setupEvaluator/dailyBarsAdapter.js';
import { MAINTAINED_HOLIDAY_YEARS } from '../marketSchedule.js';
import { FIRST_SESSION, FIRST_YEAR } from './constants.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LAST_YEAR = Math.max(...MAINTAINED_HOLIDAY_YEARS);

/**
 * A symbol's bars from `from` to `to` (inclusive, session dates), oldest first unless `newestFirst`.
 *
 * @returns {Promise<{ symbol: string, from: string, to: string|null, years: Object<number, 'held'|'none'>,
 *   bars: Array<{date: string, open: number, high: number, low: number, close: number, volume: number|null,
 *   adjustedClose: number|null, fetchedAt: string, source: string}>,
 *   differences: Object<string, Array>, adjustedChanges: Object<string, Array> }>}
 */
export async function readBars(db, symbol, { from = FIRST_SESSION, to = null, newestFirst = false } = {}) {
  if (typeof symbol !== 'string' || symbol.length === 0) throw new TypeError('readBars: `symbol` is required');
  if (!DATE_RE.test(from) || (to !== null && !DATE_RE.test(to))) throw new TypeError('readBars: `from` and `to` are YYYY-MM-DD');
  const firstYear = Math.max(FIRST_YEAR, Number(from.slice(0, 4)));
  const lastYear = to === null ? LAST_YEAR : Number(to.slice(0, 4));
  const yearList = [];
  for (let y = firstYear; y <= lastYear; y += 1) yearList.push(y);
  const snaps = yearList.length ? await db.getAll(...yearList.map((y) => db.collection('dailyBars').doc(`${symbol}_${y}`))) : [];
  const inRange = (d) => d >= from && (to === null || d <= to);
  const years = {};
  const bars = [];
  const differences = {};
  const adjustedChanges = {};
  yearList.forEach((y, i) => {
    const data = snaps[i]?.exists ? snaps[i].data() : null;
    years[y] = data ? 'held' : 'none';
    if (!data) return;
    for (const [date, bar] of Object.entries(data.bars ?? {})) if (inRange(date)) bars.push({ date, ...bar });
    for (const [date, list] of Object.entries(data.differences ?? {})) if (inRange(date)) differences[date] = list;
    for (const [date, list] of Object.entries(data.adjustedChanges ?? {})) if (inRange(date)) adjustedChanges[date] = list;
  });
  bars.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (newestFirst) bars.reverse();
  return { symbol, from, to, years, bars, differences, adjustedChanges };
}

/**
 * The adapter's rows (newest first), from kept bars in either order: each bar back to the vendor-shaped row it was
 * kept from, then through mapDailyRows and attachAdjustedClose, as the existing daily fetch does. A bar the mapper
 * drops (it cannot, for a kept bar: the four prices were checked when it was kept) is dropped and counted.
 */
export function asAdapterRows(bars) {
  const newestFirst = [...(Array.isArray(bars) ? bars : [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const vendorRows = newestFirst.map((b) => ({ date: b.date, open: b.open, high: b.high, low: b.low, close: b.close, adjusted_close: b.adjustedClose, volume: b.volume }));
  const { rows, dropped } = mapDailyRows(vendorRows);
  const stamps = new Map(newestFirst.map((b) => [b.date, { fetchedAt: b.fetchedAt ?? null, source: b.source ?? null }]));
  return { rows: attachAdjustedClose(rows, vendorRows).map((r) => ({ ...r, ...stamps.get(r.date) })), dropped };
}
