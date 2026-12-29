// src/components/CommandCenter/hub/monitorDrawings.test.js
//
// Monitoring in tabs — where each thing stands in a picture (monitorDrawings.js), on the server's own answers and at every width the open row
// can have. What is held here is what a person would see go wrong: a word on the agent, two names on each other, a mark on the wrong day, a
// place outside its box. Whether real letters fit is measured in a browser, which this file does not do.

import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import { IDEA_PICTURES } from '../../../data/ideaPictures';
import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { calendarDaysBetween } from './activityDates';
import { builtPlacesOf, dayWordOf, formOf, gapPlacesOf, GAUGE, insideOf, mindPlacesOf, monthPlacesOf, pricePlacesOf, scenePlacesOf, tourFrameAt, tourMomentOf, tourOf, widthOf, wrongPlacesOf } from './monitorDrawings';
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
    for (const width of [292, 332, 362, 759]) {
      const form = formOf(width);
      const { marks, ...rest } = monthPlacesOf(form);
      expect(rest).toEqual({ box: null, beside: 8, gap: 3, room: null });
      // seven days with 1 px on either side of a day's marks, and their six gaps, fill the slide
      expect(7 * (marks + 2) + 6 * 3).toBeCloseTo(form.picture, 6);
    }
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

describe('the idea\'s pictures on one ground line', () => {
  const ALL = Object.keys(IDEA_PICTURES);
  const [PREMISE, LINK] = [{ id: 'premise' }, { id: 'link' }];
  const named = (ids) => ids.map((id) => ({ id, label: id }));
  /** Every drawing at every place it can have, with the parts a plan can have there. */
  const SCENES = ALL.flatMap((id, i) => {
    const [next, after] = [ALL[(i + 17) % ALL.length], ALL[(i + 31) % ALL.length]];
    return [[[id], []], [[id], [LINK]], [[id], [PREMISE, LINK]], [[id, next], [LINK]], [[id, next], [PREMISE, LINK]], [[id, next, after], [PREMISE, LINK]], [[id, next, after], [PREMISE]]];
  });
  const boxOf = ({ id, x, top }, scale) => { const [left, right] = IDEA_PICTURES[id].box; return { from: x + left * scale, to: x + right * scale, top }; };
  /** Half of a badge: its mark alone on a phone, with its words on a wide row. */
  const halfOf = (form) => (form.isPhone ? 18 : (widthOf('Has a source', 13) + 47) / 2);

  it('every drawing at every place, at every width: whole inside its room, and none on the next one or on its name', () => {
    for (const form of FORMS) for (const [ids, parts] of SCENES) {
      const { width, height, floor, scale, stations } = scenePlacesOf({ pictures: named(ids), parts }, form);
      const at = `${ids.join(' ')} with ${parts.length} at ${form.width}`;
      const boxes = stations.map((one) => boxOf(one, scale));
      expect([width, stations.map((one) => one.id), boxes.every((box) => box.from >= -0.5 && box.to <= width + 0.5 && floor + box.top >= 0), height > floor], at).toEqual([form.picture, ids, true, true]);
      for (let i = 1; i < boxes.length; i += 1) {
        const [one, next] = [stations[i - 1], stations[i]];
        expect([boxes[i - 1].to < boxes[i].from, one.middle + one.most / 2 < next.middle - next.most / 2], at).toEqual([true, true]);
      }
      expect(stations.every((one) => one.middle - one.most / 2 >= -0.5 && one.middle + one.most / 2 <= width + 0.5), at).toBe(true);
    }
  });
  it('a badge and its wire for each part and no other, whole inside the room; on a wide row a badge lies on no picture', () => {
    for (const form of FORMS) for (const [ids, parts] of SCENES) {
      const { width, floor, scale, stations, badges } = scenePlacesOf({ pictures: named(ids), parts }, form);
      const at = `${ids.join(' ')} with ${parts.map((one) => one.id).join(' ')} at ${form.width}`;
      const half = halfOf(form);
      expect(badges.map((one) => one.part), at).toEqual(parts);
      for (const { x, y, points } of badges) {
        expect([inside(x, half, width - half), floor + y - 17 >= 0, y < 0], at).toEqual([true, true, true]);
        for (const [px, py] of points ?? []) expect([inside(px, 0, width), py > -floor && py < 0], at).toEqual([true, true]);
        if (!form.isPhone) for (const box of stations.map((one) => boxOf(one, scale))) expect(x + half <= box.from + 0.5 || x - half >= box.to - 0.5 || y + 17 <= box.top + 0.5, `${at}: ${x} ${y} on ${JSON.stringify(box)}`).toBe(true);
      }
    }
  });
  it('the second part\'s wire reaches the company, the first part\'s stands before it, and a light runs the way the idea does', () => {
    for (const form of FORMS) {
      const ends = (ids, parts) => { const places = scenePlacesOf({ pictures: named(ids), parts }, form); return [places.stations, Object.fromEntries(places.badges.map((one) => [one.part.id, one]))]; };
      const near = (point, wire) => Math.abs(point[0] - wire[0]) < 0.2 && Math.abs(point[1] - wire[1]) < 0.2;
      // Three pictures: a wire between each two.
      const [three, both] = ends(['ships', 'drinks', 'clothing'], [PREMISE, LINK]);
      expect([near(both.premise.points[0], three[0].right), near(both.premise.points.at(-1), three[1].left), near(both.link.points[0], three[1].right), near(both.link.points.at(-1), three[2].left)], `${form.width}`).toEqual([true, true, true, true]);
      // Two: the first part's badge stands over the first picture, on a wire that carries no light.
      const [two, over] = ends(['ships', 'drinks'], [PREMISE, LINK]);
      expect([over.premise.x, over.premise.y < two[0].top, over.premise.points, near(over.link.points[0], two[0].right), near(over.link.points.at(-1), two[1].left)], `${form.width}`).toEqual([two[0].middle, true, null, true, true]);
      // The company alone: one at each side of it.
      const [[company], beside] = ends(['ships'], [PREMISE, LINK]);
      expect([beside.premise.x < company.middle, beside.link.x > company.middle, near(beside.premise.points.at(-1), company.left), near(beside.link.points[0], company.right)], `${form.width}`).toEqual([true, true, true, true]);
      for (const { points } of [both.premise, both.link, over.link, beside.premise, beside.link]) expect(points.every((point, i) => i === 0 || point[0] > points[i - 1][0]), `${form.width}`).toBe(true);
    }
  });
  it('as large as the approved drawing has them, a little smaller where three badges with words need the room, and never under 0.8 on a wide row', () => {
    const scaleOf = (count, width) => scenePlacesOf({ pictures: named(ALL.slice(0, count)), parts: [PREMISE, LINK].slice(count === 1 ? 2 : 0) }, formOf(width)).scale.toFixed(2);
    expect([1, 2, 3].map((count) => scaleOf(count, 1124))).toEqual(['1.02', '1.02', '1.02']);
    expect([1, 2, 3].map((count) => scaleOf(count, 932))).toEqual(['1.02', '1.02', '0.85']);
    expect([1, 2, 3].map((count) => scaleOf(count, 772))).toEqual(['1.02', '0.98', '0.92']);
    expect([1, 2, 3].map((count) => scaleOf(count, 390))).toEqual(['1.00', '0.74', '0.52']);
    for (const form of FORMS.filter((one) => !one.isPhone)) for (const [ids, parts] of SCENES) expect(scenePlacesOf({ pictures: named(ids), parts }, form).scale).toBeGreaterThanOrEqual(0.8);
  });
});

describe('what is still open, as a gap between two pictures', () => {
  it('two circles and a ring between them, all whole in their room and none on another', () => {
    for (const form of FORMS) {
      const { width, height, y, r, ring, left, middle, right } = gapPlacesOf(form);
      expect([left - r >= 0, left + r < middle - ring, middle + ring < right - r, right + r <= width, y - r >= 0, y + r < height], `${form.width}`).toEqual([true, true, true, true, true, true]);
      expect(left + right).toBeCloseTo(width, 1);
    }
  });
  it('every drawing stands whole in its circle, its middle on the circle\'s, on a line that ends at the circle', () => {
    for (const id of Object.keys(IDEA_PICTURES)) for (const r of [30, 60, 84]) {
      const { box: [left, right, top] } = IDEA_PICTURES[id];
      const { scale, x, y, ground } = insideOf(id, r);
      const corners = [[left, 0], [right, 0], [left, top], [right, top]].map(([cx, cy]) => Math.hypot(x + cx * scale, y + cy * scale));
      expect([Math.max(...corners) < r * 0.9, Math.max(...corners) - Math.min(...corners) < 0.5, y > 0], `${id} in ${r}`).toEqual([true, true, true]);
      expect(Math.hypot(ground, y), `${id} in ${r}`).toBeCloseTo(r, 0);
    }
  });
});

it('the days of every example are real ones, so a place is never worked out from nothing', () => {
  for (const name of NAMES) { const slide = wrongSlideOf(W[name]); if (slide.start) expect(calendarDaysBetween(slide.start, W[name].today), name).toBeGreaterThanOrEqual(0); }
});
