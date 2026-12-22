// api/_utils/setupScan/night.test.js
//
// Beta task 5.2, session 1 — THE NIGHTS IN ORDER, against what is already held (rule 7, "frozen as computed"): each
// night's rows and cases once, the fill check the morning after the entry, the ending when it comes, and a night computed
// twice writes nothing. Live nights, after 18 Dec 2026: the only ones whose outcomes this planner may follow.

import { describe, it, expect } from 'vitest';
import { planNight } from './night.js';
import { scheduleOf } from './schedule.js';
import { barsAfter, COMPUTED_AT, factsOf, historyFrom, keptBars, nightsTo, notStorable, pullbackBars, sessionsAfter } from './__fixtures__/scanBars.js';

const S = '2026-12-21';
const { holding, saleSessionIfDue: SALE } = scheduleOf(S);
const NIGHTS = [S, ...sessionsAfter(S, 12)];

/** The whole future of two stocks and their fund; the planner is only ever told the session it is on. */
const AFTER = {
  AAPL: [[100.65, 101.2], [101, 101.2], [98, 96.1], [95.5, 95], ...Array.from({ length: 8 }, () => [95, 95.2])], // stopped on its third session
  // to its time limit; its second session dips to the 20-day average, so three later nights are setups again
  MSFT: Array.from({ length: 12 }, (_, i) => (i === 1 ? { open: 101.01, close: 101.21, low: 97 } : [101 + 0.01 * i, 101.2 + 0.01 * i])),
};
const bars = (symbol) => [...barsAfter(S, AFTER[symbol]), ...pullbackBars(S)];
const fund = historyFrom('XLK', [...barsAfter(S, Array.from({ length: 12 }, () => [50.2, 50.3])), ...keptBars(S, { closeAt: (i) => 50 - 0.1 * i, range: 0.5 })]);
const stocksOn = (session, change = (b) => b) => ['AAPL', 'MSFT'].map((symbol) => ({ symbol, history: historyFrom(symbol, change(bars(symbol))), fundHistory: fund, facts: factsOf(session), factsSource: 'stored' }));

/** What a store would hold after writing a plan: creates only where nothing is, the two additions only on their own fields. */
function write(held, plan) {
  for (const r of plan.rows) { if (held.rows.has(r.id)) throw new Error(`a row was written twice: ${r.id}`); held.rows.set(r.id, structuredClone(r)); }
  for (const c of plan.cases) { if (held.cases.has(c.id)) throw new Error(`a case was written twice: ${c.id}`); held.cases.set(c.id, structuredClone(c)); }
  for (const { id, ...f } of plan.fillChecks) { const c = held.cases.get(id); if (c.fillCheck !== null) throw new Error(`a fill check was written twice: ${id}`); Object.assign(c, structuredClone(f)); }
  for (const { id, ending } of plan.endings) { const c = held.cases.get(id); if (c.ending !== null) throw new Error(`an ending was written twice: ${id}`); c.ending = structuredClone(ending); }
}
const plan = (session, held, extra = {}) => planNight({ session, stocks: stocksOn(session), nights: nightsTo(NIGHTS.at(-1)), held, outcomes: true, computedAt: `${session}T12:00:00.000Z`, reconstruction: false, ...extra });
const empty = () => ({ rows: new Map(), cases: new Map() });
const counts = (p) => [p.rows.length, p.cases.length, p.fillChecks.length, p.endings.length];
const text = (held) => JSON.stringify([[...held.rows].sort(), [...held.cases].sort()]);
const runTo = (last) => { const held = empty(); for (const d of NIGHTS.filter((n) => n <= last)) write(held, plan(d, held)); return held; };

describe('the nights in order', () => {
  it('the signal night makes the rows and the cases, with nothing about the next session', () => {
    const p = plan(S, empty());
    expect(counts(p)).toEqual([2, 2, 0, 0]);
    expect(p.cases.map((c) => [c.id, c.followed, c.fillCheck])).toEqual([['2026-12-21_AAPL_tf1', null, null], ['2026-12-21_MSFT_tf1', null, null]]);
    expect([p.rows, p.cases].flatMap((x) => notStorable(x))).toEqual([]);
  });
  it('the night of the entry session adds the fill checks; the stop\'s sale night its ending; the due sale night the other', () => {
    const held = empty();
    const by = {};
    for (const d of NIGHTS) { const p = plan(d, held); by[d] = [p.fillChecks.length, p.endings.map((e) => [e.id, e.ending.kind])]; write(held, p); }
    expect(by[S]).toEqual([0, []]);
    expect(by[holding[0]][0]).toBe(2);
    expect(by[holding[3]][1]).toContainEqual(['2026-12-21_AAPL_tf1', 'stop']);
    expect(by[SALE][1]).toContainEqual(['2026-12-21_MSFT_tf1', 'time_limit']);
    expect(held.rows.size).toBe(2 * NIGHTS.length); // every stock, every night, whatever its answer
    expect([...held.rows.values()].filter((r) => r.answer === 'nothing_yet').length).toBeGreaterThan(0);
  });
  it('the independence mark follows the nights: the later cases of a stock rest on its first', () => {
    const mine = [...runTo(SALE).cases.values()].filter((c) => c.symbol === 'MSFT').sort((a, b) => (a.signalSession < b.signalSession ? -1 : 1));
    expect(mine.map((c) => c.signalSession)).toEqual([S, holding[1], holding[2], holding[3]]);
    expect(mine.map((c) => c.independence)).toEqual([
      { counts: true, eligible: true, first: null, through: SALE },
      ...[1, 2, 3].map(() => ({ counts: false, eligible: true, first: mine[0].id, through: SALE })),
    ]);
    expect(mine.every((c) => c.followed === true)).toBe(true); // every case is kept and followed; only the mark differs
  });
});

describe('a night computed twice changes nothing (rule 7)', () => {
  it.each([S, holding[0], holding[3], SALE])('%s again, right after: nothing to write', (session) => {
    expect(counts(plan(session, runTo(session)))).toEqual([0, 0, 0, 0]);
  });
  it('every night again from the first: nothing to write, and the held documents are not touched', () => {
    const held = runTo(SALE);
    const before = text(held);
    for (const d of NIGHTS.filter((n) => n <= SALE)) expect(counts(plan(d, held))).toEqual([0, 0, 0, 0]);
    expect(text(held)).toBe(before);
  });
  it('a past row stands when its bars are changed afterwards: no new row, no new case, nothing rewritten', () => {
    const held = runTo(holding[0]);
    const changed = stocksOn(S, (b) => b.map((x) => ({ ...x, close: x.close * 0.5 })));
    expect(counts(plan(S, held, { stocks: changed }))).toEqual([0, 0, 0, 0]);
  });
  it('the same nights in another run, at another time of day: the same but for the time they were computed', () => {
    const held = empty();
    for (const d of NIGHTS.filter((n) => n <= SALE)) write(held, plan(d, held, { computedAt: `${d}T18:30:00.000Z` }));
    expect(text(held).replaceAll('T18:30:00.000Z', 'T12:00:00.000Z')).toBe(text(runTo(SALE)));
  });
});

describe('a run that died part-way', () => {
  it('a row held without its case: the case is made from the held row, never from a new reading', () => {
    const held = empty();
    const p = plan(S, held);
    write(held, { ...p, cases: [] });
    const again = plan(S, held, { stocks: stocksOn(S, (b) => b.map((x) => ({ ...x, high: x.high * 2 }))), computedAt: 'later' });
    expect(again.rows).toEqual([]);
    expect(again.cases).toEqual(p.cases);
  });
  it('a missed night\'s fill check is made on a later one, on the entry session\'s own price', () => {
    const held = empty();
    write(held, plan(S, held));
    const p = plan(holding[1], held);
    expect(p.fillChecks.map((f) => [f.id, f.fillCheck.session, f.fillCheck.price])).toEqual([['2026-12-21_AAPL_tf1', holding[0], 100.65], ['2026-12-21_MSFT_tf1', holding[0], 101]]);
  });
  it('fill check and ending on one night, when the runs were missed throughout', () => {
    const held = empty();
    write(held, plan(S, held));
    const p = plan(SALE, held);
    expect(p.fillChecks).toHaveLength(2);
    expect(p.endings.map((e) => e.ending.kind)).toEqual(['stop', 'time_limit']);
  });
  it('a night asked for after a later one has its case: refused, never marked wrongly', () => {
    const held = empty();
    write(held, plan(holding[1], held));
    expect([...held.cases.keys()]).toEqual([`${holding[1]}_MSFT_tf1`]);
    expect(() => plan(S, held)).toThrow('has a case after 2026-12-21 already');
  });
});

describe('nothing after the session is read, and the fence holds here too', () => {
  it('everything after the session rewritten: the same plan', () => {
    const held = runTo(holding[2]);
    const wild = stocksOn(holding[3], (b) => b.map((x) => (x.date > holding[3] ? { ...x, open: 9999, close: 1 } : x)));
    expect(plan(holding[3], held, { stocks: wild })).toEqual(plan(holding[3], held));
  });
  it('outcomes off: rows and cases only; the caller must say which', () => {
    const held = empty();
    write(held, plan(S, held));
    expect(counts(plan(holding[0], held, { outcomes: false })).slice(2)).toEqual([0, 0]);
    expect(() => plan(S, empty(), { outcomes: undefined })).toThrow('the caller\'s to say');
  });
  it('a held case of a reserved night: the fence throws, no outcome is made', () => {
    const past = '2026-10-14';
    const history = historyFrom('AAPL', [...barsAfter(past, Array.from({ length: 12 }, () => [101, 101.2])), ...pullbackBars(past)]);
    const stocks = [{ symbol: 'AAPL', history, fundHistory: null, facts: null, factsSource: null }];
    const held = empty();
    const on = (session, outcomes) => planNight({ session, stocks, nights: nightsTo('2026-11-02'), held, outcomes, computedAt: COMPUTED_AT, reconstruction: true });
    write(held, on(past, true));
    expect(held.cases.size).toBe(1);
    const [next] = sessionsAfter(past, 1);
    expect(() => on(next, true)).toThrow('no outcome is read for a setup found on 2026-10-14');
    expect(on(next, false).fillChecks).toEqual([]);
  });
});
