// src/components/Flagship/model/sheetModel.js
//
// A TAPPED STOCK in Match, Lineup or Group: its plan on one line with the
// pattern it rests on, both opinions, and the one thing the player can do about
// it from there.

import { dayName, nameOf } from '../words';
import { canStudy } from './huddleLine';
import { restsOn } from './patternModel';
import { ownPlan } from './planModel';
import { notYet, voicesOf } from './voicesModel';

/**
 * @param {Object} facts
 * @param {{ symbol: string, side: string, how: string, drop: string|undefined }} tapped with `drop`, for a free agent, the stock that would leave for it
 * @param {number} day the day the player is looking at (lineupDay)
 */
export function sheetModel(facts, { symbol, side, how, drop }, day) {
  const denied = how === 'denied', mine = side === 'mine', plan = mine ? planOn(facts, symbol, day) : null, next = dayOfPlan(facts, day);
  return {
    symbol, name: nameOf(facts.stock(symbol)), inDirection: facts.fitsDirection(symbol), plan,
    // about one of our own they talk of the day its plan is for, as the stock's page does; one that leaves has only today
    ...(denied ? notYet(facts, symbol) : voicesOf(facts, { symbol, side, day: mine && facts.roster(next).includes(symbol) ? next : day, drop })),
    see: plan ? 'See the plan' : 'Look closer',
    act: denied && canStudy(facts, symbol) ? { id: 'study', text: `Dig deeper on ${symbol}` } : null,
  };
}

/**
 * Can the player change how bold a plan is, and from when does it count. Not while the two agents argue about it (then the
 * player answers them), and not once the last plan it has here has ended: the week's, or the one before it leaves.
 */
export function sayOn(facts, symbol, end) {
  const { phase, over, live, day, step, closeStep, signed } = facts, open = phase === 'check' ? facts.check(day) : null, next = signed?.drop === symbol && signed.from === day + 1 ? '' : dayName(facts, day + 1), done = live && (!!end || step >= closeStep);
  return { picked: facts.styleAt(symbol), canChange: !over && open?.symbol !== symbol && (!done || !!next), from: done && next ? `Today is done. This counts from ${next}.` : null };
}

/** The day whose plan counts when the player looks at a day: once it has closed, the next one. */
const dayOfPlan = ({ phase, day }, looked) => (phase === 'after' && looked === day ? looked + 1 : looked);

/** The plan a stock of the player's has on the day they look at. */
function planOn(facts, symbol, looked) {
  const { over, live, step } = facts, day = dayOfPlan(facts, looked), on = (live || over) && day === facts.day, place = facts.lineup(day).indexOf(symbol);
  if (place < 0) return null;
  const now = on ? facts.stockDay(symbol, day, step, place) : null, plan = ownPlan(facts, { symbol, place, day, live: now });
  return { ...plan, when: day === facts.day ? null : `${dayName(facts, day)}'s plan`, rests: restsOn(facts, symbol, plan.style, day)?.name ?? null, ...sayOn(facts, symbol, now?.end) };
}
