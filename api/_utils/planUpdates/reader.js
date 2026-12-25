// api/_utils/planUpdates/reader.js
//
// Beta task 3.3, the update panel — THE FILE OF THIS FOLDER THAT READS. It checks whose the plan is, gathers what panel.js
// builds from through the doors that already exist, and decides nothing else. IT WRITES NOTHING: opening a panel leaves
// no trace (the event record's `update_shown` stays reserved for that reason). No model, no search and no vendor is
// called: every read is of a stored document.
//
// ONLY THAT PLAYER. `uid` is the signed-in player's id, which the route takes from the verified token and never from a
// request's body or query. The plan is read by the plan store's own reader, which answers a missing plan and another
// player's alike (plan_not_found); the updates by the check's own reader, which returns a document only when its own
// `userId` says it is this player's; an answer's entry only when it is this player's, of this plan and of this update.
//
// NO SWITCH OF ITS OWN (the plan thread's ruling of 24 Dec 2026, answer 9). The panel sits behind the research form's
// switch, which the route checks. The three switches read here change what the panel SAYS, never whether it answers:
//   the check's   while it is off no check runs, so a row says "not checked yet" and names no day for the first one
//   the wakes'    a player may ask for another check only while the wake job AND the check both run: while either
//                 switch is off no request is offered (answer 6: "while they are closed there is no button"). THE TWO
//                 SWITCHES ARE ALL THIS LOOKS AT: whether tonight's job will judge this one plan is the wake job's to
//                 know, and a player's route reads no wakes. So a request can stand on a plan the job passes over (its
//                 check date did not move: the market calendar ran out), until the job judges it again (review UP3-2)
//   the picture's "Play the pattern" has a way in only while the plan page's picture is on (answer 10)
//
// WHAT IS READ for one panel, each a stored document:
//   the plan                         one
//   the player's updates             one query on the player's id (the check's reader; it puts them in order in memory)
//   the player's answers             four entries of the event record, by their ids: the mark and the three answers
//   the price since following        the stock's and its sector fund's yearly bars from the day the count starts, and a
//                                    night document and a splits file for each market day since (a followed plan only)
//   the scan's read of the stock     the player's agents, the family's state and the stock's row (a followed plan only);
//                                    handed the plan WITHOUT its research, so the plan's own stock is read and no other.
//                                    The same again by the archetype the plan keeps, only for a player who has changed
//                                    theirs since and only while the picture is on: the replay is offered by that one
//   the companies' report dates      a document for the plan's stock and one for each related company it kept
//   the plan's own research          its session and its research record, by the session's id, owner-checked by the
//                                    research store's own read: the sources it counted, and the level stored with them
//
// A PART THAT CANNOT BE READ DOES NOT TAKE THE PANEL WITH IT. The prices, the scan's read and the answers are each read
// on their own: one that throws is logged once and the panel says "not read this time" for that part. The newer parts
// (the calendar, the sources, the pattern) are read AND BUILT on their own: whatever goes wrong in one, it is null and said once in the log. The
// plan and the updates are the panel itself: a failure there is the route's error.

import { calendarOf, companiesOf } from './calendar.js';
import { ANSWERS, MARKS, UPDATES_READ } from './model.js';
import { checkStateOf, endedDayOf, isAnswerable, lastCheckOf, panelOf, testOf } from './panel.js';
import { patternOf } from './pattern.js';
import { sinceOf, startDayOf } from './since.js';
import { sourcesOf, storedLevelOf } from './sources.js';
import {
  etDateOf, eventIdOf, eventRefOf, historyOf, latestNightOf, planCheckFlagOn, pictureIsOn, planWakeFlagOn, readScanOf, readBars,
  readInvestigation, readNightAnswers, readPlan, readPlayerUpdates, readReportDates, sectorFundFactOf, sessionsBack,
} from './source.js';

// the night a plan came in, for the route to hand to the pattern's replay: the price line's own first day
export { startDayOf } from './since.js';

const FOLLOWING = 'following';
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const NOT_READ = Object.freeze({ state: 'withheld', why: 'not_read' });

/** The three switches as the panel reads them, once for a request (see the header). */
export const panelSwitches = () => {
  const checksOn = planCheckFlagOn();
  return { checksOn, requestsOn: checksOn && planWakeFlagOn(), pictureOn: pictureIsOn() };
};

/**
 * The "last check" state of one followed plan's row on the Plans tab (part C): the tab's own read hands each plan it
 * already holds, so the row costs no read more. `todayEt`: the Eastern day of the tab's read.
 */
export const rowCheckOf = (plan, { todayEt }) => checkStateOf({ plan, todayEt, checksOn: planCheckFlagOn() });

/** One of the newer parts, read or built on its own: whatever goes wrong, the part is null and the log says so once. */
async function partOf(what, make) {
  try {
    return await make();
  } catch (err) {
    console.warn(`[plan-updates] ${what} was not read for a panel:`, err?.message || err);
    return null;
  }
}

/** One symbol's stored bars and exact splits from `from` to `to`, as the facts read a history. */
async function readHistory(db, symbol, { from, to }) {
  const kept = await readBars(db, symbol, { from, to });
  return historyOf({ symbol, bars: kept.bars, splits: kept.splits });
}

/** The price since following (since.js), read from the stored nightly bars. Never throws: a failed read is `not_read`. */
async function readSince(db, { plan, nowMs }) {
  try {
    const symbol = plan.choice?.symbol;
    if (!hasText(symbol)) return sinceOf({ baseDay: null, span: [] });
    const latest = latestNightOf(nowMs);
    if (!latest.ok) return NOT_READ;
    const baseDay = startDayOf(plan);
    // the market days since, back to the first night kept: none when the plan was followed after the latest night
    const span = baseDay === null ? [] : sessionsBack(latest.night, Infinity).filter((d) => d > baseDay).reverse();
    // followed after the latest night, or before the first one kept: nothing to read
    if (span.length === 0) return sinceOf({ baseDay, span });
    const fundSymbol = sectorFundFactOf(symbol, null, null, null).fund ?? null;
    const [history, fundHistory, nights] = await Promise.all([
      readHistory(db, symbol, { from: baseDay, to: latest.night }),
      fundSymbol === null ? null : readHistory(db, fundSymbol, { from: baseDay, to: latest.night }),
      readNightAnswers(db, span),
    ]);
    return sinceOf({ baseDay, span, history, fundSymbol, fundHistory, nights });
  } catch (err) {
    console.warn('[plan-updates] the price since following was not read for a panel:', err?.message || err);
    return NOT_READ;
  }
}

/** The plan without its research: the scan's read is then of the plan's own stock, and of no candidate or peer. */
const ownStock = (plan) => ({ ...plan, research: null });

/** The scan's read of the plan's own stock for the player's archetype. Never throws: a failed read reads as not read. */
async function readScan(db, { uid, plan }) {
  try {
    return await readScanOf(db, { uid, plan: ownStock(plan) });
  } catch (err) {
    console.warn('[plan-updates] the scan\'s read was not read for a panel:', err?.message || err);
    return { ok: false, code: 'not_read' };
  }
}

/** The same read by the archetype the plan was followed with: `scan` itself, unless the plan keeps another than today's and the picture is on. */
const readAsFollowed = (db, { uid, plan, scan, pictureOn }) => (pictureOn && hasText(plan.archetype) && plan.archetype !== scan.read.archetype
  ? readScanOf(db, { uid, plan: ownStock(plan), asFollowed: true }) : scan);

/**
 * What the player already answered on one update: their mark, and which of the three answers they gave. Each is an
 * entry of the event record under an id made of the plan, the kind, the update and the update's own time (and, for an
 * answer, the answer): read by id, and counted only when the entry is this player's, of this plan and of this update.
 * Never throws: answers that cannot be read show as none (a second tap then finds the first and writes nothing).
 */
async function readAnswered(db, { uid, plan, update }) {
  const none = { mark: null, answers: [] };
  if (!isAnswerable(update)) return none;
  try {
    const answers = Object.values(ANSWERS);
    const idOf = (kind, variant = null) => eventIdOf({ sessionId: plan.planId, kind, stepId: update.updateId, attempt: update.at, variant });
    const asked = [{ kind: 'player_marked', id: idOf('player_marked') }, ...answers.map((a) => ({ kind: 'update_answered', id: idOf('update_answered', a) }))];
    const snaps = await db.getAll(...asked.map((a) => eventRefOf(db, a.id)));
    const entries = asked.map((a, i) => {
      const e = snaps[i]?.exists ? snaps[i].data() : null;
      return isObject(e) && e.userId === uid && e.sessionId === plan.planId && e.kind === a.kind && isObject(e.detail) && e.detail.updateId === update.updateId ? e : null;
    });
    const mark = entries[0]?.detail.mark ?? null;
    return { mark: MARKS.includes(mark) ? mark : null, answers: answers.filter((a, i) => entries[i + 1]?.detail.answer === a) };
  } catch (err) {
    console.warn('[plan-updates] the player\'s answers were not read for a panel:', err?.message || err);
    return none;
  }
}

/**
 * One plan's panel, for the signed-in player.
 * @param {object} db   the admin database
 * @param {object} a
 * @param {string} a.uid     the signed-in player's id, from the verified token, never from a request
 * @param {string} a.planId  the plan asked about. A missing one and another player's are refused alike (plan_not_found)
 * @param {number} a.nowMs   the server's clock
 * @returns {Promise<object>}  panel.js panelOf's answer
 */
export async function readPanel(db, { uid, planId, nowMs }) {
  if (!hasText(uid)) throw new TypeError('readPanel needs the signed-in player\'s id');
  const plan = await readPlan(db, { uid, planId });
  const following = plan.status === FOLLOWING;
  const todayEt = etDateOf(new Date(nowMs).toISOString());
  const switches = panelSwitches();
  const [updates, price, scan, stored, research] = await Promise.all([
    readPlayerUpdates(db, { uid, planId: plan.planId, limit: UPDATES_READ }),
    following ? readSince(db, { plan, nowMs }) : null,
    following ? readScan(db, { uid, plan }) : null,
    partOf('the report dates', () => readReportDates(db, companiesOf(plan).map((c) => c.symbol))),
    partOf('the plan\'s research', () => readInvestigation(db, { uid, sessionId: plan.source?.sessionId })),
  ]);
  const newest = updates.updates[0] ?? null;
  const answered = newest === null ? null : await readAnswered(db, { uid, plan, update: newest });
  const calendar = stored === null ? null : await partOf('the calendar', () => calendarOf({
    plan, updates: updates.updates, stored, todayEt, jobsOn: switches.requestsOn, endedDay: endedDayOf(plan), lastCheck: lastCheckOf(plan) ?? null,
    // the next check and the test's day by the panel's own rules: one day, said the same in both places
    nextDay: checkStateOf({ plan, todayEt, checksOn: switches.checksOn }).next?.day ?? null, testDay: testOf(plan.research, todayEt)?.answerBy?.day ?? null,
  }));
  const sources = research === null ? null : await partOf('the sources', () => sourcesOf(research));
  // a read that failed said so already; a plan that has ended has none
  const pattern = scan?.ok === false ? null : await partOf('the pattern', async () => patternOf({
    scan, asFollowed: scan === null ? null : await readAsFollowed(db, { uid, plan, scan, pictureOn: switches.pictureOn }), pictureOn: switches.pictureOn,
  }));
  return panelOf({ plan, updates, answered, price, scan, todayEt, ...switches, calendar, sources, level: storedLevelOf(research?.session), pattern });
}
