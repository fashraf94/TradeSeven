// src/components/Research/Notebook/notebookGeometry.test.js
//
// Where things go in the notebook's pictures. A real notebook puts its notes and plans anywhere, so besides the sample these draw a few hundred
// made-up ones (from fixed seeds) and hold every picture to the same rules: nothing outside its room, no word on another, no later day shown.

import { describe, expect, it } from 'vitest';
import { APPLE, FIRST_LOOK } from './__fixtures__/appleNotebook.js';
import { NOTEBOOK_COPY as COPY } from './notebookCopy.js';
import { MONTHS, dayText, notebookOn, placeOf, playPoints, shownPrices } from './notebookModel.js';
import { MOST_VISITS, linesIn, linesTo, monthTicks, moveColumns, pathOf, placeWords, playPicture, visitStrip, yearColumns, yearPicture } from './notebookGeometry.js';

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
  it('a word goes to the other side of its point where it would stand nearer to one that is not its own', () => {
    const top = (others) => placeWords([{ ...word('a', 100, 60), others }], { w: 200, bottom: 120 })[0].top;
    expect([top([]), top([[100, 90]]), top([[100, 52]]), top([[20, 60], [100, 52]])]).toEqual([38, 38, 67, 67]);
    // Where every free place is nearer to another one it takes such a place: that is better than no word.
    const others = Array.from({ length: 21 }, (_, i) => [i * 10, 84]);
    expect(placeWords([{ ...word('a', 100, 60), others }], { w: 200, bottom: 120, taken: [{ left: 0, top: 0, right: 200, bottom: 58 }] })[0]).toEqual({ text: 'a', left: 70, top: 67, clash: false });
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
  it('a free place is taken however many lines run through it, before one that covers a hair of another word', () => {
    // A thin post stands over and under the point; each place beside it is crossed by a line that goes up and down through all of it.
    const taken = [{ left: 99, top: 0, right: 101, bottom: 120 }];
    const thick = (from) => Array.from({ length: 24 }, (_, i) => [from + 4 * i, i % 2 ? 0 : 120]);
    const [free] = placeWords([word('a', 100, 60)], { w: 200, bottom: 120, taken, lines: [thick(0), thick(106)] });
    expect([free.clash, free.left + 60 <= 99 || free.left >= 101]).toEqual([false, true]);
  });
  it('a word that finds no free place takes none from the next one', () => {
    // The left half is taken, and there is one row: the wide word has no room in the right half, the narrow one behind it has.
    const taken = [{ left: 0, top: 0, right: 50, bottom: 40 }];
    const [wide, narrow] = placeWords([word('a', 75, 30, 60), word('b', 75, 30, 40)], { w: 100, bottom: 25, taken });
    expect([wide.clash, narrow.clash, narrow.left >= 50]).toEqual([true, false, true]);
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
  it('leave out a month whose name would not fit at the right', () => {
    expect(monthTicks(['2026-01-30', '2026-02-02', '2026-03-02'], (i) => 5 + i * 45, 100, 44)).toEqual([{ x: 50, text: 'Feb' }]);
  });
  it('where none begins that has room, the one it starts in says when it was', () => {
    expect(monthTicks(['2026-01-30', '2026-02-02'], (i) => 5 + i * 90, 100, 44)).toEqual([{ x: 5, text: 'Jan' }]);
    expect(monthTicks(['2026-06-02', '2026-06-03'], (i) => 5 + i * 45, 100, 44)).toEqual([{ x: 5, text: 'Jun' }]);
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
  it('a pin keeps off the stem of the one beside it, where there is another place', () => {
    // Two notes, a day apart. The price falls 24 px the day after them: the first place under the second one is on the line, the next one over it
    // would stand on the first one’s stem. The second one over the line costs more than the second one under it.
    const closes = Array.from({ length: 200 }, (_, i) => ({ 5: 0, 150: 100 }[i] ?? (i > 31 ? 30 : 50)));
    const { pins: [first, second], line } = yearPicture({ dates: DAYS.slice(0, 200), closes, since: DAYS[0], plans: [], notes: [{ id: 'a', day: DAYS[30] }, { id: 'b', day: DAYS[31] }], w: 358, h: 176 });
    expect([first.head - line[30][1], second.head - line[31][1]].map(Math.round)).toEqual([-24, 41]);
  });
  it('what a plan came to is left out where there is no free place for it', () => {
    const { dates } = shownPrices(APPLE);
    const plans = Array.from({ length: 14 }, (_, i) => ({ id: `p${i}`, from: dates[60], to: dates[62 + (i % 2)], movePct: i }));
    const { results, pins, r } = draw({ ...APPLE, plans }, { w: 460, h: 160, big: true });
    expect(results.length).toBeGreaterThan(2);
    expect(results.length).toBeLessThan(14);
    const boxes = [...results.map((result) => boxOf(result, 46, 16)), ...pins.map((pin) => ({ left: pin.x - r, right: pin.x + r, top: pin.head - r, bottom: pin.head + r }))];
    boxes.slice(0, results.length).forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(apart(a, b)).toBe(true)));
  });
  it('a note that comes in later moves none of the others: of a later day wherever it stands in the list, of the same day behind them', () => {
    for (const seed of seeds(60)) {
      const roll = dice(seed);
      const prices = pricesOf(roll, roll.int(20, 120));
      const n = prices.dates.length;
      const notes = Array.from({ length: roll.int(1, 11) }, (_, i) => ({ id: `n${i}`, day: prices.dates[roll.int(0, n - 2)] }));
      const places = (list) => Object.fromEntries(yearPicture({ ...prices, since: prices.dates[0], plans: [], notes: list, w: 358, h: 176 }).pins.map((pin) => [pin.id, pin.head]));
      const last = notes.map((note) => note.day).sort().at(-1);
      for (const list of [[{ id: 'late', day: prices.dates.at(-1) }, ...notes], [...notes, { id: 'late', day: last }]]) {
        const { late, ...others } = places(list);
        expect(late).toBeGreaterThan(0);
        expect(others, `seed ${seed}`).toEqual(places(notes));
      }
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
    // One that came to nothing, and is over, has its number as the others do.
    expect(draw({ ...APPLE, plans: [{ ...APPLE.plans[2], movePct: 0 }] }, { w: 708, h: 242, big: true }).results.map((result) => result.pct)).toEqual([0]);
  });
  it('what a long plan came to goes along its line to a free place, where the middle of it is full of pins', () => {
    const dates = DAYS.slice(0, 120);
    const closes = dates.map((_, i) => 100 + 3 * Math.sin(i / 2));
    const notes = Array.from({ length: 26 }, (_, i) => ({ id: `n${i}`, day: dates[47 + i] }));
    const { results: [result], pins } = yearPicture({ dates, closes, since: dates[0], plans: [{ id: 'p', from: dates[5], to: dates[115], movePct: 12.4 }], notes, w: 708, h: 242, big: true });
    const [left, right] = [Math.min(...pins.map((pin) => pin.x)), Math.max(...pins.map((pin) => pin.x))];
    expect(result.left > right || result.left + 46 < left).toBe(true);
  });
  it('names the first look only while nothing is pinned, and at its own day', () => {
    expect(apple.cap).toBeNull();
    const first = draw(FIRST_LOOK);
    expect(first.cap.text).toBe('Your first look');
    expect(first.cap.left).toBeGreaterThan(0);
    expect(first.first).toBe(first.last);
    // Months later, with still no note: the words stand where the first look was, not at today’s price.
    const later = draw({ ...APPLE, notes: [], plans: [] });
    const { dates } = shownPrices(APPLE);
    expect(dates[later.first]).toBe('2026-03-20');
    expect([later.cap.x, later.cap.y]).toEqual(later.line[later.first].map((v) => expect.closeTo(v, 0)));
    expect(later.cap.left).toBeLessThan(later.cap.x + 10);
    expect(later.cap.left + 15 * 6.3).toBeLessThan(later.line[later.last][0] - 100);
  });
  it('what a plan came to and the words at the first look stand clear of each other', () => {
    // A first look on March 23, a plan from the day after it, and no note yet: both want the place over the same days.
    const until = placeOf(APPLE.prices.dates, '2026-05-11') + 1;
    const young = { ...APPLE, since: '2026-03-23', today: '2026-05-11', prices: { dates: APPLE.prices.dates.slice(0, until), closes: APPLE.prices.closes.slice(0, until) }, notes: [], plans: [{ id: 'p', from: '2026-03-24', to: '2026-03-27', movePct: -1.1 }] };
    const pictures = [['young', draw(young, { w: 729, h: 342, big: true })]];
    for (const seed of seeds(80)) {
      const roll = dice(seed);
      const prices = pricesOf(roll);
      const day = () => prices.dates[roll.int(0, prices.dates.length - 1)];
      const plans = Array.from({ length: roll.int(1, 5) }, (_, i) => { const [from, to] = [day(), day()].sort(); return { id: `p${i}`, from, to, movePct: roll.int(-90, 90) / 10 }; });
      pictures.push([`seed ${seed}`, yearPicture({ ...prices, since: day(), plans, notes: [], w: 560 + 10 * (seed % 30), h: 150 + 10 * (seed % 15), big: true, cap: 'Your first look' })]);
    }
    for (const [which, { cap, results }] of pictures) for (const result of results) expect(apart(boxOf(cap, 15 * 6.3, 15), boxOf(result, 46, 16)), which).toBe(true);
    expect(pictures[0][1].results).toHaveLength(1);
  });
  it('a plan that was over before the prices begin has no place in the picture', () => {
    const prices = shownPrices(APPLE);
    const { dates } = prices;
    const long = { id: 'long', from: '2025-12-01', to: dates[5], movePct: 4 };
    const old = { id: 'old', from: '2025-12-01', to: '2026-01-15', movePct: 9 };
    const big = draw({ ...APPLE, prices, since: '2025-12-01', plans: [old, long, ...APPLE.plans] }, { w: 708, h: 242, big: true });
    expect(big.spans.map((span) => [span.id, span.a, span.b]).slice(0, 2)).toEqual([['long', 0, 5], ['first', placeOf(dates, '2026-03-23'), placeOf(dates, '2026-04-28')]]);
    expect(big.results.map((result) => result.pct)).not.toContain(9);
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
        // The months’ names are the lowest 14 pixels.
        expect(a.left >= 0 && a.right <= w + 0.1 && a.top >= 0 && a.bottom <= h - 14, `seed ${seed}: a number outside`).toBe(true);
        words.slice(i + 1).forEach((b) => expect(apart(a, b), `seed ${seed}: a number on another`).toBe(true));
      });
      for (const month of picture.months) expect(month.x >= 0 && month.x <= w - 26).toBe(true);
      if (picture.cap) expect(picture.cap.left + 15 * 6.3 <= w + 0.1 && picture.cap.top + 15 <= h - 14, `seed ${seed}: the first look’s words`).toBe(true);
    }
  });
  it('draws the line up to a day and no further', () => {
    const { dates } = shownPrices(APPLE);
    const at = placeOf(dates, '2026-04-10');
    const on = (picture, i) => linesTo(picture, i, dates[i]);
    const lines = linesTo(apple, at + 0.9, dates[at]);
    expect(pointsOf(lines.before)).toHaveLength(apple.first + 1);
    expect(pointsOf(lines.since)).toHaveLength(at - apple.first + 1);
    // Into the first plan, and not into the ones after it.
    const inside = pointsOf(lines.inside);
    expect(inside).toHaveLength(at - apple.spans[0].a + 1);
    expect(inside.at(-1)[0]).toBeCloseTo(apple.line[at][0], 0);
    expect(lines.at).toEqual(apple.line[at]);
    expect(on(apple, apple.first)).toMatchObject({ since: '', inside: '' });
    // The day we came in, and a plan of one day, are a dot of that line: two points on one place.
    const [x, y] = apple.line[apple.spans[0].a].map((v) => expect.closeTo(v, 0));
    expect(pointsOf(on(apple, apple.spans[0].a).inside)).toEqual([[x, y], [x, y]]);
    const day = draw({ ...APPLE, plans: [{ ...APPLE.plans[0], to: APPLE.plans[0].from }] });
    expect(pointsOf(on(day, day.last).inside)).toEqual([[x, y], [x, y]]);
    expect(pointsOf(on(apple, apple.last).inside)).toHaveLength(apple.spans.reduce((sum, span) => sum + span.b - span.a + 1, 0));
  });
  it('says whether we owned it on a day: from the one we came in on to the one we left on', () => {
    const { dates } = shownPrices(APPLE);
    const owned = (picture, day) => linesTo(picture, placeOf(dates, day), day).owned;
    // In on March 23 and out on April 28.
    expect(['2026-03-20', '2026-03-23', '2026-04-27', '2026-04-28', '2026-04-29', '2026-12-30'].map((day) => owned(apple, day))).toEqual([false, true, true, true, false, false]);
    const open = draw({ ...APPLE, plans: [{ ...APPLE.plans[2], to: null, exit: null, movePct: null }] });
    expect([open.spans[0].from, '2026-12-30'].map((day) => owned(open, day))).toEqual([true, true]);
  });
  it('a plan is there from the day it began, also where that day has no price', () => {
    // Followed on a Saturday: its place is Friday's, and on Friday it had not begun.
    const { dates } = shownPrices(APPLE);
    const [friday, saturday] = ['2026-04-10', '2026-04-11'];
    const at = placeOf(dates, friday);
    const picture = draw({ ...APPLE, plans: [{ ...APPLE.plans[0], from: saturday }] });
    expect([friday, saturday].map((day) => pointsOf(linesTo(picture, at, day).inside).length)).toEqual([0, 2]);
  });
  it('writes a path with one decimal', () => {
    expect(pathOf([[0, 1.26], [10.04, 2]])).toBe('M0 1.3L10 2');
    expect(pathOf([])).toBe('');
    expect([174, 173, 48, 10, 900].map((h) => linesIn(h, 24, 8))).toEqual([7, 7, 2, 1, 8]);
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
    const many = Array.from({ length: 30 }, (_, i) => ({ day: DAYS[i * 20], result: 'held', pct: 9, path: [1, 9] }));
    const strip = visitStrip(many, 326, 150);
    expect(strip.cells).toHaveLength(MOST_VISITS);
    expect(strip.cells.at(-1).visit).toBe(many[29]);
    // It says that there were more, and leaves those words a row of their own.
    expect([strip.cut, visitStrip(many.slice(0, 16), 326, 150).cut]).toEqual([true, false]);
    for (const cell of strip.cells) for (const [, y] of [...pointsOf(cell.before), ...pointsOf(cell.after)]) expect(y).toBeGreaterThanOrEqual(43);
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
    // One that prints as 0.0% is neither: a thin mark under the line, also where no move is larger.
    const [still] = moveColumns([{ day: '2025-01-30', pct: 0.04 }, { day: '2025-05-01', pct: 3 }], 326, 150).columns;
    expect([still.up, still.bar.tall]).toEqual([false, 2]);
    const small = moveColumns([0, 0.04, -0.04, 0].map((pct, i) => ({ day: DAYS[20 * i], pct })), 326, 150).columns;
    expect(small.map((column) => [column.up, column.bar.tall, column.number])).toEqual(Array(4).fill([false, 2, null]));
  });
  it('one number each way, on the last of two moves that are as large', () => {
    const numbered = (...pcts) => moveColumns(pcts.map((pct, i) => ({ day: DAYS[20 * i], pct })), 300, 150).columns.map((column) => column.number !== null);
    expect(numbered(4.2, 4.2, 1, -3.1, -0.5, -3.1)).toEqual([false, true, false, false, false, true]);
  });
  it('a bar keeps its width where its column is narrow', () => {
    const moves = (n) => Array.from({ length: n }, (_, i) => ({ day: DAYS[i * 15], pct: 1 }));
    const years = (n) => Array.from({ length: n }, (_, i) => ({ year: 2000 + i, value: 60 }));
    const wide = (picture) => { const [{ bar, wide: column, left }] = picture.columns; return [bar.wide, bar.left + bar.wide <= column, left]; };
    expect([wide(moveColumns(moves(8), 326, 150)), wide(yearColumns(years(6), 50, 326, 150))]).toEqual([[22, true, 0], [24, true, 0]]);
    for (const n of [20, 30, 45]) for (const picture of [moveColumns(moves(n), 326, 150), yearColumns(years(n), 50, 326, 150)]) {
      const [bar, inside] = wide(picture);
      expect([bar >= 0.59 * (326 / n), inside], `${n} columns`).toEqual([true, true]);
    }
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
  it('a year’s number stands over its column, or over the line of a coin flip where that one would run through it', () => {
    const { columns, even } = yearColumns([30, 44, 45, 49, 51, 62].map((value, i) => ({ year: 2021 + i, value })), 50, 326, 150);
    const over = columns.map(({ bar, number }) => bar.top - number);
    expect([over[0], over[4], over[5]]).toEqual([18, 18, 18]);
    for (const { value, number } of columns) expect(number + 15 <= even || number >= even + 1.5, `${value}: from ${number}, and the line at ${even}`).toBe(true);
    for (const { number } of columns.slice(1, 3)) expect(number).toBeCloseTo(even - 18, 0);
  });
  it('a year has two digits where its column has no room for four', () => {
    const names = (count, w) => yearColumns(Array.from({ length: count }, (_, i) => ({ year: 2015 + i, value: 60 })), 50, w, 150).columns.map((column) => column.name);
    expect(names(6, 326)).toEqual(['2015', '2016', '2017', '2018', '2019', '2020']);
    expect(names(12, 326).slice(0, 2)).toEqual(['’15', '’16']);
    expect([names(10, 310)[0], names(10, 300)[0]]).toEqual(['2015', '’15']);
  });
  it('and where two digits have none, every second year has its name or every third, the last one always', () => {
    const names = (count, w) => yearColumns(Array.from({ length: count }, (_, i) => ({ year: 2011 + i, value: 60 })), 50, w, 150).columns.map((column) => column.name);
    expect(names(13, 260)).not.toContain('');
    expect(names(14, 260)).toEqual(['', '’12', '', '’14', '', '’16', '', '’18', '', '’20', '', '’22', '', '’24']);
    expect(names(27, 260).slice(-7)).toEqual(['’31', '', '', '’34', '', '', '’37']);
  });
  it('where two numbers would touch, only a year with a name has its number', () => {
    const columns = (count) => yearColumns(Array.from({ length: count }, (_, i) => ({ year: 2011 + i, value: 60 })), 50, 260, 150).columns;
    // Two digits are 14.4 wide at their size: seventeen of them stand beside each other there.
    expect(columns(17).filter(({ number }) => number === null)).toEqual([]);
    for (const count of [18, 27, 40]) {
      expect(columns(count).map(({ number }) => number !== null)).toEqual(columns(count).map(({ name }) => name !== ''));
      const told = columns(count).filter(({ number }) => number !== null).map(({ left, wide }) => left + wide / 2);
      for (const [i, at] of told.slice(1).entries()) expect(at - told[i]).toBeGreaterThan(14.5);
    }
  });
});

describe('the picture of one plan', () => {
  const say = ({ kind, price, day }) => COPY[kind](`$${price.toFixed(2)}`, dayText(day));
  const draw = (prices, plan, proof, w = 326, h = 156) => playPicture({ prices, points: playPoints({ ...proof, planId: plan.id }, { plans: [plan], prices }), since: proof.since, w, h, say, reportWord: COPY.report });
  const planOf = (id) => APPLE.plans.find((plan) => plan.id === id);
  const sold = APPLE.notes.find((note) => note.id === 'sold').proof;

  it('shows where we came in and left, and the day that came after', () => {
    const picture = draw(APPLE.prices, planOf('first'), sold);
    expect(picture.words.map((word) => word.text)).toEqual(['In $251.49', 'Out $270.71', '$312.51 on May 28']);
    expect(picture.dots.map((dot) => dot.own)).toEqual([true, true, false]);
    expect(picture.report.x).toBeGreaterThan(picture.dots[1].x);
    // From the price we came in at, through every close while we were in, to the price we left at.
    expect(pointsOf(picture.inside)).toHaveLength(placeOf(APPLE.prices.dates, '2026-04-28') - placeOf(APPLE.prices.dates, '2026-03-23') + 2);
    expect(pointsOf(picture.before)).toHaveLength(9);
    expect(pointsOf(picture.after)[0]).toEqual(pointsOf(picture.inside).at(-1));
    // A day after it that is the day it ended has no word of its own.
    expect(draw(APPLE.prices, planOf('first'), { ...sold, later: '2026-04-28' }).words).toHaveLength(2);
    // The day before it that the note speaks of is in the picture, with some days before that one.
    expect(pointsOf(draw(APPLE.prices, planOf('second'), { since: '2026-04-30' }).before)).toHaveLength(placeOf(APPLE.prices.dates, '2026-06-02') - placeOf(APPLE.prices.dates, '2026-04-30') + 9);
  });
  it('stands at our own prices, which need not be the closes of those days', () => {
    const at = (entry, exit, more = {}) => draw(APPLE.prices, { ...planOf('first'), entry, exit, ...more }, {});
    const [low, high] = [at(240, 300), at(251.49, 270.71)];
    // $240 is under every close here and $300 is over them all: the picture makes room for both.
    for (const { dots, inside } of [low, high]) expect([pointsOf(inside)[0], pointsOf(inside).at(-1)]).toEqual(dots.map(({ x, y }) => [x, y]));
    const heights = pointsOf(low.before + low.inside + low.after).map(([, y]) => y);
    expect([low.dots[0].y, low.dots[1].y]).toEqual([Math.max(...heights), Math.min(...heights)]);
    expect([low.dots[0].y, low.dots[1].y]).toEqual([156 - 38, 28]);
    // In and out on one day: one stroke, from one price to the other.
    const day = at(251, 254, { to: '2026-03-23' });
    expect(pointsOf(day.inside)).toEqual(day.dots.map(({ x, y }) => [x, y]));
    expect(day.dots[0].x).toBe(day.dots[1].x);
    // Out today, with no price of today yet: the last close was still ours.
    const { dates } = APPLE.prices;
    const today = draw(APPLE.prices, { ...planOf('third'), from: dates.at(-4), to: '2026-12-31', exit: 350 }, {});
    expect(pointsOf(today.inside)).toHaveLength(6);
  });
  it('no close from before we came in is ours, also while the day we came in has none', () => {
    // In today at $345, and the last price there is, $339.98, is yesterday's. Then in and out today: one stroke between our two prices.
    const now = (more) => draw(APPLE.prices, { id: 'p', from: '2026-12-31', to: null, entry: 345, exit: null, ...more }, {});
    for (const { inside, dots } of [now({}), now({ to: '2026-12-31', exit: 347 })]) expect(pointsOf(inside)).toEqual(dots.map(({ x, y }) => [x, y]));
    // In on a Saturday: Friday's close was not ours, Monday's was.
    const weekend = draw(APPLE.prices, { id: 'p', from: '2026-04-11', to: '2026-04-14', entry: 262, exit: 259 }, {});
    expect(pointsOf(weekend.inside)).toHaveLength(3);
  });
  it('no word stands nearer to the point of another one than to its own, where a place at its own is free', () => {
    const { dates, closes } = APPLE.prices;
    const far = ({ left, top, text }, { x, y }) => Math.hypot(Math.max(left - x, 0, x - left - text.length * 7 - 2), Math.max(top - y, 0, y - top - 15));
    const wrong = [];
    for (const days of [0, 1, 2, 6]) for (const [w, h] of [[326, 156], [358, 190]]) for (let i = 10; i < dates.length - 20; i += 9) for (const pct of [-1.5, -0.5, 0.5, 1.5]) for (const later of [null, dates[i + days + 12]]) {
      const plan = { id: 'p', from: dates[i], to: dates[i + days], entry: closes[i] * (1 - pct / 200), exit: closes[i + days] * (1 + pct / 200) };
      const { words, dots } = draw(APPLE.prices, plan, { later }, w, h);
      if (words.length !== dots.length || words.some((word, k) => dots.some((dot) => far(word, dots[k]) > far(word, dot) + 0.15))) wrong.push([plan.from, days, pct, `${w}x${h}`, later]);
    }
    expect(wrong).toEqual([]);
    // Nor where the line of the price runs through most of the places at its own: what a word says counts for more than how well it reads.
    const plan = { id: 'p', from: '2026-09-30', to: '2026-10-29', entry: 326.36, exit: 355.89 };
    const { words, dots } = draw(APPLE.prices, plan, { later: '2026-11-16' }, 358, 190);
    expect(words[2].text).toBe('$352.78 on Nov 16');
    expect(far(words[2], dots[2])).toBeLessThan(far(words[2], dots[1]));
  });
  it('leaves out no word that has a free place', () => {
    const plan = { id: 'p', from: '2026-07-02', to: '2026-07-31', entry: 308.63, exit: 308.91 };
    expect(draw(APPLE.prices, plan, { later: '2026-08-28' }, 326, 180).words.map((word) => word.text)).toEqual(['In $308.63', 'Out $308.91', '$319.70 on Aug 28']);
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
  it('shows no day after the last price there is', () => {
    const { dates } = APPLE.prices;
    const on = (day) => { const then = notebookOn(APPLE, day); return draw(then.prices, then.plans[0], sold); };
    // On May 4 the 28th had not come: neither its word nor its dot is there, and the line ends on May 4.
    const cut = on('2026-05-04');
    expect(cut.words.map((word) => word.text)).toEqual(['In $251.49', 'Out $270.71']);
    expect(cut.dots).toHaveLength(2);
    expect(cut.report).not.toBeNull();
    expect(pointsOf(cut.after)).toHaveLength(placeOf(dates, '2026-05-04') - placeOf(dates, '2026-04-28') + 1);
    // A report that is still to come has no line, and none that stands on the last price in its place.
    expect(on('2026-04-28').report).toBeNull();
    expect(draw(APPLE.prices, planOf('third'), { report: '2027-01-28' }).report).toBeNull();
    // While we are in, nothing is sold.
    expect(on('2026-04-27').words.map((word) => word.text)).toEqual(['In $251.49']);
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
      // A day it speaks of may be one that has not come.
      const any = (most) => DAYS[roll.int(0, most)];
      const some = (key, most = n + 30) => (roll.next() < 0.5 ? { [key]: any(most) } : {});
      // At the close on some days, and up to a tenth from it on others.
      const near = (close) => Math.round(100 * close * (roll.next() < 0.5 ? 1 : 0.9 + roll.next() * 0.2)) / 100;
      const plan = { id: 'p', from: prices.dates[a], to: runs ? null : prices.dates[b], entry: near(prices.closes[a]), exit: runs ? null : near(prices.closes[b]) };
      const [w, h] = [[250, 80], [326, 156], [326, 190], [460, 190]][seed % 4];
      const proof = { kind: 'plan', ...some('since', n - 1), ...some('report'), ...some('later') };
      const picture = draw(prices, plan, proof, w, h);
      const came = (day) => Boolean(day) && day <= prices.dates.at(-1);
      expect(picture.report !== null, `seed ${seed}: its report on ${proof.report}`).toBe(came(proof.report));
      expect(picture.dots, `seed ${seed}: a later day, ${proof.later}`).toHaveLength(1 + Number(!runs) + Number(came(proof.later) && (runs || proof.later > plan.to)));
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
