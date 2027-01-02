// src/flagship/lines.js
//
// WHY A PLAN'S TWO PRICES ARE WHERE THEY ARE. A chart has lines that a price
// turned at before: yesterday's low, the lowest price of the last days, an
// average, an old high. A plan gets out just under one of them, and banks
// before one that is in its way. Where no line fits, its usual distance stands
// (STYLES in rules.js), and the plan can say which line was too close or too
// far.
//
// Everything is measured from the plan's start, in the stock's normal days, so
// the same lines give another answer on a day that opens somewhere else.

import { STYLES } from './rules.js';

/** How far "just under" a line is, and how close above the start a line may be to still count as in the way, in normal days. */
const UNDER = 0.1, IN_THE_WAY = 0.25;
/** A distance to a billionth of a normal day, so one that is right at a limit counts as right at it. */
const exact = (days) => Math.round(days * 1e9) / 1e9;

/**
 * The lines of a chart in the morning, from what readDays found (patterns.js): { id, price, date }, the date of the day
 * that made it, or null for an average. Which side of the price a line is on decides what it is good for. An old high
 * counts once it was broken, and an old low once it was lost and taken back.
 */
export function linesOf(f) {
  const line = (id, { price, date }) => ({ id, price, date }), average = (id, price) => ({ id, price, date: null }), took = f.low1.price < f.floor.price && f.close > f.floor.price;
  return [
    line('low1', f.low1), line('low3', f.low3), line('low5', f.low5), line('low20', f.low), ...(took ? [line('oldLow', f.floor)] : []), ...(f.broke ? [line('oldHigh', f.broke.high)] : []),
    average('average20', f.fast), average('average50', f.slow), line('high20', f.high),
  ];
}
/** The lines that can hold a price up, and those that can hold it back. */
const HOLDS = ['low1', 'low3', 'low5', 'low20', 'oldLow', 'oldHigh', 'average20', 'average50'], BLOCKS = ['high20', 'average20', 'average50'];

/**
 * Where a plan gets out: the line nearest to its usual distance, among those that lie in its range.
 * @returns {{ days: number, why: { is: 'line'|'far'|'close'|'usual', line?: Object } }}
 *   'line' is the one it is just under. 'far' and 'close' name the next line below, which is out of its range, so its usual
 *   distance stands; 'usual' has no line to name.
 */
function outOf({ start, normalDayPct, style, lines }) {
  const { out, from, to } = STYLES[style], day = (start * normalDayPct) / 100;
  const below = lines.filter((l) => HOLDS.includes(l.id) && l.price < start).map((line) => ({ line, days: exact((start - line.price) / day + UNDER) }));
  const fits = below.filter((l) => l.days >= from && l.days <= to).sort((a, b) => Math.abs(a.days - out) - Math.abs(b.days - out))[0];
  if (fits) return { days: fits.days, why: { is: 'line', line: fits.line } };
  // the next line further down says why it does not go there, else the last one that is too close; the usual distance can lie just under a line by itself
  const far = below.filter((l) => l.days > to).sort((a, b) => a.days - b.days)[0], close = below.filter((l) => l.days < from).sort((a, b) => b.days - a.days)[0], next = far ?? close;
  const is = !next ? 'usual' : !far ? 'close' : exact(far.days - UNDER) <= out ? 'line' : 'far';
  return { days: out, why: next ? { is, line: next.line } : { is } };
}

/**
 * Where a plan banks: at its usual bomb, or at the one before it when a line lies between the two.
 * @returns {{ days: number, why: { is: 'before'|'past'|'clear', line?: Object } }} 'past' = it has to get past that line first
 */
function bankOf({ start, normalDayPct, style, lines }) {
  const { bank, near } = STYLES[style], day = (start * normalDayPct) / 100;
  const above = lines.filter((l) => BLOCKS.includes(l.id)).map((line) => ({ line, days: exact((line.price - start) / day) })).filter((l) => l.days >= IN_THE_WAY && l.days < bank).sort((a, b) => a.days - b.days);
  const between = above.find((l) => l.days >= near);
  if (between) return { days: near, why: { is: 'before', line: between.line } };
  return above.length ? { days: bank, why: { is: 'past', line: above[above.length - 1].line } } : { days: bank, why: { is: 'clear' } };
}

/**
 * The two prices a plan leans on, as distances from its start with the reason for each.
 * @param {Object} o
 * @param {number} o.start
 * @param {number} o.normalDayPct
 * @param {'safe'|'balanced'|'bold'} o.style
 * @param {Array|null} [o.lines]  linesOf's answer for the morning; without it the usual distances stand, and no reason is known
 */
export function leansOn({ start, normalDayPct, style, lines }) {
  if (!lines || !(start > 0 && normalDayPct > 0)) return { bank: { days: STYLES[style].bank, why: null }, out: { days: STYLES[style].out, why: null } };
  const o = { start, normalDayPct, style, lines };
  return { bank: bankOf(o), out: outOf(o) };
}
