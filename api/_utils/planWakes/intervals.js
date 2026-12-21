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

import { sessionAfter, earningsWithinOf } from '../sharedResearch/formSchedule.js';
import { PLAN_WAKE_RULE_VERSION, isIsoDay } from './model.js';

/** Sessions between checks, by the plan's option (R-8). `follow` is the only option a plan has today. */
export const CHECK_INTERVAL_SESSIONS = Object.freeze({ follow: 5, hold: 5, trade: 5 });
/** Sessions to the next check while the plan's `health.state` is `strained` (R-8): the next completed session. */
export const STRAINED_INTERVAL_SESSIONS = 1;

/** The interval for an option and a health state; null for an option the table does not hold. */
export function intervalSessionsOf({ option, healthState }) {
  if (typeof option !== 'string' || !Object.hasOwn(CHECK_INTERVAL_SESSIONS, option)) return null;
  return healthState === 'strained' ? STRAINED_INTERVAL_SESSIONS : CHECK_INTERVAL_SESSIONS[option];
}

/**
 * The next check after a check on `night` (the session the check answered): the earlier of the next report date of the
 * stock or a counted peer after the night, and the interval for the plan's option and health. A tie reads as earnings
 * (as on the form, formSchedule.js nextCheckOf). `symbols`: the stock first, then the counted peers (peers.js).
 * `earnings`: readEarningsDates's answer; a read that failed gives the interval, and says so.
 * @returns {{ ok: true, date: string|null, rule: 'earnings'|'interval'|null, earningsSymbol: string|null,
 *   intervalSessions: number, earningsRead: 'ok'|'failed', reason: string|null, ruleVersion: string }
 *   | { ok: false, code: 'option_unknown'|'night_unreadable', ruleVersion: string }}
 */
export function nextCheckAfterCheck({ night, option, healthState, symbols, earnings }) {
  if (!isIsoDay(night)) return { ok: false, code: 'night_unreadable', ruleVersion: PLAN_WAKE_RULE_VERSION };
  const intervalSessions = intervalSessionsOf({ option, healthState });
  if (intervalSessions === null) return { ok: false, code: 'option_unknown', ruleVersion: PLAN_WAKE_RULE_VERSION };
  const earningsRead = earnings?.ok === true ? 'ok' : 'failed';
  const base = { ok: true, intervalSessions, earningsRead, ruleVersion: PLAN_WAKE_RULE_VERSION };
  const intervalDate = sessionAfter(night, intervalSessions);
  if (intervalDate === null) return { ...base, date: null, rule: null, earningsSymbol: null, reason: 'calendar_short' };
  const next = earningsWithinOf({ todayEt: night, lookahead: intervalDate, symbols, earnings })[0] ?? null;
  if (next) return { ...base, date: next.date, rule: 'earnings', earningsSymbol: next.symbol, reason: null };
  return { ...base, date: intervalDate, rule: 'interval', earningsSymbol: null, reason: null };
}
