// api/_utils/dailyBars/reader.js
//
// Beta task 5.1 — THE BAR READER (build prompt section 3.3; the Phase 0 report's session 1). Tasks 5.2 to 5.5 read
// the kept bars through these and nothing else; the facts reader is factsReader.js (session 2). A read changes
// nothing, and a missing document is said, never filled.
//
//   readBars        ONE SYMBOL, any depth held (nothing caps it: the evaluator's 55 bars belong to the evaluator),
//                   oldest to newest or newest first, each bar with its fetch stamp and source; with every recorded
//                   later difference and adjusted-only change in the range. A bar is the store's own: the raw open,
//                   high, low, close and volume (rule 6, the raw basis) and the vendor's adjusted close beside them.
//                   With them, the stock's stored splits in the range (session 2, ruling 2): each with its exact ratio,
//                   the vendor's text, its source and fetch time, and any later different statement of the same date.
//   readSplits      ONE SYMBOL's stored splits alone.
//   readNightBars   ONE NIGHT, every symbol on the list: the night's stored file read back into bars (the same bars the
//                   job wrote to the runs: both come from that one document), with what lacked a bar and why. This is
//                   the whole-list read the setup scan (5.2) uses: one document a night, not one per symbol.
//   asAdapterRows   the rows the existing adapter takes (setupEvaluator/dailyBarsAdapter.js buildDailyEvidence: newest
//                   first, `rawClose` its basis), built by the existing row mapper (marketDataCache.js mapDailyRows),
//                   called and never copied. The vendor-shaped rows given to the mapper carry NO adjusted close, so the
//                   mapper's `close` is the raw close too: every price in these rows is on the raw basis.
//
// THE SPLIT CHECK IS NOT GIVEN BY DEFAULT. A bar kept the morning after its session carries an adjusted close equal to
// its raw close (nothing has been adjusted yet), so the adapter's split heuristic, which compares the two day over day,
// cannot see a split in nightly-kept bars: a 2-for-1 split would read as a 50% fall with the check passed. So by
// default the adapter gets no adjustment metadata and reports `splitCheck: 'not_available'`. A caller whose window was
// fetched in ONE sitting (every adjusted close on one basis, as a backfill's are) may ask for it with
// `{ adjustedClose: true }`; the adjusted closes are then attached by the existing attachAdjustedClose, beside the
// raw prices. That stays off by default (ruling 2 of 17 Dec 2026).
//
// REAL SPLIT FACTS (session 2, ruling 2). With `{ splitAnswers }` (each session's split answer, facts.js
// splitAnswerAt; factsReader.js readAdapterRows builds them from the store) the adjusted close attached is DERIVED
// from the stored splits, not the vendor's: each row's raw close divided by the ratios of the exact splits dated after
// it, up to the newest row. The adapter's own check then trips at a stored split whose ratio steps the derived ratio by
// more than its own 10% threshold (a split of 11-for-10 or less, such as a 5% stock dividend, does not trip it: the
// answers passed beside the rows still name it), and passes where the answer is "none". Where the answer is unknown, or a split is indicated with no exact ratio, the row of that session gets NO
// adjusted close, so the adapter says `not_available` rather than pass a window it cannot vouch for. The vendor's
// adjusted close is never used for it.

import { mapDailyRows } from '../marketDataCache.js';
import { attachAdjustedClose } from '../setupEvaluator/dailyBarsAdapter.js';
import { MAINTAINED_HOLIDAY_YEARS } from '../marketSchedule.js';
import { FIRST_SESSION, FIRST_YEAR } from './constants.js';
import { barsOfNight } from './file.js';
import { LIST_VERSION } from './list.js';
import { readDayFile, rowsOfDayFile } from './store.js';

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
  const { splits, splitDifferences } = splitsOfDocs(yearList.map((y, i) => (snaps[i]?.exists ? snaps[i].data() : null)), inRange);
  return { symbol, from, to, years, bars, differences, adjustedChanges, splits, splitDifferences };
}

/** The splits the documents hold in a range: date → the kept split; date → its later different statements. */
function splitsOfDocs(docs, inRange) {
  const splits = {};
  const splitDifferences = {};
  for (const data of docs) {
    if (!data) continue;
    for (const [date, split] of Object.entries(data.splits ?? {})) if (inRange(date)) splits[date] = { date, ...split };
    for (const [date, list] of Object.entries(data.splitDifferences ?? {})) if (inRange(date)) splitDifferences[date] = list;
  }
  return { splits, splitDifferences };
}

/**
 * A symbol's stored splits from `from` to `to` (inclusive): date → `{ date, ratio, split, source, fileId, fetchedAt }`,
 * with any later different statement of a date. Reads only the splits of each yearly document.
 */
export async function readSplits(db, symbol, { from = FIRST_SESSION, to = null } = {}) {
  if (typeof symbol !== 'string' || symbol.length === 0) throw new TypeError('readSplits: `symbol` is required');
  if (!DATE_RE.test(from) || (to !== null && !DATE_RE.test(to))) throw new TypeError('readSplits: `from` and `to` are YYYY-MM-DD');
  const firstYear = Math.max(FIRST_YEAR, Number(from.slice(0, 4)));
  const lastYear = to === null ? LAST_YEAR : Number(to.slice(0, 4));
  const yearList = [];
  for (let y = firstYear; y <= lastYear; y += 1) yearList.push(y);
  const snaps = yearList.length ? await db.getAll(...yearList.map((y) => db.collection('dailyBars').doc(`${symbol}_${y}`)), { fieldMask: ['splits', 'splitDifferences'] }) : [];
  const inRange = (d) => d >= from && (to === null || d <= to);
  return { symbol, from, to, ...splitsOfDocs(snaps.map((x) => (x?.exists ? x.data() : null)), inRange) };
}

/**
 * The reader's reason for a symbol on today's list with no row in a night kept under ANOTHER list: the night kept only
 * its own list's rows, so whether the vendor's file held this symbol is not known. Said, never guessed as not_in_file.
 */
export const LIST_CHANGED = 'list_changed';

/**
 * One night's bars for every symbol on today's list, from the night's stored file; `held: false` when no file is
 * stored for the session (the night was never kept, or failed). What lacked a bar is worked out against today's list.
 * When the night was kept under another list version, `listChanged` names both versions and a symbol with no row is
 * lacked as LIST_CHANGED, not not_in_file (a stale or unusable row is still said as such: its row was kept).
 *
 * @returns {Promise<{ session: string, held: boolean, fetchedAt: string|null, request: string|null,
 *   file: object|null, list: object|null, listChanged: { stored: string|null, today: string }|null,
 *   bars: Object<string, object>, lacked: Object<string, string> }>}
 */
export async function readNightBars(db, session) {
  if (typeof session !== 'string' || !DATE_RE.test(session)) throw new TypeError('readNightBars: `session` is YYYY-MM-DD');
  const doc = await readDayFile(db, session);
  if (!doc) return { session, held: false, fetchedAt: null, request: null, file: null, list: null, listChanged: null, bars: {}, lacked: {} };
  const { bars, lacked } = barsOfNight({ rows: rowsOfDayFile(doc), session, fetchedAt: doc.fetchedAt });
  const stored = doc.list?.version ?? null;
  const listChanged = stored === LIST_VERSION ? null : { stored, today: LIST_VERSION };
  if (listChanged) for (const s of Object.keys(lacked)) if (lacked[s] === 'not_in_file') lacked[s] = LIST_CHANGED;
  return { session, held: true, fetchedAt: doc.fetchedAt, request: doc.request, file: doc.file, list: doc.list, listChanged, bars, lacked };
}

/**
 * The adapter's rows (newest first), from kept bars in either order, every price on the raw basis; each row keeps its
 * bar's fetch stamp and source. With `{ adjustedClose: true }` (a window fetched in one sitting only) the vendor's
 * adjusted close is attached beside the raw prices, so the adapter can run its split check. A bar the mapper drops (it
 * cannot, for a kept bar: the four prices were checked when it was kept) is dropped and counted.
 */
export function asAdapterRows(bars, { adjustedClose = false, splitAnswers = null } = {}) {
  if (adjustedClose && splitAnswers) throw new TypeError('asAdapterRows: the vendor\'s adjusted close or the stored splits, not both');
  const newestFirst = [...(Array.isArray(bars) ? bars : [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const rawRows = newestFirst.map((b) => ({ date: b.date, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume }));
  const { rows, dropped } = mapDailyRows(rawRows);
  const stamps = new Map(newestFirst.map((b) => [b.date, { fetchedAt: b.fetchedAt ?? null, source: b.source ?? null }]));
  let withAdjusted = rows;
  if (adjustedClose) withAdjusted = attachAdjustedClose(rows, newestFirst.map((b) => ({ date: b.date, adjusted_close: b.adjustedClose })));
  else if (splitAnswers) withAdjusted = attachAdjustedClose(rows, splitDerivedOf(rows, splitAnswers));
  return { rows: withAdjusted.map((r) => ({ ...r, ...stamps.get(r.date) })), dropped, adjustedCloseFrom: adjustedClose ? 'vendor' : splitAnswers ? 'stored_splits' : null };
}

/**
 * The split-derived adjusted closes (pure): rows newest first; `answers` a Map of session → split answer. The row of a
 * session whose answer is neither exact nor none gets null (the oldest row's own answer is not needed: nothing older is
 * in the rows).
 */
function splitDerivedOf(rows, answers) {
  const answerOf = (d) => (typeof answers.get === 'function' ? answers.get(d) : answers[d]);
  let factor = 1;
  return rows.map((r, i) => {
    const a = i + 1 < rows.length ? answerOf(r.date) : { kind: 'none' };
    const known = a?.kind === 'exact' || a?.kind === 'none';
    const out = { date: r.date, adjusted_close: known ? r.rawClose / factor : null };
    if (a?.kind === 'exact') factor *= a.ratio;
    return out;
  });
}
