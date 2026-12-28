// src/components/CommandCenter/hub/monitorDrawings.test.js
//
// Monitoring in tabs — where each thing stands in a picture (monitorDrawings.js), on the server's own answers and at every width the open row
// can have. What is held here is what a person would see go wrong: a word on the agent, two names on each other, a mark on the wrong day, a
// place outside its box. Whether real letters fit is measured in a browser, which this file does not do.

import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { calendarDaysBetween } from './activityDates';
import { builtPlacesOf, dayWordOf, formOf, GAUGE, mindPlacesOf, monthPlacesOf, picturePlacesOf, pricePlacesOf, tourFrameAt, tourMomentOf, tourOf, widthOf, wrongPlacesOf } from './monitorDrawings';
import { builtSlideOf, ideaSlideOf, mindOf, priceSlideOf, wrongSlideOf } from './monitorModel';

const { worlds: W } = await readWorlds(service, net);
const NAMES = Object.keys(W);
/** The open row at 320, 360, 390 and 820 px, with the menu open at 1280 and 1440, at 1280, at the two edges of a form, at 1440, and as drawn. */
const WIDTHS = [292, 332, 362, 388, 560, 692, 759, 760, 764, 772, 776, 923, 924, 932, 1124];
const FORMS = WIDTHS.map(formOf);
const inside = (v, least, most) => v >= least - 0.01 && v <= most + 0.01;

describe('the three forms', () => {
  it.each([
    [292, true, true, 112, 262], [332, true, true, 112, 302], [362, true, false, 134, 332], [388, true, false, 134, 358], [759, true, false, 134, 729],
    [760, false, false, 134, 710], [772, false, false, 134, 722], [923, false, false, 134, 873], [924, false, false, 190, 874], [932, false, false, 190, 882],
  ])('a row of %i px', (width, isPhone, isNarrow, agent, picture) => expect(formOf(width)).toEqual({ width, isPhone, isNarrow, agent, picture }));
  it('before the row was measured it is a phone\'s, with the smallest agent it has', () => expect(formOf(null)).toMatchObject({ isPhone: true, isNarrow: false, agent: 134 }));
});

describe('the words around the agent', () => {
  const rows = NAMES.filter((name) => W[name].panel.check !== null).map((name) => [name, mindOf(W[name])]);
  const span = (word, width) => { const own = Math.min(word.most, widthOf(word.text, 12.5) + 38); return word.side === 'left' ? [word.edge, word.edge + own] : [width - word.edge - own, width - word.edge]; };

  it.each(rows)('%s: every word inside the box, beside the agent and off every other, at every width', (_name, words) => {
    for (const form of FORMS) {
      const places = mindPlacesOf(words, form);
      expect(places.words.map((one) => one.id)).toEqual(words.map((one) => one.id));
      for (const word of places.words) {
        const [from, to] = span(word, places.width);
        const at = `${word.text} at ${form.width}`;
        expect(from, at).toBeGreaterThanOrEqual(0);
        expect(to, at).toBeLessThanOrEqual(places.width);
        // It stops before the ring at its own height, and never passes the middle.
        const off = Math.abs(word.y - places.middle[1]);
        const chord = off < places.ring ? Math.sqrt(places.ring ** 2 - off ** 2) : 0;
        if (word.side === 'left') expect(to, at).toBeLessThanOrEqual(places.middle[0] - chord - 5.9); else expect(from, at).toBeGreaterThanOrEqual(places.middle[0] + chord + 5.9);
        expect(places.words.filter((other) => other !== word && other.side === word.side && Math.abs(other.y - word.y) < 30), at).toEqual([]);
        // A word on the right of a wide row keeps the row's own margin.
        if (!form.isPhone && word.side === 'right') expect(word.edge, at).toBeGreaterThanOrEqual(12);
      }
      // The whole ring stands in the box, so what a word says never lies on it.
      expect(places.height, `${form.width}`).toBeGreaterThanOrEqual(places.middle[1] + places.ring);
    }
  });
  it('the agent stands in the exact middle of a phone', () => {
    for (const form of FORMS.filter((one) => one.isPhone)) { const places = mindPlacesOf(mindOf(W.quiet), form); expect([places.width, places.middle]).toEqual([form.width - 2, [(form.width - 2) / 2, 74]]); }
  });
  it('a company\'s name without room beside the agent gives way to its symbol, and to nothing else', () => {
    const text = (width, id, row = {}) => mindPlacesOf(mindOf({ ...W.quiet, row: { ...W.quiet.row, ...row } }), formOf(width)).words.find((one) => one.id === id).text;
    expect([text(932, 'report'), text(362, 'report'), text(292, 'report')]).toEqual(['Quanta Services\' report', 'PWR\'s report', 'PWR\'s report']);
    expect([text(772, 'report'), text(362, 'report', { name: 'Eaton Corporation PLC' })]).toEqual(['Quanta Services\' report', 'Eaton\'s report']);
    const long = { name: 'Universal Health Realty Income Trust', symbol: 'UHT' };
    expect([text(932, 'report', long), text(772, 'report', long), text(362, 'report', long)]).toEqual(['UHT\'s report', 'UHT\'s report', 'UHT\'s report']);
    expect(text(292, 'test')).toBe('The plan\'s test');
  });
  it('a thread runs from its word to the agent\'s middle, and the light\'s points lie on it', () => {
    const { words, middle } = mindPlacesOf(mindOf(W.quiet), formOf(932));
    for (const word of words) {
      expect(word.points).toHaveLength(9);
      expect(word.points.at(-1)).toEqual([middle[0], middle[1]]);
      expect(word.path.startsWith(`M${word.points[0].join(' ')}C`)).toBe(true);
      expect(word.points[0][1]).toBe(word.y);
      expect(word.side === 'left' ? word.points[0][0] < middle[0] : word.points[0][0] > middle[0]).toBe(true);
    }
  });
  it('the way a word lies from the agent never jumps from one end of the count to the other', () => {
    for (const form of FORMS) for (const { side, angle } of mindPlacesOf(mindOf(W.quiet), form).words) expect(side === 'left' ? inside(angle, -250, -90) : inside(angle, -90, 70), `${side} ${angle}`).toBe(true);
  });
  it('fewer than four words take the first places, and none leaves the box without a word empty of an error', () => {
    expect(mindPlacesOf([], formOf(362)).words).toEqual([]);
    expect(mindPlacesOf(mindOf(W.quiet).slice(1, 3), formOf(362)).words.map((one) => one.side)).toEqual(['right', 'left']);
  });
});

describe('the tour of the words', () => {
  it('each has its time once, and the first stands at the end; one word alone has no tour', () => {
    const tour = tourOf(3);
    expect([0, 3399, 3400, 6800, 10199, 10200].map((t) => tourFrameAt(tour, t))).toEqual([{ lit: 0, ended: false }, { lit: 0, ended: false }, { lit: 1, ended: false }, { lit: 2, ended: false }, { lit: 2, ended: false }, { lit: 0, ended: true }]);
    expect([tour.end, tourMomentOf(tour, 2), tourOf(1), tourOf(0)]).toEqual([10200, 6800, null, null]);
  });
});

describe('the health\'s gauge', () => {
  it('three stretches of one circle around the hand\'s own middle, in the order of the states', () => {
    const ends = GAUGE.arcs.flatMap((arc) => { const [x0, y0] = arc.slice(1).split('A')[0].split(' ').map(Number); const [x1, y1] = arc.split(' ').slice(-2).map(Number); return [[x0, y0], [x1, y1]]; });
    for (const [x, y] of ends) expect(Math.hypot(x - 60, y - 66)).toBeCloseTo(46, 1);
    expect(ends.map(([x]) => x)).toEqual([...ends.map(([x]) => x)].sort((a, b) => a - b));
    expect(Object.keys(GAUGE.hands)).toEqual(['holding', 'strained', 'broken']);
    // Each hand points into its own stretch.
    const [holds, strains, breaks] = Object.values(GAUGE.hands);
    expect([holds[0] < 60, strains[0] === 60, breaks[0] > 60]).toEqual([true, true, true]);
  });
});

describe('what proves it wrong', () => {
  const slides = NAMES.map((name) => [name, wrongSlideOf(W[name])]).filter(([, slide]) => slide.start !== null);
  const dots = (path) => [...path.matchAll(/M([\d.]+) /g)].map((m) => Number(m[1]));

  it.each(slides)('%s: every mark on its own day and inside the box, today between what has passed and what has not', (_name, slide) => {
    for (const form of FORMS) {
      const places = wrongPlacesOf(slide, form);
      const { width, start, end, today, line, count } = places;
      const all = [...dots(places.past), ...dots(places.ahead)];
      for (const x of [...all, start.x, end?.x ?? 0, today?.x ?? 0]) expect(inside(x, 0, width), `${x} of ${width}`).toBe(true);
      expect(all).toEqual([...all].sort((a, b) => a - b));
      if (today) { for (const x of dots(places.past)) expect(x).toBeLessThanOrEqual(today.x); for (const x of dots(places.ahead)) expect(x).toBeGreaterThan(today.x); }
      expect(line[0]).toBe(start.x);
      if (count) expect(inside(count.x, form.isPhone ? 78 : 112, width - (form.isPhone ? 78 : 112))).toBe(true);
      // Exactly one of the two: a day to go to, or a line that goes on.
      expect((places.open === null) === (slide.end !== null)).toBe(true);
    }
  });
  it('a day stands where its calendar days put it: half of the way is half of the line', () => {
    const { start, end, today } = wrongPlacesOf({ start: '2026-12-22', today: '2026-12-29', end: { kind: 'report', day: '2027-01-05' }, closed: ['2026-12-25', '2027-01-01'], count: { days: '7 days' } }, formOf(932));
    expect([start.x, today.x, end.x, end.isLast]).toEqual([32, (32 + 846) / 2, 846, true]);
  });
  it('the dots are the weekdays between without the closed days, and never the end\'s own day', () => {
    const slide = { start: '2026-12-22', today: '2026-12-29', end: { kind: 'report', day: '2027-01-05' }, closed: ['2026-12-25', '2027-01-01'], count: null };
    const { past, ahead } = wrongPlacesOf(slide, formOf(932));
    // Dec 23, 24, 28, 29 up to today, then Dec 30, 31 and Jan 4.
    expect([dots(past).length, dots(ahead).length]).toEqual([4, 3]);
  });
  it('a day that has passed stands on the line with today at its end, and today\'s own mark is left out where another says the day', () => {
    const passed = wrongPlacesOf(wrongSlideOf(W.test_date_passed), formOf(362));
    expect([passed.end.isLast, passed.end.x < passed.today.x, passed.today.x]).toEqual([false, true, 312]);
    const slide = { start: '2026-12-22', today: '2026-12-22', end: { kind: 'report', day: '2027-01-05' }, closed: [], count: null };
    expect(wrongPlacesOf(slide, formOf(362)).today).toBeNull();
    expect(wrongPlacesOf({ ...slide, today: '2027-01-05' }, formOf(362))).toMatchObject({ today: null, end: { isLast: true, x: 312 } });
  });
  it('with no day to go to, today stands half way and the line goes on from it; on the follow\'s own day it goes on from there', () => {
    const slide = { start: '2026-12-22', today: '2026-12-30', end: null, closed: [], count: null };
    expect(wrongPlacesOf(slide, formOf(932))).toMatchObject({ line: [32, 439], open: [439, 882], end: null, today: { x: 439 } });
    expect(wrongPlacesOf({ ...slide, today: '2026-12-22' }, formOf(932))).toMatchObject({ line: [32, 32], open: [32, 882], today: null });
  });
  it('an ended plan has its end last, no today, and nothing ahead', () => {
    const places = wrongPlacesOf(wrongSlideOf(W.ended_test), formOf(932));
    expect([places.today, places.ahead, places.end.isLast, places.line[1] === places.end.x, places.count]).toEqual([null, '', true, true, null]);
  });
  it('a calendar that was not read leaves the follow out, and no known day at all leaves no drawing', () => {
    expect(wrongPlacesOf({ start: null, today: '2026-12-30', end: { kind: 'answer', day: '2027-01-29' }, closed: [], count: null }, formOf(362))).toMatchObject({ start: null, end: { isLast: true } });
    expect(wrongPlacesOf({ start: null, today: '2026-12-30', end: null, closed: [], count: null }, formOf(362))).toBeNull();
  });
});

describe('the price', () => {
  const shown = NAMES.map((name) => [name, priceSlideOf(W[name])]).filter(([, slide]) => slide.isShown);

  it.each(shown)('%s: both lines, the scale and the names inside the box, and never two names on each other', (_name, slide) => {
    for (const form of FORMS) {
      const places = pricePlacesOf(slide, form);
      const { top, foot, left, right, width, scale, names } = places;
      for (const path of [places.stock, places.fund].filter(Boolean)) for (const [, x, y] of path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)) expect([inside(Number(x), left, right), inside(Number(y), top, foot)]).toEqual([true, true]);
      expect(inside(scale.length, 2, 7), `${scale.length} lines`).toBe(true);
      expect(scale.filter((one) => one.isZero)).toHaveLength(1);
      if (names.length === 2) expect(Math.abs(names[0].y - names[1].y)).toBeGreaterThanOrEqual(17.99);
      for (const name of names) { expect(inside(name.y, top - 0.01, foot + 0.01)).toBe(true); expect(right + 11 + widthOf(name.text, form.isPhone ? 12.5 : 14), `${name.text} at ${form.width}`).toBeLessThanOrEqual(width + 1); }
      expect(places.marks.map((mark) => slide.series[mark.at].day)).toEqual(slide.checks.filter((day) => slide.series.some((one) => one.day === day)));
    }
  });
  const of = (stock, fund, form = formOf(932)) => pricePlacesOf({ series: stock.map((v, i) => ({ day: `2026-12-${22 + i}`, stock: v, fund: fund[i] })), stock: 'Quanta Services', symbol: 'PWR', fund: 'XLI', fundName: 'Sector fund', checks: [] }, form);
  it('the scale always holds zero and steps evenly, by the server\'s own hyphen for a minus', () => {
    expect(of([0, 18, 42], [0, 5, 9]).scale.map((one) => one.text)).toEqual(['0', '+1%', '+2%', '+3%', '+4%']);
    expect(of([0, -4, 3], [0, 2, -6]).scale.map((one) => one.text)).toEqual(['-1%', '-0.5%', '0', '+0.5%']);
    expect(of([0, 400], [0, 10]).scale.map((one) => one.text)).toEqual(['0', '+10%', '+20%', '+30%', '+40%']);
    expect(of([0, -90], [0, -80]).scale.map((one) => one.text)).toEqual(['-8%', '-6%', '-4%', '-2%', '0']);
  });
  it('a day without a number leaves a gap, and a day alone in its line is a dot', () => {
    const { stock, fund, dots, placeOf } = of([0, null, 5, 7], [0, 1, 2, 3]);
    expect([stock.match(/M/g).length, stock.match(/L/g).length, fund.match(/M/g).length]).toEqual([2, 1, 1]);
    expect([dots.stock.length, dots.fund.length, placeOf(1).y]).toEqual([1, 0, null]);
    const first = of([0], [0]);
    expect([first.dots.stock, first.dots.fund.length, first.days]).toEqual([[{ x: 52, y: first.placeOf(0).y }], 1, [{ at: 0, x: 52, anchor: 'start' }]]);
  });
  it('the names: the stock\'s symbol where its name has no room, the fund by its symbol on a phone, and the higher line\'s name on top', () => {
    const [wide, phone] = [of([0, 5], [0, 40]), of([0, 40], [0, 41], formOf(362))];
    expect(wide.names.map((one) => one.text)).toEqual(['PWR', 'Sector fund']);
    expect(phone.names.map((one) => one.text)).toEqual(['PWR', 'XLI']);
    expect(phone.names[0].y > phone.names[1].y).toBe(true);
    expect(pricePlacesOf({ series: [{ day: '2026-12-22', stock: 3, fund: null }], stock: 'Eaton', symbol: 'ETN', fund: null, fundName: 'Sector fund', checks: ['2026-12-22', '2026-12-30'] }, formOf(932))).toMatchObject({ fund: null, names: [{ id: 'stock', text: 'Eaton' }], marks: [{ at: 0 }] });
  });
  it('the days: the first and the last always, and one between them only where its name has room beside both', () => {
    const days = (count, width) => of(Array.from({ length: count }, (_, i) => i), Array.from({ length: count }, () => 0), formOf(width)).days;
    expect(days(6, 292).map((one) => [one.at, one.anchor])).toEqual([[0, 'start'], [5, 'end']]);
    expect(days(6, 932).map((one) => [one.at, one.anchor])).toEqual([[0, 'start'], [3, 'middle'], [5, 'end']]);
    expect(days(3, 292)).toHaveLength(3);
    for (const { width } of FORMS) for (let count = 2; count < 40; count += 1) {
      const places = days(count, width);
      for (let i = 1; i < places.length; i += 1) expect(places[i].x - places[i - 1].x, `${count} days at ${width}`).toBeGreaterThanOrEqual(66);
    }
  });
  it('a place across the box gives the nearest day, and never one that is not there', () => {
    const places = of([0, 1, 2, 3, 4], [0, 1, 2, 3, 4]);
    expect([0, places.left / places.width, places.placeOf(2).x / places.width, places.right / places.width, 1].map(places.dayAt)).toEqual([0, 0, 2, 4, 4]);
    expect(of([0], [0]).dayAt(0.7)).toBe(0);
  });
});

describe('what has built up', () => {
  const slides = NAMES.map((name) => [name, builtSlideOf(W[name])]).filter(([, slide]) => slide.isShown);

  it.each(slides)('%s: the marks from the follow on, a finger apart, on the level\'s line and inside the box', (_name, slide) => {
    for (const form of FORMS) {
      const places = builtPlacesOf(slide, form);
      const xs = places.marks.map((one) => one.x);
      expect(places.marks[0].mark.kind).toBe('followed');
      expect(places.marks.at(-1).mark).toBe(slide.marks.at(-1));
      for (const [i, x] of xs.entries()) { expect(inside(x, 18, places.width - 18), `${x} of ${places.width}`).toBe(true); if (i) expect(x - xs[i - 1]).toBeGreaterThanOrEqual(43.99); }
      for (const { mark, at } of places.marks) expect(slide.marks[at]).toBe(mark);
      expect(places.y).toBe(places.levels.find((one) => one.id === slide.level).y);
      expect(places.line[0]).toBe(xs[0]);
      expect(inside(places.line[1], xs.at(-1), places.width)).toBe(true);
    }
  });
  it('more than fit: the follow and the newest ones stand, each still the one it is in the list', () => {
    const marks = Array.from({ length: 30 }, (_, i) => ({ day: `d${i}`, kind: i ? 'check' : 'followed' }));
    const [phone, wide] = [formOf(362), formOf(932)].map((form) => builtPlacesOf({ level: 'supported', marks }, form));
    expect([phone.marks.length, wide.marks.length]).toEqual([7, 16]);
    expect(phone.marks.map((one) => one.at)).toEqual([0, 24, 25, 26, 27, 28, 29]);
  });
  it('the levels stand over each other, thin lowest; and a level it does not know draws nothing', () => {
    const { levels } = builtPlacesOf({ level: 'thin', marks: [{ kind: 'followed' }] }, formOf(932));
    expect([levels.map((one) => one.id), levels[0].y > levels[1].y && levels[1].y > levels[2].y]).toEqual([['thin', 'supported', 'well'], true]);
    expect(builtPlacesOf({ level: null, marks: [] }, formOf(932))).toBeNull();
  });
});

describe('the calendar\'s month', () => {
  it('the box beside it on a wide row and none on a phone; a word has room in a day from 880 px', () => {
    expect([292, 362, 759].map((width) => monthPlacesOf(formOf(width)))).toEqual(Array(3).fill({ box: null, beside: 8, gap: 3, room: null }));
    expect([760, 772, 879].map((width) => { const { box, room } = monthPlacesOf(formOf(width)); return [box, room]; })).toEqual(Array(3).fill([312, null]));
    for (const width of [880, 923, 932, 1124]) {
      const form = formOf(width);
      const { box, beside, gap, room } = monthPlacesOf(form);
      // five days, two narrower ones, their six gaps and the box fill the slide, with 5 px on either side of a day's word
      expect(5 * (room.week + 10) + 2 * (room.weekend + 10) + 6 * gap + beside + box).toBeCloseTo(form.picture, 6);
      expect([box, room.weekend < room.week, room.week > 70]).toEqual([262, true, true]);
    }
  });
  it('a word stands on two lines where it has to; a company\'s name on one, or its symbol; and nothing where none fits', () => {
    const { room } = monthPlacesOf(formOf(880));
    expect(['Followed', 'Check', 'Report day', 'Jobs report', 'Prices (CPI)', 'First check', 'The plan\'s test', 'Closed', 'Fed', 'Plan ended'].map((word) => dayWordOf({ word, short: null }, room.week) !== null)).toEqual(Array(10).fill(true));
    expect(dayWordOf({ word: 'Eaton', short: 'ETN' }, room.week)).toBe('Eaton');
    expect(dayWordOf({ word: 'International Business Machines', short: 'IBM' }, room.week)).toBe('IBM');
    expect(dayWordOf({ word: 'International Business Machines', short: 'IBM.LONGER' }, 30)).toBeNull();
    expect(dayWordOf({ word: 'The plan\'s test', short: null }, 20)).toBeNull();
  });
});

describe('the idea\'s plain picture', () => {
  it('a wire and a badge for each part the plan has: what has to be true on the left, how it reaches the stock on the right', () => {
    for (const form of FORMS) {
      for (const [name, sides] of [['quiet', ['left', 'right']], ['parts_one', ['right']], ['parts_none', []]]) {
        const { parts } = ideaSlideOf(W[name]);
        const places = picturePlacesOf(parts, form);
        expect(places.badges.map((one) => (one.x < places.middle ? 'left' : 'right')), name).toEqual(sides);
        // On a phone a badge is its mark alone, 36 px across; on a wide row it holds its words.
        for (const { x, y, points } of places.badges) { const half = form.isPhone ? 18 : 74; expect([inside(x, half, places.width - half), inside(y, 0, places.height)]).toEqual([true, true]); for (const [px, py] of points) expect([inside(px, 0, places.width), inside(py, 0, places.height)]).toEqual([true, true]); }
      }
    }
  });
  it('a light runs the way the idea does: to the company from what has to be true, and on from the company', () => {
    const { badges, middle } = picturePlacesOf(ideaSlideOf(W.quiet).parts, formOf(932));
    for (const { points, part } of badges) expect(points[0][0] < points.at(-1)[0], part.id).toBe(true);
    expect([badges[0].points.at(-1)[0] < middle, badges[1].points[0][0] > middle]).toEqual([true, true]);
  });
});

it('the days of every example are real ones, so a place is never worked out from nothing', () => {
  for (const name of NAMES) { const slide = wrongSlideOf(W[name]); if (slide.start) expect(calendarDaysBetween(slide.start, W[name].today), name).toBeGreaterThanOrEqual(0); }
});
