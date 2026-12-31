// api/_utils/directionPlans/run.js
//
// THE RUN, AS RULES (plans from a direction, session 1; the rulings of 22 Dec 2026, section 3, and the screens' contract
// v1.1, section 2). A run is one start: a direction (up to three forms), an idea or one company (one form), or words
// nothing can be researched for (no form, and a message). Pure: no clock of its own, no store, no network.
//
// WHERE A RUN LIVES. On the research form sessions it is made of, and nowhere else: no new collection, no new document
// for a player, no new field on the day's counters, no new index.
//   the first session (the one the start opened)   `run`: the whole block below (newRunOf); its id is the run's id
//   each other form of a direction                 `run`: { schema, id, index } (runFormBlockOf), a pointer
// Only the first session holds `run.open`, so the equality query `userId == uid, run.open == true` finds a player's
// run in flight, and `run.open == true` alone finds every open run (the job of session 3), each from the single-field
// indexes Firestore keeps by itself.
//
// WHAT IS STORED AND WHAT IS WORKED OUT. The forms hold the truth of the work (form.js, unchanged). The block stores only
// what the forms cannot say: whether the run is open, when it last moved and who moved it, how many tries in a row moved
// nothing, the tries in a row that could not run a form's step, the forms it opened and the companies it left out, why
// it stopped or waits, and, once closed, how many plans had finished and which companies a direction that came to no plan
// had found (`named`, only when there is one: named.js). The run's state, its forms' states and its message
// are worked out here from those (runViewOf), so a write that was lost can never leave a run showing something its forms
// do not.
//
// THE JOB'S OWN COUNT (session 3). `jobTries`: the tries in a row of the job that finishes a run alone
// (job.js) that moved nothing. It is on the block only once the job has counted one, and is taken off by whatever moves
// the run (the settling of an advance, and the opening of its forms), so a run only screens ever moved never holds the
// field. A try that ended waiting for the day is not counted, nor one that ended waiting for paid research unless the
// job read the switch as on: waiting is not failing (the go of 23 Dec 2026, section 4, item 3; store.js settleRun).
// `jobTryPass` (the follow-up of 24 Dec 2026, question 13): which pass counted the last of those tries, by the moment
// that pass began. It is written with the count and taken off with it. One pass counts one try on a run at the most:
// the store runs a settling's function again when its commit's answer is lost, and without this mark each run of it
// added one more (store.js settleRun).
// NOT ONLY THE JOB'S FIELD CHANGED IN SESSION 3: the count of a form's tries below takes a failed run of a step once,
// by the moment it began (`tries[id].seen`), for a screen's advance too, with the job's switch on or off (the go's
// item 7).
//
// A STEP THAT CANNOT BE RUN (review B-5, A-5). A step that began and never ended (it died, or its request threw) is taken
// again, as ruling 3.7 says; so is a step the store refused for a reason the run does not know. Each such try is counted
// on the run, by form, and a form whose step could not be run RUN_STUCK_TRIES times in a row is given up: the run steps
// it no more, so it is charged no more, and the form reads not finished with its own line. A run none of whose forms can
// move is done, as always. A form that moves starts its count again. Tries are counted at least RUN_TRY_GAP_MS apart (a
// dead step's 35 seconds): a burst of failing requests is one try, so giving a form up takes more than a minute of
// failing, never a blip of a few seconds.

import { createHash } from 'node:crypto';
import { FORM_FIELDS, FORM_SHAPE } from '../../../src/constants/sharedResearch.js';
import { etDateOf, isStaleRunning, RUNNING_STALE_MS } from '../sharedResearch/session.js';
import { formStepKindOf, isDirectionForm } from '../sharedResearch/form.js';
import { isHeld, offeredTextOf } from '../offeredDirections/catalogue.js';
import { CATALOGUE } from '../offeredDirections/lines.js';
import { offeredDirectionsIsOn } from '../offeredDirections/mode.js';
import { FORM_NO_AREA_SELLER } from '../sharedResearch/formWords.js';
import { finishesAloneOn } from './jobGate.js';
import { namedViewOf } from './named.js';
import { startedFromOf } from './startedFrom.js';
import {
  RUN_STOPPED_MONTH, RUN_STOPPED_MONTH_NO_PLAN, RUN_STOPPED_WEEK, RUN_PAUSED_TODAY, RUN_PAUSED, RUN_NONE_FINISHED, RUN_NONE_FINISHED_GIVEN_BACK,
  RUN_NONE_LINES, RUN_NO_LISTED_COMPANY, RUN_NOTHING_FOUND, RUN_FOUND_SEVERAL, RUN_FOUND_ONE, RUN_FIRST_LOOK_FAILED, RUN_LEFT_OUT, RUN_FAN_ONE, runFanAllLineOf, runFewerLineOf, runSomeFinishedLineOf,
  PLAN_PART_MISSING, PLAN_FAILED_TWICE, PLAN_STOPPED_MONTH, PLAN_STOPPED_WEEK, PLAN_GAVE_UP, PLAN_CLOSED, RUN_CLOSED,
} from './lines.js';

export const RUN_SCHEMA = 'direction-run/v1';
/** A run nothing moved for this long is closed (ruling 3.9): seven days. */
export const RUN_IDLE_MS = 7 * 24 * 60 * 60 * 1000;
/** A form whose step could not be run this many times in a row is given up (see the header): three. */
export const RUN_STUCK_TRIES = 3;
/** Two tries of one form are counted this far apart at the least: the time a step takes to be found dead. */
export const RUN_TRY_GAP_MS = RUNNING_STALE_MS;
/** Who moved a run last: the screen's request, or the job that finishes a run alone (session 3). */
export const RUN_MOVERS = Object.freeze(['screen', 'job']);
/** The job leaves a run alone once this many of its own tries in a row moved nothing (session 3, the go's item 3): five. */
export const RUN_JOB_TRIES = 5;
/** The contract's states (section 2). */
export const RUN_STATES = Object.freeze(['reading', 'finding', 'filling', 'done', 'stopped']);
export const RUN_FORM_STATES = Object.freeze(['running', 'finished', 'not_finished']);
/** Why a run stopped: the month could not pay its next step, or nothing moved it for seven days. */
export const RUN_STOPS = Object.freeze(['month', 'week']);
/** Why a run waits (never a stop): the day's steps or the app's ceiling, paid research paused, or a form the month could not take while the run's other forms hold their reservations. */
export const RUN_WAITS = Object.freeze(['day', 'paused', 'month']);
/**
 * How a run that is over ended, by one short code (the groundwork of the onboarding guide, 24 Dec 2026): a closed list,
 * built on the reasons lines.js has a line for. The code is for a screen to pick its own words by, and is no word a player
 * reads. TWO OF THEM SAY THE RESEARCH LOOKED AND NOTHING HELD UP, `no_company` and `nothing_verified`: each is given only
 * where the record shows it, never because no other reason was found, and never when a part of the research failed on the way,
 * the first look's part of it too (lookedToItsEnd and endingOf, below).
 */
export const RUN_ENDINGS = Object.freeze([
  'all_finished', // every plan it opened is finished
  'some_finished', // some are
  'nothing_verified', // none is: the research of each went through, and each ended with a part that could not be verified
  'none_finished', // none is, and that is not so of each: a part of the research failed, or a plan was given up or closed
  'no_company', // no plan was opened: the first look ended and found no company to make one for
  'not_researchable', // no plan was opened: the words hold nothing that can be researched
  'first_look_failed', // no plan was opened: the first look could not be finished, or a part of it failed (the read of the words, a search)
  'closed', // no plan was opened: the player closed it before
  'no_plan', // no plan was opened, and none of the reasons above is known
  ...RUN_STOPS, // it was stopped: the month ran out, or nothing moved it for a week
]);

// ── the offered directions ──────────────────────────────────────────────────
//
// THE CATALOGUE IS offeredDirections/'S (the mount, 28 Dec 2026): this file holds no list of its own, and asks it, and its
// switch, at each call. It loads the catalogue and the switch only, never the folder's reader: many files load this one,
// and the reader loads the nightly prices. Tonight's three are the tab's (offers.js).

/**
 * The words a start by an offer's id is given, or null for an id that starts nothing: every id while the switch is off,
 * an id the catalogue does not hold, and a held entry's. Any other entry's id finds its words, on whatever night it was
 * offered.
 */
export const runOfferOf = (id) => (offeredDirectionsIsOn() && !isHeld(id) ? offeredTextOf(id) : null);
/**
 * Every offered direction there is, held ones too, each `{ id, text }`: for an older row alone (row.js cameFromViewOf),
 * which kept only the words its run began with. Empty while the switch is off.
 */
export const runOffersOf = () => (offeredDirectionsIsOn() ? CATALOGUE.map(({ id, text }) => ({ id, text })) : []);

// ── the ids the server makes ────────────────────────────────────────────────

/** A version-4-shaped id from a hash: the same words always give the same id, and it passes isUuid and isHostId. */
function idOf(...parts) {
  const h = createHash('sha256').update(parts.join('\n')).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${'89ab'[parseInt(h[16], 16) & 3]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** The session id of a run's form at `index` (1 or 2; the first form is the run's own session). */
export const runFormIdOf = (runId, index) => idOf('direction-run/form', runId, index);

/**
 * The id of the step a form session can take NOW (ruling 3.6: the step's id comes from the server). It names the place
 * the form stands at: whether its read is done, the steps it has taken and the steps that failed. Two requests that read
 * the same form ask for the same step, so the store admits one and answers the other as in flight or as a replay; a
 * step that died is asked for again under the same id; a form that moved on has another id.
 */
export function runStepIdOf(session) {
  const form = session?.form ?? {};
  return idOf(
    'direction-run/step', session?.sessionId, form.route?.state === 'unread' ? 'unread' : 'read', form.pass ?? 0,
    form.stepsUsed ?? 0, Array.isArray(form.steps) ? form.steps.length : 0, Array.isArray(form.failedSteps) ? form.failedSteps.length : 0,
  );
}

// ── the blocks ──────────────────────────────────────────────────────────────

/** The run's block on its first session, as a start writes it. */
export const newRunOf = ({ id, nowIso }) => ({
  schema: RUN_SCHEMA,
  id,
  index: 0,
  open: true,
  // the Eastern day it ended, written when it is closed (closedRunOf): the tab's read finds a player's recent runs by
  // it, on equalities alone (session 2). An open run has none: the tab finds it by `open`, and a day here would bring
  // it a second time (one more document on a read of the tab, whenever another run ended in the days asked for)
  day: null,
  startedAt: nowIso,
  movedAt: nowIso,
  movedBy: 'screen',
  idleTries: 0,
  tries: {}, // by form session: { n, seen, at, step }: the tries in a row that could not run its step; the dead step, or the failed run of the step, counted last (the moment it began); when the last try was counted; and the step they tried
  endedAt: null,
  forms: null, // the session ids of its forms once they are opened, the first session first
  found: null, // how many companies the research found, when the forms were opened
  leftOut: [], // [{ symbol, name, why: 'month' }]: companies found and not opened
  stop: null, // { code: 'month' | 'week', at }
  wait: null, // { code: 'day' | 'paused' | 'month', at }
  finished: null, // how many plans finished, written when the run is closed
  passOne: null, // { steps, searches, costUsd }: the shared first look, counted once (every form's copy holds it)
});

/** The job's tries in a row that moved nothing: none until the job counts one (the header). */
export const jobTriesOf = (run) => (Number.isInteger(run?.jobTries) && run.jobTries > 0 ? run.jobTries : 0);
/** The job gave the run up: it leaves it alone until a screen moves it or its week runs out. */
export const jobGaveUp = (run) => jobTriesOf(run) >= RUN_JOB_TRIES;
/**
 * The block with the job's count taken off, and with it the pass that counted last: what a move leaves. A block that
 * has neither is handed back as it is.
 */
export function withoutJobTries(run) {
  if (!Object.hasOwn(run, 'jobTries') && !Object.hasOwn(run, 'jobTryPass')) return run;
  const out = { ...run };
  delete out.jobTries;
  delete out.jobTryPass;
  return out;
}

/** The pointer every other form of a direction holds. */
export const runFormBlockOf = ({ id, index }) => ({ schema: RUN_SCHEMA, id, index });

/** A run's first session: a research form session whose block is the whole run. */
export const isRunOrigin = (s) => s?.shape === FORM_SHAPE && s.run?.schema === RUN_SCHEMA && s.run.index === 0 && s.run.id === s.sessionId;
/** A form session of the run `runId` (its first session, or another form's pointer). */
export const isRunFormOf = (s, runId) => s?.shape === FORM_SHAPE && s.run?.schema === RUN_SCHEMA && s.run.id === runId;

// ── where a run stands ──────────────────────────────────────────────────────

const candidatesOf = (form) => (Array.isArray(form?.candidates) ? form.candidates : []);
const noted = (form, code) => (Array.isArray(form?.notes) ? form.notes : []).some((n) => n?.code === code && n.field === 'form');
/**
 * A form session with a step it can take: the session open, its form running, a next step to take. A session the
 * player closed (the older `close` action reaches a form's session) can take none, so it never holds a run open.
 */
export const canMove = (s) => s?.status === 'open' && s.form?.state === 'running' && formStepKindOf(s.form) !== null;

/** A step in flight on a session: begun, not ended, and younger than the 35 seconds after which it is dead. */
export const inFlight = (s, nowMs) => s?.lastStep?.status === 'running' && !isStaleRunning(s.lastStep, nowMs);
/** A step that began and never ended: it died, or its request threw (ruling 3.7). It can be taken again. */
export const diedStep = (s, nowMs) => s?.lastStep?.status === 'running' && isStaleRunning(s.lastStep, nowMs);

/**
 * The tries in a row that could not run the step the form session `s` stands at. A count belongs to that step (`step`,
 * runStepIdOf): once the form stands at another one it has none, whoever moved it and whether or not the request that
 * moved it lived to say so (the fresh read of session 1's late fixes, 23 Dec 2026). An entry counted before counts
 * named their step has none, and stands.
 */
export function runTriesOf(run, s) {
  const t = run?.tries?.[s?.sessionId];
  if (!Number.isInteger(t?.n)) return 0;
  return t.step === undefined || t.step === runStepIdOf(s) ? t.n : 0;
}
/** A form the run gave up: its step could not be run RUN_STUCK_TRIES times in a row. */
export const gaveUpOn = (run, s) => runTriesOf(run, s) >= RUN_STUCK_TRIES;
/** Whether a try of this form was counted less than RUN_TRY_GAP_MS ago: the next failing request is the same try. */
export const triedLately = (run, id, nowMs) => Date.parse(run?.tries?.[id]?.at) > nowMs - RUN_TRY_GAP_MS;
/** A form session the run can still move: it has a step to take, and the run did not give it up. */
export const movableIn = (run, s) => canMove(s) && !gaveUpOn(run, s);
/** The reason the form's route writes on a step whose result the store did not take (api/forge/shared-research.js). */
export const RUN_LOST_SAVE = 'persist_failed';
/**
 * A step whose result could not be saved (the founder's ruling of 23 Dec 2026, question 7: "such a plan's step does not
 * run again until 35 seconds after the failed save"). The step ran and its result was not kept; the failure was written
 * down, and when. The store tells it in two ways, and either holds the form:
 *   - the failure was written with the lost-save reason. A plan's step, and the first look's, is noted on its form when
 *     its save is lost, so the form stands at its NEXT try: that try is the one held;
 *   - the form still stands at the step that failed, whatever reason was written: nothing was kept and nothing noted, so
 *     the very same step would run again. A lost READ leaves its form so. It is written with the lost-save reason, so
 *     the first way holds it already: this second way is a safeguard, for a failure written with another reason that
 *     leaves its form where it stood. The form's step is not known to leave one today.
 * An advance does not ask a held form for a step until RUN_TRY_GAP_MS after the failure was written (advance.js). The
 * form can still move: it reads as running, and the run is not over for it.
 *
 * Not held: a step that failed for another reason and was noted on its form (the model's answer, say): its next try
 * comes at the next advance, as before, and two failures end the plan. And a step whose failure could not be written
 * down either: it stays written as running, and waits by ruling 3.7's own 35 seconds, counted from its start, which
 * can be sooner than 35 seconds after the failed save.
 */
export const heldAfterLostSave = (s, nowMs) => s?.lastStep?.status === 'failed'
  && (s.lastStep.error === RUN_LOST_SAVE || s.lastStep.stepId === runStepIdOf(s))
  && nowMs < Date.parse(s.lastStep.endedAt) + RUN_TRY_GAP_MS;

/**
 * A failed run of the step the form still stands at: nothing was kept and nothing noted, so the very same step would
 * run again (a lost read leaves its form so). `null` otherwise; else the moment that run of the step began, which names
 * it: the run's count of tries takes each such run once, by this (store.js settleRun; the review's FX-5).
 */
export function failedRunOf(s) {
  const last = s?.lastStep;
  return last?.status === 'failed' && last.stepId === runStepIdOf(s) && typeof last.startedAt === 'string' ? last.startedAt : null;
}
/** Such a failed run that the run's count has not taken yet: it is counted before the step is asked for again (advance.js). */
export function uncountedFailure(run, s) {
  const ran = failedRunOf(s);
  return ran !== null && run?.tries?.[s.sessionId]?.seen !== ran;
}
/**
 * The moment a failed run's try counts from (session 3, review KA-2): the moment it would have been counted had the
 * run been settled on time. That is the failure's own end, or RUN_TRY_GAP_MS after the count before it (`hadAt`),
 * whichever is later. A settling can come late (the one before it was lost): stamped with its own moment, the try
 * would push the next count back by that lateness, and the run would stay open after its third paid try. Never later
 * than the settling itself (`nowIso`), which is also the answer when neither time can be read.
 */
export function failedRunCountAt(s, hadAt, nowIso) {
  const ended = Date.parse(s?.lastStep?.endedAt);
  const after = Date.parse(hadAt) + RUN_TRY_GAP_MS;
  const at = Math.max(Number.isFinite(ended) ? ended : -Infinity, Number.isFinite(after) ? after : -Infinity);
  return Number.isFinite(at) && at <= Date.parse(nowIso) ? new Date(at).toISOString() : nowIso;
}

/**
 * The part of its work the first session is in:
 *   read    its words are not read yet            first   the first look is running
 *   choose  the first look ended, no stock chosen  forms   a stock is chosen (the forms are open)
 *   ended   it ended with no stock chosen (nothing to research, no company found, or the first look failed out)
 */
export function runPhaseOf(origin) {
  const form = origin?.form;
  if (!form) return 'ended';
  if (form.choice) return 'forms';
  if (form.state !== 'running' || form.next === 'done') return 'ended';
  if (form.route?.state === 'unread') return 'read';
  if (form.next === 'choose') return 'choose';
  return 'first';
}

/** The run's form sessions in their order, from the sessions read (a session that is missing is left out). */
export function runFormsOf({ origin, siblings = [] }) {
  if (runPhaseOf(origin) !== 'forms') return [];
  const ids = Array.isArray(origin.run?.forms) ? origin.run.forms : [origin.sessionId];
  const byId = new Map([origin, ...siblings].filter(Boolean).map((s) => [s.sessionId, s]));
  return ids.map((id) => byId.get(id)).filter((s) => s && isRunFormOf(s, origin.run.id) && s.form?.choice);
}

/**
 * Where a run stands at `nowMs`, from its sessions as stored. `over`: nothing more will move it (done or stopped).
 * A stored stop wins; then a run whose work has ended is done; then a run nothing moved for seven days is stopped,
 * whether or not anything wrote that down (`stop` then carries the moment the seven days ran out).
 */
export function runStandingOf({ origin, siblings = [], nowMs }) {
  const run = origin.run;
  const phase = runPhaseOf(origin);
  const forms = runFormsOf({ origin, siblings });
  const finished = forms.filter((s) => s.form.state === 'complete').length;
  // nothing more can move it: it ended with no stock, found no company, or no session of it can take a step
  const worked = phase === 'ended'
    || (phase === 'choose' && (candidatesOf(origin.form).length === 0 || origin.status !== 'open'))
    || ((phase === 'read' || phase === 'first') && !movableIn(run, origin))
    || (phase === 'forms' && forms.every((s) => !movableIn(run, s)));
  const idleAt = Date.parse(run.movedAt) + RUN_IDLE_MS;
  const idle = !run.stop && !worked && run.open !== false && Number.isFinite(idleAt) && nowMs >= idleAt;
  const stop = run.stop ?? (idle ? { code: 'week', at: new Date(idleAt).toISOString() } : null);
  const state = stop ? 'stopped' : worked || run.open === false ? 'done'
    : phase === 'read' ? 'reading' : phase === 'forms' ? 'filling' : 'finding';
  return { phase, forms, finished, state, stop, over: state === 'done' || state === 'stopped' };
}

/**
 * The run's block once closed: no longer open, when it ended, why it stopped (or null) and how many plans finished. Its
 * `day` is the Eastern day it ended, so the tab's read finds the last run that ended however long that run took (the
 * fresh read of the review's fixes, 23 Dec 2026).
 */
export const closedRunOf = (run, standing, nowIso) => {
  const endedAt = run.endedAt ?? standing.stop?.at ?? nowIso;
  return { ...run, open: false, day: etDateOf(endedAt), endedAt, stop: standing.stop ?? null, wait: null, finished: standing.finished };
};

/**
 * A run that is over with no finished plan: the one a day gives back (rulings answer 7). Read from its sessions as they
 * stand, never from what the close stored: a run that is over and not yet closed counts, and a plan finished after the
 * close counts too (review B-7, B-8).
 */
export function ranEmpty({ origin, siblings = [], nowMs }) {
  const at = runStandingOf({ origin, siblings, nowMs });
  return at.over && at.finished === 0;
}

/**
 * What an advance does next (ruling 3.2: the server decides): nothing (the run is over), open the forms (the first look
 * ended with a company; no model call), or one step of each form that can move.
 */
export function runMovesOf({ origin, siblings = [], nowMs }) {
  const at = runStandingOf({ origin, siblings, nowMs });
  if (at.over) return { kind: 'none', at, sessions: [] };
  if (at.phase === 'choose') return { kind: 'open', at, sessions: [] };
  return { kind: 'step', at, sessions: (at.phase === 'forms' ? at.forms : [origin]).filter((s) => movableIn(origin.run, s)) };
}

// ── what the player is sent (the contract, section 2) ───────────────────────

/** Why a form of the run did not finish, in a line. */
function notFinishedLineOf(s, at, run) {
  const form = s.form;
  if (form.state === 'running' && s.status !== 'open') return PLAN_CLOSED;
  if (canMove(s) && gaveUpOn(run, s)) return PLAN_GAVE_UP;
  if (canMove(s) && at.stop) return at.stop.code === 'month' ? PLAN_STOPPED_MONTH : PLAN_STOPPED_WEEK;
  if (noted(form, 'steps_failed') || noted(form, 'searches_spent')) return PLAN_FAILED_TWICE;
  return PLAN_PART_MISSING;
}

function formViewOf(s, at, run) {
  const form = s.form;
  const state = form.state === 'complete' ? 'finished' : !at.over && movableIn(run, s) ? 'running' : 'not_finished';
  return {
    sessionId: s.sessionId,
    symbol: form.choice.symbol,
    name: form.choice.name ?? form.choice.symbol,
    state,
    parts: FORM_FIELDS.map((key) => ({ key, state: form.fields?.[key]?.state === 'filled' ? 'filled' : 'not_verified' })),
    line: state === 'not_finished' ? notFinishedLineOf(s, at, run) : null,
  };
}

/** The player's words got no reading (formRoute.js `overrode`): their read failed, or its answer could not be used. Any words are then researched as an idea. */
const NO_READING = ['read_failed', 'unrecognised'];

/**
 * Did the research look, to this form's end, with nothing failed on the way that could have cost it a company or a part? Its
 * parts read the same when something did, so the form's own record is asked, and only a yes that it shows is one. A plan's form
 * holds a copy of the first look's record, which is asked with its own:
 *   - its steps did not end it (its own two notes), and the player's words got a reading;
 *   - in the pass it ended in, a step searched, and no search failed: a step goes on without one, and the model answers with
 *     nothing in front of it;
 *   - no search was lost with a step that failed. Such a step is run again, but with a search only while one is left (form.js
 *     formStepKindOf), so it is lost when no search of its pass went through after it;
 *   - the last close was read, or a later step filled the wrong-if all the same; and the market calendar had a day.
 * The earnings dates are not asked for: without them the check day is the first one all the same (formSchedule.js nextCheckOf).
 */
function lookedToItsEnd(form) {
  if (noted(form, 'steps_failed') || noted(form, 'searches_spent') || NO_READING.includes(form?.route?.overrode)) return false;
  const steps = form?.steps ?? [];
  const searched = steps.filter((step) => step.searched === true);
  if (!searched.some((step) => step.pass === form.pass) || searched.some((step) => step.searchFailed === true)) return false;
  const lost = (step) => step.searched === true && !searched.some((later) => later.pass === step.pass && later.at >= step.at);
  if ((form.failedSteps ?? []).some(lost)) return false;
  const { wrongIf, nextCheck } = form.fields ?? {};
  if (wrongIf?.state !== 'filled' && steps.some((step) => step.closeFailed === true)) return false;
  return !(nextCheck?.what && !nextCheck.date);
}

/**
 * How a run that ended with no form ended: its code (RUN_ENDINGS) and its line, picked together. The code is the stricter of
 * the two: when a part of the first look failed it says so, where the line says only that no company was found. A
 * `none` form shows its own fixed line (formRoute.js), never the model's. `named`: the companies the run names, only in
 * the last ending here, the one ending that may name any; its line speaks of them.
 */
function noFormEndingOf(origin, at) {
  const form = origin.form;
  // words nothing can be researched for: the run's own line for the read's kind (rulings of 23 Dec, section 3), never the
  // form's stored line, which says "I" (formWords.js FORM_NONE_LINES), and never the model's
  if (form?.blocked === 'not_researchable') return { code: 'not_researchable', line: Object.hasOwn(RUN_NONE_LINES, form.route?.noneKind) ? RUN_NONE_LINES[form.route.noneKind] : RUN_NOTHING_FOUND };
  const noCompany = lookedToItsEnd(form) ? 'no_company' : 'first_look_failed';
  // an area's line is the form's own; an idea's is the run's (the founder's line of 30 Dec 2026), never the form's "money flow" one
  if (form?.blocked === 'no_listed_company') return { code: noCompany, line: isDirectionForm(form) ? FORM_NO_AREA_SELLER : RUN_NO_LISTED_COMPANY };
  if (noted(form, 'steps_failed') || noted(form, 'searches_spent')) return { code: 'first_look_failed', line: RUN_FIRST_LOOK_FAILED };
  // its first look was still running: the player closed it, or the run gave its step up
  if (form?.state === 'running' && origin.status !== 'open') return { code: 'closed', line: RUN_CLOSED };
  if (gaveUpOn(origin.run, origin)) return { code: 'first_look_failed', line: RUN_FIRST_LOOK_FAILED };
  // any way here but the last has a line and no known reason
  if (at.phase !== 'choose' || candidatesOf(form).length > 0) return { code: 'no_plan', line: RUN_NOTHING_FOUND };
  // the first look came to its choice with nothing to choose from; it may have found companies of the area all the same
  const named = namedViewOf(origin.run, origin.userId);
  return { code: noCompany, line: named.length === 0 ? RUN_NOTHING_FOUND : named.length === 1 ? RUN_FOUND_ONE : RUN_FOUND_SEVERAL, named };
}

/** The companies a run that is over names, as the screens read them: a list, empty when there is none; null for a run that ended in a way that names none. */
const namedOf = ({ origin, at }) => (at.state === 'done' && at.forms.length === 0 ? noFormEndingOf(origin, at).named ?? null : null);
/** Did it end the one way that may name companies? The write that closes a run asks this before it looks for any (store.js settleRun). */
export const mayName = ({ origin, at }) => namedOf({ origin, at }) !== null;

/** How a run that is over ended (RUN_ENDINGS), or null while it goes on. Its branches are messageOf's own, in the same order. */
function endingOf({ origin, at }) {
  if (at.state === 'stopped') return at.stop.code === 'month' ? 'month' : 'week';
  if (at.state !== 'done') return null;
  if (at.forms.length === 0) return noFormEndingOf(origin, at).code;
  if (at.finished > 0) return at.finished < at.forms.length ? 'some_finished' : 'all_finished';
  // PLAN_PART_MISSING is also the line of a plan no other reason was found for, so the plan's own end is asked as well
  const partMissing = (s) => s.form.state === 'incomplete' && notFinishedLineOf(s, at, origin.run) === PLAN_PART_MISSING && lookedToItsEnd(s.form);
  return at.forms.every(partMissing) ? 'nothing_verified' : 'none_finished';
}

function messageOf({ origin, at, forms, nowMs, givenBack }) {
  const run = origin.run;
  // The month stops a run with one of two lines, by whether a plan of that run has finished (the founder's ruling of
  // 23 Dec 2026, question 2): with none finished, wherever the month stopped it (its first look, the opening of its
  // plans, a plan's own step), "What they finished is kept" would be untrue, so it says the run stopped before a plan
  // was made; with at least one finished it keeps the line of 22 Dec.
  if (at.state === 'stopped') {
    if (at.stop.code !== 'month') return RUN_STOPPED_WEEK;
    return at.finished === 0 ? RUN_STOPPED_MONTH_NO_PLAN : RUN_STOPPED_MONTH;
  }
  if (at.state === 'done') {
    if (forms.length === 0) return noFormEndingOf(origin, at).line;
    if (at.finished === 0) return givenBack === true ? RUN_NONE_FINISHED_GIVEN_BACK : RUN_NONE_FINISHED;
    return at.finished < forms.length ? runSomeFinishedLineOf({ finished: at.finished, of: forms.length }) : null;
  }
  // a pause for the day has cleared by itself once the Eastern day has turned; a pause with no known end stays
  if (run.wait?.code === 'day' && etDateOf(run.wait.at) === etDateOf(new Date(nowMs).toISOString())) return RUN_PAUSED_TODAY;
  if (run.wait?.code === 'paused') return RUN_PAUSED;
  // the companies the research found: said only when the run opened the forms itself. A player's own pick on the older
  // form's screen (still accepted, rulings answer 13) makes a run of that one plan, and no line says what was found.
  if (at.state === 'filling' && isDirectionForm(origin.form) && Array.isArray(run.forms)) {
    const leftOut = Array.isArray(run.leftOut) ? run.leftOut.length : 0;
    if (leftOut > 0) return runFewerLineOf({ found: forms.length + leftOut, opened: forms.length, leftOut });
    return forms.length === 1 ? RUN_FAN_ONE : runFanAllLineOf({ found: forms.length });
  }
  return null;
}

const latestOf = (sessions) => sessions.map((s) => s?.updatedAt).filter((t) => typeof t === 'string').sort().pop() ?? null;

/**
 * The run as the screens read it: every field of the contract's section 2, by name, and nothing else. `finishesAlone`
 * is true only with the job's switch on (jobGate.js), and not for a run the job gave up (jobGaveUp). `startedFrom`: where the
 * direction started, or null (startedFrom.js). `ending`: how it ended, by code, or null while it goes on (RUN_ENDINGS).
 * `named`: the companies a run that came to no plan names, each with what a tap on it writes (named.js); a run that names
 * none has no such field.
 * `note`: a line for this one answer (the start the give-back let in).
 * `givenBack`: whether the day gave this run's count back (the caller works it out only for a run that ended with
 * forms and none finished; null reads as not).
 */
export function runViewOf({ origin, siblings = [], nowMs, note = null, givenBack = null }) {
  const run = origin.run;
  const at = runStandingOf({ origin, siblings, nowMs });
  const forms = at.forms.map((s) => formViewOf(s, at, run));
  const named = namedOf({ origin, at }) ?? [];
  return {
    runId: run.id,
    direction: typeof origin.entry?.observation === 'string' ? origin.entry.observation : '',
    startedFrom: startedFromOf(origin.startedFrom),
    state: at.state,
    startedAt: run.startedAt,
    endedAt: at.over ? run.endedAt ?? at.stop?.at ?? latestOf([origin, ...siblings]) : null,
    movedAt: run.movedAt,
    finishesAlone: finishesAloneOn() && !jobGaveUp(run),
    forms,
    leftOut: (Array.isArray(run.leftOut) ? run.leftOut : []).map(({ symbol, name }) => ({ symbol, name: name ?? symbol, line: RUN_LEFT_OUT })),
    finished: at.finished,
    ending: endingOf({ origin, at }),
    message: note ?? messageOf({ origin, at, forms, nowMs, givenBack }),
    ...(named.length > 0 ? { named } : {}),
  };
}

// ── the run in the server's log (session 2) ─────────────────────────────────

/** How every log line of a run operation starts: the words to search the log for. */
export const RUN_LOG_PREFIX = '[direction-plans] run';

/**
 * One line for the server's log at each run operation (the go of 23 Dec 2026, section 4, point 6: the founder's first
 * live run is checked by these lines). Ids, codes and counts only: never a word the player typed, a company, or a
 * line a player reads.
 *   op                 'start' or 'advance'
 *   view               the run as the screens read it (runViewOf)
 *   origin, siblings   the run's sessions, for what the view does not say: the forms the run gave up, and why it stopped
 *   steps              an advance's step endings, by code (advance.js: moved, stuck, busy, day, paused, month)
 */
export function runLogLineOf({ op, view, origin, siblings = [], steps = [], busy = false, replay = false }) {
  return `${RUN_LOG_PREFIX} ${JSON.stringify({
    op,
    runId: view.runId,
    state: view.state,
    forms: view.forms.length,
    finished: view.finished,
    notFinished: view.forms.filter((f) => f.state === 'not_finished').length,
    leftOut: view.leftOut.length,
    ...(view.named ? { named: view.named.length } : {}),
    gaveUp: [origin, ...siblings].filter((s) => gaveUpOn(origin?.run, s)).length,
    stop: origin?.run?.stop?.code ?? null,
    closed: view.endedAt !== null,
    steps,
    busy,
    replay,
  })}`;
}
