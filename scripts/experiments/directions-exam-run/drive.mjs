// scripts/experiments/directions-exam-run/drive.mjs
//
// The directions-3 exam's run — ONE CASE: a sentence as the player's words, driven through the route's own handler as a
// player's requests drive it, on a fresh in-memory store.
//
//   read, first_look, whole_run   the Plans tab's own two requests: `run` `start`, then `run` `advance` again and again.
//                                 Each advance is one move of the run: the read; a step of the first look; the opening of
//                                 the forms with their first steps; one step of every form that can move, side by side
//   filled_form                   the form's own requests: `form` `open`, then `form` `step`, with the agent's own pick
//                                 (the first candidate kept) where the form waits for a choice
//
// THE ROUTE IS THE READ'S, never the part's: whatever it says is recorded, and no case is sent again for it.
//
// WHERE EACH PART STOPS (the plan thread's go of 27 Dec 2026):
//   read          after its one advance, whatever came back.
//   first_look    when the form's candidates are stored, ON ANY ROUTE THAT OPENS A FORM, and before the forms open:
//                   direction    after the area step, or the link step where names waited for a link
//                   idea         after the find step, or the link step where names waited for a link
//                   one company  at the read: the company the read named IS the company the form keeps (it is stored as the
//                                form's choice there), and no later step of that route stores a candidate
//                   none         at the read: no form
// WORDS THAT ARE ONE COMPANY'S NAME OR SYMBOL AND NOTHING ELSE ("Deere & Company") get no read from the app: its code takes
// the company, and the form opens with that choice stored. So a read case has no read to make and a first look has its
// company already: both stop there, before any call.
//   whole_run     when nothing more can move the run.
//   filled_form   when the form is over; where no candidate was kept, there: a context company is never picked.
//
// THE READ THAT WAS CUT OFF. Only when NO reading came back because the read ran out of time (`aborted`: the call was
// cut at its deadline; `no_call`: no time was left to make it), the case is sent ONCE more, on a fresh store, decided
// before anything else is sent. The first try is kept beside the second and is not counted. Every other failed try is the
// app's own business: its next request goes on as the app does, and this harness adds no try of its own.
//
// What a form holds is read back from the in-memory store, never from an answer alone.

import { becameOf, resOf } from '../offered-directions-run/drive.mjs';
import { scrubKeys } from '../offered-directions-run/runtime.mjs';
import { haltOn, inCase, inForm, newCase, seam } from './seams.mjs';

/** No case takes more moves than this: a run's longest path is a read, two steps of the first look and seven of its forms. */
export const MOVES_MAX = 20;
/** A run whose request answers "busy" this many times in a row does not end here. */
const BUSY_MAX = 3;
/** The read's own failures that say its time ran out and no reading came back. Nothing else is sent again. */
export const CUT_OFF = Object.freeze(['aborted', 'no_call']);
export const readWasCutOff = (route) => route?.state === 'read' && CUT_OFF.includes(route.failed);

/** Did the app's code take the whole of the words as one listed company? Then no read was made, and none will be. */
export const takenFromTheWords = (form) => form?.input?.read === 'ticker';

const copy = (v) => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));

/**
 * Where a run-driven case stands for its part: the name of its stop, or null to go on. `at`: runStandingOf's answer for
 * the stored run; `moves`: the advances made. Asked before every advance, so no advance is made past a stop.
 */
export function stopOf(part, { origin, at, moves }) {
  const form = origin?.form;
  if (moves === 0 && takenFromTheWords(form) && (part === 'read' || part === 'first_look')) return 'company_taken_from_the_words';
  if (part === 'read') return moves >= 1 ? 'after_the_read' : null;
  if (part === 'whole_run') return at.over ? 'the_run_is_over' : null;
  if (part !== 'first_look') throw new Error('directions exam: this part is not driven as a run');
  if (at.phase === 'read' || at.phase === 'first') return at.over ? 'the_run_is_over' : null;
  if (at.phase === 'choose') return (form.candidates ?? []).length > 0 ? 'candidates_stored' : 'no_company_kept';
  if (at.phase === 'forms') return 'company_kept_at_the_read'; // one company: chosen by the read, before any form's step
  return form?.route?.kind === 'none' ? 'nothing_to_research' : 'ended_with_no_company';
}

/** What the pages need of the first look: the companies in play, and the facts on its record. */
const lookOf = ({ session, record }) => ({
  candidates: copy(session.form.candidates) ?? [], pending: copy(session.form.pending) ?? [], context: copy(session.form.context) ?? [],
  steps: (session.form.steps ?? []).map((s) => s.kind), findings: copy(record?.findings) ?? [],
});

/**
 * The companies in play after the first look's first step, and as they stand while no company is chosen yet: kept before
 * any form is filled over them. The last one is the first look's end. A read that names its one company chooses it there
 * and then (and so does code, where the words are one company's name): what the record held then is the whole of that
 * first look.
 */
function keepLookOf(tried, { session, record }) {
  if (session.form.choice && tried.firstLook) return;
  const look = lookOf({ session, record });
  if (look.steps.length > 0) tried.afterFirstStep ??= look;
  tried.firstLook = look;
}
const keepLook = async (deps, kase, tried, sessionId) => keepLookOf(tried, await deps.readInvestigation(kase.db, { uid: seam.uid, sessionId }));

/** One request to the route, as a function. */
async function ask(deps, tried, body) {
  deps.resetUidRateLimits();
  const res = resOf();
  const began = Date.now();
  const line = { op: `${body.action}.${body.op}`, status: null, error: null, reason: null, elapsedMs: null };
  tried.requests.push(line);
  try {
    await deps.handler({ method: 'POST', headers: {}, query: {}, body }, res);
  } catch (err) {
    line.error = 'threw';
    line.reason = scrubKeys(String(err?.message ?? err)).slice(0, 200);
  }
  line.elapsedMs = Date.now() - began;
  line.status = res.statusCode;
  if (res.body?.error) { line.error = String(res.body.error); line.reason = res.body.reason ? String(res.body.reason) : null; }
  return { status: res.statusCode, body: res.body ?? {}, threw: line.error === 'threw' };
}

const callsOf = (kase) => kase.sends.length + kase.searches.length;
const notSentIn = (kase) => [...kase.sends, ...kase.searches].some((s) => s.notSent);

/** The session's own list must be the wider one: the switch is held for the process, and this is what the app stored. */
function checkList(deps, session, tried) {
  tried.onTheWiderList = deps.isResearchSession(session);
  if (!tried.onTheWiderList) haltOn('not_on_the_wider_list');
  return tried.onTheWiderList;
}

/** Drive one try of a run-driven case. `mayResend`: stop at a cut-off read, before anything else is sent. */
async function tryAsRun(deps, kase, tried, { sentence, mayResend }) {
  const start = await ask(deps, tried, { action: 'run', op: 'start', requestId: deps.idOf(), text: sentence });
  const runId = start.body?.run?.runId;
  if (start.status !== 200 || !runId) return 'not_opened';
  const uid = seam.uid;
  let moves = 0;
  let busy = 0;
  let called = 0;
  tried.runId = runId;
  for (;;) {
    const read = await deps.readRun(kase.db, { uid, runId });
    const { origin, siblings } = read;
    if (moves === 0 && !checkList(deps, origin, tried)) return 'not_on_the_wider_list';
    const at = deps.runStandingOf({ origin, siblings, nowMs: Date.now() });
    if (moves === 1) tried.route = copy(origin.form.route);
    tried.sessionIds = [origin.sessionId, ...siblings.map((s) => s.sessionId)];
    if (moves > 0 || origin.form.choice) await keepLook(deps, kase, tried, origin.sessionId);
    if (mayResend && moves === 1 && !seam.halt && readWasCutOff(origin.form.route)) return 'read_cut_off';
    if (notSentIn(kase)) return 'cut_short';
    const stop = stopOf(kase.part, { origin, at, moves });
    if (stop) return stop;
    if (seam.halt) return 'cut_short';
    if (moves >= MOVES_MAX || busy >= BUSY_MAX) return 'did_not_end';
    // a run waits for good only when its last move made no call: a form the month could not take waits while the others go on
    if (origin.run.wait && moves > 0 && callsOf(kase) === called) { tried.waits = origin.run.wait.code; return 'did_not_end'; }
    called = callsOf(kase);
    kase.phase = at.phase === 'read' || at.phase === 'first' ? 'first_look' : 'form';
    const moved = await ask(deps, tried, { action: 'run', op: 'advance', runId });
    moves += 1;
    if (moved.status !== 200) return 'did_not_end';
    busy = moved.body.busy ? busy + 1 : 0;
    tried.view = copy(moved.body.run);
  }
}

/** Drive one try of a form-driven case. */
async function tryAsForm(deps, kase, tried, { sentence, mayResend }) {
  const open = await ask(deps, tried, { action: 'form', op: 'open', requestId: deps.idOf(), text: sentence });
  const sessionId = open.body?.session?.sessionId;
  if (open.status !== 200 || !sessionId) return 'not_opened';
  const uid = seam.uid;
  tried.sessionIds = [sessionId];
  let moves = 0;
  let refused = 0;
  for (;;) {
    const { session, record } = await deps.readInvestigation(kase.db, { uid, sessionId });
    const { form } = session;
    if (moves === 0 && !checkList(deps, session, tried)) return 'not_on_the_wider_list';
    if (moves === 1) tried.route = copy(form.route);
    if (moves > 0 || form.choice) keepLookOf(tried, { session, record });
    if (mayResend && moves === 1 && !seam.halt && readWasCutOff(form.route)) return 'read_cut_off';
    if (notSentIn(kase)) return 'cut_short';
    if (form.state !== 'running' || form.next === 'done') return form.route?.kind === 'none' ? 'nothing_to_research' : 'the_form_is_over';
    const choosing = form.next === 'choose';
    if (choosing && (form.candidates ?? []).length === 0) return 'no_company_kept';
    if (seam.halt) return 'cut_short';
    if (moves >= MOVES_MAX || refused >= BUSY_MAX) return 'did_not_end';
    kase.phase = choosing || form.choice ? 'form' : 'first_look';
    const stepId = deps.idOf();
    const moved = await inForm({ sessionId, stepId }, () => ask(deps, tried, { action: 'form', op: 'step', sessionId, stepId, ...(choosing ? { choice: { agent: true } } : {}) }));
    moves += 1;
    // a step that ran and failed is the app's own: the next request goes on from where the form stands
    refused = moved.status === 200 || moved.body?.error === 'step_failed' ? 0 : refused + 1;
  }
}

/** One try, on a store of its own: what was asked, what was sent, and what each session holds at the end. */
async function sitOnce(deps, { kase: c, run, attempt, mayResend }) {
  const env = deps.makeStore();
  const kase = newCase({ id: c.id, part: c.part, run, attempt, db: env.db });
  const tried = { attempt, startedAt: new Date().toISOString(), stop: null, route: null, afterFirstStep: null, firstLook: null, runId: null, sessionIds: [], view: null, waits: null, onTheWiderList: null, requests: [] };
  await inCase(kase, async () => {
    tried.stop = await (c.part === 'filled_form' ? tryAsForm : tryAsRun)(deps, kase, tried, { sentence: c.sentence, mayResend });
  });
  const forms = [];
  for (const sessionId of tried.sessionIds) {
    const { session, record } = await deps.readInvestigation(env.db, { uid: seam.uid, sessionId });
    forms.push({ sessionId, session: copy(session), findings: copy(record?.findings) ?? [], events: copy(env.eventsOf(sessionId)) ?? [] });
  }
  const first = forms[0]?.session ?? null;
  if (first) tried.route = copy(first.form.route);
  return {
    ...tried,
    // the player's words as the app stored them, compared with the case's: said only as yes or no
    asTyped: first ? first.entry?.observation === c.sentence : null,
    // what each name that waited for a link became, by the first look's own end
    became: becameOf(tried.afterFirstStep?.pending ?? [], tried.firstLook),
    forms, sends: kase.sends, searches: kase.searches, market: kase.market, elapsedMs: tried.requests.reduce((n, r) => n + (r.elapsedMs ?? 0), 0),
  };
}

/**
 * One sitting of one case: its first try, and the one more its read's cut-off gives it.
 * @param {object} deps
 *   handler, resetUidRateLimits     the route's own
 *   makeStore                       () => { db, eventsOf(sessionId) }: a fresh in-memory store
 *   readRun, runStandingOf          the app's own reads of a run
 *   readInvestigation               the app's own read of a session with its record
 *   isResearchSession               is a session on the wider list
 *   idOf                            () => a fresh id
 * @returns {Promise<object>} `counted`: the try that counts; `firstTry`: the one kept beside it, or null
 */
export async function sitCase(deps, { kase, run }) {
  const first = await sitOnce(deps, { kase, run, attempt: 1, mayResend: true });
  const again = first.stop === 'read_cut_off' && !seam.halt;
  const counted = again ? await sitOnce(deps, { kase, run, attempt: 2, mayResend: false }) : first;
  return { id: kase.id, part: kase.part, run, counted, firstTry: again ? first : null };
}
