// api/_utils/planChecks/replay.js
//
// Beta task 3.2 — THE CASE RUNNER: one written case in, the check's own inputs out, the check run, one line printed.
// It serves two readers with one path: session 1's replay (made-up plans and nights, the model's answers canned, the
// expected results written by hand in __fixtures__/replayCases.js) and session 3's Gate B sitting (the exam owner's
// pack, a real model). The case's shape is docs/audits/20261223_PLAN_CHECK_GATE_B_CASE_SHAPE.md, section a.
// Pure: no clock, no store, no network. The paid step is handed in.
//
// A case is turned into exactly what the nightly job will hand the check: the plan in its stored shape, the wakes,
// the free readings (prices, reports, headlines through the news reader's own "is it about this stock" filter), and
// what the last check left. Nothing here decides anything about a result: check.js does.

import { isAboutSymbol } from '../evidence/eodhdNews.js';
import { gameUniverse } from '../sharedResearch/companies.js';
import { runCheck } from './check.js';
import { hasText, isIsoDay, isObject, reportIdOf } from './model.js';

/** The check's morning for a night: 6:00 AM Central on the next calendar day, in winter time (12:00 UTC). */
export const checkMorningOf = (night) => new Date(Date.parse(`${night}T12:00:00.000Z`) + 86_400_000).toISOString();
/** A night's close as the wake job says it: 4:00 PM Eastern, in winter time (21:00 UTC). A case may give its own. */
const closeOf = (night) => `${night}T21:00:00.000Z`;

/** A case's wrong-if as the plan stores it (sharedResearch/form.js): `{ state, text, check, value }`. */
function wrongIfOf(w) {
  if (!isObject(w) || !hasText(w.check)) return { state: 'not_set', text: null, check: null, value: null };
  const value = w.check === 'price' ? { percent: w.percent, direction: w.direction, close: w.close, closeDate: w.closeDate, ...(w.level === undefined ? {} : { level: w.level }) }
    : w.check === 'date' ? { date: w.date }
      : w.check === 'figure' ? { figure: w.figure ?? null }
        : null;
  return { state: 'filled', text: w.text ?? null, check: w.check, value };
}

/** A case's plan in the stored shape the check reads (ideaPlans/model.js), with the health counts of ruling 14. */
export function planOfCase(c) {
  const p = c.plan;
  return {
    schema: 'fantasytrades.plan/1', planId: `plan-${c.caseId}`, userId: `player-${c.caseId}`, rev: Number.isSafeInteger(p.rev) ? p.rev : 1,
    createdAt: `${p.followedOn}T17:00:00.000Z`, updatedAt: `${p.followedOn}T17:00:00.000Z`, status: hasText(p.status) ? p.status : 'following',
    choice: { symbol: p.symbol, name: p.name ?? null, option: hasText(p.option) ? p.option : 'follow' },
    research: {
      fields: {
        question: { text: p.question ?? null },
        fact: { text: p.fact?.text ?? null, url: p.fact?.url ?? null, publishedDate: p.fact?.publishedDate ?? null },
        wrongIf: wrongIfOf(p.wrongIf),
        peers: { items: (p.peers ?? []).map((x) => ({ symbol: x.symbol, why: x.why ?? null })), dropped: [] },
      },
    },
    known: Array.isArray(p.known) ? p.known : [],
    health: { state: p.health?.state ?? 'not_checked', at: null, reason: null, strainedChecks: p.health?.strainedChecks ?? 0, calmChecks: p.health?.calmChecks ?? 0 },
  };
}

/** What the last check left, from a case's `lastCheck` (section f): the pack's item ids are the news ids. */
export function lastOfCase(lastCheck, symbol) {
  if (!isObject(lastCheck)) return null;
  return {
    night: lastCheck.night, checkId: lastCheck.checkId ?? `check-before-${lastCheck.night}`,
    seen: {
      news: Array.isArray(lastCheck.seenItemIds) ? [...lastCheck.seenItemIds] : [],
      reports: (Array.isArray(lastCheck.seenReports) ? lastCheck.seenReports : []).map((r) => (hasText(r) ? r : reportIdOf({ symbol: r.symbol ?? symbol, period: r.period ?? null, date: r.date }))),
      moves: Array.isArray(lastCheck.seenMoves) ? [...lastCheck.seenMoves] : [],
    },
    closes: lastCheck.closes ?? null, priceTestedTo: lastCheck.priceTestedTo ?? null, dateReached: lastCheck.dateReached === true,
    gapRuns: isObject(lastCheck.gapRuns) ? { ...lastCheck.gapRuns } : {}, rested: lastCheck.rested === true,
    movesSince: lastCheck.movesSince ?? null, moveSaid: lastCheck.moveSaid ?? null,
    priceStopped: isObject(lastCheck.priceStopped) ? { ...lastCheck.priceStopped } : null,
    unread: isObject(lastCheck.unread) ? structuredClone(lastCheck.unread) : {},
  };
}

/**
 * One case as the check's inputs. `c.nowIso`, `c.admission`, `c.canSearch`, `c.newsFailed`, `c.pricesFailed` and
 * `c.earningsFailed` are the replay's own switches; a pack's case has none of them and gets the defaults.
 */
export function inputsOfCase(c) {
  if (!isObject(c) || !hasText(c.caseId) || !isIsoDay(c.night) || !isObject(c.plan)) throw new TypeError('replay: a case needs its id, night and plan');
  const plan = planOfCase(c);
  const symbol = plan.choice.symbol;
  const peers = (c.plan.peers ?? []).map((p) => p.symbol);
  const counted = [{ symbol, as: 'stock' }, ...peers.map((s) => ({ symbol: s, as: 'peer' }))];
  const own = new Set([symbol, ...peers, ...(Array.isArray(c.symbols) ? c.symbols : [])]);
  const nowIso = c.nowIso ?? checkMorningOf(c.night);

  // the reports, by symbol, as the earnings read answers: a counted symbol with no report was read and has none
  const bySymbol = Object.fromEntries(counted.map((x) => [x.symbol, { state: 'read', reports: [] }]));
  for (const r of Array.isArray(c.reports) ? c.reports : []) {
    if (Object.hasOwn(bySymbol, r.symbol)) bySymbol[r.symbol].reports.push({ date: r.date, timing: r.timing ?? null, period: r.period ?? null, epsActual: r.epsActual ?? null, epsEstimate: r.epsEstimate ?? null });
  }
  for (const s of Array.isArray(c.earningsNotRead) ? c.earningsNotRead : []) if (Object.hasOwn(bySymbol, s)) bySymbol[s] = { state: 'failed', reason: 'vendor' };

  // the headlines the news reader would keep: its own filter, on the title and the vendor's tags
  const items = (Array.isArray(c.items) ? c.items : [])
    .filter((i) => isAboutSymbol({ title: i.title, symbols: i.symbols }, symbol.replace('-', '.')))
    .map((i) => ({ newsId: i.id, title: i.title, url: i.link, source: i.source ?? null, publishedAt: i.publishedAt, body: i.body ?? null }));

  return {
    plan,
    wakes: (Array.isArray(c.wokenBy) ? c.wokenBy : []).map((reason, k) => ({ wakeId: `wake-${c.caseId}-${c.night}-${k + 1}`, reason })),
    night: c.night, nightCloseIso: c.nightCloseIso ?? closeOf(c.night), nowIso,
    admission: c.admission === undefined ? 'invited' : c.admission,
    counted,
    universe: { has: (s) => own.has(s) || gameUniverse.has(s) },
    // a case says its own "not trusted" days (`prices.notTrusted`: `[{ from, to, kind }]`); with none, none is listed.
    // The repo's list itself is read by the nightly job's door (session 2), never here.
    notTrusted: (fromDay, toDay) => (Array.isArray(c.prices?.notTrusted) ? c.prices.notTrusted : []).find((s) => isIsoDay(s?.from) && isIsoDay(s.to) && s.from <= toDay && s.to >= fromDay) ?? null,
    last: lastOfCase(c.lastCheck, symbol),
    readings: {
      prices: c.pricesFailed === true
        ? { state: 'failed', source: 'case', sessions: [], splits: [] }
        : { state: 'read', source: 'case', sessions: Array.isArray(c.prices?.sessions) ? c.prices.sessions : [], splits: Array.isArray(c.prices?.splits) ? c.prices.splits : [] },
      start: c.prices?.start ?? null,
      earnings: c.earningsFailed === true ? { state: 'failed', readAt: nowIso, bySymbol: null } : { state: 'read', readAt: nowIso, bySymbol },
      news: c.newsFailed === true ? { state: 'failed', reason: 'vendor', readAt: nowIso, cut: false, items: [] } : { state: 'read', readAt: nowIso, cut: false, items },
    },
    canSearch: c.canSearch === true,
  };
}

/** The ledger's answer to a reservation, by a case's `budget` word. */
const REFUSAL_OF = Object.freeze({ used_up: 'month_limit', paused: 'paid_calls_stopped' });

/**
 * A paid step whose answers are written in the case (`canned.one`, `canned.two`, `canned.found`). `{ fail }` is a turn
 * that failed, `{ lost: true }` a call lost in a crash and settled at what was set aside. A step asked for with no
 * canned answer throws: a case that should pay nothing fails loudly if anything is asked.
 * @returns {{ paidStep: Function, calls: object[] }}  `calls`: each step asked, with the request it built
 */
export function cannedPaidStepOf({ budget = 'ok', canned = {}, costs = { one: 0.008, two: 0.02 } } = {}) {
  const calls = [];
  const paidStep = async ({ step, search, build }) => {
    if (Object.hasOwn(REFUSAL_OF, budget)) {
      calls.push({ step, refused: REFUSAL_OF[budget] });
      return { ok: false, refused: REFUSAL_OF[budget] };
    }
    const answer = canned[step];
    if (answer === undefined) throw new Error(`replay: step ${step} was asked for and the case has no answer for it`);
    if (answer.lost === true) {
      calls.push({ step, lost: true });
      return { ok: false, reason: 'call_lost', model: 'canned', costUsd: costs[step], costUnknown: true, elapsedMs: null };
    }
    const request = build(search ? canned.found ?? { items: [] } : null);
    calls.push({ step, search, request });
    if (hasText(answer.fail)) return { ok: false, reason: answer.fail, model: 'canned', costUsd: 0, elapsedMs: 0 };
    return { ok: true, output: answer, model: 'canned', costUsd: costs[step], elapsedMs: 0, usage: null, attempts: 1 };
  };
  return { paidStep, calls };
}

/** Run one case through the check with the paid step handed in. */
export async function runCase(c, paidStep) {
  return runCheck({ ...inputsOfCase(c), paidStep });
}

/**
 * The one line the sitting prints for a case and pass (the case shape's section h). The refused text is never in it.
 */
export function lineOfCase(c, out, { pass = 1, model = null } = {}) {
  if (out.ran !== true) return { caseId: c.caseId, pass, model, ran: false, why: out.why, paidSteps: 0, costUsd: 0 };
  const one = out.record.paid.find((p) => p.step === 'one') ?? null;
  const two = out.record.paid.find((p) => p.step === 'two') ?? null;
  const idOf = (id) => String(id).replace(/^([^|]+)\|([^|]*)\|(.+)$/, 'report:$1:$2:$3');
  // the things this check gave up reading (ruling 11 on session 1): printed by themselves, and not among the new ones
  const givenUp = (out.record.decisions.find((d) => d.step === 'given_up')?.facts.things ?? []).map((t) => t.id);
  return {
    caseId: c.caseId, pass, model: model ?? two?.model ?? one?.model ?? null, ran: true,
    result: out.result, reason: out.reason, paidSteps: out.paidSteps,
    newItemIds: (one ? one.handed.map((h) => h.id) : out.record.decisions.filter((d) => ['reports', 'news'].includes(d.step)).flatMap((d) => d.facts.fresh).concat(out.record.decisions.find((d) => d.step === 'moves').facts.days.map((d) => `move:${d}`)).filter((id) => !givenUp.includes(id))).map(idOf),
    givenUpItemIds: givenUp.map(idOf),
    flaggedItemIds: one ? one.flagged.map(idOf) : [],
    verdict: two?.verdict ?? null, itemId: two?.itemId ? idOf(two.itemId) : null, quote: two?.quote ?? null,
    refused: out.record.refusedClaim, line: out.line?.text ?? null, lineBy: out.line?.by ?? null,
    healthBefore: out.health.before, healthAfter: { state: out.health.after.state, strainedChecks: out.health.after.strainedChecks, calmChecks: out.health.after.calmChecks },
    planEnded: out.ends !== null, nextCheck: out.nextCheck?.ok ? out.nextCheck.date : null,
    gaps: out.record.gaps.map((g) => ({ code: g.code, ...(g.symbol ? { symbol: g.symbol } : {}), standing: g.standing })),
    priceTest: out.priceTest, updateSent: out.update !== null, updateNotSent: out.record.updateNotSent,
    knownAdded: out.known.add !== null, costUsd: out.costUsd, elapsedMs: out.record.paid.reduce((s, p) => s + (p.elapsedMs ?? 0), 0),
  };
}

/**
 * The two numbers the replay prints (the build prompt's section 3.2): the share of its checks that paid nothing, and
 * paid steps per check. Only checks that ran are counted.
 */
export function summaryOf(outs) {
  const ran = outs.filter((o) => o?.ran === true);
  const paidNothing = ran.filter((o) => o.paidSteps === 0).length;
  const paidSteps = ran.reduce((s, o) => s + o.paidSteps, 0);
  return {
    checks: ran.length, notRun: outs.length - ran.length, paidNothing, paidSteps,
    shareThatPaidNothing: ran.length === 0 ? null : paidNothing / ran.length,
    paidStepsPerCheck: ran.length === 0 ? null : paidSteps / ran.length,
    costUsd: ran.reduce((s, o) => s + o.costUsd, 0),
  };
}

/** The two numbers as one printed line. */
export const summaryLineOf = (s) => (s.checks === 0
  ? 'No check ran.'
  : `${s.checks} checks ran. ${s.paidNothing} paid nothing: ${(s.shareThatPaidNothing * 100).toFixed(1)}% of them. ${s.paidSteps} paid steps in all: ${s.paidStepsPerCheck.toFixed(2)} a check.`);

/**
 * The plan as the next night of a replayed chain reads it: the health, the known entries and the revision the check
 * left. The replay's own carry, for made-up nights only: the stored plan's update is written by session 2, through
 * the plan model.
 */
export function planCarriedOf(casePlan, out) {
  if (out.ran !== true) return casePlan;
  const known = [...(casePlan.known ?? [])].filter((k) => !(out.known.drop && k?.source?.url === out.known.drop.source?.url));
  if (out.known.add) known.push(out.known.add);
  return {
    ...casePlan, rev: (casePlan.rev ?? 1) + 1, known, status: out.ends ? 'ended' : casePlan.status ?? 'following',
    health: { state: out.health.after.state, strainedChecks: out.health.after.strainedChecks, calmChecks: out.health.after.calmChecks },
  };
}

/** What the next night of a chain hands in as `lastCheck`: the check's own carry, in the case's shape. */
export const lastCheckCarriedOf = (out, before) => (out.ran !== true ? before : {
  night: out.carry.night, checkId: out.carry.checkId, seenItemIds: out.carry.seen.news, seenReports: out.carry.seen.reports,
  closes: out.carry.closes, priceTestedTo: out.carry.priceTestedTo, dateReached: out.carry.dateReached,
  gapRuns: out.carry.gapRuns, rested: out.carry.rested, movesSince: out.carry.movesSince, moveSaid: out.carry.moveSaid,
  seenMoves: out.carry.seen.moves, priceStopped: out.carry.priceStopped, unread: out.carry.unread,
});

/**
 * One replayed plan over its nights (`{ id, plan, symbols, lastCheck, nights: [{ night, …, canned, budget }] }`), each
 * night a case of the pack's shape with the model's answers canned. The plan's health and what the last check left
 * are carried from each night's own answer.
 * @returns {Promise<{ c: object, out: object, calls: object[] }[]>}  one row a night
 */
export async function runChain(def) {
  let plan = def.plan;
  let lastCheck = def.lastCheck ?? null;
  const rows = [];
  for (const n of def.nights) {
    const { expect: _expect, canned, absent: _absent, ...rest } = n;
    const c = { caseId: String(def.id), symbols: def.symbols ?? [], ...rest, plan, lastCheck };
    const { paidStep, calls } = cannedPaidStepOf({ budget: n.budget, canned });
    const out = await runCase(c, paidStep);
    rows.push({ c, out, calls });
    plan = planCarriedOf(plan, out);
    lastCheck = lastCheckCarriedOf(out, lastCheck);
  }
  return rows;
}
