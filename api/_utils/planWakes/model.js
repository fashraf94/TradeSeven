// api/_utils/planWakes/model.js
//
// WHAT WAKES RESEARCH (beta task 3.1, session 1; the founder's rulings R-1 to R-14 of 21 Dec 2026): the names, the
// codes and the ids of a plan's wakes, and the sessions they are counted in. Pure: no clock, no store, no network. A
// wake is internal: nothing here is a line a player reads.
//
// A WAKE is one document per reason key (ruling R-10), its id derived from the plan, the reason and the reason's key,
// never minted (rule 8):
//   check_date     key { date }              the plan's check date is reached
//   earnings_own   key { symbol, date }      the chosen stock reports (the symbol and the report date, R-4's third
//   earnings_peer  key { symbol, date }      a counted peer reports    condition: the key stays these two)
//   request        key { requestId, session } the player asked ("check now"); the session too, so an id sent again
//                                            on another session is a new request, never an old wake
//   unusual_move   key { symbol, date }      the chosen stock made an unusual move on the night (rule version 2: the
//                                            stock and the night; moves.js decides it from the stored fact)
//   not_judged     key { code }              a plan the job cannot judge, written once (ruling R-10's addition)
// Its states: `scheduled` (an earnings heads-up, free), `open` (a paid check is due: task 3.2 answers it), `closed` (by
// task 3.2), `withdrawn` (with a trace), and `not_judged` (never opened, never paid). A plan's wake on a night is all its
// open documents together: one check answers them all (R-10).

import { createHash } from 'node:crypto';
import { getSessionForDate, getPreviousSessionDate } from '../../../src/utils/marketCalendar.js';
import { sessionAfter } from '../sharedResearch/formSchedule.js';
import { etDateOf } from '../sharedResearch/session.js';

/**
 * The rules' version, on every decision and every document they write, so a later change never rewrites an old night.
 *   plan-wake/1   beta task 3.1: the check date, earnings, the player's request
 *   plan-wake/2   the price-move wake (the founder's rulings of 22 Dec 2026 and the go of 23 Dec): the reason
 *                 `unusual_move`, behind its own switch (PLAN_WAKE_MOVES_ENABLED). With that switch off every night is
 *                 decided exactly as version 1 decided it; only this stamp differs. A version 1 wake stays readable: an
 *                 id never holds the version, and no stored wake is rewritten for it.
 */
export const PLAN_WAKE_RULE_VERSION = 'plan-wake/2';
export const PLAN_WAKE_SCHEMA_ID = 'fantasytrades.planWake/1';

/** The three stores (ruling R-10), each server-only: firestore.rules denies every client, the owner included. */
export const IDEA_WAKES_COLLECTION = 'ideaWakes';
export const IDEA_WAKE_NIGHTS_COLLECTION = 'ideaWakeNights';
export const IDEA_CHECK_REQUESTS_COLLECTION = 'ideaCheckRequests';

/** The reasons a plan wakes, by code. */
export const WAKE_REASONS = Object.freeze(['check_date', 'earnings_own', 'earnings_peer', 'request', 'unusual_move']);
/** Reasons kept by name and refused: none since rule version 2 lifted `unusual_move` (ruling R-12 reserved it in version 1). */
export const RESERVED_WAKE_REASONS = Object.freeze([]);
export const EARNINGS_REASONS = Object.freeze(['earnings_own', 'earnings_peer']);
/** The documents' reason for a plan the job cannot judge (its key is the code). */
export const NOT_JUDGED_REASON = 'not_judged';
export const WAKE_STATES = Object.freeze(['scheduled', 'open', 'closed', 'withdrawn', 'not_judged']);

/**
 * Why a plan the job cannot judge is not judged (rule 7: listed with its reason, never skipped in silence): R-10's four,
 * and a plan whose status is neither of the plan model's two (`following`, `ended`), never guessed to be either.
 */
export const NOT_JUDGED_CODES = Object.freeze(['check_date_unreadable', 'check_date_outside_calendar', 'check_date_not_moved', 'peers_unreadable', 'plan_status_unreadable']);
/** Why a plan is not woken tonight and nothing is written for it. */
export const NOT_WOKEN_CODES = Object.freeze(['not_due', 'not_admitted']);
/**
 * Why a wake is withdrawn: its trace. A heads-up whose date moved or vanished (`date_moved`, `date_gone`), whose peer
 * is left out (`peer_left_out`), whose report a check since answered (`checked_since`), past the read's window
 * (`past_catch_up`), of a plan that ended (`plan_ended`); and a heads-up R-4 refuses on its night
 * (`earnings_already_checked`, `earnings_rewake_spent`).
 */
export const WITHDRAWN_CODES = Object.freeze(['date_moved', 'date_gone', 'peer_left_out', 'checked_since', 'past_catch_up', 'plan_ended', 'earnings_already_checked', 'earnings_rewake_spent']);
/**
 * Why a night is refused (rule 7: a night the calendar does not cover is refused with its reason); and a night handed
 * no readable peer map (`peer_map_unreadable`): its map peers cannot be judged, so nothing is decided.
 */
export const NIGHT_REFUSAL_CODES = Object.freeze(['night_unreadable', 'calendar_missing', 'night_not_a_session', 'peer_map_unreadable']);

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
export const isIsoDay = (s) => typeof s === 'string' && ISO_DAY.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00.000Z`))
  && new Date(Date.parse(`${s}T12:00:00.000Z`)).toISOString().slice(0, 10) === s;
const sha256Hex = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

/** The reason's key as the id hashes it, in a fixed order; null for a key that does not fit its reason. */
function keyPartsOf(reason, key) {
  if (!key || typeof key !== 'object' || Array.isArray(key)) return null;
  if (reason === 'check_date') return isIsoDay(key.date) && Object.keys(key).length === 1 ? [key.date] : null;
  if (EARNINGS_REASONS.includes(reason)) return hasText(key.symbol) && isIsoDay(key.date) && Object.keys(key).length === 2 ? [key.symbol, key.date] : null;
  // the stock and the night of its move: one wake a plan a night, whatever run made it
  if (reason === 'unusual_move') return hasText(key.symbol) && isIsoDay(key.date) && Object.keys(key).length === 2 ? [key.symbol, key.date] : null;
  if (reason === 'request') return hasText(key.requestId) && isIsoDay(key.session) && Object.keys(key).length === 2 ? [key.requestId, key.session] : null;
  if (reason === NOT_JUDGED_REASON) return NOT_JUDGED_CODES.includes(key.code) && Object.keys(key).length === 1 ? [key.code] : null;
  return null;
}

/**
 * The wake's id (rule 8): a SHA-256 of the schema, the plan, the reason and the reason's key, the way the event record
 * derives an entry's id (ideaEvents/model.js eventIdOf). The rule version is not in it: a later rule never makes a
 * second wake for one key. It throws for a reserved reason (R-12) and for a key that does not fit its reason.
 */
export function wakeIdOf({ planId, reason, key }) {
  if (RESERVED_WAKE_REASONS.includes(reason)) throw new TypeError(`wakeIdOf: the reason ${reason} is reserved and refused`);
  if (!hasText(planId)) throw new TypeError('wakeIdOf needs the plan\'s id');
  const parts = keyPartsOf(reason, key);
  if (!parts) throw new TypeError(`wakeIdOf: the key does not fit the reason ${String(reason)}`);
  return sha256Hex(JSON.stringify([PLAN_WAKE_SCHEMA_ID, planId, reason, ...parts]));
}

// ── the sessions, on the calendar of record (src/utils/marketCalendar.js, through formSchedule.js sessionAfter) ──────

/** Is `date` a market session? false for a closed day, null for a day the calendar does not hold. */
export function isSessionDay(date) {
  const s = isIsoDay(date) ? getSessionForDate(date) : null;
  return s ? s.isTradingDay === true : null;
}

/**
 * The session a date falls due on: the date itself when it is a session, else the next session (a date on a closed
 * day is due on the next session's night). Null for a date the calendar does not hold.
 */
export function dueSessionOf(date) {
  const open = isSessionDay(date);
  if (open === null) return null;
  return open ? date : sessionAfter(date, 1);
}

/** The `n`th session strictly before `date` (getPreviousSessionDate, n times); null when the walk leaves the calendar. */
export function sessionBefore(date, n) {
  if (!isIsoDay(date) || !Number.isSafeInteger(n) || n < 1) return null;
  let d = date;
  for (let i = 0; i < n; i += 1) {
    d = getPreviousSessionDate(d);
    if (d === null) return null;
  }
  return d;
}

/** The furthest of the next `n` sessions the calendar holds (n, or fewer near its end), and how many that is. */
export function sessionAheadOf(date, n) {
  for (let k = n; k >= 1; k -= 1) {
    const d = sessionAfter(date, k);
    if (d !== null) return { date: d, sessions: k };
  }
  return { date: null, sessions: 0 };
}

/** Why a night cannot be decided, or null when it can: it must be a session the calendar holds. */
export function nightRefusalOf(night) {
  if (!isIsoDay(night)) return 'night_unreadable';
  const s = getSessionForDate(night);
  if (s === null) return 'calendar_missing';
  if (s.isTradingDay !== true) return 'night_not_a_session';
  return null;
}

/**
 * How far behind the clock a session's close must be for its night to be decided: 8 hours (midnight in New York after a
 * full session, 9 PM after a half day). A run started by hand sooner would close the night before its reports after the
 * close are on the vendor's calendar. The scheduled runs come 14 hours or more after the close.
 */
export const NIGHT_FINAL_AFTER_MS = 8 * 3_600_000;
/** The job's schedule (vercel.json, `45 11,12 * * 2-6`), UTC: the minute, the hours, the days of the week. */
export const RUN_SCHEDULE = Object.freeze({ minute: 45, hours: Object.freeze([11, 12]), days: Object.freeze([2, 3, 4, 5, 6]) });

/**
 * The night a run at `nowMs` decides: the latest session whose close is at least NIGHT_FINAL_AFTER_MS behind the clock
 * (R-5: a missed night is not written later, so this is the only night a run ever decides). `{ ok: true, night }`, or
 * `{ ok: false, code }` for a time that is not one, or one the calendar does not hold (rule 7).
 */
export function latestNightOf(nowMs) {
  if (!Number.isFinite(nowMs)) return { ok: false, code: 'night_unreadable' };
  let d = etDateOf(new Date(nowMs).toISOString());
  if (d === null || getSessionForDate(d) === null) return { ok: false, code: 'calendar_missing' };
  for (; d !== null; d = getPreviousSessionDate(d)) {
    const s = getSessionForDate(d);
    if (s?.isTradingDay === true && s.closeMs + NIGHT_FINAL_AFTER_MS <= nowMs) return { ok: true, night: d };
  }
  return { ok: false, code: 'calendar_missing' };
}

/**
 * Will a scheduled run after `nowMs` still decide this night? Two runs a morning decide the session before, and a night
 * before a holiday has a second morning: the runs of Friday 25 and Saturday 26 Dec 2026 both decide Thursday the 24th.
 */
export function runLeftFor(night, nowMs) {
  if (!Number.isFinite(nowMs)) return false;
  const DAY = 86_400_000;
  const today = Math.floor(nowMs / DAY);
  for (let day = today; day <= today + 7; day += 1) {
    if (!RUN_SCHEDULE.days.includes(new Date(day * DAY).getUTCDay())) continue;
    for (const hour of RUN_SCHEDULE.hours) {
      const at = day * DAY + hour * 3_600_000 + RUN_SCHEDULE.minute * 60_000;
      if (at <= nowMs) continue;
      const next = latestNightOf(at);
      return next.ok && next.night === night;
    }
  }
  return false;
}

/** The night's close as an exact time (ISO): 4 PM ET, or 1 PM ET on a half day. For task 3.2's `check_ran` entry (R-14). */
export function nightCloseIsoOf(night) {
  const s = isIsoDay(night) ? getSessionForDate(night) : null;
  return s?.isTradingDay === true && Number.isFinite(s.closeMs) ? new Date(s.closeMs).toISOString() : null;
}
