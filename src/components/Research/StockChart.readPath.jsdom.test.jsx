// @vitest-environment jsdom
//
// The Chart view's read — STOCKCHART ON THE READ'S PATH (build prompt of 3 Dec 2026, ST-1, ST-9, ST-12; FU-6 kept
// from the 2 Dec build, R-27 / R-28 fallen away with the compact chart; spec docs/specs/CHART_READ_SPEC_V1.md), on the real StockChart with a faked
// library whose time scale KEEPS its range (setVisibleLogicalRange stores it, getVisibleLogicalRange reads it back), so a
// range kept, restored or forgotten shows.
//   ST-1     one height: the volume bars stay (the compact chart went); the overlays (SMA, S/R) re-apply to a chart
//            rebuilt for its height (a turned phone).
//   R-27/28  fell away (§1): a rebuilt chart reads its range back as today, read's path or not, and no listener sits on
//            the chart's box (review RS3-1 / RS3-2).
//   ST-9     `topLine`: drawn in the O/H/L/C row's place at rest; a bar touched shows its O/H/L/C; leaving the bars brings
//            the line back (never dropped by the crosshair's throttle).
//   ST-12    `readPath`: each control-row pill a 44 × 44 tap target with today's look inside; without it, today's pills.
//   FU-6     where the read's marks are drawn, the price scale keeps the plot's top line clear (the O/H/L/C row or the
//            top line, as measured; no basis note any more, R7-3): a series provider that wraps the base (its own
//            margins kept) and adds the top margin; nothing drawn → the base.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const log = vi.hoisted(() => ({ charts: [], attached: [] }));
vi.mock('lightweight-charts', () => {
  const makeSeries = (kind, chart, opts) => {
    const s = {
      kind, opts: { ...(opts || {}) }, applied: [], data: null, setData(d) { s.data = d; }, createPriceLine(o) { s.lines = (s.lines || 0) + 1; return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions(o) { s.applied.push(o); Object.assign(s.opts, o); }, priceToCoordinate: (p) => 1000 - p,
      attachPrimitive(p) { log.attached.push({ series: s, primitive: p }); p.attached({ chart, series: s, requestUpdate() {} }); },
      detachPrimitive(p) { p.detached(); },
    };
    return s;
  };
  return {
    createChart: (el, opts) => {
      const ts = {
        range: null, calls: [],
        applyOptions() {}, scrollToRealTime() {},
        fitContent() { ts.calls.push('fit'); ts.range = { from: -0.5, to: chart.len - 0.5, fitted: true }; },
        setVisibleLogicalRange(r) { ts.calls.push(['set', { from: r.from, to: r.to }]); ts.range = { from: r.from, to: r.to }; },
        getVisibleLogicalRange() { return ts.range ? { from: ts.range.from, to: ts.range.to } : null; },
        timeToCoordinate: (t) => t / 1000, logicalToCoordinate: (l) => l * 8, timeToIndex: () => 0,
        subscribeVisibleLogicalRangeChange() {},
      };
      const chart = {
        el, opts, len: 0, series: [], removed: [],
        addSeries(kind, o) { const s = makeSeries(kind, chart, o); chart.series.push(s); return s; },
        removeSeries(s) { chart.removed.push(s); }, subscribeCrosshairMove(fn) { chart.crosshair = fn; },
        timeScale() { return ts; }, ts, paneSize: () => ({ width: 360, height: chart.opts.height }),
        priceScale() { return { width: () => 0 }; },
        applyOptions() {}, remove() { chart.gone = true; },
      };
      log.charts.push(chart);
      return chart;
    },
    createSeriesMarkers: () => ({ setMarkers() {}, detach() {} }),
    CandlestickSeries: 'Candlestick', HistogramSeries: 'Histogram', LineSeries: 'Line', AreaSeries: 'Area',
  };
});
vi.mock('../../services/websocketService', () => ({ getDailyHL: () => null }));

import StockChart from './StockChart.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
let container;
let root;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-18T18:44:00.000Z'));
  log.charts.length = 0; log.attached.length = 0;
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); });

/** `n` weekday daily bars, oldest first, ending on Tue 17 Nov 2026. */
function daily(n) {
  const out = [];
  const d = new Date('2026-11-17T00:00:00Z');
  while (out.length < n) {
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      const c = 140 + 0.37 * out.length;
      out.push({ date: d.toISOString().slice(0, 10), open: c - 0.4, high: c + 1.1, low: c - 1.2, close: c, adjusted_close: c, volume: 1000 + out.length });
    }
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return out.reverse();
}
const weekly = (n) => Array.from({ length: n }, (_, i) => {
  const d = new Date('2026-11-16T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 7 * (n - 1 - i));
  const c = 130 + i;
  return { date: d.toISOString().slice(0, 10), open: c - 1, high: c + 2, low: c - 2, close: c, volume: 5000 + i };
});
const D60 = daily(60);
const MARKS = [
  { n: 1, id: 'sma_fast', kind: 'tick', value: 160.1, day: '2026-11-17', ruleSet: 'tf-setup-v1', session: '2026-11-17' },
  { n: 7, id: 'extension_limit', kind: 'tick', value: 166.4, day: '2026-11-17', ruleSet: 'tf-setup-v1', session: '2026-11-17' },
];
const RULE = { marks: MARKS, shown: [1, 7], lit: [], dailyDates: D60.map((d) => d.date).reverse() };
const base = { rawData: null, onTimeframeChange: () => {}, levels: null, smaData: null, activeHighlight: null, ohlcvData: D60, timeframe: '1D' };
const render = (props) => act(() => { root.render(<StockChart {...base} {...props} />); });
const chart = () => log.charts.at(-1);
const kinds = (c = chart()) => c.series.map((s) => s.kind);

describe('ST-1: one height — the volume stays; the overlays re-apply to a chart rebuilt for its height', () => {
  it('off the read\'s path the chart is today\'s: volume bars, the range fitted', () => {
    render({ height: 400 });
    render({ height: 200 });
    expect(kinds()).toContain('Histogram');
    expect(log.charts.every((c) => c.ts.calls.every((x) => x === 'fit' || Array.isArray(x)))).toBe(true);
  });
  it('on the read\'s path at the phone\'s plot (240): the candles and the volume bars, the range fitted — never a compact chart', () => {
    render({ height: 240, readPath: true });
    expect(kinds()).toEqual(['Candlestick', 'Histogram']);
    expect(chart().ts.calls).toEqual(['fit']);
    const cs = chart().series.find((s) => s.kind === 'Candlestick');
    const bar = cs.data.at(-3);
    act(() => { vi.setSystemTime(new Date('2026-11-18T18:45:00.000Z')); chart().crosshair({ time: bar.time, seriesData: new Map([[cs, bar], [chart().series.find((s) => s.kind === 'Histogram'), { value: bar.volume }]]) }); });
    expect(container.textContent).toMatch(/Vol\s*1\.0K/);
  });
  it('on the read\'s path the SMA lines and the S/R levels re-apply to a chart rebuilt for its height (a turned phone)', () => {
    const smaData = { sma20: D60.slice(-25).map((d) => ({ date: d.date, value: d.close - 1 })).reverse(), sma50: [] };
    const levels = { support: [{ price: 150 }], resistance: [{ price: 170 }], currentPrice: 162 };
    render({ height: 240, readPath: true, smaData, levels });
    const click = (label) => act(() => { [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === label).click(); });
    click('SMA'); click('S/R');
    const lines = (c) => c.series.filter((s) => s.kind === 'Line').length;
    const levelLines = (c) => c.series.find((s) => s.kind === 'Candlestick').lines || 0;
    expect([lines(chart()), levelLines(chart())]).toEqual([1, 2]);
    render({ height: 400, readPath: true, smaData, levels });
    expect([lines(chart()), levelLines(chart())]).toEqual([1, 2]);
    render({ height: 240, readPath: true, smaData, levels });
    expect([lines(chart()), levelLines(chart())]).toEqual([1, 2]);
  });
});

describe('R-27 / R-28 fell away with the compact chart (§1): a rebuilt chart reads its range back as today, read\'s path or not', () => {
  // Review RS3-1 / RS3-2: the compact build's touch-and-intent guard is gone — no listener on the chart's box (main had
  // four capture listeners on the read's path; this build had put them on every chart, today's modal included).
  const CAPTURED = ['pointerdown', 'mousedown', 'touchstart', 'wheel'];
  it('no capture listener on the chart\'s box: on the read\'s path, off it, and across a rebuild', () => {
    const seen = [];
    const add = HTMLElement.prototype.addEventListener;
    const spy = vi.spyOn(HTMLElement.prototype, 'addEventListener').mockImplementation(function (type, fn, opts) {
      if (CAPTURED.includes(type) && opts && typeof opts === 'object' && opts.capture === true) seen.push(type);
      return add.call(this, type, fn, opts);
    });
    try {
      render({ height: 400 });
      render({ height: 240, readPath: true });
      render({ height: 300, readPath: true, timeframe: '1W', ohlcvData: weekly(40) });
    } finally { spy.mockRestore(); }
    expect(seen).toEqual([]);
  });
  it('the rebuild as the read lands (today\'s height → 240): the range read back from the chart, as every other rebuild', () => {
    render({ height: 534 });
    chart().ts.range = { from: 16.33, to: 80 };
    render({ height: 240, readPath: true });
    expect(chart().ts.calls).toEqual([['set', { from: 16.33, to: 80 }]]);
  });
  it('off the read\'s path the range read back is kept, as today (no press needed)', () => {
    render({ height: 400 });
    chart().ts.range = { from: 16.33, to: 80 };
    render({ height: 360 });
    expect(chart().ts.getVisibleLogicalRange()).toEqual({ from: 16.33, to: 80 });
  });
});

describe('ST-9: the plot\'s top line — today so far at rest, the bar\'s O/H/L/C while one is touched', () => {
  const TOP = <span data-top-test>Today so far $201.17 · above 12</span>;
  const row = () => container.querySelector('[data-plot-top-line]');
  const ohlc = () => /O\s*\d/.test(container.textContent);
  it('at rest the top line, in the O/H/L/C row\'s place; a touched bar shows its O/H/L/C; leaving the bars brings the line back at once', () => {
    render({ height: 240, readPath: true, topLine: TOP });
    expect(row().textContent).toBe('Today so far $201.17 · above 12');
    expect(ohlc()).toBe(false);
    const c = chart();
    const cs = c.series.find((s) => s.kind === 'Candlestick');
    const bar = cs.data.at(-3);
    act(() => { vi.setSystemTime(new Date('2026-11-18T18:45:00.000Z')); c.crosshair({ time: bar.time, seriesData: new Map([[cs, bar]]) }); });
    expect(row()).toBeNull();
    expect(ohlc()).toBe(true);
    expect(container.textContent).toContain(bar.close.toFixed(2));
    // within the crosshair's 50 ms throttle: leaving the bars is never dropped
    act(() => { vi.setSystemTime(new Date('2026-11-18T18:45:00.010Z')); c.crosshair({ time: undefined, seriesData: new Map() }); });
    expect(row().textContent).toBe('Today so far $201.17 · above 12');
    expect(ohlc()).toBe(false);
  });
  it('review RS2-2: a bar touched, then the chart rebuilt (1D → 1W) with no leave event — the top line is back at rest', () => {
    render({ height: 240, readPath: true, topLine: TOP });
    const c = chart();
    const cs = c.series.find((s) => s.kind === 'Candlestick');
    act(() => { vi.setSystemTime(new Date('2026-11-18T18:45:00.000Z')); c.crosshair({ time: cs.data.at(-3).time, seriesData: new Map([[cs, cs.data.at(-3)]]) }); });
    expect(row()).toBeNull();
    // a phone's crosshair stays after the lift (the library's exitMode OnNextTap); the 1W pill rebuilds the chart, and the
    // library unsubscribes its crosshair handlers before it goes, so no leave event ever comes
    render({ height: 240, readPath: true, topLine: TOP, timeframe: '1W', ohlcvData: weekly(40) });
    expect(chart()).not.toBe(c);
    expect(row()?.textContent).toBe('Today so far $201.17 · above 12');
    expect(ohlc()).toBe(false);
  });
  // Review L1-3: FA-6 lifts the crosshair on the read's path; where no top line is handed (1W with SMA on, FA-3; the Battle
  // chart) a lift within the 50 ms throttle of the touch must still bring the row back to the last bar.
  it.each([['1D', undefined], ['1W', 'weekly']])('review L1-3: the read\'s path without a top line (%s) — a lift within 50 ms of a touch brings the row back to the last bar', (timeframe, w) => {
    const data = w ? weekly(40) : undefined;
    render({ height: 240, readPath: true, timeframe, ...(data ? { ohlcvData: data } : {}) });
    const c = chart();
    const cs = c.series.find((s) => s.kind === 'Candlestick');
    const last = cs.data.at(-1);
    const bar = cs.data.at(-3);
    const closeShown = () => /C\s*(\d+\.\d\d)/.exec(container.textContent)?.[1];
    expect(bar.close.toFixed(2)).not.toBe(last.close.toFixed(2));
    expect(closeShown()).toBe(last.close.toFixed(2));
    act(() => { vi.setSystemTime(new Date('2026-11-18T18:45:00.000Z')); c.crosshair({ time: bar.time, seriesData: new Map([[cs, bar]]) }); });
    expect(closeShown()).toBe(bar.close.toFixed(2));
    act(() => { vi.setSystemTime(new Date('2026-11-18T18:45:00.010Z')); c.crosshair({ time: undefined, seriesData: new Map() }); });
    expect(closeShown()).toBe(last.close.toFixed(2));
  });
  it('without a top line (where today so far does not show, the Battle chart, every other chart): the O/H/L/C row as today', () => {
    render({ height: 240, readPath: true });
    expect(row()).toBeNull();
    expect(ohlc()).toBe(true);
    render({ height: 240 });
    expect(row()).toBeNull();
    expect(ohlc()).toBe(true);
  });
});

describe('ST-12: on the read\'s path every control-row pill is a 44 × 44 tap target; today\'s pills elsewhere', () => {
  const pills = () => [...container.querySelectorAll('button')].filter((b) => ['1D', '1W', 'SMA', 'S/R', 'Rule'].includes(b.textContent.trim()));
  it('readPath: 1D, 1W, SMA, S/R and Rule each at least 44 px each way, the look on a span inside, its type a button', () => {
    render({ height: 240, readPath: true, ruleChip: { on: true, onToggle: () => {}, label: 'Rule' } });
    const got = pills();
    expect(got.map((b) => b.textContent.trim())).toEqual(['1D', '1W', 'SMA', 'S/R', 'Rule']);
    for (const b of got) {
      expect([b.style.minHeight, b.style.minWidth, b.type], b.textContent).toEqual(['44px', '44px', 'button']);
      expect(b.querySelector('span')?.style.fontSize, b.textContent).toBe('inherit');
    }
  });
  it('without readPath: today\'s pills (no minimum, the look on the button itself)', () => {
    render({ height: 240 });
    for (const b of pills()) {
      expect(b.style.minHeight, b.textContent).toBe('');
      expect(b.querySelector('span'), b.textContent).toBeNull();
    }
  });
});

describe('FU-6: where marks are drawn, the price scale keeps the plot\'s top line clear (no basis note, R7-3)', () => {
  const provider = () => chart().series.find((s) => s.kind === 'Candlestick').opts.autoscaleInfoProvider;
  const withRowH = (h, fn) => {
    const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    let rowH = h;
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { return this.style?.top === '8px' && this.style?.position === 'absolute' ? rowH : 0; } });
    try { fn((x) => { rowH = x; }); } finally { if (desc) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', desc); else delete HTMLElement.prototype.offsetHeight; }
  };
  it('off the read\'s path, and on it with no mark drawn: no provider (the library\'s own scale)', () => {
    render({ height: 200 });
    expect(provider()).toBeUndefined();
    render({ height: 200, readPath: true, candleBasis: 'raw' });
    expect(provider()).toBeUndefined();
  });
  it('marks drawn on 1D: the top margin reaches the row\'s bottom and a square under it; the base range and margins kept', () => {
    withRowH(30, () => {
      render({ height: 200, readPath: true, candleBasis: 'raw', ruleMarks: RULE });
      const p = provider();
      expect(typeof p).toBe('function');
      const range = { minValue: 150, maxValue: 166.4 };
      // 0.2 × 200 = 40 px of the library's own margin; the row's bottom 30 + a 13 px square − 40 = 3 px more
      expect(p(() => ({ priceRange: range }))).toEqual({ priceRange: range, margins: { above: 3, below: 0 } });
      // the markers' own margins (a battle mount's record) are kept: the larger above, the same below
      expect(p(() => ({ priceRange: range, margins: { above: 20, below: 7 } }))).toEqual({ priceRange: range, margins: { above: 20, below: 7 } });
      expect(p(() => null)).toBeNull();
    });
  });
  it('a taller plot whose own 20 % already clears the row: no extra margin', () => {
    withRowH(30, () => {
      render({ height: 400, readPath: true, candleBasis: 'raw', ruleMarks: RULE });
      const r = { priceRange: { minValue: 1, maxValue: 2 } };
      expect(provider()(() => r)).toEqual({ priceRange: r.priceRange, margins: { above: 0, below: 0 } });
    });
  });
  it('a wrapped row (the top line or the O/H/L/C row) sets the clearance, held at its largest for the plot', () => {
    withRowH(30, (setRowH) => {
      render({ height: 200, readPath: true, candleBasis: 'raw', ruleMarks: RULE, topLine: <span>Today so far $160.62 · above 1</span> });
      const r = { priceRange: { minValue: 1, maxValue: 2 } };
      expect(provider()(() => r).margins.above).toBe(3);
      setRowH(52); // the top line wraps on a narrow plot: 52 + 13 − 40
      render({ height: 200, readPath: true, candleBasis: 'raw', ruleMarks: { ...RULE, lit: [7] }, topLine: <span>Today so far $160.62 · above 1 · above 5</span> });
      expect(provider()(() => r).margins.above).toBe(25);
      setRowH(30); // a touched bar's O/H/L/C row is shorter: the scale does not move
      render({ height: 200, readPath: true, candleBasis: 'raw', ruleMarks: RULE });
      expect(provider()(() => r).margins.above).toBe(25);
      expect(log.attached.at(-1).primitive.topInset).toBe(52); // the squares keep under it too
    });
  });
  it('review RS2-3: at rest the clearance already holds the O/H/L/C row (it wraps at 320 when the top line does not), so the first touch never moves the scale', () => {
    const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    // the top line one line (15 px), the O/H/L/C row wrapped to two (28 px) — Phase 0's measure at 320
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() {
      if (!(this.style?.top === '8px' && this.style?.position === 'absolute')) return 0;
      return this.hasAttribute('data-plot-top-line') ? 15 : 28;
    } });
    try {
      render({ height: 120, readPath: true, candleBasis: 'raw', ruleMarks: RULE, topLine: <span>Today so far $160.62 · above 1</span> });
      const r = { priceRange: { minValue: 1, maxValue: 2 } };
      const rest = provider()(() => r).margins.above;
      expect(rest).toBeCloseTo(28 + 13 - 24, 6); // 0.2 × 120 = 24 px of the library's own margin
      expect(container.querySelector('[data-plot-top-line]')).toBeTruthy(); // the top line is what shows
      const ghost = container.querySelector('[data-ohlc-ghost]'); // the row a touch will show: laid out, unseen, unread
      expect([ghost?.style.visibility, ghost?.getAttribute('aria-hidden')]).toEqual(['hidden', 'true']);
      const c = chart();
      const cs = c.series.find((s) => s.kind === 'Candlestick');
      act(() => { vi.setSystemTime(new Date('2026-11-18T18:45:00.000Z')); c.crosshair({ time: cs.data.at(-3).time, seriesData: new Map([[cs, cs.data.at(-3)]]) }); });
      expect(container.querySelector('[data-plot-top-line]')).toBeNull();
      expect(provider()(() => r).margins.above).toBe(rest);
      expect(container.querySelector('[data-ohlc-ghost]')).toBeNull(); // touched: the row itself shows, no copy
      // no marks drawn, or off the read's path: no copy at all
      render({ height: 120, readPath: true, topLine: <span>Today so far $160.62 · above 1</span> });
      expect(container.querySelector('[data-ohlc-ghost]')).toBeNull();
      render({ height: 120 });
      expect(container.querySelector('[data-ohlc-ghost]')).toBeNull();
    } finally { if (desc) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', desc); else delete HTMLElement.prototype.offsetHeight; }
  });
  it('the Rule chip off (no mark drawn, the primitive detached): the provider hands the base back', () => {
    render({ height: 200, readPath: true, candleBasis: 'raw', ruleMarks: RULE });
    const p = provider();
    render({ height: 200, readPath: true, candleBasis: 'raw' });
    const r = { priceRange: { minValue: 1, maxValue: 2 } };
    expect(p(() => r)).toBe(r);
  });
  it('the Battle chart\'s stub is a mark too: the same clearance', () => {
    const bars = Array.from({ length: 30 }, (_, i) => ({ date: new Date(Date.parse('2026-11-18T14:30:00Z') + i * 300_000).toISOString(), timestamp: Date.parse('2026-11-18T14:30:00Z') / 1000 + i * 300, open: 160, high: 161, low: 159, close: 160.5, volume: 10 }));
    render({ height: 200, readPath: true, timeframe: 'battle', battlePill: { label: 'Battle' }, ohlcvData: bars, dailyStub: { value: 160.1, label: 'Tue 20-day' } });
    const r = { priceRange: { minValue: 1, maxValue: 2 } };
    // the O/H/L/C row unmeasured in jsdom (0): no clearance to keep, the base
    expect(provider()(() => r)).toBe(r);
  });
});
