// scripts/experiments/agent-evals/e2-research-exam/harness.mjs
//
// E2 — ONE INVESTIGATION THROUGH THE ROUTE, IN-PROCESS (prompt §3, §4). The route's own handler
// (api/forge/shared-research.js) is called as its route tests call it, on a FRESH in-memory store (its tests' seam: a
// player's three investigations a day and the app's step ceiling live in the store), with the per-uid limiter cleared
// before every request (gate.js resetUidRateLimits, the seam its tests use).
//
// The live client's path with the builder and the five questions on (src/components/SharedResearch/useSharedResearch.js):
//   1. `open` with `{ entry: { kind: 'observation', observation } }` — own words open at once as a thesis builder;
//   2. `question` with `mode: 'propose'` — sent once by the client on an own-words builder that carries the five
//      questions and holds no question: the partner's one proposed question (Claude Haiku 5.5). Accepted unchanged: no
//      `set` follows;
//   3. up to three `step`s with `intent: 'build'` and the goal the script takes (script.mjs); in mode `follow`, the
//      partner's segment and names picks confirmed after each step (`card`, op `confirm`), as the card offers them;
//   4. a read (GET with `sessionId`), as the client reads it; its `thesis` is the card kept.
// What the store holds at the end (the session and the record, as stored) is kept beside it.

import { chooseGoal, goalKeyOf, nextFollowTap } from './script.mjs';
import { seam, resetRecording } from './seams.mjs';
import { ACTION_WORST, PLAYER_UID, STEPS_MAX } from './definitions.mjs';

export const RECORD_SCHEMA = 'e2-investigation/v1';

export const resOf = () => {
  const r = { statusCode: null, body: null, headers: {} };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  return r;
};

/** What the seams recorded since `mark` (sends, searches, shadow records, validations). */
export const markOf = () => ({ sends: seam.sends.length, searches: seam.searches.length, logs: seam.logs.length, validations: seam.validations.length });
export const since = (mark) => ({
  sends: seam.sends.slice(mark.sends),
  searches: seam.searches.slice(mark.searches),
  logs: seam.logs.slice(mark.logs),
  validations: seam.validations.slice(mark.validations),
});

/** The request bodies of a slice, by SHA-256 (the bodies themselves are kept apart: requestsOf). */
export const sendsSummaryOf = (sends) => sends.map((s) => ({
  n: s.n, model: s.model, bodySha256: s.bodySha256, sent: s.sent, notSent: s.notSent ?? null,
  stopReason: s.response?.stopReason ?? null, usage: s.response?.usage ?? null, costUsd: s.response?.costUsd ?? null, chargedUsd: s.response?.chargedUsd ?? s.error?.chargedUsd ?? null,
  answerText: s.response?.text ?? null, error: s.error ?? null,
}));
export const searchesSummaryOf = (searches) => searches.map((s) => ({
  n: s.n, query: s.query, bodySha256: s.bodySha256, sent: s.sent, notSent: s.notSent ?? null, costDollars: s.costDollars ?? null,
  items: (s.results ?? []).map((r) => ({ title: r.title, url: r.url, publishedDate: r.publishedDate })), error: s.error ?? null,
}));
export const logsSummaryOf = (logs) => logs.map((l) => ({
  intent: l.intent ?? null, goal: l.goal ?? null, part: l.part ?? null, schema: l.schema ?? null, model: l.model ?? null, attempts: l.attempts ?? null,
  usage: l.usage ?? null, costUsd: l.costUsd ?? null, elapsedMs: l.elapsedMs ?? null, retrieval: l.retrieval ?? null, outcome: l.outcome ?? null,
  failureReason: l.failureReason ?? null, validationNotes: l.validationNotes ?? [], methodId: l.methodId ?? null, methodVersion: l.methodVersion ?? null,
}));

/**
 * One investigation. `deps`: the route's handler, gate.js resetUidRateLimits, store.js readInvestigation, `makeDb()` (a
 * fresh seeded store), `mintId()` (the player's request, step and op ids — a UUID each) and `canAct(kind)` (null, or why an
 * action of that kind may not be sent: the window, a lock, a cap). Returns the record and, apart, every request body sent.
 */
export async function runInvestigation(deps, { caseRow, run, mode, runMode = null }) {
  const { handler, resetUidRateLimits, readInvestigation, makeDb, mintId, canAct } = deps;
  const uid = deps.uid ?? PLAYER_UID; // the exam's player; the request-equality proof passes the route test's own
  const db = makeDb();
  seam.db = db;
  seam.uid = uid;
  resetRecording();
  const post = async (body) => { resetUidRateLimits(); const r = resOf(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
  const get = async (query) => { resetUidRateLimits(); const r = resOf(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return r; };
  const t0 = Date.now();
  const rec = {
    schema: RECORD_SCHEMA, caseId: caseRow.id, type: caseRow.type, run, mode, runMode, sentence: caseRow.sentence, player: uid,
    startedAt: new Date(t0).toISOString(), finishedAt: null, open: null, question: null, steps: [], taps: [], final: null, stored: null, stop: null, errors: [],
  };

  // 1. own words open at once as a builder
  let mark = markOf();
  const opened = await post({ action: 'open', requestId: mintId(), entry: { kind: 'observation', observation: caseRow.sentence } });
  const ob = opened.body ?? {};
  rec.open = {
    status: opened.statusCode, error: ob.error ?? null, sessionId: ob.session?.sessionId ?? null, shape: ob.session?.shape ?? null,
    recordQuestion: ob.record?.question ?? null, offered: ob.thesis?.choices?.research ?? null, thesis: ob.thesis ?? null, sendsDuringOpen: since(mark).sends.length,
  };
  if (opened.statusCode !== 200 || !ob.session?.sessionId) {
    rec.stop = `open_refused_${ob.error ?? opened.statusCode}`;
    return finish(rec, t0);
  }
  const sessionId = ob.session.sessionId;
  let thesis = ob.thesis ?? null;

  // 2. the partner's one proposed question, as the client asks for it
  const s = ob.session;
  const asks = Array.isArray(thesis?.questions) && s.shape === 'builder' && s.entry?.kind === 'observation' && !s.question && s.status === 'open' && ob.record?.state === 'open';
  if (asks) {
    const why = canAct('question');
    if (why) {
      rec.question = { sent: false, notSent: why, text: null };
      rec.stop = `not_sent_${why}`;
      return finish(rec, t0, { get, readInvestigation, db, sessionId, uid });
    }
    mark = markOf();
    const q = await post({ action: 'question', sessionId, mode: 'propose' });
    const got = since(mark);
    rec.question = {
      sent: true, status: q.statusCode, error: q.body?.error ?? null, text: q.body?.question?.text ?? null, by: q.body?.question?.by ?? null,
      sends: sendsSummaryOf(got.sends), log: logsSummaryOf(got.logs),
    };
    rec.requests = [...(rec.requests ?? []), ...got.sends.map((x) => ({ action: 'question', ...x }))];
    const cut = cutOf(got);
    if (cut) { rec.stop = cut; return finish(rec, t0, { get, readInvestigation, db, sessionId, uid }); }
  } else {
    rec.question = { sent: false, notSent: 'not_asked', text: s.question?.text ?? null };
  }

  // 3. up to three steps
  const taken = new Set();
  for (let k = 1; k <= STEPS_MAX; k += 1) {
    const offered = Array.isArray(thesis?.choices?.research) ? thesis.choices.research.map((g) => ({ goal: g.goal, ...(g.part ? { part: g.part } : {}) })) : [];
    const choice = chooseGoal({ offered, taken, stepNumber: k });
    if (!choice) { rec.stop = 'no_goal_offered'; rec.offeredAtStop = offered; break; }
    const kind = choice.goal === 'pick' ? 'pick' : 'step';
    const why = canAct(kind);
    if (why) {
      rec.steps.push({ n: k, offered, goal: choice.goal, part: choice.part, sent: false, notSent: why });
      rec.stop = `not_sent_${why}`;
      break;
    }
    mark = markOf();
    const stepId = mintId();
    const started = Date.now();
    const r = await post({ action: 'step', sessionId, stepId, intent: 'build', goal: choice.goal, ...(choice.part ? { part: choice.part } : {}) });
    taken.add(goalKeyOf(choice));
    const got = since(mark);
    const b = r.body ?? {};
    rec.steps.push({
      n: k, offered, goal: choice.goal, part: choice.part, stepId, sent: true, status: r.statusCode, error: b.error ?? null, reason: b.reason ?? null,
      changed: b.changed ?? null, elapsedMs: Date.now() - started, worst: ACTION_WORST[kind],
      sends: sendsSummaryOf(got.sends), searches: searchesSummaryOf(got.searches), log: logsSummaryOf(got.logs),
      validation: got.validations.map((v) => ({ ok: v.result?.ok ?? null, rule: v.result?.rule ?? null, notes: v.result?.notes ?? [], error: v.error })),
      thesisAfter: b.thesis ?? null,
    });
    rec.requests = [...(rec.requests ?? []), ...got.sends.map((x) => ({ action: 'step', stepN: k, goal: choice.goal, part: choice.part, ...x }))];
    rec.searchRequests = [...(rec.searchRequests ?? []), ...got.searches.map((x) => ({ stepN: k, ...x }))];
    rec.validationRecords = [...(rec.validationRecords ?? []), ...got.validations.map((x) => ({ stepN: k, ...x }))];
    if (b.thesis) thesis = b.thesis;
    if (r.statusCode !== 200 && b.error !== 'step_failed') { rec.stop = `step_refused_${b.error ?? r.statusCode}`; break; }
    const cut = cutOf(got);
    if (cut) { rec.stop = cut; break; }

    if (mode === 'follow') {
      const done = new Set();
      for (let i = 0; i < 4; i += 1) {
        const tap = nextFollowTap(thesis, done);
        if (!tap) break;
        done.add(tap.part);
        const t = await post({ action: 'card', sessionId, opId: mintId(), rev: thesis.rev, op: tap.op, part: tap.part, ...(tap.value !== undefined ? { value: tap.value } : {}) });
        rec.taps.push({ afterStep: k, op: tap.op, part: tap.part, value: tap.value ?? null, status: t.statusCode, error: t.body?.error ?? null, applied: t.body?.applied ?? null });
        if (t.body?.thesis) thesis = t.body.thesis;
        if (t.statusCode !== 200) break;
      }
    }
    if (k === STEPS_MAX) rec.stop = 'three_steps';
  }
  return finish(rec, t0, { get, readInvestigation, db, sessionId, uid });
}

/**
 * Why the exam (not the route) cut an investigation short after a request: the run halted (seams.mjs); a search failed
 * or the API never answered the last model attempt, so the investigation can no longer count (counts.mjs incompleteOf)
 * and nothing more is spent on it (review E2G-1); or a model attempt or a search was not sent (a cap, the window, the
 * bench's save; prompt §7: "recorded 'not sent'"). The failed search comes before the model call it blocked, so the
 * record names the search. A turn the model answered (a refusal, a cut-off, an invalid answer) never cuts.
 */
export function cutOf(got) {
  if (seam.halt) return `halted_${seam.halt}`;
  if (got.searches.some((x) => x.sent && x.error)) return 'cut_search_failed';
  const why = [...got.searches, ...got.sends].find((x) => x.notSent)?.notSent;
  if (why) return `not_sent_${why}`;
  if (got.sends.filter((x) => x.sent).at(-1)?.error) return 'cut_unanswered';
  return null;
}

/** 4. the read the client makes, and the store as it stands; then the record and its request bodies, apart. */
export async function finish(rec, t0, ctx = null) {
  if (ctx) {
    try {
      const g = await ctx.get({ sessionId: ctx.sessionId });
      rec.final = { status: g.statusCode, ...(g.body ?? {}) };
    } catch (err) {
      rec.errors.push(`read: ${String(err?.message ?? err).slice(0, 200)}`);
    }
    try {
      rec.stored = await ctx.readInvestigation(ctx.db, { uid: ctx.uid, sessionId: ctx.sessionId });
    } catch (err) {
      rec.errors.push(`stored: ${String(err?.message ?? err).slice(0, 200)}`);
    }
  }
  rec.finishedAt = new Date().toISOString();
  rec.elapsedMs = Date.now() - t0;
  const requests = { model: rec.requests ?? [], search: rec.searchRequests ?? [], validation: rec.validationRecords ?? [] };
  delete rec.requests;
  delete rec.searchRequests;
  delete rec.validationRecords;
  return { record: rec, requests };
}
