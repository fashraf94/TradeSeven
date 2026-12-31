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
//   the player's answers             entries of the event record, by their ids: the newest update's four (the mark and the
//                                    three answers), and three for each of the eleven before it (their Stop ends the
//                                    plan, which says so itself), in one read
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
// (the calendar, the sources, the pattern, the notes) are read AND BUILT on their own: whatever goes wrong in one, it is null and said once in
// the log. The plan and the updates are the panel itself: a failure there is the route's error.

import { calendarOf, companiesOf } from './calendar.js';
import { ANSWERS, ANSWERS_READ, MARKS, UPDATES_READ } from './model.js';
import { notesOf } from './notes.js';
import { checkStateOf, endedDayOf, isAnswerable, lastCheckOf, panelOf, rowPatternOf, testOf } from './panel.js';
import { patternOf } from './pattern.js';
import { sinceOf, startDayOf } from './since.js';
import { sourcesOf, storedLevelOf } from './sources.js';
import {
  LIST_VERSION, etDateOf, eventIdOf, eventRefOf, familyOfArchetype, historyOf, latestNightOf, planCheckFlagOn, pictureIsOn, planWakeFlagOn, readScanOf, readBars,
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

/** One fact, worked out on its own: what `make` answers, or null when it answers nothing or throws. */
const factOf = (make) => {
  try {
    return make() ?? null;
  } catch {
    return null;
  }
};

/**
 * WHAT A PLAN KEEPS FROM THE MOMENT IT IS FOLLOWED (the plan thread's page of 31 Dec 2026, part 2, and its rulings 2 to
 * 5 of that day). A rule and no read: the route hands it to the follow's own save, as the row's state above is handed to
 * the tab's read, so the plan's folder loads nothing of this one's. Nothing in the app reads these facts yet.
 *   family       the pattern family of the archetype the plan was followed with (the plan's own `archetype`); null when
 *                the plan keeps no archetype, or that archetype has no pattern
 *   sectorFund   `{ fund, listVersion }`: the stock's sector fund as the nightly prices' list names it, and the version
 *                of the list that was asked; `fund` is null for a stock that list gives none. Null when the plan names no stock
 *   until        `{ day, from }`: the "Follow until" day and where it comes from, as the route read them from the form's
 *                stored row (directionPlans/followUntil.js). Null for a form that keeps no row: nothing is made up for it
 * EACH FACT IS NULL WHEN IT IS NOT KNOWN, never guessed, and each is worked out on its own: one that throws is null and
 * the others stand. The moment itself and the archetype's id are the plan's already (`choice.at`, `archetype`). Nothing
 * here reads a store: a follow makes no read more for these, and cannot fail on one.
 * @param {object} a
 * @param {object} a.plan     the plan just made (ideaPlans/model.js planOf)
 * @param {{ day: string, from: string }|null} [a.until]  the row's end as read, or null
 */
export function atFollowOf({ plan, until = null }) {
  return {
    family: factOf(() => familyOfArchetype(plan?.archetype)),
    sectorFund: factOf(() => (hasText(plan?.choice?.symbol) ? { fund: sectorFundFactOf(plan.choice.symbol, null, null, null).fund ?? null, listVersion: LIST_VERSION } : null)),
    until: factOf(() => (hasText(until?.day) && hasText(until?.from) ? { day: until.day, from: until.from } : null)),
  };
}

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

/**
 * THE PATTERN'S STATE ON A FOLLOWED PLAN'S SHORT ROW (the plan thread's page of 31 Dec 2026, part 1; panel.js
 * rowPatternOf): the scan's read of the plan's own stock for the player's archetype OF TODAY, the same as the panel's
 * `now` (ruling 8 of 25 Dec 2026). It is never asked by the archetype the plan keeps. One read through the scan's door
 * for a followed plan; none, and null, for a plan that has ended. It only reads: the door's read writes nothing, so a
 * read the tab stops waiting for loses nothing.
 * IT DOES NOT CATCH, unlike the panel's own read below: the tab gives the set of its rows one deadline and takes a
 * read that throws as a row with no piece (directionPlans/rowPatterns.js), and counts it in its one log line.
 * @param {object} db
 * @param {object} a
 * @param {string} a.uid      the signed-in player's id
 * @param {object} a.plan     the plan as the tab holds it (its light fields)
 * @param {string} a.todayEt  the Eastern day of the tab's read
 */
export async function readRowPattern(db, { uid, plan, todayEt }) {
  if (plan?.status !== FOLLOWING) return null;
  return rowPatternOf({ got: await readScanOf(db, { uid, plan: ownStock(plan) }), symbol: plan.choice?.symbol ?? null, todayEt });
}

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

/** What is asked of one update: the player's mark on it, and each answer. A Stop is asked of the newest alone: it ended the plan, which says so itself. */
const askedOf = (on, isNewest) => [
  { on, kind: 'player_marked', answer: null },
  ...Object.values(ANSWERS).filter((a) => isNewest || a !== ANSWERS.stop).map((answer) => ({ on, kind: 'update_answered', answer })),
];

/**
 * What the player already answered on these updates, the newest first. Each answer is an entry of the event record under
 * an id made of the plan, the kind, the update and the update's own time (and, for an answer, the answer): read by id, all
 * in one read, and counted only when the entry is this player's, of this plan and of this update.
 *   newest  `{ mark, answers }` on the newest update, for its own part of the panel
 *   acts    every mark, Keep and Check again found, each `{ at, code }`, for the notes (notes.js)
 * Never throws: answers that cannot be read show as none on the newest (a second tap then finds the first and writes
 * nothing), and as not known, null, in the notes.
 */
async function readAnswers(db, { uid, plan, updates }) {
  const none = { mark: null, answers: [] };
  try {
    const asked = updates.flatMap((update, i) => (isAnswerable(update) ? askedOf(update, i === 0) : []));
    if (asked.length === 0) return { newest: none, acts: [] };
    const idOf = ({ on, kind, answer }) => eventIdOf({ sessionId: plan.planId, kind, stepId: on.updateId, attempt: on.at, variant: answer });
    const snaps = await db.getAll(...asked.map((a) => eventRefOf(db, idOf(a))));
    const found = asked.flatMap((a, i) => {
      const e = snaps[i]?.exists ? snaps[i].data() : null;
      const isTheirs = isObject(e) && e.userId === uid && e.sessionId === plan.planId && e.kind === a.kind && isObject(e.detail) && e.detail.updateId === a.on.updateId;
      const said = !isTheirs ? null : a.answer === null ? (MARKS.includes(e.detail.mark) ? e.detail.mark : null) : e.detail.answer === a.answer ? a.answer : null;
      return said === null ? [] : [{ ...a, at: e.at, said }];
    });
    const onNewest = found.filter((f) => f.on === updates[0]);
    return {
      newest: { mark: onNewest.find((f) => f.answer === null)?.said ?? null, answers: onNewest.filter((f) => f.answer !== null).map((f) => f.said) },
      acts: found.filter((f) => f.answer !== ANSWERS.stop).map((f) => ({ at: f.at, code: f.said })),
    };
  } catch (err) {
    console.warn('[plan-updates] the player\'s answers were not read for a panel:', err?.message || err);
    return { newest: none, acts: null };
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
  const answers = await readAnswers(db, { uid, plan, updates: updates.updates.slice(0, ANSWERS_READ) });
  // the last check, the end and the next check by the panel's own rules: one day, said the same wherever it is said
  const lastCheck = lastCheckOf(plan);
  const own = { plan, updates: updates.updates, todayEt, endedDay: endedDayOf(plan), nextDay: checkStateOf({ plan, todayEt, checksOn: switches.checksOn }).next?.day ?? null };
  const calendar = stored === null ? null : await partOf('the calendar', () => calendarOf({
    ...own, stored, jobsOn: switches.requestsOn, lastCheck: lastCheck ?? null, testDay: testOf(plan.research, todayEt)?.answerBy?.day ?? null,
  }));
  const notes = await partOf('the notes', () => notesOf({ ...own, lastCheck, acts: answers.acts, older: updates.updates.length > ANSWERS_READ }));
  const sources = research === null ? null : await partOf('the sources', () => sourcesOf(research));
  // a read that failed said so already; a plan that has ended has none
  const pattern = scan?.ok === false ? null : await partOf('the pattern', async () => patternOf({
    scan, asFollowed: scan === null ? null : await readAsFollowed(db, { uid, plan, scan, pictureOn: switches.pictureOn }), pictureOn: switches.pictureOn,
  }));
  return panelOf({ plan, updates, answered: answers.newest, price, scan, todayEt, ...switches, calendar, sources, level: storedLevelOf(research?.session), pattern, notes });
}
