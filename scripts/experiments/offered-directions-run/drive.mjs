// scripts/experiments/offered-directions-run/drive.mjs
//
// Offered directions (pilot build S2), the run stop — ONE FORM: a text opened as the player's words, its read, and its
// area step, through the route's own handler, on a fresh in-memory store. The form ends after the area step (the plan
// thread's ruling 8 of 23 Dec 2026): no link step, no choice, no plan.
//
// What the form stored is read back from the in-memory store, never from the answer alone: the answer leaves out the
// model's own line on how it read the words.

import { seam, resetRecording } from './seams.mjs';

/** A response the handler writes into. */
export const resOf = () => {
  const r = { statusCode: null, body: null, headers: {} };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  r.end = () => r;
  return r;
};

const sendOf = (s) => ({
  n: s.n, model: s.model, sent: s.sent, notSent: s.notSent ?? null, bodySha256: s.bodySha256, bodyBytes: s.bodyBytes, largestUsd: s.largestUsd,
  usage: s.response?.usage ?? null, chargedUsd: s.response?.chargedUsd ?? s.error?.chargedUsd ?? 0, stopReason: s.response?.stopReason ?? null,
  error: s.error ? { status: s.error.status, name: s.error.name, message: s.error.message, halted: s.error.halted ?? null } : null, text: s.response?.text ?? null,
});
const searchOf = (s) => ({
  n: s.n, sent: s.sent, notSent: s.notSent ?? null, bodySha256: s.bodySha256, query: s.query, results: s.results ?? null,
  reportedUsd: s.reportedUsd ?? null, chargedUsd: s.chargedUsd ?? 0, error: s.error ?? null,
});
const whyNotSent = (sends, searches) => searches.find((s) => s.notSent)?.notSent ?? sends.find((s) => s.notSent)?.notSent ?? null;
/** A reason as part of a stop's name: letters, digits and underscores only. */
const word = (why) => String(why ?? 'unknown').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'unknown';

/**
 * Run one form.
 * @param {object} deps  handler, resetUidRateLimits, makeDb (a fresh in-memory store), mintId, sessionsCollection
 * @param {{ entry: { id: string, text: string }, run: number }} what
 * @returns {Promise<object>} the form's record. `stop` says where it ended:
 *   after_area_step            the read and the area step both ran
 *   not_read_as_a_direction    the read ran, gave a reading, and the route was not a direction: nothing more is sent
 *   anything else              the form did not run whole, and says why:
 *     read_failed_<why>        the read gave no reading (a timeout, a refusal, a reply cut off or unreadable). The route
 *                              files such a form as an idea; that is a failed call, not the model's reading of the text
 *     area_step_failed_<why>   the area step's call failed and the form recorded it as a failed step (the route stores
 *                              the reason on that step as `failed`, and answers it as `reason`)
 *     not_run_…, …_not_sent_…, open_refused_…, opened_with_no_read, read_<status>…, area_…, first_step_was_…
 */
export async function runForm(deps, { entry, run }) {
  const { handler, resetUidRateLimits, makeDb, mintId, sessionsCollection } = deps;
  const db = makeDb();
  seam.db = db;
  seam.text = entry.text;
  resetRecording();
  const post = async (body) => { resetUidRateLimits(); const r = resOf(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
  const storedForm = async (sessionId) => (await db.collection(sessionsCollection).doc(String(sessionId)).get()).data()?.form ?? null;
  const t0 = Date.now();
  const rec = { id: entry.id, text: entry.text, run, startedAt: new Date(t0).toISOString(), finishedAt: null, elapsedMs: null, open: null, read: null, area: null, stored: null, stop: null };
  const done = (stop) => {
    rec.stop = stop;
    rec.finishedAt = new Date().toISOString();
    rec.elapsedMs = Date.now() - t0;
    rec.marketAsks = seam.marketAsks;
    rec.sends = seam.sends.map(sendOf);
    rec.searches = seam.searches.map(searchOf);
    rec.chargedUsd = Math.round([...rec.sends, ...rec.searches].reduce((a, s) => a + (s.chargedUsd || 0), 0) * 1e6) / 1e6;
    return rec;
  };
  if (seam.halt) return done(`not_run_${seam.halt}`);

  // 1. the open: the text as the player's words (no model call, no search)
  const opened = await post({ action: 'form', op: 'open', requestId: mintId(), text: entry.text });
  const ob = opened.body ?? {};
  rec.open = {
    status: opened.statusCode, error: ob.error ?? null, reason: ob.reason ?? null, sessionId: ob.session?.sessionId ?? null, universe: ob.session?.universe ?? null,
    list: ob.form?.list ?? null, read: ob.form?.input?.read ?? null, routeState: ob.form?.route?.state ?? null, sendsDuringOpen: seam.sends.length + seam.searches.length,
  };
  if (opened.statusCode !== 200 || !ob.session?.sessionId) return done(`open_refused_${ob.error ?? opened.statusCode}`);
  const sessionId = ob.session.sessionId;
  // a text that does not open as a sentence waiting for its read (a ticker, a company's name) has no read to send
  if (ob.form?.route?.state !== 'unread') return done('opened_with_no_read');

  // 2. the read (one model call, no search)
  const r1 = await post({ action: 'form', op: 'step', sessionId, stepId: mintId() });
  const b1 = r1.body ?? {};
  let form = await storedForm(sessionId);
  const readSends = [...seam.sends];
  rec.read = {
    status: r1.statusCode, error: b1.error ?? null, reason: b1.reason ?? null, route: form?.route ?? null,
    sent: readSends.filter((s) => s.sent).length, notSent: whyNotSent(readSends, seam.searches), searches: seam.searches.length,
  };
  if (rec.read.notSent) return done(`read_not_sent_${rec.read.notSent}`);
  if (r1.statusCode !== 200) return done(`read_${r1.statusCode}${b1.reason ? `_${b1.reason}` : ''}`);
  // a read that gave no reading answers 200 and files the form as an idea: that is a failed call, never "not a direction"
  const route = form?.route ?? null;
  if (!route || route.state !== 'read') return done('read_left_no_route');
  if (route.failed || route.overrode === 'read_failed') return done(`read_failed_${word(route.failed)}`);
  if (route.kind !== 'direction') return done('not_read_as_a_direction');

  // 3. the area step (one search, then one model call): the first step of a direction's form
  const markSends = seam.sends.length;
  const markSearches = seam.searches.length;
  const r2 = await post({ action: 'form', op: 'step', sessionId, stepId: mintId() });
  const b2 = r2.body ?? {};
  form = await storedForm(sessionId);
  const failed = b2.error === 'step_failed';
  const last = (failed ? form?.failedSteps?.at(-1) : form?.steps?.at(-1)) ?? null;
  const kind = last?.kind ?? null;
  const areaSends = seam.sends.slice(markSends);
  const areaSearches = seam.searches.slice(markSearches);
  rec.area = {
    status: r2.statusCode, error: b2.error ?? null, reason: b2.reason ?? null, failed, kind, failedWhy: failed ? (last?.failed ?? b2.reason ?? null) : null,
    sent: areaSends.filter((s) => s.sent).length, searchesSent: areaSearches.filter((s) => s.sent).length, notSent: whyNotSent(areaSends, areaSearches),
  };
  rec.stored = form ? {
    state: form.state ?? null, next: form.next ?? null, pass: form.pass ?? null, list: form.list ?? null, searches: form.searches ?? null, stepsUsed: form.stepsUsed ?? null,
    route: form.route ?? null, candidates: form.candidates ?? [], pending: form.pending ?? [], context: form.context ?? [], areaSellers: form.areaSellers ?? null,
    notes: form.notes ?? [], steps: (form.steps ?? []).map((s) => ({ kind: s.kind ?? null, pass: s.pass ?? null })), failedSteps: (form.failedSteps ?? []).map((s) => ({ kind: s.kind ?? null, failed: s.failed ?? null })),
  } : null;
  if (rec.area.notSent) return done(`area_not_sent_${rec.area.notSent}`);
  if (r2.statusCode !== 200 && !failed) return done(`area_${b2.error ?? r2.statusCode}${b2.reason ? `_${b2.reason}` : ''}`);
  if (kind !== 'area') return done(`first_step_was_${kind ?? 'unknown'}`);
  return done(failed ? `area_step_failed_${word(rec.area.failedWhy)}` : 'after_area_step');
}
