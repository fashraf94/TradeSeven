// api/_utils/setupScan/night.test.js
//
// Beta task 5.2, session 1 — THE NIGHTS IN ORDER, against what is already held (rule 7, "frozen as computed"): each
// night's rows and cases once, the fill check the morning after the entry, the ending when it comes, and a night computed
// twice writes nothing. Live nights, after 18 Dec 2026: the only ones whose outcomes this planner may follow.

import { describe, it, expect, vi } from 'vitest';
import { nightsWaitedFor, planNight } from './night.js';
import { dailyPricesOf } from './priceSources.js';
import { scheduleOf } from './schedule.js';
import { barsAfter, COMPUTED_AT, factsOf, historyFrom, keptBars, indicatedFor, nightsTo, notStorable, pullbackBars, sessionsAfter } from './__fixtures__/scanBars.js';

// Its longest rows take 2 to 3 seconds alone (the calendar is slow to ask), too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 15_000 });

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
const stocksOn = (session, change = (b) => b) => ['AAPL', 'MSFT'].map((symbol) => ({ symbol, history: historyFrom(symbol, change(bars(symbol))), fundHistory: fund, facts: factsOf(session) }));

/** What a store would hold after writing a plan: creates only where nothing is, the two additions only on their own fields. */
function write(held, plan) {
  for (const r of plan.rows) { if (held.rows.has(r.id)) throw new Error(`a row was written twice: ${r.id}`); held.rows.set(r.id, structuredClone(r)); }
  for (const c of plan.cases) { if (held.cases.has(c.id)) throw new Error(`a case was written twice: ${c.id}`); held.cases.set(c.id, structuredClone(c)); }
  for (const { id, ...f } of plan.fillChecks) { const c = held.cases.get(id); if (c.fillCheck !== null) throw new Error(`a fill check was written twice: ${id}`); Object.assign(c, structuredClone(f)); }
  for (const { id, ending } of plan.endings) { const c = held.cases.get(id); if (c.ending !== null) throw new Error(`an ending was written twice: ${id}`); c.ending = structuredClone(ending); }
}
/** `lastFinished`: unless a row says otherwise, the night before (none for the first): the nights were run in order. */
const plan = (session, held, extra = {}) => planNight({ session, lastFinished: NIGHTS[NIGHTS.indexOf(session) - 1] ?? null, stocks: stocksOn(session), factsSource: 'stored', nights: nightsTo(NIGHTS.at(-1)), held, outcomes: true, computedAt: `${session}T12:00:00.000Z`, reconstruction: false, ...extra });
const empty = () => ({ rows: new Map(), cases: new Map() });
const counts = (p) => [p.rows.length, p.cases.length, p.fillChecks.length, p.endings.length];
const text = (held) => JSON.stringify([[...held.rows].sort(), [...held.cases].sort()]);
const runTo = (last) => { const held = empty(); for (const d of NIGHTS.filter((n) => n <= last)) write(held, plan(d, held)); return held; };

describe('the nights in order', () => {
  it('the signal night makes the rows and the cases, with nothing about the next session', () => {
    const p = plan(S, empty());
    expect(counts(p)).toEqual([2, 2, 0, 0]);
    for (const reconstruction of [true, false]) expect([...plan(S, empty(), { reconstruction }).rows, ...plan(S, empty(), { reconstruction }).cases].map((x) => x.reconstruction)).toEqual(Array(4).fill(reconstruction));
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
  it('each addition says when it was made and what it decided; prices are asked for no later than the night', () => {
    const held = runTo(S);
    const asked = [];
    const high = stocksOn(holding[0], (b) => b.map((x) => (x.date === holding[0] ? { ...x, open: 103.2, high: 104 } : x)));
    const p = plan(holding[0], held, { stocks: high, priceSource: (a) => { asked.push(...a.sessions); return dailyPricesOf(a); } });
    expect(p.fillChecks.map((f) => [f.followed, f.notFollowedWhy, f.fillCheck.computedAt])).toEqual(Array(2).fill([false, 'fill_check', `${holding[0]}T12:00:00.000Z`]));
    expect(asked).toEqual([holding[0], holding[0]]);
    const end = plan(holding[3], runTo(holding[2])).endings.find((e) => e.id === `${S}_AAPL_tf1`);
    expect(end.ending.computedAt).toBe(`${holding[3]}T12:00:00.000Z`);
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
  it('the rows and cases written, the fill checks lost: made on the next night, on the entry session\'s own price', () => {
    const held = empty();
    write(held, plan(S, held));
    write(held, { ...plan(holding[0], held), fillChecks: [] });
    const p = plan(holding[1], held);
    expect(p.fillChecks.map((f) => [f.id, f.fillCheck.session, f.fillCheck.price])).toEqual([['2026-12-21_AAPL_tf1', holding[0], 100.65], ['2026-12-21_MSFT_tf1', holding[0], 101]]);
  });
  it('fill check and ending on one night, when neither was ever written', () => {
    const held = empty();
    for (const d of NIGHTS.filter((n) => n < SALE)) write(held, { ...plan(d, held), fillChecks: [], endings: [] });
    const p = plan(SALE, held);
    expect(p.fillChecks.filter((f) => f.id.startsWith(S))).toHaveLength(2);
    expect(p.endings.filter((e) => e.id.startsWith(S)).map((e) => e.ending.kind)).toEqual(['stop', 'time_limit']);
  });
});

describe('the nights are taken in order, none skipped: the independence mark rests on the ones before', () => {
  it('a night beyond the next one is refused, whatever is held; the next one and any before it are not', () => {
    const held = runTo(S);
    expect(() => plan(holding[1], held, { lastFinished: S })).toThrow(`the night after ${S} is not finished, so ${holding[1]} is out of turn`);
    expect(() => plan(holding[0], held, { lastFinished: S })).not.toThrow();
    expect(counts(plan(S, runTo(holding[2]), { lastFinished: holding[2] }))).toEqual([0, 0, 0, 0]);
  });
  it('why: a night skipped would let a covered setup count', () => {
    const skipped = plan(holding[1], empty(), { lastFinished: null }); // the caller says, wrongly, that this is the first night
    expect(skipped.cases.find((c) => c.symbol === 'MSFT').independence.counts).toBe(true);
    expect([...runTo(holding[1]).cases.values()].find((c) => c.id === `${holding[1]}_MSFT_tf1`).independence.counts).toBe(false);
  });
  it('a stock whose later case is held already: that case is refused and named, its row is made, and the other stock goes on', () => {
    const held = empty();
    write(held, plan(holding[1], held, { lastFinished: null }));
    expect([...held.cases.keys()]).toEqual([`${holding[1]}_MSFT_tf1`]);
    const p = plan(S, held);
    expect(p.refused).toEqual([{ id: `${S}_MSFT_tf1`, why: 'a_later_case_is_held' }]);
    expect(p.rows.map((r) => r.symbol)).toEqual(['AAPL', 'MSFT']);
    expect(p.cases.map((x) => x.symbol)).toEqual(['AAPL']);
  });
  it('the caller must say which night was finished last, and hand no stock in twice', () => {
    expect(() => plan(S, empty(), { lastFinished: undefined })).toThrow('the caller\'s to say');
    expect(() => plan(S, empty(), { stocks: [...stocksOn(S), ...stocksOn(S)] })).toThrow('handed in twice');
  });
  it('a night called the first while an earlier case is held is refused', () => {
    expect(() => plan(holding[1], runTo(S), { lastFinished: null })).toThrow(`${holding[1]} is not the first night`);
  });
  it('a case whose kept dates are no longer its schedule\'s, or whose fund was not handed in: that case is refused and named, the rest go on', () => {
    const AAPL = `${S}_AAPL_tf1`;
    const good = plan(holding[0], runTo(S));
    const moved = runTo(S);
    moved.cases.get(AAPL).dueSession = '2027-01-06';
    const p = plan(holding[0], moved);
    expect([p.refused, p.rows, p.fillChecks]).toEqual([[{ id: AAPL, why: 'dates_not_its_schedule' }], good.rows, good.fillChecks.filter((f) => f.id !== AAPL)]);
    const noFund = { stocks: stocksOn(holding[0]).map((x) => (x.symbol === 'AAPL' ? { ...x, fundHistory: null } : x)) };
    expect(plan(holding[0], moved, noFund).refused).toEqual([{ id: AAPL, why: 'dates_not_its_schedule' }]); // the first that holds
    const old = runTo(S);
    old.cases.get(AAPL).levels.rule = 'pullback-resume-levels/v0';
    const r = plan(holding[0], old, noFund);
    expect([r.refused, r.rows]).toEqual([[{ id: AAPL, why: 'levels_of_another_rule' }], good.rows]);
    const resorted = runTo(S); // the list moved the stock to another sector since: its row takes today's fund, its case waits
    resorted.cases.get(AAPL).sectorFund = 'XLF';
    const m = plan(holding[0], resorted);
    expect([m.refused, m.rows, m.fillChecks]).toEqual([[{ id: AAPL, why: 'fund_not_handed' }], good.rows, good.fillChecks.filter((f) => f.id !== AAPL)]);
    const q = plan(holding[0], runTo(S), noFund);
    expect([q.refused, q.rows, q.fillChecks]).toEqual([[{ id: AAPL, why: 'fund_not_handed' }], good.rows, good.fillChecks.filter((f) => f.id !== AAPL)]);
    expect(good.refused).toEqual([]);
  });
  it('a stock the list moved to another sector (session 3, ruling 7): the row uses today\'s fund, and the case is followed with its own, from its fill check to its ending', () => {
    const AAPL = `${S}_AAPL_tf1`;
    // XLF moves otherwise than XLK over the same days, so a case measured with the wrong one of the two shows
    const xlf = historyFrom('XLF', [...barsAfter(S, Array.from({ length: 12 }, (_, i) => [30 + 0.1 * i, 30.07 + 0.1 * i])), ...keptBars(S, { closeAt: (i) => 30 - 0.02 * i, range: 0.3 })]);
    const run = (funds, move) => {
      const held = runTo(S);
      if (move) held.cases.get(AAPL).sectorFund = 'XLF'; // as it was kept, before the list moved the stock to XLK
      const seen = [];
      for (const d of NIGHTS.filter((n) => n > S && n <= holding[3])) { const p = plan(d, held, funds === undefined ? {} : { funds }); seen.push(...p.refused); write(held, p); }
      return { held, seen, kase: held.cases.get(AAPL) };
    };
    const funds = new Map([['XLK', fund], ['XLF', xlf]]);
    const [stayed, moved] = [run(funds, false), run(funds, true)];
    expect([stayed.seen, moved.seen]).toEqual([[], []]);
    expect([...moved.held.rows.values()]).toEqual([...stayed.held.rows.values()]); // the rows use today's fund
    expect(moved.kase.fillCheck.fund).toEqual({ symbol: 'XLF', price: 30, source: stayed.kase.fillCheck.fund.source, why: null });
    expect(stayed.kase.fillCheck.fund).toMatchObject({ symbol: 'XLK', price: 50.2 });
    // the stop's sale is the open of the fourth session: XLF 30.3 against 30, XLK 50.2 against 50.2
    expect([moved.kase.ending.kind, moved.kase.ending.sale.fund.symbol, moved.kase.ending.sale.fund.move]).toEqual(['stop', 'XLF', 30.3 / 30 - 1]);
    expect([stayed.kase.ending.sale.fund.symbol, stayed.kase.ending.sale.fund.move]).toEqual(['XLK', 0]);
    // the stock's own side of the ending is the same: only the comparison is another fund's
    const own = ({ fund: _f, relative: _r, ...rest }) => rest;
    expect(own(moved.kase.ending.sale)).toEqual(own(stayed.kase.ending.sale));
    // and the option changes nothing for a stock that did not move, whether it is handed in or not
    expect(run(undefined, false).held).toEqual(stayed.held);
    // a history under another fund's name is not that fund's: refused, as with none at all
    const refused = [{ id: AAPL, why: 'fund_not_handed' }];
    const first = (over) => { const held = runTo(S); held.cases.get(AAPL).sectorFund = 'XLF'; return plan(holding[0], held, over).refused; };
    expect([first({ funds: new Map([['XLF', fund]]) }), first({ funds: new Map([['XLK', fund]]) }), first({ funds: null }), first({})]).toEqual([refused, refused, refused, refused]);
    // a stock handed in with no fund at all today still follows its case with its own
    const bare = { stocks: stocksOn(holding[0]).map((x) => ({ ...x, fundHistory: null })), funds };
    expect(plan(holding[0], runTo(S), bare).fillChecks).toEqual(plan(holding[0], runTo(S)).fillChecks);
  });
  it('a stock that left the list: no row, and its open case is followed to its end; an unlisted name with nothing to follow is refused', () => {
    const asIf = (held) => { // the store as it would be had AAPL been called ZZGONE and left the list after the signal night
      const kase = { ...held.cases.get(`${S}_AAPL_tf1`), id: `${S}_ZZGONE_tf1`, symbol: 'ZZGONE' };
      return { rows: new Map(), cases: new Map([[kase.id, kase]]) };
    };
    const gone = (session) => [{ symbol: 'ZZGONE', history: historyFrom('ZZGONE', bars('AAPL')), fundHistory: fund, facts: null }, ...stocksOn(session).filter((x) => x.symbol === 'MSFT')];
    const held = asIf(runTo(S));
    const ends = [];
    for (const d of NIGHTS.filter((n) => n > S && n <= holding[3])) { const p = plan(d, held, { stocks: gone(d) }); expect(p.rows.map((r) => r.symbol)).toEqual(['MSFT']); ends.push(...p.endings.map((e) => [e.id, e.ending.kind])); write(held, p); }
    expect(counts(plan(holding[3], held, { stocks: gone(holding[3]) }))).toEqual([0, 0, 0, 0]); // the same night again, its case now ended: nothing, and no refusal
    expect(ends).toEqual([[`${S}_ZZGONE_tf1`, 'stop']]);
    expect(() => plan(S, empty(), { stocks: gone(S) })).toThrow('ZZGONE is not a stock of the list');
  });
  it('the order the store gives the cases in changes nothing', () => {
    const held = runTo(holding[2]);
    const turned = { rows: held.rows, cases: new Map([...held.cases].reverse()) };
    expect(plan(holding[3], turned)).toEqual({ ...plan(holding[3], held) });
    // two cases that count, far apart, handed in latest first: the later one is the one that covers
    const mine = [...held.cases.values()].filter((c) => c.symbol === 'MSFT');
    const older = { ...mine[0], id: 'older', signalSession: '2026-11-02', independence: { counts: true, eligible: true, first: null, through: '2026-11-18' } };
    const next = plan(holding[1], { rows: new Map(), cases: new Map([[mine[0].id, mine[0]], ['older', older]]) }, { outcomes: false }).cases.find((c) => c.symbol === 'MSFT');
    expect(next.independence).toMatchObject({ counts: false, first: `${S}_MSFT_tf1` });
  });
  it('a night the calendar cannot follow a setup from is refused, never written as a case that cannot be followed', () => {
    expect(() => plan('2027-12-15', empty(), { lastFinished: null })).toThrow('the market calendar does not reach the end of a setup found on 2027-12-15');
    expect(() => plan('2027-12-14', empty(), { lastFinished: null })).not.toThrow('calendar');
  });
  it('the night\'s row of a setup whose case was never made is named when its stock is not handed in, and only that', () => {
    const held = empty();
    write(held, { ...plan(S, held), cases: [] });
    const msft = { stocks: stocksOn(S).filter((x) => x.symbol === 'MSFT') };
    expect(plan(S, held, msft).notHanded).toEqual([`${S}_AAPL_tf1`]);
    expect(plan(S, runTo(S), msft).notHanded).toEqual([]); // its case is there
    const next = runTo(holding[0]);
    expect([next.rows.get(`${holding[0]}_AAPL_tf1`).answer, plan(holding[0], next, { stocks: stocksOn(holding[0]).filter((x) => x.symbol === 'MSFT'), outcomes: false }).notHanded]).toEqual(['nothing_yet', []]);
  });
  it('a followed case whose stock was not handed in is named, not left open in silence', () => {
    const held = runTo(holding[1]);
    const only = (symbol) => ({ stocks: stocksOn(holding[2]).filter((x) => x.symbol === symbol) });
    expect(plan(holding[2], held, only('AAPL')).notHanded).toEqual([`${S}_MSFT_tf1`, `${holding[1]}_MSFT_tf1`]);
    expect(plan(holding[2], held).notHanded).toEqual([]);
    expect(plan(holding[2], held, { ...only('AAPL'), outcomes: false }).notHanded).toEqual([]);
  });
});

describe('a night waits until it and its window are complete: nothing late is frozen as missing', () => {
  const D = holding[1];
  const FACTS = { status: 'complete' };
  const nothing = (waitingFor, waitingForFacts = false) => ({ waitingFor, waitingForFacts, rows: [], cases: [], refused: [], fillChecks: [], endings: [], notHanded: [] });
  const withNight = (d, doc) => { const n = nightsTo(NIGHTS.at(-1)); if (doc === undefined) n.delete(d); else n.set(d, doc); return { nights: n }; };
  const HELD = { held: true, rejected: [], splits: [] };
  it.each([
    ['no document', undefined], ['a partial night', { status: 'partial', splits: { held: false } }], ['a partial night with its splits', { status: 'partial', splits: HELD }],
    ['a failed night', { status: 'failed', splits: HELD }], ['a night kept with no splits file and no scan yet', { status: 'complete', splits: { held: false, by: 'ratio_check', scan: null } }],
    ['no split answer of any kind', { status: 'complete', splits: null }],
  ])('%s: the night itself, or one inside the window, is named and nothing is planned', (_n, doc) => {
    const held = runTo(holding[0]);
    expect(plan(D, held, withNight(D, doc && { ...doc, facts: FACTS }))).toEqual(nothing([D], doc === undefined));
    expect(plan(D, held, withNight('2026-11-10', doc))).toEqual(nothing(['2026-11-10']));
  });
  it('once it is in, the same plan as if it had never been late: no fill check lost, no case broken', () => {
    const held = runTo(holding[0]);
    const late = { stocks: stocksOn(D, (b) => b.filter((x) => x.date !== D)), ...withNight(D, undefined) };
    write(held, plan(D, held, late));
    expect(plan(D, held)).toEqual(plan(D, runTo(holding[0])));
    // and what waiting saves: the same missing bar on a night called complete breaks every open case, once and for good
    const early = plan(D, held, { stocks: late.stocks });
    expect(early.endings.map((e) => [e.ending.kind, e.ending.why])).toEqual([['broken', 'gap'], ['broken', 'gap']]);
  });
  it.each([['not begun', undefined], ['stopped at the deadline', { status: 'deferred', reason: 'deadline' }]])('task 5.1\'s facts for the night %s: stored facts are waited for, never frozen as missing; computed ones are the caller\'s', (_n, facts) => {
    const held = runTo(holding[0]);
    const doc = { status: 'complete', splits: HELD, ...(facts && { facts }) };
    const bare = { ...withNight(D, doc), stocks: stocksOn(D).map((x) => ({ ...x, facts: null })) };
    expect(plan(D, held, bare)).toEqual(nothing([], true));
    expect(plan(D, held, withNight(holding[0], doc)).rows).toHaveLength(2); // an older night's are not this night's
    expect(plan(D, held, { ...withNight(D, doc), factsSource: 'computed' }).rows.map((r) => r.facts.source)).toEqual(['computed', 'computed']);
    expect(() => plan(D, held, { ...bare, factsSource: null })).toThrow('`factsSource` is the caller\'s to say');
  });
  it('a complete night that says a stock had no bar, or a split with no ratio, is an answer: it is not waited for', () => {
    expect(plan(D, runTo(holding[0]), withNight(D, { status: 'complete', splits: indicatedFor('AAPL'), facts: FACTS })).endings.map((e) => [e.id, e.ending.why])).toEqual([[`${S}_AAPL_tf1`, 'split_unverified']]);
    expect(plan(D, runTo(holding[0]), withNight(D, { status: 'complete', splits: { held: false, by: 'ratio_check', scan: { indicated: [], unknown: ['AAPL'] } }, facts: FACTS })).rows).toHaveLength(2);
  });
  it('the window is the evaluator\'s 55 sessions: the 56th back is not waited for, and the 55th only for its bars', () => {
    const sessions = [...nightsTo(D).keys()];
    const oldest = sessions.at(-55);
    expect(nightsWaitedFor(D, withNight(sessions.at(-56), undefined).nights)).toEqual([]);
    expect(nightsWaitedFor(D, withNight(oldest, undefined).nights)).toEqual([oldest]);
    expect(nightsWaitedFor(D, withNight(oldest, { status: 'complete', splits: { held: false, by: 'ratio_check', scan: null } }).nights)).toEqual([]);
    expect(nightsWaitedFor(D, new Map())).toHaveLength(55);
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
    const stocks = [{ symbol: 'AAPL', history, fundHistory: null, facts: null }];
    const held = empty();
    const on = (session, outcomes) => planNight({ session, lastFinished: session === past ? null : past, stocks, factsSource: 'computed', nights: nightsTo('2026-11-02'), held, outcomes, computedAt: COMPUTED_AT, reconstruction: true });
    write(held, on(past, true));
    expect(held.cases.size).toBe(1);
    const [next] = sessionsAfter(past, 1);
    expect(() => on(next, true)).toThrow('no outcome is read for a setup found on 2026-10-14');
    expect(on(next, false).fillChecks).toEqual([]);
  });
});
