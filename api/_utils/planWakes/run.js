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
//   3b. only while the price-move wake's switch is on (`movesOn`, handed in by the job file): the stored fact of each such
//      plan's own stock and of the market's fund for the night, in one read by id (store.js readMoveFacts). With the switch
//      off this read is not made, and nothing of a move is handed to the rules
//   4. the decision (rules.js decideNight), which writes nothing
//   5. each plan's writes, in a transaction of its own (store.js applyPlanWrites)
//   6. the night's document (store.js recordNight), last: a run cut off before it leaves no night, and the next run
//      decides the whole night again, writing only what is missing
// It changes no plan, writes no event entry, and makes no model call and no search (rule 5).
//
// THE SECOND RUN, AND A RECORD OF COUNTS ONLY. The second run reads only the symbols the first did not, so until it comes
// (an hour later; the next morning before a holiday) a partial night's document also holds, in `pending`, the answers read:
// each symbol's report dates, timings and fiscal periods, under a hash of the night and the symbol. It names no player,
// plan or wake; a symbol is not written out, but anyone who can read the document could work one out from its hash. The
// last run scheduled for the night (model.js runLeftFor) keeps none, whatever state it leaves the night in: after it,
// counts only. If that last run never comes, or fails, the answers stay: a past night is never rewritten.
//
// A STORED FACT THAT IS NOT THERE YET (the founder's go of 23 Dec 2026). A followed stock with no document for the night
// gets no move wake. While a run is left for the night it is `partial` for that reason (`move_facts_not_stored`), so the
// next run reads again; the last run does not wait: the stock is counted `facts_not_stored`, and no later night makes the
// wake up. A document that is there and says "not known" never makes a night partial.

import { createHash } from 'node:crypto';
import { latestNightOf, nightRefusalOf, runLeftFor, wakeIdOf, isIsoDay } from './model.js';
import { countedSymbolsOf } from './peers.js';
import { earningsBatchesOf, earningsBySymbolOf, earningsWindowOf } from './earnings.js';
import { decideNight, wakeIdsToReadOf, changesOf } from './rules.js';
import {
  readNight, readFollowedPlans, readPlansByIds, readActiveWakes, readWakeHistory, readUnknownStates, readOpenRequests,
  readWakesByIds, readMoveFacts, wakeProblemOf, applyPlanWrites, recordNight,
} from './store.js';
import { readEarningsDates } from '../sharedResearch/formMarket.js';

/** One vendor request's time limit, how many run at once, and how long the reads may take in all. */
export const VENDOR_TIMEOUT_MS = 15_000;
export const VENDOR_AT_ONCE = 4;
export const VENDOR_BUDGET_MS = 120_000;
/** How many plans' transactions run at once, and when (from the handler's start) no more are begun or waited for. */
export const APPLY_AT_ONCE = 8;
export const APPLY_BUDGET_MS = 260_000;
/** How many ids of unreadable wakes a log line names. */
const NAMED_MAX = 20;

const symbolKeyOf = (night, symbol) => createHash('sha256').update(`${night}|${symbol}`, 'utf8').digest('hex').slice(0, 24);
const countUp = (obj, key) => { obj[key] = (obj[key] ?? 0) + 1; };

async function eachAtOnce(items, n, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const item = items[next]; next += 1; await fn(item); }
  }));
}

/** What the next run of a partial night needs: the reports of each symbol read, by the night's key for it, as JSON text. */
export function pendingOf(night, symbols, bySymbol) {
  const read = symbols.filter((s) => bySymbol[s]?.state === 'read');
  return { answers: JSON.stringify(Object.fromEntries(read.map((s) => [symbolKeyOf(night, s), bySymbol[s].reports.map((r) => [r.date, r.timing, r.period])]))) };
}

/**
 * An earlier run's answers for these symbols, as a batch earningsBySymbolOf takes, or null when none is held. A symbol
 * that joined the list since (a plan followed between the runs) is not held, so it is asked for; the others still are.
 */
export function heldBatchOf(pending, night, symbols) {
  let answers;
  try { answers = JSON.parse(pending?.answers); } catch { return null; }
  if (answers === null || typeof answers !== 'object' || Array.isArray(answers)) return null;
  const of = (s) => { const key = symbolKeyOf(night, s); return Object.hasOwn(answers, key) && Array.isArray(answers[key]) && answers[key].every(Array.isArray) ? answers[key] : null; };
  const held = symbols.filter((s) => of(s) !== null);
  if (held.length === 0) return null;
  const reports = Object.fromEntries(held.map((s) => [s, of(s).map(([date, timing, period]) => ({ date, timing, period }))]));
  return { symbols: held, answer: { ok: true, reports } };
}

/** The night's earnings: what an earlier run read, and a request for each batch of the rest. A read that fails is failed. */
async function readEarnings({ night, symbols, pending, apiKey, fetchImpl, now }) {
  const window = earningsWindowOf(night);
  const held = heldBatchOf(pending, night, symbols);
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

/** The night's stored move facts, as the rules take them; a read that fails is said (`read: false`), never an empty night. */
async function readMoves(db, night, stocks, log) {
  try {
    return { read: true, ...await readMoveFacts(db, night, stocks) };
  } catch (err) {
    log.error('[planWake] the stored move facts could not be read', JSON.stringify({ night, name: String(err?.name ?? 'Error').slice(0, 40), code: err?.code ?? null }));
    return { read: false };
  }
}

/**
 * Decide the latest completed session's night. `now()` answers the time in ms; `peerMapOn(night)` answers `{ linkIds,
 * dueLinkIds }`; `admissionOf(uid)` answers 'owner', 'invited' or null; `movesOn` is the price-move wake's switch as the
 * job file read it (anything but `true` is off). Resolves counts only, no player and no plan:
 *   { ok: true, night, state: 'partial'|'complete', … }  this run decided the night
 *   { ok: true, night, already: 'complete'|'past' }      nothing to do: no request and no write was made
 *   { ok: false, code, night? }                          the night is refused, with its reason (rule 7)
 */
export async function runPlanWake({ db, now, handlerStartMs, apiKey, fetchImpl, admissionOf, peerMapOn, movesOn = false, log = console }) {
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
  // and the plans whose wakes an earlier run of this night withdrew, so an ended plan is counted by every run of it
  const withdrawnTonight = history.filter((w) => w.wake?.withdrawn?.night === night);
  const named = [...new Set([...active, ...withdrawnTonight].map((w) => w.wake?.planId).concat(requests.map((r) => r.planId)))]
    .filter((id) => typeof id === 'string' && id && !have.has(id)).sort();
  const plans = [...followed, ...await readPlansByIds(db, named)];
  const admission = Object.create(null);
  for (const uid of new Set(plans.map((p) => p.userId))) if (typeof uid === 'string') admission[uid] = admissionOf(uid);
  const peerMap = peerMapOn(night);
  // an open request the rules cannot use, whose plan is gone (or cannot be read) or another player's: counted and said, never skipped
  const ownerOf = new Map(plans.map((p) => [p.planId, p.userId]));
  const requestsUnused = {};
  for (const r of requests) {
    if (typeof r.planId !== 'string' || typeof r.open?.requestId !== 'string') continue; // counted by the rules, `requestsUnreadable`
    if (!ownerOf.has(r.planId)) countUp(requestsUnused, 'plan_missing');
    else if (ownerOf.get(r.planId) !== r.userId) countUp(requestsUnused, 'other_owner');
  }

  // the symbols that count tonight: followed plans of admitted owners, and no other
  const counted = plans.filter((p) => p.status === 'following' && admission[p.userId]).map((p) => countedSymbolsOf(p, { peerMap })).filter((c) => c.ok);
  const symbols = [...new Set(counted.flatMap((c) => c.counted.map((x) => x.symbol)))].sort();
  const earnings = await readEarnings({ night, symbols, pending: stored?.pending ?? null, apiKey, fetchImpl, now });

  // the price-move wake, only while its switch is on: the stored fact of each of those plans' own stock, and the market's.
  // Off: no read is made, and the rules are handed nothing of a move (`null`), so they decide as rule version 1 did.
  const stocks = [...new Set(counted.map((c) => c.counted[0].symbol))].sort();
  const moves = movesOn === true ? await readMoves(db, night, stocks, log) : null;

  const input = { night, nowIso, plans, admission, earnings, requests, peerMap, moves };
  const whole = await readWakesByIds(db, wakeIdsToReadOf(input));
  // each wake once; one read whole wins over the same one read through the mask
  const wakes = new Map([...active, ...history, ...unknown, ...whole].map((w) => [w.id, w.wake]));
  const problems = [...wakes].map(([id, wake]) => ({ id, why: wakeProblemOf(wake, id), state: wake?.state ?? null })).filter((p) => p.why !== null);
  const wakesUnreadable = {};
  for (const p of problems) countUp(wakesUnreadable, p.why);
  if (problems.length > 0) log.error('[planWake] stored wakes that cannot be used', JSON.stringify({ night, count: problems.length, wakes: problems.slice(0, NAMED_MAX) }));
  // One in an unknown state is handed on, so nothing is made over it. One that is no wake of the plan's (another id, or no
  // plan) is not used, and its place is handed on as taken: a create the store must refuse would hold back all its plan's
  // other writes, every night.
  const TAKEN = ['unreadable', 'id_mismatch', 'plan_missing'];
  const usable = [...wakes].map(([id, wake]) => (TAKEN.includes(wakeProblemOf(wake, id)) ? { wakeId: id, planId: 'unreadable', state: null } : wake));

  // A request whose own wake's place holds such a document is not decided: it would be closed as answered with no check to
  // answer it. It stays open, counted.
  const damaged = new Set(problems.map((p) => p.id));
  const decidable = requests.filter(({ planId, open }) => {
    // (a plan or a request kept under another's id is read with no plan id, and is the rules' to count)
    if (typeof planId !== 'string' || !ownerOf.has(planId) || typeof open?.requestId !== 'string' || !open.requestId.trim() || !isIsoDay(open.session)) return true;
    if (!damaged.has(wakeIdOf({ planId, reason: 'request', key: { requestId: open.requestId, session: open.session } }))) return true;
    countUp(requestsUnused, 'wake_unreadable');
    return false;
  });

  const decided = decideNight({ ...input, requests: decidable, wakes: usable });
  if (!decided.ok) return { ok: false, night, code: decided.code };

  const byPlan = new Map();
  for (const w of decided.writes) (byPlan.get(w.planId) ?? byPlan.set(w.planId, []).get(w.planId)).push(w);
  const applied = [];
  const notApplied = {};
  let closed = false;
  const waiting = new Set(byPlan.keys());
  const applying = eachAtOnce([...byPlan.values()], APPLY_AT_ONCE, async (writes) => {
    if (now() - handlerStartMs >= APPLY_BUDGET_MS) return;
    let outcome;
    try {
      outcome = await applyPlanWrites(db, writes);
    } catch (err) {
      outcome = 'write_failed';
      log.error('[planWake] one plan\'s writes failed', JSON.stringify({ night, name: String(err?.name ?? 'Error').slice(0, 40), code: err?.code ?? null }));
    }
    if (closed || !waiting.delete(writes[0].planId)) return;
    if (outcome === 'applied') applied.push(...writes);
    else if (outcome !== 'already') countUp(notApplied, outcome);
  });
  // The night's document is written in the time that is left, whatever a transaction still being retried does: a plan with
  // no answer by then is `not_reached`, and what it writes later the next run finds.
  let timer;
  await Promise.race([applying, new Promise((done) => { timer = setTimeout(done, Math.max(0, APPLY_BUDGET_MS - (now() - handlerStartMs))); })]);
  clearTimeout(timer);
  closed = true;
  if (waiting.size > 0) notApplied.not_reached = waiting.size;

  // a stock a move was asked for whose fact is not there yet, or whose read failed: the night waits for the run that is
  // left, and no longer. The rules' own count decides it: a stock read for a plan the rules then could not judge was never
  // asked for a move, and holds no night; nor does a failed read on a night no stock was asked for one (the review, MV-13).
  const runLeft = runLeftFor(night, Date.parse(nowIso));
  const movesWaiting = moves !== null && decided.summary.moves.stocks.asked > 0 && (moves.read !== true || decided.summary.moves.stocks.notStored > 0);
  const partialWhy = [
    ...(earnings.state === 'complete' ? [] : ['earnings_not_read']),
    ...(Object.keys(notApplied).length === 0 ? [] : ['writes_not_applied']),
    ...(movesWaiting && runLeft ? ['move_facts_not_stored'] : []),
  ];
  const changes = changesOf(applied);
  const saved = await recordNight(db, {
    night, nowIso, summary: decided.summary, changes, vendorRequests: earnings.requests, notApplied, wakesUnreadable, requestsUnused,
    partialWhy, pending: partialWhy.length > 0 && runLeft ? pendingOf(night, symbols, earnings.bySymbol) : null,
  });
  if (!saved.written) return { ok: true, night, already: saved.why === 'past_night' ? 'past' : 'complete', changes };
  const { record } = saved;
  return {
    ok: true, night, state: record.state, partialWhy, runs: record.runs, plans: record.plans, wokenBy: record.wokenBy,
    earnings: { state: record.earnings.state, counts: record.earnings.counts, requests: earnings.requests }, changes, notApplied, wakesUnreadable, requestsUnused, missed: record.missed,
    ...(record.moves ? { moves: record.moves } : {}),
  };
}
