// src/components/CommandCenter/hub/monitorDrawings.js
//
// Monitoring in tabs — WHERE EACH THING STANDS IN A PICTURE. Given what a slide says (hub/monitorModel.js) and the width its row has, this file
// gives places, in pixels of a box of that width and a set height. The parts stretch the box's lines to the height that is left and stand every
// word and dot over them, so a letter is never stretched and a line of text can take room from the picture above it.
//   - It counts days and pixels. It decides no fact and writes no word; the one number it works out that a player reads is the even step of the
//     scale beside the price lines.
//   - Three forms, by the width of the open row itself (the go of Dec 27, 2026, ruling 4): wide from 760 px, with a smaller agent under 924, and a
//     phone's under 760.
// Pure: no React, clock, storage or read.

import { IDEA_PICTURES } from '../../../data/ideaPictures';
import { calendarDaysBetween, weekdaysBetween } from './activityDates';

const clamp = (v, least, most) => Math.max(least, Math.min(v, most));
const round = (v) => Math.round(v * 100) / 100;
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);

// ── the forms ───────────────────────────────────────────────────────────────

const WIDE_FROM = 760;
const LARGE_FROM = 924;
/** The two narrowest phones, 320 and 360 px, give a row 292 and 332. */
const NARROW_UNDER = 346;

/** The form a row of `width` pixels is drawn in. Before it was measured: a phone's, which fits anywhere. */
export function formOf(width) {
  const across = width ?? NARROW_UNDER;
  const isPhone = across < WIDE_FROM;
  const isNarrow = across < NARROW_UNDER;
  const [large, small, least] = [190, 134, 112];
  return {
    width: across, isPhone, isNarrow, agent: isNarrow ? least : across < LARGE_FROM ? small : large,
    // What a slide gives its picture across: the row, less its two borders and the slide's own two sides.
    picture: across - 2 - 2 * (isPhone ? 14 : 24),
  };
}

/**
 * About how wide a semi-bold text is, for choosing between two that both fit somewhere. By the letters it has, never measured, and as wide as in
 * the widest font a player can have: Inter, which the app names first, has wider digits and a wider hyphen than a computer's own.
 */
export function widthOf(text, size) {
  const letter = (one) => (/[iljtfrI.,:;'!|() ]/.test(one) ? 0.33 : /[mwMW@%]/.test(one) ? 0.9 : /[A-Z&]/.test(one) ? 0.68 : /[0-9$]/.test(one) ? 0.65 : one === '-' ? 0.6 : 0.58);
  return [...text].reduce((sum, one) => sum + letter(one), 0) * size;
}

// ── the calendar ────────────────────────────────────────────────────────────

/** From this width of the row a day's word stands in its box, and the box beside the month gives it the room (the design's change 4 of Dec 27, 2026). */
const WORDS_FROM = 880;
/** How wide a weekend's day is beside a weekday. */
const WEEKEND = 0.62;

/** The month and the box with the chosen day: the box's width beside it (null on a phone, where it stands under it), the gaps, and the room a word has in a day. */
export function monthPlacesOf({ width, isPhone, picture }) {
  if (isPhone) return { box: null, beside: 8, gap: 3, room: null, marks: (picture - 6 * 3) / 7 - 2 };
  const [box, beside, gap] = width < WORDS_FROM ? [312, 18, 4] : [262, 14, 4];
  const day = (picture - box - beside - 6 * gap) / (5 + 2 * WEEKEND);
  return { box, beside, gap, room: width < WORDS_FROM ? null : { week: day - 10, weekend: day * WEEKEND - 10 } };
}

/** What a day's box says of the one thing on it: its word, on two lines where it has to be, or a company's name on one, or its symbol; null where none has room. */
export function dayWordOf({ word, short }, room) {
  const fits = (text) => widthOf(text, 11.5) <= room;
  if (short !== null) return [word, short].find(fits) ?? null;
  return word.split(' ').every(fits) ? word : null;
}

// ── the words around the agent ──────────────────────────────────────────────

/** On a wide row: how far across the box each place is, and how far down; and the places that so many words take. */
const SPOTS = [[0.15, 28], [0.84, 28], [0.21, 70], [0.8, 70], [0.14, 113], [0.85, 113]];
const SPOTS_FOR = { 6: [0, 1, 2, 3, 4, 5], 5: [0, 1, 2, 3, 5], 4: [0, 1, 4, 5] };
/** On a phone: the edge each word hangs from and its line, with an open part first and without one. */
const SIDES_WITH_OPEN = { 6: ['l0', 'r0', 'l2', 'r1', 'l1', 'r2'], 5: ['l0', 'r0', 'l2', 'r1', 'r2'], 4: ['l0', 'r0', 'l2', 'r2'] };
const SIDES = { 5: ['r0', 'l0', 'r1', 'l2', 'r2'], 4: ['r0', 'l0', 'l2', 'r2'] };
const LINES = [17, 74, 131];

/** A cubic from the word to the agent, as a path and as the points a light runs through. */
function threadOf([ax, ay], [bx, by], [cx, cy], [dx, dy]) {
  const at = (t) => [0, 1].map((k) => round((1 - t) ** 3 * [ax, ay][k] + 3 * (1 - t) ** 2 * t * [bx, by][k] + 3 * (1 - t) * t ** 2 * [cx, cy][k] + t ** 3 * [dx, dy][k]));
  return { path: `M${round(ax)} ${ay}C${round(bx)} ${by} ${round(cx)} ${cy} ${round(dx)} ${dy}`, points: Array.from({ length: 9 }, (_, i) => at(i / 8)) };
}

/**
 * Where the words stand. A word hangs from its own side and stops short of the agent's ring; one whose company's name has no room there takes the
 * symbol instead.
 * @param {Array} words  mindOf(...)'s
 * @returns {{ width, height, middle: [x, y], ring, words: Array<{ id, text, side, edge, y, most, path, points, angle }> }}
 */
export function mindPlacesOf(words, form) {
  const { isPhone, isNarrow, agent } = form;
  // On a wide row the words have 62 parts of a hundred of what is left of the band's own margin.
  const width = Math.round(isPhone ? form.width - 2 : (form.width - 26) * 0.62);
  const middle = [width / 2, isPhone ? 74 : 76];
  const ring = agent * 0.34;
  const isOpen = words[0]?.id === 'open';
  const count = Math.max(4, words.length);
  const [size, around] = isPhone ? [isNarrow ? 11.5 : 12, isNarrow ? 28 : 33] : [12.5, 38];
  const placed = words.map((word, i) => {
    const spot = isPhone ? (isOpen ? SIDES_WITH_OPEN : SIDES)[count][i] : SPOTS[SPOTS_FOR[count][i]];
    const side = isPhone ? (spot[0] === 'l' ? 'left' : 'right') : spot[0] < 0.5 ? 'left' : 'right';
    const y = isPhone ? LINES[Number(spot[1])] : spot[1];
    // How near its own edge it may come: on a wide row the left one is the head's, which has a margin of its own, and the right one the row's.
    const hangs = isPhone ? (isNarrow ? 7 : 10) : side === 'left' ? 2 : 12;
    // How far the ring reaches to the side at this height.
    const off = Math.abs(y - middle[1]);
    const chord = off < ring ? Math.sqrt(ring ** 2 - off ** 2) : 0;
    const limit = width / 2 - Math.max(chord + 6, isPhone ? 16 : 6);
    const most = limit - hangs;
    const wide = (text) => widthOf(text, size) + around;
    const text = word.short !== null && wide(word.word) > most ? word.short : word.word;
    const own = Math.min(wide(text), most);
    // On a wide row a word stands around its own place, and moves in when it would reach over the edge or into the ring.
    const from = isPhone ? hangs : clamp((side === 'left' ? spot[0] : 1 - spot[0]) * width - own / 2, hangs, limit - own);
    const starts = isPhone ? 0.14 * width : from + own / 2;
    const [a, b, c] = [starts, starts + 0.16 * width, 0.38 * width].map((v) => (side === 'left' ? v : width - v));
    // Which way the word lies from the agent, in degrees that never jump: every turn between two words goes over the top.
    const turn = Math.round((Math.atan2(y - middle[1], a - middle[0]) * 180) / Math.PI);
    const angle = turn > 90 ? turn - 360 : turn;
    return { id: word.id, text, side, edge: round(from), y, most: round(most), angle, ...threadOf([a, y], [b, y], [c, middle[1]], middle) };
  });
  // On a wide row what a word says stands under the ring, never on it.
  return { width, height: isPhone ? 148 : Math.max(132, Math.ceil(middle[1] + ring + 2)), middle, ring: round(ring), words: placed };
}

/** The tour of the words, once: each has the caption this long, and the first has it again at the end. */
const WORD_MS = 3400;
export const tourOf = (count) => (count > 1 ? { count, end: count * WORD_MS } : null);
export const tourFrameAt = (tour, t) => ({ lit: t >= tour.end ? 0 : Math.floor(t / WORD_MS), ended: t >= tour.end });
export const tourMomentOf = (_tour, at) => at * WORD_MS;

// ── the last check's small pictures ─────────────────────────────────────────

/** The health's gauge: its three stretches, and where the hand points for each state. A box of 120 by 78. */
export const GAUGE = /* @__PURE__ */ Object.freeze({
  arcs: /* @__PURE__ */ Object.freeze(['M14.06 63.7A46 46 0 0 1 35.04 27.36', 'M39.02 25.06A46 46 0 0 1 80.98 25.06', 'M84.96 27.36A46 46 0 0 1 105.94 63.7']),
  hands: /* @__PURE__ */ Object.freeze({ holding: [33, 48], strained: [60, 32], broken: [87, 48] }),
});

// ── what proves it wrong ────────────────────────────────────────────────────

/**
 * The line from the follow to the day that answers it. Its end is the test's own day, the next report, or the day the plan ended; a day that has
 * passed stands on the line with today at the end; and with no day to go to, today stands half way and the line goes on open.
 * @returns {object|null}  null when no day is known at all
 */
export function wrongPlacesOf({ start, today, end, closed, count }, { picture: width, isPhone }) {
  if (start === null && end === null) return null;
  const height = isPhone ? 224 : 246;
  const y = height / 2 + 2;
  const [left, right] = isPhone ? [16, width - 20] : [32, width - 36];
  const from = start ?? today;
  const isOver = end?.kind === 'ended';
  const to = end === null ? null : isOver || end.day > today ? end.day : today;
  const reach = to === null ? (left + right) / 2 : right;
  const span = calendarDaysBetween(from, to ?? today);
  const x = (day) => round(span > 0 ? left + (clamp(calendarDaysBetween(from, day), 0, span) / span) * (reach - left) : left);
  const days = weekdaysBetween(from, to ?? today).filter((day) => !closed.includes(day) && day !== end?.day);
  const dots = (list) => list.map((day) => `M${x(day)} ${y}h.01`).join('');
  const now = isOver ? null : x(today);
  const [half, edge] = isPhone ? [78, 18] : [112, 20];
  return {
    width, height, y, open: to === null ? [now, width] : null,
    past: dots(days.filter((day) => isOver || day <= today)), ahead: dots(days.filter((day) => !isOver && day > today)),
    line: [left, isOver ? right : now],
    start: start === null ? null : { x: left },
    end: end === null ? null : { x: x(end.day), isLast: end.day === to },
    // A follow or an answer that is today's own day carries its own name.
    today: isOver || today === start || today === end?.day ? null : { x: now, label: clamp(now, edge, width - edge) },
    count: count === null ? null : { x: round(clamp((now + x(end.day)) / 2, half, width - half)) },
  };
}

// ── the price since the follow ──────────────────────────────────────────────

/** The even steps a scale may have, in tenths of a percent. */
const STEPS = [5, 10, 20, 50, 100, 200, 500, 1000];
/** From a day's name at an end to one in the middle: a whole name, half of one, and air. */
const DAY_ROOM = 66;

/** The two lines, their scale, their names and the checks' marks; and which day stands under a place across. */
export function pricePlacesOf({ series, stock, symbol, fund, fundName, checks }, { picture: width, isPhone }) {
  const height = isPhone ? 224 : 246;
  const [left, beside, size] = isPhone ? [44, 64, 12.5] : [52, 120, 14];
  const [top, foot] = [16, height - 26];
  const values = series.flatMap((day) => [day.stock, day.fund]).filter(isNumber);
  const [high, low] = [Math.max(0, ...values) + 6, Math.min(0, ...values) - 6];
  const step = STEPS.find((one) => (high - low) / one <= 6) ?? STEPS.at(-1);
  const last = series.length - 1;
  const right = width - beside;
  const x = (i) => round(last > 0 ? left + (i / last) * (right - left) : left);
  const y = (v) => round(top + ((high - v) / (high - low)) * (foot - top));
  const scale = [];
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) scale.push({ y: y(v), isZero: v === 0, text: v === 0 ? '0' : `${v > 0 ? '+' : '-'}${Math.abs(v) / 10}%` });
  // A day without a number leaves a gap in its line.
  const pathOf = (key) => series.reduce(({ path, pen }, day, i) => (isNumber(day[key]) ? { path: `${path}${pen}${x(i)} ${y(day[key])}`, pen: 'L' } : { path, pen: 'M' }), { path: '', pen: 'M' }).path;
  const ends = (key) => series.findLast((day) => isNumber(day[key]))?.[key] ?? null;
  const [own, other] = [ends('stock'), fund === null ? null : ends('fund')].map((v) => (v === null ? null : y(v)));
  // Two names that would touch stand one line apart around their middle.
  const [line, isNear] = [18, own !== null && other !== null && Math.abs(own - other) < 18];
  const over = isNear ? (own <= other ? -1 : 1) * (line / 2) : 0;
  const nameAt = (at, by) => (isNear ? clamp((own + other) / 2, top + line / 2, foot - line / 2) + by : at);
  // A day with no neighbour in its line draws no line, so it gets a dot: the first close alone, or one between two days without a number.
  const lone = (key) => series.flatMap((day, i) => (isNumber(day[key]) && !isNumber(series[i - 1]?.[key]) && !isNumber(series[i + 1]?.[key]) ? [{ x: x(i), y: y(day[key]) }] : []));
  const marks = checks.map((day) => series.findIndex((one) => one.day === day)).filter((at) => at >= 0 && isNumber(series[at].stock)).map((at) => ({ at, x: x(at), y: y(series[at].stock) }));
  // The first day, the last, and one between them where its name has room beside both.
  const between = Math.floor(series.length / 2);
  const hasRoom = last > 1 && Math.min(x(between) - x(0), x(last) - x(between)) >= DAY_ROOM;
  const anchors = [[0, 'start'], ...(hasRoom ? [[between, 'middle']] : []), ...(last > 0 ? [[last, 'end']] : [])];
  return {
    width, height, top, foot, left, right, scale,
    stock: pathOf('stock'), fund: fund === null ? null : pathOf('fund'), dots: { stock: lone('stock'), fund: fund === null ? [] : lone('fund') },
    names: [
      own === null ? null : { id: 'stock', text: widthOf(stock, size) <= beside - 11 ? stock : symbol, y: nameAt(own, over) },
      other === null ? null : { id: 'fund', text: isPhone ? fund : fundName, y: nameAt(other, -over) },
    ].filter(Boolean),
    days: anchors.map(([at, anchor]) => ({ at, x: x(at), anchor })),
    marks,
    /** The chosen day's place: its line, and its dot when the stock has a number for it. */
    placeOf: (at) => ({ x: x(at), y: isNumber(series[at].stock) ? y(series[at].stock) : null }),
    /** The day nearest to a place, `part` of the way across the box. */
    dayAt: (part) => clamp(Math.round(((part * width - left) / Math.max(1, right - left)) * last), 0, last),
    /** The day of the check whose mark is nearest to a place on the chart as it stands on the screen, `wide` by `high` px: on a phone it is higher there than it is drawn. */
    checkAt: ({ across, down, wide, high }) => {
      const farOf = (mark) => Math.hypot((mark.x / width) * wide - across, (mark.y / height) * high - down);
      return marks.reduce((near, mark) => (farOf(mark) < farOf(near) ? mark : near)).at;
    },
  };
}

// ── what has built up ───────────────────────────────────────────────────────

/** A mark's own room across: a finger's. */
const MARK_ROOM = 44;

/**
 * The three levels, the line at the plan's own, and a mark for the follow and each check. Where they do not all fit, the follow and the newest
 * stand: a phone has room for about six.
 */
export function builtPlacesOf({ level, marks }, { picture: width, isPhone }) {
  const height = isPhone ? 224 : 246;
  const levels = [['thin', height - (isPhone ? 48 : 52)], ['supported', height / 2 + (isPhone ? 2 : -1)], ['well', isPhone ? 50 : 46]].map(([id, y]) => ({ id, y }));
  const y = levels.find((one) => one.id === level)?.y ?? null;
  if (y === null) return null;
  const isFew = marks.length < 3;
  const [first, last] = isPhone ? [isFew ? 40 : 30, width - 26] : [isFew ? 180 : 150, width - 60];
  const most = Math.floor((last - first) / MARK_ROOM) + 1;
  const shown = marks.length > most ? [marks[0], ...marks.slice(-(most - 1))] : marks;
  const between = isFew ? (isPhone ? 110 : 200) : (last - first) / (shown.length - 1);
  const x = (i) => round(first + i * between);
  return {
    width, height, y, levels, foot: levels[0].y + 8, isAbove: level === 'thin', names: isPhone ? null : 118, rules: isPhone ? 0 : 130,
    marks: shown.map((mark, i) => ({ mark, at: marks.indexOf(mark), x: x(i) })),
    line: [first, Math.min(width, x(shown.length - 1) + (isFew ? (isPhone ? 40 : 80) : isPhone ? 16 : 40))],
  };
}

// ── the idea's pictures ─────────────────────────────────────────────────────

/**
 * The approved scene: where the pictures' middles stand by how many there are, as shares of the width, and how large they are there. A phone's sizes are
 * for a picture 360 wide. `foot` is the room the names have under the ground.
 */
const SCENE = /* @__PURE__ */ Object.freeze({
  wide: { middles: { 1: [0.5], 2: [0.267, 0.733], 3: [0.149, 0.5, 0.851] }, scales: { 1: 1.02, 2: 1.02, 3: 1.02 }, foot: 36 },
  phone: { middles: { 1: [0.5], 2: [0.244, 0.756], 3: [0.167, 0.5, 0.828] }, scales: { 1: 1, 2: 0.74, 3: 0.52 }, foot: 44 },
});
/** What a badge with its words needs between two pictures on a wide row, and how small the pictures may get for it. */
const BADGE_ROOM = 140;
const LEAST_SCALE = 0.8;
/** How large three pictures are where the badges stand over them instead. */
const UNDER_BADGES = 0.92;
/** A picture's own width in its drawing, about. */
const DRAWN = 200;
/** Half a badge, over its middle. */
const HALF_BADGE = 17;
/** How large a drawing is: it is 200 wide, so a hundredth of it would be two pixels. */
const exact = (v) => Math.round(v * 1e4) / 1e4;

/** A point of the curve from `a` to `b` that is bent to `bend`, `t` of the way along it; the curve itself, with nine of its points for a light. */
const pointOf = (a, b, bend, t) => [0, 1].map((k) => round((1 - t) ** 2 * a[k] + 2 * (1 - t) * t * bend[k] + t ** 2 * b[k]));
const wireOf = (a, b, bend) => ({
  path: `M${round(a[0])} ${round(a[1])}Q${round(bend[0])} ${round(bend[1])} ${round(b[0])} ${round(b[1])}`, points: Array.from({ length: 9 }, (_, i) => pointOf(a, b, bend, i / 8)),
});

/**
 * The pictures of a plan's idea on one ground line, a wire and a badge for each part the plan has. Up is negative, from the ground at 0, which stands
 * `floor` under the drawing's top.
 *   - The second part's badge sits on the wire that reaches the company. The first part's sits on the wire between the first two pictures, or over the
 *     picture when one stands before the company.
 *   - With the company alone they stand at its two sides: what has to be true on the left, how it reaches the stock on the right.
 *   - On a phone a wire goes over the pictures. On a wide row it hangs between them, and goes over them where a badge would leave them too little room.
 * @param {Array} p.pictures   monitorPictures.js picturesOf(...)'s, the company last
 * @param {Array} p.parts      the parts the plan has, each with its `id`
 */
export function scenePlacesOf({ pictures, parts }, { picture: width, isPhone }) {
  const count = pictures.length;
  const { middles, scales, foot } = SCENE[isPhone ? 'phone' : 'wide'];
  const at = middles[count].map((share) => share * width);
  const between = count === 1 ? width : Math.min(...at.slice(1).map((x, i) => x - at[i]));
  const beside = (between - BADGE_ROOM) / DRAWN;
  const isOver = !isPhone && count > 1 && beside < LEAST_SCALE;
  const scale = count === 1 ? scales[1] : isPhone ? (scales[count] * width) / 360 : isOver ? UNDER_BADGES : Math.min(scales[count], beside);
  const stations = pictures.map(({ id, label }, i) => {
    const { wires: [lx, ly, rx, ry], box: [left, right, top] } = IDEA_PICTURES[id];
    const x = at[i] - ((left + right) / 2) * scale;
    return {
      id, label, x: round(x), middle: round(at[i]), left: [x + lx * scale, ly * scale], right: [x + rx * scale, ry * scale], top: round(top * scale), across: round((right - left) * scale),
      // A name is as wide as its share of the picture, and never wider than what is on both sides of its middle.
      most: round(count === 1 ? width * 0.86 : Math.min(between - 8, 2 * at[i], 2 * (width - at[i]))),
    };
  });
  const company = stations[count - 1];
  /** How high or low a wire is bent. Its middle is halfway between that and its ends: over the higher of two pictures there stands the whole badge. */
  const bendOf = (a, b, over) => {
    const ends = (a[1] + b[1]) / 2;
    if (isOver) return 2 * (over - HALF_BADGE - 4) - ends;
    return isPhone ? Math.min(a[1], b[1]) - (count === 3 ? 46 : 54) : ends + 34;
  };
  const joins = (one, next) => {
    const [a, b] = [one.right, next.left];
    const bend = [(a[0] + b[0]) / 2, bendOf(a, b, Math.min(one.top, next.top))];
    // A wire can meet a picture well inside it. Where it hangs, its badge sits in the middle of what is free between the two, so it covers neither.
    const free = (one.middle + one.across / 2 + next.middle - next.across / 2) / 2;
    const [x, y] = pointOf(a, b, bend, isPhone || isOver ? 0.5 : (free - a[0]) / (b[0] - a[0]));
    return { ...wireOf(a, b, bend), x, y };
  };
  const placeOf = (part) => {
    if (count === 1) {
      const way = part.id === 'premise' ? -1 : 1;
      const [x, y] = [company.middle + way * Math.min(isPhone ? 118 : 215, company.middle - (isPhone ? HALF_BADGE + 1 : 74)), company.top + (isPhone ? 6 : 10)];
      // A light runs the way the idea does: from what has to be true to the company, and from the company on.
      const [a, b] = way < 0 ? [[x, y], company.left] : [company.right, [x, y]];
      return { ...wireOf(a, b, [(a[0] + b[0]) / 2, bendOf(a, b)]), x: round(x), y: round(y) };
    }
    if (part.id === 'link') return joins(stations[count - 2], company);
    if (count === 3) return joins(stations[0], stations[1]);
    const { middle: x, top } = stations[0];
    const y = round(top - (isPhone ? 24 : 21));
    return { path: `M${x} ${y}V${round(top - 2)}`, points: null, x, y };
  };
  const badges = parts.map((part) => ({ part, ...placeOf(part) }));
  const floor = Math.ceil(Math.max(...stations.map((one) => -one.top), ...badges.flatMap((one) => [HALF_BADGE - one.y, ...(one.points ?? []).map(([, up]) => -up)]))) + 4;
  return { width, height: floor + foot, floor, scale: exact(scale), stations, badges };
}

// ── what is still open ──────────────────────────────────────────────────────

/** Two circles, what is happening and the company, and the ring on the wire between them. `foot` is the room the names have under them. */
export function gapPlacesOf({ picture: width, isPhone }) {
  const [r, ring, foot] = isPhone ? [width * 0.165, width * 0.08, 42] : [84, 36, 32];
  const left = isPhone ? r + 3 : width * 0.25;
  return { width, height: round(2 * r + 10 + foot), y: round(r + 5), r: round(r), ring: round(ring), left: round(left), middle: width / 2, right: round(width - left) };
}

/** A picture in a circle of radius `r`, its own middle on the circle's: how large, moved by how much, and half the ground line it stands on there. */
export function insideOf(id, r) {
  const { box: [left, right, top] } = IDEA_PICTURES[id];
  const scale = (r * 0.88) / Math.hypot((right - left) / 2, top / 2);
  const y = (-top / 2) * scale;
  return { scale: exact(scale), x: round(-((left + right) / 2) * scale), y: round(y), ground: round(Math.sqrt(r * r - y * y)) };
}
