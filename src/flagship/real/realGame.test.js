// src/flagship/real/realGame.test.js
//
// A real week from its first moment, without a price, to the close of its last
// day. The prices are made up (../__fixtures__/feed.js) and come in by hand.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { NOW } from '../__fixtures__/route.js';
import { madeUpFeed } from '../__fixtures__/feed.js';
import { byHand, firstMorning } from '../__fixtures__/real.js';
import { dice, playAtRandom } from '../__fixtures__/weeks.js';
import { PICKS } from '../draft.js';
import { weekSessions } from '../week.js';
import { createRealGame } from './realGame.js';

const WEEK = weekSessions('2026-12-14'), SHORT = weekSessions('2026-12-28');

const LOADOUT = { coach: 'guardian', push: 'measured', habits: ['calm', 'quality'], direction: 'steady' };

describe('a real week while its prices come in', () => {
  it('lets the player choose what to bring from the start, and opens the draft once the stocks have their days', () => {
    const prices = byHand(), game = createRealGame({ week: WEEK, prices, calm: true }), { act } = game, now = () => game.snapshot();
    game.subscribe(() => {});
    expect(now()).toMatchObject({ stage: 'loadout', canDraft: false, coming: { left: 130_000 } });
    expect(now().opensWith(now().loadout)).toEqual([]); // nobody knows yet what it would open with
    act.setLoadout(LOADOUT);
    act.enterDraft();
    expect(now()).toMatchObject({ stage: 'loadout', loadout: LOADOUT });
    expect(game.catchUp()).toBe(true); // nothing new, and nothing wrong
    prices.some(12);
    expect(game.catchUp()).toBe(true);
    expect(now()).toMatchObject({ canDraft: false, coming: { left: 98_800 }, loadout: LOADOUT });
    prices.days();
    expect(game.catchUp()).toBe(true);
    expect(now()).toMatchObject({ canDraft: true, coming: { left: 130_000 }, loadout: LOADOUT });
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
    const { picks } = now().state, gev = now().stock('GEV');
    prices.some(63);
    game.catchUp();
    expect(now().state.picks).toEqual(picks); // what is done stays done
    expect(now().stock('GEV')).toBe(gev); // and nothing is worked out again for a few more answers
    act.leaveDraftToTeam();
    act.toWeek();
    const seven = now().lineup(0);
    act.play();
    expect(now()).toMatchObject({ phase: 'before', day: 0, coming: { left: 96_200 } });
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

describe('the clock of a real week', () => {
  afterEach(() => vi.useRealTimers());
  const HALF_HOUR = 600; // ms on the screen

  it('runs half hour by half hour unless somebody asks for it calmly', () => {
    vi.useFakeTimers();
    const steps = [undefined, false, true].map((calm) => {
      const prices = byHand();
      prices.bars();
      const { act, snapshot, subscribe } = createRealGame({ week: WEEK, prices, calm });
      subscribe(() => {});
      act.enterDraft(); act.toWeek(); act.play();
      vi.advanceTimersByTime(500 + 2 * HALF_HOUR);
      return `${snapshot().phase} ${snapshot().step}`;
    });
    expect(steps.slice(0, 2)).toEqual(['open 3', 'open 3']);
    expect(steps[2]).not.toBe('open 3');
  });

  it('runs half hour by half hour, and stands still while the player wants it to', () => {
    vi.useFakeTimers();
    const { game, act, now } = firstMorning({ calm: false }), at = () => [now().phase, now().day, now().step];
    expect(now()).toMatchObject({ phase: 'before', day: 0, paused: false, canPause: true });
    act.play();
    vi.advanceTimersByTime(500 + 3 * HALF_HOUR);
    expect(at()).toEqual(['open', 0, 4]);
    act.play();
    expect(now().paused).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(at()).toEqual(['open', 0, 4]);
    // what the player does meanwhile counts from that moment, and the clock stays where it is
    const stock = now().lineup(0)[6], style = now().styleAt(stock) === 'bold' ? 'safe' : 'bold';
    act.setStyle(stock, style);
    expect([now().styleAt(stock), now().paused, ...at()]).toEqual([style, true, 'open', 0, 4]);
    // somebody who leaves and comes back finds it as they left it
    const gone = game.subscribe(() => {});
    gone();
    vi.advanceTimersByTime(60_000);
    expect(at()).toEqual(['open', 0, 4]);
    act.play();
    vi.advanceTimersByTime(400);
    expect([now().paused, ...at()]).toEqual([false, 'open', 0, 5]);
    vi.advanceTimersByTime(HALF_HOUR);
    expect(at()).toEqual(['open', 0, 6]);
  });

  it('stops every evening until the player goes on, and on Wednesday morning for the free agents', () => {
    vi.useFakeTimers();
    const { act, now } = firstMorning({ calm: false }), stops = [];
    for (let n = 0; n < 1000 && !now().over; n += 1) {
      const { phase, day, step } = now();
      if (phase !== 'open') {
        stops.push(`${phase} ${day}`);
        vi.advanceTimersByTime(60_000);
        expect(now()).toMatchObject({ phase, day, step }); // it waits
        if (phase === 'check') act.answer('coach'); else act.play();
      }
      vi.advanceTimersByTime(HALF_HOUR);
    }
    expect(stops.filter((s) => !s.startsWith('check'))).toEqual(['before 0', 'after 0', 'after 1', 'before 2', 'after 2', 'after 3']);
  });
});

describe('a real week in which every choice is a throw of the dice', () => {
  afterEach(() => vi.useRealTimers());

  it.each(Array.from({ length: 12 }, (_, k) => [k + 1]))('always ends, and always adds up (%i)', (seed) => {
    vi.useFakeTimers();
    const week = seed % 3 ? WEEK : SHORT, prices = byHand({ feed: madeUpFeed({ now: NOW, seed }) });
    prices.bars();
    const game = createRealGame({ week, prices }), leave = game.subscribe(() => {});
    let looks = 0;
    playAtRandom({ game, random: dice(seed), pauses: true, wait: (ms) => vi.advanceTimersByTime(ms), look: (f) => { looks += 1; if (f.stage === 'week' && looks % 4 === 0) sound(f); } });
    sound(game.snapshot());
    expect(game.snapshot()).toMatchObject({ over: true, day: week.length - 1 });
    leave();
  });
});
