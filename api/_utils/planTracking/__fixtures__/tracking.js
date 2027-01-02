// api/_utils/planTracking/__fixtures__/tracking.js
//
// TEST SUPPORT for the tracked numbers of a followed plan: made-up prices, a plan as the model reads it, and cases in the
// stored case's own shape (setupScan/case.js caseOf, its fill check and its ending), typed here by hand because no file
// outside the scan's own users may load its builders. Never imported by a production path.
//
// THE DAYS ARE JANUARY TO MARCH 2027 on the calendar of record: New York is five hours behind UTC for all of them until
// 14 March. Martin Luther King Day (18 Jan) and Presidents' Day (15 Feb) are closed.

import { etWallClockToMs } from '../../../../src/utils/marketCalendar.js';
import { sessionsBetween } from '../calendar.js';

/** A New York wall-clock time as a moment, and as an ISO time. */
export const et = (day, hour, minute = 0) => etWallClockToMs(day, hour, minute);
export const iso = (day, hour, minute = 0) => new Date(et(day, hour, minute)).toISOString();

/** The market days of the fixture, oldest first, and the one `n` after a day. */
export const DAYS = Object.freeze(sessionsBetween('2027-01-04', '2027-05-28'));
export const after = (day, n = 1) => {
  const at = DAYS.indexOf(day);
  if (at < 0 || at + n >= DAYS.length) throw new Error(`fixture: ${day} + ${n} is not a market day of the fixture`);
  return DAYS[at + n];
};
export const between = (from, to) => DAYS.filter((d) => d >= from && d <= to);

export const FUND = Object.freeze({ fund: 'XLK', listVersion: 'sector-funds/1' });

/** A plan as the model reads it: followed on Monday 4 Jan 2027 at ten in New York, so its first open is Tuesday's. */
export const planOf = (over = {}) => ({
  symbol: 'NVDA',
  followedAt: iso('2027-01-04', 10),
  archetype: 'momentum_chaser',
  setup: null,
  ended: null,
  atFollow: { family: 'tf1', sectorFund: FUND, until: { day: '2027-01-15', from: 'wrong_if_date' } },
  ...over,
});

/** day → `{ open, close }` for every market day from `from` to `to`: `flat` for both, but for the days named as `[open, close]`. */
export const pricesOf = (from, to, flat, named = {}) => Object.fromEntries(between(from, to)
  .map((d) => [d, named[d] === undefined ? { open: flat, close: flat } : { open: named[d][0], close: named[d][1] }]));

/**
 * A stored case found on `signal`: it counts, it was followed (its fill check passed), and it has no ending yet. Its days
 * are its schedule's: the entry is the next market day, the due day ten market days after the entry, the sale the day after.
 */
export function kaseOf(signal, over = {}) {
  const entry = after(signal);
  const due = after(entry, 10);
  const sale = after(due);
  return {
    id: `${signal}_NVDA_tf1`,
    symbol: 'NVDA',
    signalSession: signal,
    entrySession: entry,
    dueSession: due,
    saleSessionIfDue: sale,
    scan: { family: 'tf1', gate: 'tf-setup-v1', levels: 'levels-v1' },
    levels: { stop: 95, target: 112, close: 100 },
    independence: { counts: true, eligible: true, first: null, through: sale },
    followed: true,
    notFollowedWhy: null,
    fillCheck: { session: entry, price: 100, source: 'daily_open', failed: [], why: null, tie: null, result: 'passed' },
    ending: null,
    ...over,
  };
}

/** A case still waiting for its fill check. */
export const waiting = (signal, over = {}) => kaseOf(signal, { followed: null, fillCheck: null, ...over });
/** A case whose fill check did not pass, with the parts that failed. */
export const failedFill = (signal, failed, over = {}) => kaseOf(signal, { followed: false, notFollowedWhy: 'fill_check', fillCheck: { session: after(signal), price: 94, source: 'daily_open', failed, why: null, tie: null, result: 'failed' }, ...over });
/** A case whose price at the open could not be judged. */
export const notJudged = (signal, why, over = {}) => kaseOf(signal, { followed: false, notFollowedWhy: 'fill_check_not_judged', fillCheck: { session: after(signal), price: null, source: null, failed: [], why, tie: null, result: 'not_judged' }, ...over });
/** A case that was never followed: it failed on its own night. */
export const neverFollowed = (signal, why, over = {}) => kaseOf(signal, { followed: false, notFollowedWhy: why, fillCheck: null, independence: { counts: false, eligible: false, first: null, through: null }, ...over });
/** A case an earlier one still covers. */
export const covered = (signal, by, over = {}) => kaseOf(signal, { independence: { counts: false, eligible: true, first: by, through: '2027-03-01' }, ...over });

/** The stored ending of a stop: the close strictly under the stop, and the sale on the next market day. */
export const stopEnding = (closeDay) => ({ kind: 'stop', session: closeDay, holdSessions: 2, stopCloseOn: closeDay, why: null, sale: { at: 'stop_sale', session: after(closeDay), price: 96, source: 'daily_open' }, dueClose: null });
/** The stored ending of the tenth session: the due day, and the settlement sale on the day after. */
export const tenEnding = (kase) => ({ kind: 'time_limit', session: kase.dueSession, holdSessions: 10, stopCloseOn: null, why: null, sale: { at: 'settlement_sale', session: kase.saleSessionIfDue, price: 101, source: 'daily_open' }, dueClose: { at: 'due_close', session: kase.dueSession } });
/** The stored ending of a case the scan could not follow across a day. */
export const brokenEnding = (on, why = 'split') => ({ kind: 'broken', session: on, holdSessions: 1, stopCloseOn: null, why, sale: null, dueClose: null });

/** A signal night's stored record: finished at `hour` in New York on the morning of the entry (three by default). */
export const finishedNight = (signal, hour = 3, minute = 0) => ({ [signal]: { family: 'tf1', night: signal, status: 'finished', at: iso(after(signal), hour, minute) } });
