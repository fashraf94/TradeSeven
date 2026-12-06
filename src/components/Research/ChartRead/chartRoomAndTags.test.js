// src/components/Research/ChartRead/chartRoomAndTags.test.js
//
// ROOM FOR THE CHART, AND TAGS YOU CAN TRUST (build prompt of 5 Dec 2026) — the drawing's rows, through seams main already
// had (layoutRuleMarks, axisLabels, the primitive's axis views and its drawing), so each row is red on main's source for
// what it checks, never for a missing import:
//   NR-3  today's price and the price lines' tags pinned with no plan in the scene (Phase 0 point 3, fixture C5's
//         numbers); a run the pane cannot hold around a pin runs past the pane's edge, never over it
//   LT-2  the Target at mark 5's price to the cent: one label, the Target's; mark 5's square and tick stay
//   NR-4  the record-day dots placed off every mark's stroke (above, else below, else lifted; never dropped), each stroke
//         taken at its lit width (a card's step never moves a dot); the squares and hairlines keep off the dots, and no
//         square is lost to them
//   NR-5  the stub's words never meet the open pin's caption: moved to their line's other side, above the caption where
//         that still meets it or leaves the pane; drawn on the caption's own opaque backing
// The library's marker geometry is written out here from lightweight-charts 5.1 (series-markers: size, margin, circle),
// independently of the primitive's own copy (chartRoomAndTags.units.test.js pins that copy to it).

import { describe, it, expect } from 'vitest';
import { layoutRuleMarks, axisLabels, RuleMarksPrimitive, LINE, SQUARE, TICK_BARS, STUB_LEN, AXIS_LABEL_H, HAIRLINE } from './ruleMarksPrimitive.js';
import { formatPriceBare } from './format.js';

// 10 px a bar, 4 px a dollar, a 400 × 300 pane (planLines.test.js's frame).
const at = { toX: (t) => t * 10, toY: (p) => 600 - p * 4, spacing: 10, width: 400, height: 300 };
const valueAt = (y) => (600 - y) / 4;

// ── the library's marker geometry (lightweight-charts 5.1), for a bar spacing of 10 px ─────────────────────────────────
const odd = (x) => { const c = Math.ceil(x); return c % 2 === 0 ? c - 1 : c; };
const even = (x) => { const c = Math.ceil(x); return c % 2 !== 0 ? c - 1 : c; };
const clampLib = (v) => Math.min(Math.max(v, 12), 30);
const LIB = (() => { const S = even(odd(clampLib(10))); return { S, margin: Math.max(odd(clampLib(10) * 0.1), 3), r: (odd(clampLib(S) * 0.8) - 1) / 2 }; })();

// ── clearances, independently of the primitive ─────────────────────────────────────────────────────────────────────────
const segDist = (px, py, x0, y0, x1, y1) => {
  const dx = x1 - x0; const dy = y1 - y0; const L = dx * dx + dy * dy;
  const t = L > 0 ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L)) : 0;
  return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
};
/** The least gap (px) between a drawn dot and any mark's stroke, square or hairline in the ops. */
const dotClear = (d, ops) => {
  let c = Infinity;
  for (const o of ops) {
    if (o.op === 'line' && typeof o.n === 'number') c = Math.min(c, segDist(d.x, d.y, o.x0, o.y, o.x1, o.y) - d.r - o.w / 2);
    else if (o.op === 'path' && typeof o.n === 'number') for (let i = 1; i < o.points.length; i++) c = Math.min(c, segDist(d.x, d.y, ...o.points[i - 1], ...o.points[i]) - d.r - o.w / 2);
    else if (o.op === 'hair') c = Math.min(c, segDist(d.x, d.y, o.x0, o.y0, o.x1, o.y1) - d.r - HAIRLINE / 2);
    else if (o.op === 'square') {
      const dx = Math.max(o.x - d.x, 0, d.x - (o.x + SQUARE)); const dy = Math.max(o.y - SQUARE / 2 - d.y, 0, d.y - (o.y + SQUARE / 2));
      c = Math.min(c, Math.hypot(dx, dy) - d.r);
    }
  }
  return c;
};
const dotsOf = (ops) => ops.filter((o) => o.op === 'dot');
const squaresOf = (ops) => ops.filter((o) => o.op === 'square');
const tick = (n, time, y, lit = true) => ({ n, kind: 'tick', time, value: valueAt(y), lit });
const bar = (x, hiY, loY, ids, extra = {}) => ({ x, hiY, loY, dots: ids.map((id) => ({ id })), ...extra });
const lay = (items, dots, opts = {}) => layoutRuleMarks({ items }, { ...at, dots, dotSpacing: 10, ...opts });

describe('NR-4: the record-day dots, off every mark (Phase 0 point 4, the founder\'s ruling of 5 Dec)', () => {
  it('the frame (premise): the library\'s dot at a 10 px spacing — a 10 px shape, a 3 px margin, a 4 px radius', () => {
    expect(LIB).toEqual({ S: 10, margin: 3, r: 4 });
    expect(TICK_BARS).toBe(7);
  });
  // Mark 7's tick on the bar's high (y 160): the library's dot above it (y 152) is 2.8 px off the lit tick — under 3.
  const SEVEN = tick(7, 20, 160);
  const DOT = bar(200, 160, 168, ['day:2026-10-12']);
  it('a dot within 3 px of a tick above its bar goes below the bar (the first choice), 3 px or more clear of every stroke', () => {
    const ops = lay([SEVEN], [DOT]);
    expect(dotsOf(ops)).toEqual([expect.objectContaining({ id: 'day:2026-10-12', side: 'belowBar', x: 200, y: 168 + LIB.S / 2 + LIB.margin, r: LIB.r })]);
    // the premise: where the library puts it today it is under 3 px from the tick
    expect(dotClear({ x: 200, y: 160 - LIB.S / 2 - LIB.margin, r: LIB.r }, ops)).toBeLessThan(3);
    for (const d of dotsOf(ops)) expect(dotClear(d, ops)).toBeGreaterThanOrEqual(3);
  });
  it('a dot clear above its bar stays where the library puts it', () => {
    const ops = lay([tick(7, 20, 140)], [DOT]);
    expect(dotsOf(ops)).toEqual([expect.objectContaining({ side: 'aboveBar', y: 160 - LIB.S / 2 - LIB.margin })]);
  });
  it('each stroke is taken at its lit width, lit or not: a card\'s step (which lights other marks) never moves a dot', () => {
    // unlit, the tick is 1.3 px wide and the dot above clears it by 3.35 px; lit, 2.4 px wide, by 2.8 — the same place for both
    const lit = dotsOf(lay([{ ...SEVEN, lit: true }], [DOT]));
    const unlit = dotsOf(lay([{ ...SEVEN, lit: false }], [DOT]));
    expect(lit).toHaveLength(1);
    expect(unlit).toEqual(lit);
    expect(LINE).toEqual({ plain: 1.3, lit: 2.4 });
  });
  it('both sides taken: the dot is lifted clear above its bar (the least lift), never dropped', () => {
    // mark 4's tick on the bar's low side, where the dot below would sit (y 176)
    const ops = lay([SEVEN, tick(4, 20, 176)], [DOT]);
    const [d] = dotsOf(ops);
    expect(d).toEqual(expect.objectContaining({ side: 'lift', x: 200, y: 151 }));
    expect(dotClear(d, ops)).toBeGreaterThanOrEqual(3);
  });
  it('a stack of dots on one bar keeps the library\'s order and spacing, each a shape and a margin apart; none dropped', () => {
    const three = bar(200, 160, 168, ['day:a', 'day:b', 'day:c']);
    const ops = lay([SEVEN], [three]);
    const ds = dotsOf(ops);
    expect(ds.map((d) => [d.id, d.side])).toEqual([['day:a', 'belowBar'], ['day:b', 'belowBar'], ['day:c', 'belowBar']]);
    expect(ds.map((d) => d.y)).toEqual([176, 176 + LIB.S + LIB.margin, 176 + 2 * (LIB.S + LIB.margin)]);
  });
  it('no place clears 3 px (the pane\'s top above, a tick below): the dot is kept at the place that clears most, never dropped', () => {
    const ops = lay([tick(7, 20, 12), tick(4, 20, 28)], [bar(200, 12, 20, ['day:x'])]);
    expect(dotsOf(ops)).toEqual([expect.objectContaining({ id: 'day:x', side: 'aboveBar' })]);
  });
  it('a dot on the pane\'s lowest bar never goes below it past the pane\'s foot (300): lifted clear above instead', () => {
    // the bar's high at y 282 under a tick, its low at 290: the dot below would sit at y 298, its foot at 302
    const ops = lay([tick(7, 20, 282)], [bar(200, 282, 290, ['day:2026-10-12'])]);
    const [d] = dotsOf(ops);
    expect(d).toEqual(expect.objectContaining({ side: 'lift', y: 273 }));
    expect(d.y + d.r).toBeLessThanOrEqual(300);
    expect(dotClear(d, ops)).toBeGreaterThanOrEqual(3);
  });
  it('a dot moved off a side goes back only once that side clears by 3 px more (no flicker at the edge)', () => {
    // the dot above would clear the tick by 4 px: enough for a dot there now, not for one coming back from below
    const four = [tick(7, 20, 161.2)];
    expect(dotsOf(lay(four, [DOT]))[0].side).toBe('aboveBar');
    expect(dotsOf(lay(four, [{ ...DOT, was: 'belowBar' }]))[0].side).toBe('belowBar');
    // by 7 px it goes back
    expect(dotsOf(lay([tick(7, 20, 164.2)], [{ ...DOT, was: 'belowBar' }]))[0].side).toBe('aboveBar');
  });
  it('a lifted dot keeps its lift while it still clears, within DOT_HYST of the least lift (a redraw never re-picks it); spread further off its bar, re-lifted (review RT1-7)', () => {
    const both = [SEVEN, tick(4, 20, 176)];
    expect(dotsOf(lay(both, [{ ...DOT, was: 'lift', liftYs: [149] }]))[0]).toEqual(expect.objectContaining({ side: 'lift', y: 149 }));
    expect(dotsOf(lay(both, [{ ...DOT, was: 'lift' }]))[0]).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
    expect(dotsOf(lay(both, [{ ...DOT, was: 'lift', liftYs: [140] }]))[0]).toEqual(expect.objectContaining({ side: 'lift', y: 151 }));
  });
  it('the squares keep off the dots: a square\'s first place on a dot goes to its next, and no square is lost to a dot', () => {
    // mark 2's tick ends 15 px right of the dot's bar (x 215); its square's first place, left of the tick, holds the dot
    const items = [SEVEN, tick(2, 25, 174)];
    const without = lay(items, null);
    const withDots = lay(items, [DOT]);
    const two = (ops) => squaresOf(ops).find((s) => s.n === 2);
    expect(two(without).x).toBe(250 - (TICK_BARS / 2) * 10 - SQUARE); // the premise: its first place, x 202
    expect(dotsOf(withDots)).toHaveLength(1);
    expect(two(withDots).x).toBeGreaterThanOrEqual(215);
    expect(squaresOf(withDots).map((s) => s.n)).toEqual(squaresOf(without).map((s) => s.n));
    for (const d of dotsOf(withDots)) expect(dotClear(d, withDots)).toBeGreaterThanOrEqual(3);
  });
  it('a fixture like F1D (marks ①, ④, ⑦ around two record days): every dot 3 px clear of every tick, square and hairline; the squares as without dots', () => {
    const items = [tick(7, 20, 160), tick(1, 22, 190, false), { n: 4, kind: 'bracket', time: 18, value: valueAt(200), lit: true, times: [16, 17, 18] }, tick(3, 24, 150, false)];
    const dots = [bar(200, 160, 196, ['day:2026-10-12']), bar(220, 158, 192, ['day:2026-10-14'])];
    const withDots = lay(items, dots);
    expect(dotsOf(withDots)).toHaveLength(2);
    for (const d of dotsOf(withDots)) expect(dotClear(d, withDots), d.id).toBeGreaterThanOrEqual(3);
    expect(squaresOf(withDots).map((s) => s.n).sort()).toEqual(squaresOf(lay(items, null)).map((s) => s.n).sort());
  });
  it('a joined square\'s hairline keeps 3 px off every dot too: mark ⑥ (dim, between ① and ②) never joined through the dot left of the ticks', () => {
    // ①, ⑥ and ② on one bar's ticks 4–5 px apart (x 155 – 225), ⑦ to the right; the dot above its bar at x 140, y 154 — on
    // the row of ⑥'s tick, between its left end and the squares' places out along that row
    const items = [tick(6, 19, 153, false), tick(1, 19, 148), tick(2, 19, 157), tick(7, 24, 145)];
    const withDots = lay(items, [bar(140, 162, 192, ['day:2026-10-01'])]);
    expect(dotsOf(withDots)).toEqual([expect.objectContaining({ x: 140, y: 154, side: 'aboveBar' })]); // the premise: not moved
    for (const d of dotsOf(withDots)) expect(dotClear(d, withDots), d.id).toBeGreaterThanOrEqual(3);
    expect(squaresOf(withDots).map((s) => s.n).sort()).toEqual(squaresOf(lay(items, null)).map((s) => s.n).sort());
  });
});

describe('NR-5: the stub\'s words and the open pin\'s caption (Phase 0 point 5)', () => {
  const STUB = { items: [], stub: { value: 100, label: '20-day · daily · Tue close' } }; // its line at y 200
  const tw = () => 150;
  const X = 400 - STUB_LEN - 6;
  const words = (ops) => ops.find((o) => o.op === 'text');
  const stubLine = (ops) => ops.find((o) => o.op === 'line' && o.n === 'stub');
  /** The words' box (as drawn: 3 px padding, 14 px tall) meets the caption, 2 px about it? */
  const meets = (o, c) => o.x - 150 - 3 < c.x1 + 2 && o.x + 3 > c.x0 - 2 && o.y - 7 < c.y1 + 2 && o.y + 7 > c.y0 - 2;
  const run = (caption, scene = STUB) => layoutRuleMarks(scene, { ...at, caption, textWidth: tw });
  it('the caption over the stub\'s line (F1D\'s Battle chart): the words never meet it; the line and the caption keep their places', () => {
    const cap = { x0: 52, x1: 215, y0: 192, y1: 210 };
    expect(meets({ x: X, y: 200 }, cap)).toBe(true); // the premise: on their line they meet it
    const ops = run(cap);
    expect(meets(words(ops), cap)).toBe(false);
    expect(words(ops).x).toBe(X);
    expect(words(ops).y).toBeLessThan(200); // above: the line runs through the caption
    expect(stubLine(ops)).toEqual(expect.objectContaining({ x0: 400 - STUB_LEN, x1: 400, y: 200 }));
  });
  it('the caption below the line\'s middle: the words go to the line\'s other side, above it, wholly off it', () => {
    const cap = { x0: 52, x1: 215, y0: 205, y1: 223 };
    const o = words(run(cap));
    expect(meets(o, cap)).toBe(false);
    expect(o.y + 7).toBeLessThanOrEqual(200 - LINE.plain / 2);
  });
  it('the caption above the line\'s middle: the words go below the line', () => {
    const cap = { x0: 52, x1: 215, y0: 180, y1: 198 };
    const o = words(run(cap));
    expect(meets(o, cap)).toBe(false);
    expect(o.y - 7).toBeGreaterThanOrEqual(200 + LINE.plain / 2);
  });
  it('the other side would leave the pane: above the caption instead, never off the pane', () => {
    const low = { items: [], stub: { value: valueAt(290), label: STUB.stub.label } };
    const cap = { x0: 52, x1: 215, y0: 280, y1: 298 };
    const o = words(run(cap, low));
    expect(meets(o, cap)).toBe(false);
    expect(o.y - 7).toBeGreaterThanOrEqual(0);
    expect(o.y + 7).toBeLessThanOrEqual(300);
  });
  it('no caption, or one clear of the words: the words on their line, as before', () => {
    expect(words(run(null)).y).toBe(200);
    expect(words(run({ x0: 52, x1: 120, y0: 192, y1: 210 })).y).toBe(200);
    expect(words(layoutRuleMarks(STUB, at)).y).toBe(200);
  });
  it('the words drawn on the caption\'s backing — opaque, its hairline border — so no volume bar shows through them', () => {
    const p = new RuleMarksPrimitive({ ink: '#e6edf3', paper: '#0b1016', font: 'monospace', format: formatPriceBare, stubBack: { fill: '#05070a', stroke: '#1f2a36' } });
    p.attached({ chart: { timeScale: () => ({ timeToCoordinate: (t) => t * 10, logicalToCoordinate: (l) => l * 10, options: () => ({ barSpacing: 10 }) }) }, series: { priceToCoordinate: at.toY }, requestUpdate() {} });
    p.setScene(STUB);
    const fills = [];
    const ctx = new Proxy({ globalAlpha: 1 }, {
      get: (t, k) => (k in t ? t[k] : (...a) => {
        if (k === 'fill' || k === 'fillRect' || k === 'stroke') fills.push([k, k === 'stroke' ? t.strokeStyle : t.fillStyle, t.globalAlpha, a.length]);
        return k === 'measureText' ? { width: 150 } : undefined;
      }),
      set: (t, k, v) => { t[k] = v; return true; },
    });
    p.paneViews()[0].renderer().draw({ useMediaCoordinateSpace: (fn) => fn({ context: ctx, mediaSize: { width: 400, height: 300 } }) });
    expect(fills.filter(([, s]) => s === '#05070a')).toEqual([['fill', '#05070a', 1, 0]]);
    expect(fills.filter(([k, s]) => k === 'stroke' && s === '#1f2a36')).toHaveLength(1);
    expect(fills.some(([, s, a]) => s === '#0b1016' && a < 1)).toBe(false); // never the paper at 0.84 any more
  });
});

describe('NR-3: today\'s price never under a mark\'s label, plan or no plan (Phase 0 point 3)', () => {
  // Fixture C5's numbers: today's price 141.20 between ① 139.67 and ③ 141.80, both lit by the Read card, no plan.
  const Y = (p) => 106 - (p - 141.2) * 10;
  const attach = () => {
    const p = new RuleMarksPrimitive({ ink: 'white', paper: 'black', font: 'monospace', format: formatPriceBare, fixedPrices: () => [] });
    const ts = { timeToCoordinate: (t) => t * 10, logicalToCoordinate: (l) => l * 10, timeToIndex: (t) => t };
    const last = (i, dir) => (i === Number.MAX_SAFE_INTEGER && dir === -1 ? { time: 31, open: 140, high: 141.5, low: 139.9, close: 141.2 } : null);
    // the library's tag: the last bar in view's value (lastValueData(false)) — here the series' last bar, in view
    const tag = () => ({ noData: false, price: 141.2, color: '#ffffff' });
    p.attached({ chart: { timeScale: () => ts, paneSize: () => ({ width: 400, height: 212 }) }, series: { priceToCoordinate: Y, dataByIndex: last, lastValueData: tag }, requestUpdate() {} });
    return p;
  };
  it('C5: the Read card\'s ① and ③ around today\'s 141.20 — every label a full label clear of today\'s tag, with no plan', () => {
    const p = attach();
    p.setScene({ items: [{ n: 1, kind: 'tick', time: 30, value: 139.67, lit: true }, { n: 3, kind: 'tick', time: 30, value: 141.8, lit: true }], stub: null });
    const ys = p.priceAxisViews().map((v) => v.coordinate());
    expect(ys).toHaveLength(2);
    for (const y of ys) expect(Math.abs(y - Y(141.2))).toBeGreaterThanOrEqual(AXIS_LABEL_H - 1e-9);
  });
  it('the Uptrend card\'s ① alone, 1 px from today\'s tag (Phase 0): moved clear of it', () => {
    const p = attach();
    p.setScene({ items: [{ n: 1, kind: 'tick', time: 30, value: 141.1, lit: true }], stub: null });
    const [y] = p.priceAxisViews().map((v) => v.coordinate());
    expect(Math.abs(y - Y(141.2))).toBeGreaterThanOrEqual(AXIS_LABEL_H - 1e-9);
  });
  it('RT1-3 (review): panned back, the tag the library draws is the last bar in view\'s (lastValueData(false)) — that one pinned, never the series\' last bar off the pane; nothing in view, no tag, nothing pinned', () => {
    const p = new RuleMarksPrimitive({ ink: 'white', paper: 'black', font: 'monospace', format: formatPriceBare, fixedPrices: () => [] });
    const ts = { timeToCoordinate: (t) => t * 10, logicalToCoordinate: (l) => l * 10, timeToIndex: (t) => t };
    const last = (i, dir) => (i === Number.MAX_SAFE_INTEGER && dir === -1 ? { time: 31, open: 140, high: 141.5, low: 139.9, close: 141.2 } : null);
    let inView = { noData: false, price: 139.75, color: '#ffffff' };
    const series = { priceToCoordinate: Y, dataByIndex: last, lastValueData: (globalLast) => (globalLast ? { noData: false, price: 141.2, color: '#ffffff' } : inView) };
    p.attached({ chart: { timeScale: () => ts, paneSize: () => ({ width: 400, height: 212 }) }, series, requestUpdate() {} });
    expect(p._fixedYs(Y)).toEqual([Y(139.75)]);
    p.setScene({ items: [{ n: 1, kind: 'tick', time: 20, value: 139.67, lit: true }], stub: null });
    const [y] = p.priceAxisViews().map((v) => v.coordinate());
    expect(Math.abs(y - Y(139.75))).toBeGreaterThanOrEqual(AXIS_LABEL_H - 1e-9);
    inView = { noData: true };
    expect(p._fixedYs(Y)).toEqual([]);
  });
  it('a pane too short to hold a run around today\'s tag: the run runs past the pane\'s edge (the scale clips it), never over the tag', () => {
    const labels = axisLabels({ items: [{ n: 1, kind: 'tick', time: 1, value: 20, lit: true }] }, { toY: (p) => p, format: formatPriceBare, height: 44, fixed: [22] });
    expect(labels).toHaveLength(1);
    expect(Math.abs(labels[0].labelY - 22)).toBeGreaterThanOrEqual(AXIS_LABEL_H - 1e-9);
  });
});

describe('LT-2: the Target at mark 5\'s price to the cent (the founder\'s screenshot)', () => {
  const PLAN = { stop: 96, target: 106, close: 100, time: 30, words: { stop: 'Stop', target: 'Target' } };
  const FIVE = { n: 5, kind: 'tick', time: 30, value: 106, lit: true };
  it('one label at that price, the Target\'s; mark 5\'s square and tick stay', () => {
    const scene = { items: [FIVE], plan: PLAN };
    const labels = axisLabels(scene, { toY: at.toY, format: formatPriceBare, height: 300, toX: at.toX, width: 400 });
    expect(labels.filter((l) => l.text === '106.00').map((l) => l.n)).toEqual(['target']);
    const ops = layoutRuleMarks(scene, at);
    expect(ops.filter((o) => o.op === 'square').map((o) => o.n)).toEqual([5]);
    expect(ops.filter((o) => o.op === 'line' && o.n === 5)).toHaveLength(1);
  });
  it('the same price at more decimals, rounding to the same cent: one label', () => {
    const labels = axisLabels({ items: [{ ...FIVE, value: 106.004 }], plan: PLAN }, { toY: at.toY, format: formatPriceBare, height: 300, toX: at.toX, width: 400 });
    expect(labels.map((l) => l.n)).toEqual(['target', 'stop']);
  });
  it('the plan\'s lines out of view (no Target tag): mark 5\'s own label, as before', () => {
    const labels = axisLabels({ items: [FIVE], plan: { ...PLAN, time: 41 } }, { toY: at.toY, format: formatPriceBare, height: 300, toX: at.toX, width: 400 });
    expect(labels.map((l) => l.n)).toEqual([5]);
  });
});
