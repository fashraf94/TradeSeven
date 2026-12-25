// api/_utils/planUpdates/notes.js
//
// Monitoring in tabs, the server half, Part D — THE AGENT'S NOTES, one page a week, put together by code from what is
// already stored: the follow, the checks' nights and results, and what the player answered. Pure: no store, no clock, no
// model. NO SENTENCE IS SENT: codes, days and numbers, and the words are the screens'.
//
// A WEEK is Monday to Sunday, and its five market days are drawn. A check belongs to its night, so Friday's is Friday's
// although the job runs on Saturday. A follow or an answer has its own Eastern day, which can be a weekend's: it is then
// in that week's list and on no drawn day.
//
// NOT EVERY CHECK IS KNOWN HERE. A strained plan's quiet check stores no update, and neither does one that had nothing it
// could say; the plan keeps its last check alone. So a week is said to have had no check (`no_check`) only when that is
// certain, and a week's numbers say whether they are all of it (`every`):
//   - no check has run on the plan, or the week began after its last one; or
//   - every check is known. Each one raised the plan's revision by one (ideaPlans/model.js), and so did the player's own
//     Stop, so the revision says how many there can have been: as many known as that is all of them. Whatever else may
//     raise it one day only makes the count higher, which reads as "not all known".
// A check that is not known was a quiet one or one that could not read everything: any other has a line, and so an update.
//
// WHAT THE PLAYER DID is read for the newest few updates alone (reader.js); `older` says that there are more behind them.
// Null in place of a list means the answers could not be read this time, and an empty list that there are none.

import { CLOSED_DAYS } from './holidays.js';
import { ANSWERS, CHECK_RESULTS, NOTE_WEEKS } from './model.js';
import { etDateOf } from './source.js';

const DAY_MS = 86_400_000;
const FOLLOWING = 'following';
const noon = (day) => Date.parse(`${day}T12:00:00.000Z`);
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(noon(d));
const daysFrom = (day, n) => new Date(noon(day) + n * DAY_MS).toISOString().slice(0, 10);
const dayOf = (iso) => (typeof iso === 'string' && Number.isFinite(Date.parse(iso)) ? etDateOf(iso) : null);
const latest = (days) => [...days].filter(isDay).sort().at(-1) ?? null;

/** The Monday of a day's week. */
export const weekOf = (day) => daysFrom(day, -((new Date(noon(day)).getUTCDay() + 6) % 7));

/**
 * The checks that are known, one a night, the oldest first: each stored update's, and the plan's own last one, which may
 * have stored none. `after`: how the check left the plan, where its update says so.
 */
function checksOf(updates, lastCheck) {
  const all = [...updates, ...(lastCheck ? [lastCheck] : [])].filter((c) => isDay(c?.night) && CHECK_RESULTS.includes(c.result));
  return all.filter((c, i) => all.findIndex((x) => x.night === c.night) === i)
    .map((c) => ({ night: c.night, result: c.result, found: Array.isArray(c.items) ? c.items.length : 0, after: c.health?.after ?? null }))
    .sort((a, b) => (a.night < b.night ? -1 : 1));
}

/** Are these all the checks the plan has had? See the header. */
const allKnown = (plan, checks) => Number.isSafeInteger(plan.rev) && checks.length === plan.rev - 1 - (plan.status !== FOLLOWING && plan.ended?.by === 'player' ? 1 : 0);

/**
 * The one code a week's page is written by: what mattered most in it.
 *   ended     the plan ended, or the check that ended it ran
 *   strained  a check left it strained, or it was still strained when the week was over
 *   touched   a check found something to read
 *   picked    the player followed the plan, and nothing above
 *   gap       a check could not read everything
 *   quiet     the checks found nothing
 *   no_check  there was no check, for certain
 * Null when none was found and one may have run, and for a plan whose own record does not agree with itself.
 */
function codeOf({ checks, followed, ended, over, strained, every }) {
  const had = (result) => checks.some((c) => c.result === result);
  if (ended) return 'ended';
  if (had('wrong_if')) return over ? 'ended' : null; // a check that ends a plan, on one still followed: nothing is said
  if (strained || had('strained')) return 'strained';
  if (had('read_through')) return 'touched';
  if (followed) return 'picked';
  if (had('data_gap')) return 'gap';
  if (checks.length > 0) return 'quiet';
  return every ? 'no_check' : null;
}

/**
 * The notes of one plan, or null for a plan whose follow time cannot be read.
 * @param {object} a
 * @param {object} a.plan        the stored plan
 * @param {object[]} a.updates   the plan's stored updates, in any order
 * @param {{ night: string, result: string }|null|undefined} a.lastCheck  the plan's own last check: undefined when none has
 *   run, null when what is stored cannot be read (panel.js lastCheckOf)
 * @param {string|null} a.endedDay  the day the plan ended; null while it is followed
 * @param {string|null} a.nextDay   the next check's day as the panel says it: null while checks are off, once it has passed and
 *   for a plan that has ended
 * @param {Array<{ at: string, code: string }>|null} a.acts  the player's answers that were read, by code (model.js NOTE_ACTS); null when they could not be
 * @param {boolean} a.older      whether there are updates behind the ones whose answers were read
 * @param {string} a.todayEt     the Eastern day of the read
 * @returns {{ weeks: Array<{ week: string, days: Array<string|null>, code: string|null, numbers: { checks: number, found: number, gaps: number, every: boolean }, did: Array<{ day: string, code: string }>|null, next: string|null }>, older: boolean }|null}
 *   the newest week last. For a plan that has ended the last page is the week it ended in, or of the check that ended it
 */
export function notesOf({ plan, updates, lastCheck, endedDay, nextDay, acts, older, todayEt }) {
  const followedDay = dayOf(plan.createdAt);
  if (followedDay === null) return null;
  const over = plan.status !== FOLLOWING;
  const checks = checksOf(updates, lastCheck);
  const lastNight = lastCheck ? lastCheck.night : null;
  const all = allKnown(plan, checks);
  const first = weekOf(followedDay);
  const last = weekOf(latest([followedDay, over ? endedDay : todayEt, over ? lastNight : null]));

  const own = [{ at: plan.createdAt, code: 'followed' }, ...(over && plan.ended?.by === 'player' ? [{ at: plan.ended.at, code: ANSWERS.stop }] : [])];
  const did = acts === null ? null : [...own, ...acts].map((a) => ({ day: dayOf(a.at), at: Date.parse(a.at), code: a.code })).filter((a) => a.day !== null).sort((a, b) => a.at - b.at);

  /** How the plan stood when a week was over: its own word since its last check, else that of the newest update by then. */
  const stoodAt = (sunday) => (lastCheck === undefined || (lastNight !== null && lastNight <= sunday) ? plan.health?.state : checks.findLast((c) => c.night <= sunday && c.after !== null)?.after) ?? null;
  const dayCodeOf = (day) => {
    if (day === endedDay) return 'ended';
    if (day === followedDay) return 'followed';
    const check = checks.find((c) => c.night === day);
    return check ? `check_${check.result}` : Object.hasOwn(CLOSED_DAYS, day) ? 'closed' : null;
  };

  const weeks = [];
  for (let week = last; week >= first && weeks.length < NOTE_WEEKS; week = daysFrom(week, -7)) {
    const isIn = (day) => day !== null && weekOf(day) === week;
    const had = checks.filter((c) => isIn(c.night));
    const every = all || lastCheck === undefined || (lastNight !== null && week > lastNight);
    weeks.unshift({
      week,
      days: [0, 1, 2, 3, 4].map((n) => dayCodeOf(daysFrom(week, n))),
      code: codeOf({ checks: had, followed: isIn(followedDay), ended: isIn(endedDay), over, strained: stoodAt(daysFrom(week, 6)) === 'strained', every }),
      numbers: { checks: had.length, found: had.reduce((n, c) => n + c.found, 0), gaps: had.filter((c) => c.result === 'data_gap').length, every },
      did: did === null ? null : did.filter((a) => isIn(a.day)).map(({ day, code }) => ({ day, code })),
      next: isIn(todayEt) ? nextDay : null,
    });
  }
  return { weeks, older };
}
