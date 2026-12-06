// src/components/Research/ChartRead/levelsCard.js
//
// The Chart view's read — THE SETUP'S LEVELS CARD (build prompt of 3 Dec 2026, LV-2, LV-4 – LV-7, LV-9; R7-1, R7-2). One
// pure function turns a read into the strip's last card (and the wide screen's card under the chart): the stop, the
// target, the reward against the risk, from §5's rule (setupLevels.js — nothing here computes a level), and one line from
// today's price so far. Every word is chartReadCopy.js's; every number goes through format.js.
//
//   full          Stop {price} · below ④ · risk {$} · {%};  Target {price} · at ⑤ · reward {$} · {%};
//                 Reward against risk {ratio} (one decimal), and "Below 1:1 at this close." under a printed ratio below 1.0;
//                 LV-5's line where today so far shows
//   noTarget      LV-6: the stop and its risk, "Prior high already reached" — no target, no ratio, no LV-5 line
//   unavailable   LV-7: one line, no number, no line on the chart
//
// THE NUMBERS. §5 rounds only for display: the risk, the reward, their shares of the close and the ratio are §5's own
// full-precision values, each printed once (so the printed risk can be a cent off the printed close minus the printed
// stop — the rule's own number, not a sum of two roundings). "Below 1:1" is read off the ratio AS PRINTED (0.95 prints 1.0
// and is not below it), so the line never disagrees with the number beside it (BUILD_RULES §9).
//
// LV-5. The header's price as the header prints it (the same string today so far uses) against the stop and the target as
// the card prints them, to the cent — "at or below the stop" and "has reached the target" are what the screen's own numbers
// say. Between them the ratio is (Target − price) ÷ (price − Stop) on §5's unrounded levels. It shows only where today so far
// shows (the read's own `today` line exists: TD-1 – TD-3), and it never changes the card's own numbers. Pure: no React, no
// clock.

import { levelsApply, setupLevelsOf } from './setupLevels.js';
import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { dayLabel, decimalString, formatPrice, formatRatio } from './format.js';

const CENT_RE = /^\d+\.\d{2}$/;
/** A printed price ("193.49") in whole cents, or null. */
const centsOf = (s) => (typeof s === 'string' && CENT_RE.test(s) ? Number(s.replace('.', '')) : null);
/** A share of the close, to one decimal: 6.88 of 200.37 → "3.4%". */
const pctOf = (v, close) => `${decimalString((v / close) * 100, 1)}%`;

/** The marks a level cites (LV-4): the stop sits below the touch's low (④), the target at the 20-session high (⑤). */
export const LEVELS_CITES = Object.freeze({ stop: 4, target: 5 });

/**
 * LV-5: today's price so far against the card's printed stop and target — or null (no target, or no printed price).
 * @param {{ stop: number, target: number|null }} lv  setupLevelsOf's levels
 * @param {string} headerPrice  the header's printed digits, without the "$" (priceFormat.js priceText)
 */
export function levelsTodayLine(lv, headerPrice) {
  if (!lv || lv.target === null) return null;
  const p = centsOf(headerPrice);
  const s = centsOf(decimalString(lv.stop, 2));
  const t = centsOf(decimalString(lv.target, 2));
  if (p === null || s === null || t === null || !(p > 0)) return null;
  const L = C.levels;
  const price = `$${headerPrice}`;
  if (p <= s) return L.todayStopped(price);
  if (p >= t) return L.todayReached(price);
  const v = Number(headerPrice);
  return L.fromToday(price, formatRatio((lv.target - v) / (v - lv.stop)));
}

/**
 * NR-1 (build prompt of 5 Dec 2026): the sentences LV-5's line can take as today's price moves this open — at or below the
 * stop (at the stop's printed price), at or above the target (at the target's), and between them at its longest ratio (a
 * cent above the stop) — for the strip's sizers, so a live price crossing the stop or the target never makes the levels
 * card taller than the strip. Each is at the levels' own prices, so none waits for the header's (review RT1-2: a price
 * that comes after the read, or today's session opening, adds the line mid-open). Null where the card can never have the
 * line (no levels, no target). Pure.
 * @param {object} body  the route's answer
 * @returns {string[]|null}
 */
export function levelsTodaySizes(body) {
  const read = body?.read;
  const lv = levelsApply(read) ? setupLevelsOf(read) : null;
  if (!lv || lv.target === null) return null;
  const L = C.levels;
  const stop = decimalString(lv.stop, 2);
  const near = (centsOf(stop) + 1) / 100;
  return [
    L.todayStopped(`$${stop}`),
    L.todayReached(`$${decimalString(lv.target, 2)}`),
    L.fromToday(`$${decimalString(near, 2)}`, formatRatio((lv.target - near) / (near - lv.stop))),
  ];
}

/**
 * The levels card for a read, or null where there is none (LV-2: a valid record with Pullback and Resume among its
 * patterns — the breakout listed first included).
 * @param {object} body  the route's answer
 * @param {object} line  readLineOf's line for it (its marks, and `today` — today so far, where it shows)
 * @param {{ headerPrice?: string|null, agent?: string|null }} ctx  the header's printed digits (the same string readLineOf
 *   was handed); `agent` on a battle mount, the name the action row prints (FA-1: the line under the footer), else null
 * @returns {object|null} { kind: 'levels', key, group, name, tag, title, asOf, foot, state, … , lit, plan }
 */
export function levelsCardOf(body, line, { headerPrice = null, agent = null } = {}) {
  const read = body?.read;
  if (!levelsApply(read) || !line || line.hasChecks !== true) return null;
  const L = C.levels;
  const exist = new Set((line.marks || []).map((m) => m.n));
  const cite = (n) => (exist.has(n) ? n : null);
  const base = {
    kind: 'levels', key: 'levels', group: 'levels', name: L.title, tag: C.tabs.levels,
    title: L.title, asOf: C.asOf(dayLabel(read.session)), foot: L.foot,
  };
  const lv = setupLevelsOf(read);
  if (!lv) return { ...base, state: 'unavailable', line: L.unavailable, lit: [], plan: null };
  // FA-1: under the footer, on a battle mount (LV-7's one line has no footer, so none there).
  const agentLine = typeof agent === 'string' && agent ? L.notAgents(agent) : null;
  const stop = { word: L.stop, price: formatPrice(lv.stop), side: L.below, cite: cite(LEVELS_CITES.stop), cost: L.risk(formatPrice(lv.risk), pctOf(lv.risk, lv.close)) };
  if (lv.target === null) {
    return {
      ...base, state: 'noTarget', stop, target: null, priorHigh: L.priorHigh, ratioWord: null, ratio: null, belowOne: null, today: null, agentLine,
      lit: [LEVELS_CITES.stop].filter((n) => exist.has(n)),
      plan: { stop: lv.stop, target: null, close: lv.close, day: read.session },
    };
  }
  const target = { word: L.target, price: formatPrice(lv.target), side: L.at, cite: cite(LEVELS_CITES.target), cost: L.reward(formatPrice(lv.reward), pctOf(lv.reward, lv.close)) };
  const ratio = formatRatio(lv.ratio);
  return {
    ...base, state: 'full', stop, target, priorHigh: null, ratioWord: L.ratio, ratio,
    belowOne: Number(ratio) < 1 ? L.belowOne : null,
    today: line.today ? levelsTodayLine(lv, headerPrice) : null,
    agentLine,
    lit: [LEVELS_CITES.stop, LEVELS_CITES.target].filter((n) => exist.has(n)),
    plan: { stop: lv.stop, target: lv.target, close: lv.close, day: read.session },
  };
}

/** The strip with the levels card last and its "Levels" tab (ST-2, ST-4). The strip itself is strip.js's, unchanged. */
export function withLevels(strip, card) {
  if (!strip || !card) return strip;
  return {
    cards: [...strip.cards, card],
    tabs: [...strip.tabs, { key: 'levels', label: C.tabs.levels, sub: null, dim: false, index: strip.cards.length }],
  };
}
