// src/components/Flagship/model/faceModel.js
//
// ONE STOCK ON ONE DAY, as the screens show it: its points, its move, and how
// far along the fuse it is. Everything comes from the rules' own answer for the
// day (src/flagship/plan.js playDay); nothing here works out a point.

import { BOMBS, BUSTS, SETUPS, percent } from '../words';

const EPS = 1e-9;
/** The fuse is five normal days long: its middle is the plan's start, its ends are 2.5 days up and down. */
const SPAN = 2.4;
export const onFuse = (days) => 50 + Math.max(-SPAN, Math.min(SPAN, days)) * 20;
const reached = (hi) => BOMBS.filter((b) => hi >= b.at - EPS).length;
const fell = (lo) => BUSTS.filter((b) => lo <= -b.at + EPS).length;
const upTo = (tiers, n) => tiers.slice(0, n).reduce((sum, t) => sum + t.points, 0);
/** A stock without a price today stands where its plan starts. */
const NO_PRICE = { pct: 0, x: 0, hi: 0, lo: 0 };

/**
 * @param {Object} facts   the game at this moment (src/flagship/sample/facts.js)
 * @param {Object} o
 * @param {string} o.symbol
 * @param {number} o.place its place in the lineup, 0 to 6
 * @param {boolean} [o.mine] one of the player's stocks, or the rival's
 * @param {number} [o.day] [o.step] the moment; now, unless another one is asked for
 */
export function faceOf(facts, { symbol, place, mine = true, day = facts.day, step = facts.step }) {
  const { name, normalDayPct } = facts.stock(symbol), at = (s) => ({ ...NO_PRICE, ...(mine ? facts.stockDay : facts.rivalDay)(symbol, day, s, place) });
  const now = at(step), waiting = now.status === 'no_data', was = step > 0 ? at(step - 1) : now;
  const hits = reached(now.hi), falls = fell(now.lo), live = facts.phase === 'open' && day === facts.day;
  const state = waiting ? 'waiting' : now.end ? (now.end.why === 'out' ? 'out' : 'banked') : 'open';
  const next = BOMBS[hits], under = BUSTS[falls];
  // how the day stands in one short line: an end, a bomb, or how far the next one is
  const stands = state === 'banked' ? { is: 'banked' } : state === 'out' ? { is: 'out' }
    : hits ? { is: 'bomb', name: BOMBS[hits - 1].name, points: upTo(BOMBS, hits) }
      : falls ? { is: 'bust', name: BUSTS[falls - 1].name, points: upTo(BUSTS, falls) }
        : now.pct >= 0 ? { is: 'near', name: next.name, away: next.at * normalDayPct - now.pct } : { is: 'near', name: under.name, away: under.at * normalDayPct + now.pct };
  return {
    symbol, name, place, mine, state, stands, points: now.points, pct: now.pct, x: now.x, hi: now.hi, end: now.end,
    word: waiting ? '' : state === 'banked' ? 'Banked' : state === 'out' ? 'Got out' : percent(now.pct),
    hits, falls, grew: live ? upTo(BOMBS, hits) - upTo(BOMBS, reached(was.hi)) : 0, // the points of the bombs it reached just now
    style: mine ? now.style : null, aims: mine ? now.aims : null, // the player sees where their own plans bank and get out
  };
}

/** What stands under a fuse: how the day stands, and before the bell what the chart looks like. `is` says how to color it. */
export const underFuse = (facts, { symbol, state, stands }) => (state === 'waiting' ? { is: 'chart', text: SETUPS[facts.stock(symbol).setup].line } : { is: stands.is, text: standsText(stands) });

/** 'BaggerBomb +15', '1.2% to Double Bagger', 'Banked'. */
export function standsText({ is, name, points, away }) {
  if (is === 'banked') return 'Banked';
  if (is === 'out') return 'Got out';
  if (is === 'near') return `${Math.max(0, away).toFixed(1)}% to ${name}`;
  return `${name} ${points > 0 ? '+' : '\u2212'}${Math.abs(points)}`;
}
