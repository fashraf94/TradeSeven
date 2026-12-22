// api/_utils/sharedResearch/formSchedule.js
//
// The research form, slice A (beta task 1.2) — THE NEXT CHECK DATE, pure. "Arithmetic decides, language describes":
// code sets the date; the model writes only what will be checked on it (prompt §1 rule 6, §2.1).
//
//   - The date is the earlier of (a) the next earnings date of the chosen stock or of a peer, and (b) the first-check
//     interval (FORM_FIRST_CHECK_SESSIONS market sessions) counted from today. A tie reads as `earnings`.
//   - Every earnings date of the stock or a peer within the next FORM_EARNINGS_LOOKAHEAD_SESSIONS sessions is stored,
//     for the later monitor; the review interval (FORM_REVIEW_SESSIONS) is stored and nothing is scheduled with it.
//   - Sessions are counted on the calendar of record (src/utils/marketCalendar.js getSessionForDate); a walk that
//     leaves its maintained years gives no date, and the field says so in plain words.
//   - No earnings read (a failed read, or no key): the first-check rule, and the form stores that the read failed
//     (ruling R4: "a stock with no date in the snapshot gets the five-session first check").
// No clock, no network, no store.

import { getSessionForDate } from '../../../src/utils/marketCalendar.js';
import { FORM_FIRST_CHECK_SESSIONS, FORM_REVIEW_SESSIONS, FORM_EARNINGS_LOOKAHEAD_SESSIONS } from '../../../src/constants/sharedResearch.js';

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;
const nextDay = (d) => new Date(Date.parse(`${d}T12:00:00.000Z`) + DAY_MS).toISOString().slice(0, 10);

/**
 * The `n`th market session strictly after `etDate` (YYYY-MM-DD, ET), on the calendar of record; null for a bad input or
 * when the walk leaves the calendar's maintained years.
 */
export function sessionAfter(etDate, n) {
  if (typeof etDate !== 'string' || !ISO_DAY.test(etDate) || !Number.isSafeInteger(n) || n < 1) return null;
  let d = etDate;
  let count = 0;
  for (let i = 0; i < n * 7 + 14; i += 1) {
    d = nextDay(d);
    const s = getSessionForDate(d);
    if (s === null) return null;
    if (s.isTradingDay) {
      count += 1;
      if (count === n) return d;
    }
  }
  return null;
}

/**
 * Every report date of `symbols` after `todayEt` and on or before `lookahead` (YYYY-MM-DD), once per symbol and date,
 * by date and then symbol. `earnings`: readEarningsDates's answer; a read that failed gives none. The form's own loop
 * (nextCheckOf), shared with the plan wakes' next check after a check (beta task 3.1, the founder's ruling R-8 under R-4's
 * first condition: the form's answers stay the same). No clock, no network, no store.
 * @returns {{ symbol: string, date: string }[]}
 */
export function earningsWithinOf({ todayEt, lookahead, symbols, earnings }) {
  const within = [];
  if (earnings?.ok !== true) return within;
  const seen = new Set();
  for (const symbol of [...new Set((Array.isArray(symbols) ? symbols : []).filter((s) => typeof s === 'string'))]) {
    const dates = Array.isArray(earnings.dates?.[symbol]) ? earnings.dates[symbol] : [];
    for (const date of dates) {
      if (typeof date !== 'string' || !ISO_DAY.test(date) || date <= todayEt || date > lookahead || seen.has(`${symbol}|${date}`)) continue;
      seen.add(`${symbol}|${date}`);
      within.push({ symbol, date });
    }
  }
  within.sort((a, b) => a.date.localeCompare(b.date) || a.symbol.localeCompare(b.symbol));
  return within;
}

/**
 * The next check (prompt §2.1). `symbols`: the chosen stock first, then the peers kept. `earnings`: the reader's answer,
 * `{ ok: true, dates: { [symbol]: ['YYYY-MM-DD', …] } }`, or anything else for a read that failed.
 * @returns {{ date: string|null, rule: 'earnings'|'first_check'|null, earningsSymbol: string|null,
 *   firstCheckSessions: number, reviewSessions: number, earningsWithin15: { symbol: string, date: string }[],
 *   earningsRead: 'ok'|'failed', reason: string|null }}
 */
export function nextCheckOf({ todayEt, symbols, earnings }) {
  const base = {
    firstCheckSessions: FORM_FIRST_CHECK_SESSIONS, reviewSessions: FORM_REVIEW_SESSIONS, earningsRead: earnings?.ok === true ? 'ok' : 'failed',
  };
  const firstCheck = sessionAfter(todayEt, FORM_FIRST_CHECK_SESSIONS);
  if (firstCheck === null) {
    return { ...base, date: null, rule: null, earningsSymbol: null, earningsWithin15: [], reason: 'The market calendar does not cover the next sessions, so no check date could be set.' };
  }
  const lookahead = sessionAfter(todayEt, FORM_EARNINGS_LOOKAHEAD_SESSIONS) ?? firstCheck;
  const within = earningsWithinOf({ todayEt, lookahead, symbols, earnings });
  const next = within[0] ?? null;
  if (next && next.date <= firstCheck) return { ...base, date: next.date, rule: 'earnings', earningsSymbol: next.symbol, earningsWithin15: within, reason: null };
  return { ...base, date: firstCheck, rule: 'first_check', earningsSymbol: null, earningsWithin15: within, reason: null };
}

/** A `price` wrong-if's level (ruling R6): the close moved by the percent, in the direction; to the cent. Null for no close. */
export function priceLevelOf({ close, percent, direction }) {
  if (!Number.isFinite(close) || close <= 0 || !Number.isFinite(percent)) return null;
  const factor = direction === 'rises' ? 1 + percent / 100 : direction === 'falls' ? 1 - percent / 100 : null;
  return factor === null ? null : Math.round(close * factor * 100) / 100;
}
