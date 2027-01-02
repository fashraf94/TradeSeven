// src/flagship/lines.test.js
//
// Why a plan's two prices are where they are: the line of the chart each one
// leans on, at the very distances where the answer changes, and the prices that
// come of it. Every plan here starts at $100 and a normal day is $2.

import { describe, expect, it } from 'vitest';
import { leansOn, linesOf } from './lines.js';
import { planPrices, planWorth, playDay } from './plan.js';
import { STYLES } from './rules.js';
import { weekSessions } from './week.js';

const line = (id, price, date = '2027-01-08') => ({ id, price, date });
const leans = (style, ...lines) => leansOn({ start: 100, normalDayPct: 2, style, lines });
/** Where it gets out: the kind of reason, the line it names and how far it is. */
const out = (style, ...lines) => { const { days, why } = leans(style, ...lines).out; return [why.is, why.line?.price ?? null, days]; };
const bank = (style, ...lines) => { const { days, why } = leans(style, ...lines).bank; return [why.is, why.line?.price ?? null, days]; };

describe('the lines of a chart', () => {
  const facts = {
    close: 101, low1: { price: 99, date: 'd1' }, low3: { price: 98, date: 'd3' }, low5: { price: 97, date: 'd5' }, low: { price: 95, date: 'd9' }, high: { price: 106, date: 'd7' }, floor: { price: 96, date: 'd9' },
    fast: 100.5, slow: 98.5, broke: null,
  };

  it('are its lows, its averages and its high, each with the day that made it', () => {
    expect(linesOf(facts)).toEqual([
      line('low1', 99, 'd1'), line('low3', 98, 'd3'), line('low5', 97, 'd5'), line('low20', 95, 'd9'), line('average20', 100.5, null), line('average50', 98.5, null), line('high20', 106, 'd7'),
    ]);
  });

  it('an old high counts once it was broken, and an old low once it was lost and taken back', () => {
    const more = (change) => linesOf({ ...facts, ...change }).filter((l) => /^old/.test(l.id));
    expect(more({ broke: { high: { price: 100, date: 'd8' } } })).toEqual([line('oldHigh', 100, 'd8')]);
    expect(more({ low1: { price: 95.9, date: 'd1' } })).toEqual([line('oldLow', 96, 'd9')]);
    expect(more({ low1: { price: 96, date: 'd1' } })).toEqual([]); // it was not lost
    expect(more({ low1: { price: 95, date: 'd1' }, close: 96 })).toEqual([]); // nor taken back
  });
});

describe('where a plan gets out', () => {
  it('just under a line that lies in the range of its style', () => {
    expect(out('safe', line('low1', 99.3))).toEqual(['line', 99.3, 0.45]);
    expect(out('balanced', line('average20', 98.6))).toEqual(['line', 98.6, 0.8]);
    expect(out('bold', line('oldHigh', 97.6))).toEqual(['line', 97.6, 1.3]);
  });

  it('the range holds both its ends, and nothing past them', () => {
    for (const [style, top, bottom] of [['safe', 99.6, 98.9], ['balanced', 98.9, 98.3], ['bold', 98.1, 97.3]]) {
      const { from, to } = STYLES[style];
      expect(out(style, line('low1', top))).toEqual(['line', top, from]);
      expect(out(style, line('low1', bottom))).toEqual(['line', bottom, to]);
      expect(out(style, line('low1', top + 0.01))[0]).toBe('close');
      expect(out(style, line('low1', bottom - 0.01))[2]).toBe(STYLES[style].out);
    }
  });

  it('of several it takes the one nearest to its usual distance', () => {
    expect(out('safe', line('low5', 98.95), line('low1', 99.1), line('low3', 99.55))[1]).toBe(99.1); // 0.55, against 0.625 and 0.325
    expect(out('bold', line('low5', 97.95), line('low20', 97.35))[1]).toBe(97.35);
  });

  it('with none in its range it keeps its usual distance, and names the next line further down, or the last one that is too close', () => {
    expect(out('safe', line('low5', 98))).toEqual(['far', 98, 0.5]);
    expect([out('safe', line('low5', 98), line('low20', 96))[1], out('safe', line('low20', 96), line('low5', 98))[1]]).toEqual([98, 98]);
    expect(out('safe', line('low1', 99.8))).toEqual(['close', 99.8, 0.5]);
    expect(out('safe', line('low1', 99.95), line('low3', 99.7))[1]).toBe(99.7);
    expect(out('safe', line('low1', 99.8), line('low5', 98))).toEqual(['far', 98, 0.5]);
    expect(out('bold')).toEqual(['usual', null, 1.4]);
  });

  it('says it is just under a line when its usual distance is, though that line is a hair out of its range', () => {
    expect(out('balanced', line('low5', 98.25))).toEqual(['line', 98.25, 0.9]); // it gets out at $98.20
    expect(out('balanced', line('low5', 98.2))[0]).toBe('line');
    expect(out('balanced', line('low5', 98.19))).toEqual(['far', 98.19, 0.9]);
    expect(out('bold', line('low5', 97.2))).toEqual(['line', 97.2, 1.4]);
  });

  it('a line above the start holds nothing up, nor does one right at it, nor the high of the last days', () => {
    expect(out('safe', line('average20', 100.4), line('low1', 100), line('high20', 99.3))).toEqual(['usual', null, 0.5]);
  });
});

describe('where a plan banks', () => {
  it('at its usual bomb when nothing is in the way', () => {
    expect([bank('safe'), bank('balanced'), bank('bold')]).toEqual([['clear', null, 1], ['clear', null, 1.5], ['clear', null, 2]]);
    expect(bank('bold', line('low1', 99), line('average50', 98))).toEqual(['clear', null, 2]);
  });

  it('at the bomb before it when a line lies between the two', () => {
    expect(bank('bold', line('high20', 103.5))).toEqual(['before', 103.5, 1.5]);
    expect(bank('balanced', line('average20', 102.5))).toEqual(['before', 102.5, 1]);
    expect(bank('bold', line('high20', 103))).toEqual(['before', 103, 1.5]); // right at that bomb
    expect(bank('bold', line('high20', 102.99))[0]).toBe('past');
    expect(bank('bold', line('high20', 104))).toEqual(['clear', null, 2]); // right at its own: it does not have to get past it
    expect(bank('bold', line('high20', 103.9), line('average20', 103.1))[1]).toBe(103.1); // the first one it would meet
  });

  it('a line nearer than that has to be passed first, and it names the last of them', () => {
    expect(bank('bold', line('average20', 101), line('average50', 102.9))).toEqual(['past', 102.9, 2]);
    expect(bank('safe', line('high20', 101.5))).toEqual(['past', 101.5, 1]); // a safe plan goes for the first bomb: there is none before it
    expect(bank('bold', line('average20', 101), line('high20', 103.2))).toEqual(['before', 103.2, 1.5]);
  });

  it('one right above the start is not in the way, and a low is never', () => {
    expect(bank('balanced', line('high20', 100.49))).toEqual(['clear', null, 1.5]);
    expect(bank('balanced', line('high20', 100.5))).toEqual(['past', 100.5, 1.5]);
    expect(bank('balanced', line('low1', 102), line('low20', 101), line('oldHigh', 102.5))).toEqual(['clear', null, 1.5]); // after a gap down the last low stands above the start
  });
});

describe('the prices that come of it', () => {
  const day = { start: 100, normalDayPct: 2 };

  it('without lines, a price or a normal day it is the usual distances, and nobody knows a reason', () => {
    for (const o of [{ ...day, lines: null }, { ...day, start: 0, lines: [] }, { ...day, start: undefined, lines: [] }, { ...day, normalDayPct: null, lines: [] }]) {
      for (const style of Object.keys(STYLES)) expect(leansOn({ ...o, style })).toEqual({ bank: { days: STYLES[style].bank, why: null }, out: { days: STYLES[style].out, why: null } });
    }
    expect(planPrices({ ...day, style: 'bold' })).toEqual({ start: 100, bank: 104, out: 97.2 });
  });

  it('the get-out price is the line\'s own less a little, rounded down to the cent, and the bank price the bomb', () => {
    const at = (style, ...lines) => planPrices({ ...day, style, lines });
    expect(at('safe', line('low1', 99.3))).toEqual({ start: 100, bank: 102, out: 99.1 });
    expect(at('safe', line('average20', 99.3077))).toEqual({ start: 100, bank: 102, out: 99.1 });
    expect(at('safe', line('average20', 99.2999))).toEqual({ start: 100, bank: 102, out: 99.09 });
    expect(at('bold', line('high20', 103.5))).toEqual({ start: 100, bank: 103, out: 97.2 });
    expect(planPrices({ ...day, style: 'bold', lines: [line('high20', 103.5)], raiseTo: 2 }).bank).toBe(104); // a raised plan goes by what it was raised to
    expect(planPrices({ ...day, style: 'bold', lines: [line('low5', 97.6)], raiseTo: null })).toEqual({ start: 100, bank: null, out: 97.4 });
  });

  it('a day is played and paid by them', () => {
    const [session] = weekSessions('2027-01-11'), bar = (k, low, high) => ({ at: session.openMs + k * 1_800_000, open: 100, high, low, close: 100 });
    const played = (style, lines, ...bars) => playDay({ symbol: 'GEV', role: 'core', normalDayPct: 2, lastClose: 100, session, styles: [{ at: session.openMs, style }], bars, lines });
    const low = [line('low1', 99.3)];
    expect(played('safe', low, bar(0, 99.11, 100.5)).end).toBeNull();
    const out = played('safe', low, bar(0, 99.1, 100.5));
    expect(out.end).toMatchObject({ why: 'out', price: 99.1 });
    expect(played('safe', null, bar(0, 99.1, 100.5)).end).toBeNull(); // the usual distance is $99.00
    expect(played('bold', [line('high20', 103.5)], bar(0, 99.5, 103)).end).toMatchObject({ why: 'bank', price: 103 });
    expect(planWorth({ symbol: 'GEV', role: 'core', style: 'safe', ...day, lines: low }).fails).toBe(out.points);
  });

  it('the same lines give another answer on a day that opens somewhere else', () => {
    const at = (start) => leansOn({ start, normalDayPct: 2, style: 'safe', lines: [line('low1', 99.3)] }).out.why.is;
    expect([at(100), at(99.5), at(101), at(99)]).toEqual(['line', 'close', 'far', 'usual']);
  });
});
