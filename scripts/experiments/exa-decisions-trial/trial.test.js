// scripts/experiments/exa-decisions-trial/trial.test.js
//
// The Exa Decisions trial: its own guards. Pure: no network (every fetch here is a fake), no store, no model.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { queryExa } from '../../../api/helpers/exaClient.js';
import {
  eventsOf, subsetsOf, requestsOf, limitBreaches, tappedFetch, windowOf, queryOf, EXA_SEARCH_URL, DECISION_PROMPT, CAP_REQUESTS, CAP_USD, DAY_MS,
} from './trial.mjs';
import { countsOf, barsOf, wordOf, stats, answerOf, parsedOf } from './counts.mjs';
import { gradingOf, spread } from './render.mjs';
import { leakScanOf, HERE } from './run.mjs';

const START = '2026-12-03T08:00:00.000Z';
const SYMS = ['NVDA', 'AVGO', 'AMD', 'AMAT', 'TXN', 'QCOM', 'LLY', 'AMGN', 'ABT', 'MDT', 'COST', 'PG', 'HD', 'JPM', 'BAC', 'WFC', 'C', 'AXP', 'CB', 'DUK', 'D', 'NEE'];
const draft = (line, names) => ({ angle: 'leader', subject: 'S', names, wrongIfEvent: line });
const results60 = () => ({
  answers: [
    { arm: 'A', n: 1, rep: 1, input: { drafts: [draft('Arm A line.', ['NVDA'])] } },
    ...Array.from({ length: 20 }, (_, i) => ({ arm: 'B', n: (i % 10) + 1, rep: i < 10 ? 1 : 2, input: { drafts: [0, 1, 2].map((k) => draft(`Event ${i * 3 + k + 1} happens, or it does not.`, [SYMS[(i * 3 + k) % SYMS.length]])) } })),
  ],
});
const { events } = eventsOf(results60());
const subsets = subsetsOf(events);

describe('the inputs', () => {
  it('takes arm B only, drops exact duplicates, keeps names, resolves them through GAME_COMPANY_NAMES', () => {
    const r = { answers: [
      { arm: 'A', n: 1, rep: 1, input: { drafts: [draft('A only.', ['NVDA'])] } },
      { arm: 'B', n: 1, rep: 1, input: { drafts: [draft('One, or two.', ['NVDA', 'ZZZZ']), draft('Lilly cuts prices.', ['LLY']), draft('', ['AMD'])] } },
      { arm: 'B', n: 1, rep: 2, input: { drafts: [draft('One, or two.', ['AMD'])] } },
    ] };
    const out = eventsOf(r);
    expect(out.plans).toBe(4);
    expect(out.events.map((e) => e.line)).toEqual(['One, or two.', 'Lilly cuts prices.']);
    expect(out.dropped).toBe(2);
    expect(out.events[0].companies).toEqual([{ symbol: 'NVDA', name: 'NVIDIA Corporation', resolved: true }, { symbol: 'ZZZZ', name: 'ZZZZ', resolved: false }]);
    expect(out.events[0]).toMatchObject({ id: 'E01', pos: 1, hasOr: true, hasCommaOr: true, namesACompany: false });
    expect(out.events[1]).toMatchObject({ hasOr: false, namesACompany: true });
  });

  it('chooses every subset by position, never by an answer', () => {
    expect(events).toHaveLength(60);
    expect(subsets.repeat).toEqual(events.filter((e) => e.pos % 2 === 1).map((e) => e.id));
    expect(subsets.repeat).toHaveLength(30);
    expect(subsets.wider[0]).toBe('E01'); expect(subsets.wider[19]).toBe('E58'); expect(subsets.wider).toHaveLength(20);
    expect(subsets.mirror[0]).toBe('E02'); expect(subsets.mirror[19]).toBe('E59'); expect(subsets.mirror).toHaveLength(20);
    expect(subsets.falseControls.map((c) => c.symbol)).toEqual(SYMS.slice(0, 10));
    expect(subsets.trueControls.map((c) => c.symbol)).toEqual(SYMS.slice(10, 20));
  });
});

describe('the requests', () => {
  const reqs = requestsOf(events, subsets, START);
  it('sends request 1 for every event first and the identical repeat last; 150 in all, under the cap', () => {
    expect(reqs).toHaveLength(150);
    expect(reqs.length).toBeLessThanOrEqual(CAP_REQUESTS);
    expect(reqs.slice(0, 60).every((r) => r.kind === 'check')).toBe(true);
    expect(reqs.slice(-30).every((r) => r.kind === 'repeat')).toBe(true);
    const r1 = new Map(reqs.filter((r) => r.kind === 'check').map((r) => [r.eventId, r.body]));
    for (const r of reqs.filter((x) => x.kind === 'repeat')) expect(JSON.stringify(r.body)).toBe(JSON.stringify(r1.get(r.eventId)));
  });

  it('builds each body to Exa\'s page: auto, ten results, the window, highlights, the fixed instruction, within the limits', () => {
    const [check] = reqs;
    expect(check.body).toMatchObject({ type: 'auto', numResults: 10, contents: { highlights: true }, ...windowOf(START, 30) });
    expect(check.body.decisions.decisionPrompt).toBe(DECISION_PROMPT);
    expect(check.body.decisions.questions.happened).toEqual({ type: 'noul', instructions: `Has this happened in the last 30 days: ${events[0].line}` });
    expect(Object.keys(check.body.decisions.questions.evidence.criteria)).toEqual(['company_statement', 'reported_fact', 'analyst_view', 'rumour', 'nothing_relevant']);
    const wider = reqs.find((r) => r.kind === 'wider');
    expect(Date.parse(wider.body.endPublishedDate) - Date.parse(wider.body.startPublishedDate)).toBe(365 * DAY_MS);
    expect(wider.body.decisions.questions.happened.instructions).toMatch(/^Has this happened in the last 365 days: /);
    expect(reqs.find((r) => r.kind === 'mirror').body.decisions.questions.not_happened.instructions).toMatch(/^Is it true that this has NOT happened in the last 30 days: /);
    expect(reqs.find((r) => r.kind === 'control_false').body.query).toBe('Has NVIDIA Corporation filed for bankruptcy protection in the last 30 days?');
    expect(reqs.find((r) => r.kind === 'control_true').body.query).toBe('Is Costco Wholesale Corp a company whose shares trade on a United States stock exchange?');
    for (const r of reqs) expect(limitBreaches(r.body)).toEqual([]);
    expect(queryOf({ line: 'x'.repeat(400), companies: [{ name: 'A' }, { name: 'B' }] })).toBe(`${'x'.repeat(300)} (A, B)`);
  });
});

describe('the tap and the cap', () => {
  const realFetchEnv = process.env.EXA_API_KEY;
  afterEach(() => { process.env.EXA_API_KEY = realFetchEnv; });
  const okFetch = (payload, calls) => async (url, init) => { calls.push(init.body); return new Response(JSON.stringify(payload), { status: 200 }); };
  const clean = () => [];

  it('lets queryExa read the response while the tap keeps the decisions queryExa drops', async () => {
    const calls = [];
    const tap = tappedFetch(okFetch({ results: [{ url: 'u' }], decisions: { answers: { happened: { type: 'noul', noul: 0.3 } } }, costDollars: { total: 0.007 } }, calls), { leaks: clean });
    process.env.EXA_API_KEY = 'test-only';
    const saved = globalThis.fetch;
    globalThis.fetch = tap.fetchTap;
    try {
      const out = await tap.als.run({ label: 'R1-E01' }, () => queryExa({ query: 'q' }, { timeoutMs: 1000 }));
      expect(out.results).toHaveLength(1);
      expect(out).not.toHaveProperty('decisions');
    } finally { globalThis.fetch = saved; }
    const rec = tap.state.records.get('R1-E01');
    expect(JSON.parse(rec.responseText).decisions.answers.happened.noul).toBe(0.3);
    expect(rec).toMatchObject({ outcome: 'ok', usd: 0.007 });
    expect(calls).toHaveLength(1);
  });

  it('refuses another URL, an unlabelled request, the request past the cap and a body the leak scan flags, sending none of them', async () => {
    const calls = [];
    const tap = tappedFetch(okFetch({ results: [] }, calls), { leaks: (t) => (t.includes('LEAK') ? ['hit'] : []), capRequests: 2 });
    await expect(tap.als.run({ label: 'a' }, () => tap.fetchTap('https://example.com/', { body: '{}' }))).rejects.toThrow(/not Exa/);
    await expect(tap.fetchTap(EXA_SEARCH_URL, { body: '{}' })).rejects.toThrow(/without a label/);
    await expect(tap.als.run({ label: 'b' }, () => tap.fetchTap(EXA_SEARCH_URL, { body: '{"q":"LEAK"}' }))).rejects.toThrow(/leak scan/);
    await tap.als.run({ label: 'c' }, () => tap.fetchTap(EXA_SEARCH_URL, { body: '{}' }));
    await tap.als.run({ label: 'd' }, () => tap.fetchTap(EXA_SEARCH_URL, { body: '{}' }));
    await expect(tap.als.run({ label: 'e' }, () => tap.fetchTap(EXA_SEARCH_URL, { body: '{}' }))).rejects.toThrow(/cap/);
    expect(calls).toHaveLength(2);
    expect(tap.state).toMatchObject({ sent: 2, refused: 1, leakRefused: 1, unpriced: 2 });
  });

  it('holds the dollar cap: a failed request is charged its reservation, and the next past $5 is refused', async () => {
    const calls = [];
    const tap = tappedFetch(async (u, i) => { calls.push(i.body); return new Response('{"error":"x","tag":"FEATURE_UNAVAILABLE_IN_REGION"}', { status: 400 }); }, { leaks: clean, capUsd: 0.1, reserveUsd: 0.05 });
    await tap.als.run({ label: 'a' }, () => tap.fetchTap(EXA_SEARCH_URL, { body: '{}' }));
    expect(tap.state.records.get('a')).toMatchObject({ outcome: 'http_400', status: 400, usd: 0.05 });
    await tap.als.run({ label: 'b' }, () => tap.fetchTap(EXA_SEARCH_URL, { body: '{}' }));
    await expect(tap.als.run({ label: 'c' }, () => tap.fetchTap(EXA_SEARCH_URL, { body: '{}' }))).rejects.toThrow(/cap/);
    expect(calls).toHaveLength(2);
    expect(CAP_USD).toBe(5);
  });

  it("runs round 1's leak scan: the founder's id, any account-shaped token, round 2's labels", () => {
    const scan = leakScanOf(['abcdefghijklmnopqrstuvwxyz12']);
    expect(scan('{"query":"rates rise"}')).toEqual([]);
    expect(scan('x abcdefghijklmnopqrstuvwxyz12 y')).toHaveLength(2);
    expect(scan('x ABCDEFGHIJKLMNOPQRSTUVWXYZ34 y')).toEqual(['1 account-shaped token(s)']);
    expect(scan('the-founders-book')).toContain('label the-founders-book');
  });
});

// ── The counting. ──
const noul = (p) => ({ type: 'noul', noul: p });
const recOf = (answers, { results = [], usd = 0.007, warnings, ms = 2000 } = {}) => ({ outcome: 'ok', status: 200, ms, responseText: JSON.stringify({ results, decisions: { answers }, costDollars: usd === null ? undefined : { total: usd }, ...(warnings ? { warnings } : {}) }) });
const reqs = requestsOf(events, subsets, START);
const inWin = (days) => new Date(Date.parse(START) - days * DAY_MS).toISOString();

/** A scenario: by default every answer is a clean probability; `over[label]` replaces a request's record. */
function scenario(over = {}, p = () => 0.5) {
  const exchanges = reqs.map((r) => {
    if (Object.hasOwn(over, r.label)) return { ...r, rec: over[r.label] };
    const qs = Object.keys(r.body.decisions.questions);
    const answers = Object.fromEntries(qs.map((q) => [q, q === 'evidence' ? { type: 'choice', choice: 'reported_fact', probabilities: {}, confidence: 0.8 } : noul(p(r, q))]));
    return { ...r, rec: recOf(answers, { results: [{ publishedDate: inWin(1) }, { publishedDate: inWin(40) }, {}] }) };
  });
  return countsOf({ events, subsets, exchanges });
}

describe('the counting', () => {
  it('words: 0.9 or more Flag, 0.1 or less Clear, everything else Can\'t tell', () => {
    expect(wordOf({ kind: 'probability', p: 0.9 })).toBe('flag');
    expect(wordOf({ kind: 'probability', p: 0.8999 })).toBe('cant_tell');
    expect(wordOf({ kind: 'probability', p: 0.1 })).toBe('clear');
    expect(wordOf({ kind: 'probability', p: 0.1001 })).toBe('cant_tell');
    expect(wordOf({ kind: 'refusal' })).toBe('cant_tell');
    expect(stats([4, 1, 3, 2])).toEqual({ n: 4, min: 1, median: 2.5, max: 4 });
    expect(answerOf(parsedOf(recOf({ happened: { type: 'score', score: 1 } })), 'happened')).toEqual({ kind: 'unrecognised', type: 'score' });
    expect(answerOf(parsedOf({ outcome: 'http_400' }), 'happened')).toEqual({ kind: 'failed', why: 'http_400' });
  });

  it('answered: every happened question of requests 1, 2 and 3, by kind', () => {
    const c = scenario({ 'R1-E01': recOf({ happened: { type: 'refusal' }, evidence: { type: 'refusal' } }, { warnings: [{ code: 'DECISIONS_UNAVAILABLE' }] }), 'R2-E03': recOf({ happened: { type: 'refusal' } }), 'R3-E04': recOf({ happened: { type: 'mystery' } }), 'R1-E05': { outcome: 'transport_error', ms: 60000 } }).counts;
    expect(c.answered.happened).toEqual({ asked: 110, probability: 106, refusal_unavailable: 1, refusal: 1, unrecognised: 1, failed: 1 });
  });

  it('usable: the word per event and the spread, split by whether the line names a company', () => {
    const p = (r) => (r.kind !== 'check' ? 0.5 : r.eventId <= 'E10' ? 0.95 : r.eventId <= 'E25' ? 0.05 : 0.5);
    const c = scenario({}, p).counts;
    expect(c.usable).toMatchObject({ flag: 10, clear: 15, cantTell: 35, n: 60, cantTellWhy: { between: 35 } });
    expect(c.usable.spread).toEqual({ n: 60, min: 0.05, median: 0.5, max: 0.95 });
    expect(c.usable.buckets[9]).toBe(10);
    expect(c.usable.namesACompany.n + c.usable.namesNoCompany.n).toBe(60);
  });

  it('steady: within 0.15 after rounding; a refusal fails the pair; Flag-and-Clear pairs counted', () => {
    const p = (r) => (r.eventId === 'E01' ? (r.kind === 'check' ? 0.8 : 0.65) : r.eventId === 'E03' ? (r.kind === 'check' ? 0.8 : 0.6499) : r.eventId === 'E05' ? (r.kind === 'check' ? 0.95 : 0.05) : 0.5);
    const c = scenario({ 'R2-E07': recOf({ happened: { type: 'refusal' } }) }, p).counts;
    expect(c.steady).toMatchObject({ pairs: 30, within: 27, twoProbabilities: 29, notTwoWhy: { second_refusal: 1 }, flagClear: 1, sameWord: 29 }); // the refusal beside 0.5: both "Can't tell"
    expect(c.steady.diff.max).toBe(0.9);
  });

  it('the wider window: holds when the 365-day probability is not lower by more than 0.05', () => {
    const p = (r) => (r.eventId === 'E01' && r.kind === 'wider' ? 0.45 : r.eventId === 'E04' && r.kind === 'wider' ? 0.4499 : r.eventId === 'E07' && r.kind === 'wider' ? 0.9 : 0.5);
    const out = scenario({ 'R3-E10': { outcome: 'http_500', ms: 10 } }, p);
    expect(out.counts.wider).toMatchObject({ pairs: 20, holds: 18, twoProbabilities: 19, notTwoWhy: { second_failed: 1 } });
    // Which pairs fail, so a drop read the wrong way round (E07 failing instead of E04) cannot pass (planted bug M4).
    expect(out.detail.widerPairs.filter((x) => !x.holds).map((x) => x.id)).toEqual(['E04', 'E10']);
  });

  it('the mirror: within 0.2 of adding to 1', () => {
    // E02's first answer is 0.8, not 0.5, so a difference read for a sum (|0.8 − 0.4| = 0.4) fails it (planted bug M5).
    const p = (r, q) => (q === 'not_happened' ? (r.eventId === 'E02' ? 0.4 : r.eventId === 'E05' ? 0.7001 : r.eventId === 'E08' ? 0.3 : 0.5) : r.eventId === 'E02' ? 0.8 : 0.5);
    const c = scenario({ 'R1-E11': recOf({ happened: { type: 'refusal' }, evidence: { type: 'refusal' } }) }, p).counts;
    expect(c.mirror).toMatchObject({ pairs: 20, within: 18, twoProbabilities: 19, notTwoWhy: { first_refusal: 1 } });
    expect(c.mirror.off.max).toBe(0.2001);
  });

  it('the two ends: false at 0.1 or less, true at 0.9 or more; a refusal is a miss', () => {
    const p = (r) => (r.kind === 'control_false' ? (r.symbol === 'NVDA' ? 0.1001 : 0.02) : r.kind === 'control_true' ? (r.symbol === 'COST' ? 0.9 : 0.98) : 0.5);
    const c = scenario({ 'R5-T-PG': recOf({ control: { type: 'refusal' } }) }, p).counts;
    expect(c.twoEnds).toMatchObject({ falseAsked: 10, falseLow: 9, trueAsked: 10, trueHigh: 9, trueKinds: { probability: 9, refusal: 1 } });
  });

  it("evidence: request 1's choice, and how many Flags rest on an analyst's view or a rumour", () => {
    const ev = (choice) => ({ type: 'choice', choice, probabilities: {}, confidence: 0.5 });
    const c = scenario({
      'R1-E01': recOf({ happened: noul(0.95), evidence: ev('analyst_view') }),
      'R1-E02': recOf({ happened: noul(0.95), evidence: ev('rumour') }),
      'R1-E03': recOf({ happened: noul(0.95), evidence: ev('company_statement') }),
      'R1-E04': recOf({ happened: noul(0.5), evidence: ev('rumour') }),
    }).counts;
    expect(c.evidence).toMatchObject({ flags: 3, flagsOnWeak: 2, byWord: { flag: { analyst_view: 1, rumour: 1, company_statement: 1 } } });
    expect(c.evidence.all.reported_fact).toBe(56);
  });

  it('sources: results per request, inside the window each request asked for, undated apart', () => {
    const c = scenario({ 'R1-E01': { outcome: 'http_500', ms: 5 } }).counts;
    expect(c.sources).toMatchObject({ requests: 149, results: 447, undated: 149 });
    expect(c.sources.byKind.check).toEqual({ requests: 59, results: 177, inside: 59, undated: 59 });
    expect(c.sources.byKind.wider.inside).toBe(40); // the 40-day-old result is inside the 365-day window only
  });

  it("cost and time: request 1's reported cost per event checked, the all-in cost, the seconds", () => {
    const c = scenario({ 'R1-E01': recOf({ happened: noul(0.5) }, { usd: 0.009, ms: 4000 }), 'R1-E02': recOf({ happened: noul(0.5) }, { usd: null }) }).counts;
    expect(c.cost.sent).toBe(150);
    expect(c.cost.priced).toBe(149);
    expect(c.cost.perEventCheckedMeanUsd).toBeCloseTo((0.009 + 58 * 0.007) / 59, 10);
    expect(c.cost.allInPerEventUsd).toBeCloseTo((0.009 + 148 * 0.007) / 60, 10);
    expect(c.cost.byKind.check.seconds.max).toBe(4);
  });

  it('the bars, as committed', () => {
    const base = scenario().counts;
    const v = (c) => barsOf(c).map((b) => b.verdict);
    expect(v(base)).toEqual(['not met', 'met', 'met', 'met', 'not met', 'met']);
    expect(v({ ...base, steady: { ...base.steady, within: 26 } })[1]).toBe('not met');
    expect(v({ ...base, steady: { ...base.steady, within: 27 } })[1]).toBe('met');
    expect(v({ ...base, steady: { ...base.steady, flagClear: 1 } })[1]).toBe('not met');
    expect(v({ ...base, wider: { ...base.wider, holds: 17 } })[2]).toBe('not met');
    expect(v({ ...base, mirror: { ...base.mirror, within: 16 } })[3]).toBe('met');
    expect(v({ ...base, mirror: { ...base.mirror, within: 15 } })[3]).toBe('not met');
    expect(v({ ...base, usable: { ...base.usable, flag: 30, clear: 0 } })[4]).toBe('met');
    expect(v({ ...base, twoEnds: { ...base.twoEnds, falseLow: 9, trueHigh: 9 } })[0]).toBe('met');
    expect(v({ ...base, twoEnds: { ...base.twoEnds, falseLow: 9, trueHigh: 8 } })[0]).toBe('not met');
    expect(v({ ...base, cost: { ...base.cost, perEventCheckedMeanUsd: 0.0201 } })[5]).toBe('not met');
    expect(v({ ...base, cost: { ...base.cost, perEventCheckedMeanUsd: null } })[5]).toBe('not measured');
  });
});

// ── The review's findings (docs/audits/20261203_EXA_DECISIONS_TRIAL.md §14): each row fails under the defect it names. ──
describe('the review', () => {
  it('C1: a 2xx whose body breaks off is a failed request, charged its reservation, not an answer', async () => {
    const cut = () => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"res')); c.error(new Error('cut')); } }), { status: 200 });
    const tap = tappedFetch(async () => cut(), { leaks: () => [], reserveUsd: 0.05 });
    await expect(tap.als.run({ label: 'a' }, () => tap.fetchTap(EXA_SEARCH_URL, { body: '{}' }))).rejects.toThrow();
    expect(tap.state.records.get('a')).toMatchObject({ outcome: 'transport_error', usd: 0.05 });
    expect(tap.state).toMatchObject({ failed: 1, unpriced: 0, spentUsd: 0.05 });
  });

  it('C2 and N1: a probability is a number from 0 to 1; decisions without the question is "missing"', () => {
    const k = (answers) => answerOf(parsedOf(recOf(answers)), 'happened').kind;
    expect(k({ happened: noul(1.2) })).toBe('unrecognised');
    expect(k({ happened: noul(-0.1) })).toBe('unrecognised');
    expect(k({ happened: noul(0) })).toBe('probability');
    expect(k({ happened: noul(1) })).toBe('probability');
    expect(answerOf(parsedOf({ outcome: 'ok', responseText: '{"decisions":{}}' }), 'happened').kind).toBe('missing');
    expect(answerOf(parsedOf({ outcome: 'ok', responseText: '{"results":[]}' }), 'happened').kind).toBe('no_decisions');
  });

  it('C3, N3 and C6: bar 6 at exactly $0.02 is met, float noise and all; bar 3 at exactly 9 in 10 is met; the labels', () => {
    const base = scenario().counts;
    const b = (c) => barsOf(c);
    expect(b({ ...base, cost: { ...base.cost, perEventCheckedMeanUsd: 0.02 } })[5].verdict).toBe('met');
    expect(b({ ...base, cost: { ...base.cost, perEventCheckedMeanUsd: 0.02000000000000001 } })[5].verdict).toBe('met');
    expect(b({ ...base, cost: { ...base.cost, perEventCheckedMeanUsd: 0.020001 } })[5].verdict).toBe('not met');
    expect(b({ ...base, cost: { ...base.cost, perEventCheckedMeanUsd: null } })[5].count).toBe('no request-1 cost reported');
    expect(b({ ...base, wider: { ...base.wider, holds: 18 } })[2].verdict).toBe('met');
  });

  it('C6: steady and the mirror take the size of a difference; the wider window rounds before comparing', () => {
    const p = (r, q) => {
      if (r.eventId === 'E09') return r.kind === 'check' ? 0.5 : 0.8; // steady: R2 above R1 by 0.3
      if (r.eventId === 'E11' && q === 'not_happened') return 0.4; // mirror: 0.3 + 0.4 is 0.3 short of 1
      if (r.eventId === 'E11') return 0.3;
      if (r.eventId === 'E13') return r.kind === 'wider' ? 0.75 : 0.8; // wider: 0.8 − 0.75 is 0.05 only after rounding
      return 0.5;
    };
    const out = scenario({}, p);
    expect(out.detail.steadyPairs.filter((x) => !x.within).map((x) => x.id)).toEqual(['E09']);
    expect(out.counts.steady.diff.min).toBe(0);
    expect(out.detail.mirrorPairs.filter((x) => !x.within).map((x) => x.id)).toEqual(['E11']);
    expect(out.counts.mirror.off.min).toBe(0);
    expect(out.detail.widerPairs.find((x) => x.id === 'E13').holds).toBe(true);
  });

  it('C6 and N2: the false end includes 0.1; buckets put 1 in the top tenth; Can\'t-tell reasons keep each kind apart', () => {
    const p = (r) => (r.kind === 'control_false' ? 0.1 : r.eventId === 'E15' && r.kind === 'check' ? 1 : 0.5);
    const out = scenario({
      'R1-E17': recOf({ happened: { type: 'refusal' }, evidence: { type: 'refusal' } }, { warnings: [{ code: 'DECISIONS_UNAVAILABLE' }] }),
      'R1-E19': recOf({ happened: { type: 'refusal' }, evidence: { type: 'refusal' } }),
      'R2-E21': recOf({ happened: { type: 'refusal' } }, { warnings: [{ code: 'DECISIONS_UNAVAILABLE' }] }),
    }, p).counts;
    expect(out.twoEnds.falseLow).toBe(10);
    expect(out.usable.buckets[9]).toBe(1);
    expect(out.usable.cantTellWhy).toEqual({ between: 57, refusal_unavailable: 1, refusal: 1 }); // E15 at 1 is a Flag
    expect(out.steady.notTwoWhy).toEqual({ first_refusal_unavailable: 1, first_refusal: 1, second_refusal_unavailable: 1 }); // E17, E19, E21: all repeat lines
  });

  it('C6: answered counts every question in its own place', () => {
    const c = scenario({ 'R4-E02': recOf({ not_happened: { type: 'refusal' } }), 'R2-E01': recOf({ happened: noul(0.5), evidence: { type: 'refusal' } }), 'R5-T-PG': recOf({ control: { type: 'refusal' } }) }).counts;
    expect(c.answered.notHappened).toEqual({ asked: 20, probability: 19, refusal: 1 });
    expect(c.answered.evidence).toEqual({ asked: 90, choice: 89, refusal: 1 });
    expect(c.answered.control).toEqual({ asked: 20, probability: 19, refusal: 1 });
  });

  it('C6: a result dated exactly at either end of its window is inside it', () => {
    const r1 = reqs.find((r) => r.label === 'R1-E01');
    const c = scenario({ 'R1-E01': recOf({ happened: noul(0.5) }, { results: [{ publishedDate: r1.body.startPublishedDate }, { publishedDate: r1.body.endPublishedDate }] }) }).counts;
    expect(c.sources.byKind.check).toEqual({ requests: 60, results: 179, inside: 61, undated: 59 });
  });

  it('C7: the grading sheet takes ⌊i × n / k⌋ within each word, and fills the gap the same way', () => {
    const pe = (w, n, off) => Array.from({ length: n }, (_, i) => ({ id: `E${String(off + i).padStart(2, '0')}`, word: w }));
    expect(gradingOf([...pe('flag', 3, 1), ...pe('clear', 20, 4), ...pe('cant_tell', 37, 24)]).ids).toEqual([
      'E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'E09', 'E12', 'E15', 'E18', 'E21', 'E22', 'E24', 'E30', 'E35', 'E36', 'E42', 'E48', 'E49', 'E54',
    ]);
  });
});

describe('the grading sheet and the folder', () => {
  it('spreads 7 Flags, 7 Clears and 6 Can\'t tells, and fills a short word from the rest', () => {
    const pe = (w, n, off) => Array.from({ length: n }, (_, i) => ({ id: `E${String(off + i).padStart(2, '0')}`, word: w }));
    const g = gradingOf([...pe('flag', 3, 1), ...pe('clear', 20, 4), ...pe('cant_tell', 37, 24)]);
    expect(g.ids).toHaveLength(20);
    expect(g.short).toEqual({ flag: 4 });
    expect(g.ids.filter((id) => id <= 'E03')).toEqual(['E01', 'E02', 'E03']);
    expect(spread([1, 2, 3, 4, 5, 6], 3)).toEqual([1, 3, 5]);
  });

  it('calls no model, no EODHD and no Firestore: no such import in this folder; only run.mjs reaches the Exa client', () => {
    const files = readdirSync(HERE).filter((f) => /\.(m?js)$/.test(f) && !f.endsWith('.test.js'));
    expect(files.sort()).toEqual(['counts.mjs', 'render.mjs', 'run.mjs', 'trial.mjs']);
    const specifiers = (text) => [...text.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*)['"]([^'"]+)['"]/g)].map((m) => m[1]);
    const seen = {};
    for (const f of files) {
      seen[f] = specifiers(readFileSync(path.join(HERE, f), 'utf8'));
      for (const s of seen[f]) expect(s).not.toMatch(/firebase|firestore|anthropic|openai|eodhd|agentRun|modelPrice|sonar/i);
    }
    expect(Object.entries(seen).filter(([, s]) => s.some((x) => /exaClient/.test(x))).map(([f]) => f)).toEqual(['run.mjs']);
    expect(seen['run.mjs']).toContain('../../../api/helpers/exaClient.js');
  });
});
