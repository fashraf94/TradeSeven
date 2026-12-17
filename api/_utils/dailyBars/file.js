// api/_utils/dailyBars/file.js
//
// Beta task 5.1 — FROM THE NIGHT'S FILE TO THE NIGHT'S BARS. Pure: no store, no network, no clock.
//
// 1. keepOurRows: of the vendor's whole-market file, the rows whose `code` maps to one of our 2,485 symbols, in file
//    order, each kept as the TEXT the vendor wrote (founder ruling Q-13: "our 2,485 rows exactly as fetched", plus the
//    whole file's row count, byte size and SHA-256; the rest of the file is not stored). The text of each row is cut
//    from the decoded body by splitTopLevelArray, and every kept cut is checked against the parsed row before it is
//    kept: a body the cut cannot match is refused (`rows_unsplittable`), never re-written.
// 2. barsOfNight: one bar per symbol that has exactly one row, dated the session, with four usable prices. Every other
//    kept symbol LACKS a bar, with its reason (rule 7: missing is said, never guessed):
//      not_in_file     no row maps to it;
//      duplicate_rows  two or more rows map to it (never chosen between);
//      stale_date      its row is dated another day;
//      unusable_price  its open, high, low or raw close is not a finite number above zero.
//    A bar's volume is the existing mapper's reading of the row's volume (a number, or null when the row has none or
//    an unreadable one); zero is kept as zero. The row's own text stays in the night's file.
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

const JSON_WS = new Set([' ', '\t', '\n', '\r']);

/**
 * The texts of a JSON array's elements, cut from `text` exactly (each without the whitespace around it), or null when
 * `text` is not one JSON array. Strings and escapes are honoured, so a bracket or comma inside a string never cuts.
 */
export function splitTopLevelArray(text) {
  if (typeof text !== 'string') return null;
  let i = 0;
  while (i < text.length && JSON_WS.has(text[i])) i += 1;
  if (text[i] !== '[') return null;
  const out = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let start = -1;
  let sawComma = false;
  for (i += 1; i < text.length; i += 1) {
    const c = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') { inString = true; if (depth === 0 && start < 0) start = i; continue; }
    if (c === '{' || c === '[') { if (depth === 0 && start < 0) start = i; depth += 1; continue; }
    if (c === '}' || c === ']') {
      if (depth > 0) { depth -= 1; continue; }
      if (c === '}') return null;
      if (start >= 0) out.push(text.slice(start, i).trimEnd());
      else if (sawComma) return null;
      for (let j = i + 1; j < text.length; j += 1) if (!JSON_WS.has(text[j])) return null;
      return out;
    }
    if (depth > 0) continue;
    if (c === ',') {
      if (start < 0) return null;
      out.push(text.slice(start, i).trimEnd());
      start = -1;
      sawComma = true;
      continue;
    }
    if (!JSON_WS.has(c) && start < 0) start = i;
  }
  return null;
}

/**
 * Our rows of a downloaded file, in file order, each with the text the vendor wrote for it; the file's row count.
 * `{ ok: false }` with a reason when the payload is not an array, or its text cannot be cut to match it.
 *
 * @param {{ payload: *, text: string }} file the parsed body and the decoded body it was parsed from
 * @returns {{ ok: boolean, reason?: string, rowCount: number|null, rows: object[], rowTexts: string[] }}
 */
export function keepOurRows({ payload, text } = {}, kept = KEPT_SET) {
  if (!Array.isArray(payload)) return { ok: false, reason: 'not_an_array', rowCount: null, rows: [], rowTexts: [] };
  const texts = splitTopLevelArray(text);
  if (texts === null || texts.length !== payload.length) return { ok: false, reason: 'rows_unsplittable', rowCount: payload.length, rows: [], rowTexts: [] };
  const rows = [];
  const rowTexts = [];
  for (let i = 0; i < payload.length; i += 1) {
    const row = payload[i];
    const s = ourSymbolOfCode(row?.code);
    if (s === null || !kept.has(s)) continue;
    let cut;
    try {
      cut = JSON.parse(texts[i]);
    } catch {
      return { ok: false, reason: 'rows_unsplittable', rowCount: payload.length, rows: [], rowTexts: [] };
    }
    if (JSON.stringify(cut) !== JSON.stringify(row)) return { ok: false, reason: 'rows_unsplittable', rowCount: payload.length, rows: [], rowTexts: [] };
    rows.push(row);
    rowTexts.push(texts[i]);
  }
  return { ok: true, rowCount: payload.length, rows, rowTexts };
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

/**
 * How many of `symbols` have a row but none dated the session (rows still on another day; the unfinished-file sign of
 * the ready check). A symbol with no row at all is not counted.
 */
export function countStale(rows, session, symbols) {
  const want = new Set(symbols);
  const any = new Set();
  const dated = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const s = ourSymbolOfCode(row?.code);
    if (s === null || !want.has(s)) continue;
    any.add(s);
    if (row?.date === session) dated.add(s);
  }
  let n = 0;
  for (const s of any) if (!dated.has(s)) n += 1;
  return n;
}

/** Counts of the lacked reasons over `symbols`, every reason present (zero included). */
export function lackCounts(lacked, symbols, reasons) {
  const counts = Object.fromEntries(reasons.map((r) => [r, 0]));
  for (const s of symbols) if (Object.hasOwn(lacked, s)) counts[lacked[s]] += 1;
  return counts;
}
