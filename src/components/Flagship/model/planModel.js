// src/components/Flagship/model/planModel.js
//
// A PLAN AS A PICTURE: the way from its get-out price over its start to its
// bank price, what each end is worth in the stock's place, and where the stock
// is on that way. Prices and points are the rules' (facts.planOf).

import { STYLES } from '../../../flagship/rules.js';
import { BOMBS, money, percent, signed } from '../words';

export const STYLE_IDS = Object.keys(STYLES);
const clamp = (v) => Math.max(0, Math.min(100, v));

/**
 * @param {Object} facts
 * @param {Object} o
 * @param {string} o.symbol
 * @param {string} o.style  safe, balanced or bold
 * @param {number} o.place  its place in the lineup: a Star's plan pays double
 * @param {number} [o.day]  the day the plan is for
 * @param {number} [o.start] the price it starts at; the last close before the day, unless it waits for another one
 * @param {{ x: number, hi: number }|null} [o.live] where the stock is, in normal days, when the day is on
 * @param {number|null} [o.raiseTo] the bomb a raised plan aims at; null = none left, it runs to the close
 */
export function planPicture(facts, { symbol, style, place, day = facts.day, start = facts.startOn(symbol, day), live = null, raiseTo }) {
  const { normalDayPct } = facts.stock(symbol), { bank, out, works, fails } = facts.planOf(symbol, { style, place, start, raiseTo });
  const down = STYLES[style].out, up = raiseTo === undefined ? STYLES[style].bank : raiseTo ?? BOMBS[BOMBS.length - 1].at, on = (days) => clamp(((days + down) / (down + up)) * 100);
  const x = live?.x ?? 0;
  return {
    symbol, style, label: STYLES[style].label, bold: STYLE_IDS.indexOf(style),
    start: money(start), bank: bank === null ? null : money(bank), out: money(out), prices: { start, bank, out },
    bankMove: bank === null ? null : percent(up * normalDayPct), outMove: percent(-down * normalDayPct),
    works, fails, win: works === null ? 'To the close' : signed(works), lose: signed(fails),
    bankName: raiseTo === null ? null : BOMBS.find((b) => b.at === up)?.name,
    zero: on(0), bead: live ? on(x) : null, rising: x >= 0,
    bombs: BOMBS.filter((b) => b.at < up).map((b) => ({ left: on(b.at), lit: !!live && live.hi >= b.at - 1e-9 })),
  };
}
