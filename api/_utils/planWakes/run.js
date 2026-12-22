// api/_utils/planWakes/run.js
//
// ONE RUN OF THE NIGHT (beta task 3.1, session 2). api/cron/plan-wake.js wires it: the database, the clock, the vendor key,
// the admission check and the peer map are handed in, so every row can run it with doubles and nothing here reads the
// environment. In order:
//   1. the night: the latest completed session, from the calendar of record (model.js latestNightOf). A night already
//      `complete`, or older than the newest on record, is answered and nothing more is read, asked or written
//   2. the reads of rules.js's read contract (store.js), and each owner's admission, once per owner
//   3. the earnings of the symbols that count, for followed plans of admitted owners only, in batches (earnings.js) through
//      formMarket.js readEarningsDates. The second run of a partial night asks only for the symbols the first did not read
//   4. the decision (rules.js decideNight), which writes nothing
//   5. each plan's writes, in a transaction of its own (store.js applyPlanWrites)
//   6. the night's document (store.js recordNight), last: a run cut off before it leaves no night, and the next run
//      decides the whole night again, writing only what is missing
// It changes no plan, writes no event entry, and makes no model call and no search (rule 5).
//
// THE SECOND RUN, AND A RECORD OF COUNTS ONLY. While a night is partial, its document holds in `pending` what the next run
// needs so as not to ask the vendor twice: a hash of the night's sorted symbol list, and each symbol's answer by its
// place in that list. It names no symbol, and it is cleared when the night completes. If the list has changed since (a plan
// followed or stopped between the two runs), the places mean nothing and every symbol is read again.

import { createHash } from 'node:crypto';
import { latestNightOf, nightRefusalOf } from './model.js';
import { countedSymbolsOf } from './peers.js';
import { earningsBatchesOf, earningsBySymbolOf, earningsWindowOf } from './earnings.js';
import { decideNight, wakeIdsToReadOf, changesOf } from './rules.js';
import {
  readNight, readFollowedPlans, readPlansByIds, readActiveWakes, readWakeHistory, readUnknownStates, readOpenRequests,
  readWakesByIds, wakeProblemOf, applyPlanWrites, recordNight,
} from './store.js';
import { readEarningsDates } from '../sharedResearch/formMarket.js';

/** One vendor request's time limit, how many run at once, and how long the reads may take in all. */
export const VENDOR_TIMEOUT_MS = 15_000;
export const VENDOR_AT_ONCE = 4;
export const VENDOR_BUDGET_MS = 120_000;
/** How many plans' transactions run at once, and when (from the handler's start) no more are begun. */
export const APPLY_AT_ONCE = 8;
export const APPLY_BUDGET_MS = 260_000;
/** How many ids of unreadable wakes a log line names. */
const NAMED_MAX = 20;

const symbolsHashOf = (symbols) => createHash('sha256').update(JSON.stringify(symbols), 'utf8').digest('hex');
const countUp = (obj, key) => { obj[key] = (obj[key] ?? 0) + 1; };

async function eachAtOnce(items, n, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const item = items[next]; next += 1; await fn(item); }
  }));
}

/** What the next run of a partial night needs: the symbol list's hash, and each symbol's reports by place (null: not read). */
export function pendingOf(symbols, bySymbol) {
  const answers = symbols.map((s) => (bySymbol[s]?.state === 'read' ? bySymbol[s].reports.map((r) => [r.date, r.timing, r.period]) : null));
  return { symbolsHash: symbolsHashOf(symbols), answers: JSON.stringify(answers) };
}

/** An earlier run's answers, as a batch earningsBySymbolOf takes, or null when they are not this list's. */
export function heldBatchOf(pending, symbols) {
  if (pending?.symbolsHash !== symbolsHashOf(symbols)) return null;
  let answers;
  try { answers = JSON.parse(pending.answers); } catch { return null; }
  if (!Array.isArray(answers) || answers.length !== symbols.length) return null;
  const held = symbols.filter((_, i) => Array.isArray(answers[i]));
  const reports = Object.fromEntries(symbols.flatMap((s, i) => (Array.isArray(answers[i]) ? [[s, answers[i].map(([date, timing, period]) => ({ date, timing, period }))]] : [])));
  return { symbols: held, answer: { ok: true, reports } };
}

/** The night's earnings: what an earlier run read, and a request for each batch of the rest. A read that fails is failed. */
async function readEarnings({ night, symbols, pending, apiKey, fetchImpl, now }) {
  const window = earningsWindowOf(night);
  const held = heldBatchOf(pending, symbols);
  const heldSet = new Set(held?.symbols ?? []);
  const batches = held ? [held] : [];
  const stopAt = now() + VENDOR_BUDGET_MS;
  let requests = 0;
  const limited = (url, opts) => { requests += 1; return fetchImpl(url, { ...opts, signal: AbortSignal.timeout(VENDOR_TIMEOUT_MS) }); };
  await eachAtOnce(earningsBatchesOf(symbols.filter((s) => !heldSet.has(s))), VENDOR_AT_ONCE, async (batch) => {
    const answer = now() >= stopAt ? { ok: false, reason: 'out_of_time' }
      : await readEarningsDates({ symbols: batch, from: window.from, to: window.to, apiKey, fetchImpl: limited, withReports: true });
    batches.push({ symbols: batch, answer });
  });
  return { ...earningsBySymbolOf({ symbols, batches }), requests };
}

/**
 * Decide the latest completed session's night. `now()` answers the time in ms; `peerMapOn(night)` answers `{ linkIds,
 * dueLinkIds }`; `admissionOf(uid)` answers 'owner', 'invited' or null. Resolves counts only, no player and no plan:
 *   { ok: true, night, state: 'partial'|'complete', … }  this run decided the night
 *   { ok: true, night, already: 'complete'|'past' }      nothing to do: no request and no write was made
 *   { ok: false, code, night? }                          the night is refused, with its reason (rule 7)
 */
export async function runPlanWake({ db, now, handlerStartMs, apiKey, fetchImpl, admissionOf, peerMapOn, log = console }) {
  const nowIso = new Date(now()).toISOString();
  const latest = latestNightOf(Date.parse(nowIso));
  if (!latest.ok) return latest;
  const { night } = latest;
  const { stored, newest } = await readNight(db, night);
  if (stored?.state === 'complete') return { ok: true, night, already: 'complete' };
  if (newest !== null && newest > night) return { ok: true, night, already: 'past' };
  const window = earningsWindowOf(night);
  if (!window.ok || nightRefusalOf(night) !== null) return { ok: false, night, code: window.code ?? nightRefusalOf(night) };

  // the read contract, but for the wakes named by id
  const [followed, active, history, unknown, requests] = await Promise.all([
    readFollowedPlans(db), readActiveWakes(db), readWakeHistory(db, night), readUnknownStates(db), readOpenRequests(db),
  ]);
  const have = new Set(followed.map((p) => p.planId));
  const named = [...new Set([...active.map((w) => w.wake?.planId), ...requests.map((r) => r.planId)])]
    .filter((id) => typeof id === 'string' && id && !have.has(id)).sort();
  const plans = [...followed, ...await readPlansByIds(db, named)];
  const admission = Object.create(null);
  for (const uid of new Set(plans.map((p) => p.userId))) if (typeof uid === 'string') admission[uid] = admissionOf(uid);
  const peerMap = peerMapOn(night);

  // the symbols that count tonight: followed plans of admitted owners, and no other
  const symbols = [...new Set(plans.filter((p) => p.status === 'following' && admission[p.userId]).flatMap((p) => {
    const c = countedSymbolsOf(p, { peerMap });
    return c.ok ? c.counted.map((x) => x.symbol) : [];
  }))].sort();
  const earnings = await readEarnings({ night, symbols, pending: stored?.pending ?? null, apiKey, fetchImpl, now });

  const input = { night, nowIso, plans, admission, earnings, requests, peerMap };
  const whole = await readWakesByIds(db, wakeIdsToReadOf(input));
  // each wake once; one read whole wins over the same one read through the mask
  const wakes = new Map([...active, ...history, ...unknown, ...whole].map((w) => [w.id, w.wake]));
  const problems = [...wakes].map(([id, wake]) => ({ id, why: wakeProblemOf(wake, id), state: wake?.state ?? null })).filter((p) => p.why !== null);
  const wakesUnreadable = {};
  for (const p of problems) countUp(wakesUnreadable, p.why);
  if (problems.length > 0) log.error('[planWake] stored wakes that cannot be used', JSON.stringify({ night, count: problems.length, wakes: problems.slice(0, NAMED_MAX) }));
  // a wake whose own id is not its document's is not used; one in an unknown state is handed on, so nothing is made over it
  const usable = [...wakes].filter(([id, wake]) => wake?.wakeId === id).map(([, wake]) => wake);

  const decided = decideNight({ ...input, wakes: usable });
  if (!decided.ok) return { ok: false, night, code: decided.code };

  const byPlan = new Map();
  for (const w of decided.writes) (byPlan.get(w.planId) ?? byPlan.set(w.planId, []).get(w.planId)).push(w);
  const applied = [];
  const notApplied = {};
  await eachAtOnce([...byPlan.values()], APPLY_AT_ONCE, async (writes) => {
    if (now() - handlerStartMs >= APPLY_BUDGET_MS) { countUp(notApplied, 'not_reached'); return; }
    let outcome;
    try {
      outcome = await applyPlanWrites(db, writes);
    } catch (err) {
      outcome = 'write_failed';
      log.error('[planWake] one plan\'s writes failed', JSON.stringify({ night, name: String(err?.name ?? 'Error').slice(0, 40), code: err?.code ?? null }));
    }
    if (outcome === 'applied') applied.push(...writes);
    else countUp(notApplied, outcome);
  });

  const partialWhy = [
    ...(earnings.state === 'complete' ? [] : ['earnings_not_read']),
    ...(Object.keys(notApplied).length === 0 ? [] : ['writes_not_applied']),
  ];
  const changes = changesOf(applied);
  const saved = await recordNight(db, {
    night, nowIso, summary: decided.summary, changes, vendorRequests: earnings.requests, notApplied, wakesUnreadable,
    partialWhy, pending: partialWhy.length > 0 ? pendingOf(symbols, earnings.bySymbol) : null,
  });
  if (!saved.written) return { ok: true, night, already: saved.why === 'past_night' ? 'past' : 'complete', changes };
  const { record } = saved;
  return {
    ok: true, night, state: record.state, partialWhy, runs: record.runs, plans: record.plans, wokenBy: record.wokenBy,
    earnings: { state: record.earnings.state, counts: record.earnings.counts, requests: earnings.requests }, changes, notApplied, wakesUnreadable, missed: record.missed,
  };
}
