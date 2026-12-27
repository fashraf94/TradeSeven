// scripts/experiments/offered-directions-run/drive.mjs
//
// Offered directions (pilot build S2), the run stop — ONE FORM: a text opened as the player's words, its read, its area
// step and, when names wait for a link, the one link step after it, through the route's own handler, on a fresh
// in-memory store.
//
// WHERE A FORM ENDS (the plan thread's ruling 8 of 23 Dec 2026, and its page of 24 Dec 2026, section 4). After the area
// step the route's own code is asked for the form's next step (form.js formStepKindOf, handed in). When it says `link`,
// that one step is driven too, through the same seams, tickets and ledger. A form with nothing waiting ends after the
// area step. No choice, no fill, no plan, and never a second link step.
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

/** What the record keeps of a stored form: where it stands, and the companies it holds. */
const storedOf = (form) => (form ? {
  state: form.state ?? null, next: form.next ?? null, pass: form.pass ?? null, list: form.list ?? null, searches: form.searches ?? null, stepsUsed: form.stepsUsed ?? null,
  route: form.route ?? null, candidates: form.candidates ?? [], pending: form.pending ?? [], context: form.context ?? [], areaSellers: form.areaSellers ?? null,
  notes: form.notes ?? [], steps: (form.steps ?? []).map((s) => ({ kind: s.kind ?? null, pass: s.pass ?? null })), failedSteps: (form.failedSteps ?? []).map((s) => ({ kind: s.kind ?? null, failed: s.failed ?? null })),
} : null);

const same = (a, b) => (a?.symbol && b?.symbol ? a.symbol === b.symbol : Boolean(a?.name) && a?.name === b?.name);

/**
 * What each name that waited for a link became, read from the form as it is stored after the link step:
 *   candidate       the form keeps it as a candidate; `code`: how its link was found
 *   still_waiting   it still waits for a link; `code`: why it waits
 *   context         it is context only; `code`: the form's reason code, with its detail ("unsupported:link_not_found")
 *   left_out        the form holds it nowhere (its context was full); `code`: context_over_cap when the form's notes say
 *                   so, else not_held
 * @param {Array<object>} waited  the names waiting before the link step (the form's `pending`)
 * @param {object|null} form      the form after it
 */
export function becameOf(waited, form) {
  return (waited ?? []).map((p) => {
    const row = (became, code) => ({ symbol: p.symbol ?? null, name: p.name ?? null, role: p.role ?? null, waitedFor: p.reason ?? null, became, code });
    const kept = (form?.candidates ?? []).find((c) => same(c, p));
    if (kept) return row('candidate', kept.linkFound ?? 'kept');
    const waits = (form?.pending ?? []).find((c) => same(c, p));
    if (waits) return row('still_waiting', waits.reason ?? 'waiting');
    const context = (form?.context ?? []).find((c) => same(c, p));
    if (context) return row('context', context.detail ? `${context.reason}:${context.detail}` : (context.reason ?? 'context'));
    return row('left_out', (form?.notes ?? []).some((n) => n?.code === 'context:over_cap') ? 'context_over_cap' : 'not_held');
  });
}

/**
 * Run one form.
 * @param {object} deps  handler, resetUidRateLimits, makeDb (a fresh in-memory store), mintId, sessionsCollection, and
 *   nextStepKindOf: the route's own answer to "what is this form's next step" (form.js formStepKindOf)
 * @param {{ entry: { id: string, text: string }, run: number }} what
 * @returns {Promise<object>} the form's record. `stop` says where it ended:
 *   after_area_step            the read and the area step both ran, and nothing waited for a link
 *   after_link_step            the read, the area step and the link step all ran
 *   not_read_as_a_direction    the read ran, gave a reading, and the route was not a direction: nothing more is sent
 *   anything else              the form did not run whole, and says why:
 *     read_failed_<why>        the read gave no reading (a timeout, a refusal, a reply cut off or unreadable). The route
 *                              files such a form as an idea; that is a failed call, not the model's reading of the text
 *     area_step_failed_<why>   the area step's call failed and the form recorded it as a failed step (the route stores
 *                              the reason on that step as `failed`, and answers it as `reason`)
 *     link_step_failed_<why>   the same for the link step. The area step ran, and its counts stand
 *     not_run_…, …_not_sent_…, open_refused_…, opened_with_no_read, read_<status>…, area_…, first_step_was_…, link_…,
 *     second_step_was_…
 * `stored` is the form after its last step; when a link step was driven, `afterArea` is the form as the area step left it.
 */
export async function runForm(deps, { entry, run }) {
  const { handler, resetUidRateLimits, makeDb, mintId, sessionsCollection, nextStepKindOf } = deps;
  if (typeof nextStepKindOf !== 'function') throw new Error('offered run: the route\'s own next-step function was not handed in');
  const db = makeDb();
  seam.db = db;
  seam.text = entry.text;
  resetRecording();
  const post = async (body) => { resetUidRateLimits(); const r = resOf(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
  const storedForm = async (sessionId) => (await db.collection(sessionsCollection).doc(String(sessionId)).get()).data()?.form ?? null;
  const t0 = Date.now();
  const rec = { id: entry.id, text: entry.text, run, startedAt: new Date(t0).toISOString(), finishedAt: null, elapsedMs: null, open: null, read: null, area: null, link: null, afterArea: null, stored: null, stop: null };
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
  rec.stored = storedOf(form);
  if (rec.area.notSent) return done(`area_not_sent_${rec.area.notSent}`);
  if (r2.statusCode !== 200 && !failed) return done(`area_${b2.error ?? r2.statusCode}${b2.reason ? `_${b2.reason}` : ''}`);
  if (kind !== 'area') return done(`first_step_was_${kind ?? 'unknown'}`);
  if (failed) return done(`area_step_failed_${word(rec.area.failedWhy)}`);
  rec.area.ran = true; // the area step ran: its counts stand, whatever becomes of a link step after it

  // 4. the link step (one search, then one model call), only when the route's own next step for this form is `link`:
  //    names the area step proposed wait for a link. Nothing waiting: the form ends here, as before
  rec.area.next = nextStepKindOf(form) ?? null;
  if (rec.area.next !== 'link') return done('after_area_step');
  const waited = [...(form.pending ?? [])];
  rec.afterArea = rec.stored;
  const linkMarkSends = seam.sends.length;
  const linkMarkSearches = seam.searches.length;
  const r3 = await post({ action: 'form', op: 'step', sessionId, stepId: mintId() });
  const b3 = r3.body ?? {};
  form = await storedForm(sessionId);
  const linkFailed = b3.error === 'step_failed';
  const lastLink = (linkFailed ? form?.failedSteps?.at(-1) : form?.steps?.at(-1)) ?? null;
  const linkKind = lastLink?.kind ?? null;
  const linkSends = seam.sends.slice(linkMarkSends);
  const linkSearches = seam.searches.slice(linkMarkSearches);
  rec.link = {
    status: r3.statusCode, error: b3.error ?? null, reason: b3.reason ?? null, failed: linkFailed, kind: linkKind, failedWhy: linkFailed ? (lastLink?.failed ?? b3.reason ?? null) : null,
    sent: linkSends.filter((s) => s.sent).length, searchesSent: linkSearches.filter((s) => s.sent).length, notSent: whyNotSent(linkSends, linkSearches),
    waitedBefore: waited.length, became: becameOf(waited, form),
  };
  rec.stored = storedOf(form);
  if (rec.link.notSent) return done(`link_not_sent_${rec.link.notSent}`);
  if (r3.statusCode !== 200 && !linkFailed) return done(`link_${b3.error ?? r3.statusCode}${b3.reason ? `_${b3.reason}` : ''}`);
  if (linkKind !== 'link') return done(`second_step_was_${linkKind ?? 'unknown'}`);
  if (linkFailed) return done(`link_step_failed_${word(rec.link.failedWhy)}`);
  rec.link.ran = true;
  return done('after_link_step');
}
