// src/components/Research/Notebook/notebookGeometry.test.js
//
// Where things go in the notebook's pictures. A real notebook puts its notes and plans anywhere, so besides the sample these draw a few hundred
// made-up ones (from fixed seeds) and hold every picture to the same rules: nothing outside its room, no word on another, no later day shown.

import { describe, expect, it } from 'vitest';
import { APPLE, FIRST_LOOK } from './__fixtures__/appleNotebook.js';
import { NOTEBOOK_COPY as COPY } from './notebookCopy.js';
import { MONTHS, dayText, placeOf, shownPrices } from './notebookModel.js';
import { MOST_VISITS, linesTo, monthTicks, moveColumns, pathOf, placeWords, planPicture, visitStrip, yearColumns, yearPicture } from './notebookGeometry.js';

/** Numbers that look random and are the same on every run. */
function dice(seed) {
  let x = seed * 9301 + 49297;
  const next = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  return { next, int: (a, b) => a + Math.floor(next() * (b - a + 1)) };
}
const DAYS = (() => {
  const days = [];
  for (let at = Date.UTC(2024, 0, 2); days.length < 700; at += 86400000) if (new Date(at).getUTCDay() % 6) days.push(new Date(at).toISOString().slice(0, 10));
  return days;
})();
function pricesOf({ next, int }, n = int(2, 400)) {
  let price = 5 + next() * 900;
  return { dates: DAYS.slice(0, n), closes: DAYS.slice(0, n).map(() => { price *= 1 + (next() - 0.49) * 0.06; return Math.round(price * 100) / 100; }) };
}
const seeds = (n) => Array.from({ length: n }, (_, i) => i + 1);
const boxOf = (place, wide, tall) => ({ left: place.left, top: place.top, right: place.left + wide, bottom: place.top + tall });
const apart = (a, b) => a.right <= b.left + 0.2 || b.right <= a.left + 0.2 || a.bottom <= b.top + 0.2 || b.bottom <= a.top + 0.2;
const pointsOf = (d) => [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);

describe('placing words', () => {
  const word = (text, x, y, wide = 60) => ({ text, at: [[x, y]], wide, tall: 15 });
  it('stands over its point, and under it where there is no room over it', () => {
    expect(placeWords([word('a', 100, 60)], { w: 200, bottom: 120 })[0]).toEqual({ text: 'a', left: 70, top: 38, clash: false });
    expect(placeWords([word('a', 100, 10)], { w: 200, bottom: 120 })[0].top).toBe(17);
  });
  it('never leaves its room at a side', () => {
    expect(placeWords([word('a', 3, 60)], { w: 200, bottom: 120 })[0].left).toBe(0);
    expect(placeWords([word('a', 198, 60)], { w: 200, bottom: 120 })[0].left).toBe(140);
  });
  it('keeps off the words before it, and off what was there already', () => {
    const [a, b] = placeWords([word('a', 100, 60), word('b', 104, 60)], { w: 200, bottom: 120 });
    expect(apart(boxOf(a, 60, 15), boxOf(b, 60, 15))).toBe(true);
    const taken = [{ left: 60, top: 30, right: 140, bottom: 55 }];
    expect(placeWords([word('a', 100, 60)], { w: 200, bottom: 120, taken })[0].top).toBeGreaterThan(60);
  });
  it('sees a steep line between two points that are far from it', () => {
    // The line falls straight through the place over the point, from 0 to 60, with no corner near the word.
    const [free] = placeWords([word('a', 100, 60)], { w: 200, bottom: 120, lines: [[[100, 0], [100, 60]]] });
    expect(free.top).toBeGreaterThan(60);
  });
  it('takes the next point it names where the first has no room, and says so when none has', () => {
    const wall = [{ left: 0, top: 0, right: 110, bottom: 120 }];
    const two = { text: 'a', at: [[40, 60], [170, 60]], wide: 40, tall: 15 };
    expect(placeWords([two], { w: 220, bottom: 120 })[0].left).toBe(20);
    expect(placeWords([two], { w: 220, bottom: 120, taken: wall })[0]).toMatchObject({ clash: false, left: 150 });
    expect(placeWords([{ ...two, at: [[40, 60]] }], { w: 110, bottom: 120, taken: wall })[0].clash).toBe(true);
    // Too low for a word at all.
    expect(placeWords([word('a', 50, 5)], { w: 100, bottom: 10 })[0]).toMatchObject({ left: 20, top: 0 });
  });
});

describe('the months under a picture', () => {
  it('stand apart, and January reads as its year where there is more than one', () => {
    const x = (i) => i * 2;
    const ticks = monthTicks(DAYS.slice(0, 300), x, 600, 44);
    expect(ticks.map((tick) => tick.text)).toEqual(['Mar', 'May', 'Jul', 'Sep', 'Nov', '2025']);
    ticks.slice(1).forEach((tick, i) => expect(tick.x - ticks[i].x).toBeGreaterThan(44));
    expect(monthTicks(DAYS.slice(0, 300), (i) => i * 3, 900, 44).map((tick) => tick.text).slice(0, 3)).toEqual(['Feb', 'Mar', 'Apr']);
    expect(monthTicks(DAYS.slice(DAYS.indexOf('2024-12-27'), DAYS.indexOf('2025-01-20')), x, 600, 44)[0].text).toBe('2025');
    expect(monthTicks(DAYS.slice(300, 340), x, 900, 20).every((tick) => MONTHS.includes(tick.text))).toBe(true);
  });
  it('leave out a month whose name would not fit at the right, and survive a picture with none', () => {
    expect(monthTicks(['2026-01-30', '2026-02-02'], (i) => i * 90, 100, 44)).toEqual([]);
    expect(monthTicks(['2026-01-30'], (i) => i, 100, 44)).toEqual([]);
    expect(monthTicks([], (i) => i, 100, 44)).toEqual([]);
  });
});

describe('the year with its pins', () => {
  const draw = (notebook, more = {}) => yearPicture({ ...shownPrices(notebook), since: notebook.since, plans: notebook.plans, notes: notebook.notes, w: 358, h: 176, cap: 'Your first look', ...more });
  const apple = draw(APPLE);

  it('pins every note to the day it was found, on the line', () => {
    const { dates } = shownPrices(APPLE);
    expect(apple.pins).toHaveLength(APPLE.notes.length);
    for (const pin of apple.pins) {
      const note = APPLE.notes.find((one) => one.id === pin.id);
      expect(dates[pin.i]).toBe(note.day);
      expect(pin.x).toBeCloseTo(apple.line[pin.i][0], 0);
      // The stem joins the pin's head to the price of that day, and stops short of both.
      const [head, price] = [pin.head, apple.line[pin.i][1]];
      expect(pin.stem[0]).toBeGreaterThan(Math.min(head, price));
      expect(pin.stem[1]).toBeLessThan(Math.max(head, price));
    }
  });
  it('the sample’s pins stand clear of each other, on the phone and on the desktop', () => {
    for (const [w, h, big] of [[358, 176, false], [328, 126, false], [708, 242, true]]) {
      const { pins, r } = draw(APPLE, { w, h, big });
      pins.forEach((a, i) => pins.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.head - b.head)).toBeGreaterThan(2 * r)));
    }
  });
  it('stands a pin under the line where the line itself runs over it', () => {
    // Prices from 0 to 100 are 120 px tall here. The day after the note's is 24 px over it, which is where its pin stands first.
    const closes = Array.from({ length: 60 }, (_, i) => ({ 5: 0, 31: 70, 50: 100 }[i] ?? 50));
    const pinOn = (i) => { const { pins: [pin], line } = yearPicture({ dates: DAYS.slice(0, 60), closes, since: DAYS[0], plans: [], notes: [{ id: 'n', day: DAYS[i] }], w: 358, h: 176 }); return pin.head - line[i][1]; };
    expect([pinOn(20), pinOn(30)].map(Math.round)).toEqual([-24, 24]);
  });
  it('a note that comes in later moves none of the others, wherever it stands in the list', () => {
    for (const seed of seeds(60)) {
      const roll = dice(seed);
      const prices = pricesOf(roll, roll.int(20, 120));
      const n = prices.dates.length;
      const notes = Array.from({ length: roll.int(1, 11) }, (_, i) => ({ id: `n${i}`, day: prices.dates[roll.int(0, n - 2)] }));
      const places = (list) => Object.fromEntries(yearPicture({ ...prices, since: prices.dates[0], plans: [], notes: list, w: 358, h: 176 }).pins.map((pin) => [pin.id, pin.head]));
      const { late, ...others } = places([{ id: 'late', day: prices.dates.at(-1) }, ...notes]);
      expect(late).toBeGreaterThan(0);
      expect(others, `seed ${seed}`).toEqual(places(notes));
    }
  });
  it('draws smaller pins for a full notebook', () => {
    const r = (count) => draw({ ...APPLE, notes: Array.from({ length: count }, (_, i) => ({ id: `n${i}`, day: APPLE.today })) }).r;
    expect([12, 13, 25].map(r)).toEqual([5.5, 4.5, 3.5]);
  });
  it('shows what a plan came to on the desktop alone, clear of the pins', () => {
    expect(apple.results).toEqual([]);
    const big = draw(APPLE, { w: 708, h: 242, big: true });
    expect(big.results.map((result) => result.pct)).toEqual([7.6, -7.8, -2.3]);
    for (const result of big.results) for (const pin of big.pins) expect(apart(boxOf(result, 46, 16), { left: pin.x - big.r, right: pin.x + big.r, top: pin.head - big.r, bottom: pin.head + big.r })).toBe(true);
    // One that still runs has come to nothing yet, and its violet goes to the last day.
    const running = draw({ ...APPLE, plans: [{ ...APPLE.plans[2], to: null, exit: null, movePct: null }] }, { w: 708, h: 242, big: true });
    expect(running.results).toEqual([]);
    expect(running.spans[0].b).toBe(running.last);
  });
  it('names the first look only while nothing is pinned', () => {
    expect(apple.cap).toBeNull();
    const first = draw(FIRST_LOOK);
    expect(first.cap.text).toBe('Your first look');
    expect(first.cap.left).toBeGreaterThan(0);
    expect(first.first).toBe(first.last);
  });
  it('keeps every pin, number and month inside its room, whatever the notebook', () => {
    for (const seed of seeds(150)) {
      const roll = dice(seed);
      const prices = pricesOf(roll);
      const n = prices.dates.length;
      const notes = Array.from({ length: roll.int(0, 45) }, (_, i) => ({ id: `n${i}`, day: prices.dates[roll.int(0, n - 1)] }));
      const plans = Array.from({ length: roll.int(0, 6) }, (_, i) => { const a = roll.int(0, n - 1); return { id: `p${i}`, from: prices.dates[a], to: prices.dates[Math.min(n - 1, a + roll.int(0, 40))], movePct: roll.int(-90, 90) / 10 }; });
      const [w, h, big] = [[300, 112, false], [358, 236, false], [480, 150, true], [800, 340, true]][seed % 4];
      const picture = yearPicture({ ...prices, since: prices.dates[roll.int(0, n - 1)], plans, notes, w, h, big, cap: 'Your first look' });
      for (const pin of picture.pins) {
        expect(pin.x >= picture.r - 3 && pin.x <= w - picture.r, `seed ${seed}: a pin at ${pin.x} of ${w}`).toBe(true);
        expect(pin.head >= picture.r && pin.head <= h - picture.r, `seed ${seed}: a pin at the height ${pin.head} of ${h}`).toBe(true);
      }
      const words = picture.results.map((result) => boxOf(result, 46, 16));
      words.forEach((a, i) => {
        expect(a.left >= 0 && a.right <= w + 0.1 && a.top >= 0 && a.bottom <= h, `seed ${seed}: a number outside`).toBe(true);
        words.slice(i + 1).forEach((b) => expect(apart(a, b), `seed ${seed}: a number on another`).toBe(true));
      });
      for (const month of picture.months) expect(month.x >= 0 && month.x <= w - 26).toBe(true);
      if (picture.cap) expect(picture.cap.left + 15 * 6.3 <= w + 0.1).toBe(true);
    }
  });
  it('draws the line up to a day and no further', () => {
    const at = placeOf(shownPrices(APPLE).dates, '2026-04-10');
    const lines = linesTo(apple, at + 0.9);
    expect(pointsOf(lines.before)).toHaveLength(apple.first + 1);
    expect(pointsOf(lines.since)).toHaveLength(at - apple.first + 1);
    // Into the first plan, and not into the ones after it.
    const inside = pointsOf(lines.inside);
    expect(inside).toHaveLength(at - apple.spans[0].a + 1);
    expect(inside.at(-1)[0]).toBeCloseTo(apple.line[at][0], 0);
    expect(lines.at).toEqual(apple.line[at]);
    expect(linesTo(apple, apple.first)).toMatchObject({ since: '', inside: '' });
    expect(pointsOf(linesTo(apple, apple.last).inside)).toHaveLength(apple.spans.reduce((sum, span) => sum + span.b - span.a + 1, 0));
  });
  it('writes a path with one decimal', () => {
    expect(pathOf([[0, 1.26], [10.04, 2]])).toBe('M0 1.3L10 2');
    expect(pathOf([])).toBe('');
  });
});

describe('a habit’s own pictures', () => {
  const visits = APPLE.notes.find((note) => note.id === 'average').proof.visits;
  it('a visit comes down to its average and ends over or under it', () => {
    const strip = visitStrip(visits, 326, 150);
    expect(strip.cells).toHaveLength(11);
    for (const { visit, before, after, end, left, wide } of strip.cells) {
      // The two lines meet on the day it came back, and the dot stands where the last one ends.
      expect(pointsOf(before).at(-1)).toEqual(pointsOf(after)[0]);
      expect(pointsOf(after).at(-1)).toEqual(end);
      expect(pointsOf(before)).toHaveLength(7);
      expect(end[1] < strip.line).toBe(visit.path.at(-1) > 0);
      expect(left + wide).toBeLessThan(326.2);
    }
    expect(strip.years.map((year) => year.text)).toEqual(['2021', '2022', '2023', '’24', '’25', '’26']);
  });
  it('shows the last sixteen of many, and survives a path of one or two days', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ day: DAYS[i * 20], result: 'held', pct: 3, path: [1, 2] }));
    const strip = visitStrip(many, 326, 150);
    expect(strip.cells).toHaveLength(MOST_VISITS);
    expect(strip.cells.at(-1).visit).toBe(many[29]);
    for (const cell of [...strip.cells, ...visitStrip([{ day: '2026-01-02', result: 'held', pct: 0, path: [0] }], 326, 150).cells]) expect(pointsOf(cell.after).at(-1)).toEqual(cell.end);
  });
  it('a move too large for its room stops at the edge of it', () => {
    const [cell] = visitStrip([{ day: '2026-01-02', result: 'held', pct: 40, path: [40, 0, -40] }], 326, 150).cells;
    for (const [, y] of [...pointsOf(cell.before), ...pointsOf(cell.after)]) expect(y >= 27 && y <= 126).toBe(true);
  });
  it('a move stands over the line or under it, and only the largest each way has its number', () => {
    const moves = [{ day: '2025-01-30', pct: -0.7 }, { day: '2025-05-01', pct: 3.2 }, { day: '2025-07-31', pct: -7.4 }, { day: '2026-01-29', pct: 0.5 }];
    const { columns, line, years } = moveColumns(moves, 326, 150);
    for (const { move, bar } of columns) expect(move.pct > 0 ? bar.top + bar.tall <= line : bar.top >= line).toBe(true);
    expect(columns.map((column) => column.number !== null)).toEqual([false, true, true, false]);
    expect(columns[1].number.top).toBeLessThan(columns[1].bar.top);
    expect(columns[2].number.top).toBeGreaterThanOrEqual(columns[2].bar.top + columns[2].bar.tall);
    // A bar is as tall as its move is large, from the one line.
    expect(columns[2].bar.tall / columns[1].bar.tall).toBeCloseTo(7.4 / 3.2, 0);
    expect(columns.map((column) => column.month)).toEqual(['Jan', 'May', 'Jul', 'Jan']);
    expect(years.map((year) => year.text)).toEqual(['2025', '2026']);
  });
  it('keeps every number and name inside, with one move or with twenty', () => {
    for (const seed of seeds(60)) {
      const roll = dice(seed);
      const w = [230, 326, 480][seed % 3];
      const moves = Array.from({ length: roll.int(1, 20) }, (_, i) => ({ day: DAYS[i * 30], pct: roll.int(-240, 240) / 10 || 0.1 }));
      const { columns } = moveColumns(moves, w, 150);
      columns.forEach((column) => {
        expect(column.bar.top >= 17 && column.bar.top + column.bar.tall <= 104, `seed ${seed}: a bar from ${column.bar.top}, ${column.bar.tall} tall`).toBe(true);
        if (column.number) expect(column.left + column.number.left >= -0.1 && column.left + column.number.left + 35 <= w + 1, `seed ${seed}: a number outside`).toBe(true);
      });
      const named = columns.filter((column) => column.month);
      if (named.length > 1) expect(named[1].left - named[0].left).toBeGreaterThanOrEqual(26);
    }
  });
  it('a year’s column starts from nothing, so its height is its number', () => {
    const proof = APPLE.notes.find((note) => note.id === 'microsoft').proof;
    const { columns, even, bottom } = yearColumns(proof.years, proof.even.value, 326, 150);
    const unit = columns[0].bar.tall / columns[0].value;
    for (const column of columns) expect(column.bar.tall).toBeCloseTo(unit * column.value, 0);
    expect(bottom - even).toBeCloseTo(unit * 50, 0);
    expect(columns.map((column) => column.last)).toEqual([false, false, false, false, false, true]);
  });
});

describe('the picture of one plan', () => {
  const say = (kind, price, day) => COPY[kind](`$${price.toFixed(2)}`, day && dayText(day));
  const draw = (prices, plan, proof, w = 326, h = 156) => planPicture({ prices, plan, proof, w, h, say, reportWord: COPY.report });
  const planOf = (id) => APPLE.plans.find((plan) => plan.id === id);
  const sold = APPLE.notes.find((note) => note.id === 'sold').proof;

  it('shows where we came in and left, and the day that came after', () => {
    const picture = draw(APPLE.prices, planOf('first'), sold);
    expect(picture.words.map((word) => word.text)).toEqual(['In $251.49', 'Out $270.71', '$312.51 on May 28']);
    expect(picture.dots.map((dot) => dot.own)).toEqual([true, true, false]);
    expect(picture.report.x).toBeGreaterThan(picture.dots[1].x);
    expect(pointsOf(picture.inside)).toHaveLength(placeOf(APPLE.prices.dates, '2026-04-28') - placeOf(APPLE.prices.dates, '2026-03-23') + 1);
    expect(pointsOf(picture.before)).toHaveLength(9);
    // A day after it that is the day it ended has no word of its own.
    expect(draw(APPLE.prices, planOf('first'), { ...sold, later: '2026-04-28' }).words).toHaveLength(2);
  });
  it('no word stands on the price or on the dotted line of a report, where there is room beside them', () => {
    const clear = (picture) => {
      const points = pointsOf(picture.before + picture.inside + picture.after);
      for (const word of picture.words) {
        const [left, right] = [word.left, word.left + word.text.length * 7];
        expect(points.filter(([x, y]) => x > left && x < right && y > word.top && y < word.top + 15), word.text).toEqual([]);
        if (picture.report) expect(right < picture.report.x || left > picture.report.x, `${word.text} on the report`).toBe(true);
      }
    };
    for (const note of APPLE.notes.filter((one) => one.proof?.kind === 'plan')) clear(draw(APPLE.prices, planOf(note.proof.planId), note.proof));
    // A report on the day we left: its line runs through the place where that price stands first.
    clear(draw(APPLE.prices, planOf('first'), { kind: 'plan', planId: 'first', report: '2026-04-28' }));
  });
  it('a plan that still runs goes to the last day, with nothing sold', () => {
    const picture = draw(APPLE.prices, { ...planOf('third'), to: null, exit: null }, { kind: 'plan', planId: 'third' });
    expect(picture.words.map((word) => word.text)).toEqual(['In $316.22']);
    expect(picture.after).toBe('');
    expect(pointsOf(picture.inside).at(-1)[0]).toBeCloseTo(326 - 9, 0);
  });
  it('shows no day after the one it is cut at', () => {
    const { dates } = APPLE.prices;
    const cut = draw(APPLE.prices, planOf('first'), { ...sold, until: '2026-05-04' });
    // May 28 had not come: neither its word nor its dot is there, and the line ends on May 4.
    expect(cut.words.map((word) => word.text)).toEqual(['In $251.49', 'Out $270.71']);
    expect(cut.dots).toHaveLength(2);
    expect(cut.report).not.toBeNull();
    expect(pointsOf(cut.after)).toHaveLength(placeOf(dates, '2026-05-04') - placeOf(dates, '2026-04-28') + 1);
    expect(draw(APPLE.prices, planOf('first'), { ...sold, until: '2026-04-28' }).report).toBeNull();
  });
  it('leaves out a word that has no free place, the last one first', () => {
    const low = draw(APPLE.prices, planOf('first'), { ...sold, later: '2026-04-29' }, 150, 62);
    expect(low.words.length).toBeLessThan(3);
    expect(low.words[0].text).toBe('In $251.49');
    expect(low.dots).toHaveLength(3);
  });
  it('keeps its words inside and apart, whatever the plan and its days', () => {
    for (const seed of seeds(400)) {
      const roll = dice(seed);
      const prices = pricesOf(roll);
      const n = prices.dates.length;
      const a = roll.int(0, n - 1);
      const b = Math.min(n - 1, a + roll.int(0, 60));
      const runs = roll.next() < 0.2;
      const any = () => prices.dates[roll.int(0, n - 1)];
      const some = (key) => (roll.next() < 0.5 ? { [key]: any() } : {});
      const plan = { id: 'p', from: prices.dates[a], to: runs ? null : prices.dates[b], entry: prices.closes[a], exit: runs ? null : prices.closes[b] };
      const [w, h] = [[250, 80], [326, 156], [326, 190], [460, 190]][seed % 4];
      const picture = draw(prices, plan, { kind: 'plan', planId: 'p', ...some('since'), ...some('report'), ...some('later'), ...some('until') }, w, h);
      const boxes = picture.words.map((word) => boxOf(word, word.text.length * 7 + 2, 15));
      if (picture.report) boxes.push({ left: picture.report.left, top: 0, right: picture.report.left + 68, bottom: 15 });
      boxes.forEach((one, i) => {
        expect(one.left >= -0.1 && one.right <= w + 0.1 && one.top >= -0.1 && one.bottom <= h - 16, `seed ${seed}: a word outside (${JSON.stringify(one)})`).toBe(true);
        boxes.slice(i + 1).forEach((other) => expect(apart(one, other), `seed ${seed}: a word on another`).toBe(true));
      });
      for (const [x, y] of pointsOf(picture.before + picture.inside + picture.after)) expect(x >= 0 && x <= w && y >= 0 && y <= h).toBe(true);
      for (const dot of picture.dots) expect(dot.x >= 0 && dot.x <= w && dot.y >= 0 && dot.y <= h).toBe(true);
    }
  });
});
