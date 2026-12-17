// api/_utils/dailyBars/file.js
//
// Beta task 5.1 — FROM THE NIGHT'S FILE TO THE NIGHT'S BARS. Pure: no store, no network, no clock.
//
// 1. keepOurRows: of the vendor's whole-market file, the rows whose `code` maps to one of our 2,485 symbols, exactly
//    as received and in file order (founder ruling Q-13: our rows as fetched, plus the whole file's row count, byte
//    size and SHA-256; the rest of the file is not stored).
// 2. barsOfNight: one bar per symbol that has exactly one row, dated the session, with four usable prices. Every other
//    kept symbol LACKS a bar, with its reason (rule 7: missing is said, never guessed):
//      not_in_file     no row maps to it;
//      duplicate_rows  two or more rows map to it (never chosen between);
//      stale_date      its row is dated another day;
//      unusable_price  its open, high, low or raw close is not a finite number above zero.
//    A volume is kept as the vendor gave it, zero and null included; the facts' volume policy judges it later.
// 3. A bar is the RAW basis (rule 6; FD-P3-2, setupEvaluator/thresholds.js:68): the raw open, high, low, close and
//    volume, with the vendor's adjusted close kept BESIDE them as `adjustedClose`, never in their place. The row is
//    read by the existing mapper (marketDataCache.js mapDailyRows; setupEvaluator/dailyBarsAdapter.js attachAdjustedClose),
//    called and never copied;
//    the bar's close is the mapper's `rawClose`.

import { mapDailyRows } from '../marketDataCache.js';
import { attachAdjustedClose } from '../setupEvaluator/dailyBarsAdapter.js';
import { ourSymbolOfCode } from './symbols.js';
import { KEPT_SET, KEPT_SYMBOLS } from './list.js';
import { SOURCE } from './constants.js';

const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** Our rows of a parsed file, as received, in file order; the file's row count. Null rows when the payload is not an array. */
export function keepOurRows(payload, kept = KEPT_SET) {
  if (!Array.isArray(payload)) return { ok: false, reason: 'not_an_array', rowCount: null, rows: [] };
  const rows = [];
  for (const row of payload) {
    const s = ourSymbolOfCode(row?.code);
    if (s !== null && kept.has(s)) rows.push(row);
  }
  return { ok: true, rowCount: payload.length, rows };
}

/** One raw row → a bar on the raw basis, or null when any of the four prices is unusable. */
export function barOfRow(row, fetchedAt) {
  const { rows } = mapDailyRows([row]);
  if (rows.length !== 1) return null;
  const [mapped] = attachAdjustedClose(rows, [row]);
  const bar = {
    open: mapped.open,
    high: mapped.high,
    low: mapped.low,
    close: mapped.rawClose,
    volume: mapped.volume,
    adjustedClose: mapped.adjustedClose,
    fetchedAt,
    source: SOURCE,
  };
  if (!isPrice(bar.open) || !isPrice(bar.high) || !isPrice(bar.low) || !isPrice(bar.close)) return null;
  return bar;
}

/**
 * The night's bars and what lacks one.
 *
 * @param {{ rows: Array, session: string, fetchedAt: string, kept?: readonly string[] }} args
 * @returns {{ bars: Object<string, object>, lacked: Object<string, string> }}
 */
export function barsOfNight({ rows, session, fetchedAt, kept = KEPT_SYMBOLS }) {
  const bySymbol = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const s = ourSymbolOfCode(row?.code);
    if (s === null) continue;
    if (!bySymbol.has(s)) bySymbol.set(s, []);
    bySymbol.get(s).push(row);
  }
  const bars = {};
  const lacked = {};
  for (const s of kept) {
    const mine = bySymbol.get(s) ?? [];
    if (mine.length === 0) { lacked[s] = 'not_in_file'; continue; }
    if (mine.length > 1) { lacked[s] = 'duplicate_rows'; continue; }
    if (mine[0]?.date !== session) { lacked[s] = 'stale_date'; continue; }
    const bar = barOfRow(mine[0], fetchedAt);
    if (bar === null) { lacked[s] = 'unusable_price'; continue; }
    bars[s] = bar;
  }
  return { bars, lacked };
}

/** How many of `symbols` have a row dated the session (the file-is-finished check, before anything is frozen). */
export function countDated(rows, session, symbols) {
  const want = new Set(symbols);
  const seen = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const s = ourSymbolOfCode(row?.code);
    if (s !== null && want.has(s) && row?.date === session) seen.add(s);
  }
  return seen.size;
}

/** Counts of the lacked reasons over `symbols`, every reason present (zero included). */
export function lackCounts(lacked, symbols, reasons) {
  const counts = Object.fromEntries(reasons.map((r) => [r, 0]));
  for (const s of symbols) if (Object.hasOwn(lacked, s)) counts[lacked[s]] += 1;
  return counts;
}
