// api/_utils/planWakes/intervals.js
//
// HOW OFTEN A PLAN IS CHECKED, and THE NEXT CHECK AFTER A CHECK (beta task 3.1; the founder's ruling R-8 of 21 Dec 2026,
// after the founder's ruling of 11 Dec 2026, Astra's second memo, "Accept all of them"): every plan is reviewed each
// five sessions, whatever its option, and a strained plan is checked at the next completed session. Pure. Nothing calls
// nextCheckAfterCheck in this task: task 3.2 calls it when it records a check's result.
//
// The table is this module's own. It does not import the form's FORM_REVIEW_SESSIONS (10) or FORM_FIRST_CHECK_SESSIONS
// (5): the form's stored `reviewSessions` (10) is no longer the rule. The rule version stamps every answer, so the table
// can change later without rewriting what an old night decided. How many strained checks may follow one another is
// task 3.2's question.
//
// Task 3.2 (the plan thread's ruling 8 of 22 Dec 2026) adds ONE input, `atNextSession`: a check that met a gap which
// can heal by the next market day asks for its next check there, whatever the plan's health. Only `true` asks; left
// out, every answer is exactly as before. How many checks in a row may ask is task 3.2's rule (planChecks/free.js).

import { sessionAfter, earningsWithinOf } from '../sharedResearch/formSchedule.js';
import { PLAN_WAKE_RULE_VERSION, isIsoDay } from './model.js';
import { earningsUnknownReasonOf } from './earnings.js';

/** Sessions between checks, by the plan's option (R-8). `follow` is the only option a plan has today. */
export const CHECK_INTERVAL_SESSIONS = Object.freeze({ follow: 5, hold: 5, trade: 5 });
/** Sessions to the next check while the plan's `health.state` is `strained` (R-8): the next completed session. */
export const STRAINED_INTERVAL_SESSIONS = 1;
/** Sessions to the next check when the check asks for the next market day (task 3.2, ruling 8). */
export const NEXT_SESSION_INTERVAL_SESSIONS = 1;

/** The interval for an option and a health state; null for an option the table does not hold. `atNextSession: true` asks for the next session. */
export function intervalSessionsOf({ option, healthState, atNextSession = false }) {
  if (typeof option !== 'string' || !Object.hasOwn(CHECK_INTERVAL_SESSIONS, option)) return null;
  if (atNextSession === true) return NEXT_SESSION_INTERVAL_SESSIONS;
  return healthState === 'strained' ? STRAINED_INTERVAL_SESSIONS : CHECK_INTERVAL_SESSIONS[option];
}

const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * The next check after a check on `night` (the session the check answered): the earlier of the next report date of the
 * stock or a counted peer after the night, and the interval for the plan's option and health. A tie reads as earnings
 * (as on the form, formSchedule.js nextCheckOf, whose loop earningsWithinOf this calls). `symbols`: the stock first,
 * then the counted peers: symbols, or peers.js's `counted` entries (`{ symbol, as }`). A list that is not one (not an
 * array, empty, or an entry with no symbol) is refused, `symbols_unreadable`: never read as "no report" (rule 7).
 * `earnings`: the night's answer per symbol, as the wake stores it
 * (earnings.js earningsBySymbolOf: `{ bySymbol: { [symbol]: { state: 'read', reports } | { state, reason } } }`).
 * Only a symbol READ gives a date: a symbol that failed, was not read, or is unknown (R-3's list, whatever the answer
 * says) is never "no report"; it is named in `notRead`, and `earningsRead` says `partial` (some read) or `failed` (none).
 * `atNextSession` (task 3.2): only `true` makes the interval one session; a report date is still read, and cannot be earlier.
 * @returns {{ ok: true, date: string|null, rule: 'earnings'|'interval'|null, earningsSymbol: string|null,
 *   intervalSessions: number, earningsRead: 'ok'|'partial'|'failed', notRead: object[], reason: string|null,
 *   ruleVersion: string } | { ok: false, code: 'option_unknown'|'night_unreadable'|'symbols_unreadable', ruleVersion: string }}
 */
export function nextCheckAfterCheck({ night, option, healthState, symbols, earnings, atNextSession = false }) {
  if (!isIsoDay(night)) return { ok: false, code: 'night_unreadable', ruleVersion: PLAN_WAKE_RULE_VERSION };
  const intervalSessions = intervalSessionsOf({ option, healthState, atNextSession });
  if (intervalSessions === null) return { ok: false, code: 'option_unknown', ruleVersion: PLAN_WAKE_RULE_VERSION };
  const entries = Array.isArray(symbols) ? symbols.map((s) => (hasText(s) ? s : isObject(s) && hasText(s.symbol) ? s.symbol : null)) : [];
  if (entries.length === 0 || entries.includes(null)) return { ok: false, code: 'symbols_unreadable', ruleVersion: PLAN_WAKE_RULE_VERSION };
  const answers = isObject(earnings?.bySymbol) ? earnings.bySymbol : {};
  const list = [...new Set(entries)];
  const dates = {};
  const notRead = [];
  for (const s of list) {
    const unknown = earningsUnknownReasonOf(s);
    const a = Object.hasOwn(answers, s) ? answers[s] : null;
    const readable = a?.state === 'read' && Array.isArray(a.reports) && a.reports.every((r) => isIsoDay(r?.date));
    if (unknown) notRead.push({ symbol: s, state: 'unknown', reason: unknown });
    else if (readable) dates[s] = a.reports.map((r) => r.date);
    else notRead.push({ symbol: s, state: a?.state === 'unknown' ? 'unknown' : 'failed', reason: a?.state === 'read' ? 'unreadable' : hasText(a?.reason) ? a.reason : 'not_read' });
  }
  const readSymbols = list.filter((s) => Object.hasOwn(dates, s));
  const earningsRead = notRead.length === 0 ? 'ok' : readSymbols.length > 0 ? 'partial' : 'failed';
  const base = { ok: true, intervalSessions, earningsRead, notRead, ruleVersion: PLAN_WAKE_RULE_VERSION };
  const intervalDate = sessionAfter(night, intervalSessions);
  if (intervalDate === null) return { ...base, date: null, rule: null, earningsSymbol: null, reason: 'calendar_short' };
  const next = earningsWithinOf({ todayEt: night, lookahead: intervalDate, symbols: readSymbols, earnings: { ok: true, dates } })[0] ?? null;
  if (next) return { ...base, date: next.date, rule: 'earnings', earningsSymbol: next.symbol, reason: null };
  return { ...base, date: intervalDate, rule: 'interval', earningsSymbol: null, reason: null };
}
