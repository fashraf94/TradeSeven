// src/components/Flagship/model/sheetModel.js
//
// A TAPPED STOCK in Match, Lineup or Group: its plan on one line, both
// opinions, and the one thing the player can do about it from there.

import { dayName, nameOf } from '../words';
import { canStudy } from './huddleLine';
import { ownPlan } from './planModel';
import { notYet, voicesOf } from './voicesModel';

/**
 * @param {Object} facts
 * @param {{ symbol: string, side: string, how: string }} tapped
 * @param {number} day the day the player is looking at (lineupDay)
 */
export function sheetModel(facts, { symbol, side, how }, day) {
  const denied = how === 'denied', plan = side === 'mine' ? planOn(facts, symbol, day) : null;
  return {
    symbol, name: nameOf(facts.stock(symbol)), inDirection: facts.fitsDirection(symbol), plan,
    ...(denied ? notYet(facts, symbol) : voicesOf(facts, { symbol, side, day })),
    see: plan ? 'See the plan' : 'Look closer',
    act: denied && canStudy(facts, symbol) ? { id: 'study', text: `Dig deeper on ${symbol}` } : null,
  };
}

/**
 * Can the player change how bold a plan is, and from when does it count. Not while the two agents argue about it (then the
 * player answers them), and not once the last plan it has here has ended: the week's, or the one before it leaves.
 */
export function sayOn(facts, symbol, end) {
  const { phase, over, day, signed } = facts, open = phase === 'check' ? facts.check(day) : null, next = signed?.drop === symbol && signed.from === day + 1 ? '' : dayName(facts, day + 1), done = !!end && phase !== 'after';
  return { picked: facts.styleAt(symbol), canChange: !over && open?.symbol !== symbol && (!done || !!next), from: done && next ? `Today is done. This counts from ${next}.` : null };
}

/** The plan a stock of the player's has on the day they look at; once a day has closed, the next one's. */
function planOn(facts, symbol, looked) {
  const { phase, over, live, step } = facts, day = phase === 'after' && looked === facts.day ? looked + 1 : looked, on = (live || over) && day === facts.day, place = facts.lineup(day).indexOf(symbol);
  if (place < 0) return null;
  const now = on ? facts.stockDay(symbol, day, step, place) : null;
  return { ...ownPlan(facts, { symbol, place, day, live: now }), when: day === facts.day ? null : `${dayName(facts, day)}'s plan`, ...sayOn(facts, symbol, now?.end) };
}
