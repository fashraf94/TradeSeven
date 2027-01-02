// src/flagship/real/teams.test.js
//
// The three teams of the computer: each drafts, sets its lineup and writes its
// plans by its own coach, with what the player's team knows and no more.

import { describe, expect, it } from 'vitest';
import { madeUpFeed } from '../__fixtures__/feed.js';
import { WEEK, byHand, firstMorning } from '../__fixtures__/real.js';
import { NOW } from '../__fixtures__/route.js';
import { coachOf } from '../coaches.js';
import { rosterOf, seatOf } from '../draft.js';
import { writePlan } from '../patterns.js';
import { CHECK, CLOSE } from '../solo/moments.js';
import { GROUP_MATCHES } from '../cup.js';
import { SYMBOLS, realWeek } from './realWeek.js';

const OTHERS = [0, 1, 3], SEEDS = [1, 2, 3, 4, 5, 6];
const worldOf = (feed) => { const prices = byHand({ feed }); prices.bars(); const { days, bars } = prices.snapshot(); return realWeek({ week: WEEK, days, bars }); };
const weeks = new Map(), weekOf = (seed) => weeks.get(seed) ?? weeks.set(seed, { feed: madeUpFeed({ now: NOW, seed }), ...firstMorning({ feed: madeUpFeed({ now: NOW, seed }) }) }).get(seed);
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
/** The week as it stands at its end, for every made-up market. */
const played = (seed) => { const { act, now } = weekOf(seed); for (let n = 0; !now().over && n < 20; n += 1) if (now().phase === 'check') act.answer('shadow'); else act.play(); return now(); };

describe('the draft', () => {
  it('gives every team the stocks its own coach likes', () => {
    for (const seed of SEEDS) {
      const f = weekOf(seed).now(), stocks = (seat) => f.drafted(seat).map(f.stock), slate = SYMBOLS.slice(0, 40).map(f.stock), of = (list, key) => mean(list.map((s) => s[key])), share = (list, ...setups) => mean(list.map((s) => Number(setups.includes(s.setup))));
      const seatOfCoach = (coach) => f.teams.findIndex((t) => t.coach === coach), [calm, against, spread] = ['guardian', 'contrarian', 'diversifier'].map((coach) => stocks(seatOfCoach(coach)));
      expect(of(calm, 'normalDayPct')).toBeLessThan(of(slate, 'normalDayPct')); // the Capital Preserver takes what moves little
      expect(share(against, 'falling', 'turning')).toBeGreaterThan(share(slate, 'falling', 'turning')); // the Contrarian what has fallen
      expect(new Set(spread.map((s) => s.groups[0])).size).toBeGreaterThanOrEqual(6); // the Diversifier one of each
    }
  });

  it('is made pick by pick: the best one that is left for the team whose turn it is', () => {
    const { feed, now } = weekOf(1), world = worldOf(feed), { picks } = now().state;
    picks.forEach((symbol, pick) => {
      const seat = seatOf(pick), before = picks.slice(0, pick);
      if (OTHERS.includes(seat)) expect(symbol).toBe(world.boardFor(world.TEAMS[seat].loadout, before, rosterOf(before, seat)).coach[0]);
    });
    expect(new Set(picks).size).toBe(28);
  });

  it('knows nothing of the week to come, and neither does the player\'s own team', () => {
    const jumps = Object.fromEntries(SYMBOLS.map((s, k) => [s, { [WEEK[0].date]: k % 2 ? 5 : -5 }]));
    for (const seed of [1, 2]) expect(firstMorning({ feed: madeUpFeed({ now: NOW, seed, opens: jumps }) }).now().state.picks).toEqual(weekOf(seed).now().state.picks);
  });
});

describe('the week', () => {
  it('puts each team\'s seven in the order its coach has them that morning', () => {
    const { feed } = weekOf(2), f = played(2), world = worldOf(feed);
    for (const seat of OTHERS) for (const d of [0, 2, 4]) {
      const { loadout } = f.teams[seat], read = (s) => world.coachReads(s, world.lastDays(s, d) / f.stock(s).normalDayPct, loadout), seven = f.rivalLineup(d, seat);
      expect([...seven].sort()).toEqual([...f.drafted(seat)].sort());
      expect(seven.map(read)).toEqual(seven.map(read).sort((a, b) => b - a));
    }
  });

  it('plays each stock as its team\'s coach writes the plan: on the patterns that coach looks for', () => {
    const styles = new Set();
    for (const seed of SEEDS.slice(0, 3)) {
      const f = played(seed);
      for (const seat of OTHERS) f.rivalLineup(0, seat).forEach((s, place) => {
        const { style, role } = f.rivalDay(s, 0, CLOSE, place), { loadout } = f.teams[seat];
        expect(style).toBe(writePlan({ there: f.chartOn(s, 0).there, push: 'balanced', own: coachOf(loadout.coach).patterns }).style);
        expect(role).toBe(['star', 'star', 'core', 'core', 'support', 'support', 'support'][place]);
        styles.add(style);
      });
    }
    expect([...styles].sort()).toEqual(['balanced', 'bold', 'safe']);
  });

  it('goes a step bolder on the day after it has fallen far behind, and a step safer when it is far ahead', () => {
    const ORDER = ['safe', 'balanced', 'bold'], steps = { behind: [], ahead: [] };
    for (const seed of SEEDS) {
      const f = played(seed), points = (seat, d) => (seat === f.seats.you ? f.days[d].mine : f.rivalLineup(d, seat).reduce((n, s, place) => n + f.rivalDay(s, d, CLOSE, place).points, 0));
      for (const seat of OTHERS) {
        const foe = GROUP_MATCHES[0].find((pair) => pair.includes(seat)).find((s) => s !== seat);
        for (let d = 1, lead = 0; d < 5; d += 1) {
          lead += points(seat, d - 1) - points(foe, d - 1);
          if (Math.abs(lead) < 80) continue;
          for (const s of f.rivalLineup(d, seat)) { const plain = writePlan({ there: f.chartOn(s, d).there, push: 'balanced', own: coachOf(f.teams[seat].loadout.coach).patterns }).style; steps[lead < 0 ? 'behind' : 'ahead'].push(ORDER.indexOf(f.rivalDay(s, d, 0, 0).style) - ORDER.indexOf(plain)); }
        }
      }
    }
    expect(Math.min(...steps.behind)).toBeGreaterThanOrEqual(0);
    expect(mean(steps.behind)).toBeGreaterThan(0.3);
    expect(Math.max(...steps.ahead)).toBeLessThanOrEqual(0);
    expect(mean(steps.ahead)).toBeLessThan(-0.3);
  });

  it('decides at 2:00 PM by itself, on the first and the last day and on no other', () => {
    const calls = [];
    for (const seed of SEEDS) {
      const f = played(seed), world = worldOf(weekOf(seed).feed);
      for (const seat of OTHERS) for (let d = 0; d < 5; d += 1) {
        const { checkMs } = WEEK[d], seven = f.rivalLineup(d, seat), at = (upTo) => seven.map((s, place) => f.rivalDay(s, d, upTo, place)), called = ({ end }) => end?.why === 'call';
        const before = at(CHECK - 1), then = at(CHECK), over = at(CLOSE), [one, ...more] = then.filter(called);
        expect(before.some(called)).toBe(false); // nobody knows at 1:30 what is decided at 2:00
        expect(over.map(called)).toEqual(then.map(called)); // and at 2:00 it has happened
        const banks = !!checkMs && world.viewsAtCheck({ reached: false }, d, f.teams[seat].loadout).coach === 'bank', justBanked = then.some(({ end }) => end?.why === 'bank' && end.seen === checkMs);
        if (!justBanked) expect(!!one).toBe(banks && then.some((s) => !s.end || called(s))); // what its coach says, as long as a plan is open
        if (!one) continue;
        calls.push([d, one.end.at - checkMs]);
        expect(more).toEqual([]); // one stock a team: the one that is furthest along
        for (const other of then) if (!other.end) expect(other.now.x).toBeLessThanOrEqual(one.now.x);
      }
    }
    expect(calls.length).toBeGreaterThan(3);
    expect(new Set(calls.map(([d]) => d))).toEqual(new Set([0, 4]));
    expect(calls.every(([, late]) => late === 0)).toBe(true);
    expect(played(1).state.phase).toBe('over');
  });

  it('is never asked about: no word, order or note of the player\'s reaches another team', () => {
    const { feed } = weekOf(3), before = firstMorning({ feed }), after = firstMorning({ feed }), theirs = ({ now }) => OTHERS.map((seat) => now().rivalLineup(0, seat).map((s, place) => now().rivalDay(s, 0, CLOSE, place)));
    after.act.setEveryStyle('bold');
    after.act.setOrder('check', 'bank');
    after.act.setOrder('fell', 'leave');
    after.act.study(after.now().rivalLineup(0)[0]);
    for (const { act, now } of [before, after]) for (let n = 0; now().phase !== 'after' && n < 5; n += 1) if (now().phase === 'check') act.answer('coach'); else act.play();
    expect(theirs(after)).toEqual(theirs(before));
  });
});
