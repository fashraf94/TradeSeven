// src/components/Research/ChartRead/planLines.test.js
//
// The setup's plan lines (build prompt of 3 Dec 2026, LV-9; round 7 D, E): the primitive's geometry for them — solid, from the
// record's day's bar to the right edge, labelled, a band between them split at the close, a tag on the price scale — and
// what keeps them apart from the measured marks: a plan line is never a numbered square, a mark never carries a plan word,
// no square sits on a plan word, and a scene without a plan is laid out exactly as before. Also placePlan (its bar) and
// chartReadProps (the plan rides with the marks on 1D and 1W, never on the Battle chart).

import { describe, it, expect, beforeAll } from 'vitest';
import {
  layoutRuleMarks, layoutPlan, axisLabels, leaderOps, withLeaders, planStartX, mixHex, planRoomPx, RuleMarksPrimitive,
  PLAN_LINE, PLAN_CAP, PLAN_WORD_OFF, PLAN_WORD_H, PLAN_WORD_PAD, PLAN_CHAR_W, PLAN_BAND_ALPHA, PLAN_TAG_ALPHA, SQUARE, AXIS_LABEL_H, TICK_BARS,
} from './ruleMarksPrimitive.js';
import { placePlan } from './placeMarks.js';
import { chartReadProps } from './chartProps.js';
import { readLineOf } from './chartRead.js';
import { levelsCardOf } from './levelsCard.js';
import { formatPriceBare } from './format.js';
import { formatTime } from '../chartUtils.js';
import { bodyFor, STATE_ROWS } from './__fixtures__/chartReadRecords.js';

const WORDS = { stop: 'Stop', target: 'Target' };
// 10 px a bar, 1 px a cent... 4 px a dollar around $100, a 400 × 300 pane.
const at = { toX: (t) => t * 10, toY: (p) => 600 - p * 4, spacing: 10, width: 400, height: 300 };
const PLAN = { stop: 96, target: 106, close: 100, time: 30, words: WORDS };
const box = (o) => ({ x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1 });
const sqBox = (s) => ({ x0: s.x, x1: s.x + SQUARE, y0: s.y - SQUARE / 2, y1: s.y + SQUARE / 2 });
const meet = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

describe('layoutPlan — LV-9\'s drawing', () => {
  it('two solid lines from the record\'s day\'s bar to the right edge, each with its cap; the band split at the close; Target above its line, Stop below', () => {
    const { under, words } = layoutPlan(PLAN, at);
    const [yT, yC, yS] = [600 - 424, 600 - 400, 600 - 384];
    expect(under).toEqual([
      { op: 'band', x0: 300, x1: 400, y0: yT, y1: yC, tone: 'target' },
      { op: 'band', x0: 300, x1: 400, y0: yC, y1: yS, tone: 'stop' },
      { op: 'planLine', x0: 300, x1: 400, y: yT, w: PLAN_LINE, tone: 'target' },
      { op: 'planCap', x: 300, y0: yT - PLAN_CAP / 2, y1: yT + PLAN_CAP / 2, w: PLAN_LINE, tone: 'target' },
      { op: 'planLine', x0: 300, x1: 400, y: yS, w: PLAN_LINE, tone: 'stop' },
      { op: 'planCap', x: 300, y0: yS - PLAN_CAP / 2, y1: yS + PLAN_CAP / 2, w: PLAN_LINE, tone: 'stop' },
    ]);
    expect(words.map((w) => [w.text, w.tone, w.y, w.align])).toEqual([['Target', 'target', yT - PLAN_WORD_OFF, 'right'], ['Stop', 'stop', yS + PLAN_WORD_OFF, 'right']]);
    for (const w of words) expect(w.x1).toBeLessThanOrEqual(400);
  });
  it('LV-6 — no target: the stop line, its cap and its word, no band', () => {
    const { under, words } = layoutPlan({ ...PLAN, target: null }, at);
    expect(under.map((o) => [o.op, o.tone])).toEqual([['planLine', 'stop'], ['planCap', 'stop']]);
    expect(words.map((w) => w.text)).toEqual(['Stop']);
  });
  it('the record\'s day panned off the left: the lines span the pane, no cap; off the right: nothing at all; no bar: nothing', () => {
    const left = layoutPlan({ ...PLAN, time: -5 }, at);
    expect(left.under.filter((o) => o.op === 'planLine').map((o) => o.x0)).toEqual([0, 0]);
    expect(left.under.filter((o) => o.op === 'planCap')).toEqual([]);
    expect(layoutPlan({ ...PLAN, time: 41 }, at)).toEqual({ under: [], words: [], segments: [] });
    expect(layoutPlan(PLAN, { ...at, toX: () => null })).toEqual({ under: [], words: [], segments: [] });
    expect(planStartX(PLAN, at)).toBe(300);
    expect(planStartX({ ...PLAN, time: 41 }, at)).toBeNull();
  });
  it('a word stays inside the pane under the top inset: a target near the top puts its word under its line; a stop near the bottom, over its own', () => {
    const high = layoutPlan({ ...PLAN, target: 147 }, { ...at, top: 20 }); // the target at y 12, under a 20 px inset
    const t = high.words.find((w) => w.tone === 'target');
    // under its line (12 + 14 = 26), then kept whole under the inset: its box's top at 20, its centre at 27
    expect(t.y).toBe(Math.max(600 - 147 * 4 + PLAN_WORD_OFF, 20 + PLAN_WORD_H / 2));
    expect(t.y0).toBe(20);
    expect(t.y).toBeGreaterThan(600 - 147 * 4);
    const low = layoutPlan({ ...PLAN, stop: 76, close: 80, target: 90 }, at); // the stop at y 296
    const s = low.words.find((w) => w.tone === 'stop');
    expect(s.y).toBe(296 - PLAN_WORD_OFF);
    expect(s.y1).toBeLessThanOrEqual(300);
  });
  it('two words never on one another (the levels a few pixels apart, each word pushed in from an edge)', () => {
    const tight = layoutPlan({ stop: 145.5, target: 147, close: 146, time: 30, words: WORDS }, { ...at, top: 20 });
    const [a, b] = tight.words;
    expect(meet(box(a), box(b))).toBe(false);
  });
  it('a plan with no words draws its lines and no word', () => {
    expect(layoutPlan({ ...PLAN, words: undefined }, at).words).toEqual([]);
  });
});

describe('layoutRuleMarks with a plan: the plan is not a mark', () => {
  // Marks 4 and 5 on the record's day (bar 30) at the touch's low and the 20-session high, lit, as the levels card lights
  // them, with mark 1 and 7 close by: the squares must find room beside the plan's words.
  const items = [
    { n: 1, kind: 'tick', time: 30, value: 99, lit: false },
    { n: 4, kind: 'bracket', time: 30, value: 97, lit: true, times: [28, 29, 30] },
    { n: 5, kind: 'tick', time: 30, value: 106, lit: true },
    { n: 7, kind: 'tick', time: 30, value: 107.5, lit: false },
  ];
  it('without a plan the marks are laid out exactly as before (no plan, null, undefined: the same ops)', () => {
    const before = layoutRuleMarks({ items, stub: null }, at);
    expect(layoutRuleMarks({ items, stub: null, plan: null }, at)).toEqual(before);
    expect(layoutRuleMarks({ items, stub: null, plan: undefined }, at)).toEqual(before);
    expect(before.some((o) => /^(band|plan)/.test(o.op))).toBe(false);
  });
  it('drawn under the marks; words over the marks\' lines; squares last — and a square is only ever a mark\'s number', () => {
    const ops = layoutRuleMarks({ items, stub: null, plan: PLAN }, at);
    const kinds = ops.map((o) => o.op);
    const last = (k) => kinds.lastIndexOf(k);
    const first = (k) => kinds.indexOf(k);
    expect(last('planCap')).toBeLessThan(first('line'));
    expect(last('line')).toBeLessThan(first('planText'));
    expect(last('planText')).toBeLessThan(first('square'));
    expect(ops.filter((o) => o.op === 'square').map((o) => o.n).sort()).toEqual([1, 4, 5, 7]);
    // A mark never carries a plan word, and a plan word is never a mark's: only planText ops hold them.
    expect(ops.filter((o) => o.op !== 'planText' && (o.text === 'Stop' || o.text === 'Target'))).toEqual([]);
  });
  it('no square on a plan word — across panes, zooms and record days', () => {
    let scenes = 0;
    for (const width of [180, 260, 400]) {
      for (const spacing of [2, 5, 10]) {
        for (const day of [width / 10 - 1, width / 10 - 3, 12]) {
          const pane = { toX: (t) => t * spacing + (width - (width / 10) * spacing), toY: at.toY, spacing, width, height: 300, top: 18 };
          const shifted = items.map((m) => ({ ...m, time: day, times: m.times ? [day - 2, day - 1, day] : undefined }));
          const ops = layoutRuleMarks({ items: shifted, stub: null, plan: { ...PLAN, time: day } }, pane);
          const words = ops.filter((o) => o.op === 'planText');
          const squares = ops.filter((o) => o.op === 'square');
          if (words.length) scenes += 1;
          for (const w of words) for (const s of squares) expect(meet(box(w), sqBox(s)), `${width}/${spacing}/${day}: ${s.n} on ${w.text}`).toBe(false);
        }
      }
    }
    expect(scenes).toBeGreaterThan(20);
  });
  it('a square keeps off the plan\'s lines where it has room (mark 7 just over the target, its first place on the line)', () => {
    const ops = layoutRuleMarks({ items: [{ n: 7, kind: 'tick', time: 34, value: 106.5, lit: false }], stub: null, plan: { ...PLAN, time: 30 } }, at);
    const sq = ops.find((o) => o.op === 'square');
    const line = ops.find((o) => o.op === 'planLine' && o.tone === 'target');
    const on = sq.x < line.x1 && sq.x + SQUARE > line.x0 && sq.y - SQUARE / 2 < line.y + PLAN_LINE && sq.y + SQUARE / 2 > line.y - PLAN_LINE;
    expect(on).toBe(false);
    expect(TICK_BARS).toBe(7);
  });
});

describe('the plan\'s tags on the price scale', () => {
  const scene = { items: [{ n: 5, kind: 'tick', time: 30, value: 106, lit: true }, { n: 4, kind: 'bracket', time: 30, value: 97, lit: true, times: [28, 29, 30] }], plan: PLAN };
  // LT-2 (build prompt of 5 Dec 2026): at one price to the cent the scale carries the Target's tag alone (mark 5's own
  // label goes); a cent apart, both, stacked with their leaders as before.
  it('a tag for each level while its lines are in view, its text the price as the card prints it; at mark 5\'s price only the Target\'s (LT-2)', () => {
    expect(axisLabels(scene, { toY: at.toY, format: formatPriceBare, height: 300, toX: at.toX, width: 400 }).map((l) => [l.n, l.text, l.tone ?? null]))
      .toEqual([['target', '106.00', 'target'], [4, '97.00', null], ['stop', '96.00', 'stop']]);
  });
  it('a cent apart (LT-2), the target over mark 5\'s label, both stacked with leaders', () => {
    const apart = { ...scene, items: [{ ...scene.items[0], value: 105.99 }, scene.items[1]] };
    const labels = axisLabels(apart, { toY: at.toY, format: formatPriceBare, height: 300, toX: at.toX, width: 400 });
    expect(labels.map((l) => [l.n, l.text, l.tone ?? null])).toEqual([['target', '106.00', 'target'], [5, '105.99', null], [4, '97.00', null], ['stop', '96.00', 'stop']]);
    const [t, five] = labels;
    expect(Math.abs(t.y - five.y)).toBeLessThan(0.05);
    expect(five.labelY - t.labelY).toBeCloseTo(AXIS_LABEL_H, 9);
    const leaders = leaderOps(labels, 400);
    expect(leaders.filter((l) => l.n === 'target' || l.n === 5)).toHaveLength(2);
    expect(leaders.find((l) => l.n === 'target').tone).toBe('target');
    expect(leaders.find((l) => l.n === 5).tone).toBeUndefined();
  });
  it('no plan line in view, no tag; no plan, the labels are the marks\' alone, as before', () => {
    expect(axisLabels({ ...scene, plan: { ...PLAN, time: 41 } }, { toY: at.toY, format: formatPriceBare, toX: at.toX, width: 400 }).map((l) => l.n)).toEqual([5, 4]);
    const before = axisLabels({ items: scene.items }, { toY: at.toY, format: formatPriceBare, height: 300 });
    expect(axisLabels({ items: scene.items, plan: null }, { toY: at.toY, format: formatPriceBare, height: 300, toX: at.toX, width: 400 })).toEqual(before);
  });
});

describe("review LV2-2 — the tags and the marks' labels stack around the labels the library draws itself", () => {
  // Today's price at 99 (y 204) sits between mark 5 / the target (y 176) and mark 4 / the stop (y 212 / 216): stacked by
  // their own means alone, mark 4's label and the stop tag would ride up onto it. Mark 5 a cent under the target, so both
  // labels show (LT-2, build prompt of 5 Dec 2026: at one price only the Target's).
  const scene = { items: [{ n: 5, kind: 'tick', time: 30, value: 105.99, lit: true }, { n: 4, kind: 'bracket', time: 30, value: 97, lit: true, times: [28, 29, 30] }], plan: PLAN };
  const opts = { toY: at.toY, format: formatPriceBare, height: 300, toX: at.toX, width: 400 };
  const clear = (labels, y) => labels.every((l) => Math.abs(l.labelY - y) >= AXIS_LABEL_H - 1e-9);
  it("no label within a label's height of today's price; the labels a full label apart, in order; the pinned label never returned", () => {
    expect(clear(axisLabels(scene, opts), at.toY(99))).toBe(false); // the premise: without it they cover today's price
    const labels = axisLabels(scene, { ...opts, fixed: [at.toY(99)] });
    expect(labels.map((l) => l.n)).toEqual(['target', 5, 4, 'stop']);
    expect(clear(labels, at.toY(99))).toBe(true);
    for (let i = 1; i < labels.length; i++) expect(labels[i].labelY - labels[i - 1].labelY).toBeGreaterThanOrEqual(AXIS_LABEL_H - 1e-9);
    // each label keeps its own price (y), so a moved one gets its leader from there
    expect(labels.map((l) => l.y)).toEqual([at.toY(106), at.toY(105.99), at.toY(97), at.toY(96)]);
  });
  // Review LB2-4 (refuter LBV2-4): a run holding a pin was laid at pin ± k × 22 — no clamp to the pane, and around its
  // first pin only. Prices as y here (toY = identity), a 212 px pane as on a phone.
  const id = { toY: (p) => p, format: formatPriceBare, toX: at.toX, width: 400 };
  const inPane = (labels, H) => labels.every((l) => l.labelY - AXIS_LABEL_H / 2 >= -1e-9 && l.labelY + AXIS_LABEL_H / 2 <= H + 1e-9);
  const offPins = (labels, pins) => labels.every((l) => pins.every((p) => Math.abs(l.labelY - p) >= AXIS_LABEL_H - 1e-9));
  const inOrder = (labels) => labels.every((l, i) => i === 0 || l.labelY - labels[i - 1].labelY >= AXIS_LABEL_H - 1e-9);
  it('review LB2-4: today\'s price just under a target at the top of the scale — every label inside the pane, off the pin, in order', () => {
    // Mark 5 a cent off the target, so both labels show (LT-2).
    const sc = { items: [{ n: 5, kind: 'tick', time: 30, value: 42.41, lit: true }], plan: { stop: 160, target: 42.4, close: 100, time: 30, words: WORDS } };
    const labels = axisLabels(sc, { ...id, height: 212, fixed: [47] });
    expect(labels.map((l) => l.n)).toEqual(['target', 5, 'stop']);
    expect(inPane(labels, 212)).toBe(true);
    expect(offPins(labels, [47])).toBe(true);
    expect(inOrder(labels)).toBe(true);
  });
  it('review LB2-4: today\'s price just over mark 4 and the stop at the foot of the scale — inside the pane, off the pin, in order', () => {
    const sc = { items: [{ n: 4, kind: 'bracket', time: 30, value: 184.8, lit: true, times: [28, 29, 30] }], plan: { stop: 190.8, target: 60, close: 100, time: 30, words: WORDS } };
    const labels = axisLabels(sc, { ...id, height: 212, fixed: [172.8] });
    expect(labels.map((l) => l.n)).toEqual(['target', 4, 'stop']);
    expect(inPane(labels, 212)).toBe(true);
    expect(offPins(labels, [172.8])).toBe(true);
    expect(inOrder(labels)).toBe(true);
  });
  it('review LB2-4: two pins in one run (today and an S/R tag) — the stop tag a full label from each', () => {
    const sc = { items: [], plan: { stop: 106, target: 20, close: 60, time: 30, words: WORDS } };
    const labels = axisLabels(sc, { ...id, height: 300, fixed: [100, 112] });
    expect(inPane(labels, 300)).toBe(true);
    expect(offPins(labels, [100, 112])).toBe(true);
    expect(inOrder(labels)).toBe(true);
  });
  it('a pin far from every label moves none; no labels, nothing returned', () => {
    expect(axisLabels(scene, { ...opts, fixed: [290] })).toEqual(axisLabels(scene, opts));
    expect(axisLabels({ items: [] }, { ...opts, fixed: [204] })).toEqual([]);
  });
  // NR-3 (build prompt of 5 Dec 2026): with or without the plan — before it, only while the plan was in the scene, so with
  // no plan the marks' labels stacked over today's price (Phase 0 point 3).
  it("the primitive pins today's price (the series' last bar) and the price lines' own tags, plan or no plan (NR-3)", () => {
    const p = new RuleMarksPrimitive({ ink: 'white', paper: 'black', font: 'monospace', format: formatPriceBare, fixedPrices: () => [150] });
    const ts = { timeToCoordinate: (t) => t * 10, logicalToCoordinate: (l) => l * 10, timeToIndex: (t) => t };
    const last = (i, dir) => (i === Number.MAX_SAFE_INTEGER && dir === -1 ? { time: 31, open: 98, high: 99.5, low: 97.6, close: 99 } : null);
    // the library's tag: the last bar in view's value (lastValueData(false); review RT1-3) — here the series' last bar, in view
    const tag = () => ({ noData: false, price: 99, color: '#ffffff' });
    p.attached({ chart: { timeScale: () => ts, paneSize: () => ({ width: 400, height: 300 }) }, series: { priceToCoordinate: at.toY, dataByIndex: last, lastValueData: tag }, requestUpdate() {} });
    p.setScene({ items: scene.items, stub: null });
    expect(p._fixedYs(at.toY)).toEqual([at.toY(99), at.toY(150)]);
    expect(p.priceAxisViews().map((v) => v.coordinate())).toEqual(axisLabels({ items: scene.items }, { toY: at.toY, format: formatPriceBare, height: 300, fixed: [at.toY(99), at.toY(150)] }).map((l) => l.labelY));
    expect(p.priceAxisViews().every((v) => Math.abs(v.coordinate() - at.toY(99)) >= AXIS_LABEL_H - 1e-9)).toBe(true);
    p.setScene({ items: scene.items, stub: null, plan: PLAN });
    expect(p._fixedYs(at.toY)).toEqual([at.toY(99), at.toY(150)]);
    expect(p.priceAxisViews().every((v) => Math.abs(v.coordinate() - at.toY(99)) >= AXIS_LABEL_H - 1e-9)).toBe(true);
  });
});

describe("review LV2-1 — the plan's room past the last bar", () => {
  it("planRoomPx: the widest word with its padding, the cap's half and a little spare — 52 px for Stop and Target", () => {
    expect(planRoomPx(['Stop', 'Target'])).toBe(Math.ceil(6 * PLAN_CHAR_W + 2 * PLAN_WORD_PAD + PLAN_CAP / 2 + 4));
    expect(planRoomPx(['Stop', 'Target'])).toBe(52);
    expect(planRoomPx([])).toBe(0);
    expect(planRoomPx(null)).toBe(0);
  });
  it("with the record's day on the last bar and that room past it, the words sit right of the cap, clear of every candle", () => {
    const room = planRoomPx(['Stop', 'Target']);
    const { under, words } = layoutPlan({ ...PLAN, time: (400 - room) / 10 }, at); // the last bar, `room` px from the edge
    const cap = under.find((o) => o.op === 'planCap');
    expect(cap.x).toBe(400 - room);
    for (const w of words) expect(w.x0).toBeGreaterThan(cap.x + PLAN_CAP / 2);
    for (const l of under.filter((o) => o.op === 'planLine')) expect(l.x1 - l.x0).toBe(room);
  });
});

describe('RuleMarksPrimitive with a plan', () => {
  const COLORS = { stop: '#ff4d5e', target: '#3ddc97' };
  const fakeCtx = () => {
    const calls = [];
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { calls.push([k, ...a]); return k === 'measureText' ? { width: 30 } : undefined; }), set: (t, k, v) => { t[k] = v; calls.push([`=${String(k)}`, v]); return true; } });
    return { ctx, calls };
  };
  const attach = (plan = COLORS, paper = 'black') => {
    const p = new RuleMarksPrimitive({ ink: 'white', paper, font: 'monospace', format: formatPriceBare, plan });
    const ts = { timeToCoordinate: (t) => t * 10, logicalToCoordinate: (l) => l * 10, timeToIndex: (t) => t };
    p.attached({ chart: { timeScale: () => ts, paneSize: () => ({ width: 400, height: 300 }) }, series: { priceToCoordinate: at.toY }, requestUpdate() {} });
    return p;
  };
  it('draws the plan solid, in its own colours: the band at its tint, the lines and caps, the words — never a dash', () => {
    const p = attach();
    p.setScene({ items: [{ n: 5, kind: 'tick', time: 30, value: 106, lit: true }], stub: null, plan: PLAN });
    const { ctx, calls } = fakeCtx();
    p.paneViews()[0].renderer().draw({ useMediaCoordinateSpace: (fn) => fn({ context: ctx, mediaSize: { width: 400, height: 300 } }) });
    expect(calls.filter((c) => c[0] === 'setLineDash')).toEqual([['setLineDash', []]]);
    expect(calls.filter((c) => c[0] === '=strokeStyle').map((c) => c[1])).toEqual(expect.arrayContaining(['#ff4d5e', '#3ddc97', 'white']));
    expect(calls.some((c) => c[0] === '=globalAlpha' && c[1] === PLAN_BAND_ALPHA)).toBe(true);
    expect(calls.filter((c) => c[0] === 'fillRect')).toHaveLength(2 + 2); // two bands, two word boxes
    const texts = calls.filter((c) => c[0] === 'fillText').map((c) => c[1]);
    expect(texts).toEqual(['Target', 'Stop', '5']); // the words before the square
    // Each word in its own colour: the fill set just before it.
    const fills = [];
    calls.forEach((c, i) => { if (c[0] === 'fillText') fills.push([c[1], calls.slice(0, i).filter((x) => x[0] === '=fillStyle').at(-1)?.[1]]); });
    expect(fills.slice(0, 2)).toEqual([['Target', '#3ddc97'], ['Stop', '#ff4d5e']]);
  });
  // Review LB1-1 / LB2-3: the library paints its own scale numbers first and the tags over them, so a translucent tag let
  // "190.00" print through "193.49". A tag is opaque: the level's colour at PLAN_TAG_ALPHA mixed over the paper (round 7 D's
  // dark tint), its text in the colour; where the paper is not a hex colour, the colour itself with paper text.
  it('the tags (review LB1-1 / LB2-3): opaque — the level\'s colour mixed over the paper at PLAN_TAG_ALPHA, the text in the colour; the marks\' labels as before', () => {
    const p = attach(COLORS, '#0d0e12');
    // Mark 5 a cent under the target, so its label shows beside the Target's (LT-2).
    p.setScene({ items: [{ n: 5, kind: 'tick', time: 30, value: 105.99, lit: true }], stub: null, plan: PLAN });
    const views = p.priceAxisViews().map((v) => [v.text(), v.textColor(), v.backColor()]);
    // #3ddc97 over #0d0e12 at 0.22: 13 + 48 × 0.22 → 24, 14 + 206 × 0.22 → 59, 18 + 133 × 0.22 → 47; #ff4d5e: 66, 28, 35.
    expect(views).toEqual([['106.00', '#3ddc97', '#183b2f'], ['105.99', '#0d0e12', 'white'], ['96.00', '#ff4d5e', '#421c23']]);
    expect(PLAN_TAG_ALPHA).toBe(0.22);
    for (const v of [views[0], views[2]]) expect(v[2]).toMatch(/^#[0-9a-f]{6}$/); // the plan's tags: no alpha byte
    const q = attach();
    q.setScene({ items: [], stub: null, plan: PLAN });
    expect(q.priceAxisViews().map((v) => [v.text(), v.textColor(), v.backColor()])).toEqual([['106.00', 'black', '#3ddc97'], ['96.00', 'black', '#ff4d5e']]);
  });
  it('autoscaleInfo takes in both levels while the record\'s day is not past the right edge', () => {
    const p = attach();
    p.setScene({ items: [], stub: null, plan: PLAN });
    expect(p.autoscaleInfo(10, 40)).toEqual({ priceRange: { minValue: 96, maxValue: 106 } });
    expect(p.autoscaleInfo(31, 40)).toEqual({ priceRange: { minValue: 96, maxValue: 106 } }); // the day left of the range: the lines span it
    expect(p.autoscaleInfo(10, 29)).toBeNull(); // the day right of the range: no line in view
    p.setScene({ items: [], stub: null, plan: { ...PLAN, target: null } });
    expect(p.autoscaleInfo(10, 40)).toEqual({ priceRange: { minValue: 96, maxValue: 96 } });
  });
  it('no plan colours handed in: the ink (never undefined)', () => {
    const p = attach(null);
    expect(p.planColors).toEqual({ stop: 'white', target: 'white' });
  });
  it('mixHex: six and three digits, one opaque colour; any other form → null', () => {
    expect(mixHex('#3ddc97', '#0d0e12', 0.22)).toBe('#183b2f');
    expect(mixHex('#abc', '#000', 1)).toBe('#aabbcc');
    expect(mixHex('#abc', '#000', 0)).toBe('#000000');
    expect(mixHex('white', '#000', 0.5)).toBeNull();
    expect(mixHex('#3ddc97', 'black', 0.5)).toBeNull();
    expect(mixHex(null, '#000', 0.5)).toBeNull();
  });
});

describe('placePlan — the bar of the record\'s day', () => {
  // Weekdays 2 Nov – 20 Nov 2026, oldest first, as the chart's times.
  const days = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-16', '2026-11-17', '2026-11-18'];
  const daily = days.map((d) => formatTime(d, false));
  const weekly = ['2026-11-02', '2026-11-09', '2026-11-16'].map((d) => formatTime(d, false));
  const plan = { stop: 96, target: 106, close: 100, day: '2026-11-17' };
  it('1D: the day\'s own bar; 1W: the week bar holding it; the words ride along', () => {
    expect(placePlan({ plan, barTimes: daily, timeframe: '1D', words: WORDS })).toEqual({ stop: 96, target: 106, close: 100, time: daily[11], words: WORDS });
    expect(placePlan({ plan, barTimes: weekly, timeframe: '1W', words: WORDS }).time).toBe(weekly[2]);
  });
  it('no bar for the day, the Battle chart, no plan: null (never a nearest guess)', () => {
    expect(placePlan({ plan: { ...plan, day: '2026-11-19' }, barTimes: daily, timeframe: '1D', words: WORDS })).toBeNull();
    expect(placePlan({ plan, barTimes: daily, timeframe: 'battle', words: WORDS })).toBeNull();
    expect(placePlan({ plan: null, barTimes: daily, timeframe: '1D', words: WORDS })).toBeNull();
  });
});

describe('chartReadProps — the plan rides with the marks, on 1D and 1W only', () => {
  let body;
  let line;
  let card;
  beforeAll(async () => {
    body = await bodyFor('LEVELS_ABOVE_ONE', { session: '2026-11-17' });
    line = readLineOf(body, {});
    card = levelsCardOf(body, line);
  });
  const props = (o) => chartReadProps({ line, timeframe: '1D', battle: false, ruleOn: false, lit: card.lit, dailyDates: [], ...o });
  it('the levels card shown: marks 4 and 5 lit and the plan, with its words', () => {
    const p = props({ plan: card.plan });
    expect(p.ruleMarks.lit).toEqual([4, 5]);
    expect(p.ruleMarks.plan).toEqual({ ...card.plan, words: { stop: 'Stop', target: 'Target' } });
    expect(props({ timeframe: '1W', plan: card.plan }).ruleMarks.plan).toBeTruthy();
  });
  it('no plan: no key at all (the props are what they were)', () => {
    expect(props({ plan: null })).toEqual(props({}));
    expect('plan' in props({}).ruleMarks).toBe(false);
  });
  it('the Battle chart: the stub alone, never a plan', () => {
    const p = chartReadProps({ line, timeframe: 'battle', battle: true, ruleOn: true, lit: [4, 5], dailyDates: [], plan: card.plan });
    expect(Object.keys(p)).toEqual(['dailyStub']);
  });
  it('the plan alone (the Rule chip off and no mark lit) still reaches the chart', () => {
    const p = props({ lit: [], plan: card.plan });
    expect(p.ruleMarks.shown).toEqual([]);
    expect(p.ruleMarks.plan).toBeTruthy();
  });
  it('review LV2-1: planRoom asked for — the room in px on 1D and 1W, beside the marks; never on the Battle chart; not asked, the marks\' room (SE-3)', () => {
    expect(props({ planRoom: true }).planRoom).toBe(planRoomPx(['Stop', 'Target']));
    expect(props({ timeframe: '1W', planRoom: true }).planRoom).toBe(52);
    // SE-3 (build prompt of 4 Dec 2026; V1.4's reading): a read with marks keeps the marks' room (41 px); the plan's is wider.
    expect(props({}).planRoom).toBe(41);
    expect(props({ planRoom: false })).toEqual(props({}));
    expect(Object.keys(chartReadProps({ line, timeframe: 'battle', battle: true, ruleOn: true, lit: [], dailyDates: [], planRoom: true }))).toEqual(['dailyStub']);
  });
  it('display agreement: the card\'s printed levels are the tags\' text with the dollar sign', () => {
    expect(card.stop.price).toBe(`$${formatPriceBare(card.plan.stop)}`);
    expect(card.target.price).toBe(`$${formatPriceBare(card.plan.target)}`);
  });
});

it('PLAN_WORD_H is the word box\'s height the squares keep off', () => {
  expect(PLAN_WORD_H).toBe(14);
});

// Review LB1-3 (refuter LBV1-3): at the 390 × 844 shot's geometry (look4: pane 330 × 212, the record's day at x 271.9, 3.42 px a
// bar, the stop at y 93.7 and the target at 42.4, LEVELS_ABOVE_ONE) square ④ was put ON the stop line — the nearby place
// "clear of every square" ignored the plan — though a nearby place clear of the plan existed. A square keeps off the plan's
// lines wherever any place does; with no plan the layout is as before (the rows above).
describe('review LB1-3 — a numbered square never sits on a plan line where a place clear of the plan exists', () => {
  const SESSION = '2026-11-17';
  let B;
  beforeAll(async () => { B = await bodyFor('LEVELS_ABOVE_ONE', { session: SESSION }); });
  const GEOM = {
    '390x844': { W: 330, H: 212, xRec: 271.9, pitch: 3.42, yStop: 93.7, yTarget: 42.4, top: 20 },
    '1280x800': { W: 536, H: 384, xRec: 474, pitch: 5.97, yStop: 170, yTarget: 76.8, top: 20 },
  };
  const meets = (l, s) => { const half = l.w / 2 + 1; return l.x0 - half < s.x + SQUARE && l.x1 + half > s.x && l.y - half < s.y + SQUARE / 2 && l.y + half > s.y - SQUARE / 2; };
  for (const [size, g] of Object.entries(GEOM)) {
    it(`${size}: no square on the stop or the target line; every square still beside its own mark's row`, () => {
      const rows = STATE_ROWS.LEVELS_ABOVE_ONE(SESSION); // newest first: a row's index = sessions back from the record's day
      const index = new Map(rows.map((r, i) => [r.date, i]));
      const back = (d) => index.get(d);
      const line = readLineOf(B, {});
      const plan = levelsCardOf(B, line).plan;
      const k = (g.yStop - g.yTarget) / (plan.target - plan.stop);
      const toY = (p) => g.yStop - (p - plan.stop) * k;
      const items = line.marks.map((m) => ({
        n: m.n, kind: m.kind, value: m.value, lit: m.n === 4 || m.n === 5,
        time: back(m.day) + (m.sessionsBack || 0), ...(m.days ? { times: m.days.map(back) } : {}),
      }));
      const scene = { items, stub: null, plan: { stop: plan.stop, target: plan.target, close: plan.close, time: 0, words: WORDS } };
      const ops = layoutRuleMarks(scene, { toX: (t) => g.xRec - t * g.pitch, toY, spacing: g.pitch, width: g.W, height: g.H, top: g.top });
      const squares = ops.filter((o) => o.op === 'square');
      const lines = ops.filter((o) => o.op === 'planLine');
      expect(lines).toHaveLength(2);
      expect(squares.map((s) => s.n).sort()).toEqual(items.map((m) => m.n).sort());
      expect(squares.filter((s) => lines.some((l) => meets(l, s))).map((s) => s.n)).toEqual([]);
    });
  }
});

// Review LB2-2 (refuter LBV2-2): on a battle mount (look4, 390 × 844) the idea's "wrong below" line ran 16 px under the stop
// line, and the Stop word — 14 px under its own line, on a paper box — sat on it and hid it there, reading as that line's
// title. A plan word keeps off every line the chart draws itself (its price lines and today's price line): its other side,
// else centred on its own line (the next describe), inside the pane, off the plan's other line and the other word.
describe("review LB2-2 — a plan word never on another line the chart draws", () => {
  const id = { toX: (t) => t * 10, toY: (p) => p, width: 330, height: 212, top: 20 };
  const plan = { stop: 107.4, target: 42, close: 90, time: 20, words: WORDS };
  const word = (out, text) => out.words.find((w) => w.text === text);
  const crosses = (b, y) => y > b.y0 - 2 && y < b.y1 + 2;
  it('the battle mount\'s geometry: the idea line 16 px under the stop — Stop goes above its own line, clear of both', () => {
    expect(crosses(word(layoutPlan(plan, id), 'Stop'), 123.6)).toBe(true); // the premise: where it sat
    const out = layoutPlan(plan, { ...id, chartLines: [123.6] });
    const stop = word(out, 'Stop');
    expect(crosses(stop, 123.6)).toBe(false);
    expect(crosses(stop, 107.4)).toBe(false);
    expect(stop.y).toBeCloseTo(107.4 - PLAN_WORD_OFF, 9);
    expect(word(out, 'Target')).toEqual(word(layoutPlan(plan, id), 'Target'));
  });
  it('lines on both sides near: centred on its own line, clear of both; no line near: exactly as before', () => {
    const out = layoutPlan(plan, { ...id, chartLines: [123.6, 93] });
    const stop = word(out, 'Stop');
    for (const y of [123.6, 93, 42]) expect(crosses(stop, y)).toBe(false);
    expect(stop.y).toBeCloseTo(107.4, 9);
    expect(layoutPlan(plan, { ...id, chartLines: [180, 5] })).toEqual(layoutPlan(plan, id));
    expect(layoutPlan(plan, { ...id, chartLines: [] })).toEqual(layoutPlan(plan, id));
  });
  it('the primitive: the lines the chart draws (today\'s price line and every price line) only while the plan is in the scene', () => {
    const p = new RuleMarksPrimitive({ ink: 'white', paper: 'black', font: 'monospace', format: formatPriceBare, linePrices: () => [96.5, 140] });
    const ts = { timeToCoordinate: (t) => t * 10, logicalToCoordinate: (l) => l * 10, timeToIndex: (t) => t };
    const last = (i, dir) => (i === Number.MAX_SAFE_INTEGER && dir === -1 ? { time: 31, open: 98, high: 99.5, low: 97.6, close: 99 } : null);
    p.attached({ chart: { timeScale: () => ts, paneSize: () => ({ width: 400, height: 300 }) }, series: { priceToCoordinate: at.toY, dataByIndex: last }, requestUpdate() {} });
    p.setScene({ items: [], stub: null });
    expect(p._lineYs(at.toY)).toEqual([]);
    p.setScene({ items: [], stub: null, plan: PLAN });
    expect(p._lineYs(at.toY)).toEqual([at.toY(99), at.toY(96.5), at.toY(140)]);
  });
});

// Review LB2-2, after the fix (look4 on the battle fixture): the word stepped a word's height out, past the idea's line, and
// sat just under it — again that line's title (390 × 844: Stop 28 px under its own line, the dashed line 12.7 px under it;
// 1280 × 800: 42 px under, past two lines). A word moves only to a place with no line of the chart's between it and its own
// line; where no such place is clear, it sits centred on its own line, which runs into it.
describe('review LB2-2 — no line of the chart\'s between a plan word and its own line', () => {
  const word = (out, text) => out.words.find((w) => w.text === text);
  const parted = (w, own, ys) => ys.filter((y) => (w.y > own ? y > own && y < w.y0 : y < own && y > w.y1));
  it('390 × 844, the battle fixture: no clear place beside its line — Stop centred on its own line', () => {
    const lines = [90.2, 101.6, 112, 122.7];
    const out = layoutPlan({ stop: 107.4, target: 61.9, close: 90.2, time: 20, words: WORDS }, { toX: (t) => t * 10, toY: (p) => p, width: 330, height: 212, top: 20, chartLines: lines });
    const stop = word(out, 'Stop');
    expect(parted(stop, 107.4, lines)).toEqual([]);
    expect(stop.y).toBeCloseTo(107.4, 9);
  });
  it('1280 × 800, the battle fixture: centred on its own line, clear of every line of the chart\'s', () => {
    const lines = [154.4, 177.3, 198.4, 220];
    const out = layoutPlan({ stop: 189, target: 100.2, close: 154.4, time: 40, words: WORDS }, { toX: (t) => t * 10, toY: (p) => p, width: 536, height: 396, top: 20, chartLines: lines });
    const stop = word(out, 'Stop');
    expect(parted(stop, 189, lines)).toEqual([]);
    expect(stop.y).toBeCloseTo(189, 9);
    expect(lines.filter((y) => y > stop.y0 - 2 && y < stop.y1 + 2)).toEqual([]);
  });
  it('a line on one side only: the other side, a title\'s place, as before', () => {
    const out = layoutPlan({ stop: 107.4, target: 42, close: 90, time: 20, words: WORDS }, { toX: (t) => t * 10, toY: (p) => p, width: 330, height: 212, top: 20, chartLines: [123.6] });
    expect(word(out, 'Stop').y).toBeCloseTo(107.4 - PLAN_WORD_OFF, 9);
  });
  it('a line of the chart\'s within 3 px of the word\'s own line is the same line: the word keeps its place (320 × 640, today 2.3 px under the target)', () => {
    const out = layoutPlan({ stop: 90.7, target: 66.4, close: 68.7, time: 20, words: WORDS }, { toX: (t) => t * 10, toY: (p) => p, width: 260, height: 212, top: 46, chartLines: [68.7] });
    const target = word(out, 'Target');
    expect(target.y).toBeCloseTo(66.4 + PLAN_WORD_OFF, 9);
    expect([68.7].filter((y) => y > target.y0 - 2 && y < target.y1 + 2)).toEqual([]);
  });
  it('a line between the default place and its own line, not under the word: the word still moves (Target, 5 px over its line)', () => {
    const out = layoutPlan({ stop: 107.4, target: 60, close: 90, time: 20, words: WORDS }, { toX: (t) => t * 10, toY: (p) => p, width: 330, height: 212, top: 20, chartLines: [55] });
    const target = word(out, 'Target');
    expect(parted(target, 60, [55])).toEqual([]);
    expect(target.y).toBeCloseTo(60 + PLAN_WORD_OFF, 9);
  });
});

// Review LB3-5 (refuter LBV3-5): the price-scale views read the pane's width for the plan on every paint, plan or none —
// one library read PR A never made. Without a plan, one paneSize() read per call (the height), as in PR A.
it('review LB3-5: no plan — the price-scale views read the pane once (its height), as before; with a plan, its width too', () => {
  let reads = 0;
  const p = new RuleMarksPrimitive({ ink: 'white', paper: 'black', font: 'monospace', format: formatPriceBare });
  const ts = { timeToCoordinate: (t) => t * 10, logicalToCoordinate: (l) => l * 10, timeToIndex: (t) => t };
  p.attached({ chart: { timeScale: () => ts, paneSize: () => { reads += 1; return { width: 400, height: 300 }; } }, series: { priceToCoordinate: at.toY }, requestUpdate() {} });
  p.setScene({ items: [{ n: 5, kind: 'tick', time: 30, value: 106, lit: true }], stub: null });
  p.priceAxisViews();
  expect(reads).toBe(1);
  reads = 0;
  p.setScene({ items: [{ n: 5, kind: 'tick', time: 30, value: 106, lit: true }], stub: null, plan: PLAN });
  p.priceAxisViews();
  expect(reads).toBe(2);
});

// Review LB2-10 (refuter LBV2-10): (a) with the price scale dragged so a plan line is off the pane, its word was clamped in
// and shown with no line; (b) a moved tag's leader was drawn after the words, through its own word's box.
describe('review LB2-10 — a word only with its line in the pane; the leaders under the words', () => {
  const id = { toX: (t) => t * 10, toY: (p) => p, width: 330, height: 212, top: 20 };
  it('(a) a line above or below the pane: no word for it; the other line keeps its word', () => {
    const up = layoutPlan({ stop: 150, target: -30, close: 100, time: 20, words: WORDS }, id);
    expect(up.words.map((w) => w.text)).toEqual(['Stop']);
    const down = layoutPlan({ stop: 240, target: 60, close: 100, time: 20, words: WORDS }, id);
    expect(down.words.map((w) => w.text)).toEqual(['Target']);
    expect(layoutPlan({ stop: 150, target: 60, close: 100, time: 20, words: WORDS }, id).words.map((w) => w.text)).toEqual(['Target', 'Stop']);
  });
  it('(b) withLeaders: the leaders before the first plan word (its paper box over them); with no plan word, last as before', () => {
    const ops = [{ op: 'band' }, { op: 'line' }, { op: 'planText', text: 'Target' }, { op: 'planText', text: 'Stop' }, { op: 'square' }];
    const leaders = [{ op: 'path', n: 'target' }];
    expect(withLeaders(ops, leaders).map((o) => o.op)).toEqual(['band', 'line', 'path', 'planText', 'planText', 'square']);
    const plain = [{ op: 'line' }, { op: 'square' }];
    expect(withLeaders(plain, leaders)).toEqual([...plain, ...leaders]);
  });
});
