// src/components/CommandCenter/hub/replayDrawings.js
//
// Monitoring in tabs, the replay — WHERE EACH THING STANDS ON ITS ONE CHART, AND BESIDE IT. Given what the replay holds (hub/replayModel.js) and
// the width its row has, this file gives places. It decides no fact, and no number it works out is ever read by a player.
//   - The chart is a field of a thousand by a thousand that is stretched to the room it gets, in every view the same one: a candle keeps its place
//     among the others as the views change. Its scale is set once, from everything that will stand on it.
//   - The words over it are kept apart in pixels, for the least height the chart can have (REPLAY_LEAST). With more room they only come further apart.
//   - Beside the third view the levels stand as a ladder: each as near to its own height on the chart as its neighbours let it be.
// Pure: no React, clock, storage or read.

import { MONITOR_COPY as M } from './monitorCopy';
import { widthOf } from './monitorDrawings';
import { levelNameOf, VIEW } from './replayModel';

const clamp = (v, least, most) => Math.max(least, Math.min(v, most));
const round = (v) => Math.round(v * 100) / 100;
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);

/** The chart's own field. */
export const FIELD = /* @__PURE__ */ Object.freeze({ width: 1000, height: 1000 });
const ALL = 1000;

/** The least height of the chart with what stands under it, in pixels, in every view and on every form. */
export const REPLAY_LEAST = 212;
/** What stands beside the chart on a wide row, with the air between them; and under it on a phone: the steps, or the table of two nights, whose heads take a second line on the narrowest. */
const BESIDE = 322;
const underOf = (view, { isNarrow }) => (view === VIEW.THEN ? 52 : isNarrow ? 90 : 80);

/** How many days are on the chart up to the follow, with its own. */
const BEFORE = { phone: 30, wide: 46 };

/** A word over the chart: the size of its letters, and what it takes with the air on its two sides. */
export const wordSizeOf = (form) => (form.isPhone ? 11.5 : 12);
const wide = (text, form) => widthOf(text, wordSizeOf(form)) + 8;
/** The mark of one of tonight's averages at the right edge, with the air before its name. */
const MARK = 15;

/** The part of the chart that the longest word at its right edge takes in the second view: the days end before it. */
function edgeOf(model, form) {
  const { target, stop } = levelsOn(model, { view: VIEW.NOW });
  const words = [target && M.replay.target(target.text), stop && M.replay.stop(stop.text)].filter(Boolean).map((text) => wide(text, form));
  return Math.max(wide(M.replay.short.average(20), form) + MARK, ...words) / roomOf(model, form, VIEW.NOW).width;
}

/** The chart's places, or null when there is no day to draw. */
export function replayPlacesOf(model, form) {
  const { isPhone } = form;
  const { days, follow } = model;
  if (days.length === 0) return null;
  const from = Math.max(0, follow + 1 - (isPhone ? BEFORE.phone : BEFORE.wide));
  const own = days.slice(from);
  const pre = follow + 1 - from;
  // Room for a week of days that are not there yet, and for the words at the right edge.
  const slots = Math.max(pre + Math.max(own.length - pre, isPhone ? 6 : 10) + (isPhone ? 7.4 : 6), own.length / (1 - edgeOf(model, form)));
  // Whatever is drawn in one of the views is inside: the candles, the two averages' lines, that night's two levels and tonight's numbers.
  const { stop, target } = model.picture?.levels ?? {};
  const { now } = model;
  const levels = [stop, target, now.stop, now.target, now.close, now.sma20, now.sma50, ...model.levels];
  const lines = model.averages.slice(from).flatMap((day) => [day.sma20, day.sma50]);
  const values = [...own.flatMap((day) => [day.high, day.low]), ...lines, ...levels.map((one) => one?.value)].filter(isNumber);
  const [high, low] = [Math.max(...values), Math.min(...values)];
  const [range, over, under] = [high - low || 1, isPhone ? 0.23 : 0.17, isPhone ? 0.13 : 0.06];
  const x = (at) => round(((at - from + 0.5) / slots) * ALL);
  const y = (v) => round(((high + range * over - v) / (range * (1 + over + under))) * ALL);
  const candles = own.map((day, i) => {
    const [upper, lower] = [y(Math.max(day.open, day.close)), y(Math.min(day.open, day.close))];
    return { x: x(from + i), high: y(day.high), low: y(day.low), top: upper, tall: Math.max(3, round(lower - upper)), tone: day.close >= day.open ? 'pos' : 'neg', volume: { top: ALL, tall: 0 } };
  });
  const body = round((0.62 / slots) * ALL);
  const averages = (key) => model.averages.slice(from).map((day, i) => (isNumber(day[key]) ? [x(from + i), y(day[key])] : null));
  return {
    from, x, y, follow: x(follow), last: x(days.length - 1),
    before: { body, candles: candles.slice(0, pre) }, since: { body, candles: candles.slice(pre) },
    fast: averages('sma20'), slow: averages('sma50'),
  };
}

/** The stop and the target that are on the chart: that night's from the step that sets them, and tonight's in the other two views. */
export function levelsOn(model, { view, step }) {
  const set = (level) => (isNumber(level?.value) ? level : null);
  if (view !== VIEW.THEN) return { target: set(model.now.target), stop: set(model.now.stop) };
  const isSet = step >= model.steps.length - 1 && model.steps.at(-1)?.holds === true;
  return { target: isSet ? set(model.picture.levels.target) : null, stop: isSet ? set(model.picture.levels.stop) : null };
}

/**
 * Rows of one column, `gap` apart at the least and each as near to where it wants to be as that allows: rows that would touch share the way they
 * give. `wants` run from the top down.
 */
function apart(wants, gap, least, most) {
  const blocks = [];
  wants.forEach((want, i) => {
    blocks.push({ sum: want - i * gap, count: 1 });
    while (blocks.length > 1 && blocks.at(-2).sum / blocks.at(-2).count > blocks.at(-1).sum / blocks.at(-1).count) {
      const { sum, count } = blocks.pop();
      blocks.at(-1).sum += sum;
      blocks.at(-1).count += count;
    }
  });
  const foot = Math.max(least, most - (wants.length - 1) * gap);
  return blocks.flatMap(({ sum, count }) => Array.from({ length: count }, () => sum / count)).map((v, i) => clamp(v, least, foot) + i * gap);
}

// ── the ladder of the third view ────────────────────────────────────────────

/** From the chart's right edge to a chip: a wire goes over it. */
const WIRE = { phone: 14, wide: 26 };

/**
 * The third view's levels with tonight's price among them, the highest first, and the report at the foot: `at` is a chip's middle and `y` its own
 * height on the chart, both in parts of a hundred of the height the two share.
 */
export function ladderOf(model, places, form) {
  const { isPhone, isNarrow } = form;
  // Without a chart it has the whole width, and the names stand in full.
  const isShort = isPhone && places !== null;
  const own = model.levels.filter((level) => level.value !== null).map((level) => ({ code: level.code, name: levelNameOf(level.code, model.stock, isShort), text: level.text, value: level.value, level }));
  const rows = [...own, ...(isNumber(model.now.close.value) ? [{ code: 'now', name: M.replay.now, text: model.now.close.text, value: model.now.close.value, level: null }] : [])].sort((a, b) => b.value - a.value);
  const last = model.levels.find((level) => level.code === 'report') ?? null;
  const report = last && { code: 'report', name: levelNameOf('report', model.stock, isShort), text: last.text, level: last };
  const chip = isPhone ? (rows.length > 4 ? 28 : 34) : 31;
  const gap = chip + 4;
  const part = (px) => (px / REPLAY_LEAST) * 100;
  const wants = rows.map((row) => (places ? places.y(row.value) / 10 : 50));
  const at = apart(wants, part(gap), part(chip / 2 + 1), part(REPLAY_LEAST - chip / 2 - 1 - (report ? gap : 0)));
  // On a phone the chips take what their longest name and price need, and the chart has the rest.
  const wire = places === null ? 0 : isPhone ? WIRE.phone : WIRE.wide;
  const longest = Math.max(0, ...[...rows, report].filter(Boolean).map((row) => widthOf(row.name, 12) + widthOf(row.text, 12)));
  const width = isPhone ? Math.max(isNarrow ? 128 : 140, Math.ceil(wire + 44 + longest)) : 286;
  return { width, wire, chip, rows: rows.map((row, i) => ({ ...row, y: round(wants[i]), at: round(at[i]) })), report };
}

/** What the chart has in a view: its own width, and its height at the least. A replay without a first night has nothing beside the days since. */
export function roomOf(model, form, view, ladder) {
  const { picture: width, isPhone } = form;
  if (view === VIEW.NEXT) return { width: width - ladder.width, height: REPLAY_LEAST };
  if (!model.hasThen) return { width, height: REPLAY_LEAST };
  return isPhone ? { width, height: REPLAY_LEAST - underOf(view, form) } : { width: width - BESIDE, height: REPLAY_LEAST };
}

// ── the words over the chart ────────────────────────────────────────────────

/** A line of words over the chart. */
const LINE = 15;

/** The two lines of the averages have their names at the top left: in full where a wide row has the room. On a phone's third view there is none. */
export function namesOn(model, form, view) {
  if (!model.hasThen || (form.isPhone && view === VIEW.NEXT)) return null;
  const isShort = form.width < 924;
  const names = [20, 50].map((days) => levelNameOf(`sma${days}`, model.stock, isShort));
  return { names, width: names.reduce((sum, name) => sum + widthOf(name, wordSizeOf(form)) + (form.isPhone ? 15 : 22), form.isPhone ? 8 : 14) };
}

/** From the follow's line to its word. */
const AIR = 7;
/**
 * The follow's word beside its line: before the line at the top, or at the foot of it where the averages' names leave no room; and after it where
 * that side has more room. A chart too narrow for either has it over its own line, as little as it can. `right` is where it ends and `left` where it
 * begins, in the chart's own field; the day goes with it where it fits.
 */
export function followWordOf(model, places, form, view, room) {
  const field = (px) => round((px / room.width) * ALL);
  const line = (places.follow / ALL) * room.width;
  const { word, day } = model.start;
  const own = wide(word, form);
  const [before, after] = [line - AIR - own, room.width - line - AIR - own];
  if (before < 0 && after > before) return { word, day: null, isLow: false, left: field(Math.min(line + AIR, room.width - own)), right: null };
  const names = namesOn(model, form, view)?.width ?? 0;
  const free = line - AIR - names - 8;
  const full = day === null ? null : own + widthOf(day, wordSizeOf(form)) + 6;
  return { word, day: full !== null && !form.isPhone && free >= full ? day : null, isLow: names > 0 && free < own, left: null, right: field(Math.max(line - AIR, own)) };
}

/**
 * The words at the chart's right edge, kept apart: the target over its line and the stop under it, or on their other side once the price has
 * passed them; and in the second view tonight's price and its two averages. The third view has its ladder instead.
 * @returns {Array<{ id, text, x, y, by, tone }>}  `x` is where a word ends (or begins, for tonight's price), `by` how far it is moved from `y`
 */
export function edgeWordsOf(model, places, { view, step }, room) {
  if (view === VIEW.NEXT) return [];
  const isNow = view === VIEW.NOW;
  const { target, stop } = levelsOn(model, { view, step });
  const passed = (code) => isNow && model.levels.some((level) => level.code === code && level.isPassed);
  const field = (px) => (px / room.width) * ALL;
  const [close, fast, slow] = ['close', 'sma20', 'sma50'].map((key) => (isNow && isNumber(model.now[key].value) ? model.now[key].value : null));
  const words = [
    target && { id: 'target', text: M.replay.target(target.text), x: ALL, value: target.value, off: passed('target') ? 10 : -10, tone: 'pos' },
    stop && { id: 'stop', text: M.replay.stop(stop.text), x: ALL, value: stop.value, off: passed('stop') ? -10 : 10, tone: 'neg' },
    close !== null && { id: 'now', text: M.replay.now, x: round(places.last + field(13)), value: close, off: 0, tone: 'ink' },
    fast !== null && { id: 'sma20', text: M.replay.short.average(20), x: round(ALL - field(MARK)), value: fast, off: 0, tone: 'gold' },
    slow !== null && { id: 'sma50', text: M.replay.short.average(50), x: round(ALL - field(MARK)), value: slow, off: 0, tone: 'ink2' },
  ].filter(Boolean).map((one) => ({ ...one, y: places.y(one.value) }));
  const tall = (one) => (one.y / ALL) * room.height;
  // By their own heights, not by where they would like to stand: only so do they come further apart in a taller chart.
  const sorted = [...words].sort((a, b) => a.y - b.y);
  const at = apart(sorted.map((one) => tall(one) + one.off), LINE + 1, LINE / 2, room.height - LINE / 2);
  return sorted.map(({ id, text, x, y, tone }, i) => ({ id, text, x, y, tone, by: round(at[i] - (y / ALL) * room.height) }));
}
