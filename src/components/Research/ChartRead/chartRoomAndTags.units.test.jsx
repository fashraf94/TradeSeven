// src/components/Research/ChartRead/chartRoomAndTags.units.test.jsx
//
// ROOM FOR THE CHART, AND TAGS YOU CAN TRUST (build prompt of 5 Dec 2026) — the build's own pure helpers, row by row (each
// proven by a mutant of the helper; the seams main already had are chartRoomAndTags.test.js's):
//   NR-1  readPlotHeight (the plot = view − control row − strip, 240 – 400); sizersOf (every state the strip can show:
//         the weekly note, the other chart's cards, the levels card's line from today's price in each sentence it can take);
//         levelsTodaySizes (those sentences, each one levelsTodayLine gives at a printed price)
//   NR-4  the library's marker geometry (lightweight-charts 5.1, written out here); placeDots; the markers as handed to the
//         library (dotMarkers), the bars they sit on (dotBarsOf) in pixels (dotPxBars); the primitive's hand-back of the
//         sides, once and deferred, stopped after DOT_PUSH_MAX with nothing else changed, never after a detach

import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import {
  placeDots, dotMarkers, dotBarsOf, dotPxBars, dotKey, markerShapeH, markerMargin, markerRadius, markersMargins, RuleMarksPrimitive,
  DOT_CLEAR, DOT_HYST, DOT_PUSH_MAX, LINE,
} from './ruleMarksPrimitive.js';
import { readPlotHeight, PHONE_PLOT_H, READ_PLOT_MAX } from './chartProps.js';
import { sizersOf } from './ChartReadStrip.jsx';
import { levelsTodaySizes, levelsTodayLine } from './levelsCard.js';
import { setupLevelsOf } from './setupLevels.js';
import { decimalString, formatRatio, formatPriceBare } from './format.js';
import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { bodyFor } from './__fixtures__/chartReadRecords.js';

describe('NR-1: readPlotHeight — the rest of the view, 240 – 400', () => {
  it('view − control row − strip, to the whole pixel below', () => {
    expect(readPlotHeight({ view: 680, above: 57, strip: 250 })).toBe(373);
    expect(readPlotHeight({ view: 650, above: 57, strip: 300.6 })).toBe(292);
    // a part-pixel strip whose rest rounds up (292.6): still the pixel below, so the plot and the strip never pass the view
    expect(readPlotHeight({ view: 650, above: 57, strip: 300.4 })).toBe(292);
  });
  it('never under PHONE_PLOT_H (a short view: the page scrolls) nor over READ_PLOT_MAX', () => {
    expect([PHONE_PLOT_H, READ_PLOT_MAX]).toEqual([240, 400]);
    expect(readPlotHeight({ view: 470, above: 57, strip: 250 })).toBe(240);
    expect(readPlotHeight({ view: 900, above: 57, strip: 200 })).toBe(400);
    expect(readPlotHeight({ view: 297 + 57 + 240, above: 57, strip: 297 })).toBe(240);
    expect(readPlotHeight({ view: 400 + 57 + 200, above: 57, strip: 200 })).toBe(400);
  });
  it('anything unknown (not laid out, not a number, negative): PHONE_PLOT_H', () => {
    for (const p of [{ view: 0, above: 57, strip: 200 }, { view: 680, above: -3, strip: 200 }, { view: 680, above: 57, strip: NaN }, { view: 680, above: null, strip: 200 }, {}]) {
      expect(readPlotHeight(p), JSON.stringify(p)).toBe(PHONE_PLOT_H);
    }
  });
});

describe('NR-1: sizersOf — every state the strip can show this open, sized for, never shown', () => {
  const read = { kind: 'read', key: 'read', lit: [1, 2, 3] };
  const rule = { kind: 'rule', key: 'pullback_touch', lit: [4] };
  const levels = { kind: 'levels', key: 'levels', state: 'full', lit: [4, 5], today: 'From today’s $103.20 so far: 1.6' };
  const SIZES = ['Today’s $96.00 so far is at or below the stop.', 'Today’s $106.00 so far has reached the target.', 'From today’s $103.20 so far: 1.6'];
  const keys = (out) => out.map((z) => z.key);
  it('the weekly note where 1W with SMA on would add it (a card citing ① – ③), never on the Battle chart or where it shows', () => {
    expect(keys(sizersOf([read, rule]))).toEqual(['w:read']);
    expect(sizersOf([read, rule])[0]).toEqual({ key: 'w:read', card: read, battle: false, weeklyHide: true });
    expect(sizersOf([read, rule], { battle: true })).toEqual([]);
    expect(sizersOf([read, rule], { weeklyHide: true })).toEqual([]);
  });
  it('on a battle mount, the other chart\'s cards — plain text where they are the Battle chart\'s, with their weekly note where 1D\'s', () => {
    expect(keys(sizersOf([rule], { battle: true, others: { cards: [read, rule], battle: false } }))).toEqual(['o:read', 'ow:read', 'o:pullback_touch']);
    expect(sizersOf([rule], { others: { cards: [read], battle: true } })).toEqual([{ key: 'o:read', card: read, battle: true, weeklyHide: false }]);
  });
  it('the levels card\'s line from today\'s price in each other sentence it can take — its card otherwise unchanged', () => {
    const out = sizersOf([rule, levels], { todaySizes: SIZES });
    expect(keys(out)).toEqual(['t0:levels', 't1:levels']);
    expect(out.map((z) => z.card.today)).toEqual(SIZES.slice(0, 2));
    expect(out.every((z) => z.card.kind === 'levels' && z.card.lit === levels.lit && z.battle === false && z.weeklyHide === false)).toBe(true);
    // the other chart's levels card too, as that chart shows it
    expect(keys(sizersOf([rule], { todaySizes: SIZES, others: { cards: [levels], battle: true } }))).toEqual(['o:levels', 'ot0:levels', 'ot1:levels']);
    expect(sizersOf([rule], { todaySizes: SIZES, others: { cards: [levels], battle: true } }).slice(1).every((z) => z.battle === true)).toBe(true);
  });
  it('RT1-2 (review): a card with a target and no line from today\'s price yet (the session not open, the header\'s price not in) — every sentence sized for, so the line\'s arrival never makes the card taller', () => {
    const before = { ...levels, today: null };
    const out = sizersOf([rule, before], { todaySizes: SIZES });
    expect(keys(out)).toEqual(['t0:levels', 't1:levels', 't2:levels']);
    expect(out.map((z) => z.card.today)).toEqual(SIZES);
    expect(keys(sizersOf([rule], { todaySizes: SIZES, others: { cards: [before], battle: true } }))).toEqual(['o:levels', 'ot0:levels', 'ot1:levels', 'ot2:levels']);
  });
  it('a card with no target or no levels (it never has the line), or no sentences: no copies of it', () => {
    expect(sizersOf([{ ...levels, state: 'noTarget', today: null }], { todaySizes: SIZES })).toEqual([]);
    expect(sizersOf([{ ...levels, state: 'unavailable', today: null }], { todaySizes: SIZES })).toEqual([]);
    expect(sizersOf([levels], { todaySizes: null })).toEqual([]);
    expect(sizersOf([rule, read], { todaySizes: SIZES, weeklyHide: true })).toEqual([]);
  });
});

describe('NR-1: levelsTodaySizes — the sentences LV-5\'s line can take as the price moves', () => {
  const SESSION = '2026-11-17';
  const B = {};
  beforeAll(async () => { for (const s of ['LEVELS_ABOVE_ONE', 'VALID_PULLBACK']) B[s] = await bodyFor(s, { session: SESSION }); });
  it('at or below the stop, at or above the target, and between them at the longest ratio — each what levelsTodayLine prints at that price', () => {
    for (const s of ['LEVELS_ABOVE_ONE', 'VALID_PULLBACK']) {
      const lv = setupLevelsOf(B[s].read);
      const stop = decimalString(lv.stop, 2);
      const target = decimalString(lv.target, 2);
      const near = decimalString((Number(stop.replace('.', '')) + 1) / 100, 2);
      const sizes = levelsTodaySizes(B[s]);
      expect(sizes, s).toEqual([levelsTodayLine(lv, stop), levelsTodayLine(lv, target), levelsTodayLine(lv, near)]);
      expect(sizes[0]).toBe(C.levels.todayStopped(`$${stop}`));
      expect(sizes[1]).toBe(C.levels.todayReached(`$${target}`));
      // no printed price between the stop and the target gives a longer ratio
      const ratioOf = (t) => t.slice(t.lastIndexOf(' ') + 1);
      const cents = [Number(near.replace('.', '')), Number(target.replace('.', '')) - 1];
      for (let c = cents[0]; c <= cents[1]; c += Math.max(1, Math.floor((cents[1] - cents[0]) / 50))) {
        const line = levelsTodayLine(lv, decimalString(c / 100, 2));
        expect(ratioOf(line).length, `${s} ${c}`).toBeLessThanOrEqual(ratioOf(sizes[2]).length);
      }
      expect(ratioOf(sizes[2])).toBe(formatRatio((lv.target - Number(near)) / (Number(near) - lv.stop)));
    }
  });
  it('RT1-2 (review): no header price needed — the sentences are at the stop\'s, the target\'s and a cent over the stop\'s prices, so a price that comes after the read never makes the card taller', () => {
    for (const s of ['LEVELS_ABOVE_ONE', 'VALID_PULLBACK']) expect(levelsTodaySizes(B[s]), s).toHaveLength(3);
  });
  it('none where the card can never have the line: no target, no levels', async () => {
    expect(levelsTodaySizes(await bodyFor('PULLBACK_NO_V', { session: SESSION }))).toBeNull();
    expect(levelsTodaySizes(await bodyFor('NO_SETUP', { session: SESSION }))).toBeNull();
    expect(levelsTodaySizes(null)).toBeNull();
  });
});

describe('NR-4: the library\'s marker geometry (lightweight-charts 5.1, series-markers)', () => {
  // size: ceiledOdd(clamp(barSpacing, 12, 30) × k); the shape ceiledEven(size(1)) × the marker's size; the margin
  // max(size(0.1), 3); a circle's radius (ceiledOdd(clamp(shape, 12, 30) × 0.8) − 1) / 2.
  const odd = (x) => { const c = Math.ceil(x); return c % 2 === 0 ? c - 1 : c; };
  const even = (x) => { const c = Math.ceil(x); return c % 2 !== 0 ? c - 1 : c; };
  const size = (bs, k) => odd(Math.min(Math.max(bs, 12), 30) * k);
  it.each([1, 6, 10, 12, 13.7, 20, 29.5, 31, 45])('at a bar spacing of %s px', (bs) => {
    for (const k of [1, 1.5]) {
      const S = even(size(bs, 1)) * k;
      expect(markerShapeH(bs, k)).toBe(S);
      expect(markerRadius(S)).toBe((size(S, 0.8) - 1) / 2);
    }
    expect(markerMargin(bs)).toBe(Math.max(size(bs, 0.1), 3));
  });
  // The markers' autoscale (series-markers _getAutoScaleMargins): the whole margin is calculateShapeHeight × 1.5 +
  // shapeMargin × 2; a side holding an 'aboveBar' ('belowBar') marker gets it whole, else half of it rounded up where any
  // marker is 'inBar', else 0 — 'atPrice…' markers count for neither side.
  it.each([6, 10, 13.7, 20, 31])('markersMargins at a bar spacing of %s px: the margins the library\'s markers ask for', (bs) => {
    const whole = even(size(bs, 1)) * 1.5 + Math.max(size(bs, 0.1), 3) * 2;
    const at = (...positions) => markersMargins(positions.map((position, i) => ({ time: i, position, size: i % 2 ? 1 : 1.5 })), bs); // the first with words (1.5), the next plain
    expect(at('aboveBar', 'aboveBar')).toEqual({ above: whole, below: 0 });
    expect(at('aboveBar', 'belowBar')).toEqual({ above: whole, below: whole });
    expect(at('belowBar')).toEqual({ above: 0, below: whole });
    expect(at('atPriceTop', 'atPriceTop')).toEqual({ above: 0, below: 0 });
    expect(at('aboveBar', 'atPriceTop')).toEqual({ above: whole, below: 0 });
    expect(at('inBar', 'aboveBar')).toEqual({ above: whole, below: Math.ceil(whole / 2) });
    expect(at('inBar')).toEqual({ above: Math.ceil(whole / 2), below: Math.ceil(whole / 2) });
  });
  it('markersMargins: no markers, or no bar spacing — null (the library asks for nothing)', () => {
    expect(markersMargins([], 10)).toBeNull();
    expect(markersMargins(null, 10)).toBeNull();
    expect(markersMargins([{ time: 1, position: 'aboveBar' }], null)).toBeNull();
    expect(markersMargins([{ time: 1, position: 'aboveBar' }], NaN)).toBeNull();
  });
});

describe('NR-4: placeDots', () => {
  // A tick 2.4 px wide (lit) at y 160 across x 165 – 235, the dot's bar at x 200 (high y 160, low y 168); 10 px a bar.
  const TICK = { x0: 165, x1: 235, y0: 160, y1: 160, w: LINE.lit };
  const BAR = { x: 200, hiY: 160, loY: 168, dots: [{ id: 'd' }] };
  it('the constants: 3 px clear, 3 px more to come back, three hand-backs', () => {
    expect([DOT_CLEAR, DOT_HYST, DOT_PUSH_MAX]).toEqual([3, 3, 3]);
  });
  it('above where it clears, else below, else lifted; each with the library\'s y and radius', () => {
    expect(placeDots([BAR], [], { spacing: 10 })).toEqual([{ op: 'dot', id: 'd', side: 'aboveBar', x: 200, y: 152, r: 4, S: 10 }]);
    expect(placeDots([BAR], [TICK], { spacing: 10 })).toEqual([{ op: 'dot', id: 'd', side: 'belowBar', x: 200, y: 176, r: 4, S: 10 }]);
    const low = { ...TICK, y0: 176, y1: 176 };
    expect(placeDots([BAR], [TICK, low], { spacing: 10 })).toEqual([{ op: 'dot', id: 'd', side: 'lift', x: 200, y: 151, r: 4, S: 10 }]);
  });
  it('a lift never takes the stack above the pane\'s top inset: where no lift under it clears, the place that clears most', () => {
    const low = { ...TICK, y0: 176, y1: 176 };
    // an inset at 148: the least clearing lift (y 151, top 147) is above it — so the place that clears most of the three,
    // above the bar unlifted (2.8 px; below, −5.2)
    const [d] = placeDots([BAR], [TICK, low], { spacing: 10, top: 148 });
    expect(d.y - d.r).toBeGreaterThanOrEqual(148);
    expect([d.side, d.y]).toEqual(['aboveBar', 152]);
    // an inset at 140: the lift fits under it
    expect(placeDots([BAR], [TICK, low], { spacing: 10, top: 140 })[0]).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
  });
  it('below the bar only where the stack stays inside the pane (`bottom`): past it, lifted; the place that clears most is never below past it', () => {
    // the dot below sits at y 176, radius 4: its foot at 180
    expect(placeDots([BAR], [TICK], { spacing: 10, bottom: 180 })[0]).toEqual(expect.objectContaining({ side: 'belowBar', y: 176 }));
    expect(placeDots([BAR], [TICK], { spacing: 10, bottom: 179.9 })[0]).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
    // an inset at 148 too (no lift fits under it): the place that clears most of the two left, above the bar (2.8 px),
    // never below past the pane's foot (which would clear the tick by far more)
    expect(placeDots([BAR], [TICK], { spacing: 10, top: 148, bottom: 179.9 })[0]).toEqual(expect.objectContaining({ side: 'aboveBar', y: 152 }));
    // a stack: its lowest dot counts (the first's foot at 180, the second's at 193)
    const two = { ...BAR, dots: [{ id: 'a' }, { id: 'b' }] };
    expect(placeDots([two], [TICK], { spacing: 10, bottom: 192.9 }).map((d) => d.side)).toEqual(['lift', 'lift']);
    expect(placeDots([two], [TICK], { spacing: 10, bottom: 193 }).map((d) => d.side)).toEqual(['belowBar', 'belowBar']);
  });
  it('RT1-7 (review): a kept lift stays a stack on its own bar — kept up to DOT_HYST over the least lift that clears, re-lifted past it (the scale spread it off its bar)', () => {
    const low = { ...TICK, y0: 176, y1: 176 };
    const kept = (liftYs) => placeDots([{ ...BAR, was: 'lift', liftYs }], [TICK, low], { spacing: 10 })[0];
    // the least lift that clears is 1 px (y 151; unlifted, y 152): kept to 4 px (y 148), re-lifted past it
    expect(kept(undefined)).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
    expect(kept([148])).toEqual(expect.objectContaining({ side: 'lift', y: 148 }));
    expect(kept([147.9])).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
    expect(kept([120])).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
    // under the library's own place for it (a margin over its high) it is not kept, though it clears 3.5 px: lifted afresh
    // (unlifted it clears 4, short of the 6 a lifted dot needs to come back)
    const four = { ...TICK, y0: 161.2, y1: 161.2 };
    expect(placeDots([{ ...BAR, was: 'lift', liftYs: [152.5] }], [four, low], { spacing: 10 })[0]).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
    // within DOT_HYST but no longer clear (a tick over it, 1.8 px from the kept dot): lifted afresh, to the least lift that clears
    const over = { ...TICK, y0: 142, y1: 142 };
    expect(placeDots([{ ...BAR, was: 'lift', liftYs: [149] }], [TICK, low, over], { spacing: 10 })[0]).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
  });
  it('RT1-7 (review): a kept stack the price scale pressed together or spread apart (not a shape and a margin apart) is re-lifted as the library stacks it', () => {
    const low = { ...TICK, y0: 176, y1: 176 };
    const two = (liftYs) => placeDots([{ ...BAR, dots: [{ id: 'a' }, { id: 'b' }], was: 'lift', liftYs }], [TICK, low], { spacing: 10 }).map((d) => [d.side, d.y]);
    const fresh = [['lift', 151], ['lift', 138]]; // the least lift, 1 px: 13 px apart (a shape, 10, and a margin, 3)
    expect(two(undefined)).toEqual(fresh);
    expect(two([149, 136])).toEqual([['lift', 149], ['lift', 136]]); // a stack, 3 px lifted: kept
    expect(two([151, 143])).toEqual(fresh); // pressed: 8 px apart, the dots touching
    expect(two([150, 131])).toEqual(fresh); // spread: 19 px apart
  });
  it('a dot\'s size (1.5 with words) gives its own shape; the stack a shape and a margin apart', () => {
    const big = { ...BAR, dots: [{ id: 'a', size: 1.5 }, { id: 'b' }] };
    const [a, b] = placeDots([big], [], { spacing: 10 });
    expect([a.S, a.y, b.S, b.y]).toEqual([15, 160 - 7.5 - 3, 10, 160 - 5 - (3 + 15 + 3)]);
  });
  it('no spacing: the library\'s 6 px default; a bar without its numbers or dots draws nothing; every other dot kept', () => {
    expect(placeDots([BAR], [], {})[0].S).toBe(markerShapeH(6));
    expect(placeDots([{ ...BAR, x: null }, { ...BAR, dots: [] }, { ...BAR, x: 300, dots: [{ id: 'k' }] }], [], { spacing: 10 }).map((d) => d.id)).toEqual(['k']);
  });
});

describe('NR-4: the markers handed to the library, and the bars they sit on', () => {
  const list = [
    { time: 10, position: 'aboveBar', id: 'day:a', shape: 'circle' },
    { time: 10, id: 'day:b', size: 1.5 },
    { time: 12, position: 'belowBar', id: 'pin' },
    { time: 14, position: 'aboveBar', shape: 'circle' },
    { time: 99, position: 'aboveBar', id: 'day:none' },
  ];
  const bars = [{ time: 10, high: 105, low: 100 }, { time: 12, high: 104, low: 99 }, { time: 14, high: 106, low: 101 }];
  it('dotKey: the marker\'s id, else its time and place', () => {
    expect([dotKey(list[0], 0), dotKey(list[3], 3), dotKey({ time: 5, id: '' }, 7)]).toEqual(['day:a', '14#3', '5#7']);
  });
  it('dotBarsOf: each bar holding a dot above it, its high and low, its dots in the list\'s order (their sizes kept)', () => {
    expect(dotBarsOf(list, bars)).toEqual([
      { time: 10, high: 105, low: 100, dots: [{ id: 'day:a' }, { id: 'day:b', size: 1.5 }] },
      { time: 14, high: 106, low: 101, dots: [{ id: '14#3' }] },
    ]);
  });
  it('dotMarkers: below where placed below; lifted, the library\'s atPriceTop at its price; else exactly as built', () => {
    expect(dotMarkers(list, new Map())).toBe(list);
    expect(dotMarkers(list, null)).toBe(list);
    const out = dotMarkers(list, new Map([['day:a', { side: 'belowBar' }], ['14#3', { side: 'lift', price: 107.25 }], ['day:b', { side: 'lift' }]]));
    expect(out[0]).toEqual({ ...list[0], position: 'belowBar' });
    expect(out[3]).toEqual({ ...list[3], position: 'atPriceTop', price: 107.25 });
    expect(out[1]).toBe(list[1]); // a lift with no price: as built
    expect(out[2]).toBe(list[2]);
  });
  it('dotPxBars: in pixels, each bar\'s side now (from its first dot) and, lifted, its dots\' ys where the library draws them', () => {
    const toX = (t) => t * 10; const toY = (p) => 600 - p * 4;
    const px = dotPxBars({ bars: dotBarsOf(list, bars), sides: new Map([['14#3', { side: 'lift', price: 110 }], ['day:a', { side: 'belowBar' }]]) }, { toX, toY, spacing: 10 });
    expect(px[0]).toEqual({ x: 100, hiY: 180, loY: 200, dots: [{ id: 'day:a' }, { id: 'day:b', size: 1.5 }], was: 'belowBar' });
    expect(px[1]).toEqual({ x: 140, hiY: 176, loY: 196, dots: [{ id: '14#3' }], was: 'lift', liftYs: [toY(110) - 5] });
    expect(dotPxBars({ bars: dotBarsOf(list, bars), sides: null }, { toX, toY, spacing: 10 }).map((b) => b.was)).toEqual(['aboveBar', 'aboveBar']);
  });
});

describe('NR-4: the primitive hands the sides back — once, deferred; stopped after DOT_PUSH_MAX; never after a detach', () => {
  afterEach(() => { vi.useRealTimers(); });
  const toY = (p) => 600 - p * 4;
  const make = () => {
    const handed = [];
    const p = new RuleMarksPrimitive({ ink: 'white', paper: 'black', font: 'monospace', format: formatPriceBare, onDots: (s) => handed.push(s), dots: () => p.__dotIn });
    const ts = { timeToCoordinate: (t) => t * 10, logicalToCoordinate: (l) => l * 10, options: () => ({ barSpacing: 10 }), getVisibleLogicalRange: () => ({ from: 0, to: 40 }) };
    const series = { priceToCoordinate: toY, coordinateToPrice: (y) => (600 - y) / 4 };
    p.attached({ chart: { timeScale: () => ts }, series, requestUpdate() {} });
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => (k === 'measureText' ? { width: 20 } : undefined)), set: (t, k, v) => { t[k] = v; return true; } });
    const draw = () => p.paneViews()[0].renderer().draw({ useMediaCoordinateSpace: (fn) => fn({ context: ctx, mediaSize: { width: 400, height: 300 } }) });
    // mark 7 on the dot's bar's high: the dot goes below
    p.setScene({ items: [{ n: 7, kind: 'tick', time: 20, value: 110, lit: true }], stub: null });
    const bars = [{ time: 20, high: 110, low: 108, dots: [{ id: 'day:a' }] }];
    return { p, handed, draw, bars, series };
  };
  it('a dot moved: its side handed back once, after the draw; with that side applied, nothing more', () => {
    vi.useFakeTimers();
    const { p, handed, draw, bars } = make();
    p.__dotIn = { bars, sides: new Map() };
    draw();
    expect(handed).toEqual([]); // never during the draw
    vi.runAllTimers();
    expect(handed.map((m) => [...m])).toEqual([[['day:a', { side: 'belowBar' }]]]);
    p.__dotIn = { bars, sides: handed[0] };
    draw();
    vi.runAllTimers();
    expect(handed).toHaveLength(1);
  });
  it('a hand-back that never takes (nothing else changed): DOT_PUSH_MAX hand-backs, then none', () => {
    vi.useFakeTimers();
    const { p, handed, draw, bars } = make();
    for (let i = 0; i < DOT_PUSH_MAX + 3; i++) { p.__dotIn = { bars, sides: new Map() }; draw(); vi.runAllTimers(); }
    expect(handed).toHaveLength(DOT_PUSH_MAX);
  });
  it('RT1-4 (review): a side that takes ends the run — a price scale dragged back and forth (nothing else changed) keeps handing the sides back', () => {
    vi.useFakeTimers();
    const { p, handed, draw, bars, series } = make();
    // mark 7's tick a dollar over the bar's high: at 4 px a dollar the dot above meets it (below, then); at 40 px it clears
    p.setScene({ items: [{ n: 7, kind: 'tick', time: 20, value: 111, lit: true }], stub: null });
    let sides = new Map();
    const steps = 2 * (DOT_PUSH_MAX + 1);
    for (let i = 0; i < steps; i++) {
      const k = i % 2 === 0 ? 4 : 40;
      series.priceToCoordinate = (v) => 160 + (110 - v) * k; // the bar's high at y 160 either way
      series.coordinateToPrice = (y) => 110 - (y - 160) / k;
      p.__dotIn = { bars, sides }; draw(); vi.runAllTimers();
      sides = handed.at(-1) ?? sides;
      p.__dotIn = { bars, sides }; draw(); vi.runAllTimers(); // applied: it takes, nothing more
    }
    expect(handed).toHaveLength(steps);
    expect(handed.map((m) => m.get('day:a')?.side ?? 'aboveBar')).toEqual(Array.from({ length: steps }, (_, i) => (i % 2 === 0 ? 'belowBar' : 'aboveBar')));
  });
  it('detached before the deferred hand-back: none', () => {
    vi.useFakeTimers();
    const { p, handed, draw, bars } = make();
    p.__dotIn = { bars, sides: new Map() };
    draw();
    p.detached();
    vi.runAllTimers();
    expect(handed).toEqual([]);
  });
  it('detached, then attached again before the deferred hand-back: still none (an old chart\'s sides never reach the next)', () => {
    vi.useFakeTimers();
    const { p, handed, draw, bars } = make();
    p.__dotIn = { bars, sides: new Map() };
    draw();
    const again = { chart: { timeScale: () => ({ getVisibleLogicalRange: () => null }) }, series: { priceToCoordinate: toY }, requestUpdate() {} };
    p.detached();
    p.attached(again);
    vi.runAllTimers();
    expect(handed).toEqual([]);
  });
});
