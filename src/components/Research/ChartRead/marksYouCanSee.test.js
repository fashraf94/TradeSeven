// src/components/Research/ChartRead/marksYouCanSee.test.js
//
// MARKS YOU CAN SEE (build prompt of 4 Dec 2026, §3 SE-2, SE-3, FA-7; spec docs/specs/CHART_READ_SPEC_V1.md V1.4) — the
// marks' layout and drawing, pure:
//   SE-3  Phase 0's fixture (the founder's DIS phone: seven marks in the last 20 of about 110 bars on a 335 px plot, mark 3 a
//         few px from mark 2), for valid · Pullback, stretched and not in an uptrend, at SE-1's opening 47 bars and pinched
//         out to all 110, with the marks' room: every mark has a square; every square touches an end of its own tick or is
//         joined to one by a single hairline; none is nearer another mark's stroke than its own (the fixture's checks,
//         __fixtures__/marksGeometry.js, written apart from the layout's own helpers).
//   SE-2  while any mark is lit, every unlit mark's tick, square, number and hairline at UNLIT_STRENGTH; with none lit, or
//         with the Rule chip off (only the card's own marks, all lit), nothing is dimmed.
//   FA-7  a square never shares a row with a plan word within WORD_ROW_CLEAR of it, and tries the far side of its tick first.
//   The layout cache: a redraw with nothing changed lays nothing out again; any change lays the marks out afresh.

import { describe, it, expect, beforeAll } from 'vitest';
import { STATE_ROWS, bodyFor } from './__fixtures__/chartReadRecords.js';
import { marksOf } from './marks.js';
import { placeMarks } from './placeMarks.js';
import { readLineOf } from './chartRead.js';
import { chartReadProps, MARKS_ROOM, PHONE_PLOT_H, recentBarCount } from './chartProps.js';
import { layoutRuleMarks, mixHex, RuleMarksPrimitive, SQUARE, TICK_BARS, UNLIT_STRENGTH, WORD_ROW_CLEAR } from './ruleMarksPrimitive.js';
import { se3Faults, touchesOwnEnd, endsOf } from './__fixtures__/marksGeometry.js';
import { formatTime } from '../chartUtils.js';
import { formatPriceBare } from './format.js';

const SESSION = '2026-11-17';
const PLOT_W = 335; // Phase 0 point 1: the phone's plot (the time scale's width) at 390 px
const H = PHONE_PLOT_H;
const TOP = 30; // FU-6's inset (the plot's top line), under the price scale's own top margin (0.2 × 240 = 48 px)
const EARLIER = 30; // sessions before the fixture's 80: about 110 in all, as the 1D window holds (Phase 0 point 1)
const STATES = ['VALID_PULLBACK', 'EXTENDED', 'DOWNTREND'];

const prevWeekday = (d) => {
  const t = new Date(`${d}T00:00:00Z`);
  do t.setUTCDate(t.getUTCDate() - 1); while (t.getUTCDay() === 0 || t.getUTCDay() === 6);
  return t.toISOString().slice(0, 10);
};

/** One state's chart: its bars oldest first, their times, the dates newest first (as the read's dailyDates), its marks. */
const FIX = {};
beforeAll(async () => {
  for (const state of STATES) {
    const rows = STATE_ROWS[state](SESSION); // newest first
    const more = [];
    let d = rows.at(-1).date;
    for (let i = 0; i < EARLIER; i += 1) { d = prevWeekday(d); more.push({ ...rows.at(-1), date: d }); }
    const newest = [...rows, ...more];
    const body = await bodyFor(state, { session: SESSION });
    FIX[state] = { bars: [...newest].reverse(), dates: newest.map((r) => r.date), marks: marksOf(body.read), body };
  }
});

/**
 * The pane at a zoom: the last `visible` bars, `room` px kept past the last one (as the library's rightOffsetPixels), and a
 * price scale like the library's autoscale — the bars and marks in view, inside its margins (0.2 top, 0.1 bottom).
 */
function paneOf(state, { visible, room = MARKS_ROOM, move3 = 3, moves = null }) {
  const { bars, dates, marks } = FIX[state];
  const times = bars.map((b) => formatTime(b.date, false));
  const first = bars.length - visible;
  const spacing = (PLOT_W - room) / visible;
  const index = new Map(times.map((t, i) => [t, i]));
  const toX = (t) => (index.has(t) ? (index.get(t) - first + 0.5) * spacing : null);
  const inView = bars.slice(first);
  const lo0 = Math.min(...inView.map((b) => b.low), ...marks.map((m) => m.value));
  const hi0 = Math.max(...inView.map((b) => b.high), ...marks.map((m) => m.value));
  // Phase 0 point 2: the 50-day and the 50-day five sessions ago a few px apart (mark 3 `move3` px above mark 2). `moves`
  // (review L1-1): any marks moved so, { n: px above mark 2 } — mark 3 then only as it says.
  const m2 = marks.find((m) => m.n === 2);
  const by = moves ?? { 3: move3 };
  const moved = marks.map((m) => (by[m.n] != null && m2 ? { ...m, value: m2.value + (by[m.n] * (hi0 - lo0)) / (0.7 * H) } : m));
  const lo = Math.min(lo0, ...moved.map((m) => m.value));
  const hi = Math.max(hi0, ...moved.map((m) => m.value));
  const toY = (p) => H * 0.2 + ((hi - p) / (hi - lo)) * H * 0.7;
  return { pane: { toX, toY, spacing, width: PLOT_W, height: H, top: TOP }, times, dates, marks: moved };
}

const sceneOf = (state, at, lit = []) => ({
  items: placeMarks({ marks: at.marks, shown: at.marks.map((m) => m.n), lit, barTimes: at.times, timeframe: '1D', dailyDates: at.dates }),
});

describe('SE-3 — Phase 0\'s fixture: every square touches its tick or is joined to it, and is its own', () => {
  const ZOOMS = [['SE-1\'s opening bars', () => recentBarCount(PLOT_W)], ['pinched out to all of them', () => FIX.VALID_PULLBACK.bars.length]];
  const LITS = [[], [4], [2, 3]];
  it('the fixture is the founder\'s: about 110 bars, SE-1 opens on 47, every mark in the last 20 bars but the low, mark 3 a few px from mark 2', () => {
    expect(FIX.VALID_PULLBACK.bars).toHaveLength(110);
    expect(recentBarCount(PLOT_W)).toBe(47);
    const at = paneOf('VALID_PULLBACK', { visible: 110 });
    const items = sceneOf('VALID_PULLBACK', at).items;
    const last = at.times.length - 1;
    const back = (t) => last - at.times.indexOf(t);
    expect(items.map((i) => i.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(items.filter((i) => i.n !== 6).every((i) => back(i.time) < 20)).toBe(true);
    const y = (n) => at.pane.toY(items.find((i) => i.n === n).value);
    expect(Math.abs(y(3) - y(2))).toBeCloseTo(3, 5);
    // pinched out the plot gives each bar under 3 px (Phase 0 point 1's crowding)
    expect(at.pane.spacing).toBeLessThan(3);
  });
  for (const state of STATES) {
    for (const [zoom, visible] of ZOOMS) {
      it(`${state}, ${zoom}: with no mark lit, the touch lit, and a lit pair — no square is left off and none fails SE-3`, () => {
        for (const lit of LITS) {
          const at = paneOf(state, { visible: visible() });
          const scene = sceneOf(state, at, lit);
          const ops = layoutRuleMarks(scene, at.pane);
          const label = `${state} ${visible()} bars, lit [${lit}]`;
          expect(ops.filter((o) => o.op === 'square').map((o) => o.n), label).toEqual(scene.items.map((i) => i.n));
          expect(se3Faults(ops, at.pane), label).toEqual([]);
        }
      });
    }
  }
  it('mark 3 beside mark 2 (Phase 0 point 2): square 3 touches its own tick or is joined to it — never left apart from it', () => {
    for (const move3 of [-4, -2, 2, 4, 6]) {
      const at = paneOf('VALID_PULLBACK', { visible: recentBarCount(PLOT_W), move3 });
      const ops = layoutRuleMarks(sceneOf('VALID_PULLBACK', at, [2, 3]), at.pane);
      const s3 = ops.find((o) => o.op === 'square' && o.n === 3);
      const hair = ops.find((o) => o.op === 'hair' && o.n === 3);
      expect(touchesOwnEnd(ops, s3) || !!hair, `move ${move3}`).toBe(true);
      expect(se3Faults(ops, at.pane), `move ${move3}`).toEqual([]);
    }
  });
});

describe('review L1-1, L1-2 — every hairline in plain sight, and no square dropped where a place of its own exists', () => {
  // A pane of ticks alone, each { n, x, value, lit }, on the phone's plot (335 × 240, the top line's 30 px).
  const ticks = (list, spacing = 6.2) => {
    const X = new Map(list.map(([n, x]) => [n, x]));
    return {
      scene: { items: list.map(([n, , value, lit]) => ({ n, kind: 'tick', time: n, value, lit: !!lit })) },
      pane: { toX: (t) => X.get(t) ?? null, toY: (v) => v, spacing, width: PLOT_W, height: H, top: TOP },
    };
  };
  const squaresOf = (ops) => ops.filter((o) => o.op === 'square').map((o) => o.n);
  it('the fixture\'s rule: a hairline running under another square is a fault', () => {
    // mark 1's square touches its tick's right end; mark 2's hairline leaves its own right end straight through it
    const ops = [
      { op: 'line', x0: 100, x1: 120, y: 100, w: 1.3, n: 1 },
      { op: 'line', x0: 100, x1: 120, y: 103, w: 1.3, n: 2 },
      { op: 'hair', x0: 120, y0: 103, x1: 140, y1: 103, w: 1, n: 2 },
      { op: 'square', x: 120, y: 100, n: 1, lit: false },
      { op: 'square', x: 140, y: 103, n: 2, lit: false },
    ];
    expect(se3Faults(ops, { width: PLOT_W, height: H, top: TOP })).toContain('2: its hairline runs under square 1');
  });
  it('L1-1: three ticks a bar apart, 1 px apart in height — mark 3\'s end under square 2 is never where its hairline leaves', () => {
    const { scene, pane } = ticks([[1, 200, 100], [2, 193.8, 101], [3, 187.6, 102]]);
    const ops = layoutRuleMarks(scene, pane);
    expect(squaresOf(ops)).toEqual([1, 2, 3]);
    expect(se3Faults(ops, pane)).toEqual([]);
  });
  it('L1-1: Phase 0\'s fixture at 80 bars with marks 1, 3 and 7 moved beside mark 2, mark 4 lit — no hairline under square 7', () => {
    const at = paneOf('VALID_PULLBACK', { visible: 80, moves: { 3: -4, 1: -3, 7: -2 } });
    const scene = sceneOf('VALID_PULLBACK', at, [4]);
    const ops = layoutRuleMarks(scene, at.pane);
    expect(squaresOf(ops)).toEqual(scene.items.map((i) => i.n));
    expect(se3Faults(ops, at.pane)).toEqual([]);
  });
  it.each([
    ['three on one bar, 1 px apart', [[1, 257.9, 100], [2, 257.9, 101], [3, 257.9, 102]], 6.2],
    ['three on one bar, 1.5 px apart', [[1, 257.9, 100], [2, 257.9, 101.5], [3, 257.9, 103]], 6.2],
    ['four on one bar, 1 px apart', [[1, 257.9, 100], [2, 257.9, 101], [3, 257.9, 102], [4, 257.9, 103]], 6.2],
    ['three on one bar, 1 px apart, pinched out (2.7 px a bar)', [[1, 277.15, 100], [2, 277.15, 101], [3, 277.15, 102]], 2.7],
  ])('L1-2: %s — every square, each touching or joined in plain sight', (_, list, spacing) => {
    const { scene, pane } = ticks(list, spacing);
    const ops = layoutRuleMarks(scene, pane);
    expect(squaresOf(ops)).toEqual(list.map(([n]) => n));
    expect(se3Faults(ops, pane)).toEqual([]);
  });
  it('L1-1: Phase 0\'s fixture crowded — marks 1, 3 and 7 each within 4 px of mark 2, three states, three zooms, three lits: no SE-3 fault; a square is left off only where two marks are one line', () => {
    let left = 0;
    for (const state of STATES) for (const visible of [recentBarCount(PLOT_W), 80, FIX[state].bars.length]) {
      for (const m1 of [-4, -3, -2, 2, 3, 4]) for (const m3 of [-4, -2, 2, 4]) for (const m7 of [-3, -2, 2, 3]) for (const lit of [[], [4], [2, 3]]) {
        const at = paneOf(state, { visible, moves: { 1: m1, 3: m3, 7: m7 } });
        const scene = sceneOf(state, at, lit);
        const ops = layoutRuleMarks(scene, at.pane);
        const label = `${state} ${visible} bars, moves 1:${m1} 3:${m3} 7:${m7}, lit [${lit}]`;
        expect(se3Faults(ops, at.pane), label).toEqual([]);
        const drawn = squaresOf(ops);
        const off = scene.items.filter((i) => !drawn.includes(i.n));
        if (off.length > 0) {
          left += 1;
          expect(m1, `${label}: left off ${off.map((i) => i.n)}`).toBe(m7); // marks 1 and 7 on one line
          expect(off.some((i) => i.lit), label).toBe(false);
        }
      }
    }
    expect(left).toBeGreaterThan(0); // the identical lines do occur in the grid
  }, 60_000);
});

describe('SE-2 — while any mark is lit, the unlit marks at reduced strength', () => {
  const at = { toX: (t) => t * 10, toY: (p) => 300 - p, spacing: 10, width: 400, height: 300 };
  const scene = (lit) => ({ items: [
    { n: 1, kind: 'tick', time: 30, value: 150, lit: lit.includes(1) },
    { n: 2, kind: 'tick', time: 20, value: 100, lit: lit.includes(2) },
    { n: 4, kind: 'bracket', time: 25, value: 60, times: [24, 25, 26], lit: lit.includes(4) },
  ] });
  const strokes = (ops) => ops.filter((o) => ['line', 'path', 'hair', 'square'].includes(o.op) && typeof o.n === 'number');
  it('one named value, about 40 %', () => {
    expect(UNLIT_STRENGTH).toBe(0.4);
  });
  it('a mark lit: every unlit mark\'s tick, bracket and square dimmed; the lit mark\'s drawn in full', () => {
    const ops = layoutRuleMarks(scene([4]), at);
    for (const o of strokes(ops)) expect([o.op, o.n, o.dim === true], `${o.op} ${o.n}`).toEqual([o.op, o.n, o.n !== 4]);
  });
  it('a joined square\'s hairline dims with its mark', () => {
    // three ticks 4 px apart: none touches its tick, each is joined (FU-6's crowd)
    const crowd = { items: [1, 2, 3].map((n) => ({ n, kind: 'tick', time: 20, value: 1000 - 42 - (n - 1) * 4, lit: n === 2 })) };
    const ops = layoutRuleMarks(crowd, { ...at, toY: (p) => 1000 - p });
    const hairs = ops.filter((o) => o.op === 'hair');
    expect(hairs.length).toBeGreaterThan(0);
    for (const h of hairs) expect([h.n, h.dim === true]).toEqual([h.n, h.n !== 2]);
  });
  it('none lit: nothing dimmed', () => {
    expect(strokes(layoutRuleMarks(scene([]), at)).filter((o) => o.dim)).toEqual([]);
  });
  it('the Rule chip off: only the card\'s own marks are drawn, all lit — nothing dimmed', async () => {
    const body = await bodyFor('VALID_PULLBACK', { session: SESSION });
    const line = readLineOf(body);
    const dates = STATE_ROWS.VALID_PULLBACK(SESSION).map((r) => r.date);
    const p = chartReadProps({ line, timeframe: '1D', battle: false, ruleOn: false, lit: [4, 5], dailyDates: dates });
    const times = [...dates].reverse().map((d) => formatTime(d, false));
    const items = placeMarks({ ...p.ruleMarks, barTimes: times, timeframe: '1D' });
    expect(items.map((i) => [i.n, i.lit])).toEqual([[4, true], [5, true]]);
    const index = new Map(times.map((t, i) => [t, i]));
    const ops = layoutRuleMarks({ items }, { toX: (t) => index.get(t) * 4, toY: (v) => 400 - v, spacing: 4, width: 400, height: 300 });
    expect(strokes(ops).length).toBeGreaterThan(0);
    expect(strokes(ops).filter((o) => o.dim)).toEqual([]);
  });

  /** Draws a scene with a recording context: each stroke and each number with the colour and alpha it was drawn in. */
  const drawn = ({ ink, paper }, sc) => {
    const p = new RuleMarksPrimitive({ ink, paper, font: 'monospace', format: formatPriceBare });
    p.attached({ chart: { timeScale: () => ({ timeToCoordinate: at.toX, logicalToCoordinate: (l) => l * 10 }) }, series: { priceToCoordinate: at.toY }, requestUpdate() {} });
    p.setScene(sc);
    const st = { strokeStyle: null, fillStyle: null, globalAlpha: 1 };
    const out = { strokes: [], numbers: [] };
    let from = null;
    const ctx = new Proxy({}, {
      get: (t, k) => (k in t ? t[k] : (...a) => {
        if (k === 'moveTo') from = a;
        if (k === 'stroke') out.strokes.push({ from, color: st.strokeStyle, alpha: st.globalAlpha });
        if (k === 'fillText') out.numbers.push({ text: a[0], color: st.fillStyle, alpha: st.globalAlpha });
        return k === 'measureText' ? { width: 20 } : undefined;
      }),
      set: (t, k, v) => { t[k] = v; if (k in st) st[k] = v; return true; },
    });
    p.paneViews()[0].renderer().draw({ useMediaCoordinateSpace: (fn) => fn({ context: ctx, mediaSize: { width: 400, height: 300 } }) });
    return out;
  };
  const HEX = { ink: '#e6edf3', paper: '#0b1016' };
  it('drawn: an unlit mark\'s tick and number in the ink mixed 40 % over the paper, opaque; a lit mark\'s in full', () => {
    const faint = mixHex(HEX.ink, HEX.paper, 0.4);
    expect(faint).toBe('#63686e'); // each channel: paper + (ink − paper) × 0.4, rounded
    const out = drawn(HEX, scene([1]));
    const tickOf = (n) => out.strokes.find((s) => s.from && s.from[0] === at.toX(n === 1 ? 30 : 20) - (TICK_BARS / 2) * 10 && s.from[1] === at.toY(n === 1 ? 150 : 100));
    expect(tickOf(1)).toMatchObject({ color: HEX.ink, alpha: 1 });
    expect(tickOf(2)).toMatchObject({ color: faint, alpha: 1 });
    expect(out.numbers.find((x) => x.text === '1')).toMatchObject({ color: HEX.paper, alpha: 1 }); // lit: paper on a filled square
    expect(out.numbers.find((x) => x.text === '2')).toMatchObject({ color: faint, alpha: 1 });
    expect(out.numbers.find((x) => x.text === '4')).toMatchObject({ color: faint, alpha: 1 });
  });
  it('drawn with none lit: every tick and number in the ink', () => {
    const out = drawn(HEX, scene([]));
    expect(new Set(out.strokes.map((s) => s.color))).toEqual(new Set([HEX.ink]));
    expect(new Set(out.numbers.map((s) => s.color))).toEqual(new Set([HEX.ink]));
  });
  it('drawn with an ink that is not hex: the unlit mark at an alpha of UNLIT_STRENGTH', () => {
    const out = drawn({ ink: 'white', paper: 'black' }, scene([1]));
    const unlit = out.numbers.find((x) => x.text === '2');
    expect(unlit).toMatchObject({ color: 'white', alpha: UNLIT_STRENGTH });
    expect(out.numbers.find((x) => x.text === '1')).toMatchObject({ alpha: 1 });
  });
});

describe('FA-7 — no square shares a row with a plan word within WORD_ROW_CLEAR of it; the far side of its tick first', () => {
  // A 400 × 300 pane, 10 px a bar; the record's day at time 34 (x 340); the stop line at y 150, its word on the row under it
  // (y 164) at the pane's right edge; the touch's bracket under times 32 – 34, its bottom on that same row.
  const at = { toX: (t) => t * 10, toY: (p) => 1000 - p, spacing: 10, width: 400, height: 300 };
  const plan = { time: 34, stop: 850, target: 920, close: 880, words: { stop: 'Stop', target: 'Target' } };
  const nearWords = (ops) => {
    const words = ops.filter((o) => o.op === 'planText');
    const out = [];
    for (const s of ops.filter((o) => o.op === 'square')) {
      for (const w of words) {
        const sameRow = s.y - SQUARE / 2 < w.y1 && s.y + SQUARE / 2 > w.y0;
        const gap = Math.max(w.x0 - (s.x + SQUARE), s.x - w.x1, 0);
        if (sameRow && gap < WORD_ROW_CLEAR) out.push(`${s.n} ${gap.toFixed(1)} px from ${w.text}`);
      }
    }
    return out;
  };
  it('the touch\'s bracket ends 10 px short of the stop word on its row: its square goes to the far (left) side, touching', () => {
    const scene = { items: [{ n: 4, kind: 'bracket', time: 33, value: 844, times: [32, 33, 34], lit: true }], plan };
    const ops = layoutRuleMarks(scene, at);
    const word = ops.find((o) => o.op === 'planText' && o.text === 'Stop');
    const s4 = ops.find((o) => o.op === 'square' && o.n === 4);
    expect(word.y).toBe(164); // premise: the word's row is the bracket's
    expect(nearWords(ops)).toEqual([]);
    expect(touchesOwnEnd(ops, s4)).toBe(true);
    expect(s4.x + SQUARE).toBe(endsOf(ops, 4)[0][0]); // its left corner (x 315)
  });
  it('a tick on the word\'s row with its far side taken: its square never goes beside the word, and stays its own', () => {
    // mark 1's tick ends at x 375 on the stop word's row (y 164); mark 7's tick runs through its left touching place
    const scene = { items: [
      { n: 1, kind: 'tick', time: 34, value: 836, lit: true },
      { n: 7, kind: 'tick', time: 27, value: 836.5, lit: false },
    ], plan };
    const ops = layoutRuleMarks(scene, at);
    expect(ops.find((o) => o.op === 'planText' && o.text === 'Stop').y).toBe(164);
    expect(ops.filter((o) => o.op === 'square').map((o) => o.n).sort()).toEqual([1, 7]);
    expect(nearWords(ops)).toEqual([]);
    expect(se3Faults(ops, at)).toEqual([]);
  });
});

describe('the layout cache: a redraw with nothing changed lays nothing out again', () => {
  const make = () => {
    const map = { k: 1, dy: 0 };
    const p = new RuleMarksPrimitive({ ink: '#e6edf3', paper: '#0b1016', font: 'monospace', format: formatPriceBare });
    p.attached({ chart: { timeScale: () => ({ timeToCoordinate: (t) => t * 10 * map.k, logicalToCoordinate: (l) => l * 10 * map.k }) }, series: { priceToCoordinate: (v) => 300 - v + map.dy }, requestUpdate() {} });
    const texts = [];
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { if (k === 'fillText') texts.push(a); return k === 'measureText' ? { width: 20 } : undefined; }), set: (t, k, v) => { t[k] = v; return true; } });
    const draw = (w = 400) => { texts.length = 0; p.paneViews()[0].renderer().draw({ useMediaCoordinateSpace: (fn) => fn({ context: ctx, mediaSize: { width: w, height: 300 } }) }); return texts.map((x) => x.slice()); };
    return { p, map, draw };
  };
  const SCENE = { items: [{ n: 1, kind: 'tick', time: 20, value: 150, lit: true }, { n: 2, kind: 'tick', time: 20, value: 147, lit: false }] };
  it('the same scene, pane and coordinates: one layout for two draws, the same drawing', () => {
    const { p, draw } = make();
    p.setScene(SCENE);
    const a = draw();
    const b = draw();
    expect(p._layouts).toBe(1);
    expect(b).toEqual(a);
  });
  it('a pan, a zoom, a width, an inset or a new scene: laid out afresh, and drawn where the marks now are', () => {
    const { p, map, draw } = make();
    p.setScene(SCENE);
    const a = draw();
    map.dy = 20; // the price scale moved
    const b = draw();
    expect(p._layouts).toBe(2);
    expect(b.map((x) => x[2])).toEqual(a.map((x) => x[2] + 20));
    map.k = 1.5; // a zoom
    draw();
    expect(p._layouts).toBe(3);
    draw(360);
    expect(p._layouts).toBe(4);
    p.setTopInset(40);
    draw(360);
    expect(p._layouts).toBe(5);
    p.setScene(SCENE); // the same object handed again: never assumed unchanged
    draw(360);
    expect(p._layouts).toBe(6);
  });
});

describe('FA-9 — the primitive\'s scale: the levels by one rule, drawn or not', () => {
  const make = (scene) => {
    const p = new RuleMarksPrimitive({ ink: '#e6edf3', paper: '#0b1016', font: 'monospace', format: formatPriceBare });
    p.attached({ chart: { timeScale: () => ({ timeToIndex: (t) => t }) }, series: { priceToCoordinate: (v) => 300 - v }, requestUpdate() {} });
    p.setScene(scene);
    return p;
  };
  const items = [{ n: 1, kind: 'tick', time: 40, value: 150, lit: false }];
  const LV = { stop: 120, target: 170, time: 45 };
  it('the levels for the scale with no plan drawn: in the range while the record\'s day is not past the right edge', () => {
    const p = make({ items, planScale: LV });
    expect(p.autoscaleInfo(0, 50).priceRange).toEqual({ minValue: 120, maxValue: 170 });
    expect(p.autoscaleInfo(0, 44).priceRange).toEqual({ minValue: 150, maxValue: 150 }); // the day past the right edge
  });
  it('the same range with the plan drawn (the Levels card shown) as without (any other card)', () => {
    const shown = make({ items, planScale: LV, plan: { ...LV, close: 140, words: { stop: 'Stop', target: 'Target' } } });
    const other = make({ items, planScale: LV });
    for (const [a, b] of [[0, 50], [0, 44], [46, 60]]) expect(shown.autoscaleInfo(a, b)).toEqual(other.autoscaleInfo(a, b));
  });
  it('the scale\'s levels draw nothing: no line, word or tag', () => {
    const p = make({ items: [], planScale: LV });
    expect(p.priceAxisViews()).toEqual([]);
    expect(layoutRuleMarks({ items: [], planScale: LV }, { toX: (t) => t * 10, toY: (v) => 300 - v, spacing: 10, width: 400, height: 300 })).toEqual([]);
  });
});
