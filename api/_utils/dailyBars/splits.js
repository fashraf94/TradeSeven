// api/_utils/dailyBars/splits.js
//
// Beta task 5.1, session 2 — THE SPLITS, pure (the founder's go of 17 Dec 2026, rulings 2 to 4). No I/O, no clock.
//
// WHERE AN EXACT RATIO COMES FROM. Only the vendor's split data: a night's splits file (the whole-market download in
// its splits form, `type=splits`, one a night beside the prices file) or one stock's own splits list (asked for by the
// backfill only for a stock the ratio scan flags). Each row is read by the existing parser,
// mandateCorporateActions.js parseSplitsPayload, called one row at a time so each ratio keeps the vendor's own text:
// `split: 'N/M'` is N new shares for M old, the ratio N ÷ M; a 1:1 row changes nothing and is skipped; a row the
// parser cannot read is a REJECT, kept by name, never guessed.
//
// WHAT A RATIO DOES (ruling 4). A split dated D with ratio r restates every bar BEFORE D to D's basis: its prices are
// divided by r and its volume multiplied by r. Worked from run stop 1's own data: AGL's 2 Jan bar (raw close 0.6736)
// came back with an adjusted close of 16.84 after a 1-for-25 reverse split, row `1.000000/25.000000`, r = 0.04;
// 0.6736 ÷ 0.04 = 16.84. The stored bars are never changed: restating is done on copies, for a fact, and the fact says
// so.
//
// THE BASIS OF A FETCH. The vendor's adjusted close restates a bar for every split and dividend it knows of at the
// moment of the fetch. Two bars whose files were fetched after the same latest completed session are taken to share
// one basis (ASSUMED: the vendor changes its adjustments only once a session completes), so the adapter's own ratio
// check between them can point at a split dated the later one. basisOf names that session.

import { parseSplitsPayload } from '../mandateCorporateActions.js';
import { getSessionForDate, getPreviousSessionDate } from '../marketSchedule.js';
import { toEtParts } from '../marketDataCache.js';
import { ourSymbolOfCode } from './symbols.js';

/** How far back basisOf walks to find a completed session. */
const BASIS_SEARCH_DAYS = 15;
/** The calendar answers a date the same way every time; it is slow (about 1 ms a call), so each answer is kept. */
const SESSION_CACHE = new Map();
const BASIS_CACHE = new Map();
const CACHE_MAX = 50_000;
const remember = (cache, key, value) => { if (cache.size >= CACHE_MAX) cache.clear(); cache.set(key, value); return value; };
/** getSessionForDate, remembered by date (the calendar's answer for a date never changes in a process). */
export function sessionOf(date) {
  if (SESSION_CACHE.has(date)) return SESSION_CACHE.get(date);
  return remember(SESSION_CACHE, date, getSessionForDate(date));
}

/**
 * One split row read for one stock (pure): `{ split }` with the exact ratio, `{ reject }` when the parser could not
 * read it, or `{ noop }` for a 1:1 row.
 */
export function readSplitRow(symbol, row, { source, fileId, fetchedAt }) {
  const { actions, rejects } = parseSplitsPayload(symbol, [row]);
  const text = typeof row?.split === 'string' ? row.split : null;
  const date = typeof row?.date === 'string' ? row.date.slice(0, 10) : null;
  if (actions.length === 1) return { split: { symbol, date: actions[0].effectiveDate, ratio: actions[0].ratio, split: text, source, fileId, fetchedAt } };
  if (rejects.length === 1) return { reject: { symbol, date, split: text, reason: rejects[0].reason, source, fileId, fetchedAt } };
  return { noop: { symbol, date, split: text } };
}

/**
 * The splits a whole-market splits file states for our symbols (its rows as kept: file.js keepOurRows), each with its
 * exact ratio; the rows that could not be read; the 1:1 rows. File order is kept.
 *
 * @returns {{ splits: object[], rejects: object[], noops: object[] }}
 */
export function splitsOfFileRows(rows, meta) {
  const out = { splits: [], rejects: [], noops: [] };
  for (const row of Array.isArray(rows) ? rows : []) {
    const symbol = ourSymbolOfCode(row?.code);
    if (symbol === null) continue;
    const r = readSplitRow(symbol, row, meta);
    if (r.split) out.splits.push(r.split);
    else if (r.reject) out.rejects.push(r.reject);
    else out.noops.push(r.noop);
  }
  return out;
}

/** The same, for one stock's own splits list (its rows carry no code: the stock is the one asked for). */
export function splitsOfSymbolRows(symbol, rows, meta) {
  const out = { splits: [], rejects: [], noops: [] };
  for (const row of Array.isArray(rows) ? rows : []) {
    const r = readSplitRow(symbol, row, meta);
    if (r.split) out.splits.push(r.split);
    else if (r.reject) out.rejects.push(r.reject);
    else out.noops.push(r.noop);
  }
  return out;
}

/**
 * The latest session whose close is at or before `fetchedAt` (an ISO time): the basis a fetch at that moment carries.
 * null when the time is unreadable or the calendar does not reach it (never a guessed session).
 */
export function basisOf(fetchedAt) {
  if (typeof fetchedAt === 'string' && BASIS_CACHE.has(fetchedAt)) return BASIS_CACHE.get(fetchedAt);
  const t = typeof fetchedAt === 'string' ? Date.parse(fetchedAt) : NaN;
  if (!Number.isFinite(t)) return null;
  let day = toEtParts(new Date(t)).dateStr;
  let out = null;
  for (let i = 0; i < BASIS_SEARCH_DAYS; i += 1) {
    const s = sessionOf(day);
    if (!s) break;
    if (s.isTradingDay && t >= s.closeMs) { out = day; break; }
    const prev = getPreviousSessionDate(day);
    if (!prev) break;
    day = prev;
  }
  return remember(BASIS_CACHE, fetchedAt, out);
}

/**
 * Restate bars to the basis of the newest one (pure; the bars given are not changed). `bars` newest first; `splits`
 * the exact splits that apply, each `{ date, ratio }`: a bar dated before a split's date is divided (prices) and
 * multiplied (volume) by its ratio, once per split after it. A volume that is not a number is left as it is, so the
 * volume policy still sees what the vendor said.
 *
 * @returns {Array<object>} new bars, newest first, each with `factor` (1 when nothing applied)
 */
export function restateBars(bars, splits) {
  const list = [...(Array.isArray(splits) ? splits : [])];
  return bars.map((b) => {
    let factor = 1;
    for (const s of list) if (b.date < s.date) factor *= s.ratio;
    if (factor === 1) return { ...b, factor };
    return {
      ...b,
      open: b.open / factor,
      high: b.high / factor,
      low: b.low / factor,
      close: b.close / factor,
      volume: typeof b.volume === 'number' && Number.isFinite(b.volume) ? b.volume * factor : b.volume,
      factor,
    };
  });
}
