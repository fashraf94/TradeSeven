// src/components/Flagship/model/faceModel.js
//
// ONE STOCK ON ONE DAY, as the screens show it: its points, its move, and how
// far along the fuse it is. Everything comes from the rules' own answer for the
// day (src/flagship/plan.js playDay); nothing here works out a point.

import { BOMBS, BUSTS, chartWords, inPoints, percent, signed } from '../words';
import { patternName } from './patternModel';
import { endedAs } from './planModel';

const EPS = 1e-9;
/** The fuse is five normal days long: its middle is the plan's start, its ends are 2.5 days up and down. */
const SPAN = 2.4;
export const onFuse = (days) => 50 + Math.max(-SPAN, Math.min(SPAN, days)) * 20;
const reached = (hi) => BOMBS.filter((b) => hi >= b.at - EPS).length;
const fell = (lo) => BUSTS.filter((b) => lo <= -b.at + EPS).length;
const upTo = (tiers, n) => tiers.slice(0, n).reduce((sum, t) => sum + t.points, 0);

/**
 * @param {Object} facts   the game at this moment (src/flagship/sample/facts.js)
 * @param {Object} o
 * @param {string} o.symbol
 * @param {number} o.place its place in the lineup, 0 to 6
 * @param {boolean} [o.mine] one of the player's stocks, or the rival's
 * @param {number} [o.day] [o.step] the moment; now, unless another one is asked for
 */
export function faceOf(facts, { symbol, place, mine = true, day = facts.day, step = facts.step }) {
  const { name, normalDayPct } = facts.stock(symbol), at = (s) => (mine ? facts.stockDay : facts.rivalDay)(symbol, day, s, place);
  const now = at(step), waiting = now.status === 'no_data', was = step > 0 ? at(step - 1) : now;
  const hits = reached(now.hi), falls = fell(now.lo), live = facts.phase === 'open' && day === facts.day;
  const state = waiting ? 'waiting' : { bank: 'banked', out: 'out' }[endedAs(now)] || 'open';
  const next = BOMBS[hits], under = BUSTS[falls];
  // how the day stands in one short line: an end, its last bomb or bust with what that one pays, both when it had both, or how far the next one is while there is time
  const stands = state === 'banked' ? { is: 'banked' } : state === 'out' ? { is: 'out' }
    : hits ? { is: 'bomb', name: BOMBS[hits - 1].name, points: BOMBS[hits - 1].points, ...(falls && { then: BUSTS[falls - 1] }) }
      : falls ? { is: 'bust', name: BUSTS[falls - 1].name, points: BUSTS[falls - 1].points }
        : step >= facts.closeStep ? { is: 'closed' }
          : now.pct >= 0 ? { is: 'near', name: next.name, away: next.at * normalDayPct - now.pct } : { is: 'near', name: under.name, away: under.at * normalDayPct + now.pct };
  return {
    symbol, name, place, mine, state, stands, points: now.points, pct: now.pct, x: now.x, hi: now.hi, end: now.end,
    word: waiting ? '' : state === 'banked' ? 'Banked' : state === 'out' ? 'Got out' : percent(now.pct),
    hits, falls, grew: live ? upTo(BOMBS, hits) - upTo(BOMBS, reached(was.hi)) : 0, // the points of the bombs it reached just now
    aims: mine ? now.aims : null, // the player sees where their own plans bank and get out
    /** The rules' own answer, for whoever draws the plan too (planModel.js). */
    played: now,
  };
}

/** A stock in the match as a screen reader says it: everything its row shows. `whose` is 'your Star'. */
export const faceLabel = (facts, face, whose) => [face.symbol, whose, ...(face.state === 'waiting' ? [] : [inPoints(face.points), percent(face.pct)]), underFuse(facts, face).text].filter(Boolean).join(', ');

/** Why a stock has no price on a day that runs or has run. */
export const noPrice = ({ step, closeStep }) => (step >= closeStep ? 'Did not trade' : 'No price yet');
/** What stands under a fuse: how the day stands, and before the bell the pattern our plan rests on, else what the chart looks like. `is` says how to color it. */
export function underFuse(facts, { symbol, state, stands, mine }) {
  if (state !== 'waiting') return { is: stands.is, text: standsText(stands) };
  return { is: 'chart', text: facts.started ? noPrice(facts) : (mine && patternName(facts, symbol, facts.styleAt(symbol), facts.day)) || chartWords(facts, symbol) };
}

/** 'BaggerBomb +15', 'BaggerBomb +15, Bust \u221210', '1.2% to Double Bagger', 'Banked', 'At the close'. */
export function standsText({ is, name, points, away, then }) {
  if (is === 'banked') return 'Banked';
  if (is === 'out') return 'Got out';
  if (is === 'closed') return 'At the close';
  if (is === 'near') return `${Math.max(0, away).toFixed(1)}% to ${name}`;
  return [{ name, points }, ...(then ? [then] : [])].map((t) => `${t.name} ${signed(t.points)}`).join(', ');
}
