// src/components/Flagship/model/planModel.js
//
// A PLAN AS A PICTURE: the way from its get-out price over its start to its
// bank price, what each end is worth in the stock's place, and where the stock
// is on that way. Prices and points are the rules' (facts.planOf), and what a
// plan was paid is the rules' answer for its day (facts.stockDay): a screen
// never shows two numbers for one plan.

import { STYLES } from '../../../flagship/rules.js';
import { BOMBS, money, percent, signed } from '../words';

export const STYLE_IDS = Object.keys(STYLES);
const clamp = (v) => Math.max(0, Math.min(100, v));

/** How a stock's day ended, in the one word every screen goes by: 'bank', 'out', or null while its plan runs. Whoever ends it below zero got out, also when it was the player's call. */
export const endedAs = ({ end, points }) => (!end ? null : end.why === 'out' || (end.why === 'call' && points < 0) ? 'out' : 'bank');

/**
 * @param {Object} facts
 * @param {Object} o
 * @param {string} o.symbol
 * @param {string} o.style  safe, balanced or bold
 * @param {number} o.place  its place in the lineup: a Star's plan pays double
 * @param {number} [o.day]  the day the plan is for
 * @param {Object|null} [o.live] how that day goes, when it is on: the rules' answer up to now (facts.stockDay). The bombs and busts it had already count in both ends, and an end the plan reached shows what it was paid
 * @param {number} [o.start] the price it starts at; the last close before the day, unless it waits for another one
 * @param {number|null} [o.raiseTo] the bomb a raised plan aims at; null = none left, it runs to the close
 */
export function drawPlan(facts, { symbol, style, place, day = facts.day, live = null, start = live?.start ?? facts.startOn(symbol, day), raiseTo }) {
  const on = live && live.status !== 'no_data' ? live : null, end = on?.end || null, done = !!end || (!!on && facts.step >= facts.closeStep), plan = { style, place, start, raiseTo };
  const { bank, out, ...ends } = facts.planOf(symbol, on && !done ? { ...plan, hi: on.hi, lo: on.lo, now: on.now.price } : plan);
  // the end it came to shows what it was paid. Whoever banked it by hand at its bank price or above came to that end too
  const won = !!end && (end.why === 'bank' || (bank !== null && end.price >= bank)), lost = end?.why === 'out', works = won ? on.points : ends.works, fails = lost ? on.points : ends.fails;
  const down = STYLES[style].out, up = raiseTo === undefined ? STYLES[style].bank : raiseTo ?? BOMBS[BOMBS.length - 1].at, at = (days) => clamp(((days + down) / (down + up)) * 100);
  return {
    symbol, style, label: STYLES[style].label, bold: STYLE_IDS.indexOf(style),
    start: money(start), bank: bank === null ? null : money(bank), out: money(out), prices: { start, bank, out }, outMove: percent(-down * facts.stock(symbol).normalDayPct),
    works, fails, win: works === null ? 'To the close' : signed(works), lose: signed(fails),
    /** Is it over, and which of its two ends can no longer come: a screen dims that one. */
    done, off: { win: done && !won, lose: done && !lost },
    bankName: raiseTo === null ? null : BOMBS.find((b) => b.at === up)?.name,
    zero: at(0), bead: on ? at(on.x) : null, rising: !on || on.x >= 0,
    bombs: BOMBS.filter((b) => b.at < up).map((b) => ({ left: at(b.at), lit: !!on && on.hi >= b.at - 1e-9 })),
  };
}

/** Both ends of a plan as a screen reader says them. A plan raised past the last bomb has no price to bank at. */
export const endsLabel = ({ win, lose, works }) => `${works === null ? 'runs to the close' : `${win} if it works`}, ${lose} if it fails`;

/** The plan of one of the player's own stocks: while its day is on as it plays, before and after that as bold as it will be. */
export const ownPlan = (facts, { symbol, place, day, live = null }) => drawPlan(facts, { symbol, place, day, live, style: live ? live.style : facts.styleAt(symbol), raiseTo: live?.aims.bank });
