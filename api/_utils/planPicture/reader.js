// api/_utils/planPicture/reader.js
//
// Pilot build S3 — THE ONE FILE OF THIS FOLDER THAT TAKES A DATABASE. It checks whose the plan is, gathers what
// picture.js draws from through the doors that already exist, and decides nothing else. It writes nothing. No model, no
// search and no vendor is called (planPictureImportGuard.test.js follows every module it loads).
//
// SERVER ONLY, AND OFF. mode.js holds the switch: while it is off a picture and a replay are answered `off` and the
// caller's getDb is never called. One route of the app reaches this folder's pictures, through answer.js
// (planPictureImportGuard.test.js names it). THE KEPT CASES (readKeptCases, below) make no picture and do not ask this
// switch: their one caller's own switch decides whether they are read at all.
//
// WHAT IS READ, each answer one document unless it says otherwise:
//   for a form, the plan it would have become  its id is the form's own (ideaPlans/store.js savePlan). One there, followed or
//                                              ended, is what may be asked about, and the form is refused
//   the archetype's read of the plan's stock   the player's agents; the family's state and the stock's row; for the
//                                              Diversifier also the player's plans, and a row for each other followed
//                                              plan's stock (archetypeRead/reader.js)
//   the stock's and its sector fund's bars     one document a year each: two in the first months of a year (the stock), or in
//                                              its first 20 sessions (the fund), and for the stock on a year's last night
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
//
// THE PATTERN'S REPLAY (monitoring in tabs, the server half, Part E; replay.js) is a second answer about a followed plan, read only when
// the player asks for it. It rests on two nights: tonight's, by the archetype the plan was followed with (or today's, for a
// plan that keeps none), and the night the plan came in, whose day the caller hands in. What it reads:
//   tonight        the agents (only for a plan that keeps no archetype); the family's state and the stock's row; for the
//                  Diversifier also the momentum scan's state and row, for two averages its own row does not hold
//   that night     the stock's row, and only when one is kept the rest: the stored facts of the stock and of its sector fund,
//                  the fund's bars, and for the Diversifier a row for each other plan the player followed then
//   both           the stock's bars and splits from that night's window to tonight, and the stored facts of tonight
//   the calendar   the company's stored report dates, one document
// The player's plans are asked for by one query, whichever night they are for.
//
// THE KEPT CASES OF ONE STOCK ("Feel alive", part B, page 1: the tracked numbers of a followed plan) are a third answer,
// readKeptCases. It makes no picture, so this folder's switch is not asked: the caller's own switch decides whether it runs
// at all (planTracking/reader.js is its one caller). It hands on what the scan's read door answers, as it is: the stock's
// cases of one family through the latest finished night, and the stored record of the nights the caller names once it has
// seen the cases. What it reads: the family's state, one document for each case the stock has ever had, and one for each
// night named.

import { FORM_SHAPE } from '../../../src/constants/sharedResearch.js';
import { readArchetypeRead } from '../archetypeRead/reader.js';
import { readFacts } from '../dailyBars/factsReader.js';
import { readBars } from '../dailyBars/reader.js';
import { readReportDates } from '../companyReports/reader.js';
import { IDEA_PLANS_COLLECTION, PLAN_SCHEMA_ID, planRefusalOf } from '../ideaPlans/model.js';
import { readCases, readNight, readRow, readRowOfNight } from '../setupScan/reader.js';
import { planPictureIsOn } from './mode.js';
import { REFUSALS } from './model.js';
import { ANSWERS, STATES, TF1_FAMILY, coverOf, coverStocksOf, historyOf, planReadOf, scheduleOf, sessionsBack } from './source.js';
import { replayCodeOf } from './held.js';
import { levelSetOn, marksSourceOf } from './plan.js';
import { FUND_SESSIONS, WINDOW_SESSIONS } from './window.js';
import { pictureOf } from './picture.js';
import { canBeDrawn, followedThen, patternReplayOf } from './replay.js';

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

/** The database for the scan's doors: a document or a query asked for twice is read once, and nothing can be written (see the header). */
function askingOnce(db) {
  const asked = new Map();
  const once = (path, get) => { if (!asked.has(path)) asked.set(path, get()); return asked.get(path); };
  return {
    collection: (name) => ({
      doc: (id) => ({ get: () => once(`${name}/${id}`, () => db.collection(name).doc(id).get()) }),
      where: (...by) => { const query = db.collection(name).where(...by); return { get: () => once(`${name}?${JSON.stringify(by)}`, () => query.get()) }; },
    }),
  };
}

/** One symbol's stored bars and splits through `to`, from the first day of `from`'s year: a year is one document either way. */
async function readHistory(db, symbol, { from, to }) {
  const kept = await readBars(db, symbol, { from: `${from.slice(0, 4)}-01-01`, to });
  return historyOf({ symbol, bars: kept.bars, splits: kept.splits });
}

/**
 * The days a stock's bars and splits are read for: from a window's oldest session to the end of the year of the session after
 * `night`, which on every night but the year's last is the same document. The plan's level may have been set before the window
 * or after the night, and a split after either withholds it: the splits are needed from its day. Nothing after the night is
 * drawn (window.js).
 */
function spanOf({ oldest, setOn, night }) {
  const next = scheduleOf(night)?.entrySession ?? night;
  const last = setOn !== null && setOn > next ? setOn : next;
  return { from: setOn !== null && setOn < oldest ? setOn : oldest, to: `${last.slice(0, 4)}-12-31` };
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
  if (said === null || said.answer === ANSWERS.notComputedYet) return { ok: true, picture: pictureOf({ read, marksFrom }) };

  const { night, symbol, sectorFund } = said;
  const span = spanOf({ oldest: sessionsBack(night, WINDOW_SESSIONS).at(-1), setOn: levelSetOn(marksFrom, night), night });
  const [door, cases, history, facts, fundHistory, fundFacts] = await Promise.all([
    readRow(scan, read.family, symbol),
    readCases(scan, read.family, symbol),
    readHistory(db, symbol, span),
    readFacts(db, night, symbol),
    sectorFund === null ? null : readHistory(db, sectorFund, { from: sessionsBack(night, FUND_SESSIONS).at(-1), to: night }),
    sectorFund === null ? null : readFacts(db, night, sectorFund),
  ]);
  return { ok: true, picture: pictureOf({ read, door, marksFrom, stock: { history, facts }, fund: { symbol: sectorFund, history: fundHistory, facts: fundFacts }, cases }) };
}

// ── the pattern's replay ────────────────────────────────────────────────────

/** What the player's other plans covered when this one was followed: the join of a Diversifier's read, by their stocks' rows of that night. */
async function readCoverThen(scan, { uid, plan, family, night }) {
  const snap = await scan.collection(IDEA_PLANS_COLLECTION).where('userId', '==', uid).get();
  const plans = followedThen(snap.docs.map((d) => d.data()), plan);
  const symbols = coverStocksOf({ plan, plans });
  const doors = await Promise.all(symbols.map((symbol) => readRowOfNight(scan, family, symbol, night)));
  return coverOf({ plan, plans, doors: new Map(symbols.map((symbol, i) => [symbol, doors[i]])) });
}

/** The archetype's read of the night the plan came in, from that night's own stored row; null when none is kept. `read`: tonight's, for the family. */
async function readCame(scan, { uid, plan, read, night }) {
  const { archetype, family, stocks: [{ symbol }] } = read;
  const door = await readRowOfNight(scan, family, symbol, night);
  if (door.row === null) return null;
  const cover = read.cover === null ? null : await readCoverThen(scan, { uid, plan, family, night });
  return { door, read: planReadOf({ archetype, plan, doors: new Map([[symbol, door]]), cover }) };
}

/**
 * The pattern's replay for one plan the player follows (replay.js says what it holds).
 * @param {() => object} getDb   as readPlanPicture takes it
 * @param {object} a
 * @param {string} a.uid              the signed-in player's id, from the verified token, never from a request body
 * @param {object} a.plan             the stored plan (ideaPlans/{planId})
 * @param {string|null} a.startDay    the night the plan came in, by the price line's own rule; null when its time cannot be read
 * @param {string} a.todayEt          the Eastern day of the read
 * @returns {Promise<{ ok: true, patternReplay: object } | { ok: false, code: string }>}  `code`: one of model.js REFUSALS, or
 *   held.js replayCodeOf's: the very cases in which the update panel does not offer the way in
 */
export async function readPatternReplay(getDb, { uid, plan, startDay, todayEt }) {
  if (!planPictureIsOn()) return { ok: false, code: REFUSALS.off };
  if (!hasText(uid)) throw new TypeError('readPatternReplay needs the signed-in player\'s id');
  if (typeof getDb !== 'function') throw new TypeError('readPatternReplay takes the function that hands over the database, not the database');
  const { code, asked } = planAsked(plan, uid);
  if (code) return { ok: false, code };

  const db = getDb();
  const scan = askingOnce(db);
  const answer = await readArchetypeRead(scan, { uid, plan: asked, asFollowed: true });
  if (!answer.ok) return { ok: false, code: REFUSALS.planUnreadable };
  const { read, doors } = answer;
  const none = replayCodeOf(read);
  if (none !== null) return { ok: false, code: none };

  const { night, symbol } = read.stocks[0];
  // the marks as the plan was followed: its next check has moved since
  const marksFrom = marksSourceOf({ form: plan.research });
  const reached = startDay !== null && startDay <= night;
  const came = reached ? await readCame(scan, { uid, plan: asked, read, night: startDay }) : null;
  const drawn = canBeDrawn(came);
  const fund = drawn ? came.read.stocks[0].sectorFund : null;
  const [history, facts, factsThen, fundHistory, fundFacts, beside, dates] = await Promise.all([
    reached ? readHistory(db, symbol, spanOf({ oldest: drawn ? sessionsBack(startDay, WINDOW_SESSIONS).at(-1) : startDay, setOn: drawn ? levelSetOn(marksFrom, startDay) : null, night })) : null,
    reached ? readFacts(scan, night, symbol) : null,
    drawn ? readFacts(scan, startDay, symbol) : null,
    fund === null ? null : readHistory(db, fund, { from: sessionsBack(startDay, FUND_SESSIONS).at(-1), to: startDay }),
    fund === null ? null : readFacts(scan, startDay, fund),
    read.family === TF1_FAMILY ? null : readRowOfNight(scan, TF1_FAMILY, symbol, night),
    readReportDates(db, [symbol]),
  ]);
  return {
    ok: true,
    patternReplay: patternReplayOf({
      read, row: doors.get(symbol).row, beside: beside?.row ?? null, from: startDay, came, marksFrom,
      stock: { history, facts, factsThen }, fund: { symbol: fund, history: fundHistory, facts: fundFacts }, dates: dates.get(symbol) ?? null, todayEt,
    }),
  };
}

/**
 * What the scan keeps of one stock in one family, handed on as its read door answers it (see the header). Nothing is
 * drawn, judged or worked out here, and nothing is written.
 * @param {object} db   the admin database, handed to the scan's read door and asked for nothing else
 * @param {object} a
 * @param {string} a.family    the pattern family (a code of ours)
 * @param {string} a.symbol    the stock
 * @param {(cases: object[]) => string[]} [a.nightsOf]  the signal nights whose stored record the caller needs, named once
 *                             it has seen the cases. Not handed: none
 * @returns {Promise<{ night: string|null, cases: object[], nights: Object<string, object|null> }>}  `night`: the latest
 *   finished night, which the cases stand as of (null when none is finished: then there is no case); `cases`: oldest
 *   first; `nights`: each night named → its stored record, or null when there is none
 */
export async function readKeptCases(db, { family, symbol, nightsOf = () => [] }) {
  const kept = await readCases(db, family, symbol);
  const cases = [...kept.open, ...kept.notFollowed, ...kept.finished].sort((a, b) => (a.signalSession < b.signalSession ? -1 : a.signalSession > b.signalSession ? 1 : 0));
  const asked = [...new Set(nightsOf(cases))];
  const records = await Promise.all(asked.map((night) => readNight(db, family, night)));
  return { night: kept.night, cases, nights: Object.fromEntries(asked.map((night, i) => [night, records[i]])) };
}
