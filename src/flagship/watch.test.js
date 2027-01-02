// src/flagship/watch.test.js
//
// What a safe plan watches beside its stock: SPY and the fund of its sector. It
// leaves at the next bar after one of them has turned down, and no other plan
// does.

import { describe, expect, it } from 'vitest';
import { planAtCheck, planWorth, playDay, turnPrice, turnedBy } from './plan.js';
import { TURN } from './rules.js';
import { weekSessions } from './week.js';

const [session] = weekSessions('2027-01-11'), { openMs: OPEN, checkMs: TWO, closeMs: CLOSE } = session, HALF = 1_800_000;
/** Half-hour bars from their closes, each one opening where the last one closed. */
const bars = (from, ...closes) => closes.map((close, k) => { const open = k ? closes[k - 1] : from; return { at: OPEN + k * HALF, open, high: Math.max(open, close), low: Math.min(open, close), close }; });
/** A fund at $100 that moves $1 on a normal day, so it has turned at $99.30. */
const fund = (symbol, ...closes) => ({ symbol, lastClose: 100, normalDayPct: 1, bars: bars(100, ...closes) });
const calm = (symbol) => fund(symbol, 100, 100, 100, 100);
const stock = (more) => ({ symbol: 'GEV', role: 'star', normalDayPct: 2, lastClose: 200, session, styles: [{ at: OPEN, style: 'safe' }], bars: bars(200, 200.5, 201, 201.5, 202, 202.5), ...more });

describe('a fund has turned', () => {
  it('at seven tenths of its own normal day under its last close, in whole cents', () => {
    expect(TURN).toBe(0.7);
    expect(turnPrice({ lastClose: 100, normalDayPct: 1 })).toBe(99.3);
    expect(turnPrice({ lastClose: 612.37, normalDayPct: 0.9 })).toBe(608.51); // 608.512 rounds down
  });

  it('once a whole bar closed at that price or under it', () => {
    const by = (close, at) => turnedBy([fund('SPY', close)], at, session)?.symbol ?? null;
    expect(by(99.3, OPEN + HALF)).toBe('SPY');
    expect(by(99.31, OPEN + HALF)).toBeNull();
    expect(by(99.3, OPEN)).toBeNull(); // that bar has only started
  });

  it('by its newest bar alone, whatever their order', () => {
    const dip = fund('SPY', 99, 99.9);
    expect(turnedBy([dip], OPEN + HALF, session)).toBe(dip);
    expect(turnedBy([dip], OPEN + 2 * HALF, session)).toBeNull(); // it came back
    expect(turnedBy([{ ...dip, bars: dip.bars.slice().reverse() }], OPEN + 2 * HALF, session)).toBeNull();
  });

  it('not before the bell, not by a bar without a price, and not while its last close or its normal day is not known', () => {
    const early = { ...fund('SPY'), bars: [{ at: OPEN - HALF, open: 99, high: 99, low: 99, close: 99 }] }, broken = { ...fund('SPY'), bars: [{ at: OPEN, open: 99, high: 99, low: 99, close: null }] };
    for (const watch of [[early], [broken], [{ ...fund('SPY', 99), lastClose: null }], [{ ...fund('SPY', 99), normalDayPct: 0 }], [{ ...fund('SPY', 99), bars: undefined }], [], null, undefined]) expect(turnedBy(watch, OPEN + HALF, session)).toBeNull();
  });

  it('the first of the two that did is the one it is about', () => {
    expect(turnedBy([calm('SPY'), fund('XLU', 99)], OPEN + HALF, session).symbol).toBe('XLU');
    expect(turnedBy([fund('SPY', 99), fund('XLU', 99)], OPEN + HALF, session).symbol).toBe('SPY');
  });
});

describe('a safe plan that watches them', () => {
  const turned = [fund('SPY', 100, 99.2, 99.2, 99.2), calm('XLU')];

  it('leaves at the opening price of the next bar, and says who turned', () => {
    const day = playDay(stock({ watch: turned }));
    expect(day).toMatchObject({ status: 'ended', end: { why: 'watch', at: OPEN + 2 * HALF, price: 201, by: 'SPY' }, price: 201, pct: 0.5 });
    expect(day.points).toBe(playDay(stock({ bars: bars(200, 200.5, 201) })).points); // paid for where it left, and not for what the stock did later
    expect(day.hi).toBe(0.25);
    expect(playDay(stock({ watch: [calm('SPY'), calm('XLU')] })).end).toBeNull();
    expect(playDay(stock({})).end).toBeNull();
  });

  it('a balanced or a bold one stays, and one made safe later leaves at the next bar', () => {
    for (const style of ['balanced', 'bold']) expect(playDay(stock({ watch: turned, styles: [{ at: OPEN, style }] })).end).toBeNull();
    expect(playDay(stock({ watch: turned, styles: [{ at: OPEN, style: 'balanced' }, { at: OPEN + 2.5 * HALF, style: 'safe' }] })).end).toMatchObject({ why: 'watch', at: OPEN + 3 * HALF, price: 201.5 });
    expect(playDay(stock({ watch: turned, styles: [{ at: OPEN, style: 'safe' }, { at: OPEN + 1.5 * HALF, style: 'balanced' }] })).end).toBeNull();
  });

  it('goes by its own two prices first when a bar opens past one of them', () => {
    const gap = (open) => playDay(stock({ watch: turned, bars: [...bars(200, 200.5, 201), { at: OPEN + 2 * HALF, open, high: open, low: open, close: open }] })).end;
    expect(gap(205)).toMatchObject({ why: 'bank', price: 205 });
    expect(gap(197)).toMatchObject({ why: 'out', price: 197 });
    expect(playDay(stock({ watch: turned, bars: bars(200, 205, 201, 190) })).end).toMatchObject({ why: 'bank', at: OPEN }); // it had ended before the fund turned
  });

  it('does not leave at the close itself: the day is over then', () => {
    const late = { ...calm('SPY'), bars: bars(100, ...Array(12).fill(100), 99) }; // the last half hour
    const day = playDay(stock({ watch: [late], bars: bars(200, ...Array(13).fill(200.5)), close: 200.8 }));
    expect([day.end, day.price, late.bars.at(-1).at + HALF]).toEqual([null, 200.8, CLOSE]);
  });

  it('is worth what it has once one has turned, whatever its two prices say', () => {
    const plan = { symbol: 'GEV', role: 'star', start: 200, normalDayPct: 2, style: 'safe' }, [spy] = turned;
    const { works, fails } = planWorth({ ...plan, now: 201, turned: spy });
    expect([works, fails]).toEqual([10, 10]); // half a percent, twice
    expect(planWorth({ ...plan, now: 201 }).works).toBeGreaterThan(works);
    expect(planWorth({ ...plan, turned: spy })).toEqual(planWorth(plan)); // before the day starts nothing is made yet
    expect(planWorth({ ...plan, now: 205, turned: spy }).works).toBe(planWorth({ ...plan, now: 205 }).works);
  });

  it('is none to talk about at the check when it is about to leave', () => {
    const until = Math.round((TWO - OPEN) / HALF), run = (symbol, top, style, watch) => stock({ symbol, bars: bars(200, ...Array(until - 1).fill(200.2), top, top), styles: [{ at: OPEN, style }], watch });
    const falls = [fund('SPY', ...Array(until - 1).fill(100), 99.2)], ask = (style, watch) => planAtCheck([run('GEV', 202, style, watch), run('MU', 201, 'balanced', falls)], TWO)?.symbol;
    expect(ask('safe', falls)).toBe('MU'); // GEV is further along, but it leaves with the next bar
    expect(ask('safe', [calm('SPY')])).toBe('GEV');
    expect(ask('balanced', falls)).toBe('GEV');
    expect(planAtCheck([run('GEV', 202, 'safe', falls)], TWO)).toBeNull();
  });
});
