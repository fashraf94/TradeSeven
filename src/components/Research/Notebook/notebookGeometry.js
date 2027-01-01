// src/components/Research/Notebook/notebookGeometry.js
//
// Where everything in the notebook's pictures goes, in pixels, for a picture `w` wide and `h` tall. Pure: numbers in, places out. What draws
// them is NotebookPictures.jsx.
//
// A real notebook puts its notes on any day and its plans on any price, so nothing here has a place typed by hand: a pin takes the first free
// place near its day (`placePins`), and a word the one where it covers no other word and no line (`placeWords`).

import { signOf, signed } from './notebookCopy.js';
import { MONTHS, placeOf, plansIn } from './notebookModel.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v) => Math.round(v * 10) / 10;

/** One letter of the pictures' numbers, wide. */
const LETTER = 7;

/** How many lines of words, each `leading` px, a room `h` px tall holds: one at the least, and no more than `most`. */
export const linesIn = (h, leading, most) => clamp(Math.floor(h / leading), 1, most);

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
/** How far a point is from a box. */
const away = (box, [x, y]) => Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
/** Over and under its point first, then with a corner at it, then clear of it to a side: [across, down]. */
const SIDES = [[0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [-2, 0], [2, 0], [-2, -1], [2, -1], [-2, 1], [2, 1]];
const NOT_FREE = 10000;        // more than everything else a place can cost
const MISREAD = 5000;          // more than any line under a word

/**
 * A place for each word by a point it names (`at`: the first is the one it wants most). It never leaves the box. It takes a place that is free of
 * the words before it and of `taken` wherever there is one, and keeps off the `lines` as far as it can. `clash` says that none was free: such a
 * word is left out, and takes no place from the next one.
 * @param {{ text: string, at: [number, number][], wide: number, tall: number, others?: [number, number][] }[]} words   the first ones choose
 *                                      first. `others`: points that are not its own. Nearer to one of them a word would be read as that one's, so
 *                                      it stands there only where nothing else is free
 */
export function placeWords(words, { w, top = 0, bottom, lines = [], taken = [] }) {
  const boxes = [...taken];
  const points = lines.flatMap(along);
  const covered = (box) => boxes.reduce((sum, other) => sum + overlap(other, box), 0);
  return words.map(({ text, at, wide, tall, others = [] }) => {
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
        const misread = others.some((point) => away(box, point) < away(box, [x, y]));
        const cost = (covered(box) > 0 ? NOT_FREE : 0) + (misread ? MISREAD : 0) + covered(box) * 4 + crossed * 5 + Math.abs(left - wants) * 0.4 + far * 4 + rank * 0.5 + nth;
        if (!best || cost < best.cost) best = { cost, box };
      }
    }));
    const left = clamp(at[0][0] - wide / 2, 0, Math.max(0, w - wide));
    const box = best?.box ?? { left, top, right: left + wide, bottom: top + tall };
    const clash = covered(box) > 0;
    if (!clash) boxes.push(box);
    return { text, left: round(box.left), top: round(box.top), clash };
  });
}

/**
 * The months under a picture, as many as fit with `least` pixels between them. A January it begins reads as its year. Where no month begins that
 * has room for its name, the one it starts in stands at its left.
 */
export function monthTicks(dates, x, w, least) {
  const firsts = dates.flatMap((day, i) => (i > 0 && day.slice(0, 7) !== dates[i - 1].slice(0, 7) ? [{ i, year: day.slice(0, 4), month: Number(day.slice(5, 7)) }] : []));
  const apart = firsts.length > 1 ? (x(firsts.at(-1).i) - x(firsts[0].i)) / (firsts.length - 1) : least;
  const every = [1, 2, 3, 6, 12].find((n) => n * apart >= least) ?? 12;
  const ticks = firsts
    .filter(({ month }) => (month - 1) % every === 0)
    .map(({ i, year, month }) => ({ x: round(x(i)), text: month === 1 ? year : MONTHS[month - 1] }))
    .filter((tick) => tick.x < w - 26);
  return ticks.length ? ticks : dates.slice(0, 1).map((day) => ({ x: round(x(0)), text: MONTHS[Number(day.slice(5, 7)) - 1] }));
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
  const spans = plansIn(plans, dates).map((plan) => ({ id: plan.id, from: plan.from, to: plan.to, a: placeOf(dates, plan.from), b: plan.to ? placeOf(dates, plan.to) : last, movePct: plan.movePct }));
  const ended = big ? spans.filter((span) => span.movePct !== null) : [];
  const words = ended.map(({ a, b }) => ({ at: [0.5, 1, 0.75, 0, 0.25].map((part) => line[Math.round(a + part * (b - a))]), wide: 46, tall: 16 }));
  const heads = pins.map((pin) => ({ left: pin.x - r - 3, right: pin.x + r + 3, top: Math.min(pin.head, pin.y) - r - 2, bottom: Math.max(pin.head, pin.y) + r + 2 }));
  // The words at the first look have one place alone, so they choose before what the plans came to.
  const alone = notes.length ? [] : [{ text: cap, at: [line[first]], wide: cap.length * 6.3, tall: 15 }];
  const places = placeWords([...alone, ...words], { w, bottom: h - (big ? 20 : 16), lines: [line], taken: heads });
  const named = alone.length ? places.shift() : null;
  return {
    r, line, last, first, spans,
    pins: pins.map((pin) => ({ id: pin.id, i: pin.i, x: round(pin.x), head: round(pin.head), stem: [round(Math.min(pin.head, pin.y) + (pin.head < pin.y ? r : 3)), round(Math.max(pin.head, pin.y) - (pin.head < pin.y ? 3 : r))] })),
    // What a plan came to stands beside its note as well: where there is no free place for it here, it is left out.
    results: ended.flatMap(({ id, from, to, movePct }, k) => (places[k].clash ? [] : [{ id, from, to, pct: movePct, left: places[k].left, top: places[k].top }])),
    cap: named && { text: named.text, left: named.left, top: named.top, x: round(line[first][0]), y: round(line[first][1]) },
    months: monthTicks(dates, x, w, 44),
  };
}

/**
 * The picture's lines as they stand on `day`, up to its place `end`: before the first look, since it, and the days we were in. One day alone is a dot
 * of that line. `owned`: we were in on that day, the one we left on with it.
 */
export function linesTo({ line, first, spans }, end, day) {
  const n = Math.floor(end);
  const cut = (a, b) => (b > a ? pathOf(line.slice(a, b + 1)) : '');
  const inside = spans.filter((span) => span.from <= day).map(({ a, b }) => cut(a, Math.min(b, n)) || pathOf([line[a], line[a]]));
  return { before: cut(0, first), since: cut(first, n), inside: inside.join(''), at: line[n], owned: spans.some((span) => span.from <= day && (!span.to || span.to >= day)) };
}

/* ---- a habit's own pictures ---- */

/** The most visits one picture can hold and still show each. The last ones, with a word that says so. */
export const MOST_VISITS = 16;

const years = (days) => days.reduce((groups, day, i) => {
  const year = day.slice(0, 4);
  if (groups.at(-1)?.year === year) groups.at(-1).to = i + 1; else groups.push({ year, from: i, to: i + 1 });
  return groups;
}, []);

/** A year's name, `wide` pixels at the most: in two digits where there is no room for four. */
const yearName = (year, wide) => (wide > 30 ? `${year}` : `’${`${year}`.slice(2)}`);
const TWO_DIGITS = 20;         // and what those take
const NUMBER = 15;             // what a number of two digits takes over its column
/** The years under a picture's columns. */
const yearNames = (days, wide) => years(days).map(({ year, from, to }) => ({
  text: yearName(year, (to - from) * wide - 4), left: round(from * wide + 2), wide: round((to - from) * wide - 4),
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

/** A column for each move, up or down from one line. Only the largest each way carries its number, the last of them, kept inside the picture. */
export function moveColumns(moves, w, h) {
  const wide = w / moves.length;
  const every = Math.ceil(26 / wide);                     // a month's name is 24 px wide
  const middle = (i, width) => round(clamp((i + 0.5) * wide - width / 2, 0, w - width) - i * wide);
  const values = moves.map((move) => (signOf(move.pct) ? move.pct : 0));
  const [hi, lo] = [Math.max(...values, 0.1), Math.min(...values, -0.1)];
  const y = rise([hi, lo], 18, h - 48);
  const zero = y(0);
  const bar = barIn(wide, 22, 10);
  return {
    line: round(zero),
    columns: values.map((pct, i) => ({
      move: moves[i], up: pct > 0, left: round(i * wide), wide: round(wide),
      bar: { left: round((wide - bar) / 2), wide: round(bar), top: round(pct > 0 ? y(pct) : zero + 1), tall: round(Math.max(2, Math.abs(y(pct) - zero) - 1)) },
      number: i === values.lastIndexOf(hi) || i === values.lastIndexOf(lo) ? { left: middle(i, signed(pct).length * LETTER), top: round(pct > 0 ? y(pct) - 17 : y(pct) + 2) } : null,
      month: i % every === 0 ? MONTHS[Number(moves[i].day.slice(5, 7)) - 1] : '',
    })),
    years: yearNames(moves.map((move) => move.day), wide),
  };
}

/**
 * A column a year, against the line of a coin flip. A number that this line would run through stands on it instead. Where two names would touch,
 * every second year has one, or every third, and the last one always. Where two numbers would, only a year with a name has its number.
 */
export function yearColumns(list, even, w, h) {
  const wide = w / list.length;
  const every = Math.ceil(TWO_DIGITS / wide);
  const last = list.length - 1;
  const [top, bottom] = [42, h - 20];
  const hi = Math.max(...list.map((q) => q.value), even);
  const y = (v) => top + ((hi - v) / hi) * (bottom - top);
  const bar = barIn(wide, 24, 14);
  const over = (top) => top - 18;
  const number = (q) => (over(y(q.value)) < y(even) && y(q.value) - 2 > y(even) ? over(y(even)) : over(y(q.value)));
  return {
    even: round(y(even)), bottom,
    columns: list.map((q, i) => ({ ...q, last: i === last, name: (last - i) % every ? '' : yearName(q.year, wide), left: round(i * wide), wide: round(wide), bar: { left: round((wide - bar) / 2), wide: round(bar), top: round(y(q.value)), tall: round(bottom - y(q.value)) }, number: wide < NUMBER && (last - i) % every ? null : round(number(q)) })),
  };
}

/* ---- one of our plans ---- */

const BEFORE = 8;
const AFTER = 8;

/**
 * The price around one plan. Our line runs from the price we came in at to the one we left at, through the closes that were ours: of the day we
 * came in and of each one before the day we left. Neither price needs to be a close, or of a day that has one yet.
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
  const ours = [at(bought), ...line.filter((_, k) => dates[from + k] >= bought.day && (!sold || dates[from + k] < sold.day)), ...(sold ? [at(sold)] : [])];
  const report = reported && x(place(reported.day));
  const reportWide = reportWord.length * 6.4 + 4;
  const reportBox = reported && { left: report > reportWide + 8 ? report - reportWide - 6 : report + 6, top: 0 };
  // The dotted line of the report is a line too: no word stands on it.
  const dotted = reported ? [[report, 16], [report, h - 18]] : [];
  const told = [bought, sold, later].filter(Boolean);
  const words = told.map((point) => ({ text: say(point), at: [at(point)], wide: say(point).length * LETTER + 2, tall: 15, others: told.filter((one) => one !== point).map(at) }));
  return {
    before: a > from ? pathOf(part(from, a)) : '', inside: pathOf(ours), after: to > b ? pathOf(part(b, to)) : '',
    dots: told.map((point) => ({ x: round(at(point)[0]), y: round(at(point)[1]), own: point !== later })),
    // One that finds no free place is left out. Its dot stays, and it is said aloud.
    words: placeWords(words, { w, bottom: h - 17, lines: [line, ours, dotted], taken: reported ? [{ ...reportBox, right: reportBox.left + reportWide, bottom: 15 }] : [] }).filter((word) => !word.clash),
    report: reported && { x: round(report), left: round(reportBox.left) },
    months: monthTicks(dates.slice(from, to + 1), (k) => x(from + k), w, 34),
  };
}
