// scripts/experiments/observation-first-paper-test/bars.mjs
//
// The observation-first paper test: THE DAILY BARS (rule 4). EODHD daily bars only, one long series per symbol,
// through the store's own request function (api/_utils/eodhdDailyWindow.js fetchDailyPayload, newest first), as the
// setup count's fetcher (setup-frequency/fetchBars.mjs) calls it. That fetcher's main() is not an export, and its plan
// is fixed to the 228-name ranked universe (over this run's cap of 170), so its guards are restated here:
//   - the plan is checked against the cap before any request;
//   - no request inside a trading session's hours (checked before every request);
//   - each request takes its place in the run's counter (requests.json), written to disk BEFORE it is made;
//   - one attempt per symbol: a failure is counted and never retried;
//   - one fetch per run folder at a time (an exclusive lock file, released at the end).
// The key is set by the caller into this process only; the request function's errors never carry the URL.

import { closeSync, existsSync, openSync, unlinkSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fetchDailyPayload } from '../../../api/_utils/eodhdDailyWindow.js';
import { toEtParts } from '../../../api/_utils/marketDataCache.js';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';

export const CAP_REQUESTS = 170;
export const TIMEOUT_MS = 30_000;
export const CONCURRENCY = 4;

/** Is the instant inside a trading session's hours, on the calendar of record? */
export function insideMarketHours(nowMs) {
  const day = getSessionForDate(toEtParts(new Date(nowMs)).dateStr);
  return Boolean(day?.isTradingDay && nowMs >= day.openMs && nowMs < day.closeMs);
}

const writeJson = (file, value) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(value, null, 1)}\n`); };

/**
 * Fetch one series per symbol, in order, at most CONCURRENCY at a time. `dir` is the run folder (requests.json,
 * requests.lock and bars/ go there). Returns { payloads: { SYM: rows }, failed: [SYM…], stoppedForHours }.
 * `request` and `now` are the store's request function and the clock (replaced in tests).
 */
export async function fetchSeries({ symbols, from, to, dir, cap = CAP_REQUESTS, request = fetchDailyPayload, now = () => Date.now() }) {
  const counterFile = path.join(dir, 'requests.json');
  const counter = existsSync(counterFile) ? JSON.parse(readFileSync(counterFile, 'utf8')) : { cap, made: 0, from, to, log: [] };
  if (counter.from !== from || counter.to !== to) throw new Error(`the counter is for ${counter.from}..${counter.to}, this fetch asks ${from}..${to}`);
  const done = new Set(counter.log.map((e) => e.symbol));
  const todo = symbols.filter((s) => !done.has(s));
  if (counter.made + todo.length > cap) throw new Error(`the plan needs ${counter.made + todo.length} requests, above the cap of ${cap}`);
  if (insideMarketHours(now())) throw new Error("inside a trading session's hours: no request is made");
  mkdirSync(dir, { recursive: true });
  const lockFile = path.join(dir, 'requests.lock');
  let lock;
  try { lock = openSync(lockFile, 'wx'); } catch { throw new Error(`another fetch holds ${lockFile}`); }
  const payloads = {};
  const failed = [];
  let next = 0;
  let stoppedForHours = false;
  const worker = async () => {
    while (next < todo.length) {
      if (insideMarketHours(now())) { stoppedForHours = true; return; }
      const symbol = todo[next];
      next += 1;
      if (counter.made >= cap) return;
      counter.made += 1;
      const entry = { n: counter.made, symbol, requestedAt: new Date(now()).toISOString(), outcome: 'in_flight' };
      counter.log.push(entry);
      writeJson(counterFile, counter); // the place is taken on disk before the request
      try {
        const payload = await request(symbol, { from, to, order: 'd', timeoutMs: TIMEOUT_MS });
        entry.outcome = Array.isArray(payload) ? `rows:${payload.length}` : 'non_array';
        if (Array.isArray(payload)) { payloads[symbol] = payload; writeJson(path.join(dir, 'bars', `${symbol}.json`), { symbol, from, to, payload }); } else failed.push(symbol);
      } catch (err) {
        entry.outcome = `failed:${String(err?.message || 'error').slice(0, 60)}`;
        failed.push(symbol);
      }
      writeJson(counterFile, counter);
    }
  };
  try {
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  } finally {
    closeSync(lock);
    unlinkSync(lockFile);
  }
  return { payloads, failed, stoppedForHours, made: counter.made };
}
