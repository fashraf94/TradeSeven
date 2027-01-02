// src/components/Flagship/__fixtures__/live.js
//
// WHAT ONLY A LIVE WEEK BRINGS, for the tests. In the sample the two agents
// always split at 2:00 PM, every stock always has a price, and nobody ever
// keeps an answer to themselves. In a live game they can agree, one of them can
// have no answer, a stock can stand still all day or have no chart that anybody
// can read, and a rival can have three stocks. A test that imports this file
// before anything else of the game can say so.

import { afterEach, vi } from 'vitest';

const live = vi.hoisted(() => ({ views: null, still: [], unread: [] }));
vi.mock('../../../flagship/sample/opinions.js', async (original) => { const real = await original(); return { ...real, viewsAtCheck: (check, ...rest) => live.views?.(check) ?? real.viewsAtCheck(check, ...rest) }; });
vi.mock('../../../flagship/sample/market.js', async (original) => {
  const real = await original(), unless = (stands, of) => (symbol, ...when) => (live.still.includes(symbol) ? stands(symbol) : of(symbol, ...when));
  return {
    ...real, barsOf: unless(() => [], real.barsOf), priceAt: unless(() => null, real.priceAt), pathOf: unless(() => Array(real.CLOSE + 1).fill(0), real.pathOf),
    lastDays: unless(() => 0, real.lastDays), closeBefore: unless((symbol) => real.closeBefore(symbol, 0), real.closeBefore),
  };
});
// a stock that does not trade keeps the chart of the last day it did
vi.mock('../../../flagship/sample/charts.js', async (original) => {
  const real = await original();
  return { ...real, chartAt: (symbol, closed) => (live.unread === 'all' || live.unread.includes(symbol) ? null : real.chartAt(symbol, live.still.includes(symbol) ? 0 : closed)) };
});
afterEach(() => { Object.assign(live, { views: null, still: [], unread: [] }); });

/**
 * What the two say at every check of this test, instead of what the sample's would.
 * @param {(check: Object) => { shadow: string|null, coach: string|null }} views null = no answer
 */
export const theySay = (views) => { live.views = views; };
/** These stocks do not trade on any day of this test: no price, and no official close either. */
export const noPriceFor = (...symbols) => { live.still = symbols; };
/** What a game lacks that its coaches notice too, before any screen is told (MISSING): stocks that do not trade, and charts that nobody can read ('all', or those of some stocks). */
export const lacks = ({ still = [], unread = [] } = {}) => Object.assign(live, { still, unread });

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

/** Nobody can say anything about this stock's price, not even what it closed at, or how far it has moved. Then nobody can read its chart either (`unread`). */
const unpriced = (symbol) => (facts) => {
  const none = (ask) => (s, ...more) => (s === symbol ? null : ask(s, ...more)), noStart = (ask) => (s, ...more) => (s === symbol ? { ...ask(s, ...more), start: null } : ask(s, ...more));
  return { ...withoutPrice(facts, symbol), price: none(facts.price), closeBefore: none(facts.closeBefore), moved: none(facts.moved), ran: none(facts.ran), startOn: none(facts.startOn), stockDay: noStart(facts.stockDay), rivalDay: noStart(facts.rivalDay) };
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
 * What a live game can be without, each by its name: what the facts a screen reads say then, which stocks do not trade
 * and whose charts nobody can read (lacks), when it shows (in the week, before it, or both), on which stock, if it is
 * another one than GEV, and what no screen may say then (`never`), though it stands there when nothing is missing.
 * @type {Object<string, { change: (facts: Object) => Object, never: RegExp, still?: string[], unread?: string[]|'all', shows?: 'week'|'before'|'both', symbol?: string }>}
 */
export const MISSING = {
  'one of our stocks has no price and no last close': { change: unpriced('GEV'), still: ['GEV'], unread: ['GEV'], shows: 'both', never: /\$(598\.00|626\.71|623\.50|653\.44)/ },
  'one of theirs has none': { change: unpriced('TSLA'), still: ['TSLA'], unread: ['TSLA'], never: /TSLA, Maya's Star, Up after|by 113/ },
  'a free agent has none': { change: unpriced('NRG'), still: ['NRG'], unread: ['NRG'], never: /NRG Energy [+\u2212]?\d|\$1(61\.41|82\.23)/ },
  'only Shadow has named a free agent': { change: named({ coach: null }), never: /I found SHOP|Coach says SHOP/ },
  'only Coach has named one': { change: named({ shadow: null }), never: /I found NRG|Shadow says NRG/ },
  'nobody has named one': { change: named({ shadow: null, coach: null, pool: [], ready: [] }), never: /I found|says (NRG|SHOP)|likes? it|Sign NRG/ },
  'there is no free agent left': { change: (facts) => ({ ...named({ shadow: null, coach: null, pool: [], ready: [] })(facts), free: () => [], freeOrder: () => ({ shadow: [], coach: [] }) }), never: /I found|says (NRG|SHOP)|likes? it|Sign NRG/ },
  'the rival has three stocks': { change: rivalHas(3), never: /\b(BA|NKE|SBUX|PYPL)\b|Maya's Support/ },
  'the rival has none': { change: rivalHas(0), never: /\b(TSLA|UNH|INTC|BA|NKE|SBUX|PYPL)\b|Maya's (Star|Core|Support)/ },
  'the rival has no coach, and another team has none': { shows: 'both', never: /(Maya|Dev) and the/, change: (facts) => { const teams = facts.teams.map((team, seat) => (seat < 2 ? { ...team, coach: undefined } : team)); return { ...facts, teams, rival: teams[facts.seats.rival] }; } },
  'the coach has named no Star and no place, and has not said how bold or who makes room': {
    never: /Coach would play|Coach's (Star|choice)|Both (agents )?say/,
    change: (facts) => ({
      ...facts, planned: (day) => [facts.planned(day)[0], null], placeFor: (...asked) => ({ ...facts.placeFor(...asked), coach: null }), stylesOf: (symbol) => ({ ...facts.stylesOf(symbol), coach: null }), ours: (asked) => facts.ours(asked).filter((o) => o.by !== 'coach'),
      makesRoom: (...asked) => { const { shadow, coach, choices } = facts.makesRoom(...asked); return { shadow, coach: null, choices: choices.filter((s) => s === shadow || s !== coach) }; },
    }),
  },
  'the two have no words about any stock': { shows: 'both', never: /Climbing for weeks|I studied it \d|My kind of stock/, change: (facts) => ({ ...facts, coachLine: () => null, studyLine: () => null }) },
  'nobody has read a chart yet': { unread: 'all', shows: 'both', never: /Uptrend|Breaking out|Pullback(?! and Resume)|Going sideways|long fall|turning up|Play the pattern|On its chart today|Coach's pick|last 20 days/, change: (facts) => ({ ...facts, looks: () => undefined }) },
  'nobody has worked out how far one stock moves on a normal day': { shows: 'both', never: /PWR 2\.4% a day|2\.4% on a normal day/, change: unmeasured('PWR'), symbol: 'PWR' },
  'the stocks have no company names and no facts': { shows: 'both', never: /GE Vernova|NRG Energy|Vistra|Makes the turbines|Sells power/, change: (facts) => ({ ...facts, stock: (symbol) => ({ ...facts.stock(symbol), name: undefined, fact: undefined }) }) },
  'an answer at the check is still on its way, after the time for it': { never: /Side with Coach|They split|[Bb]reak the tie|I let winners run/, change: (facts) => atCheck(({ views, why }) => ({ views: { ...views, coach: null }, why: { ...why, coach: null } }))({ ...facts, now: facts.phase === 'check' ? facts.now + 40 * 60_000 : facts.now }) },
  'nobody has worked out the chance': { never: /\d%? to win|\b73%/, change: (facts) => ({ ...facts, chance: null }) },
  'the player has no direction yet': { shows: 'both', never: /[Ff]its your direction|Who fits us|goes back to your plans/, change: (facts) => ({ ...facts, direction: null, loadout: { ...facts.loadout, direction: null }, fitsDirection: () => false }) },
  'no direction is being studied': { shows: 'before', never: /still studying|Ready Thursday/, change: (facts) => ({ ...facts, nextDirection: null }) },
  'no stock opens the board yet': { shows: 'before', never: /opens your board|board opens with/, change: (facts) => ({ ...facts, opensWith: () => [] }) },
  'the coach has named nobody for this pick': { shows: 'before', never: /Coach wants|plan for RCL/, change: (facts) => ({ ...facts, draftBoard: () => ({ ...facts.draftBoard(), coach: [] }) }) },
  'the coach has named nobody for the pick after it': { shows: 'before', never: /would want MU or/, change: (facts) => ({ ...facts, wantsAfter: (symbol) => { const next = facts.wantsAfter(symbol); return next && { ...next, coach: undefined }; } }) },
};
