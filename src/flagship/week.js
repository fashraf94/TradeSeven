// src/flagship/week.js
//
// THE WEEK: its trading days, a team's points on a day, and how a group's week
// ends.

import { getSessionForDate } from '../utils/marketCalendar.js';
import { playDay } from './plan.js';
import { CHECK } from './rules.js';

const DAY = 86_400_000;

/**
 * The trading days of a week, from the app's own market calendar. The first and
 * the last one carry the moment of the plan check; the others null. Lineups
 * lock at openMs. Null when `monday` is not a Monday, or the calendar does not
 * cover the week yet: never guess a session.
 *
 * @param {string} monday  YYYY-MM-DD, Eastern
 * @returns {Array<{ date, openMs, closeMs, checkMs }>|null}
 */
export function weekSessions(monday) {
  const first = Date.parse(`${monday}T12:00:00Z`);
  if (!Number.isFinite(first) || new Date(first).getUTCDay() !== 1) return null;
  const week = [0, 1, 2, 3, 4].map((k) => getSessionForDate(new Date(first + k * DAY).toISOString().slice(0, 10)));
  if (week.some((s) => !s)) return null;
  const open = week.filter((s) => s.isTradingDay);
  return open.map((s, k) => ({
    date: s.etDate, openMs: s.openMs, closeMs: s.closeMs,
    checkMs: k === 0 || k === open.length - 1 ? s.closeMs - CHECK.beforeCloseMs : null,
  }));
}

/**
 * A team's day: every stock played by its plan, and the sum.
 * @param {Array} seven          the seven days as playDay takes them, in lineup order
 * @param {Object|null} [call]   what was decided at the check (settleCheck)
 */
export function teamDay(seven, call = null) {
  const stocks = seven.map((day) => playDay({ ...day, call: call?.symbol === day.symbol ? call : null }));
  return { points: stocks.reduce((sum, s) => sum + s.points, 0), stocks };
}

/**
 * How a group's week stands: each team's points over the days that are in, and
 * who has the most. Two teams can share it. This is what backing pays on: one
 * number a team, and the set of winners.
 *
 * @param {Object} o
 * @param {string[]} o.teams
 * @param {Array<Object<string, number>>} o.days  each closed day's points by team
 * @param {number} o.sessions                     how many trading days the week has
 */
export function groupWeek({ teams, days, sessions }) {
  const points = Object.fromEntries(teams.map((t) => [t, days.reduce((sum, day) => sum + (day[t] ?? 0), 0)]));
  const best = Math.max(...Object.values(points));
  return { points, daysIn: days.length, final: days.length === sessions, winners: days.length ? teams.filter((t) => points[t] === best) : [] };
}
