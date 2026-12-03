// @vitest-environment jsdom
//
// The Chart view's read — THE COMPACT CHART AND THE CLEAR TOP EDGE (build prompt of 2 Dec 2026, FU-5 and FU-6; spec
// docs/specs/CHART_READ_SPEC_V1.md V1.2), on the real StockChart with a faked library whose time scale KEEPS its range
// (setVisibleLogicalRange stores it, getVisibleLogicalRange reads it back), so a range kept, restored or forgotten shows.
//   FU-5  compact (handed only on the read's path): no volume bars; the last 30 sessions (1D) or 12 weeks (1W) in view,
//         all bars if fewer; back at full height the player's own range and the volume; a pan or zoom made while compact
//         lasts only while compact. The overlays (SMA, S/R) re-apply to the rebuilt chart on the read's path.
//   FU-6  where the read's marks are drawn, the price scale keeps the OHLC row and the basis note clear: a series
//         provider that wraps the base (its own margins kept) and adds the top margin; nothing drawn → the base.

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
const lastSet = (c = chart()) => [...c.ts.calls].reverse().find((x) => Array.isArray(x))?.[1] ?? null;
// The library's chart is rebuilt (a new createChart) on every change of height or data, as today; `len` for the fake fit.
// The player's own pan or zoom: a press on the chart (the read's path keeps a range only the player moved), then the range.
const pan = (range) => { act(() => { chart().el.dispatchEvent(new Event('pointerdown')); }); chart().ts.setVisibleLogicalRange(range); };
const withLen = () => { for (const c of log.charts) c.len = c.len || (c.series.find((s) => s.kind === 'Candlestick')?.data?.length ?? 0); };

describe('FU-5: the compact chart — no volume, the last sessions in view, the player\'s range kept for full height', () => {
  it('off the read\'s path (compact absent) the chart is today\'s: volume bars, the range fitted, no compact range', () => {
    render({ height: 400 });
    render({ height: 200 });
    expect(kinds()).toContain('Histogram');
    expect(log.charts.every((c) => c.ts.calls.every((x) => x === 'fit' || (Array.isArray(x) && x[1].from !== D60.length - 30.5)))).toBe(true);
  });
  it('full height on the read\'s path (compact false): the volume bars and today\'s fitted range', () => {
    render({ height: 400, compact: false });
    expect(kinds()).toEqual(['Candlestick', 'Histogram']);
    expect(chart().ts.calls).toEqual(['fit']);
  });
  it('1D compact: no volume series at all, and the last 30 sessions in view', () => {
    render({ height: 400, compact: false });
    render({ height: 200, compact: true });
    expect(kinds()).toEqual(['Candlestick']);
    expect(lastSet()).toEqual({ from: 60 - 30 - 0.5, to: 60 - 0.5 });
  });
  it('1W compact: the last 12 weeks', () => {
    const W = weekly(40);
    render({ height: 400, compact: false, timeframe: '1W', ohlcvData: W });
    render({ height: 200, compact: true, timeframe: '1W', ohlcvData: W });
    expect(kinds()).toEqual(['Candlestick']);
    expect(lastSet()).toEqual({ from: 40 - 12 - 0.5, to: 40 - 0.5 });
  });
  it('fewer bars than the compact range: every bar (fitted), never a range past the first bar', () => {
    const W = weekly(9);
    render({ height: 400, compact: false, timeframe: '1W', ohlcvData: W });
    render({ height: 200, compact: true, timeframe: '1W', ohlcvData: W });
    expect(chart().ts.calls).toEqual(['fit']);
  });
  it('the player\'s range comes back at full height; a pan while compact lasts only while compact', async () => {
    render({ height: 400, compact: false });
    pan({ from: 12, to: 41 }); // the player's own zoom at full height
    render({ height: 200, compact: true });
    expect(lastSet()).toEqual({ from: 29.5, to: 59.5 });
    pan({ from: 40, to: 52 }); // a pan while compact
    render({ height: 200, compact: true, ohlcvData: [...D60.slice(0, -1), { ...D60.at(-1), close: D60.at(-1).close + 0.21 }] }); // a live tick: rebuilt
    expect(chart().ts.getVisibleLogicalRange()).toEqual({ from: 40, to: 52 }); // kept while compact
    render({ height: 400, compact: false });
    expect(kinds()).toEqual(['Candlestick', 'Histogram']); // the volume is back
    expect(chart().ts.getVisibleLogicalRange()).toEqual({ from: 12, to: 41 }); // the player's own range, not the compact pan
    render({ height: 200, compact: true });
    expect(chart().ts.getVisibleLogicalRange()).toEqual({ from: 29.5, to: 59.5 }); // the compact pan was forgotten
  });
  it('a change of timeframe while compact: the new timeframe\'s last bars; back at full height, fitted (the old range is the other timeframe\'s)', () => {
    const W = weekly(40);
    render({ height: 400, compact: false });
    pan({ from: 12, to: 41 });
    render({ height: 200, compact: true });
    render({ height: 200, compact: true, timeframe: '1W', ohlcvData: W });
    expect(lastSet()).toEqual({ from: 27.5, to: 39.5 });
    render({ height: 400, compact: false, timeframe: '1W', ohlcvData: W });
    expect(chart().ts.calls.at(-1)).toBe('fit');
  });
  // R-27 (measured in Edge, follow-up review): a chart rebuilt in the frame it was made — its height settles as the read
  // lands (FU-4) — never laid out its fit; reading its range back kept a provisional one (bars 16–80 of 81 at 390 px).
  it('R-27: an untouched chart rebuilt for its height keeps the range it meant (the fit), never the range read back from it', () => {
    render({ height: 400, compact: false });
    chart().ts.range = { from: 16.33, to: 80 }; // the library's provisional range before its first layout (no press)
    render({ height: 360, compact: false }); // FU-4: the read lands, the plot gives way
    expect(chart().ts.calls).toEqual(['fit']);
    pan({ from: 20, to: 50 }); // a press, then the player's own range: that one is kept
    render({ height: 340, compact: false });
    expect(chart().ts.getVisibleLogicalRange()).toEqual({ from: 20, to: 50 });
  });
  it('R-27: off the read\'s path the range read back is kept, as today (no press needed)', () => {
    render({ height: 400 });
    chart().ts.range = { from: 16.33, to: 80 };
    render({ height: 360 });
    expect(chart().ts.getVisibleLogicalRange()).toEqual({ from: 16.33, to: 80 });
  });
  // R-28 (measured in Edge): a switch of timeframe renders once with the previous timeframe's bars (the hook keeps them
  // while it asks). On the read's path that untouched render's range is never kept; the new bars get their own.
  it('R-28: 1W while compact — the daily bars\' render in between moves nothing; the weekly bars draw their last 12 weeks', () => {
    const W = weekly(40);
    render({ height: 400, compact: false });
    render({ height: 200, compact: true });
    render({ height: 200, compact: true, timeframe: '1W' }); // the switch's first render: still the daily bars
    render({ height: 200, compact: true, timeframe: '1W', ohlcvData: W });
    expect(chart().ts.calls).toEqual([['set', { from: 27.5, to: 39.5 }]]);
    render({ height: 200, compact: true, timeframe: '1D', ohlcvData: W }); // and back: the weekly bars' render in between
    render({ height: 200, compact: true, timeframe: '1D' });
    expect(chart().ts.calls).toEqual([['set', { from: 29.5, to: 59.5 }]]);
  });
  // Review L2-3 (follow-up build): the hook slices the daily bars to 52 under 1W until the weeks land. Taking those for
  // weeks put the last 12 DAILY bars in view under a lit 1W pill; main fits them. Fitted, as main, until the weeks land.
  it('review L2-3: 1W while compact — the daily bars in between are fitted (as main), never zoomed to their last 12', () => {
    const W = weekly(40);
    render({ height: 400, compact: false });
    pan({ from: 20, to: 50 }); // the player's own range at full height: kept for 1D's full height, never for 1W's
    render({ height: 200, compact: true });
    render({ height: 200, compact: true, timeframe: '1W', ohlcvData: D60.slice(-52) }); // the switch: 52 daily bars
    expect(chart().ts.calls).toEqual(['fit']);
    expect(kinds()).toEqual(['Candlestick']); // still compact: no volume
    render({ height: 200, compact: true, timeframe: '1W', ohlcvData: W });
    expect(chart().ts.calls).toEqual([['set', { from: 27.5, to: 39.5 }]]); // the weeks: their last 12
    render({ height: 400, compact: false, timeframe: '1W', ohlcvData: W });
    expect(chart().ts.calls.at(-1)).toBe('fit'); // back at full height after a change of timeframe: fitted (R-28)
  });
  it('R-28: 1W at full height — the weekly bars fitted, never the daily range kept across the switch', () => {
    const W = weekly(40);
    render({ height: 400, compact: false });
    render({ height: 400, compact: false, timeframe: '1W' });
    render({ height: 400, compact: false, timeframe: '1W', ohlcvData: W });
    expect(chart().ts.calls).toEqual(['fit']);
    render({ height: 200, compact: true, timeframe: '1W', ohlcvData: W }); // then compact: the last 12 weeks
    expect(lastSet()).toEqual({ from: 27.5, to: 39.5 });
    render({ height: 400, compact: false, timeframe: '1W', ohlcvData: W }); // and back: fitted (nothing the player moved)
    expect(chart().ts.calls.at(-1)).toBe('fit');
  });
  it('while compact the crosshair still reads the bar\'s own volume (no volume series to read it from)', () => {
    render({ height: 200, compact: true });
    const c = chart();
    const cs = c.series.find((s) => s.kind === 'Candlestick');
    const bar = cs.data.at(-3);
    act(() => { vi.setSystemTime(new Date('2026-11-18T18:45:00.000Z')); c.crosshair({ time: bar.time, seriesData: new Map([[cs, bar]]) }); });
    expect(bar.volume).toBe(1002);
    expect(container.textContent).toMatch(/Vol\s*1\.0K/);
  });
  it('on the read\'s path the SMA lines and the S/R levels re-apply to a chart rebuilt for its height (compact and back)', async () => {
    const smaData = { sma20: D60.slice(-25).map((d) => ({ date: d.date, value: d.close - 1 })).reverse(), sma50: [] };
    const levels = { support: [{ price: 150 }], resistance: [{ price: 170 }], currentPrice: 162 };
    render({ height: 400, compact: false, smaData, levels });
    const click = (label) => act(() => { [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === label).click(); });
    click('SMA'); click('S/R');
    const lines = (c) => c.series.filter((s) => s.kind === 'Line').length;
    const levelLines = (c) => c.series.find((s) => s.kind === 'Candlestick').lines || 0;
    expect(lines(chart())).toBe(1);
    expect(levelLines(chart())).toBe(2);
    render({ height: 200, compact: true, smaData, levels });
    expect(lines(chart())).toBe(1);
    expect(levelLines(chart())).toBe(2);
    render({ height: 400, compact: false, smaData, levels });
    expect(lines(chart())).toBe(1);
    expect(levelLines(chart())).toBe(2);
  });
});

describe('FU-6: where marks are drawn, the price scale keeps the OHLC row and the note clear', () => {
  const provider = () => chart().series.find((s) => s.kind === 'Candlestick').opts.autoscaleInfoProvider;
  it('off the read\'s path, and on it with no mark drawn: no provider (the library\'s own scale)', () => {
    render({ height: 200 });
    expect(provider()).toBeUndefined();
    render({ height: 200, compact: false, candleBasis: 'raw', basisNote: 'prices unadjusted' });
    expect(provider()).toBeUndefined();
  });
  it('marks drawn on 1D: the top margin reaches the note\'s bottom (40 px) and a square under it; the base range and margins kept', () => {
    render({ height: 200, compact: false, candleBasis: 'raw', basisNote: 'prices unadjusted', ruleMarks: RULE });
    const p = provider();
    expect(typeof p).toBe('function');
    const range = { minValue: 150, maxValue: 166.4 };
    // 0.2 × 200 = 40 px of the library's own margin; 40 + 13 − 40 = 13 px more
    expect(p(() => ({ priceRange: range }))).toEqual({ priceRange: range, margins: { above: 13, below: 0 } });
    // the markers' own margins (a battle mount's record) are kept: the larger above, the same below
    expect(p(() => ({ priceRange: range, margins: { above: 20, below: 7 } }))).toEqual({ priceRange: range, margins: { above: 20, below: 7 } });
    expect(p(() => null)).toBeNull();
  });
  it('a taller plot whose own 20 % already clears the note: no extra margin', () => {
    render({ height: 400, compact: false, candleBasis: 'raw', basisNote: 'prices unadjusted', ruleMarks: RULE });
    const r = { priceRange: { minValue: 1, maxValue: 2 } };
    expect(provider()(() => r)).toEqual({ priceRange: r.priceRange, margins: { above: 0, below: 0 } });
  });
  it('the OHLC row measured lower than the note (a wrapped row) sets the clearance, held at its largest for the plot', () => {
    const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    let rowH = 30;
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { return this.style?.top === '8px' && this.style?.position === 'absolute' ? rowH : 0; } });
    try {
      render({ height: 200, compact: false, candleBasis: 'raw', basisNote: 'prices unadjusted', ruleMarks: RULE });
      const r = { priceRange: { minValue: 1, maxValue: 2 } };
      // jsdom offsetTop is 0: the row's bottom is its height, 30 < 40 → the note's 40 still decides
      expect(provider()(() => r).margins.above).toBe(13);
      rowH = 52; // the row wraps (a narrow plot): 52 + 13 − 40
      render({ height: 200, compact: false, candleBasis: 'raw', basisNote: 'prices unadjusted', ruleMarks: { ...RULE, lit: [7] } });
      expect(provider()(() => r).margins.above).toBe(25);
      rowH = 30; // a crosshair shortens the row's words: the scale does not move
      render({ height: 200, compact: false, candleBasis: 'raw', basisNote: 'prices unadjusted', ruleMarks: RULE });
      expect(provider()(() => r).margins.above).toBe(25);
      expect(log.attached.at(-1).primitive.topInset).toBe(52); // the squares keep under it too
    } finally {
      if (desc) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', desc); else delete HTMLElement.prototype.offsetHeight;
    }
  });
  it('the Rule chip off (no mark drawn, the primitive detached): the provider hands the base back', () => {
    render({ height: 200, compact: false, candleBasis: 'raw', basisNote: 'prices unadjusted', ruleMarks: RULE });
    const p = provider();
    render({ height: 200, compact: false, candleBasis: 'raw', basisNote: 'prices unadjusted' });
    const r = { priceRange: { minValue: 1, maxValue: 2 } };
    expect(p(() => r)).toBe(r);
  });
  it('the Battle chart\'s stub is a mark too: the same clearance', () => {
    const bars = Array.from({ length: 30 }, (_, i) => ({ date: new Date(Date.parse('2026-11-18T14:30:00Z') + i * 300_000).toISOString(), timestamp: Date.parse('2026-11-18T14:30:00Z') / 1000 + i * 300, open: 160, high: 161, low: 159, close: 160.5, volume: 10 }));
    render({ height: 200, compact: false, timeframe: 'battle', battlePill: { label: 'Battle' }, ohlcvData: bars, dailyStub: { value: 160.1, label: 'Tue 20-day' } });
    const r = { priceRange: { minValue: 1, maxValue: 2 } };
    // no basis note on Battle; the OHLC row unmeasured in jsdom (0): no clearance to keep, the base
    expect(provider()(() => r)).toBe(r);
  });
});
