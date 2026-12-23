// api/_utils/planChecks/run.js
//
// Beta task 3.2, session 2 (the go of 23 Dec 2026) — THE NIGHTLY JOB'S RUN: every woken plan's check, for the latest
// completed night. api/cron/plan-check.js is auth, the switch and the wiring; this file is the order of things, and
// decides nothing about a plan: check.js does (pure), from what readings.js gathers, and store.js writes it.
//
// ONE RUN
//   1. The night is the calendar's: the latest session whose close is far enough behind the clock (the wake job's own
//      function, planWakes/model.js latestNightOf), so the wake job and the check answer the same night.
//   2. The checks an earlier run left unfinished (store.js readRunningChecks, claims older than CLAIM_STALE_MS) are
//      finished first, each as its own night's check: a paid call lost in a crash is never made again (ruling 9), it is
//      settled at the amount set aside, and that check's result is a gap. A plan whose earlier check is still unfinished
//      after that is not started tonight (two checks would answer the same wakes, and both could pay): counted.
//   3. Tonight's woken plans (planWakes/reader.js readWokenPlans), in the reader's order, four at a time. A check is
//      started only while the run has CHECK_START_RESERVE_MS left; a plan not reached keeps its wakes open, so the next
//      run (five minutes later, or the next morning) finds it: never lost, never paid twice, and counted.
//
// ONE CHECK (checkOne), in the order the go gives:
//   the plan read again (the player's own, still followed) and the player still admitted (the form's own gate, handed
//   in); the plan's open wakes, read whole in one query; the wakes opened on a night the plan's last check already
//   answered are closed under THAT check and nothing is paid (rule 5); the night's check is claimed (one plan and one
//   night, one document); what the last check left is read; the free readings are gathered; the fact sheet of the night
//   is read to be stored beside the record; check.js runs, and asks for a paid step only when something new could bear on
//   the plan; each paid step is set aside on the player's `monitoring` line before it is made (rule 6); then THE ONE
//   TRANSACTION (store.js finishCheck).
//
// WHAT THE RUN ANSWERS is counts and codes only: no player, no plan id, no line a player reads, no model's words.

import { nightCloseIsoOf, latestNightOf } from '../planWakes/model.js';
import { readWokenPlans, readOpenWakesOfPlan } from '../planWakes/reader.js';
import { planRefOf, isOwnedPlan } from '../ideaPlans/store.js';
import { readNightShared, readFactSheet } from '../factSheet/reader.js';
import { gameUniverse } from '../sharedResearch/companies.js';
import { runCheck } from './check.js';
import { gatherReadings, lastOfCheck } from './readings.js';
import { notTrustedOf, readCheckShared } from './source.js';
import {
  CALL_LOST, checkReservationOf, checkRequestOverOf, checkSettlementOf, lostAnswerOf, lostCallAnswerOf, stepAnswerOf, tooLargeAnswerOf,
} from './spend.js';
import { claimCheck, closeLateWakes, finishCheck, readAppliedCheck, readCheckDoc, readRunningChecks, reserveStep, settleStep } from './store.js';
import { CHECK_STEPS, CLAIM_STALE_MS, checkIdOf, hasText, isIsoDay, isObject } from './model.js';

// The job's schedule is night.js CHECK_RUN_SCHEDULE: twelve runs a morning, from 7:00 to 7:55 AM Central standard time
// (8:00 to 8:55 AM in daylight time), after the wake job's last run.
/** How long one run may work (the function is stopped at 300 seconds). */
export const RUN_BUDGET_MS = 270_000;
/** A check is started only with this much of the run left: its two paid steps, its one search and its writes fit. */
export const CHECK_START_RESERVE_MS = 110_000;
/** One paid step's model turn is cut off after this long, its one retry included. */
export const STEP_TIMEOUT_MS = 40_000;
/** How many checks a run works on at once. */
export const CHECKS_AT_ONCE = 4;

const dataOf = (snap) => (snap?.exists ? snap.data() : null);
const isoOf = (ms) => new Date(ms).toISOString();
const nameOf = (err) => String(err?.name ?? 'Error').slice(0, 40);

/** What one check came to, by code (the run's answer and the night script count these). */
export const CHECK_OUTCOMES_OF_RUN = Object.freeze([
  'applied', 'not_applied', 'plan_gone', 'plan_ended', 'not_admitted', 'no_wakes', 'night_already_checked', 'claimed_elsewhere',
  'done_before', 'last_check_unreadable', 'check_unreadable', 'claim_lost', 'failed',
]);

/**
 * The last market day whose close the plan's start had seen: a first check's base for the moves side by side. Null when
 * the kept sessions hold none.
 */
function baseDayOf(plan, sessions) {
  const made = Date.parse(plan.createdAt);
  if (!Number.isFinite(made)) return null;
  for (const d of sessions) { // newest first
    const close = Date.parse(nightCloseIsoOf(d));
    if (Number.isFinite(close) && close <= made) return d;
  }
  return null;
}

/** What every check of one night shares, read once a run and kept (a promise, so four checks at once read it once). */
function sharedOf(ctx, night) {
  if (!ctx.shared.has(night)) {
    ctx.shared.set(night, (async () => {
      // the fact sheet's own read of the night; when it answers, its nights and funds serve the price reads too
      let sheet;
      try { sheet = await readNightShared(ctx.db, night); } catch (err) { sheet = { ok: false, code: 'sheet_read_failed', name: nameOf(err) }; }
      let prices = null;
      let pricesWhy = null;
      try { prices = sheet.ok === true ? { night, sessions: sheet.sessions, nights: sheet.nights, funds: sheet.funds } : await readCheckShared(ctx.db, night); } catch (err) { pricesWhy = nameOf(err); }
      return { sheet, prices: prices === null ? null : { ...prices, marketFacts: new Map() }, pricesWhy };
    })());
  }
  return ctx.shared.get(night);
}

/**
 * The function check.js calls for a paid step (its `paidStep`), bound to one check's document and money.
 * `state`: { steps: what the document held when the run took it, open: the reservation this run still holds }.
 */
function paidStepOf(ctx, { checkId, state }) {
  const { db, runId } = ctx;
  return async ({ step, search, build }) => {
    const before = state.steps[step];
    // a step an earlier run reserved or made is NEVER made again (rule 5; ruling 9): its answer was lost with that run
    if (isObject(before)) return before.lost === true ? lostCallAnswerOf() : { ...lostAnswerOf(), costUsd: Number.isFinite(before.costUsd) ? before.costUsd : null };
    // the ledger takes one call a transaction: the first step's reservation is closed before a second is set aside
    if (state.open !== null) {
      await settleStep(db, { checkId, runId, step: state.open.step, settlement: state.open.settlement, nowIso: isoOf(ctx.now()), costUsd: state.open.costUsd });
      state.open = null;
    }
    const wantsSearch = step === 'two' && isObject(search);
    const reserved = await reserveStep(db, { checkId, runId, step, reservation: checkReservationOf({ step, search: wantsSearch }), nowIso: isoOf(ctx.now()) });
    if (reserved.ok !== true) {
      // refused by the ledger: nothing was set aside, so nothing may be called (rule 6)
      if (hasText(reserved.refused)) return { ok: false, refused: reserved.refused };
      return { ok: false, reason: reserved.code, called: false, costUnknown: false, costUsd: null };
    }
    state.steps[step] = { state: 'reserved' };
    let found = null;
    let searched = false;
    let called = false;
    let turn = null;
    try {
      if (wantsSearch) {
        searched = true;
        found = await ctx.search({ question: search.question, symbols: [search.symbol] });
      }
      const usable = found !== null && !found.error ? found : null;
      const request = build(usable);
      if (checkRequestOverOf({ step, system: request.system, user: request.user }) !== null) {
        state.open = { step, settlement: checkSettlementOf({ searched, search: found }), costUsd: null };
        return tooLargeAnswerOf({ found: usable, searched });
      }
      called = true;
      const left = Math.max(1_000, Math.min(STEP_TIMEOUT_MS, ctx.deadlineAt - ctx.now()));
      turn = await ctx.turn({
        kind: 'step', system: request.system, user: request.user, schema: request.schema, maxOutputTokens: request.maxOutputTokens,
        signal: AbortSignal.timeout(left), deadlineAt: ctx.now() + left,
      });
      state.open = { step, settlement: checkSettlementOf({ searched, search: found, called: true, turn }), costUsd: Number.isFinite(turn?.costUsd) ? turn.costUsd : null };
      return stepAnswerOf({ turn, found: usable, searched });
    } catch {
      // a step that threw: whatever it started is settled as not known, and no second call is made
      state.open = { step, settlement: checkSettlementOf({ searched, search: found, called, turn: null }), costUsd: null };
      return { ok: false, reason: 'step_threw', called, costUsd: null, costUnknown: called, elapsedMs: null };
    }
  };
}

/**
 * Close a check that cannot be applied (its plan is gone or ended, its player is no longer admitted, nothing is left to
 * answer): only when a document of it is there and unfinished. Its money is settled first; the plan and the wakes are
 * left as they are.
 */
async function closeUnfinished(ctx, { planId, userId, night, why }) {
  const { db, runId } = ctx;
  const checkId = checkIdOf({ planId, night });
  const doc = await readCheckDoc(db, checkId);
  if (doc === null || doc.state !== 'running' || doc.planId !== planId || doc.userId !== userId) return false;
  const nowIso = isoOf(ctx.now());
  const claim = await claimCheck(db, { planId, userId, symbol: doc.symbol ?? null, night, runId, nowIso });
  if (claim.ok !== true) return false;
  for (const step of CHECK_STEPS) {
    const s = claim.steps[step];
    if (isObject(s) && s.state === 'reserved') await settleStep(db, { checkId, runId, step, settlement: checkSettlementOf({ lost: true, reservedSearches: s.searches ?? 0 }), nowIso, lost: true });
  }
  const done = await finishCheck(db, { checkId, runId, nowIso, planId, userId, planRev: null, night, nightCloseIso: nightCloseIsoOf(night), out: null, notApplied: why });
  return done.ok === true;
}

/**
 * One plan's check for one night. Resolves `{ outcome, ... }`: counts and codes only.
 */
export async function checkOne(ctx, { planId, userId, night }) {
  const { db, runId } = ctx;
  const nowIso = isoOf(ctx.now());
  const nightCloseIso = nightCloseIsoOf(night);
  const base = { late: 0, paidSteps: 0, result: null };

  // ── the plan read again, and the player still admitted ─────────────────────
  const plan = dataOf(await planRefOf(db, planId).get());
  const gone = !isOwnedPlan(plan, userId) || plan.planId !== planId ? 'plan_gone' : plan.status !== 'following' ? 'plan_ended' : null;
  if (gone !== null) {
    await closeUnfinished(ctx, { planId, userId, night, why: gone });
    return { ...base, outcome: gone };
  }
  const admission = ctx.admissionOf(userId);
  if (admission !== 'owner' && admission !== 'invited') {
    await closeUnfinished(ctx, { planId, userId, night, why: 'not_admitted' });
    return { ...base, outcome: 'not_admitted' };
  }

  // ── the plan's open wakes, wake by wake (rule 5) ───────────────────────────
  const { wakes: open, unreadable } = await readOpenWakesOfPlan(db, { planId });
  const mine = open.filter((w) => w.userId === userId);
  const lastNight = isIsoDay(plan.lastCheck?.night) && hasText(plan.lastCheck?.checkId) ? plan.lastCheck.night : null;
  const late = lastNight === null ? [] : mine.filter((w) => w.opened.night <= lastNight);
  let lateClosed = 0;
  let lateMoves = 0;
  if (late.length > 0) {
    // opened on a night already checked: closed under that check's id and that night, and nothing is paid
    const closed = await closeLateWakes(db, {
      planId, userId, checkId: plan.lastCheck.checkId, night: lastNight, nowIso,
      wakes: late.map((w) => ({ wakeId: w.wakeId, reason: w.reason, openedNight: w.opened.night })),
    });
    if (closed.ok === true) {
      lateClosed = closed.closed.length;
      lateMoves = late.filter((w) => closed.closed.includes(w.wakeId) && w.reason === 'unusual_move').length;
    }
  }
  const counts = { ...base, late: lateClosed, lateMoves, wakesUnreadable: unreadable.length };
  if (lastNight !== null && lastNight >= night) {
    await closeUnfinished(ctx, { planId, userId, night, why: 'night_already_checked' });
    return { ...counts, outcome: 'night_already_checked' };
  }
  const answering = mine.filter((w) => w.opened.night <= night && (lastNight === null || w.opened.night > lastNight));
  if (answering.length === 0) {
    await closeUnfinished(ctx, { planId, userId, night, why: 'no_wakes_left' });
    return { ...counts, outcome: 'no_wakes' };
  }

  // ── what the last check left: read before anything is claimed ──────────────
  const lastDoc = lastNight === null ? null : await readAppliedCheck(db, plan.lastCheck.checkId);
  if (lastNight !== null && (lastDoc === null || lastOfCheck(lastDoc) === null)) return { ...counts, outcome: 'last_check_unreadable' };

  // ── one plan and one night, one check: the claim ───────────────────────────
  const symbol = plan.choice?.symbol ?? null;
  const claim = await claimCheck(db, { planId, userId, symbol, night, runId, nowIso });
  if (claim.ok !== true) {
    const outcome = claim.code === 'claimed' ? 'claimed_elsewhere' : claim.code === 'done' ? 'done_before' : 'check_unreadable';
    return { ...counts, outcome, notApplied: claim.code === 'done' && claim.applied !== true ? claim.notApplied ?? null : null };
  }
  const checkId = claim.checkId;
  const state = { steps: { ...claim.steps }, open: null };
  let lostCalls = 0;
  for (const step of CHECK_STEPS) {
    const s = state.steps[step];
    if (!isObject(s) || s.state !== 'reserved') continue;
    // a call an earlier run lost (ruling 9): settled with every part unknown, which the ledger charges at the amount set aside
    await settleStep(db, { checkId, runId, step, settlement: checkSettlementOf({ lost: true, reservedSearches: s.searches ?? 0 }), nowIso, lost: true });
    state.steps[step] = { ...s, state: 'settled', lost: true };
    lostCalls += 1;
  }

  // ── the readings, the fact sheet, the check ────────────────────────────────
  const shared = await sharedOf(ctx, night);
  const g = await gatherReadings(db, {
    plan, night, nowIso, wakes: answering, lastDoc, base: shared.prices === null ? null : baseDayOf(plan, shared.prices.sessions),
    shared: shared.prices ?? { night, sessions: [], nights: new Map(), funds: new Map(), marketFacts: new Map() },
    apiKey: ctx.apiKey, fetchImpl: ctx.fetchImpl,
  });
  if (shared.prices === null) g.readings.prices = { state: 'failed', source: 'nightly_prices', reason: shared.pricesWhy ?? 'not_read', sessions: [], splits: [] };
  let sheet;
  if (shared.sheet.ok !== true) sheet = { ok: false, code: shared.sheet.code };
  else {
    try {
      const read = await readFactSheet(db, { symbol, night, plan, shared: shared.sheet });
      sheet = read.ok === true ? { ok: true, sheet: read.sheet } : { ok: false, code: read.code };
    } catch (err) { sheet = { ok: false, code: 'sheet_read_failed', name: nameOf(err) }; }
  }
  const own = new Set(g.counted.map((c) => c.symbol));
  const out = await runCheck({
    plan, wakes: g.wakes, night, nightCloseIso, nowIso, admission, counted: g.counted,
    universe: { has: (s) => own.has(s) || gameUniverse.has(s) },
    last: g.last, readings: g.readings, notTrusted: notTrustedOf(symbol), canSearch: typeof ctx.search === 'function',
    paidStep: paidStepOf(ctx, { checkId, state }),
  });
  if (out.ran !== true) {
    // the pure check refused what the job had already looked at: said, its money closed, nothing applied
    const why = out.why === 'plan_ended' ? 'plan_ended' : out.why === 'not_admitted' ? 'not_admitted' : out.why === 'no_wakes' ? 'no_wakes_left' : 'night_already_checked';
    await finishCheck(db, { checkId, runId, nowIso: isoOf(ctx.now()), planId, userId, planRev: plan.rev, night, nightCloseIso, out: null, notApplied: why, open: state.open });
    return { ...counts, outcome: 'not_applied', notApplied: why };
  }

  // ── THE ONE TRANSACTION ────────────────────────────────────────────────────
  const done = await finishCheck(db, {
    checkId, runId, nowIso, planId, userId, planRev: plan.rev, night, nightCloseIso, out,
    wakeIds: answering.map((w) => w.wakeId), sheet, open: state.open,
    extra: {
      symbol, counted: { from: g.countedFrom, symbols: g.counted.length }, span: g.span, pricesRead: g.pricesRead,
      earningsRead: { state: g.readings.earnings.state, from: g.readings.earnings.from ?? null, to: g.readings.earnings.to ?? null, requests: g.readings.earnings.requests ?? 0 },
      newsRead: { state: g.readings.news.state, from: g.readings.news.from ?? null, cut: g.readings.news.cut === true, returned: g.readings.news.returned ?? 0 },
      wakesAnswered: answering.map((w) => ({ wakeId: w.wakeId, reason: w.reason, openedNight: w.opened.night })),
      wakesUnreadable: unreadable.length, lostCalls, nights: [...new Set(answering.map((w) => w.opened.night))].sort(),
    },
  });
  if (done.ok !== true) return { ...counts, outcome: 'claim_lost' };
  return {
    ...counts, outcome: done.applied ? 'applied' : 'not_applied', notApplied: done.notApplied, result: done.applied ? out.result : null,
    paidSteps: out.paidSteps, lostCalls, planEnded: done.planEnded === true, updateWritten: done.updateWritten === true,
    gap: out.result === 'data_gap' ? out.reason : null, ledger: done.ledger,
    callLost: out.record.paid.some((p) => p.failed === CALL_LOST),
  };
}

/**
 * One run of the job.
 * @param {object} p
 *   db            Firestore (Admin)
 *   now           () => ms
 *   handlerStartMs  when the handler began: the run stops starting checks RUN_BUDGET_MS after it
 *   runId         this run's own id (a claim on a check names it)
 *   admissionOf   (uid) => 'owner' | 'invited' | null: the research form's own gate
 *   apiKey, fetchImpl   the vendor key and the network for the earnings and news reads
 *   turn          (args) => the form's model turn (sharedResearch/modelTurn.js runTurn), for a paid step
 *   search        (args) => the form's one search (sharedResearch/retrieval.js retrieve), or null: then no search is made
 * @returns {Promise<object>} `{ ok: true, night, nightState, woken, started, notReached, outcomes, results, ... }` or `{ ok: false, code }`
 */
export async function runPlanChecks({ db, now, handlerStartMs, runId, admissionOf, apiKey, fetchImpl, turn, search = null, log = console }) {
  if (typeof turn !== 'function' || typeof admissionOf !== 'function' || typeof fetchImpl !== 'function' || !hasText(runId)) throw new TypeError('runPlanChecks needs the run\'s id, the admission check, the network and the model turn');
  const startedMs = now();
  const latest = latestNightOf(startedMs);
  if (!latest.ok) return { ok: false, code: latest.code };
  const night = latest.night;
  const ctx = { db, now, runId, admissionOf, apiKey, fetchImpl, turn, search: typeof search === 'function' ? search : null, deadlineAt: handlerStartMs + RUN_BUDGET_MS, shared: new Map() };

  let woken = await readWokenPlans(db, { night });
  if (!woken.ok) return { ok: false, code: woken.code };
  const running = await readRunningChecks(db);
  const stale = running.filter((c) => !Number.isFinite(Date.parse(c.claimAt)) || startedMs - Date.parse(c.claimAt) >= CLAIM_STALE_MS);
  const tonight = new Set(woken.plans.map((p) => p.planId));
  // the checks an earlier run left unfinished: an earlier night's, or tonight's for a plan no longer woken. A claim
  // still young is a run at work, and is left to it.
  const unfinished = stale.filter((c) => c.night < night || (c.night === night && !tonight.has(c.planId)));

  const outcomes = {};
  const results = {};
  const notApplied = {};
  const totals = { started: 0, notReached: 0, unfinishedTaken: 0, behindUnfinished: 0, paidSteps: 0, lostCalls: 0, lateWakesClosed: 0, lateMoveWakesClosed: 0, plansEnded: 0, updatesWritten: 0, wakesUnreadable: woken.unreadable.length };
  const bump = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  /** One check, counted. False when the run has no room left to start it: the plan keeps its wakes, and the next run finds it. */
  const one = async (item) => {
    if (ctx.deadlineAt - now() < CHECK_START_RESERVE_MS) { totals.notReached += 1; return false; }
    totals.started += 1;
    let answer;
    try {
      answer = await checkOne(ctx, item);
    } catch (err) {
      // the name and a numeric code only: a message can carry a request address, and an address can carry the key
      log.error('[planCheck] a check failed', JSON.stringify({ name: nameOf(err), code: Number.isInteger(err?.code) ? err.code : null }));
      answer = { outcome: 'failed' };
    }
    bump(outcomes, answer.outcome);
    if (hasText(answer.result)) bump(results, answer.result);
    if (hasText(answer.notApplied)) bump(notApplied, answer.notApplied);
    totals.paidSteps += answer.paidSteps ?? 0;
    totals.lostCalls += answer.lostCalls ?? 0;
    totals.lateWakesClosed += answer.late ?? 0;
    totals.lateMoveWakesClosed += answer.lateMoves ?? 0;
    if (answer.planEnded === true) totals.plansEnded += 1;
    if (answer.updateWritten === true) totals.updatesWritten += 1;
    return true;
  };
  /** CHECKS_AT_ONCE lanes over a list; each lane takes the next item until none is left. */
  const inLanes = async (items, work) => {
    let next = 0;
    const lane = async () => {
      for (;;) {
        const i = next;
        next += 1;
        if (i >= items.length) return;
        await work(items[i]);
      }
    };
    await Promise.all(Array.from({ length: Math.min(CHECKS_AT_ONCE, items.length) }, lane));
  };

  // ── first, the unfinished checks: each as its own night's check, a plan's own in the order of their nights ──────
  if (unfinished.length > 0) {
    const byPlan = new Map();
    for (const c of [...unfinished].sort((a, b) => (a.night !== b.night ? (a.night < b.night ? -1 : 1) : a.checkId < b.checkId ? -1 : 1))) {
      if (!byPlan.has(c.planId)) byPlan.set(c.planId, []);
      byPlan.get(c.planId).push(c);
    }
    await inLanes([...byPlan.values()], async (list) => {
      for (const c of list) {
        totals.unfinishedTaken += 1;
        if (!(await one({ planId: c.planId, userId: c.userId, night: c.night }))) totals.unfinishedTaken -= 1;
      }
    });
    // they closed wakes: tonight's list is read again
    woken = await readWokenPlans(db, { night });
    if (!woken.ok) return { ok: false, code: woken.code };
  }
  // A plan with an earlier night's check still unfinished (it failed again, or another run is at work on it) is not
  // started tonight: two checks would answer the same wakes, and both could pay. It keeps its wakes, and is counted.
  const still = running.length > 0 ? await readRunningChecks(db) : [];
  const held = new Set(still.filter((c) => c.night < night).map((c) => c.planId));

  // ── then tonight's woken plans ─────────────────────────────────────────────
  await inLanes(woken.plans, async (p) => {
    if (held.has(p.planId)) { totals.behindUnfinished += 1; return; }
    await one({ planId: p.planId, userId: p.userId, night });
  });
  return {
    ok: true, night, nightState: woken.nightState, woken: woken.plans.length, unfinished: unfinished.length, runningElsewhere: running.length - stale.length,
    ...totals, outcomes, results, notApplied, elapsedMs: now() - startedMs,
  };
}
