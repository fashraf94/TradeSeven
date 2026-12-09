// @vitest-environment node
//
// src/components/IdeaPage/ideaPageSpread.test.js
//
// THE IDEA'S PAGE — the pins, spread along the idea's line (Amendment C, ID-4): the spread's own rows, against the twelve
// sample views and views planted from them.
//
// Plain words only in this file, in names, strings and comments alike (spec RP-16): the app's style scanner reads it.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
// The guard, as the model's rows have it: this file runs in Node and imports the module by its real path, so a
// browser-only dependency in its import graph fails it here. Never mock it.
import { PIN_SPACE, PIN_STEP, PIN_STEPS, spreadPins } from './ideaPageSpread.js';
import { readIdeaView, chartGeometry, pinGeometry, CHART_BOX } from './ideaPageModel.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(HERE, '__fixtures__');
const FILES = readdirSync(FIXTURES).filter((f) => /^ideaView\.\d{2}\..+\.json$/.test(f)).sort();
const SAMPLES = FILES.map((_, k) => k + 1);
const sample = (n) => JSON.parse(readFileSync(path.join(FIXTURES, FILES[n - 1]), 'utf8'));
const planted = (n, plant) => { const v = sample(n); plant(v); return v; };
/** The reader's page of a view that must read without a problem. */
const pageOf = (view) => {
  const read = readIdeaView(view);
  expect(read.problems).toEqual([]);
  return read.page;
};
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const PLOT_WIDTH = CHART_BOX.width - CHART_BOX.padLeft - CHART_BOX.padRight;
/** The session a place stands at, from its x: the model's scale run backwards. */
const sessionAt = (chart, x) => ((x - CHART_BOX.padLeft) / PLOT_WIDTH) * chart.sessions;
/** The drawn idea line's y at session `at`, read here from the model's runs, apart from the module's own reading; or null. */
function drawnY(chart, at) {
  for (const run of chartGeometry(chart).idea) {
    if (run.length === 1 && run[0].i === at) return run[0].y;
    for (let k = 1; k < run.length; k += 1) {
      const [p, q] = [run[k - 1], run[k]];
      if (p.i <= at && at <= q.i) return p.y + (q.y - p.y) * ((at - p.i) / (q.i - p.i));
    }
  }
  return null;
}
/**
 * The path a pin slides along at session `at` (Amendment D, IE-7), read here apart from the module: the drawn idea line;
 * where no run passes, the level of the last final close at or before `at`, off the model's runs; the zero level before
 * any final close.
 */
function pathY(chart, at) {
  const drawn = drawnY(chart, at);
  if (drawn !== null) return drawn;
  const g = chartGeometry(chart);
  let y = g.zeroY;
  for (const run of g.idea) for (const p of run) if (p.i <= at) y = p.y;
  return y;
}
/** A place on the path at session `at`. */
const onPathAt = (chart, at) => ({ x: CHART_BOX.padLeft + (at / chart.sessions) * PLOT_WIDTH, y: pathY(chart, at) });
/** A flat chart of `sessions`, every close final at one value, its last close at `last`: pins on it differ by x alone. */
const flatView = (sessions, last, pins) => planted(1, (v) => {
  v.chart.sessions = sessions;
  v.chart.points = Array.from({ length: last + 1 }, (_, i) => ({ i, idea: 1, context: 0.5, final: true }));
  v.pins = pins.map(([from, to], k) => ({ kind: 'sold_at_line', from, to, fact: `A sale ${k + 1}` }));
  v.pinsLegend = [{ kind: 'sold_at_line', text: 'Sold at its line' }];
  v.held = { text: 'Not shaken yet', form: 'none' };
  v.nights = [{ ...v.nights[v.nights.length - 1], i: last }];
  v.foot.of = sessions; v.foot.day = last; v.foot.progress = last / sessions;
});
/** A place on the drawn idea line at session `at`, as this file reads the line. */
const onLineAt = (chart, at) => ({ x: CHART_BOX.padLeft + (at / chart.sessions) * PLOT_WIDTH, y: drawnY(chart, at) });
/** Sample 9's chart, whose closes 10 to 13 are not final, with two pins of its own on them. */
const ninePinned = (pins) => planted(9, (v) => {
  v.pins = pins;
  v.pinsLegend = [{ kind: 'sold_at_line', text: 'Sold at its line' }, { kind: 'delisted', text: 'Removed by a delisting' }];
});
/**
 * Sample 9, whose closes 10 to 13 are not final, with its closes 14 to `last` not final too: the foot's day, and the
 * newest night, move to the new last close (IB-18, C-20). Its pins carry no night.
 */
const nineGap = (last, pins) => planted(9, (v) => {
  for (let i = 14; i <= last; i += 1) v.chart.points[i] = { i, idea: null, context: null, final: false };
  v.pins = pins;
  v.pinsLegend = [{ kind: 'sold_at_line', text: 'Sold at its line' }, { kind: 'delisted', text: 'Removed by a delisting' }];
  v.foot.day = last; v.foot.progress = last / v.foot.of;
  v.nights[v.nights.length - 1].i = last;
});
/** Amendment D's first plant (ID-34): closes 10 to 60 not final, a delisting on 40 and a sale on 41, inside the gap. */
const longGap = () => nineGap(60, [
  { kind: 'delisted', from: 40, to: 40, fact: 'A delisting' }, { kind: 'sold_at_line', from: 41, to: 41, fact: 'A sale' },
]);
/** The I2 review's plant (R40): closes 10 to 30 not final, a sale and a delisting both on 30. */
const reviewGap = () => nineGap(30, [
  { kind: 'sold_at_line', from: 30, to: 30, fact: 'A sale' }, { kind: 'delisted', from: 30, to: 30, fact: 'A delisting' },
]);
/** Sample 1 with close 6 not final and two sales on closes 7 and 8: the line does not run from 5 to 7. */
const gapView = () => planted(1, (v) => {
  v.chart.points[6] = { i: 6, idea: null, context: null, final: false };
  v.pins = [{ kind: 'sold_at_line', from: 7, to: 7, fact: 'A sale' }, { kind: 'sold_at_line', from: 8, to: 8, fact: 'Another sale' }];
  v.pinsLegend = [{ kind: 'sold_at_line', text: 'Sold at its line' }];
  v.held = { text: 'Not shaken yet', form: 'none' };
});
/** Views whose pins the spread moves, by name. Most samples move none, so the rows that hold for every pin run here too. */
const MOVING = [
  ['sample 10', () => sample(10)],
  ['twins on one session of sample 1', () => planted(1, (v) => { v.pins = [{ ...v.pins[0], fact: 'The first' }, { ...v.pins[0], fact: 'Its twin' }]; })],
  ['two sales 5.5 sessions apart on a flat line', () => flatView(64, 40, [[20, 20], [25, 26]])],
  ['two sales past a close of sample 1 that is not final', gapView],
  ['a delisting on 10 and a sale on 11 of sample 9', () => ninePinned([
    { kind: 'delisted', from: 10, to: 10, fact: 'A delisting' }, { kind: 'sold_at_line', from: 11, to: 11, fact: 'A sale' },
  ])],
  ['a sale and a delisting on 13 of sample 9', () => ninePinned([
    { kind: 'sold_at_line', from: 13, to: 13, fact: 'A sale' }, { kind: 'delisted', from: 13, to: 13, fact: 'A delisting' },
  ])],
  ['a delisting on 40 and a sale on 41 of sample 9, its closes 10 to 60 not final', longGap],
  ['a sale and a delisting on 30 of sample 9, its closes 10 to 30 not final', reviewGap],
];

const PINNED = SAMPLES.filter((n) => { const p = readIdeaView(sample(n)).page; return p.chart !== null && p.pins.length > 1; });

describe('the spread: its measures', () => {
  it('two pins stand 30 of the box\'s units apart at the least; a pin slides back a quarter of a session a step, 80 steps at the most', () => {
    expect([PIN_SPACE, PIN_STEP, PIN_STEPS]).toEqual([30, 0.25, 80]);
  });
  it('the samples with two pins or more are 3, 10 and 11, and only sample 10\'s pins move', () => {
    expect(PINNED).toEqual([3, 10, 11]);
    const moved = PINNED.filter((n) => {
      const page = pageOf(sample(n));
      return JSON.stringify(spreadPins(page.pins, page.chart)) !== JSON.stringify(pinGeometry(page.pins, page.chart).map(({ x, y }) => ({ x, y })));
    });
    expect(moved).toEqual([10]);
  });
});

describe('the spread: the samples', () => {
  it.each(PINNED)('sample %i: every two pins stand at least 30 units apart, each against every other', (n) => {
    const page = pageOf(sample(n));
    const at = spreadPins(page.pins, page.chart);
    expect(at).toHaveLength(page.pins.length);
    for (let a = 0; a < at.length; a += 1) for (let b = a + 1; b < at.length; b += 1) expect(apart(at[a], at[b]), `pins ${a} and ${b}`).toBeGreaterThanOrEqual(PIN_SPACE);
  });
  it('sample 10: its pins stand at sessions 7, 10.25, 12.25, 15.5 and 17.5, its first three moved back from 8.5, 11.5 and 13', () => {
    const page = pageOf(sample(10));
    const at = spreadPins(page.pins, page.chart);
    expect(page.pins.map((p) => p.from / 2 + p.to / 2)).toEqual([8.5, 11.5, 13, 15.5, 17.5]);
    expect(at.map((p) => sessionAt(page.chart, p.x))).toEqual([7, 10.25, 12.25, 15.5, 17.5].map((s) => expect.closeTo(s, 9)));
    // Measured against the next pin alone, as the design does, the first would stay at 8.5 and the second stop at 11:
    // the first and third would then stand under 30 units apart. The last two stand where the model puts them.
    const model = pinGeometry(page.pins, page.chart);
    expect(at.slice(3)).toEqual(model.slice(3).map(({ x, y }) => ({ x, y })));
  });
  // The samples that draw pins: with none there would be nothing to check (the planted views' first row holds them).
  it.each(SAMPLES.filter((n) => { const p = readIdeaView(sample(n)).page; return p.chart !== null && p.pins.length > 0; }))('sample %i: each pin stands where the model puts it, or on the path at a quarter session', (n) => {
    const page = readIdeaView(sample(n)).page;
    const at = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    expect(at).toHaveLength(page.pins.length);
    at.forEach((p, k) => {
      if (p.x === model[k].x && p.y === model[k].y) return;
      const s = sessionAt(page.chart, p.x);
      expect(Math.abs(s * 4 - Math.round(s * 4)), `pin ${k} at session ${s}`).toBeLessThan(1e-9);
      expect(p.y, `pin ${k}`).toBeCloseTo(pathY(page.chart, Math.round(s * 4) / 4), 9);
    });
  });
  it.each(SAMPLES)('sample %i: the latest pin never moves, and no pin moves forward', (n) => {
    const page = readIdeaView(sample(n)).page;
    if (page.chart === null) { expect(spreadPins(page.pins, page.chart)).toEqual([]); return; }
    const at = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    if (at.length) expect(at[at.length - 1]).toEqual({ x: model[model.length - 1].x, y: model[model.length - 1].y });
    at.forEach((p, k) => expect(p.x, `pin ${k}`).toBeLessThanOrEqual(model[k].x));
  });
});

describe('the spread: views whose pins move', () => {
  it.each(MOVING)('%s: a pin moved, and each pin stands where the model puts it or on the path at a quarter session', (_name, make) => {
    const page = pageOf(make());
    const at = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    const moved = at.filter((p, k) => p.x !== model[k].x || p.y !== model[k].y);
    expect(moved.length).toBeGreaterThan(0);
    for (const p of moved) {
      const s = sessionAt(page.chart, p.x);
      expect(Math.abs(s * 4 - Math.round(s * 4)), `a pin at session ${s}`).toBeLessThan(1e-9);
      expect(p.y, `a pin at session ${s}`).toBeCloseTo(pathY(page.chart, Math.round(s * 4) / 4), 9);
    }
  });
  it.each(MOVING)('%s: no pin is drawn on a session the path does not pass, from the entry\'s close to the last close (IE-7)', (_name, make) => {
    const page = pageOf(make());
    const last = page.chart.points[page.chart.points.length - 1].i;
    for (const p of spreadPins(page.pins, page.chart)) {
      const s = sessionAt(page.chart, p.x);
      expect(s, 'a place before the entry').toBeGreaterThanOrEqual(-1e-9);
      expect(s, 'a place past the last close').toBeLessThanOrEqual(last + 1e-9);
    }
  });
  it.each(MOVING)('%s: the latest pin never moves, no pin moves forward, and every two stand at least 30 units apart', (_name, make) => {
    const page = pageOf(make());
    const at = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    expect(at).toHaveLength(model.length);
    expect(at[at.length - 1]).toEqual({ x: model[model.length - 1].x, y: model[model.length - 1].y });
    at.forEach((p, k) => expect(p.x, `pin ${k}`).toBeLessThanOrEqual(model[k].x));
    expect(at.some((p, k) => p.x < model[k].x)).toBe(true);
    for (let a = 0; a < at.length; a += 1) for (let b = a + 1; b < at.length; b += 1) expect(apart(at[a], at[b]), `pins ${a} and ${b}`).toBeGreaterThanOrEqual(PIN_SPACE);
  });
});

describe('the spread: planted views', () => {
  // The IE-7 row's views never reach the entry (the lens B review's B6); the flat view's row below holds the stop there.
  // This one holds it on a sample's own path: three pins on session 1 of sample 1, whose first two cannot clear the
  // third before the entry's close, and stop there together, on the path, as IE-7 allows.
  it('pins piled by the entry stop at the entry\'s close: none stands before it, the latest stays, and the two stopped share the entry\'s place (IE-7)', () => {
    const page = pageOf(planted(1, (v) => { v.pins = [0, 1, 2].map((k) => { const { night, ...pin } = v.pins[0]; void night; return { ...pin, from: 1, to: 1, fact: `Pin ${k}` }; }); }));
    const at = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    expect(at.map((p) => sessionAt(page.chart, p.x))).toEqual([0, 0, 1].map((s) => expect.closeTo(s, 9)));
    expect(at[0]).toEqual(at[1]);
    expect(at[0].y).toBeCloseTo(pathY(page.chart, 0), 9);
    expect(at[2]).toEqual({ x: model[2].x, y: model[2].y });
  });
  it('with no pin, or one, each pin stands where the model puts it; with no chart, nowhere', () => {
    for (const n of [1, 2, 4, 9]) {
      const page = pageOf(sample(n));
      expect(spreadPins(page.pins, page.chart), `sample ${n}`).toEqual(pinGeometry(page.pins, page.chart).map(({ x, y }) => ({ x, y })));
    }
    expect(spreadPins([], null)).toEqual([]);
    expect(spreadPins(pageOf(sample(6)).pins, null)).toEqual([]);
  });
  it('two pins on one session: the earlier slides back until it stands 30 units from the later, on the drawn line', () => {
    const view = planted(1, (v) => {
      v.pins = [{ ...v.pins[0], fact: 'The first' }, { ...v.pins[0], fact: 'Its twin' }];
    });
    const page = pageOf(view);
    const at = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    expect(model[0]).toEqual(model[1]);
    expect(apart(at[0], at[1])).toBeGreaterThanOrEqual(PIN_SPACE);
    // One step fewer, and it would not yet be clear: it stopped at the first place that is.
    const s = sessionAt(page.chart, at[0].x);
    const before = { x: CHART_BOX.padLeft + ((s + PIN_STEP) / page.chart.sessions) * PLOT_WIDTH, y: drawnY(page.chart, s + PIN_STEP) };
    expect(apart(before, at[1])).toBeLessThan(PIN_SPACE);
    expect(at[0].y).toBeCloseTo(drawnY(page.chart, s), 9);
  });
  // On a flat line of 64 sessions, each session is 5.25 of the plot's 336 units, and every place below is exact.
  it('on a flat line, pins 6 sessions apart (31.5 units) stay, and pins 5.5 apart (28.875) move back one quarter, to 30.1875, and stop', () => {
    const wide = pageOf(flatView(64, 40, [[20, 20], [26, 26]]));
    expect(spreadPins(wide.pins, wide.chart)).toEqual(pinGeometry(wide.pins, wide.chart).map(({ x, y }) => ({ x, y })));
    expect(apart(...pinGeometry(wide.pins, wide.chart))).toBe(31.5);
    const near = pageOf(flatView(64, 40, [[20, 20], [25, 26]]));
    expect(apart(...pinGeometry(near.pins, near.chart))).toBe(28.875);
    const at = spreadPins(near.pins, near.chart);
    expect(sessionAt(near.chart, at[0].x)).toBe(19.75);
    expect(apart(at[0], at[1])).toBe(30.1875);
  });
  // On a flat line of 56 sessions, each session is 6 units: pins 5 sessions apart stand exactly 30 apart.
  it('on a flat line, pins exactly 30 units apart (5 sessions of 56) stay where the model puts them', () => {
    const page = pageOf(flatView(56, 40, [[15, 15], [20, 20]]));
    const model = pinGeometry(page.pins, page.chart);
    expect(apart(model[0], model[1])).toBe(PIN_SPACE);
    expect(spreadPins(page.pins, page.chart)).toEqual(model.map(({ x, y }) => ({ x, y })));
  });
  // On a flat line of 45 sessions, each session is 7.4667 units: pins 4 sessions apart stand 29.87 apart, just short.
  it('on a flat line, pins 29.87 units apart (4 sessions of 45) are not yet clear: the earlier moves back one quarter', () => {
    const page = pageOf(flatView(45, 40, [[10, 10], [14, 14]]));
    const model = pinGeometry(page.pins, page.chart);
    expect(apart(model[0], model[1])).toBeCloseTo(29.8667, 4);
    const at = spreadPins(page.pins, page.chart);
    expect(sessionAt(page.chart, at[0].x)).toBeCloseTo(9.75, 9);
    expect(at[1]).toEqual({ x: model[1].x, y: model[1].y });
  });
  it('a pin never slides past the first close, where the line starts', () => {
    const page = pageOf(flatView(64, 11, [[0, 1], [1, 1]]));
    const at = spreadPins(page.pins, page.chart);
    expect(sessionAt(page.chart, at[0].x)).toBe(0);
    expect(apart(at[0], at[1])).toBeLessThan(PIN_SPACE);
  });
  it('a pin takes 80 steps at the most, and stops where the 80th leaves it', () => {
    // 1024 sessions: 0.328125 units a session, so 80 quarter-session steps move it 6.5625 units, short of clear.
    const page = pageOf(flatView(1024, 100, [[50, 50], [50, 50]]));
    const at = spreadPins(page.pins, page.chart);
    expect(sessionAt(page.chart, at[0].x)).toBe(50 - PIN_STEPS * PIN_STEP);
    expect(apart(at[0], at[1])).toBe(6.5625);
  });
  it('a pin slides through a close that is not final along the level, at the height of the last final close, and stops there once clear (IE-7)', () => {
    const page = pageOf(gapView());
    const at = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    expect(apart(model[0], model[1])).toBeLessThan(PIN_SPACE);
    // No run passes between closes 5 and 7: the path there is the level at close 5's height. The first sale steps back
    // from 7 onto it and stands at 6, clear of the second; one step fewer, at 6.25, it was not. Before Amendment D the
    // steps on the gap placed nothing, and it stood on the line at 5.
    for (const gap of [6.75, 6.5, 6.25, 6]) expect(drawnY(page.chart, gap), `session ${gap}`).toBeNull();
    expect(sessionAt(page.chart, at[0].x)).toBeCloseTo(6, 9);
    expect(at[0].y).toBeCloseTo(drawnY(page.chart, 5), 9);
    expect(apart(at[0], at[1])).toBeGreaterThanOrEqual(PIN_SPACE);
    expect(apart(onPathAt(page.chart, 6.25), at[1])).toBeLessThan(PIN_SPACE);
    expect(at[1]).toEqual({ x: model[1].x, y: model[1].y });
  });
  it('a gap spends no step that places nothing: after a gap of 20 sessions, a pin slides back along its level until clear (IE-7)', () => {
    // A flat line of 64 sessions whose closes 10 to 29 are not final, so the line runs to 9 and again from 30; two sales
    // on 30 and 31, 5.25 units apart. Before Amendment D the 80 steps back from 30 reached 10 placing nothing, and the
    // first sale stayed on the second's shoulder. Now it slides along the level, 19 steps, to 25.25.
    const page = pageOf(planted(1, (v) => {
      Object.assign(v, flatView(64, 40, [[30, 30], [31, 31]]));
      for (let i = 10; i <= 29; i += 1) v.chart.points[i] = { i, idea: null, context: null, final: false };
    }));
    expect([drawnY(page.chart, 9), drawnY(page.chart, 10), drawnY(page.chart, 29.75), drawnY(page.chart, 30)].map((y) => y === null)).toEqual([false, true, true, false]);
    const model = pinGeometry(page.pins, page.chart);
    expect(apart(model[0], model[1])).toBe(5.25);
    const at = spreadPins(page.pins, page.chart);
    expect(sessionAt(page.chart, at[0].x)).toBe(25.25);
    expect(drawnY(page.chart, 25.25)).toBeNull();
    expect(at[0].y).toBe(pathY(page.chart, 25.25));
    expect(apart(at[0], at[1])).toBe(30.1875);
  });
  it('sample 9 with closes 10 to 60 not final: a delisting on 40 and a sale on 41 stand apart, each on the level at close 9\'s height (IE-7)', () => {
    const page = pageOf(longGap());
    const model = pinGeometry(page.pins, page.chart);
    expect(apart(model[0], model[1])).toBeLessThan(PIN_SPACE);
    const at = spreadPins(page.pins, page.chart);
    const level = drawnY(page.chart, 9);
    expect([drawnY(page.chart, 35.5), drawnY(page.chart, 41)]).toEqual([null, null]);
    expect(at[1]).toEqual({ x: model[1].x, y: model[1].y });
    expect(sessionAt(page.chart, at[0].x)).toBeCloseTo(35.5, 9);
    expect([at[0].y, at[1].y]).toEqual([level, level]);
    expect(apart(at[0], at[1])).toBeGreaterThanOrEqual(PIN_SPACE);
    expect(apart(onPathAt(page.chart, 35.75), at[1])).toBeLessThan(PIN_SPACE);
  });
  it('the I2 review\'s plant: closes 10 to 30 of sample 9 not final and two pins on 30 no longer stand at one place (IE-7, R40)', () => {
    const page = pageOf(reviewGap());
    const model = pinGeometry(page.pins, page.chart);
    expect(model[0]).toEqual(model[1]);
    // 80 steps back from 30 stay inside the gap, which runs back to 10: before Amendment D they placed nothing.
    expect(30 - PIN_STEPS * PIN_STEP).toBe(10);
    const at = spreadPins(page.pins, page.chart);
    expect(at[1]).toEqual({ x: model[1].x, y: model[1].y });
    expect(apart(at[0], at[1])).toBeGreaterThanOrEqual(PIN_SPACE);
    expect(sessionAt(page.chart, at[0].x)).toBeCloseTo(24.5, 9);
    expect(at[0].y).toBe(drawnY(page.chart, 9));
  });
  it('a pin the model sets on a close that is not final slides back along the level, onto the line before it, and on until clear (sample 9: a delisting on 10, a sale on 11)', () => {
    const page = pageOf(ninePinned([
      { kind: 'delisted', from: 10, to: 10, fact: 'A delisting' }, { kind: 'sold_at_line', from: 11, to: 11, fact: 'A sale' },
    ]));
    const model = pinGeometry(page.pins, page.chart);
    expect([drawnY(page.chart, 10), drawnY(page.chart, 11)]).toEqual([null, null]);
    expect(apart(model[0], model[1])).toBeLessThan(PIN_SPACE);
    const at = spreadPins(page.pins, page.chart);
    expect(at[1]).toEqual({ x: model[1].x, y: model[1].y });
    expect(sessionAt(page.chart, at[0].x)).toBeCloseTo(6.5, 9);
    expect(at[0].y).toBeCloseTo(drawnY(page.chart, 6.5), 9);
    expect(apart(at[0], at[1])).toBeGreaterThanOrEqual(PIN_SPACE);
    // One step fewer, and it would not yet be clear.
    expect(apart(onLineAt(page.chart, 6.75), at[1])).toBeLessThan(PIN_SPACE);
  });
  it('two pins the model draws at one place, on one close that is not final, stand 30 units apart once spread, the first slid along the level onto the line (sample 9: a sale and a delisting on 13)', () => {
    const page = pageOf(ninePinned([
      { kind: 'sold_at_line', from: 13, to: 13, fact: 'A sale' }, { kind: 'delisted', from: 13, to: 13, fact: 'A delisting' },
    ]));
    const model = pinGeometry(page.pins, page.chart);
    expect(model[0]).toEqual(model[1]);
    const at = spreadPins(page.pins, page.chart);
    expect(at[1]).toEqual({ x: model[1].x, y: model[1].y });
    expect(sessionAt(page.chart, at[0].x)).toBeCloseTo(7.5, 9);
    expect(at[0].y).toBeCloseTo(drawnY(page.chart, 7.5), 9);
    expect(apart(at[0], at[1])).toBeGreaterThanOrEqual(PIN_SPACE);
    expect(apart(onLineAt(page.chart, 7.75), at[1])).toBeLessThan(PIN_SPACE);
  });
  it('the distance is measured straight across the box: two pins one session apart, far apart in height, stay', () => {
    const page = pageOf(sample(3));
    const model = pinGeometry(page.pins, page.chart);
    expect(Math.abs(model[0].x - model[1].x)).toBeLessThan(PIN_SPACE);
    expect(apart(model[0], model[1])).toBeGreaterThanOrEqual(PIN_SPACE);
    expect(spreadPins(page.pins, page.chart)).toEqual(model.map(({ x, y }) => ({ x, y })));
  });
});

describe('the spread: pure and Node-clean', () => {
  // The module's code with its notes taken out: the notes name what it does not use.
  const source = readFileSync(path.join(HERE, 'ideaPageSpread.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
  it('it imports the model alone, by its file name, and nothing at run time', () => {
    const named = [...source.matchAll(/^\s*import\s[^;]*?\bfrom\s*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    expect(named).toEqual(['./ideaPageModel.js']);
    expect(source).not.toMatch(/\bimport\s*\(|\brequire\s*\(|import\.meta/);
    // Read from its syntax tree too: every import and export line that names a module, a bare import among them.
    const body = parse(readFileSync(path.join(HERE, 'ideaPageSpread.js'), 'utf8'), { sourceType: 'module' }).program.body;
    const loads = body.filter((s) => ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(s.type) && s.source);
    expect(loads.map((s) => s.source.value)).toEqual(['./ideaPageModel.js']);
    // And nothing in its tree that loads at run time or reaches past the module: no import(), import.meta, require,
    // eval, process or globalThis, however it is spaced or noted.
    const found = [];
    const stack = [...body];
    while (stack.length) {
      const node = stack.pop();
      if (node.type === 'ImportExpression' || node.type === 'MetaProperty') found.push(node.type);
      if (node.type === 'Identifier' && ['require', 'eval', 'process', 'globalThis', 'getBuiltinModule'].includes(node.name)) found.push(node.name);
      for (const [key, v] of Object.entries(node)) {
        if (key === 'loc' || key === 'extra' || key.endsWith('Comments')) continue;
        for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x.type === 'string') stack.push(x);
      }
    }
    expect(found).toEqual([]);
  });
  it('it names no browser API and no React', () => {
    expect(source).not.toMatch(/\b(window|document|navigator|localStorage|sessionStorage|fetch|XMLHttpRequest|requestAnimationFrame|ResizeObserver|IntersectionObserver|MutationObserver|addEventListener|setTimeout|setInterval|React|react)\b/);
  });
});
