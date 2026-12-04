// scripts/experiments/base-cards-first-measurement/fetch.mjs
//
// The two base cards, first measurement — THE MARKET DATA (prompt rule 5). EODHD bars only. Both fetches run through
// the observation-first paper test's guarded fetcher (observation-first-paper-test/bars.mjs fetchSeries), imported, not
// copied: the plan is checked against the cap before any request; no request inside a trading session's hours (checked
// before every request); each request takes its place in the run's counter (requests.json) on disk BEFORE it is made;
// one attempt per symbol, a failure counted and never retried; one fetch per folder at a time (a lock file).
//
//   daily     one long series per symbol through the store's own request function (api/_utils/eodhdDailyWindow.js
//             fetchDailyPayload, newest first), as the setup count fetched (setup-frequency/fetchBars.mjs). Cap 160.
//   5-minute  one request per symbol, only for symbols that reach a watchlist (and, for §5's check of the rebuilt
//             price, the symbols of the live books' real fills), through the product's own intraday request
//             function, called and never edited: api/_utils/marketDataCache.js fetchIntradayCandles (:871), with
//             `interval: '5m'` and `hoursBack`, its one way to reach a past range (from = now − hoursBack, to = now).
//             It drops partial bars and the synthetic close-print bar, and returns { datetime, open, high, low,
//             close, volume } oldest first, `datetime` the bar's START in UTC (filmTape/bars.js:16). Cap 150.
//
// The key is set by the caller into this process only; neither request function's errors carry the URL.

import path from 'node:path';
import { fetchSeries } from '../observation-first-paper-test/bars.mjs';
import { fetchDailyPayload } from '../../../api/_utils/eodhdDailyWindow.js';
import { fetchIntradayCandles } from '../../../api/_utils/marketDataCache.js';

export const DAILY_CAP = 160;
export const INTRADAY_CAP = 150;

/** Daily bars: one series per symbol, from..to, into <runDir>/daily. */
export function fetchDaily({ symbols, from, to, runDir, request = fetchDailyPayload, now }) {
  return fetchSeries({ symbols, from, to, dir: path.join(runDir, 'daily'), cap: DAILY_CAP, request, now });
}

/**
 * 5-minute bars: one request per symbol reaching back `hoursBack` hours from now, into <runDir>/intraday. The guarded
 * fetcher's counter keys on from..to; here they name the nights' first and last next sessions, for the record.
 */
export function fetchFiveMinute({ symbols, from, to, hoursBack, runDir, request = fetchIntradayCandles, now }) {
  const viaProduct = (symbol) => request(symbol, { interval: '5m', hoursBack });
  return fetchSeries({ symbols, from, to, dir: path.join(runDir, 'intraday'), cap: INTRADAY_CAP, request: viaProduct, now });
}
