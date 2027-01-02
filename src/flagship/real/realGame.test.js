// src/flagship/real/realGame.test.js
//
// A real week from its first moment, without a price, to the close of its last
// day. The prices are made up (../__fixtures__/feed.js) and come in by hand.

import { describe, expect, it } from 'vitest';
import { NOW } from '../__fixtures__/route.js';
import { madeUpFeed } from '../__fixtures__/feed.js';
import { PICKS } from '../draft.js';
import { weekSessions } from '../week.js';
import { readBars, readDays } from './answers.js';
import { createRealGame } from './realGame.js';
import { SYMBOLS } from './realWeek.js';

const WEEK = weekSessions('2026-12-14'), SHORT = weekSessions('2026-12-28');

/** A stand-in for prices.js whose answers come in when the test says so. */
function byHand({ feed = madeUpFeed({ now: NOW }), ...lacks } = {}) {
  const read = { days: (s) => readDays(feed.answerTo(`/x?symbol=${s}&timeframe=1d&days=400`).body), bars: (s) => readBars(feed.answerTo(`/x?symbol=${s}&timeframe=30m&days=20`).body) };
  const all = (what) => new Map(SYMBOLS.map((s) => [s, lacks[what]?.(s, read[what](s)) ?? read[what](s)]));
  const none = { done: 0, of: 100, days: null, bars: null, left: 125_000, stoppedAt: null };
  let now = none, days, bars;
  return {
    snapshot: () => now,
    some: (done) => { now = { ...now, done, left: 125_000 - (done % 50) * 2500 }; },
    days: () => { now = { ...none, done: 50, days: days ??= all('days') }; },
    bars: () => { now = { ...none, done: 100, left: 0, days: days ??= all('days'), bars: bars ??= all('bars') }; },
    stop: () => { now = { ...now, stoppedAt: 'DECK' }; },
  };
}
const LOADOUT = { coach: 'guardian', push: 'measured', habits: ['calm', 'quality'], direction: 'steady' };

describe('a real week while its prices come in', () => {
  it('lets the player choose what to bring from the start, and opens the draft once the stocks have their days', () => {
    const prices = byHand(), game = createRealGame({ week: WEEK, prices, calm: true }), { act } = game, now = () => game.snapshot();
    game.subscribe(() => {});
    expect(now()).toMatchObject({ stage: 'loadout', canDraft: false, coming: { done: 0, of: 50, left: 125_000 } });
    expect(now().opensWith(now().loadout)).toEqual([]); // nobody knows yet what it would open with
    act.setLoadout(LOADOUT);
    act.enterDraft();
    expect(now()).toMatchObject({ stage: 'loadout', loadout: LOADOUT });
    expect(game.catchUp()).toBe(true); // nothing new, and nothing wrong
    prices.some(12);
    expect(game.catchUp()).toBe(true);
    expect(now()).toMatchObject({ canDraft: false, coming: { done: 12, of: 50, left: 95_000 }, loadout: LOADOUT });
    prices.days();
    expect(game.catchUp()).toBe(true);
    expect(now()).toMatchObject({ canDraft: true, coming: { done: 0, of: 50, left: 125_000 }, loadout: LOADOUT });
    expect(now().opensWith(LOADOUT)).toHaveLength(3);
    act.enterDraft();
    expect(now().stage).toBe('draft');
    expect(now().state.picks).toHaveLength(2); // the two computer teams that pick before the player
  });

  it('lets the draft go on while the half hours come in, and waits with the first bell for the last of them', () => {
    const prices = byHand();
    prices.days();
    const game = createRealGame({ week: WEEK, prices, calm: true }), { act } = game, now = () => game.snapshot();
    game.subscribe(() => {});
    act.enterDraft();
    act.draft(now().draftBoard().board[0]);
    const { picks } = now().state;
    prices.some(63);
    game.catchUp();
    expect(now().state.picks).toEqual(picks); // what is done stays done
    act.leaveDraftToTeam();
    act.toWeek();
    const seven = now().lineup(0);
    act.play();
    expect(now()).toMatchObject({ phase: 'before', day: 0, coming: { done: 13, of: 50, left: 92_500 } });
    prices.bars();
    expect(game.catchUp()).toBe(true);
    expect(now()).toMatchObject({ phase: 'before', coming: null });
    expect(now().lineup(0)).toEqual(seven);
    act.play();
    expect(now().phase).not.toBe('before');
  });

  it('tells everybody who looks at it when more is there', () => {
    const prices = byHand(), game = createRealGame({ week: WEEK, prices });
    let heard = 0;
    const gone = game.subscribe(() => { heard += 1; }), before = game.snapshot();
    prices.some(1);
    game.catchUp();
    expect(heard).toBe(1);
    expect(game.snapshot()).not.toBe(before);
    gone();
  });
});

describe('a real week that cannot be played', () => {
  const game = (prices, week = WEEK) => createRealGame({ week, prices, calm: true });

  it('says so the moment the prices stop, and is none when they have stopped before', () => {
    const prices = byHand(), on = game(prices);
    prices.some(7);
    expect(on.catchUp()).toBe(true);
    prices.stop();
    expect(on.catchUp()).toBe(false);
    expect(game(prices)).toBeNull();
  });

  it('is one with a stock that has too few days for a chart', () => {
    const prices = byHand({ days: (s, rows) => (s === 'DECK' ? rows.slice(-25) : rows) }), on = game(prices);
    prices.days();
    expect(on.catchUp()).toBe(false);
    expect(game(prices)).toBeNull();
  });

  it('is one with a day the market has no prices for', () => {
    const noDay = byHand({ days: (s, rows) => (s === 'SPY' ? rows.filter((r) => r.date !== WEEK[3].date) : rows) });
    noDay.days();
    expect(game(noDay)).toBeNull();
    const noBars = byHand({ bars: (s, rows) => (s === 'SPY' ? rows.filter((b) => b.at < WEEK[4].openMs || b.at > WEEK[4].closeMs) : rows) }), on = game(noBars);
    noBars.days();
    expect(on.catchUp()).toBe(true); // nobody can know yet
    noBars.bars();
    expect(on.catchUp()).toBe(false);
  });

  it('is not one where a single stock lacks a day: that stock stands still on it', () => {
    const prices = byHand({ bars: (s, rows) => (s === 'GEV' ? rows.filter((b) => b.at < WEEK[1].openMs || b.at > WEEK[1].closeMs) : rows) });
    prices.bars();
    expect(game(prices)).not.toBeNull();
  });
});

/** Everything a week says about itself has to add up, at every moment of it. */
function sound(f) {
  const { days, week, lead, seats } = f, sum = (side) => days.filter(Boolean).reduce((n, d) => n + d[side], 0);
  expect(week).toEqual({ mine: sum('mine'), theirs: sum('theirs') });
  expect(lead).toBe(week.mine - week.theirs);
  const open = days.filter(Boolean).length;
  for (let d = 0; d < open; d += 1) {
    const upTo = d < f.day ? f.closeStep : f.step, own = f.lineup(d).map((s, place) => f.stockDay(s, d, upTo, place)), theirs = f.rivalLineup(d).map((s, place) => f.rivalDay(s, d, upTo, place));
    expect([own, theirs].map((seven) => seven.reduce((n, p) => n + p.points, 0))).toEqual([days[d].mine, days[d].theirs]);
    expect(new Set([...f.lineup(d), ...f.rivalLineup(d)]).size).toBe(14);
  }
  expect(f.table().reduce((n, row) => n + row.points, 0)).toBe([0, 1, 2, 3].reduce((n, seat) => n + f.table().find((row) => row.team === seat).points, 0));
  expect(f.table().find((row) => row.team === seats.you).points).toBe(week.mine);
  expect(Number.isFinite(f.chance) && f.chance >= 0 && f.chance <= 100).toBe(true);
}

describe('a whole real week', () => {
  it.each([[WEEK, 1], [WEEK, 2], [SHORT, 3]])('is played from the loadout to the last close, with a stop at every evening (%#)', (week, seed) => {
    const prices = byHand({ feed: madeUpFeed({ now: NOW, seed }) });
    prices.bars();
    const game = createRealGame({ week, prices, calm: true }), { act } = game, now = () => game.snapshot(), stops = [], last = week.length - 1;
    game.subscribe(() => {});
    act.enterDraft();
    while (now().state.picks.length < PICKS) act.draft(now().draftBoard().board[0]);
    act.toWeek();
    for (let n = 0; !now().over && n < 30; n += 1) {
      const f = now();
      sound(f);
      stops.push(`${f.phase} ${f.day}`);
      if (f.phase === 'check') act.answer(n % 2 ? 'coach' : 'shadow'); else act.play();
    }
    sound(now());
    expect(now().over).toBe(true);
    const checks = (d) => stops.filter((s) => s === `check ${d}`);
    expect(stops.filter((s) => !s.startsWith('check'))).toEqual(['before 0', 'after 0', 'after 1', 'before 2', ...Array.from({ length: last - 2 }, (_, k) => `after ${k + 2}`)]);
    for (let d = 1; d < last; d += 1) expect(checks(d)).toEqual([]); // the two agents only ever ask on the first and the last day
    act.play();
    expect(now()).toMatchObject({ stage: 'loadout', day: 0, over: false });
    expect(now().state.picks).toEqual([]);
  });
});
