// src/components/Research/Notebook/notebookGeometry.js
//
// Where everything in the notebook's pictures goes, in pixels, for a picture `w` wide and `h` tall. Pure: numbers in, places out. What draws
// them is NotebookPictures.jsx.
//
// A real notebook puts its notes on any day and its plans on any price, so nothing here has a place typed by hand: a pin takes the first free
// place near its day (`placePins`), and a word the one where it covers no other word and no line (`placeWords`).

import { signOf, signed } from './notebookCopy.js';
import { MONTHS, placeOf } from './notebookModel.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v) => Math.round(v * 10) / 10;

/** One letter of the pictures' numbers, wide. */
const LETTER = 7;

/** An SVG path through the points. */
export const pathOf = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)} ${round(y)}`).join('');

/** A bar in its column: up to `most` wide, with `gap` beside it, and never under three fifths of a narrow column. */
const barIn = (column, most, gap) => Math.min(most, Math.max(column * 0.6, column - gap));

/** How high a value stands between `top` and `bottom`. */
function rise(values, top, bottom) {
  const hi = Math.max(...values);
  const span = hi - Math.min(...values) || 1;
  return (v) => top + ((hi - v) / span) * (bottom - top);
}

/* ---- words ---- */

/** A line as points no more than 4 px apart, so that a steep one is seen wherever it passes. */
const along = (line) => line.flatMap(([x, y], i) => {
  if (!i) return [[x, y]];
  const [px, py] = line[i - 1];
  const n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 4));
  return Array.from({ length: n }, (_, k) => [px + ((x - px) * (k + 1)) / n, py + ((y - py) * (k + 1)) / n]);
});
const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
/** Over and under its point first, then with a corner at it, then clear of it to a side: [across, down]. */
const SIDES = [[0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [-2, 0], [2, 0], [-2, -1], [2, -1], [-2, 1], [2, 1]];

/**
 * A place for each word by a point it names (`at`: the first is the one it wants most). It never leaves the box and keeps off the words before
 * it and `taken`, and off the `lines` as far as it can. `clash` says that it found no free place.
 * @param {{ text: string, at: [number, number][], wide: number, tall: number }[]} words  the first ones choose first
 */
export function placeWords(words, { w, top = 0, bottom, lines = [], taken = [] }) {
  const boxes = [...taken];
  const points = lines.flatMap(along);
  const covered = (box) => boxes.reduce((sum, other) => sum + overlap(other, box), 0);
  return words.map(({ text, at, wide, tall }) => {
    let best = null;
    at.forEach(([x, y], nth) => SIDES.forEach(([across, down], rank) => {
      for (const far of [0, 1, 2]) {
        const gap = 7 + far * 9;
        const off = Math.abs(across) === 1 ? -6 : gap;
        const wants = across === 0 ? x - wide / 2 : across < 0 ? x - wide - off : x + off;
        const left = clamp(wants, 0, Math.max(0, w - wide));
        const over = down < 0 ? y - gap - tall : down > 0 ? y + gap : y - tall / 2;
        const box = { left, top: over, right: left + wide, bottom: over + tall };
        if (box.top < top || box.bottom > bottom) continue;
        const crossed = points.filter(([px, py]) => px > box.left - 2 && px < box.right + 2 && py > box.top - 1 && py < box.bottom + 1).length;
        const cost = covered(box) * 4 + crossed * 5 + Math.abs(left - wants) * 0.4 + far * 4 + rank * 0.5 + nth;
        if (!best || cost < best.cost) best = { cost, box };
      }
    }));
    const left = clamp(at[0][0] - wide / 2, 0, Math.max(0, w - wide));
    const box = best?.box ?? { left, top, right: left + wide, bottom: top + tall };
    const clash = covered(box) > 0;
    boxes.push(box);
    return { text, left: round(box.left), top: round(box.top), clash };
  });
}

/** The months under a picture, as many as fit with `least` pixels between them. A January it begins reads as its year. */
export function monthTicks(dates, x, w, least) {
  const firsts = dates.flatMap((day, i) => (i > 0 && day.slice(0, 7) !== dates[i - 1].slice(0, 7) ? [{ i, year: day.slice(0, 4), month: Number(day.slice(5, 7)) }] : []));
  const apart = firsts.length > 1 ? (x(firsts.at(-1).i) - x(firsts[0].i)) / (firsts.length - 1) : least;
  const every = [1, 2, 3, 6, 12].find((n) => n * apart >= least) ?? 12;
  return firsts
    .filter(({ month }) => (month - 1) % every === 0)
    .map(({ i, year, month }) => ({ x: round(x(i)), text: month === 1 ? year : MONTHS[month - 1] }))
    .filter((tick) => tick.x < w - 26);
}

/* ---- the year, with its notes pinned to their days ---- */

/** How far over (+) or under (−) the line a pin may stand, the nearest first. */
const STEPS = [24, -24, 41, -41, 58, -58, 75, -75];
const between = (v, a, b) => v > Math.min(a, b) && v < Math.max(a, b);

/**
 * Every pin at the free place nearest its day. The ones that were found first choose first, so a new note moves none of the others, but for the
 * 13th and the 25th, from which on all of them are smaller.
 */
function placePins(notes, line, dates, { r, top, bottom }) {
  const placed = [];
  for (const note of notes) {
    const i = placeOf(dates, note.day);
    const [x, y] = line[i];
    const by = line.filter(([lx]) => Math.abs(lx - x) <= r + 3);
    let best = null;
    STEPS.forEach((step, rank) => {
      const head = y - step;
      if (head < top + r || head > bottom - r) return;
      let cost = rank * 0.8 + (by.some(([, ly]) => Math.abs(ly - head) < r + 4) ? 12 : 0);
      for (const pin of placed) {
        const gap = Math.hypot(pin.x - x, pin.head - head);
        if (gap < 2 * r + 5) cost += 60 - gap;
        if (pin.i !== i && Math.abs(pin.x - x) < r + 3 && (between(head, pin.head, pin.y) || between(pin.head, head, y))) cost += 9;
      }
      if (!best || cost < best.cost) best = { cost, head };
    });
    placed.push({ id: note.id, i, x, y, head: best ? best.head : clamp(y - STEPS[0], top + r, bottom - r) });
  }
  return placed;
}

/**
 * The price since shortly before the first look. `line` holds the place of every close; `linesTo` cuts it at a day, for the year as it is
 * played. `big` is the desktop's: larger pins, and what each plan came to beside it. `cap` stands by the first look while nothing is pinned.
 */
export function yearPicture({ dates, closes, since, plans, notes, w, h, big = false, cap = '' }) {
  const last = closes.length - 1;
  const pad = { left: 4, right: 12, top: Math.min(big ? 44 : 34, h * 0.24), foot: big ? 28 : 22 };
  const x = (i) => pad.left + (i / (last || 1)) * (w - pad.left - pad.right);
  const y = rise(closes, pad.top, h - pad.foot);
  const line = closes.map((close, i) => [x(i), y(close)]);
  const first = placeOf(dates, since);
  const r = (big ? 6.5 : 5.5) - (notes.length > 24 ? 2 : notes.length > 12 ? 1 : 0);
  const found = [...notes].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  const pins = placePins(found, line, dates, { r, top: 2, bottom: h - pad.foot + 6 });
  // One that was over before the picture begins has no place in it.
  const spans = plans.filter((plan) => !plan.to || plan.to >= dates[0]).map((plan) => ({ id: plan.id, a: placeOf(dates, plan.from), b: plan.to ? placeOf(dates, plan.to) : last, movePct: plan.movePct ?? null }));
  const words = big ? spans.filter((span) => span.movePct !== null).map((span) => ({
    id: span.id, pct: span.movePct, b: span.b, at: [0.5, 1, 0.75, 0, 0.25].map((part) => line[Math.round(span.a + part * (span.b - span.a))]), wide: 46, tall: 16,
  })) : [];
  const heads = pins.map((pin) => ({ left: pin.x - r - 3, right: pin.x + r + 3, top: Math.min(pin.head, pin.y) - r - 2, bottom: Math.max(pin.head, pin.y) + r + 2 }));
  const places = placeWords(words, { w, bottom: h - pad.foot + 8, lines: [line], taken: heads });
  const alone = notes.length ? [] : [{ text: cap, at: [line[first]], wide: cap.length * 6.3, tall: 15 }];
  const [named = null] = placeWords(alone, { w, bottom: h - 16, lines: [line] });
  return {
    r, line, last, first, spans,
    pins: pins.map((pin) => ({ id: pin.id, i: pin.i, x: round(pin.x), head: round(pin.head), stem: [round(Math.min(pin.head, pin.y) + (pin.head < pin.y ? r : 3)), round(Math.max(pin.head, pin.y) - (pin.head < pin.y ? 3 : r))] })),
    // What a plan came to stands beside its note as well: where there is no free place for it here, it is left out.
    results: words.flatMap(({ id, pct, b }, k) => (places[k].clash ? [] : [{ id, pct, b, left: places[k].left, top: places[k].top }])),
    cap: named && { text: named.text, left: named.left, top: named.top, x: round(line[first][0]), y: round(line[first][1]) },
    months: monthTicks(dates, x, w, 44),
  };
}

/** The picture's lines up to the place `end`: before the first look, since it, and the days we were in. One day alone is a dot of that line. */
export function linesTo({ line, first, spans }, end) {
  const n = Math.floor(end);
  const cut = (a, b) => (b > a ? pathOf(line.slice(a, b + 1)) : '');
  const inside = spans.filter((span) => span.a <= n).map(({ a, b }) => cut(a, Math.min(b, n)) || pathOf([line[a], line[a]]));
  return { before: cut(0, first), since: cut(first, n), inside: inside.join(''), at: line[n] };
}

/* ---- a habit's own pictures ---- */

/** The most visits one picture can hold and still show each. The last ones, with a word that says so. */
export const MOST_VISITS = 16;

const years = (days) => days.reduce((groups, day, i) => {
  const year = day.slice(0, 4);
  if (groups.at(-1)?.year === year) groups.at(-1).to = i + 1; else groups.push({ year, from: i, to: i + 1 });
  return groups;
}, []);

/** A year's name under its columns: in two digits where one column is all it has room for. */
const yearNames = (days, wide) => years(days).map(({ year, from, to }) => ({
  text: to - from > 1 || wide > 34 ? year : `’${year.slice(2)}`, left: round(from * wide + 2), wide: round((to - from) * wide - 4),
}));

/** Each time the price came back to its average, one small line a visit: down to it, then up, down, or neither. `cut` says that there were more. */
export function visitStrip(visits, w, h) {
  const shown = visits.slice(-MOST_VISITS);
  const cut = shown.length < visits.length;
  const wide = w / shown.length;
  const [top, bottom, hi, lo] = [cut ? 43 : 27, h - 24, 7.5, -5.5];
  const y = (v) => top + ((hi - clamp(v, lo, hi)) / (hi - lo)) * (bottom - top);
  return {
    cut, line: round(y(0)),
    cells: shown.map((visit, i) => {
      const at = visit.path.length - 1;
      const back = Math.min(6, at);                       // the six days before it came back
      const [turn, ends] = [wide * 0.42, wide - 5];
      const before = visit.path.slice(0, back + 1).map((v, j) => [3 + (j / (back || 1)) * (turn - 3), y(v)]);
      const after = visit.path.slice(back).map((v, j) => [turn + (j / (at - back || 1)) * (ends - turn), y(v)]);
      return { visit, left: round(i * wide), wide: round(wide), before: pathOf(before), after: pathOf(after), end: after.at(-1).map(round) };
    }),
    years: yearNames(shown.map((visit) => visit.day), wide),
  };
}

/** A column for each move, up or down from one line. Only the largest each way carries its number, kept inside the picture. */
export function moveColumns(moves, w, h) {
  const wide = w / moves.length;
  const every = Math.ceil(26 / wide);                     // a month's name is 24 px wide
  const middle = (i, width) => round(clamp((i + 0.5) * wide - width / 2, 0, w - width) - i * wide);
  const values = moves.map((move) => move.pct);
  const [hi, lo] = [Math.max(...values, 0.1), Math.min(...values, -0.1)];
  const y = rise([hi, lo], 18, h - 48);
  const zero = y(0);
  const bar = barIn(wide, 22, 10);
  return {
    line: round(zero),
    columns: moves.map((move, i) => ({
      move, up: signOf(move.pct) > 0, left: round(i * wide), wide: round(wide),
      bar: { left: round((wide - bar) / 2), wide: round(bar), top: round(signOf(move.pct) > 0 ? y(move.pct) : zero + 1), tall: round(Math.max(2, Math.abs(y(move.pct) - zero) - 1)) },
      number: move.pct === hi || move.pct === lo ? { left: middle(i, signed(move.pct).length * LETTER), top: round(move.pct > 0 ? y(move.pct) - 17 : y(move.pct) + 2) } : null,
      month: i % every === 0 ? MONTHS[Number(move.day.slice(5, 7)) - 1] : '',
    })),
    years: yearNames(moves.map((move) => move.day), wide),
  };
}

/** A column a year, against the line of a coin flip. */
export function yearColumns(list, even, w, h) {
  const wide = w / list.length;
  const [top, bottom] = [42, h - 20];
  const hi = Math.max(...list.map((q) => q.value), even);
  const y = (v) => top + ((hi - v) / hi) * (bottom - top);
  const bar = barIn(wide, 24, 14);
  return {
    even: round(y(even)), bottom,
    columns: list.map((q, i) => ({ ...q, last: i === list.length - 1, left: round(i * wide), wide: round(wide), bar: { left: round((wide - bar) / 2), wide: round(bar), top: round(y(q.value)), tall: round(bottom - y(q.value)) }, number: round(y(q.value) - 18) })),
  };
}

/* ---- one of our plans ---- */

const BEFORE = 8;
const AFTER = 8;

/**
 * The price around one plan. Our line runs from the price we came in at to the one we left at, through the closes between them; neither needs to
 * be a close.
 * @param {{ kind: 'bought' | 'sold' | 'report' | 'later', day: string, price?: number }[]} p.points   notebookModel.js playPoints
 * @param {string | null} [p.since]      a day before the plan that the note speaks of
 * @param {(point: object) => string} p.say   the words at a point
 */
export function playPicture({ prices: { dates, closes }, points, since = null, w, h, say, reportWord }) {
  const place = (day) => placeOf(dates, day);
  const [bought, sold, reported, later] = ['bought', 'sold', 'report', 'later'].map((kind) => points.find((point) => point.kind === kind) ?? null);
  const last = dates.length - 1;
  const a = place(bought.day);
  const b = sold ? place(sold.day) : last;
  const days = points.map((point) => place(point.day));
  const from = Math.max(0, Math.min(a, ...days, since ? place(since) : a) - BEFORE);
  const to = Math.min(last, Math.max(b, ...days) + AFTER);
  const [top, bottom] = [28, h - 38];
  const x = (i) => 5 + ((i - from) / (to - from || 1)) * (w - 14);
  const shown = closes.slice(from, to + 1);
  const y = rise([...shown, bought.price, sold?.price ?? bought.price], top, bottom);
  const line = shown.map((close, k) => [x(from + k), y(close)]);
  const part = (p, q) => line.slice(p - from, q - from + 1);
  const at = (point) => [x(place(point.day)), y(point.price)];
  // The close of the day we left came after us. With no price of that day yet, the last one there is was still ours.
  const ours = [at(bought), ...part(a, sold && dates[b] === sold.day ? b - 1 : b), ...(sold ? [at(sold)] : [])];
  const report = reported && x(place(reported.day));
  const reportWide = reportWord.length * 6.4 + 4;
  const reportBox = reported && { left: report > reportWide + 8 ? report - reportWide - 6 : report + 6, top: 0 };
  // The dotted line of the report is a line too: no word stands on it.
  const dotted = reported ? [[report, 16], [report, h - 18]] : [];
  const told = [bought, sold, later].filter(Boolean);
  const words = told.map((point) => ({ text: say(point), at: [at(point)], wide: say(point).length * LETTER + 2, tall: 15 }));
  return {
    before: a > from ? pathOf(part(from, a)) : '', inside: pathOf(ours), after: to > b ? pathOf(part(b, to)) : '',
    dots: told.map((point) => ({ x: round(at(point)[0]), y: round(at(point)[1]), own: point !== later })),
    // In too little room for all of them the last ones are left out. Their dots stay, and the opened note has the room.
    words: placeWords(words, { w, bottom: h - 17, lines: [line, ours, dotted], taken: reported ? [{ ...reportBox, right: reportBox.left + reportWide, bottom: 15 }] : [] }).filter((word) => !word.clash),
    report: reported && { x: round(report), left: round(reportBox.left) },
    months: monthTicks(dates.slice(from, to + 1), (k) => x(from + k), w, 34),
  };
}
