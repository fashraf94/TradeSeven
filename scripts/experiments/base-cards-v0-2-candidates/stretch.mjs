// scripts/experiments/base-cards-v0-2-candidates/stretch.mjs
//
// Two v0.2 candidates for the base cards, tested on an earlier stretch (experiment prompt of 5 Dec 2026) — THE NIGHTS
// AND THE DATA EDGE (prompt §3). PURE: the calendar of record only.
//
// THE STRETCH, AS RULED. The prompt asks for the 119 consecutive sessions ending at the last signal night whose
// settlement-sale session falls before 15 June 2026, worked out from the book's calendar. The calendar of record
// (api/_utils/marketSchedule.js getSessionForDate; MAINTAINED_HOLIDAY_YEARS = [2026, 2027]) names no session before
// 2 Jan 2026, so it names 100 such sessions, not 119. The other 19 would fall in December 2025, where stage 1
// (setup-frequency/storeReplay.mjs replayOne reads the session's close time), the 10:00 price (prices.mjs
// windowBarStart) and sessionAfter cannot run. The founder ruled on 5 Dec 2026: every night the calendar can name,
// ending at that last night. The code computes it: the bound and the cap of 119 are the only constants.
//
// THE LAST NIGHT. Its entry session is the next session (session 1); its due session is session 11 (the replay's
// follow.mjs holdingSessions, from the book's sessionAfter and slotSessions); its settlement sale fills on the session
// after the due one (windows.js ideaSchedule, Amendment E17). Every sale a trade can make falls on or before that
// session: a stop sale on or before the due session (the follower's stop walk ends before the due session), the
// settlement sale on the one after it. So no trade's window touches the bound.
//
// THE DATA EDGE is the last session before the bound (12 June 2026). The daily bars are asked only up to it, every
// series is cut at it before anything reads it, and the follower is handed it as its L: nothing dated on or after the
// bound is read anywhere.

import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { sessionAfter, nextSessionDate } from '../../../api/_utils/practiceField/windows.js';
import { barStartMs } from '../../../api/_utils/filmTape/bars.js';
import { holdingSessions, DEADLINE_SESSIONS } from '../base-cards-ten-session-replay/follow.mjs';
import { MIN_COMPLETED_BARS } from '../../../api/_utils/setupEvaluator/thresholds.js';

/** The replay's first night: no trade of this stretch may touch it or anything later (prompt §3). */
export const BOUND = '2026-06-15';
/** The prompt's count of nights; the calendar's reach may shorten it (the founder's ruling of 5 Dec 2026). */
export const MAX_NIGHTS = 119;
/** The daily range starts this many calendar days before the first night (the first measurement's run.mjs LOOKBACK_DAYS). */
export const LOOKBACK_DAYS = 160;
/** The daily probe: at least this many sessions dated before the first night (prompt §3). */
export const PROBE_SESSIONS_BEFORE = 60;

const prevOf = (d) => getSessionForDate(d)?.previousEtDate ?? null;

/** The settlement-sale (liquidation) session of a night's trade: the session after the due session. Null off the calendar. */
export function liquidationOf(night) {
  const entry = sessionAfter(night, 1);
  if (!entry) return null;
  const sessions = holdingSessions(entry);
  return sessions ? sessionAfter(sessions[DEADLINE_SESSIONS], 1) : null;
}

/** The last session before the bound. */
export function dataEdgeOf(bound = BOUND) {
  const edge = prevOf(bound);
  if (!edge) throw new Error(`the calendar cannot name the session before ${bound}`);
  return edge;
}

/**
 * The stretch (prompt §3, as ruled): the last night whose liquidation falls before the bound, and up to `max`
 * consecutive sessions ending at it, as many as the calendar of record can name. Oldest first.
 */
export function stretchOf({ bound = BOUND, max = MAX_NIGHTS } = {}) {
  const edge = dataEdgeOf(bound);
  let last = edge;
  while (true) {
    const liq = liquidationOf(last);
    if (liq !== null && liq < bound) break;
    last = prevOf(last);
    if (!last) throw new Error('the calendar runs out before a night whose settlement sale falls before the bound');
  }
  const nights = [last];
  while (nights.length < max) {
    const p = prevOf(nights[nights.length - 1]);
    if (!p || !getSessionForDate(p)) break;
    nights.push(p);
  }
  nights.reverse();
  const nextNight = sessionAfter(last, 1);
  return {
    bound, edge, lastNight: last, lastLiquidation: liquidationOf(last), nextNight, nextNightLiquidation: liquidationOf(nextNight),
    nights, first: nights[0], named: nights.length, shortBy: max - nights.length,
  };
}

/** night → its next session (the entry session of its trades). */
export function nextOf(nights) {
  return Object.fromEntries(nights.map((n) => [n, sessionAfter(n, 1)]));
}

/** The daily range's first date: LOOKBACK_DAYS calendar days before the first night (the first measurement's rule). */
export function dailyFromOf(firstNight) {
  return new Date(Date.parse(`${firstNight}T12:00:00Z`) - LOOKBACK_DAYS * 86_400_000).toISOString().slice(0, 10);
}

/** The Eastern calendar date of an instant. */
export function etDateOfMs(ms) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** A daily payload's rows dated on or before the edge, as fresh objects (order kept). */
export function cutDaily(payload, edge) {
  return (Array.isArray(payload) ? payload : []).filter((r) => typeof r?.date === 'string' && r.date <= edge).map((r) => ({ ...r }));
}

/** 5-minute bars whose start falls on an Eastern date on or before the edge, as fresh objects (order kept). */
export function cutCandles(candles, edge) {
  if (!Array.isArray(candles)) return null;
  return candles.filter((b) => { const ms = barStartMs(b?.datetime); return Number.isFinite(ms) && etDateOfMs(ms) <= edge; }).map((b) => ({ ...b }));
}

/** The number of rows in a daily payload dated before `night` (each row is a session). */
export function sessionsBefore(payload, night) {
  return (Array.isArray(payload) ? payload : []).filter((r) => typeof r?.date === 'string' && r.date < night).length;
}

/**
 * The results calendar's request windows (prompt §4): consecutive windows of `days` calendar days from the first night
 * through the edge, each { label, from, to }. Every report that can fall inside a trade's hold is dated between its
 * night and its exit, so this covers them all.
 */
export function calendarWindows(firstNight, edge, days = 7) {
  const out = [];
  let from = firstNight;
  while (from <= edge) {
    const toMs = Date.parse(`${from}T12:00:00Z`) + (days - 1) * 86_400_000;
    const to = new Date(toMs).toISOString().slice(0, 10);
    out.push({ label: `w${String(out.length + 1).padStart(2, '0')}-${from}`, from, to: to < edge ? to : edge });
    from = new Date(toMs + 86_400_000).toISOString().slice(0, 10);
  }
  return out;
}

/** The trading sessions from `a` to `b`, both included, on the calendar of record. */
export function sessionsFromTo(a, b) {
  const out = [];
  let d = getSessionForDate(a)?.isTradingDay ? a : nextSessionDate(a);
  while (d && d <= b) { out.push(d); d = nextSessionDate(d); }
  return out;
}

// ── The 2025 lookback (a data check; review V2R-2) ───────────────────────────────────────────────────────────────────
// The calendar of record names no 2025 session, so the evaluator's adjacency check is off for any pair of rows that
// touches 2025 (dailyBarsAdapter.js, "Adjacency inside the maintained years"): a series that lacks a 2025 session's row
// is read without a refusal, and its window then reaches one row further back. Nothing here changes stage 1 or any
// trade; it finds those holes so the report can count the trades they touch. SPY is checked against plain weekdays (its
// own holes should be the 2025 exchange holidays in range), every other series against SPY's 2025 dates from its own
// first row on.

const addDay = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const isWeekday = (d) => { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); return w !== 0 && w !== 6; };

/** { spyDates, spyMissingWeekdays, bySymbol: { symbol: [SPY dates it lacks] } } over the rows dated up to `until`. */
export function lookbackGaps(payloads, { spy = 'SPY', until = '2025-12-31' } = {}) {
  const datesOf = (s) => (Array.isArray(payloads[s]) ? payloads[s] : []).map((r) => r?.date).filter((d) => typeof d === 'string' && d <= until).sort();
  const spyDates = datesOf(spy);
  const spySet = new Set(spyDates);
  const spyMissingWeekdays = [];
  if (spyDates.length) for (let d = spyDates[0]; d <= until; d = addDay(d)) if (isWeekday(d) && !spySet.has(d)) spyMissingWeekdays.push(d);
  const bySymbol = {};
  for (const s of Object.keys(payloads).sort()) {
    if (s === spy) continue;
    const own = datesOf(s);
    if (own.length === 0) continue;
    const have = new Set(own);
    const missing = spyDates.filter((d) => d >= own[0] && !have.has(d));
    if (missing.length) bySymbol[s] = missing;
  }
  return { spyDates, spyMissingWeekdays, bySymbol };
}

/**
 * Whether the evaluator's window for `night` (its MIN_COMPLETED_BARS sessions ending at the night, counted in SPY's
 * sessions) holds a date the series lacks. `spySessions`: SPY's dates, sorted; `missing`: lookbackGaps' list.
 */
export function windowHasGap({ night, spySessions, missing, bars = MIN_COMPLETED_BARS }) {
  if (!Array.isArray(missing) || missing.length === 0) return false;
  const i = spySessions.indexOf(night);
  if (i < 0) throw new Error(`windowHasGap: ${night} is not one of SPY's sessions`);
  const start = spySessions[Math.max(0, i - (bars - 1))];
  return missing.some((d) => d >= start && d <= night);
}
