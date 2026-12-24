// api/_utils/sharedResearch/formMarket.js
//
// The research form, slice A (beta task 1.2) — THE TWO MARKET READS THE FORM NEEDS, by symbol (ruling R4: a new reader
// by symbol; the daily briefing's fetchEarningsCalendarEODHD reads only this week and next, keeps only large companies
// and takes no symbols, so it stays untouched). Read only; the network is injected (`fetchImpl`), so tests and the exam
// never reach it:
//   readEarningsDates  every report date of these symbols in [from, to] (EODHD calendar/earnings, `report_date`); asked
//                      `withReports`, also each report's timing and fiscal period beside the dates (beta task 3.1);
//                      asked `withFigures` too, each report's earnings per share, stated and expected (beta task 3.2)
//   readLastClose      the last daily close on or before a day (EODHD eod), with its date (ruling R6: code stores it)
// Never throws: a failed read answers `{ ok: false, reason }` and the form falls back as formSchedule.js says. The key
// never leaves the request URL: no log line here prints a URL.

const EODHD = 'https://eodhd.com/api';
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** EODHD's form of a US symbol ("BRK-B" → "BRK-B.US"). */
const eodhdSymbolOf = (symbol) => `${String(symbol).replace(/\./g, '-')}.US`;
const symbolOfCode = (code) => String(code ?? '').replace(/\.US$/, '').replace(/\./g, '-');
/**
 * One report as the vendor's row states it (beta task 3.1, the founder's ruling R-4): its report date; its timing,
 * `before_after_market` word for word, or null when the row gives none (never guessed); its fiscal period, the row's
 * `date`, or null when the row gives none.
 */
const reportOf = (row, date) => ({
  date,
  timing: typeof row?.before_after_market === 'string' && row.before_after_market.trim() ? row.before_after_market : null,
  period: typeof row?.date === 'string' && ISO_DAY.test(row.date) ? row.date : null,
});
const reportKey = (r) => JSON.stringify([r.date, r.period ?? '', r.timing ?? '']);
/**
 * A report's earnings per share as the vendor's row states them (beta task 3.2, the plan thread's ruling 5 of 22 Dec
 * 2026: earnings per share only): `actual` and `estimate`, each a number, or null when the row gives none or gives
 * anything that is not a finite number (never guessed, never read from a text).
 */
const figuresOf = (row) => ({
  epsActual: typeof row?.actual === 'number' && Number.isFinite(row.actual) ? row.actual : null,
  epsEstimate: typeof row?.estimate === 'number' && Number.isFinite(row.estimate) ? row.estimate : null,
});

/**
 * @param {{ symbols: string[], from: string, to: string, apiKey: string|undefined, fetchImpl: Function, withReports?: boolean, withFigures?: boolean }} p
 *   `withReports` (beta task 3.1, the founder's ruling R-4): only when it is `true`, the answer also carries `reports`,
 *   each symbol's reports as reportOf states them, beside `dates`. `dates` is the same either way, and without it the
 *   answer is exactly as before (the form never asks for it).
 *   `withFigures` (beta task 3.2, ruling 5): only when it and `withReports` are both `true`, each report also carries
 *   `epsActual` and `epsEstimate` (figuresOf). Without it every answer is byte for byte as before: the wake job's reports
 *   stay `{ date, timing, period }` (formMarket.figures.test.js holds both).
 * @returns {Promise<{ ok: true, dates: Object<string, string[]>, reports?: Object<string, { date: string, timing: string|null, period: string|null }[]> } | { ok: false, reason: string }>}
 */
export async function readEarningsDates({ symbols, from, to, apiKey, fetchImpl, withReports = false, withFigures = false }) {
  const list = [...new Set((Array.isArray(symbols) ? symbols : []).filter((s) => typeof s === 'string' && s))];
  const asked = withReports === true;
  const figures = asked && withFigures === true;
  if (typeof apiKey !== 'string' || !apiKey) return { ok: false, reason: 'no_key' };
  if (list.length === 0) return asked ? { ok: true, dates: {}, reports: {} } : { ok: true, dates: {} };
  if (!ISO_DAY.test(String(from)) || !ISO_DAY.test(String(to))) return { ok: false, reason: 'bad_window' };
  try {
    const url = `${EODHD}/calendar/earnings?symbols=${list.map(eodhdSymbolOf).join(',')}&from=${from}&to=${to}&api_token=${encodeURIComponent(apiKey)}&fmt=json`;
    const res = await fetchImpl(url);
    if (!res?.ok) return { ok: false, reason: `http_${res?.status ?? 'none'}` };
    const body = await res.json();
    const rows = Array.isArray(body) ? body : Array.isArray(body?.earnings) ? body.earnings : null;
    if (!rows) return { ok: false, reason: 'unreadable' };
    const dates = {};
    const reports = {};
    for (const row of rows) {
      const symbol = symbolOfCode(row?.code);
      const date = row?.report_date;
      if (!list.includes(symbol) || typeof date !== 'string' || !ISO_DAY.test(date)) continue;
      (dates[symbol] ??= []).push(date);
      if (asked) (reports[symbol] ??= []).push(figures ? { ...reportOf(row, date), ...figuresOf(row) } : reportOf(row, date));
    }
    for (const s of Object.keys(dates)) dates[s] = [...new Set(dates[s])].sort();
    if (!asked) return { ok: true, dates };
    for (const s of Object.keys(reports)) {
      const byKey = new Map(reports[s].map((r) => [reportKey(r), r]));
      reports[s] = [...byKey.keys()].sort().map((k) => byKey.get(k));
    }
    return { ok: true, dates, reports };
  } catch (err) {
    return { ok: false, reason: err?.name === 'AbortError' || err?.name === 'TimeoutError' ? 'timeout' : 'network' };
  }
}

/**
 * The last close on or before `onOrBefore` (YYYY-MM-DD): the newest EODHD daily bar of the fortnight before it.
 * @returns {Promise<{ ok: true, close: number, date: string } | { ok: false, reason: string }>}
 */
export async function readLastClose({ symbol, onOrBefore, apiKey, fetchImpl }) {
  if (typeof apiKey !== 'string' || !apiKey) return { ok: false, reason: 'no_key' };
  if (typeof symbol !== 'string' || !symbol || !ISO_DAY.test(String(onOrBefore))) return { ok: false, reason: 'bad_request' };
  const from = new Date(Date.parse(`${onOrBefore}T12:00:00.000Z`) - 14 * 86_400_000).toISOString().slice(0, 10);
  try {
    const url = `${EODHD}/eod/${eodhdSymbolOf(symbol)}?from=${from}&to=${onOrBefore}&period=d&api_token=${encodeURIComponent(apiKey)}&fmt=json`;
    const res = await fetchImpl(url);
    if (!res?.ok) return { ok: false, reason: `http_${res?.status ?? 'none'}` };
    const bars = await res.json();
    if (!Array.isArray(bars)) return { ok: false, reason: 'unreadable' };
    const last = bars.filter((b) => typeof b?.date === 'string' && ISO_DAY.test(b.date) && b.date <= onOrBefore && Number.isFinite(Number(b.close)) && Number(b.close) > 0)
      .sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    return last ? { ok: true, close: Number(last.close), date: last.date } : { ok: false, reason: 'no_bar' };
  } catch (err) {
    return { ok: false, reason: err?.name === 'AbortError' || err?.name === 'TimeoutError' ? 'timeout' : 'network' };
  }
}
