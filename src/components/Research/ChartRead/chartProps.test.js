// src/components/Research/ChartRead/chartProps.test.js
//
// The Chart view's read — WHAT THE CHART IS HANDED, every case (MK-5, MK-7, UC-1 – UC-5, CR-5, CR-7; ST-7 of the build
// prompt of 3 Dec 2026; spec docs/specs/CHART_READ_SPEC_V1.md).

import { describe, it, expect, beforeAll } from 'vitest';
import { bodyFor } from './__fixtures__/chartReadRecords.js';
import { readLineOf } from './chartRead.js';
import * as CP from './chartProps.js';
import { chartReadProps, barsMatchTimeframe } from './chartProps.js';
import { CHART_READ_COPY } from './chartReadCopy.js';

// FX-4's predicate, read through the namespace so the file loads before it exists (its rows then fail, not the file).
const weeklyAveragesHideMarks = (...a) => CP.weeklyAveragesHideMarks(...a);

const SESSION = '2026-11-17';
const L = {};
beforeAll(async () => {
  for (const s of ['VALID_PULLBACK', 'REGIME_A', 'UNKNOWN_V', 'SPLIT']) L[s] = readLineOf(await bodyFor(s, { session: SESSION }));
  L.ABSENT = readLineOf({ answer: 'absent', symbol: 'ABC', servedAt: 1, sessionsTried: [SESSION], read: null, previous: null });
});
const at = (over) => ({ line: L.VALID_PULLBACK, timeframe: '1D', battle: false, ruleOn: true, lit: [], dailyDates: ['2026-11-17'], ...over });
const ALL = [1, 2, 3, 4, 5, 6, 7];

describe('review L2-1: barsMatchTimeframe', () => {
  const days = (dates) => dates.map((date) => ({ date }));
  it('a day series is 1D, a week series is 1W; a mismatch, too few bars or any other timeframe is no', () => {
    const d = days(['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-16', '2026-11-17', '2026-11-18']);
    const w = days(['2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16']);
    expect([barsMatchTimeframe(d, '1D'), barsMatchTimeframe(d, '1W'), barsMatchTimeframe(w, '1W'), barsMatchTimeframe(w, '1D')]).toEqual([true, false, true, false]);
    expect(barsMatchTimeframe(d.slice(0, 2), '1D')).toBe(false);
    expect(barsMatchTimeframe(d, 'battle')).toBe(false);
    expect(barsMatchTimeframe(null, '1D')).toBe(false);
    // a synthetic current-week bar dated today does not tip a week series
    expect(barsMatchTimeframe([...w, { date: '2026-11-18' }], '1W')).toBe(true);
  });
});

describe('chartReadProps', () => {
  it('1D: the raw candles (no note on the plot, R7-3), the Rule chip on, every mark that exists drawn (ST-7)', () => {
    const p = chartReadProps(at());
    expect(p).toEqual({ candleBasis: 'raw', recentBars: true, planRoom: CP.MARKS_ROOM, ruleChip: { on: true, label: 'Rule' }, ruleMarks: { marks: L.VALID_PULLBACK.marks, shown: ALL, lit: [], dailyDates: ['2026-11-17'] } });
  });
  it('1W: the chip and the marks; no basis (1W bars are raw already, UC-5)', () => {
    const p = chartReadProps(at({ timeframe: '1W' }));
    expect(p.candleBasis).toBeUndefined();
    expect(p.basisNote).toBeUndefined();
    expect(p.ruleMarks.shown).toEqual(ALL);
  });
  it('the Rule chip off: the chip stays, the marks go — but the shown card\'s marks stay, lit (ST-7)', () => {
    expect(chartReadProps(at({ ruleOn: false }))).toEqual({ candleBasis: 'raw', recentBars: true, planRoom: CP.MARKS_ROOM, ruleChip: { on: false, label: 'Rule' } });
    expect(chartReadProps(at({ ruleOn: false, lit: [4, 1] })).ruleMarks).toMatchObject({ shown: [1, 4], lit: [4, 1] });
    expect(chartReadProps(at({ ruleOn: false, lit: [4, 1] })).ruleChip).toEqual({ on: false, label: 'Rule' });
  });
  it('the Battle chart: one 20-day stub, labelled with the record\'s day — no chip, no marks, no basis (MK-5, MK-7, UC-5)', () => {
    const p = chartReadProps(at({ battle: true, timeframe: '1D' }));
    expect(p).toEqual({ dailyStub: { value: L.VALID_PULLBACK.marks.find((m) => m.n === 1).value, label: '20-day · daily · Tue close' } });
  });
  it('a read that shows no checks: the 1D candles still unadjusted under it (CR-7); no chip, no marks; Battle and 1W nothing', () => {
    for (const k of ['UNKNOWN_V', 'SPLIT', 'ABSENT']) {
      expect(chartReadProps(at({ line: L[k] }))).toEqual({ candleBasis: 'raw' });
      expect(chartReadProps(at({ line: L[k], timeframe: '1W' }))).toBeNull();
      expect(chartReadProps(at({ line: L[k], battle: true }))).toBeNull();
    }
  });
  it('no read (off, loading, hidden, failed): nothing at all', () => {
    expect(chartReadProps(at({ line: null }))).toBeNull();
    expect(chartReadProps(at({ line: null, battle: true }))).toBeNull();
  });
  it('any other timeframe (the bomb views): nothing', () => {
    for (const tf of ['bomb', 'spectate', '1M']) expect(chartReadProps(at({ timeframe: tf }))).toBeNull();
  });
  it('regime: every mark the record has (Rule on), the uptrend\'s 1, 2, 3 lit by the read card (ST-7)', () => {
    const exist = [...new Set(L.REGIME_A.marks.map((m) => m.n))].sort((a, b) => a - b);
    expect(chartReadProps(at({ line: L.REGIME_A, lit: [1, 2, 3] })).ruleMarks).toMatchObject({ shown: exist, lit: [1, 2, 3] });
  });
});

describe('FX-4 (founder Q-4): on 1W with SMA on, marks 1, 2 and 3 are not drawn, lit or unlit', () => {
  it('1W + SMA: 1 – 3 leave the shown and the lit lists; every other mark stays', () => {
    expect(chartReadProps(at({ timeframe: '1W', smaOn: true })).ruleMarks).toMatchObject({ shown: [4, 5, 6, 7], lit: [] });
    expect(chartReadProps(at({ timeframe: '1W', smaOn: true, lit: [2, 3] })).ruleMarks).toMatchObject({ shown: [4, 5, 6, 7], lit: [] });
    expect(chartReadProps(at({ timeframe: '1W', smaOn: true, lit: [4, 1] })).ruleMarks.lit).toEqual([4]);
    // the Rule chip off and a card citing only 1 – 3: nothing to draw at all
    expect(chartReadProps(at({ timeframe: '1W', smaOn: true, ruleOn: false, lit: [1, 2, 3] })).ruleMarks).toBeUndefined();
  });
  it('SMA off, or 1D: the marks come back', () => {
    expect(chartReadProps(at({ timeframe: '1W', smaOn: false })).ruleMarks.shown).toEqual(ALL);
    expect(chartReadProps(at({ timeframe: '1D', smaOn: true })).ruleMarks.shown).toEqual(ALL);
    expect(chartReadProps(at({ timeframe: '1D', smaOn: true, lit: [2, 3] })).ruleMarks).toMatchObject({ shown: ALL, lit: [2, 3] });
  });
  it('the state that hides them is one named predicate, and its quiet line is the copy module\'s', () => {
    expect([weeklyAveragesHideMarks({ timeframe: '1W', smaOn: true }), weeklyAveragesHideMarks({ timeframe: '1W', smaOn: false }), weeklyAveragesHideMarks({ timeframe: '1D', smaOn: true }), weeklyAveragesHideMarks({ timeframe: 'battle', smaOn: true })]).toEqual([true, false, false, false]);
    expect(CHART_READ_COPY.weeklyAveragesNote).toBe('On 1W the drawn averages are weekly; marks 1 to 3 are on 1D.');
  });
});

describe('ST-7: Rule on draws every mark that exists, unlit unless the shown card lights it; Rule off draws only the card\'s', () => {
  it('Rule on: every mark that exists; the card\'s marks lit', () => {
    expect(chartReadProps(at()).ruleMarks).toMatchObject({ shown: ALL, lit: [] });
    expect(chartReadProps(at({ lit: [2, 3] })).ruleMarks).toMatchObject({ shown: ALL, lit: [2, 3] });
  });
  it('Rule off: no marks — but the shown card\'s marks show, lit, and the chip still reads off', () => {
    expect(chartReadProps(at({ ruleOn: false })).ruleMarks).toBeUndefined();
    const p = chartReadProps(at({ ruleOn: false, lit: [4, 1] }));
    expect(p.ruleMarks).toMatchObject({ shown: [1, 4], lit: [4, 1] });
    expect(p.ruleChip).toEqual({ on: false, label: 'Rule' });
  });
  it('a mark the record does not have is never drawn, with Rule on or off', () => {
    const line = { ...L.VALID_PULLBACK, marks: L.VALID_PULLBACK.marks.filter((m) => m.n !== 6) };
    expect(chartReadProps(at({ line })).ruleMarks.shown).toEqual([1, 2, 3, 4, 5, 7]);
    expect(chartReadProps(at({ line, ruleOn: false, lit: [6, 5] })).ruleMarks).toMatchObject({ shown: [5], lit: [5] });
  });
  it('no prop asks for a compact chart or a disabled chip any more (the compact chart went)', () => {
    const p = chartReadProps(at({ compact: true, ruleOn: false }));
    expect(p.ruleMarks).toBeUndefined();
    expect(p.ruleChip).toEqual({ on: false, label: 'Rule' });
    expect(Object.keys(p).sort()).toEqual(['candleBasis', 'planRoom', 'recentBars', 'ruleChip']);
  });
  it('a tapped mark that does not exist is never lit', () => {
    const regime = chartReadProps(at({ line: L.REGIME_A, lit: [9, 1] }));
    expect(regime.ruleMarks.lit).toEqual([1]);
  });
});

describe('SE-1 (build prompt of 4 Dec 2026): the read\'s 1D and 1W charts open on their last N bars', () => {
  const recentRange = (...a) => CP.recentRange(...a);
  const recentBarCount = (...a) => CP.recentBarCount(...a);
  it('N = the plot\'s width ÷ 7 px: 47 at 335, 55 at 390, 85 at 600, 157 at 1100', () => {
    expect([335, 390, 600, 1100].map(recentBarCount)).toEqual([47, 55, 85, 157]);
    expect([CP.RECENT_BAR_PX, CP.RECENT_MIN_BARS]).toEqual([7, 30]);
  });
  it('never fewer than 30: a 150 px plot opens on 30, not 21', () => {
    expect(recentBarCount(150)).toBe(30);
    expect(recentRange({ count: 200, width: 150 })).toEqual({ from: 199 - 30 + 0.5, to: 199.5 });
  });
  it('never more than exist: fewer bars than N is no range (every bar, fitted, as today)', () => {
    expect(recentRange({ count: 47, width: 335 })).toBeNull();
    expect(recentRange({ count: 48, width: 335 })).toEqual({ from: 0.5, to: 47.5 });
    expect(recentRange({ count: 124, width: 1100 })).toBeNull();
  });
  it('the last N bars, the last at the right edge; with the plan\'s room, N bars in what the room leaves and the room past the last', () => {
    expect(recentRange({ count: 125, width: 335 })).toEqual({ from: 124 - 47 + 0.5, to: 124.5 });
    const r = recentRange({ count: 125, width: 335, room: 52 });
    const spacing = 335 / (r.to - r.from);
    expect(r.from).toBe(124 - 47 + 0.5);
    expect(spacing * 47).toBeCloseTo(335 - 52, 9);
    expect((r.to - 124.5) * spacing).toBeCloseTo(52, 9);
  });
  it('nothing known (no bars, no width yet): no range', () => {
    for (const p of [{ count: 0, width: 335 }, { count: 200, width: 0 }, { count: 200, width: NaN }, { count: NaN, width: 335 }]) expect(recentRange(p)).toBeNull();
  });
  it('handed on the read\'s 1D and 1W charts with checks only: never on Battle, a read with no checks, no read or the bomb views', () => {
    expect(chartReadProps(at()).recentBars).toBe(true);
    expect(chartReadProps(at({ timeframe: '1W' })).recentBars).toBe(true);
    expect(chartReadProps(at({ battle: true }))?.recentBars).toBeUndefined();
    for (const k of ['UNKNOWN_V', 'SPLIT', 'ABSENT']) expect(chartReadProps(at({ line: L[k] }))?.recentBars).toBeUndefined();
    expect(chartReadProps(at({ line: null }))).toBeNull();
    for (const tf of ['bomb', 'spectate', null]) expect(chartReadProps(at({ timeframe: tf }))).toBeNull();
  });
});

describe('FA-9 (build prompt of 4 Dec 2026): where the levels card exists, its stop and target ride for the price scale on every card', () => {
  const PLAN = { stop: 193.22, target: 211.61, close: 200.37, day: '2026-11-17' };
  it('1D and 1W: `planScale` with the card\'s levels, drawn lines only with `plan`', () => {
    for (const timeframe of ['1D', '1W']) {
      const p = chartReadProps(at({ timeframe, planScale: PLAN }));
      expect(p.ruleMarks.planScale).toEqual({ stop: 193.22, target: 211.61, day: '2026-11-17' });
      expect('plan' in p.ruleMarks).toBe(false);
      expect(chartReadProps(at({ timeframe, planScale: PLAN, plan: PLAN })).ruleMarks.plan).toMatchObject({ stop: 193.22 });
    }
  });
  it('with no mark shown (the Rule chip off, a card that lights none): the marks\' key still carries the levels', () => {
    const p = chartReadProps(at({ ruleOn: false, lit: [], planScale: PLAN }));
    expect(p.ruleMarks).toMatchObject({ shown: [], lit: [], planScale: { stop: 193.22 } });
    expect(chartReadProps(at({ ruleOn: false, lit: [] })).ruleMarks).toBeUndefined();
  });
  it('LV-6 (no target): the stop alone; the Battle chart and no card: none', () => {
    expect(chartReadProps(at({ planScale: { ...PLAN, target: null } })).ruleMarks.planScale).toEqual({ stop: 193.22, target: null, day: '2026-11-17' });
    expect(chartReadProps(at({ battle: true, planScale: PLAN }))).not.toHaveProperty('ruleMarks');
    expect('planScale' in chartReadProps(at({})).ruleMarks).toBe(false);
  });
});
