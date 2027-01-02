// src/components/CommandCenter/hub/connectionsSlots.js
//
// Connections — WHERE EVERYTHING STANDS, pure: on the map the approved drawing's own places and lines (its `slots` and `line`), in px of the map's box;
// the tab's three forms, by its own width (`formOf`); how the first screen's places stand (`shelfOf`); and whether a step left the player without sight
// of where they are (`isOutOfSight`).
//   - WIDE: the place in the middle, what it needs on the left, who buys it on the right, what goes with it in a row below. With nothing below, the
//     middle and both sides stand 50 px lower, in the middle of the map, whose height stays the same. A long name under the middle stands on two lines,
//     and the lines down begin 18 px lower, under it.
//   - ON A PHONE one group at a time, under the place; the height is the same for all groups of a place, so nothing jumps between them.
//   - A STOP OPEN ON A PHONE: the two pictures side by side with one line.
// A LINE is straight down from `from` to `turn`, where it has one, and then one curve to `to`. `pathOf` writes it for the drawing, and `pointsOn` gives
// the places a light goes through, as far from each other as they can be, so it runs at one speed.
// Reads only its arguments. A group holds at most four rows, as the data file says.

import { GROUPS } from './connectionsModel';

/** The box's own width where it stands beside the map. */
export const BOX_WIDTH = 296;
const EDGES = 2;

/**
 * The box beside the map from 900 px, under it from 620 px, and under 620 px a phone's, with one group at a time. `map` is the width the map has inside
 * the frame's two edges.
 */
export function formOf(width) {
  const [isBeside, isPhone] = [width >= 900, width < 620];
  return { isBeside, isPhone, map: width - EDGES - (isBeside ? BOX_WIDTH : 0) };
}

/**
 * How a group of the first screen stands, by the tab's own width and by how many places it shows: how many in a row, and how large a picture and its
 * name are. One row on a wide tab. Five or six are two rows of three under 900 px. A phone has rows of two, and the narrowest a smaller name.
 */
export function shelfOf(width, count) {
  const { isBeside, isPhone } = formOf(width);
  if (isPhone) return { inARow: 2, picture: 94, name: width < 352 ? 13 : 14 };
  return isBeside ? { inARow: count, picture: 136, name: 15.5 } : { inARow: count > 4 ? 3 : count, picture: 120, name: 14.5 };
}

/**
 * After a step: is the walk over the map, or any of the box's heading, out of the player's sight? All are px down the window: `sight` is what shows of
 * it, `way` the walk's upper edge and `heading` the heading's lower one. The heading never stands over the walk.
 */
export const isOutOfSight = (sight, way, heading) => way < sight.top - 1 || heading > sight.bottom + 1;

/** The map's height: wide; on a phone with a group of more than two, and without one; and with a stop open there. */
export const MAP_HEIGHTS = /* @__PURE__ */ Object.freeze({ wide: 512, tall: 432, short: 336, pair: 172 });

export function mapHeightOf(rows, isPhone) {
  if (!isPhone) return MAP_HEIGHTS.wide;
  const most = Math.max(...GROUPS.map((group) => rows.filter((row) => row.group === group).length));
  return most > 2 ? MAP_HEIGHTS.tall : MAP_HEIGHTS.short;
}

const isBelow = (row) => row.group === 'goesWith';

/** A name under the middle of a wide map with more letters than this stands on two lines. */
const ONE_LINE = 16;
/** How far under the middle of the picture the lines down begin: under a name on one line, and under one on two. */
const UNDER_THE_NAME = /* @__PURE__ */ Object.freeze({ one: 100, two: 118 });

/** How far down each stop of a side stands, by how many there are. */
const SIDE_ROWS = /* @__PURE__ */ Object.freeze({ 1: [184], 2: [128, 240], 3: [100, 184, 268], 4: [84, 154, 224, 294] });
const LOWER = 50;

function wideSlots(width, rows, name) {
  const cx = width / 2;
  const isLong = name.length > ONE_LINE;
  const down = rows.some(isBelow) ? 0 : LOWER;
  const x = Math.max(169, cx - 214);
  const at = {};
  for (const group of GROUPS) {
    const list = rows.filter((row) => row.group === group);
    list.forEach((row, i) => {
      at[row.to] = isBelow(row)
        ? [cx + (i - (list.length - 1) / 2) * Math.min(152, width / list.length), 396]
        : [group === 'needs' ? x : width - x, SIDE_ROWS[list.length][i] + down];
    });
  }
  return { cx, cy: 184 + down, R: 66, r: 33, isLow: down > 0, isLong, under: isLong ? UNDER_THE_NAME.two : UNDER_THE_NAME.one, at };
}

/** A phone's stops, by how many there are: a share of the width, and px down. */
const PHONE_ROWS = /* @__PURE__ */ Object.freeze({
  1: [[0.5, 235]],
  2: [[0.26, 235], [0.74, 235]],
  3: [[0.24, 205], [0.76, 205], [0.5, 336]],
  4: [[0.26, 205], [0.74, 205], [0.26, 338], [0.74, 338]],
});

function phoneSlots(width, rows) {
  const at = {};
  rows.forEach((row, i) => {
    const [share, y] = PHONE_ROWS[rows.length][i];
    at[row.to] = [width * share, y];
  });
  return { cx: width / 2, cy: 66, R: 50, r: 37, isLow: false, isLong: false, under: 86, at };
}

/**
 * `{ cx, cy, R, r, isLow, isLong, under, at }`: the middle and its radius, a stop's radius, whether the map is the low one, whether the name under the
 * middle stands on two lines, how far under the middle the lines down begin, and each stop's middle by its place. `rows` are those drawn: all of them,
 * or a phone's one group; `name` is the one under the middle.
 */
export const slotsOf = ({ width, rows, isPhone, name = '' }) => (isPhone ? phoneSlots(width, rows) : wideSlots(width, rows, name));

/** The line between the place in the middle and one of its stops. */
export function lineOf(row, slots, isPhone) {
  const [x, y] = slots.at[row.to];
  const { cx, cy, R, r } = slots;
  if (isPhone || isBelow(row)) {
    const from = [cx, cy + slots.under];
    const top = y - r;
    // A phone's rows of two over two: down the middle, and off to the side at the stop's own height.
    if (isPhone && y !== 235 && x !== cx) return { from, turn: [cx, Math.max(from[1], y - 46)], bend: [[cx, y - 12], [cx, y]], to: [x + (x < cx ? r : -r), y] };
    return { from, turn: null, bend: [[cx, from[1] + 34], [x, top - (top - from[1]) * 0.6]], to: [x, top] };
  }
  const edgeY = cy + (y - cy) * 0.36;
  const across = Math.sqrt(R * R - (edgeY - cy) ** 2);
  return row.group === 'needs'
    ? { from: [x + r, y], turn: null, bend: [[x + r + 34, y], [cx - across - 34, edgeY]], to: [cx - across, edgeY] }
    : { from: [cx + across, edgeY], turn: null, bend: [[cx + across + 34, edgeY], [x - r - 34, y]], to: [x - r, y] };
}

/** A stop open on a phone: the place on the left, the stop on the right, and the line between them, which runs to the one that buys. */
export function pairOf({ width, row }) {
  const [R, y] = [48, 66];
  const [left, right] = [width * 0.24, width * 0.76];
  const ends = [[left + R, y], [right - R, y]];
  const [from, to] = row.group === 'needs' ? [ends[1], ends[0]] : ends;
  return { cx: left, cy: y, R, r: R, isLow: false, isLong: false, at: { [row.to]: [right, y] }, line: { from, turn: null, bend: [from, to], to } };
}

const short = (n) => Math.round(n * 100) / 100;
const pen = (points) => points.map((point) => point.map(short).join(' ')).join(' ');

/** A line, as an SVG path. */
export const pathOf = ({ from, turn, bend, to }) => `M${pen([from])}${turn ? `L${pen([turn])}` : ''}C${pen([...bend, to])}`;

const STEPS = 48;
const LIGHTS = 12;

/** Thirteen places on a line, at equal distances along it, from its first to its last. */
export function pointsOn({ from, turn, bend: [b, c], to }) {
  const start = turn ?? from;
  const curve = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const u = 1 - t;
    return [0, 1].map((k) => u ** 3 * start[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * to[k]);
  });
  const all = turn ? [from, ...curve] : curve;
  const far = [0];
  for (let i = 1; i < all.length; i += 1) far.push(far[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const length = far.at(-1);
  return Array.from({ length: LIGHTS + 1 }, (_, n) => {
    const want = (length * n) / LIGHTS;
    const i = Math.max(1, far.findIndex((d) => d >= want - 1e-9));
    const share = far[i] === far[i - 1] ? 0 : (want - far[i - 1]) / (far[i] - far[i - 1]);
    return [0, 1].map((k) => short(all[i - 1][k] + (all[i][k] - all[i - 1][k]) * Math.min(1, Math.max(0, share))));
  });
}
