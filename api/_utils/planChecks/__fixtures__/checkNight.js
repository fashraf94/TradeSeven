// api/_utils/planChecks/__fixtures__/checkNight.js
//
// TEST SUPPORT for the nightly job of the check (beta task 3.2, session 2). Never imported by a production path.
// One made-up night, built from other tasks' own test documents so nothing is typed twice:
//   - the stored prices, the plan and the wakes: the fact sheet's fixtures (factSheet/__fixtures__/stored.js), which
//     make them with tasks 5.1, 2.1 and 3.1's own functions. The stock is DE, its sector fund XLI, the market SPY; the
//     night is Friday 18 Dec 2026 and the job's first run is Saturday 19 Dec, 7:00 AM Central (13:00 UTC).
//   - the database: the wake store's in-memory one, with the ledger's nested documents allowed.
//   - the vendor, the model and the search: doubles that count every request. Nothing here can reach a network.

import { NIGHT, priceDocs, followedPlan, wakeDocsAfter } from '../../factSheet/__fixtures__/stored.js';
import { makeWakeDb } from '../../planWakes/__fixtures__/wakeDb.js';
import { stockDoc, marketDoc, movesRead } from '../../planWakes/__fixtures__/moveFacts.js';
import { decideNight } from '../../planWakes/rules.js';
import { STEP_ONE_SCHEMA } from '../paid.js';
import { runPlanChecks } from '../run.js';

export { NIGHT };
/** Saturday 19 Dec 2026, 7:00 AM Central: the job's first run for the night of the 18th. */
export const MORNING = Date.parse('2026-12-19T13:00:00.000Z');
export const NIGHT_CLOSE = '2026-12-18T21:00:00.000Z';
/** The next session (Monday the 21st) and the first run of its morning (Tuesday the 22nd). */
export const NEXT_NIGHT = '2026-12-21';
export const NEXT_MORNING = Date.parse('2026-12-22T13:00:00.000Z');
export const UID = 'player-one';
export const PLAN_ID = 'plan-1';
export const KEY = 'planted-vendor-key-4417';

/** A price wrong-if DE's stored closes cross on the first session after its own day (the 14th closes below 488). */
export const PRICE_WRONG_IF = Object.freeze({
  state: 'filled', reason: null, text: 'Deere closes below 488.', check: 'price',
  value: Object.freeze({ percent: 1, direction: 'falls', close: 492.93, closeDate: '2026-12-11', level: 488 }), findingIds: Object.freeze([]),
});

/** The followed plan, with its wrong-if replaced when asked. */
export function planOfNight({ wrongIf = null, planId = PLAN_ID, userId = UID } = {}) {
  const plan = followedPlan({ sessionId: planId, userId });
  if (wrongIf !== null) plan.research.fields.wrongIf = structuredClone(wrongIf);
  return plan;
}

/**
 * The stored documents of the night: prices, the plan with its player's counter, and the wakes the wake job made on
 * `nights` (each `{ night, dates }`, as wakeDocsAfter takes them).
 */
export function seedOf({ plan = planOfNight(), nights = [{ night: NIGHT }], through = NIGHT, more = {} } = {}) {
  return {
    ...priceDocs({ night: through }),
    [`ideaPlans/${plan.planId}`]: plan,
    [`ideaPlanIndex/${plan.userId}`]: { userId: plan.userId, following: [plan.planId], updatedAt: plan.createdAt },
    ...wakeDocsAfter(plan, nights),
    ...more,
  };
}

/**
 * DE's stored price fact for a night, as task 5.1 keeps it and the wake job reads it. Its two closes are the fixture's
 * own (47.70 to 51.99, a move of about 9%), NOT the stored prices' closes: a row can tell the wake's number from any other.
 */
export const moveFactOf = ({ night = NIGHT, priorClose = 47.7, close = 51.99, fund = { symbol: 'XLI', priorClose: 220.4, close: 221.06 }, ...rest } = {}) => stockDoc({ night, symbol: 'DE', priorClose, close, fund, ...rest });
/** The stored facts by document path: each stock document handed in, and the market's for each of their nights. */
export const factDocs = (...docs) => Object.fromEntries(docs.flatMap((d) => [[`dailyRiskFacts/${d.session}_${d.symbol}`, d], [`dailyRiskFacts/${d.session}_SPY`, marketDoc({ night: d.session })]]));

/**
 * The wake documents after the wake job decided these nights over one plan, the price-move rule on for a night that
 * hands in `move` (a stock document of moveFactOf): the wake job's own decision, applied as its store applies it.
 * @param {object} plan
 * @param {{ night: string, dates?: object, move?: object }[]} nights
 * @param {object} [docs]  what is stored before
 */
export function wakesAfter(plan, nights, docs = {}) {
  const out = structuredClone(docs);
  const symbols = [plan.choice.symbol, ...plan.research.fields.peers.items.map((p) => p.symbol)];
  for (const { night, dates = {}, move = null } of nights) {
    const wakes = Object.entries(out).filter(([k]) => k.startsWith('ideaWakes/')).map(([, v]) => v);
    const r = decideNight({
      night, nowIso: `${night}T23:59:00.000Z`, plans: [plan], admission: { [plan.userId]: 'owner' },
      earnings: { state: 'complete', bySymbol: Object.fromEntries(symbols.map((s) => [s, { state: 'read', reports: (dates[s] ?? []).map((date) => ({ date, timing: 'AfterMarket', period: '2026-10-31' })) }])) },
      requests: [], peerMap: { linkIds: [], dueLinkIds: [] }, wakes,
      ...(move === null ? {} : { moves: movesRead([move], { market: marketDoc({ night }) }) }),
    });
    if (!r.ok) throw new Error(`checkNight: ${night} was refused (${r.code})`);
    for (const w of r.writes) {
      const key = `ideaWakes/${w.wakeId}`;
      if (w.op === 'create') out[key] = structuredClone(w.doc);
      if (w.op === 'update') out[key] = { ...out[key], ...structuredClone(w.patch) };
    }
    out[`ideaWakeNights/${night}`] = { schema: 'fantasytrades.planWakeNight/1', night, state: 'complete', ruleVersion: r.ruleVersion };
  }
  return out;
}

/** The database of the check's rows. */
export const checkDbOf = (docs = seedOf()) => makeWakeDb(docs, { nested: true });

/** A headline as the vendor's file gives it. `day`: its date; `about`: the stock it names. */
export const headlineOf = ({ n = 1, day = NIGHT, title = `Deere (NYSE: DE) raises its outlook for farm equipment orders, part ${n}`, host = 'www.reuters.com', text = null } = {}) => ({
  date: `${day}T15:30:00+00:00`, title, link: `https://${host}/markets/deere-${day}-${n}`, symbols: ['DE.US'], tags: [],
  content: text ?? `Deere said on ${day} that orders for large farm equipment rose again this quarter. Dealers reported inventories falling for a third month, and the company kept its full-year forecast. Part ${n} of the day's coverage, with more detail on the order book and on dealer stock levels.`,
});

/**
 * The vendor: the earnings calendar over `reports` (symbol → rows `{ date, period, timing, actual, estimate }`) and the
 * news file over `headlines`. `earningsStatus` / `newsStatus`: answer that HTTP status. `asked` keeps every request.
 */
export function vendorOf({ reports = {}, headlines = [], earningsStatus = 200, newsStatus = 200 } = {}) {
  const asked = { earnings: [], news: [], other: [] };
  const fetchImpl = async (url) => {
    const u = new URL(url);
    if (u.pathname.endsWith('/calendar/earnings')) {
      const symbols = u.searchParams.get('symbols').split(',').map((c) => c.replace(/\.US$/, ''));
      asked.earnings.push({ symbols, from: u.searchParams.get('from'), to: u.searchParams.get('to') });
      if (earningsStatus !== 200) return { ok: false, status: earningsStatus, json: async () => ({}) };
      const rows = symbols.flatMap((s) => (reports[s] ?? []).filter((r) => r.date >= u.searchParams.get('from') && r.date <= u.searchParams.get('to'))
        .map((r) => ({ code: `${s}.US`, report_date: r.date, date: r.period ?? '2026-10-31', before_after_market: r.timing ?? 'AfterMarket', actual: r.actual ?? null, estimate: r.estimate ?? null })));
      return { ok: true, status: 200, json: async () => ({ earnings: rows }) };
    }
    if (u.pathname.endsWith('/news')) {
      asked.news.push({ symbol: u.searchParams.get('s'), from: u.searchParams.get('from'), limit: u.searchParams.get('limit') });
      if (newsStatus !== 200) return { ok: false, status: newsStatus, json: async () => ({}) };
      const from = u.searchParams.get('from');
      return { ok: true, status: 200, json: async () => headlines.filter((h) => !from || h.date.slice(0, 10) >= from) };
    }
    asked.other.push(u.pathname);
    throw new Error('checkNight: a request this vendor does not answer');
  };
  return { asked, fetchImpl };
}

/**
 * The model: `one` and `two` are each step's parsed answer, `{ fail: reason }` for a turn that failed, or a function of
 * the request. A step asked for with no answer throws. `calls` keeps each request as sent.
 */
export function modelOf({ one, two, costs = { one: 0.008, two: 0.02 }, before = async () => {}, usage = { input: 1_200, output: 90 } } = {}) {
  const calls = [];
  const turn = async (args) => {
    const step = args.schema === STEP_ONE_SCHEMA ? 'one' : 'two';
    calls.push({ step, system: args.system, user: args.user, kind: args.kind, maxOutputTokens: args.maxOutputTokens });
    await before(step);
    const answer = typeof (step === 'one' ? one : two) === 'function' ? (step === 'one' ? one : two)(args) : (step === 'one' ? one : two);
    if (answer === undefined) throw new Error(`checkNight: step ${step} was asked for and the row has no answer for it`);
    // the usage as the form's own turn reports it (sharedResearch/modelTurn.js): { input, output }
    if (typeof answer.fail === 'string') return { ok: false, reason: answer.fail, usage, model: 'model-of-the-row', attempts: 1, elapsedMs: 5, costUsd: costs[step] };
    return { ok: true, output: answer, usage, model: 'model-of-the-row', attempts: 1, elapsedMs: 5, costUsd: costs[step], stopReason: 'end_turn' };
  };
  return { turn, calls };
}

/** The search: one answer for every question, counted. */
export function searchOf(items = [], { costDollars = 0.005 } = {}) {
  const asked = [];
  const search = async (args) => {
    asked.push(args);
    return { items: items.map((i, k) => ({ index: k + 1, ...i })), costDollars, elapsedMs: 3, readAt: new Date(MORNING).toISOString() };
  };
  return { search, asked };
}

const quiet = () => ({ log() {}, error() {}, warn() {} });

/**
 * One run of the job at `at`, with the doubles handed in. `clock`: `() => ms`, when a row moves time itself.
 * `vendorTimeoutMs`: a short limit on a check's vendor reads, for a row whose vendor never answers.
 */
export function runAt(db, { at = MORNING, clock = null, vendor = vendorOf(), model = modelOf(), search = null, admissionOf = () => 'invited', runId = `run-${at}`, apiKey = KEY, log = quiet(), vendorTimeoutMs = undefined } = {}) {
  return runPlanChecks({
    db, now: clock ?? (() => at), handlerStartMs: at, runId, admissionOf, apiKey, fetchImpl: vendor.fetchImpl,
    turn: model.turn, search: search === null ? null : search.search, log, ...(vendorTimeoutMs === undefined ? {} : { vendorTimeoutMs }),
  });
}
