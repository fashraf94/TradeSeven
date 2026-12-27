// scripts/experiments/agent-evals/e2-research-exam/formHarness.mjs
//
// The research form's exam — ONE FORM THROUGH THE ROUTE, IN-PROCESS (beta task 1.2, section 3), beside harness.mjs and on
// its seams: the route's own handler on a fresh in-memory store, the per-uid limiter cleared before every request.
//
//   1. `form` op `open` with the case's words (a sentence, or a ticker-first case). A research-list ticker case opens
//      with the research stamp: the founder-list setting the stamp reads (playerList.js) names the exam's player around
//      the open only, and the record says so. A research-list sitting (beta task 1.3, `list: 'research'`) opens every
//      case on the research list: the wider list's switch is held at 'on' for it (mocks.mjs formFlags), so the route's
//      own researchListFor stamps the open, as production will at 'on'. A form of it that opened without the stamp stops
//      before any step (nothing is spent), and one whose step ran off the research list (its prompt without the research
//      rule, or its answer off the list) stops there: the run halts on either (run.mjs). A refused open is not counted,
//      as on any sitting.
//   2. `form` op `step`, one step a request (ruling R2), until the form is done. When the form asks for the choice the
//      scripted player confirms the agent's own pick (`choice: { agent: true }`): it never picks a context name. A form
//      that offers no candidate stops there (`no_candidate`): there is nothing for the agent to choose.
//   3. A read (GET with `sessionId`) and the store as it stands, as harness.mjs keeps them.
//
// The record has the shape harness.mjs writes (open, question, steps with their sends, searches and shadow records,
// final, stored, stop), so counts.mjs reads it the same way; `driver: 'form'` marks it.
//
// Beta task 1.5: a sentence form's first request is its read (the route's readStep: one model call, no search, no step
// of the form's). The driver sends it before its loop of steps and records it apart, as `read` (marked `kind: 'read'`,
// with the route block the read stored), never in `steps`: every count of model steps reads `steps` only, so none of
// them sees it, and the steps keep their numbers. Its model requests are in the record's requests at `stepN: 0`. A read
// that answers anything but 200 ends the form there (`read_<status>`). A failed read answers 200 (the form is an idea):
// its unanswered call never cuts the form, as a step's would. `readOnly` (every form of the read-a and read-b sittings;
// and, in a sitting that takes its forms through the whole form, the one form of a case that asks for it with
// `stopAfter: 'read'`, run.mjs): the form stops after its read (`read_only`).

import { finish, cutOf, resOf, markOf, since, sendsSummaryOf, searchesSummaryOf, logsSummaryOf, RECORD_SCHEMA } from './harness.mjs';
import { seam, resetRecording } from './seams.mjs';
import { PLAYER_UID } from './definitions.mjs';
import { FORM_ACTION_WORST, FORM_STEP_ATTEMPTS_MAX } from './formDefinitions.mjs';
import { PRACTICE_FIELD_FOUNDER_ENV } from '../../../../api/_utils/practiceField/playerList.js';
import { RESEARCH_STAMP } from '../../../../api/_utils/sharedResearch/sessionUniverse.js';
import { SESSIONS_COLLECTION } from '../../../../api/_utils/sharedResearch/session.js';
import { RESEARCH_NAMES_RULE } from '../../../../api/_utils/sharedResearch/stepPrompt.js';

export const FORM_DRIVER = 'form';

/** A model request's system prompt as text (a string, or text blocks). */
const systemTextOf = (body) => (typeof body?.system === 'string' ? body.system
  : Array.isArray(body?.system) ? body.system.map((b) => (typeof b?.text === 'string' ? b.text : '')).join('\n') : '');

/**
 * Did this step run on the research list (beta task 1.3, the declaration's section 2: the list holds "for every step of
 * every form, not only the open")? The route reads each step's list from the session (`universeOf(session)`) into the
 * step's prompt and its checks alike, and the prompt carries the research rule (formPrompt.js RESEARCH_NAMES_RULE) on
 * the research list only: true when every model request of the step carries it, false when one does not, null when the
 * step sent no model request (nothing to read).
 */
export const researchRuleOf = (sends) => {
  const bodies = (sends ?? []).filter((x) => x?.body);
  return bodies.length ? bodies.every((x) => systemTextOf(x.body).includes(RESEARCH_NAMES_RULE)) : null;
};

/** Run `fn` with the founder-list setting naming `uid` (and nobody else), then put the setting back as it was. */
async function withFounderList(uid, fn) {
  const had = Object.prototype.hasOwnProperty.call(process.env, PRACTICE_FIELD_FOUNDER_ENV);
  const was = process.env[PRACTICE_FIELD_FOUNDER_ENV];
  process.env[PRACTICE_FIELD_FOUNDER_ENV] = uid;
  try {
    return await fn();
  } finally {
    if (had) process.env[PRACTICE_FIELD_FOUNDER_ENV] = was;
    else delete process.env[PRACTICE_FIELD_FOUNDER_ENV];
  }
}

/** The kind of the step a response settled (its last step, or its last failed attempt). */
const kindOf = (form, failed) => (failed ? form?.failedSteps?.at(-1)?.kind : form?.steps?.at(-1)?.kind) ?? null;

/**
 * One form. `deps`: as harness.mjs runInvestigation's (handler, resetUidRateLimits, readInvestigation, makeDb, mintId,
 * canAct). `caseRow`: a case of cases.json (or the fresh pack) or a ticker case (`list: 'research'` opens on the research
 * list). `list`: the sitting's list (beta task 1.3: 'research' for a research-list sitting, every case on it). Returns
 * the record and, apart, every request body sent.
 */
export async function runFormInvestigation(deps, { caseRow, run, mode, runMode = null, list = null, readOnly = false, stopOn504 = false }) {
  const { handler, resetUidRateLimits, readInvestigation, makeDb, mintId, canAct } = deps;
  const uid = deps.uid ?? PLAYER_UID;
  const db = makeDb();
  seam.db = db;
  seam.uid = uid;
  resetRecording();
  const post = async (body) => { resetUidRateLimits(); const r = resOf(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
  const get = async (query) => { resetUidRateLimits(); const r = resOf(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return r; };
  const t0 = Date.now();
  // the list this form is meant to run on: a research-list ticker case, or any case of a research-list sitting. The
  // counts read the stamp the record actually got (formCounts.mjs), never this
  const researchSitting = list === 'research';
  const researchList = caseRow.list === 'research' || researchSitting;
  const rec = {
    schema: RECORD_SCHEMA, driver: FORM_DRIVER, caseId: caseRow.id, type: caseRow.type, run, mode, runMode, sentence: caseRow.sentence, player: uid,
    researchList, ...(researchSitting ? { sittingList: list } : {}), startedAt: new Date(t0).toISOString(), finishedAt: null, open: null,
    question: { sent: false, notSent: 'form_path', text: null }, steps: [], taps: [], final: null, stored: null, stop: null, errors: [],
  };

  // 1. the open: a ticker or a sentence (no model call, no search)
  let mark = markOf();
  const open = () => post({ action: 'form', op: 'open', requestId: mintId(), text: caseRow.sentence });
  // a research-list ticker case on a game-list sitting takes the stamp through the founder list; a research-list sitting
  // needs no founder list (its held switch stamps every open)
  const opened = caseRow.list === 'research' && !researchSitting ? await withFounderList(uid, open) : await open();
  const ob = opened.body ?? {};
  rec.open = {
    status: opened.statusCode, error: ob.error ?? null, reason: ob.reason ?? null, sessionId: ob.session?.sessionId ?? null, shape: ob.session?.shape ?? null,
    universe: ob.session?.universe ?? null, recordQuestion: ob.record?.question ?? null, form: ob.form ?? null, sendsDuringOpen: since(mark).sends.length,
  };
  if (opened.statusCode !== 200 || !ob.session?.sessionId) {
    rec.stop = `open_refused_${ob.error ?? opened.statusCode}`;
    return finish(rec, t0);
  }
  const sessionId = ob.session.sessionId;
  let form = ob.form;
  // beta task 1.3: a form of a research-list sitting that did not open on the research list stops here, before any step
  if (researchSitting && (rec.open.universe !== RESEARCH_STAMP || form?.list !== 'research')) {
    rec.stop = 'research_list_not_held_open';
    return finish(rec, t0, { get, readInvestigation, db, sessionId, uid });
  }

  // 1b. beta task 1.5: a sentence form's read, before any step (its own request; its call never cuts the form)
  if (form?.route?.state === 'unread') {
    const why = canAct('form_read');
    if (why) {
      rec.read = { n: 0, kind: 'read', goal: 'form_read', sent: false, notSent: why };
      rec.stop = `not_sent_${why}`;
      return finish(rec, t0, { get, readInvestigation, db, sessionId, uid });
    }
    mark = markOf();
    const stepId = mintId();
    const started = Date.now();
    const r = await post({ action: 'form', op: 'step', sessionId, stepId });
    const got = since(mark);
    const b = r.body ?? {};
    // the route block as stored: the answer leaves out the model's own line (review DWA-2), which read-a keeps
    const storedRoute = b.form?.route ? (await db.collection(SESSIONS_COLLECTION).doc(String(sessionId)).get()).data()?.form?.route ?? null : null;
    rec.read = {
      n: 0, kind: 'read', goal: 'form_read', stepId, sent: true, status: r.statusCode, error: b.error ?? null, reason: b.reason ?? null,
      elapsedMs: Date.now() - started, worst: FORM_ACTION_WORST.form_read, sends: sendsSummaryOf(got.sends), searches: searchesSummaryOf(got.searches),
      log: logsSummaryOf(got.logs), route: storedRoute, formAfter: b.form ?? null,
    };
    rec.requests = [...(rec.requests ?? []), ...got.sends.map((x) => ({ action: 'form_step', stepN: 0, kind: 'read', ...x }))];
    rec.searchRequests = [...(rec.searchRequests ?? []), ...got.searches.map((x) => ({ stepN: 0, ...x }))];
    if (b.form) form = b.form;
    if (researchSitting && b.form && b.form.list !== 'research') rec.stop = 'research_list_not_held_read';
    else if (r.statusCode !== 200) rec.stop = `read_${r.statusCode}${b.reason ? `_${b.reason}` : ''}`;
    // a halt, or a call the exam held back, cuts the read; its call that failed does not (the form is an idea)
    else rec.stop = cutOf({ searches: got.searches, sends: got.sends.filter((x) => !(x.sent && x.error)) });
    if (!rec.stop && readOnly) rec.stop = 'read_only';
    if (rec.stop) return finish(rec, t0, { get, readInvestigation, db, sessionId, uid });
  }
  // read-a sends the read alone: a form that opened with no read to send (a ticker-first input) sends nothing more
  if (readOnly) {
    rec.stop = 'no_read';
    return finish(rec, t0, { get, readInvestigation, db, sessionId, uid });
  }

  // 2. one step a request until the form is done
  for (let k = 1; k <= FORM_STEP_ATTEMPTS_MAX; k += 1) {
    if (form?.state !== 'running' || form?.next === 'done') { rec.stop = `form_${form?.state ?? 'unread'}`; break; }
    let choice = null;
    if (form.next === 'choose') {
      if (!(form.candidates ?? []).length) { rec.stop = 'no_candidate'; break; }
      choice = { agent: true };
    }
    const why = canAct('form_step');
    if (why) {
      rec.steps.push({ n: k, goal: 'form', choice, sent: false, notSent: why });
      rec.stop = `not_sent_${why}`;
      break;
    }
    mark = markOf();
    const stepId = mintId();
    const started = Date.now();
    const r = await post({ action: 'form', op: 'step', sessionId, stepId, ...(choice ? { choice } : {}) });
    const got = since(mark);
    const b = r.body ?? {};
    const failed = b.error === 'step_failed';
    const kind = r.statusCode === 200 ? kindOf(b.form, failed) : null;
    rec.steps.push({
      n: k, goal: kind ? `form_${kind}` : 'form', kind, choice, stepId, sent: true, status: r.statusCode, error: b.error ?? null, reason: b.reason ?? null,
      changed: b.changed ?? null, elapsedMs: Date.now() - started, worst: FORM_ACTION_WORST.form_step,
      sends: sendsSummaryOf(got.sends), searches: searchesSummaryOf(got.searches), log: logsSummaryOf(got.logs),
      validation: [], formAfter: b.form ?? null, ...(researchSitting ? { researchRule: researchRuleOf(got.sends) } : {}),
    });
    rec.requests = [...(rec.requests ?? []), ...got.sends.map((x) => ({ action: 'form_step', stepN: k, kind, ...x }))];
    rec.searchRequests = [...(rec.searchRequests ?? []), ...got.searches.map((x) => ({ stepN: k, ...x }))];
    if (b.form) form = b.form;
    // beta task 1.3: the research list holds at every step of a research-list sitting's form (the step's own prompt
    // carries the research rule, and its answer keeps the research list), or the form stops here
    if (researchSitting && (rec.steps.at(-1).researchRule === false || (b.form && b.form.list !== 'research'))) { rec.stop = `research_list_not_held_step_${k}`; break; }
    if (r.statusCode !== 200 && !failed) { rec.stop = `step_refused_${b.error ?? r.statusCode}${b.reason ? `_${b.reason}` : ''}`; break; }
    // beta task 1.5, the 504 rule (Q-E): on a sitting that sends a form again on any 504, the form is cut at its first
    // 504, whether or not a model call was made and whether or not a reply came: nothing more is spent on it (review DWB-1)
    if (stopOn504 && r.statusCode === 504) { rec.stop = `step_504${b.reason ? `_${b.reason}` : ''}`; break; }
    const cut = cutOf(got);
    if (cut) { rec.stop = cut; break; }
  }
  if (!rec.stop) rec.stop = form?.state !== 'running' || form?.next === 'done' ? `form_${form?.state}` : 'attempts_max';
  return finish(rec, t0, { get, readInvestigation, db, sessionId, uid });
}
