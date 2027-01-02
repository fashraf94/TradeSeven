// api/_utils/directionPlans/tab.js
//
// THE PLANS TAB'S ONE READ (plans from a direction, session 2; the rulings of 22 Dec 2026, section 7; the screens'
// contract v1.1, section 1, and their addition of 23 Dec 2026). `GET ?list=plans` answers the whole tab: the day's two,
// the run in flight or the last one that ended, the board's rows, its counts, and why no start is possible now. This file
// reads and never writes. The offered directions are handed to it (`offers`, the route's: offers.js), and THAT read can end
// in one write: a market night's first request stores the night's three, one shared document with nothing of a player's.
//
// THE STORE IS ASKED FOR THE ROW'S OWN FIELDS ONLY, never a whole session: a session holds every search result of its
// form (`exchanges`) and would make the tab slow. Every read of a session or a plan here names its fields (a query's
// `select`, a get's `fieldMask`); tab.test.js holds that no read of this file takes a session whole.
//
//   rows to choose   the player's sessions whose stored row finished today or in the eight Eastern days before it
//                    (`planRow.day`, TAB_DAYS), kept while seven days have not passed since the row finished, less the
//                    ones already followed
//   followed rows    the player's plans (their light fields), each with its form's stored row read by id (the plan's id
//                    is its form session's id), also after seven days; an ended plan stays seven days after it ended
//   the run          the one still open whatever day it began (`run.open`), and then the player's runs that ended
//                    today or in the two Eastern days before it (`run.day`, on a run's first session only: the day a
//                    run ended, null while it is open; RUN_DAYS), one lookup after the other. The newest of them is
//                    sent: the one in flight always, an ended one until 24 hours after it ended (RUN_SHOWN_MS; the
//                    founder's ruling of 23 Dec 2026, question 10). A newer run takes its place at once
//   the day          the player's day counts and the app's; today's runs that ended with no finished plan give one back
//   the month        the ledger's own answer for a start (sharedResearch/store.js readFormRoom), read and never written
//
// The three queries on sessions use equalities only (`userId ==`, then `in` over those days, or `run.open ==`),
// which the store answers from the single-field indexes it keeps by itself. Should it ask for an index all the same
// (FAILED_PRECONDITION), that query falls back to the player's sessions by `userId` alone, with the same fields, and
// says so once in the log: the tab still answers, at the cost of one light document for each session the player ever
// opened. Any other failure of the store is thrown: the tab then answers the server's error line.

import { FORM_PER_DAY, FORM_GIVE_BACK_MAX, FORM_STEP_CALLS_PER_DAY, GLOBAL_STEP_CALLS_FACTOR } from '../../../src/constants/sharedResearch.js';
import { SESSIONS_COLLECTION, GLOBAL_QUOTA_ID, OBSERVATION_MAX, etDateOf, isOwnedSession, playerDayOf, globalDayOf } from '../sharedResearch/session.js';
import { sessionRefOf, quotaRefOf, readFormRoom, globalStepCeiling } from '../sharedResearch/store.js';
import { IDEA_PLANS_COLLECTION, PLAN_FOLLOW_MAX } from '../ideaPlans/model.js';
import { isOwnedPlan } from '../ideaPlans/store.js';
import { isRunOrigin, isRunFormOf, runStandingOf, ranEmpty, runViewOf } from './run.js';
import { runStartAskOf } from './money.js';
import { ROW_KEEP_DAYS, isPlanRow, chooseRowOf, followedRowOf, rowLeavesMsOf, planLeavesMsOf } from './row.js';
import { beginRowPatterns } from './rowPatterns.js';
import { beginRowTracking } from './rowTracking.js';
import { RUN_DAY_USED, RUN_MONTH_START, TAB_PAUSED, TAB_PAUSED_TODAY } from './lines.js';
import { plainTestsOn } from '../plainLines/gate.js';
import { plainViewOf } from '../plainLines/view.js';

/**
 * The Eastern days a row or a run can still be on the tab: today and the eight before it. A row is kept seven times 24
 * hours, and the week the clocks go forward has one hour less: a row that finished at 11:30 at night leaves at half
 * past midnight EIGHT calendar days later, so seven days back would drop it for its last half hour.
 */
export const TAB_DAYS = ROW_KEEP_DAYS + 2;
/**
 * How long the tab sends a run after it ended (the founder's ruling of 23 Dec 2026, question 10): 24 hours, or until a
 * newer run starts, whichever comes first. A run in flight is always sent. A run nobody advanced for a week reads as
 * stopped from the moment the week ran out (run.js runStandingOf), and its 24 hours count from that moment, though the
 * store closes it only at the player's next start. The rows of its plans stay on the board by their own rule.
 */
export const RUN_SHOWN_MS = 24 * 60 * 60 * 1000;
/**
 * The Eastern days an ended run can still be sent in: today and the two before it. 24 hours back from ten past
 * midnight, the day after the clocks went forward (a day of 23 hours), is ten past eleven at night TWO calendar days
 * earlier, so today and yesterday alone would drop a run for its last hour.
 */
export const RUN_DAYS = 3;
/** What the tab asks of a session for a row: never its exchanges. */
export const ROW_FIELDS = Object.freeze(['sessionId', 'userId', 'status', 'shape', 'planRow']);
/** What the tab asks of a session for a run: what run.js reads, never its exchanges. */
export const RUN_FIELDS = Object.freeze(['sessionId', 'userId', 'status', 'shape', 'entry', 'form', 'run', 'startedFrom', 'lastStep', 'createdAt', 'updatedAt']);
/**
 * What the tab asks of a plan: its light fields, never the copy of its research. `lastCheck` (beta task 3.3, the update
 * panel): the night and the result of the plan's last check, which the row's "last check" state is read from.
 */
export const PLAN_FIELDS = Object.freeze(['schema', 'planId', 'userId', 'rev', 'status', 'ended', 'choice', 'health', 'story', 'nextCheck', 'lastCheck', 'createdAt', 'updatedAt']);
/**
 * Plain plan ideas, Part B (dark): what the tab asks for MORE, only while the plain lines' switch is on. Of a session:
 * its plain lines and the stored test they were written from. Of a plan: its own copy of the two lines and its copy of
 * the stored test. With the switch off neither list is asked for, and the read is exactly as before.
 */
export const ROW_FIELDS_PLAIN = Object.freeze(['plainLines', 'form.fields.wrongIf']);
export const PLAN_FIELDS_PLAIN = Object.freeze(['plainLines', 'research.fields.wrongIf']);
/**
 * What the tracked numbers of a followed row are worked out from ("Feel alive", part B, page 1), asked for only while the
 * route hands their rule: what the plan kept at its follow, the archetype it was followed with, and whether it began from
 * a setup. Without the rule the plans are asked for exactly the fields above.
 */
export const PLAN_FIELDS_TRACKING = Object.freeze(['atFollow', 'archetype', 'setup']);
/** The store's code for "this query needs an index". */
const FAILED_PRECONDITION = 9;

const dataOf = (snap) => (snap?.exists ? snap.data() : null);
const fieldOf = (obj, path) => path.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), obj);

/** The Eastern days from `todayEt` back, `n` of them, newest first. */
export function daysBack(todayEt, n) {
  const out = [];
  const noon = Date.parse(`${todayEt}T12:00:00.000Z`);
  for (let i = 0; i < n; i += 1) out.push(new Date(noon - i * 86_400_000).toISOString().slice(0, 10));
  return out;
}

/**
 * The player's sessions whose `field` is `value` (`op` '==') or one of `value` (`op` 'in'), with `fields` only. See the
 * header for the fallback.
 */
async function sessionsWhere(db, { uid, field, op, value, fields }) {
  const mine = db.collection(SESSIONS_COLLECTION).where('userId', '==', uid);
  const holds = (s) => (op === 'in' ? value.includes(fieldOf(s, field)) : fieldOf(s, field) === value);
  try {
    return (await mine.where(field, op, value).select(...fields).get()).docs.map((d) => d.data());
  } catch (err) {
    if (err?.code !== FAILED_PRECONDITION) throw err;
    console.error(`[direction-plans] the tab's read was asked for an index on ${field}: reading the player's sessions by owner alone instead`);
    return (await mine.select(...fields).get()).docs.map((d) => d.data()).filter(holds);
  }
}

/**
 * Whether the tab still sends this run (a run as the screens read it, run.js runViewOf): one in flight always; one that
 * is over while fewer than RUN_SHOWN_MS have passed since it ended. A run that is over with no end time that can be
 * read is not sent (none is written that way).
 */
export const runShownAt = (run, nowMs) => (run.state !== 'done' && run.state !== 'stopped') || nowMs < Date.parse(run.endedAt) + RUN_SHOWN_MS;

/**
 * The player's runs' first sessions: the run still open, whatever day it began (a run stays open until seven days
 * after it last moved, so it can have begun before `days`), and the runs that ended in `days`. One lookup AFTER the
 * other, the open one first. A close moves a run from the first lookup to the second in one write, so, sent side by
 * side, a close landing between the two could hide the run from both (the fresh read of the last fixes, 23 Dec 2026).
 * In this order it is in at least one of them; where it is in both, the later read stands.
 */
async function runSessionsOf(db, { uid, days }) {
  const open = await sessionsWhere(db, { uid, field: 'run.open', op: '==', value: true, fields: RUN_FIELDS });
  const ended = await sessionsWhere(db, { uid, field: 'run.day', op: 'in', value: days, fields: RUN_FIELDS });
  return [...open, ...ended];
}

/** Sessions by id, with `fields` only, in the order asked; a missing one is null. */
async function sessionsById(db, ids, fields) {
  if (ids.length === 0) return [];
  return (await db.getAll(...ids.map((id) => sessionRefOf(db, id)), { fieldMask: [...fields] })).map(dataOf);
}

/** A run's other forms, by the ids its first session lists, with the run's fields only. */
async function siblingsOf(db, origin, uid) {
  const ids = (Array.isArray(origin.run.forms) ? origin.run.forms : []).filter((id) => id !== origin.sessionId);
  return (await sessionsById(db, ids, RUN_FIELDS)).filter((s) => isOwnedSession(s, uid) && isRunFormOf(s, origin.run.id));
}

const byNewest = (at) => (a, b) => (at(a) < at(b) ? 1 : at(a) > at(b) ? -1 : 0);
/** ideaPlans/store.js's own order: followed first; then the newest first; then by id. */
const planOrder = (a, b) => {
  if (a.status !== b.status) return a.status === 'following' ? -1 : 1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return a.planId < b.planId ? -1 : a.planId > b.planId ? 1 : 0;
};

/**
 * The day, before any tap: what the player has used of today's two, and whether a start would be refused for the day.
 * `opened` is the day's count of opens; `empty` how many of today's runs ended with no finished plan (the day gives back
 * one, FORM_GIVE_BACK_MAX: directionPlans/store.js perDayIn, the start's own rule).
 */
export function dayStandingOf({ opened, empty }) {
  const givenBack = Math.min(empty, FORM_GIVE_BACK_MAX);
  return { usedToday: Math.max(0, Math.min(FORM_PER_DAY, opened - givenBack)), perDay: FORM_PER_DAY, full: opened >= FORM_PER_DAY + givenBack };
}

/**
 * Why no start is possible now, or null (rulings section 4: the tab says it before the tap).
 * The first three are a start's own refusals, in the order it meets them (store.js runStartOf): paid research is
 * switched off or its ledger cannot be read; the month cannot cover one plan and a first look; today's two are used.
 * The last two are not refusals of a start: a start sent anyway is let in, counts one of the day's two, and its run
 * waits at its first step until the next day. So the tab says them before the tap: the app's daily ceiling is reached;
 * the player's own day of steps is used.
 */
export function blockedOf({ room, day, appDay, playerDay, ceiling }) {
  if (room?.ok !== true) return { code: 'research_paused', message: TAB_PAUSED };
  if (room.covers?.[0] !== true) return { code: 'month_limit', message: RUN_MONTH_START };
  if (day.full) return { code: 'daily_limit', message: RUN_DAY_USED };
  if (appDay.steps >= ceiling || appDay.stepCalls >= ceiling * GLOBAL_STEP_CALLS_FACTOR) return { code: 'budget_paused', message: TAB_PAUSED_TODAY };
  if (playerDay.stepCalls >= FORM_STEP_CALLS_PER_DAY) return { code: 'step_limit', message: TAB_PAUSED_TODAY };
  return null;
}

/** The day's counts alone, for a player who has not accepted the notice yet: no session, plan or ledger is read. */
export async function readTabDay(db, { uid, nowMs }) {
  const day = playerDayOf(dataOf(await quotaRefOf(db, uid).get()), etDateOf(new Date(nowMs).toISOString()));
  return { usedToday: Math.min(FORM_PER_DAY, day.investigationsOpened), perDay: FORM_PER_DAY };
}

/**
 * The tab, for a player who may use it (and, invited, has accepted the notice): `runs`, `directionMax`, `offers`,
 * `run`, `rows`, `counts` and `blocked`. The route adds `plansTab`, `pilot` and the notice.
 * `checkOf` (beta task 3.3, the update panel): the route hands the panel's own rule for a followed row's "last check"
 * state, `(plan, { todayEt }) => state`, so this folder loads nothing of the panel's; without it a row has no `check`.
 * `offers` (the offered directions' mount): tonight's offers, or the promise of them, which the route began beside this
 * read (offers.js). It never rejects and answers within its own deadline, so it can neither fail the tab nor hold it.
 * `patternOf` (the pattern's state on a followed plan's short row; the plan thread's page of 31 Dec 2026, part 1): the
 * route hands the update panel's own read of one followed plan's piece, `(plan, { todayEt }) => piece`, and only while
 * that switch is on. A followed row whose read is back by its deadline then holds `pattern`; one whose read is late or
 * failed holds no such field, and neither does an ended plan's row. Without the rule no row has it, no read more is
 * made and no timer is set (rowPatterns.js).
 */
export async function readPlansTab(db, asked) {
  // without the pattern's rule and the tracked numbers' this is the read it has always been, and nothing is set up around it
  if (typeof asked?.patternOf !== 'function' && typeof asked?.trackedOf !== 'function') return readTab(db, asked, null);
  // with one: should the tab fail on its own account, the reads of its rows' pieces are closed at that moment (rowPatterns.js `gone`).
  // None begins from then on, their timer is cleared, and no log line says that rows were sent without a piece: none is sent.
  // The failure itself is handed on as it was.
  const gone = new AbortController();
  try {
    return await readTab(db, asked, gone.signal);
  } catch (err) {
    gone.abort();
    throw err;
  }
}

/** The tab's read itself. `gone`: the signal the pattern reads close on when this read fails; null without the pattern's rule. */
async function readTab(db, { uid, nowMs, checkOf = null, offers = [], patternOf = null, trackedOf = null }, gone) {
  const nowIso = new Date(nowMs).toISOString();
  const todayEt = etDateOf(nowIso);
  const days = daysBack(todayEt, TAB_DAYS);
  // plain plan ideas, Part B (dark): the switch is read once for the whole read. A row shows the plain test and never the
  // question, so the tab asks for plain fields only while plain TESTS are on. Off, or the question alone: the lists below
  // are the ones the tab has always asked for, and no row is handed a plain test.
  const plainOn = plainTestsOn();
  const rowFields = plainOn ? [...ROW_FIELDS, ...ROW_FIELDS_PLAIN] : ROW_FIELDS;
  const planFieldsAsAlways = plainOn ? [...PLAN_FIELDS, ...PLAN_FIELDS_PLAIN] : PLAN_FIELDS;
  // the tracked numbers' three fields more, only while the route hands their rule
  const tracks = typeof trackedOf === 'function';
  const planFields = tracks ? [...planFieldsAsAlways, ...PLAN_FIELDS_TRACKING] : planFieldsAsAlways;
  /** A row's plain test: the clause and its case, only while it was written from the stored test as it is now. */
  const plainTestOf = (plainLines, wrongIf) => (plainOn ? plainViewOf({ plainLines, wrongIf, question: null, tests: plainOn })?.test ?? null : null);

  // a handed rule is given the plan as the light read has always given it: never the two fields asked for the plain test,
  // and never the three asked for the tracked numbers (their own rule alone is handed those)
  const lightOf = (plan) => { const { plainLines: _plainLines, research: _research, atFollow: _atFollow, archetype: _archetype, setup: _setup, ...light } = plan; return light; };
  const wider = plainOn || tracks;
  /** A followed row's plan: one the player follows, or one that ended in the last seven days. */
  const isShown = (p) => p.status === 'following' || (planLeavesMsOf(p) !== null && nowMs < planLeavesMsOf(p));
  // THE PATTERN'S STATE ON EACH FOLLOWED ROW: only where the route handed its rule. The reads of every followed plan
  // begin together the moment the plans query answers, so they run beside the reads below, and they are awaited last,
  // under a deadline of their own (rowPatterns.js). Without the rule this hands the plans query on as it is.
  // One read a followed plan and five in all: a player follows five at most, and no sixth read is ever begun.
  let patterns = null;
  // THE TRACKED NUMBERS ON EACH FOLLOWED ROW ("Feel alive", part B, page 1): only where the route handed their rule. Their
  // reads begin together at the same moment, for every followed row (an ended plan's too), run beside the reads below and
  // are awaited last, under a deadline of their own (rowTracking.js). Their rule is handed the plan with its three fields.
  let tracking = null;
  const withPatterns = (plansAsked) => {
    // THE PATTERN'S READS BEGIN FIRST, as they do without the tracked numbers: its deadline is counted from before the
    // tracked numbers' own work, which walks the calendar before its reads go out. The other way round, that work would
    // come off the pattern's time, and the tab would answer later by as much.
    if (typeof patternOf === 'function') {
      patterns = plansAsked
        .then((snap) => beginRowPatterns({
          plans: snap.docs.map((d) => d.data()).filter((p) => isOwnedPlan(p, uid) && p.status === 'following').sort(planOrder).slice(0, PLAN_FOLLOW_MAX)
            .map((p) => (wider ? lightOf(p) : p)),
          patternOf: (plan) => patternOf(plan, { todayEt }),
          gone,
        }))
        // the plans query failed (the tab then fails on its own account, as it always did): no piece
        .catch(() => new Map());
    }
    if (tracks) {
      tracking = plansAsked
        .then((snap) => beginRowTracking({
          plans: snap.docs.map((d) => d.data()).filter((p) => isOwnedPlan(p, uid)).sort(planOrder).filter(isShown)
            .map((p) => { const { plainLines: _plainLines, research: _research, ...own } = p; return own; }),
          trackedOf,
          gone,
        }))
        // the plans query failed (the tab then fails on its own account, as it always did): no piece
        .catch(() => new Map());
    }
    return plansAsked;
  };

  const [playerSnap, appSnap, room, rowSessions, planSnap, runSessions, offered] = await Promise.all([
    quotaRefOf(db, uid).get(),
    quotaRefOf(db, GLOBAL_QUOTA_ID).get(),
    // a ledger whose read throws: a start would not be let in either (it answers the server's error line), so the tab
    // says no start is possible, as a pause, and still answers
    readFormRoom({ get: (ref) => ref.get() }, db, { uid, nowIso, asks: [runStartAskOf()] }).catch((err) => {
      console.warn('[direction-plans] the month could not be read for the tab, so it reads as paused:', err?.message || err);
      return { ok: false, code: 'read_failed' };
    }),
    sessionsWhere(db, { uid, field: 'planRow.day', op: 'in', value: days, fields: rowFields }),
    withPatterns(db.collection(IDEA_PLANS_COLLECTION).where('userId', '==', uid).select(...planFields).get()),
    // the run in flight, as a start finds it (by its open mark), and then the runs that ended in the days an ended run
    // can still be sent in
    runSessionsOf(db, { uid, days: days.slice(0, RUN_DAYS) }),
    offers,
  ]);
  const playerDay = playerDayOf(dataOf(playerSnap), todayEt);
  const appDay = globalDayOf(dataOf(appSnap), todayEt);

  // ── the board ──
  const plans = planSnap.docs.map((d) => d.data()).filter((p) => isOwnedPlan(p, uid)).sort(planOrder);
  const shown = plans.filter(isShown);
  const stored = new Map(rowSessions.filter((s) => isOwnedSession(s, uid) && isPlanRow(s.planRow)).map((s) => [s.sessionId, s.planRow]));
  // a followed plan's row is its form's stored row, read by id: the ones the first query did not already bring
  const missing = shown.map((p) => p.planId).filter((id) => !stored.has(id));
  for (const s of await sessionsById(db, missing, ROW_FIELDS)) if (isOwnedSession(s, uid) && isPlanRow(s.planRow)) stored.set(s.sessionId, s.planRow);
  const followedIds = new Set(plans.map((p) => p.planId));
  const choose = rowSessions
    .filter((s) => isOwnedSession(s, uid) && isPlanRow(s.planRow) && !followedIds.has(s.sessionId) && nowMs < rowLeavesMsOf(s.planRow))
    .sort((a, b) => byNewest((s) => s.planRow.at)(a, b) || (a.sessionId < b.sessionId ? -1 : 1))
    .map((s) => chooseRowOf({ sessionId: s.sessionId, row: s.planRow, nowMs, todayEt, plainTest: plainTestOf(s.plainLines, s.form?.fields?.wrongIf) }));
  const followed = shown.map((plan) => followedRowOf({
    plan: wider ? lightOf(plan) : plan, row: stored.get(plan.planId) ?? null, nowMs, todayEt, checkOf,
    plainTest: plainTestOf(plan.plainLines, plan.research?.fields?.wrongIf),
  }));

  // ── the run, and today's give-back ──
  // the runs of the days asked for and the open one, each once; newest first (two runs of one player never start at
  // one instant; the id only keeps the order fixed if they did)
  const runsById = new Map(runSessions.filter((s) => isOwnedSession(s, uid) && isRunOrigin(s)).map((s) => [s.sessionId, s]));
  const origins = [...runsById.values()].sort((a, b) => byNewest((s) => s.run.startedAt)(a, b) || (a.sessionId < b.sessionId ? -1 : 1));
  const today = origins.filter((s) => etDateOf(s.run.startedAt) === todayEt);
  // only a day with an open in it can give one back; only the runs that could matter are read with their forms
  const withForms = new Map();
  const formsOf = async (origin) => {
    if (!withForms.has(origin.sessionId)) withForms.set(origin.sessionId, await siblingsOf(db, origin, uid));
    return withForms.get(origin.sessionId);
  };
  const empty = [];
  if (playerDay.investigationsOpened > 0) {
    for (const origin of [...today].reverse()) if (ranEmpty({ origin, siblings: await formsOf(origin), nowMs })) empty.push(origin);
  }
  // the newest run is the one in flight, or the last one that ended: a start is refused while a run is in flight and
  // closes an open run that is over, so an open run is always the player's newest
  let run = null;
  const newest = origins[0] ?? null;
  if (newest) {
    const siblings = await formsOf(newest);
    const at = runStandingOf({ origin: newest, siblings, nowMs });
    // the day's give-back, as the run's own read says it (directionPlans/store.js runAnswerOf): only for a run that
    // ended today with forms and none finished
    const asks = at.state === 'done' && at.forms.length > 0 && at.finished === 0 && etDateOf(newest.run.startedAt) === todayEt;
    run = runViewOf({ origin: newest, siblings, nowMs, givenBack: asks ? empty.slice(0, FORM_GIVE_BACK_MAX).some((s) => s.sessionId === newest.sessionId) : null });
    // an ended run is sent for 24 hours and no longer; an older run never takes the newest one's place
    if (!runShownAt(run, nowMs)) run = null;
  }

  const day = dayStandingOf({ opened: playerDay.investigationsOpened, empty: empty.length });
  // the tracked numbers, awaited beside the pattern's state: what was back by their own deadline. Both began when the
  // plans query answered, the pattern's first, so the second wait is over by the later of the two deadlines, never their sum
  const numbers = tracking === null ? null : await tracking;
  // the pattern's state, awaited last: what was back by its deadline. A row whose read was late or failed is as it is today
  const pieces = patterns === null ? null : await patterns;
  const withPiece = (row) => (pieces.has(row.planId) ? { ...row, pattern: pieces.get(row.planId) } : row);
  const withNumbers = (row) => (numbers.has(row.planId) ? { ...row, trackedNumbers: numbers.get(row.planId) } : row);
  const withPieces = pieces === null ? followed : followed.map(withPiece);
  return {
    runs: { usedToday: day.usedToday, perDay: day.perDay },
    directionMax: OBSERVATION_MAX,
    offers: offered,
    run,
    rows: [...choose, ...(numbers === null ? withPieces : withPieces.map(withNumbers))],
    counts: { toChoose: choose.length, following: plans.filter((p) => p.status === 'following').length, max: PLAN_FOLLOW_MAX },
    blocked: blockedOf({ room, day, appDay, playerDay, ceiling: globalStepCeiling() }),
  };
}
