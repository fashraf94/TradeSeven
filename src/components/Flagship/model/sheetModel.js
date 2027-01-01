// src/components/Flagship/model/sheetModel.js
//
// A TAPPED STOCK in Match, Lineup or Group: its plan on one line, both
// opinions, and the one thing the player can do about it from there.

import { DAYS } from '../words';
import { planPicture } from './planModel';
import { notYet, voicesOf } from './voicesModel';

/**
 * @param {Object} facts
 * @param {{ symbol: string, side: string, how: string }} tapped
 * @param {number} day the day the player is looking at (lineupDay)
 */
export function sheetModel(facts, { symbol, side, how }, day) {
  const { name } = facts.stock(symbol), denied = how === 'denied', mine = side === 'mine', plan = mine ? planOn(facts, symbol, day) : null;
  return {
    symbol, name: name === symbol ? '' : name, inDirection: facts.fitsDirection(symbol), plan,
    ...(denied ? notYet(facts, symbol) : voicesOf(facts, { symbol, side, day })),
    see: mine ? 'See the plan' : 'Look closer',
    act: denied ? { id: 'study', text: `Dig deeper on ${symbol}` } : null,
  };
}

/**
 * Can the player change how bold a plan is, and from when does it count. Not while the two agents argue about it (then the
 * player answers them), and not once the week's last plan has ended.
 */
export function sayOn(facts, symbol, end) {
  const { phase, over, day } = facts, open = phase === 'check' ? facts.check(day) : null, next = DAYS[day + 1], done = !!end && phase !== 'after';
  return { picked: facts.styleAt(symbol), canChange: !over && open?.symbol !== symbol && (!done || !!next), from: done && next ? `Today is done. This counts from ${next}.` : null };
}

/** The plan a stock of the player's has on the day they look at; once a day has closed, the next one's. */
function planOn(facts, symbol, looked) {
  const { phase, over, live, step } = facts, day = phase === 'after' && looked === facts.day ? looked + 1 : looked, on = live && day === facts.day;
  const place = facts.lineup(day).indexOf(symbol);
  if (place < 0) return null;
  const now = on || (over && day === facts.day) ? facts.stockDay(symbol, day, step, place) : null, picked = facts.styleAt(symbol);
  return {
    ...planPicture(facts, { symbol, style: now ? now.style : picked, place, day, live: now && { x: now.x, hi: now.hi }, raiseTo: now?.aims.bank }),
    when: day === facts.day ? null : `${DAYS[day]}'s plan`, ...sayOn(facts, symbol, now?.end),
  };
}
