// src/components/Flagship/model/sheetModel.js
//
// A TAPPED STOCK in Match, Lineup or Group: its plan on one line, both
// opinions, and the one thing the player can do about it from there.

import { DAYS } from '../words';
import { raisedTo } from './lineupModel';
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

/** The plan a stock of the player's has on the day they look at; once a day has closed, the next one's. */
function planOn(facts, symbol, looked) {
  const { phase, over, live, step } = facts, day = phase === 'after' && looked === facts.day ? looked + 1 : looked, on = live && day === facts.day;
  const place = facts.lineup(day).indexOf(symbol);
  if (place < 0) return null;
  const now = on || (over && day === facts.day) ? facts.stockDay(symbol, day, step, place) : null, style = facts.styleAt(symbol, day, on ? step : undefined);
  const open = facts.phase === 'check' ? facts.check(facts.day) : null;
  return {
    ...planPicture(facts, { symbol, style, place, day, live: now && { x: now.x, hi: now.hi }, raiseTo: raisedTo(facts, symbol, day, on) }),
    when: day === facts.day ? null : `${DAYS[day]}'s plan`,
    canChange: !over && open?.symbol !== symbol, // while the two argue about a plan, the player answers in the Huddle
  };
}
