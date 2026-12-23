// api/_utils/setupScan/__fixtures__/scanRun.js
//
// Beta task 5.2, session 3 — what the run's two test files share: one run of the job over the small world (scanWorld.js) in
// the in-memory database (scanDb.js), on the real store, the real plan and the nightly prices' real readers.

import { FAMILIES } from '../families.js';
import { runSetupScan } from '../run.js';
import { storeOf } from '../store.js';
import { makeScanDb } from './scanDb.js';
import { keptThrough, STOCKS } from './scanWorld.js';

export const MINE = Object.freeze(['setupScanRows', 'setupScanCases', 'setupScanNights', 'setupScanState']);
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
/** Everything the job has stored, as one text a difference shows in: keys in order, as a database gives them back. */
export const stored = (db) => JSON.stringify(sorted(Object.fromEntries(MINE.map((c) => [c, db.all(c)]))));

/**
 * One run of the job at `at`, the clock standing still unless a row moves it. The night is planned two stocks at a time, so
 * a small world goes through several parts as the whole list does. The rows about the run itself are of one family, `tf1`:
 * those of the whole register hand it in (`families: FAMILIES`; dv1.run.test.js, firestoreIndexes.test.js).
 */
export async function run(db, at, { stocks = STOCKS, stocksAtOnce = 2, families = FAMILIES.slice(0, 1), ...extra } = {}) {
  const reports = [];
  const answer = await runSetupScan({ store: storeOf(db, { stocks }), now: () => at, clockMs: () => 0, handlerStartMs: 0, report: (line, detail) => reports.push([line, detail]), stocksAtOnce, families, ...extra });
  return { answer, reports, tf1: answer.families[0] };
}
/** The database as the nightly prices leave it by the morning after `night`, with nothing of the job's in it. */
export const worldTo = (night, world) => makeScanDb(keptThrough(night, world));
/** What the nightly prices add: every document as it stands by the morning after `night`. */
export const reveal = (db, night, world) => { for (const [path, doc] of Object.entries(keptThrough(night, world))) db.put(path, doc); };
/** From this write on, nothing is written: the process is gone. */
export const killAt = (db, k) => { db.hooks.beforeWrite = (_path, n) => { if (n >= k) throw Object.assign(new Error('the process is gone'), { code: 14 }); }; };
/** How many writes there were up to and with the one that finished `night`. */
export function finishedWrites(db, night) {
  const writes = db.log.order.filter((l) => !/^(read|query)/.test(l));
  return writes.indexOf(`set setupScanNights/${night}_tf1`) + 2; // the summary, then the series
}
