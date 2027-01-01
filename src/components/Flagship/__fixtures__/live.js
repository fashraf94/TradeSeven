// src/components/Flagship/__fixtures__/live.js
//
// WHAT ONLY A LIVE WEEK BRINGS, for the tests. In the sample the two agents
// always split at 2:00 PM, every stock always has a price, and nobody ever
// keeps an answer to themselves. In a live game they can agree, one of them can
// have no answer, a stock can stand still all day, and a rival can have three
// stocks. A test that imports this file before anything else of the game can
// say so.

import { afterEach, vi } from 'vitest';

const live = vi.hoisted(() => ({ views: null, still: [] }));
vi.mock('../../../flagship/sample/opinions.js', async (original) => { const real = await original(); return { ...real, viewsAtCheck: (check, ...rest) => live.views?.(check) ?? real.viewsAtCheck(check, ...rest) }; });
vi.mock('../../../flagship/sample/market.js', async (original) => {
  const real = await original(), unless = (stands, of) => (symbol, ...when) => (live.still.includes(symbol) ? stands(symbol) : of(symbol, ...when));
  return {
    ...real, barsOf: unless(() => [], real.barsOf), priceAt: unless(() => null, real.priceAt), pathOf: unless(() => Array(real.CLOSE + 1).fill(0), real.pathOf),
    lastDays: unless(() => 0, real.lastDays), closeBefore: unless((symbol) => real.closeBefore(symbol, 0), real.closeBefore),
  };
});
afterEach(() => { live.views = null; live.still = []; });

/**
 * What the two say at every check of this test, instead of what the sample's would.
 * @param {(check: Object) => { shadow: string|null, coach: string|null }} views null = no answer
 */
export const theySay = (views) => { live.views = views; };
/** These stocks do not trade on any day of this test: no price, and no official close either. */
export const noPriceFor = (...symbols) => { live.still = symbols; };

/** What a live market tells about a stock that has not traded today: its last close, and no move. */
export const withoutPrice = (facts, symbol) => ({
  ...facts, track: (s) => (s === symbol ? [] : facts.track(s)), price: (s) => (s === symbol ? facts.closeBefore(s, facts.day) : facts.price(s)), dayMove: (s) => (s === symbol ? null : facts.dayMove(s)),
});
/** A game that tells its screens something else than the sample does. */
export function gameWith(game, change) {
  let from = null, told = null;
  return { ...game, snapshot: () => { const facts = game.snapshot(); if (facts !== from) { from = facts; told = change(facts); } return told; } };
}
/** One in which a stock does not trade. */
export function gameWithout(game, symbol) { noPriceFor(symbol); return gameWith(game, (facts) => withoutPrice(facts, symbol)); }

// ── What is not there (yet) ─────────────────────────────────────────────────

/** Nobody can say anything about this stock's price, not even what it closed at. */
const unpriced = (symbol) => (facts) => {
  const none = (ask) => (s, ...more) => (s === symbol ? null : ask(s, ...more)), noStart = (ask) => (s, ...more) => (s === symbol ? { ...ask(s, ...more), start: null } : ask(s, ...more));
  return { ...withoutPrice(facts, symbol), price: none(facts.price), closeBefore: none(facts.closeBefore), startOn: none(facts.startOn), stockDay: noStart(facts.stockDay), rivalDay: noStart(facts.rivalDay) };
};
/** In the week the two name other free agents than the sample's do. */
const named = (answer) => (facts) => (facts.stage === 'week' ? { ...facts, answer: () => ({ ...facts.answer(), ...answer }) } : facts);
/** The rival has only its first few stocks. Nobody drafted the others. */
const rivalHas = (many) => (facts) => {
  if (facts.stage !== 'week') return facts;
  const { rival } = facts.seats, has = facts.rivalLineup(0).slice(0, many), lost = facts.rivalLineup(0).slice(many);
  return { ...facts, rivalLineup: (day, seat = rival) => facts.rivalLineup(day, seat).filter((s) => seat !== rival || has.includes(s)), drafted: (seat) => (seat === rival ? has : facts.drafted(seat)), sideOf: (s) => (lost.includes(s) ? 'taken' : facts.sideOf(s)) };
};
/** How far this stock moves on a normal day, nobody has worked out. Then nobody can have a plan for it or play it either: both are counted in normal days. */
const unmeasured = (symbol) => (facts) => (facts.hasPlan(symbol) || facts.sideOf(symbol) === 'rival' ? facts : { ...facts, stock: (s) => (s === symbol ? { ...facts.stock(s), normalDayPct: null } : facts.stock(s)) });
/** At an open check. */
const atCheck = (change) => (facts) => ({ ...facts, check: (day) => { const open = facts.check(day); return open && facts.phase === 'check' && day === facts.day ? { ...open, ...change(open) } : open; } });

/**
 * What a live game can be without, each by its name: what the facts a screen reads say then, which stocks do not trade,
 * when it shows (in the week, before it, or both), and on which stock, if it is another one than GEV.
 * @type {Object<string, { change: (facts: Object) => Object, still?: string[], shows?: 'week'|'before'|'both', symbol?: string }>}
 */
export const MISSING = {
  'one of our stocks has no price and no last close': { change: unpriced('GEV'), still: ['GEV'], shows: 'both' },
  'one of theirs has none': { change: unpriced('TSLA'), still: ['TSLA'] },
  'a free agent has none': { change: unpriced('NRG'), still: ['NRG'] },
  'only Shadow has named a free agent': { change: named({ coach: null }) },
  'only Coach has named one': { change: named({ shadow: null }) },
  'nobody has named one': { change: named({ shadow: null, coach: null, pool: [], ready: [] }) },
  'there is no free agent left': { change: (facts) => ({ ...named({ shadow: null, coach: null, pool: [], ready: [] })(facts), free: () => [], freeOrder: () => ({ shadow: [], coach: [] }) }) },
  'the rival has three stocks': { change: rivalHas(3) },
  'the rival has none': { change: rivalHas(0) },
  'the rival has no coach, and another team has none': { shows: 'both', change: (facts) => { const teams = facts.teams.map((team, seat) => (seat < 2 ? { ...team, coach: undefined } : team)); return { ...facts, teams, rival: teams[facts.seats.rival] }; } },
  'the coach has named no Star and no place, and has not said how bold or who makes room': {
    change: (facts) => ({
      ...facts, planned: (day) => [facts.planned(day)[0], null], placeFor: (...asked) => ({ ...facts.placeFor(...asked), coach: null }), stylesOf: (symbol) => ({ ...facts.stylesOf(symbol), coach: null }), ours: (asked) => facts.ours(asked).filter((o) => o.by !== 'coach'),
      makesRoom: (...asked) => { const { shadow, coach, choices } = facts.makesRoom(...asked); return { shadow, coach: null, choices: choices.filter((s) => s === shadow || s !== coach) }; },
    }),
  },
  'the two have no words about any stock': { shows: 'both', change: (facts) => ({ ...facts, coachLine: () => null, studyLine: () => null }) },
  'nobody has read a chart yet': { shows: 'both', change: (facts) => ({ ...facts, looks: () => undefined }) },
  'nobody has worked out how far one stock moves on a normal day': { shows: 'both', change: unmeasured('PWR'), symbol: 'PWR' },
  'the stocks have no company names and no facts': { shows: 'both', change: (facts) => ({ ...facts, stock: (symbol) => ({ ...facts.stock(symbol), name: undefined, fact: undefined }) }) },
  'an answer at the check is still on its way, after the time for it': { change: (facts) => atCheck(({ views, why }) => ({ views: { ...views, coach: null }, why: { ...why, coach: null } }))({ ...facts, now: facts.phase === 'check' ? facts.now + 40 * 60_000 : facts.now }) },
  'nobody has worked out the chance': { change: (facts) => ({ ...facts, chance: null }) },
  'the player has no direction yet': { shows: 'both', change: (facts) => ({ ...facts, direction: null, loadout: { ...facts.loadout, direction: null }, fitsDirection: () => false }) },
  'no direction is being studied': { shows: 'before', change: (facts) => ({ ...facts, nextDirection: null }) },
  'no stock opens the board yet': { shows: 'before', change: (facts) => ({ ...facts, opensWith: () => [] }) },
  'the coach has named nobody for this pick': { shows: 'before', change: (facts) => ({ ...facts, draftBoard: () => ({ ...facts.draftBoard(), coach: [] }) }) },
  'the coach has named nobody for the pick after it': { shows: 'before', change: (facts) => ({ ...facts, wantsAfter: (symbol) => { const next = facts.wantsAfter(symbol); return next && { ...next, coach: undefined }; } }) },
};
