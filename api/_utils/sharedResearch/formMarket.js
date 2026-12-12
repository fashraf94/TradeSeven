// api/_utils/sharedResearch/formMarket.js
//
// The research form, slice A (beta task 1.2) — THE TWO MARKET READS THE FORM NEEDS, by symbol (ruling R4: a new reader
// by symbol; the daily briefing's fetchEarningsCalendarEODHD reads only this week and next, keeps only large companies
// and takes no symbols, so it stays untouched). Read only; the network is injected (`fetchImpl`), so tests and the exam
// never reach it:
//   readEarningsDates  every report date of these symbols in [from, to] (EODHD calendar/earnings, `report_date`)
//   readLastClose      the last daily close on or before a day (EODHD eod), with its date (ruling R6: code stores it)
// Never throws: a failed read answers `{ ok: false, reason }` and the form falls back as formSchedule.js says. The key
// never leaves the request URL: no log line here prints a URL.

const EODHD = 'https://eodhd.com/api';
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** EODHD's form of a US symbol ("BRK-B" → "BRK-B.US"). */
const eodhdSymbolOf = (symbol) => `${String(symbol).replace(/\./g, '-')}.US`;
const symbolOfCode = (code) => String(code ?? '').replace(/\.US$/, '').replace(/\./g, '-');

/**
 * @param {{ symbols: string[], from: string, to: string, apiKey: string|undefined, fetchImpl: Function }} p
 * @returns {Promise<{ ok: true, dates: Object<string, string[]> } | { ok: false, reason: string }>}
 */
export async function readEarningsDates({ symbols, from, to, apiKey, fetchImpl }) {
  const list = [...new Set((Array.isArray(symbols) ? symbols : []).filter((s) => typeof s === 'string' && s))];
  if (typeof apiKey !== 'string' || !apiKey) return { ok: false, reason: 'no_key' };
  if (list.length === 0) return { ok: true, dates: {} };
  if (!ISO_DAY.test(String(from)) || !ISO_DAY.test(String(to))) return { ok: false, reason: 'bad_window' };
  try {
    const url = `${EODHD}/calendar/earnings?symbols=${list.map(eodhdSymbolOf).join(',')}&from=${from}&to=${to}&api_token=${encodeURIComponent(apiKey)}&fmt=json`;
    const res = await fetchImpl(url);
    if (!res?.ok) return { ok: false, reason: `http_${res?.status ?? 'none'}` };
    const body = await res.json();
    const rows = Array.isArray(body) ? body : Array.isArray(body?.earnings) ? body.earnings : null;
    if (!rows) return { ok: false, reason: 'unreadable' };
    const dates = {};
    for (const row of rows) {
      const symbol = symbolOfCode(row?.code);
      const date = row?.report_date;
      if (!list.includes(symbol) || typeof date !== 'string' || !ISO_DAY.test(date)) continue;
      (dates[symbol] ??= []).push(date);
    }
    for (const s of Object.keys(dates)) dates[s] = [...new Set(dates[s])].sort();
    return { ok: true, dates };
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
