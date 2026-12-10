// scripts/experiments/agent-evals/e2-research-exam/formHarness.mjs
//
// The research form's exam — ONE FORM THROUGH THE ROUTE, IN-PROCESS (beta task 1.2, section 3), beside harness.mjs and on
// its seams: the route's own handler on a fresh in-memory store, the per-uid limiter cleared before every request.
//
//   1. `form` op `open` with the case's words (a sentence, or a ticker-first case). A research-list ticker case opens
//      with the research stamp: the founder-list setting the stamp reads (playerList.js) names the exam's player around
//      the open only, and the record says so.
//   2. `form` op `step`, one step a request (ruling R2), until the form is done. When the form asks for the choice the
//      scripted player confirms the agent's own pick (`choice: { agent: true }`): it never picks a context name. A form
//      that offers no candidate stops there (`no_candidate`): there is nothing for the agent to choose.
//   3. A read (GET with `sessionId`) and the store as it stands, as harness.mjs keeps them.
//
// The record has the shape harness.mjs writes (open, question, steps with their sends, searches and shadow records,
// final, stored, stop), so counts.mjs reads it the same way; `driver: 'form'` marks it.

import { finish, cutOf, resOf, markOf, since, sendsSummaryOf, searchesSummaryOf, logsSummaryOf, RECORD_SCHEMA } from './harness.mjs';
import { seam, resetRecording } from './seams.mjs';
import { PLAYER_UID } from './definitions.mjs';
import { FORM_ACTION_WORST, FORM_ATTEMPTS_MAX } from './formDefinitions.mjs';
import { PRACTICE_FIELD_FOUNDER_ENV } from '../../../../api/_utils/practiceField/playerList.js';

export const FORM_DRIVER = 'form';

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
 * list). Returns the record and, apart, every request body sent.
 */
export async function runFormInvestigation(deps, { caseRow, run, mode, runMode = null }) {
  const { handler, resetUidRateLimits, readInvestigation, makeDb, mintId, canAct } = deps;
  const uid = deps.uid ?? PLAYER_UID;
  const db = makeDb();
  seam.db = db;
  seam.uid = uid;
  resetRecording();
  const post = async (body) => { resetUidRateLimits(); const r = resOf(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
  const get = async (query) => { resetUidRateLimits(); const r = resOf(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return r; };
  const t0 = Date.now();
  const researchList = caseRow.list === 'research';
  const rec = {
    schema: RECORD_SCHEMA, driver: FORM_DRIVER, caseId: caseRow.id, type: caseRow.type, run, mode, runMode, sentence: caseRow.sentence, player: uid,
    researchList, startedAt: new Date(t0).toISOString(), finishedAt: null, open: null,
    question: { sent: false, notSent: 'form_path', text: null }, steps: [], taps: [], final: null, stored: null, stop: null, errors: [],
  };

  // 1. the open: a ticker or a sentence (no model call, no search)
  let mark = markOf();
  const open = () => post({ action: 'form', op: 'open', requestId: mintId(), text: caseRow.sentence });
  const opened = researchList ? await withFounderList(uid, open) : await open();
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

  // 2. one step a request until the form is done
  for (let k = 1; k <= FORM_ATTEMPTS_MAX; k += 1) {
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
      validation: [], formAfter: b.form ?? null,
    });
    rec.requests = [...(rec.requests ?? []), ...got.sends.map((x) => ({ action: 'form_step', stepN: k, kind, ...x }))];
    rec.searchRequests = [...(rec.searchRequests ?? []), ...got.searches.map((x) => ({ stepN: k, ...x }))];
    if (b.form) form = b.form;
    if (r.statusCode !== 200 && !failed) { rec.stop = `step_refused_${b.error ?? r.statusCode}${b.reason ? `_${b.reason}` : ''}`; break; }
    const cut = cutOf(got);
    if (cut) { rec.stop = cut; break; }
  }
  if (!rec.stop) rec.stop = form?.state !== 'running' || form?.next === 'done' ? `form_${form?.state}` : 'attempts_max';
  return finish(rec, t0, { get, readInvestigation, db, sessionId, uid });
}
