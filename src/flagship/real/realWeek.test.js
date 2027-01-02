// src/flagship/real/realWeek.test.js
//
// A real week brings everything the sample brings, says what is not there yet,
// and is never told how it will end.

import { describe, expect, it } from 'vitest';
import { madeUpFeed } from '../__fixtures__/feed.js';
import { byHand, WEEK } from '../__fixtures__/real.js';
import { NOW } from '../__fixtures__/route.js';
import { SAMPLE } from '../sample/sampleGame.js';
import { COMPANIES, FUND_NAMES, fundOf } from '../solo/companies.js';
import { createGame } from '../solo/game.js';
import { SYMBOLS, realWeek } from './realWeek.js';

const pricesOf = (feed, what = 'bars') => { const prices = byHand({ feed }); prices[what](); return prices.snapshot(); };
const worldOf = (feed, what) => { const { days, bars } = pricesOf(feed, what); return realWeek({ week: WEEK, days, bars, coming: bars ? null : { left: 1 } }); };
const BAR = madeUpFeed({ now: NOW, seed: 8 });

describe('what a real week needs', () => {
  it('is the forty stocks, SPY, and the fund of every stock\'s sector: fifty in all', () => {
    expect(SYMBOLS).toHaveLength(50);
    expect(new Set(SYMBOLS).size).toBe(50);
    expect(SYMBOLS.slice(0, 40)).toEqual(SAMPLE.SLATE.map((s) => s.symbol)); // the same stocks as in the sample
    expect(SYMBOLS).toContain('SPY');
    for (const { symbol } of COMPANIES) expect(SYMBOLS).toContain(fundOf(symbol));
    expect(FUND_NAMES).toHaveLength(10);
  });
});

describe('what it brings', () => {
  it('is everything a game asks a week for, of the same kind as the sample brings it', () => {
    const asked = new Set(), lacks = new Set(), real = worldOf(BAR);
    const { act, snapshot, subscribe } = createGame({ world: new Proxy(real, { get: (w, key) => { (key in w ? asked : lacks).add(key); return w[key]; } }), calm: true });
    subscribe(() => {});
    act.enterDraft();
    act.leaveDraftToTeam();
    act.toWeek();
    for (let n = 0; !snapshot().over && n < 20; n += 1) if (snapshot().phase === 'check') act.answer('coach'); else act.play();
    expect(snapshot().over).toBe(true);
    expect([...lacks]).toEqual(['FIRST_PICKS']); // in a real week everybody drafts for themselves
    expect(asked.size).toBeGreaterThan(50);
    for (const key of asked) if (key in SAMPLE && key !== 'HOUSE') expect([key, typeof real[key]]).toEqual([key, typeof SAMPLE[key]]);
    expect(real).toMatchObject({ COMING: null, DAY_BY_DAY: true, PRINT: 1, HOUSE: null, GROUP: { week: 1, played: [] } });
  });

  it('is who plays and what the player has, before any price is in', () => {
    const empty = realWeek({ week: WEEK, coming: { left: 9 } });
    expect(empty).toMatchObject({ WEEK, SLATE: [], COMING: { left: 9 } });
    expect(empty.TEAMS).toHaveLength(4);
    expect(empty.stockOf('GEV')).toMatchObject({ symbol: 'GEV', name: 'GE Vernova' });
    expect(empty.stockOf('GEV').normalDayPct).toBeUndefined();
  });

  it('is every stock with its numbers once the days are there, before a half hour is', () => {
    const early = worldOf(BAR, 'days'), late = worldOf(BAR);
    expect(early.SLATE).toHaveLength(40);
    expect(late.SLATE).toEqual(early.SLATE);
    for (const s of early.SLATE) {
      expect(s).toMatchObject({ normalDayPct: expect.any(Number), close: expect.any(Number), chart: expect.any(Number) });
      expect(['up', 'breakout', 'turning', 'sideways', 'falling']).toContain(s.setup);
      expect(s.close).toBe(BAR.rows(s.symbol).find((r) => r.date < WEEK[0].date).close);
      expect(early.chartAt(s.symbol, 0)).toEqual(late.chartAt(s.symbol, 0));
    }
    expect(Object.isFrozen(early) && Object.isFrozen(early.SLATE) && Object.isFrozen(early.SLATE[0])).toBe(true);
  });

  it('is nobody\'s secret: what is known before the week does not change with what happens in it', () => {
    const jumps = Object.fromEntries(SYMBOLS.map((s, k) => [s, { [WEEK[0].date]: k % 2 ? 5 : -5 }])), other = madeUpFeed({ now: NOW, seed: 8, opens: jumps });
    expect(other.rows('GEV').find((r) => r.date === WEEK[2].date)).not.toEqual(BAR.rows('GEV').find((r) => r.date === WEEK[2].date)); // another week
    const [one, two] = [BAR, other].map((feed) => worldOf(feed));
    expect(two.SLATE).toEqual(one.SLATE);
    for (const { symbol } of COMPANIES) expect([two.chartAt(symbol, 0), two.chartOf(symbol, 0), two.monthPrices(symbol)]).toEqual([one.chartAt(symbol, 0), one.chartOf(symbol, 0), one.monthPrices(symbol)]);
  });
});

describe('a week that cannot be played', () => {
  const without = (feed, what, symbol, keep) => { const now = pricesOf(feed), own = new Map(now[what]); own.set(symbol, own.get(symbol).filter(keep)); return realWeek({ week: WEEK, days: now.days, bars: now.bars, [what]: own }); };

  it('is one where a stock or a fund has too few days before it', () => {
    const few = (symbol) => { const { days } = pricesOf(BAR), before = days.get(symbol).filter((d) => d.date < WEEK[0].date), from = before[before.length - 30].date; return without(BAR, 'days', symbol, (d) => d.date >= from); };
    expect(few('GEV')).toBeNull();
    expect(few('XLU')).toBeNull();
    for (const left of [0, 1, 14, 15, 54]) { const { days } = pricesOf(BAR), before = days.get('GEV').filter((d) => d.date < WEEK[0].date).slice(-left || Infinity).map((d) => d.date); expect([left, without(BAR, 'days', 'GEV', (d) => d.date >= WEEK[0].date || before.includes(d.date))]).toEqual([left, null]); }
  });

  it('is one where the market itself lacks a day, in its days or in its half hours', () => {
    expect(without(BAR, 'days', 'SPY', (d) => d.date !== WEEK[2].date)).toBeNull();
    const { days } = pricesOf(BAR, 'days'), gap = new Map(days).set('SPY', days.get('SPY').filter((d) => d.date !== WEEK[2].date));
    expect([days, gap].map((list) => !!realWeek({ week: WEEK, days: list, coming: { left: 1 } }))).toEqual([true, false]); // it is known before the first half hour is there
    expect(without(BAR, 'bars', 'SPY', (b) => b.at < WEEK[2].openMs || b.at > WEEK[2].closeMs)).toBeNull();
    expect(without(BAR, 'bars', 'XLU', (b) => b.at < WEEK[2].openMs || b.at > WEEK[2].closeMs)).not.toBeNull(); // a fund only stands still
  });
});
