// src/flagship/real/overnight.test.js
//
// The jumps overnight, which only real stocks make: a plan that is past one of
// its prices at the bell ends there, at the opening price; a stock's first day
// starts at its opening price; and whoever has seen that price comes too late
// to change anything about it.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { madeUpFeed } from '../__fixtures__/feed.js';
import { WEEK, firstMorning } from '../__fixtures__/real.js';
import { NOW } from '../__fixtures__/route.js';
import { CLOSE, HALF_HOUR } from '../solo/moments.js';
import { PRINT } from './market.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const SEED = 6, [MONDAY, TUESDAY, WEDNESDAY] = WEEK;
/** The week of this file. Some stocks open somewhere else on a day, in percent from the last close: { GEV: { '2026-12-15': -4 } }. Until that bell it is the same week. */
const feed = (opens) => madeUpFeed({ now: NOW, seed: SEED, opens });
/** Plays on until a stop. */
function to({ act, now }, phase, day) {
  for (let n = 0; n < 200 && !(now().phase === phase && now().day === day); n += 1) { if (now().phase === 'check') act.answer('coach'); else if (now().phase !== 'open') act.play(); vi.advanceTimersByTime(1000); }
  expect(now()).toMatchObject({ phase, day });
  return now();
}

/** Monday evening of that week: the player's first Star for Tuesday, and what its plan would be as each of the three. */
function plansForTuesday() {
  const f = to(firstMorning({ feed: feed() }), 'after', 0), stock = f.lineup(1)[0], start = f.closeBefore(stock, 1), pct = (price) => (price / start - 1) * 100;
  const [safe, balanced, bold] = ['safe', 'balanced', 'bold'].map((style) => f.planOf(stock, { style, place: 0, start, day: 1 }));
  expect(bold.out < balanced.out && balanced.out < safe.out && safe.out < start && start < balanced.bank).toBe(true);
  return { stock, safe, balanced, bold, pct, between: (a, b) => pct((a.out + b.out) / 2) };
}
/** Tuesday's bell has just rung, in a week in which that stock opens there. Its plan is of the style the player asked for the evening before. */
function justOpened(stock, pct, style) {
  const week = firstMorning({ feed: feed({ [stock]: { [TUESDAY.date]: pct } }), calm: false }), { act, now } = week;
  to(week, 'after', 0);
  act.setStyle(stock, style);
  act.play();
  expect(now()).toMatchObject({ phase: 'open', day: 1, step: 0 });
  const place = now().lineup(1).indexOf(stock);
  return { ...week, at: (step = now().step) => now().stockDay(stock, 1, step, place), open: now().priceAt?.(stock, 1, 0) ?? now().price(stock) };
}

describe('a stock the team already had', () => {
  it('ends under its get-out price at the opening price, not at the price it had planned', () => {
    const { stock, balanced, pct } = plansForTuesday(), jump = pct(balanced.out) - 2, week = justOpened(stock, jump, 'balanced'), day = week.at();
    expect(pct(week.open)).toBeCloseTo(jump, 1);
    expect(day.end).toMatchObject({ why: 'out', at: TUESDAY.openMs, seen: TUESDAY.openMs, price: week.open });
    expect(day.pct).toBeLessThan(pct(balanced.out) - 1.5);
    expect(day.points).toBeLessThan(balanced.fails); // it cost more than the plan said it would
    to(week, 'after', 1);
    expect(week.at(CLOSE)).toMatchObject({ end: day.end, points: day.points });
  });

  it('banks over its bank price at the opening price, which is more than it had planned', () => {
    const { stock, balanced, pct } = plansForTuesday(), week = justOpened(stock, pct(balanced.bank) + 1.5, 'balanced'), day = week.at();
    expect(day.end).toMatchObject({ why: 'bank', at: TUESDAY.openMs, seen: TUESDAY.openMs, price: week.open });
    expect(day.points).toBeGreaterThan(balanced.works);
    to(week, 'after', 1);
    expect(week.at(CLOSE).points).toBe(day.points);
  });

  it('goes by what was said the evening before: a bolder plan lives through the same jump', () => {
    const { stock, balanced, bold, between } = plansForTuesday(), jump = between(balanced, bold);
    expect(justOpened(stock, jump, 'balanced').at().end).toMatchObject({ why: 'out', at: TUESDAY.openMs });
    expect(justOpened(stock, jump, 'bold').at().end).toBeNull();
  });
});

describe('a word from somebody who has seen the opening price', () => {
  it('comes too late for it: a plan that ended at the bell stays ended', () => {
    const { stock, balanced, bold, between } = plansForTuesday(), week = justOpened(stock, between(balanced, bold), 'balanced'), { points } = week.at();
    week.act.setStyle(stock, 'bold');
    expect(week.at()).toMatchObject({ end: { why: 'out', at: TUESDAY.openMs }, points });
    to(week, 'after', 1);
    expect(week.at(CLOSE)).toMatchObject({ end: { why: 'out', at: TUESDAY.openMs }, points });
  });

  it('counts from the first half hour on', () => {
    const { stock, safe, balanced, between } = plansForTuesday(), jump = between(safe, balanced), late = justOpened(stock, jump, 'balanced');
    expect(late.at().end).toBeNull();
    late.act.setStyle(stock, 'safe');
    expect(late.at().end).toBeNull(); // not yet: nobody gets out at a price that has gone by
    vi.advanceTimersByTime(700);
    expect(late.now().step).toBe(1);
    expect(late.at().end).toMatchObject({ why: 'out', at: TUESDAY.openMs + PRINT, seen: TUESDAY.openMs + HALF_HOUR });
    expect(justOpened(stock, jump, 'safe').at().end).toMatchObject({ why: 'out', at: TUESDAY.openMs, seen: TUESDAY.openMs }); // said the evening before
  });

  it('counts from its own moment later in the day: what has ended by then stays ended', () => {
    const week = firstMorning({ feed: feed(), calm: false }), { act, now } = week, seven = () => now().lineup(1).map((s, k) => now().stockDay(s, 1, now().step, k));
    to(week, 'after', 0);
    act.setEveryStyle('safe');
    act.play();
    const gone = () => seven().some(({ end }) => end?.at > TUESDAY.openMs);
    while (!gone() && now().step < CLOSE - 1) vi.advanceTimersByTime(600);
    expect(gone()).toBe(true);
    const before = seven();
    act.setEveryStyle('bold');
    seven().forEach((day, k) => { if (before[k].end) expect(day).toEqual(before[k]); else expect(day).toMatchObject({ style: 'bold', end: null, points: before[k].points }); });
  });

  it('about all seven plans is no different', () => {
    const { stock, balanced, bold, between } = plansForTuesday(), week = justOpened(stock, between(balanced, bold), 'balanced'), seven = () => week.now().lineup(1).map((s, k) => week.now().stockDay(s, 1, 0, k)), before = seven().map((d) => [d.end?.why, d.points]);
    week.act.setEveryStyle('bold');
    expect(seven().map((d) => [d.end?.why, d.points])).toEqual(before);
  });
});

describe('a stock\'s first day', () => {
  it('starts at its opening price on Monday, for both teams: nobody is paid for a jump before the week', () => {
    const plain = firstMorning({ feed: feed() }).now(), all = [...plain.lineup(0), ...plain.rivalLineup(0)], opens = Object.fromEntries(all.map((s, k) => [s, { [MONDAY.date]: k % 2 ? 6 : -6 }]));
    const week = firstMorning({ feed: feed(opens), calm: false }), { act, now } = week;
    act.play();
    vi.advanceTimersByTime(10);
    const f = now();
    expect(f).toMatchObject({ phase: 'open', step: 0, week: { mine: 0, theirs: 0 } });
    f.lineup(0).forEach((s, k) => expect(f.stockDay(s, 0, 0, k)).toMatchObject({ pct: 0, points: 0, end: null, start: f.price(s) }));
    expect(Math.abs(f.dayMove(f.lineup(0)[0]))).toBeCloseTo(6, 1); // what the stock did since its last close is another thing
    vi.advanceTimersByTime(3 * 600);
    const later = now();
    expect(later).toMatchObject({ phase: 'open', step: 3 });
    for (const s of f.lineup(0)) { expect(later.startOn(s, 0)).toBe(f.price(s)); expect(later.startOn(s, 1)).toBe(later.price(s)); } // today's plans still count from there, and tomorrow's from wherever the stock is now
  });

  it('starts at its opening price for a stock that is signed', () => {
    const plain = firstMorning({ feed: feed() }), morning = to(plain, 'before', 2), add = morning.freeOrder().coach[0], drop = morning.lineup(2)[6];
    const week = firstMorning({ feed: feed({ [add]: { [WEDNESDAY.date]: 7 } }), calm: false }), { act, now } = week;
    to(week, 'before', 2);
    expect(act.sign(add, drop, 'balanced')).toMatchObject({ ok: true });
    for (const s of now().lineup(2)) expect(now().startsAtBell(s, 2)).toBe(s === add);
    act.play();
    const f = now(), place = f.lineup(2).indexOf(add);
    expect(f.stockDay(add, 2, 0, place)).toMatchObject({ start: f.price(add), pct: 0, points: 0, end: null });
    expect(f.dayMove(add)).toBeCloseTo(7, 1);
    expect(f.startsAtBell(add, 2)).toBe(false);
    f.lineup(2).filter((s) => s !== add).forEach((s) => expect(f.startOn(s, 2)).toBe(f.closeBefore(s, 2))); // the others go on from their last close
  });
});
