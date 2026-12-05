// scripts/experiments/base-cards-v0-2-candidates/calendar.mjs
//
// Two v0.2 candidates for the base cards, tested on an earlier stretch — RESULTS INSIDE THE HOLD (prompt §4). One fact
// per trade, recorded and split in the report. It is not a gate and not a candidate.
//
// THE CALENDAR. The results calendar the app already uses is EODHD's earnings endpoint (`/api/calendar/earnings`),
// read with the product's own exported timing translation, translateTiming (api/_utils/fetchEarningsCalendarEODHD.js):
// before the open is BMO, after the close is AMC, anything else is unknown. The product's fetcher takes no date (it asks
// for this week and next), so, as observation-first round 2 did, this file makes the same request with its own dates
// (`fmt=json`, `from`, `to`). Round 2's calendar.mjs lives on its own unmerged branch
// (claude/observation-first-round2 @ a4a25cbe, scripts/experiments/observation-first-round2/calendar.mjs), so it cannot
// be imported from main: its request, its row reader and its guards are restated here, with this run's cap (30) and one
// addition, the coverage record below. The response is read as `{ earnings: [...] }` or a bare array, as the product's
// capture script reads it (api/scripts/capture-earnings-calendar-eodhd.js:109). A row's report date is `report_date`
// (`date` is the fiscal period's end; api/_utils/__fixtures__/earningsCalendarCapture.js). Every US row is kept.
//
// GUARDS (round 2's, restated): the plan is checked against the cap before any request; no request inside a trading
// session's hours; each request takes its place in calendar-requests.json on disk before it is made; one attempt, a
// failure counted and never retried; one fetch at a time per run folder (a lock file). The key goes into the URL only;
// an error never carries the URL, and the URL is never written.
//
// COVERAGE (added here): each window keeps the distinct report dates of every row it returned, any exchange. A trading
// session inside a trade's hold whose window failed, or returned no row of any exchange dated that session, leaves the
// trade's answer "calendar unknown" unless a report inside the hold was already found. A truncated answer would show as
// days with no rows, if it were cut in date order; nothing shows the endpoint caps its answer (the product's capture held
// 3,531 rows for two days), so each window's raw row count is kept and printed, not judged (review V2F-4).
//
// INSIDE THE HOLD, FROZEN (prompt §4: between the entry and the exit the card gave it). The entry is at 10:00 on
// session 1; the exit is a stop sale at 10:00 on its sale session, or the deadline's value at the due session's close.
// A report reaches the price at the open of one session: a BMO report on its own session, an AMC report on the next
// session, a report dated on a day with no session on the next session. A report with no timing dated on a session
// reaches it at that session's open or the next one's. A report is INSIDE when that session is session 2 or later and
// no later than the exit's session (a 10:00 sale and a due close both see that morning's open):
//   entry day, before the open                no: priced in before the 10:00 fill
//   entry day, after the close                yes
//   a day strictly between                    yes
//   the exit's day, before the open           yes: it moved the 10:00 sale, or the due close
//   the exit's day, after the close           no
//   no timing, on the entry or the exit day   timing unknown, counted apart
// A trade is "inside" when any report is inside; else "calendar unknown" (above); else "timing unknown" when any report
// is unclear; else "outside". The SESSION recorded (prompt §4, "on which session of the trade") is the trade session
// (session 1 = the entry session) on whose date the company reported, for the earliest report inside; a report dated on
// a day with no session counts on the session after it. Beside it, REACHED is the session whose open first reflects that
// report (an AMC report on session 3 is session 3, reached 4). Review V2R-5; the inside rule above is unchanged.

import { closeSync, existsSync, openSync, unlinkSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { translateTiming } from '../../../api/_utils/fetchEarningsCalendarEODHD.js';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { nextSessionDate } from '../../../api/_utils/practiceField/windows.js';
import { insideMarketHours } from '../observation-first-paper-test/bars.mjs';
import { holdingSessions } from '../base-cards-ten-session-replay/follow.mjs';

export const CAP_CALENDAR = 30;
export const CALENDAR_URL = 'https://eodhd.com/api/calendar/earnings';
export const TIMEOUT_MS = 30_000;
export const HOLD_CLASSES = Object.freeze(['inside', 'outside', 'timing_unknown', 'calendar_unknown']);

/** Our symbol in EODHD's code form (a class-share dot becomes a dash, as api/cron/compute-estimates.js:174 sends it). */
export const calendarSymbolOf = (symbol) => symbol.replace(/\./g, '-');

/** One calendar row → { symbol, date, timing: 'BMO' | 'AMC' | '' }, or null (not a US listing, or no report date). */
export function rowOf(row) {
  const code = String(row?.code ?? '').toUpperCase();
  if (code.includes('.') && !code.endsWith('.US')) return null;
  const symbol = code.replace(/\.US$/, '');
  const date = row?.report_date;
  if (!symbol || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { symbol, date, timing: translateTiming(row?.before_after_market) };
}

/** The rows of one response: `{ earnings: [...] }` or a bare array; null for any other shape. */
export function rowsOfResponse(data) {
  return Array.isArray(data?.earnings) ? data.earnings : (Array.isArray(data) ? data : null);
}

const writeJson = (file, value) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(value, null, 1)}\n`); };

/**
 * Fetch one window per entry of `plan` ([{ label, from, to }]). Returns { windows: { label: { from, to, rows, datesAny } },
 * failed: [label…], made }. A window already in the counter (failed or not) is never asked again; its saved file, when
 * there is one, is read back. `request(url, opts)` is the platform fetch (replaced in tests and the dry run).
 */
export async function fetchCalendar({ plan, dir, apiKey, cap = CAP_CALENDAR, request = (u, o) => fetch(u, o), now = () => Date.now(), open = () => true }) {
  const counterFile = path.join(dir, 'calendar-requests.json');
  const counter = existsSync(counterFile) ? JSON.parse(readFileSync(counterFile, 'utf8')) : { cap, made: 0, log: [] };
  const done = counter.log.map((e) => e.label);
  const todo = plan.filter((p) => !done.includes(p.label));
  if (counter.made + todo.length > cap) throw new Error(`the calendar plan needs ${counter.made + todo.length} requests, above the cap of ${cap}`);
  if (todo.length > 0 && insideMarketHours(now())) throw new Error("inside a trading session's hours: no calendar request is made");
  if (todo.length > 0 && !open()) throw new Error('outside the run window: no calendar request is made');
  mkdirSync(dir, { recursive: true });
  const lockFile = path.join(dir, 'calendar.lock');
  let lock;
  try { lock = openSync(lockFile, 'wx'); } catch { throw new Error(`another fetch holds ${lockFile}`); }
  try {
    for (const p of todo) {
      if (insideMarketHours(now())) throw new Error('a session opened during the calendar fetch');
      if (!open()) throw new Error('the run window closed during the calendar fetch');
      counter.made += 1;
      const entry = { n: counter.made, label: p.label, from: p.from, to: p.to, requestedAt: new Date(now()).toISOString(), outcome: 'in_flight' };
      counter.log.push(entry);
      writeJson(counterFile, counter);
      try {
        const url = `${CALENDAR_URL}?api_token=${apiKey}&fmt=json&from=${p.from}&to=${p.to}`;
        const resp = await request(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const raw = rowsOfResponse(await resp.json());
        if (!raw) throw new Error('no earnings array');
        const inWindow = (d) => typeof d === 'string' && d >= p.from && d <= p.to;
        const datesAny = [...new Set(raw.map((r) => r?.report_date).filter(inWindow))].sort();
        const rows = raw.map(rowOf).filter((r) => r && inWindow(r.date));
        entry.outcome = `rows:${raw.length}`;
        writeJson(path.join(dir, 'calendar', `${p.label}.json`), { label: p.label, from: p.from, to: p.to, rawRows: raw.length, datesAny, rows });
      } catch (err) {
        entry.outcome = `failed:${String(err?.name === 'TimeoutError' ? 'timeout' : err?.message || 'error').slice(0, 40)}`;
      }
      writeJson(counterFile, counter);
    }
  } finally {
    closeSync(lock);
    unlinkSync(lockFile);
  }
  const windows = {};
  const failed = [];
  for (const p of plan) {
    const f = path.join(dir, 'calendar', `${p.label}.json`);
    if (existsSync(f)) { const w = JSON.parse(readFileSync(f, 'utf8')); windows[p.label] = { from: w.from, to: w.to, rows: w.rows, datesAny: w.datesAny, rawRows: w.rawRows }; } else failed.push(p.label);
  }
  return { windows, failed, made: counter.made };
}

/**
 * The calendar as the classifier reads it: the US rows of every window by symbol, and, per date, whether its window
 * answered and returned any row dated that day. `windows` as fetchCalendar returns them; `plan` the windows asked.
 */
export function calendarIndex({ plan, windows }) {
  const bySymbol = {};
  const covered = {}; // date → true (rows that day) | false (window answered, no row that day) ; absent: no window
  const failedRanges = [];
  for (const p of plan) {
    const w = windows[p.label];
    if (!w) { failedRanges.push({ from: p.from, to: p.to }); continue; }
    for (const r of w.rows) (bySymbol[r.symbol] ||= []).push(r);
    const seen = Object.fromEntries(w.datesAny.map((d) => [d, true]));
    let d = p.from;
    while (d <= p.to) { covered[d] = seen[d] === true; d = new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10); }
  }
  return { bySymbol, covered, failedRanges };
}

/**
 * The trading session(s) whose open first reflects a report: one session, or two for a report with no timing dated on
 * a session (that session or the next). Null when the calendar cannot name them.
 */
export function reflectedAt(date, timing) {
  const day = getSessionForDate(date);
  if (!day) return null;
  const next = nextSessionDate(date);
  if (!day.isTradingDay) return next ? [next] : null;
  if (timing === 'BMO') return [date];
  if (timing === 'AMC') return next ? [next] : null;
  return next ? [date, next] : null;
}

/**
 * Results inside one finished trade's hold (see the header). `rows` are the symbol's calendar rows; `index` is
 * calendarIndex's output. Returns { cls, session (the trade session the earliest inside report was made on, or null),
 * reached (the session whose open first reflects it, or null), reports }.
 */
export function resultsInsideHold({ night, trade, rows, index }) {
  if (trade.status !== 'finished') return { cls: null, session: null, reached: null, reports: [] };
  const sessions = holdingSessions(trade.entrySession);
  const m = sessions.indexOf(trade.exit.session);
  if (m < 1) throw new Error('resultsInsideHold: the exit session is not a session of the hold');
  const reports = [];
  for (const r of (rows || []).filter((x) => x.date >= night && x.date <= trade.exit.session)) {
    const at = reflectedAt(r.date, r.timing);
    const ks = at ? at.map((s) => sessions.indexOf(s)) : [];
    const inside = ks.map((k) => k >= 1 && k <= m);
    const where = !at ? 'outside' : inside.every(Boolean) ? 'inside' : inside.some(Boolean) ? 'unclear' : 'outside';
    const own = sessions.indexOf(r.date);
    const reportK = own >= 0 ? own : Math.min(...ks); // a day with no session: the session after it (reflectedAt's next)
    reports.push({ date: r.date, timing: r.timing, where, session: where === 'inside' ? reportK + 1 : null, reached: where === 'inside' ? Math.min(...ks) + 1 : null });
  }
  const firstInside = reports.filter((x) => x.where === 'inside').sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (firstInside.length) return { cls: 'inside', session: firstInside[0].session, reached: firstInside[0].reached, reports };
  // Only a report dated from the entry session to the exit's session can be inside: every session in that span must
  // have answered with rows, and no window covering any day of it (a weekend included) may have failed.
  const span = sessions.slice(0, m + 1);
  const failed = index.failedRanges.some((f) => f.from <= span[span.length - 1] && f.to >= span[0]);
  const gap = span.some((d) => index.covered[d] !== true);
  if (failed || gap) return { cls: 'calendar_unknown', session: null, reached: null, reports };
  if (reports.some((x) => x.where === 'unclear')) return { cls: 'timing_unknown', session: null, reached: null, reports };
  return { cls: 'outside', session: null, reached: null, reports };
}
