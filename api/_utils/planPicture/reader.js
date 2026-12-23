// api/_utils/planPicture/reader.js
//
// Pilot build S3 — THE ONE FILE OF THIS FOLDER THAT TAKES A DATABASE. It checks whose the plan is, gathers what
// picture.js draws from through the doors that already exist, and decides nothing else. It writes nothing. No model, no
// search and no vendor is called (planPictureImportGuard.test.js follows every module it loads).
//
// SERVER ONLY, AND OFF. mode.js holds the switch: while it is off this answers `off` and the caller's getDb is never
// called. Nothing in the app imports this folder yet; the task that mounts it adds its route to the guards.
//
// WHAT IS READ, each answer one document unless it says otherwise:
//   for a form, the plan it would have become  its id is the form's own (ideaPlans/store.js savePlan). One there, followed or
//                                              ended, is what may be asked about, and the form is refused
//   the archetype's read of the plan's stock   the player's agents; the family's state and the stock's row; for the
//                                              Diversifier also the player's plans, and a row for each other followed
//                                              plan's stock (archetypeRead/reader.js)
//   the stock's and its sector fund's bars     one document a year each: two in the first months of a year (the stock), or in
//                                              its first 21 sessions (the fund), and for the stock on a year's last night
//   the stored facts of both for the night     where the nightly job kept its split check
//   the stock's cases                          one document for each case the stock has ever had
//
// ONE NIGHT, AND EACH DOCUMENT ONCE. That read hands on neither the row nor its numbers, so the scan's door is asked for
// the row again, and its cases ask for the scan's state a third time. askingOnce keeps what a document answered for as long
// as one picture is made: the state is read once, so every row and case is of the night it named, though the nightly job
// finish another in between. It passes on nothing but a document's or a query's get, so none of the three can write.
//
// THE PLAN'S OTHER STOCKS ARE NOT READ. The archetype's read is handed the plan without its research, so it reads the
// plan's own stock and no candidate or peer: reader.test.js holds its answer for that stock the same either way.

import { FORM_SHAPE } from '../../../src/constants/sharedResearch.js';
import { readArchetypeRead } from '../archetypeRead/reader.js';
import { readFacts } from '../dailyBars/factsReader.js';
import { readBars } from '../dailyBars/reader.js';
import { IDEA_PLANS_COLLECTION, PLAN_SCHEMA_ID, planRefusalOf } from '../ideaPlans/model.js';
import { readCases, readRow } from '../setupScan/reader.js';
import { planPictureIsOn } from './mode.js';
import { REFUSALS } from './model.js';
import { ANSWERS, STATES, historyOf, scheduleOf, sessionsBack } from './source.js';
import { levelSetOn, marksSourceOf } from './plan.js';
import { FUND_SESSIONS, WINDOW_SESSIONS } from './window.js';
import { pictureOf } from './picture.js';

const FOLLOWING = 'following';
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** A followed plan of the player's own, or why it is not one. */
function planAsked(plan, uid) {
  if (!isObject(plan) || !hasText(plan.planId) || !hasText(plan.userId) || plan.schema !== PLAN_SCHEMA_ID) return { code: REFUSALS.planUnreadable };
  if (plan.userId !== uid) return { code: REFUSALS.planNotThePlayers };
  if (plan.status !== FOLLOWING) return { code: REFUSALS.planNotFollowed };
  // without its research: the picture is of the plan's stock alone
  return { asked: { ...plan, research: null }, follows: true, marksFrom: marksSourceOf({ plan }) };
}

/** A finished form of the player's own that could be followed, or why it is not one. (Whether it was followed is asked below.) */
function formAsked(session, uid) {
  if (!isObject(session) || session.shape !== FORM_SHAPE || !hasText(session.sessionId) || session.sessionId.includes('/') || !hasText(session.userId) || !isObject(session.form)) return { code: REFUSALS.formUnreadable };
  if (session.userId !== uid) return { code: REFUSALS.formNotThePlayers };
  if (planRefusalOf(session.form) !== null) return { code: REFUSALS.formNotFinished };
  // the archetype's read takes a plan: this is the one the form would make, under the id it would have, not followed
  const asked = { schema: PLAN_SCHEMA_ID, planId: session.sessionId, userId: uid, status: null, choice: { symbol: session.form.choice.symbol }, research: null };
  return { asked, follows: false, marksFrom: marksSourceOf({ form: session.form }) };
}

/** The database for the scan's doors: a document asked for twice is read once, and nothing can be written (see the header). */
function askingOnce(db) {
  const asked = new Map();
  const once = (path, get) => { if (!asked.has(path)) asked.set(path, get()); return asked.get(path); };
  return {
    collection: (name) => ({
      doc: (id) => ({ get: () => once(`${name}/${id}`, () => db.collection(name).doc(id).get()) }),
      where: (...by) => { const query = db.collection(name).where(...by); return { get: () => query.get() }; },
    }),
  };
}

/** One symbol's stored bars and splits through `to`, from the first day of `from`'s year: a year is one document either way. */
async function readHistory(db, symbol, { from, to }) {
  const kept = await readBars(db, symbol, { from: `${from.slice(0, 4)}-01-01`, to });
  return historyOf({ symbol, bars: kept.bars, splits: kept.splits });
}

/**
 * The picture for one plan the player follows, or for one finished form of theirs that is not followed yet.
 * @param {() => object} getDb   hands over the admin database. Called only when the switch is on and the ask is the player's
 * @param {object} a
 * @param {string} a.uid         the signed-in player's id, from the verified token, never from a request body
 * @param {object|null} [a.plan]     the stored plan (ideaPlans/{planId}); or
 * @param {object|null} [a.session]  the stored form session. One that a plan was already made from is refused
 * @returns {Promise<{ ok: true, picture: object } | { ok: false, code: string }>}  `code`: one of model.js REFUSALS
 */
export async function readPlanPicture(getDb, { uid, plan = null, session = null }) {
  if (!planPictureIsOn()) return { ok: false, code: REFUSALS.off };
  if (!hasText(uid)) throw new TypeError('readPlanPicture needs the signed-in player\'s id');
  if (typeof getDb !== 'function') throw new TypeError('readPlanPicture takes the function that hands over the database, not the database');
  if ((plan === null) === (session === null)) throw new TypeError('readPlanPicture takes a plan or a form session, one of the two');
  const { code, asked, follows, marksFrom } = plan !== null ? planAsked(plan, uid) : formAsked(session, uid);
  if (code) return { ok: false, code };

  const db = getDb();
  const scan = askingOnce(db);
  if (!follows && (await scan.collection(IDEA_PLANS_COLLECTION).doc(asked.planId).get()).exists) return { ok: false, code: REFUSALS.formFollowed };
  const answer = await readArchetypeRead(scan, { uid, plan: asked });
  if (!answer.ok) return { ok: false, code: follows ? REFUSALS.planUnreadable : REFUSALS.formUnreadable };
  const { read } = answer;
  const said = read.state === STATES.read ? read.stocks[0] : null;
  if (said === null || said.answer === ANSWERS.notComputedYet) return { ok: true, picture: pictureOf({ read, follows, marksFrom }) };

  const { night, symbol, sectorFund } = said;
  const oldest = sessionsBack(night, WINDOW_SESSIONS).at(-1);
  const setOn = levelSetOn(marksFrom, night);
  // the level may have been set before the window or after the night, and a split after either withholds it: the splits are
  // needed from its day to the end of the year of the session after the night, which on every night but the year's last is
  // the same document. Nothing after the night is drawn (window.js)
  const next = scheduleOf(night)?.entrySession ?? night;
  const last = setOn !== null && setOn > next ? setOn : next;
  const span = { from: setOn !== null && setOn < oldest ? setOn : oldest, to: `${last.slice(0, 4)}-12-31` };
  const [door, cases, history, facts, fundHistory, fundFacts] = await Promise.all([
    readRow(scan, read.family, symbol),
    readCases(scan, read.family, symbol),
    readHistory(db, symbol, span),
    readFacts(db, night, symbol),
    sectorFund === null ? null : readHistory(db, sectorFund, { from: sessionsBack(night, FUND_SESSIONS).at(-1), to: night }),
    sectorFund === null ? null : readFacts(db, night, sectorFund),
  ]);
  return { ok: true, picture: pictureOf({ read, door, follows, marksFrom, stock: { history, facts }, fund: { symbol: sectorFund, history: fundHistory, facts: fundFacts }, cases }) };
}
