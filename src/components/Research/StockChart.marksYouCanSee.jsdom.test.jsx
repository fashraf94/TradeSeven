// @vitest-environment jsdom
//
// MARKS YOU CAN SEE — STOCKCHART (build prompt of 4 Dec 2026, §3; spec docs/specs/CHART_READ_SPEC_V1.md V1.4), on the real
// StockChart with a faked library that records what the chart is built with and keeps its time scale's range.
//   SE-4   no helper series carries a label on the price scale or a price line: the volume (1D, 1W, Battle and the legacy
//          💣 chart alike, for everyone — Phase 0 point 3); the candles keep theirs.
//   SE-1   the read's 1D and 1W charts open on their last N bars (N = the plot's width ÷ 7, at least 30, at most every bar),
//          the plan's room kept; once per open and per timeframe; a range the player moved is kept; Battle untouched.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const log = vi.hoisted(() => ({ charts: [], width: 0 }));
vi.mock('lightweight-charts', () => {
  const makeSeries = (kind, chart, opts) => {
    const s = {
      kind, opts: { ...(opts || {}) }, added: { ...(opts || {}) }, applied: [], data: null, setData(d) { s.data = d; if (kind === 'Candlestick') chart.len = d.length; }, createPriceLine(o) { return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions(o) { s.applied.push(o); Object.assign(s.opts, o); }, priceToCoordinate: (p) => 1000 - p,
      attachPrimitive(p) { p.attached({ chart, series: s, requestUpdate() {} }); }, detachPrimitive(p) { p.detached(); },
    };
    return s;
  };
  return {
    createChart: (el, opts) => {
      const ts = {
        range: null, calls: [], width: () => log.width, options: [],
        applyOptions(o) { ts.options.push(o); }, scrollToRealTime() {},
        fitContent() { ts.calls.push('fit'); ts.range = { from: -0.5, to: chart.len - 0.5 }; },
        setVisibleLogicalRange(r) { ts.calls.push(['set', { from: r.from, to: r.to }]); ts.range = { from: r.from, to: r.to }; },
        getVisibleLogicalRange() { return ts.range ? { ...ts.range } : null; },
        timeToCoordinate: (t) => t / 1000, logicalToCoordinate: (l) => l * 8, timeToIndex: () => 0,
        subscribeVisibleLogicalRangeChange() {},
      };
      const chart = {
        el, opts, len: 0, series: [], applied: [],
        addSeries(kind, o) { const s = makeSeries(kind, chart, o); chart.series.push(s); return s; },
        removeSeries() {}, subscribeCrosshairMove(fn) { chart.crosshair = fn; },
        timeScale() { return ts; }, ts, paneSize: () => ({ width: 360, height: chart.opts.height }),
        priceScale() { return { width: () => 0 }; },
        applyOptions(o) { chart.applied.push(o); }, remove() { chart.gone = true; },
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
  log.charts.length = 0;
  log.width = 0;
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); });

/** `n` weekday daily bars, oldest first, ending on Tue 17 Nov 2026. */
function daily(n, { last = '2026-11-17' } = {}) {
  const out = [];
  const d = new Date(`${last}T00:00:00Z`);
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
const D60 = daily(60);
const base = { rawData: null, onTimeframeChange: () => {}, levels: null, smaData: null, activeHighlight: null, ohlcvData: D60, timeframe: '1D', height: 240 };
const render = (props) => act(() => { root.render(<StockChart {...base} {...props} />); });
const chart = () => log.charts.at(-1);
const seriesOf = (kind, c = chart()) => c.series.filter((s) => s.kind === kind);

describe('SE-4: no helper series carries a price-scale label or a price line (for everyone)', () => {
  const HELPER = { lastValueVisible: false, priceLineVisible: false };
  it.each([
    ['1D, off the read\'s path (today\'s modal)', {}],
    ['1D on the read\'s path', { readPath: true }],
    ['1W', { timeframe: '1W' }],
  ])('%s: the volume series is built with no label and no line; the candles keep the library\'s own', (_name, props) => {
    render(props);
    const [vol] = seriesOf('Histogram');
    expect(vol.added).toMatchObject(HELPER);
    const [candles] = seriesOf('Candlestick');
    expect(candles.added.lastValueVisible).toBeUndefined();
    expect(candles.added.priceLineVisible).toBeUndefined();
  });
  it('the legacy 💣 chart\'s volume too', () => {
    render({ timeframe: 'bomb', bombData: { threshold: 2.5, baselinePrice: 150 } });
    const [vol] = seriesOf('Histogram');
    expect(vol.added).toMatchObject(HELPER);
  });
  it('every Line and Area series on the chart (SMA, trend lines, the 💣 zones) already had none: nothing on the scale but the candles\' own', () => {
    const smaData = { sma20: D60.slice(-25).map((d) => ({ date: d.date, value: d.close - 1 })).reverse(), sma50: [] };
    render({ smaData });
    act(() => { [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === 'SMA').click(); });
    const helpers = chart().series.filter((s) => s.kind !== 'Candlestick');
    expect(helpers.length).toBeGreaterThan(1);
    expect(helpers.every((s) => s.added.lastValueVisible === false)).toBe(true);
  });
});

describe('SE-1: the read\'s 1D and 1W charts open on their last N bars (N = the plot\'s width ÷ 7, 30 at least, every bar at most)', () => {
  // The time scale's width is read a frame after the chart is built (the library lays out first): frames run by hand.
  let frames;
  const runFrames = () => act(() => { for (let i = 0; i < 10 && frames.length > 0; i += 1) { const fs = frames.splice(0); fs.forEach((f) => f()); } });
  beforeEach(() => {
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (fn) => { frames.push(fn); return frames.length; });
    vi.stubGlobal('cancelAnimationFrame', () => {});
  });
  afterEach(() => { vi.unstubAllGlobals(); });
  const D200 = daily(200);
  const sets = (c = chart()) => c.ts.calls.filter((x) => Array.isArray(x) && x[0] === 'set').map((x) => x[1]);

  it.each([
    [335, 47], [390, 55], [600, 85], [1100, 157],
  ])('a %i px plot over 200 bars: the last %i, the last bar at the right edge', (width, n) => {
    log.width = width;
    render({ ohlcvData: D200, recentBars: true });
    expect(sets()).toEqual([]); // not before the chart has its width
    runFrames();
    expect(sets()).toEqual([{ from: 199 - n + 0.5, to: 199.5 }]);
  });
  it('fewer bars than N (60 bars on a 600 px plot, N 85): every bar, fitted — as today', () => {
    log.width = 600;
    render({ recentBars: true });
    runFrames();
    expect(sets()).toEqual([]);
    expect(chart().ts.calls).toEqual(['fit']);
  });
  it('the floor of 30: a 150 px plot opens on the last 30 bars, not 21', () => {
    log.width = 150;
    render({ ohlcvData: D200, recentBars: true });
    runFrames();
    expect(sets()).toEqual([{ from: 199 - 30 + 0.5, to: 199.5 }]);
  });
  it('the plan\'s room (R-55) is kept: the last bar ends the room short of the right edge, at the same spacing', () => {
    log.width = 335;
    render({ ohlcvData: D200, recentBars: true, planRoom: 52 });
    runFrames();
    const [r] = sets();
    expect(r.from).toBe(199 - 47 + 0.5);
    const spacing = 335 / (r.to - r.from);
    expect(spacing).toBeCloseTo((335 - 52) / 47, 9);
    expect((r.to - 199.5) * spacing).toBeCloseTo(52, 9);
  });
  it('1W too, and again on a change of timeframe (1D → 1W → 1D)', () => {
    log.width = 335;
    const W = daily(400).filter((_, i) => i % 5 === 0).map((d) => ({ ...d }));
    render({ ohlcvData: D200, recentBars: true });
    runFrames();
    expect(sets()).toEqual([{ from: 152.5, to: 199.5 }]);
    render({ ohlcvData: W, timeframe: '1W', recentBars: true });
    runFrames();
    expect(sets()).toEqual([{ from: W.length - 1 - 47 + 0.5, to: W.length - 0.5 }]);
    render({ ohlcvData: D200, timeframe: '1D', recentBars: true });
    runFrames();
    expect(sets()).toEqual([{ from: 152.5, to: 199.5 }]);
  });
  it('a range the player set is kept: after a pan, a rebuild (a new height, a live bar) restores it and opens nothing', () => {
    log.width = 335;
    render({ ohlcvData: D200, recentBars: true });
    runFrames();
    const panned = { from: 80.5, to: 120.5 };
    chart().ts.range = { ...panned }; // the player pans back
    render({ ohlcvData: D200, recentBars: true, height: 300 });
    runFrames();
    expect(sets()).toEqual([panned]);
    render({ ohlcvData: [...D200.slice(0, -1), { ...D200.at(-1), close: D200.at(-1).close + 1 }], recentBars: true, height: 300 });
    runFrames();
    expect(sets()).toEqual([panned]);
  });
  it('the player can pinch out to the whole history: a range showing every bar, once settled, is kept too', () => {
    log.width = 335;
    render({ ohlcvData: D200, recentBars: true });
    runFrames();
    chart().ts.range = { from: -0.5, to: 199.5 }; // pinched out to every bar
    render({ ohlcvData: D200, recentBars: true, height: 300 });
    runFrames();
    expect(sets()).toEqual([{ from: -0.5, to: 199.5 }]);
  });
  it('a range the player moved before the read landed is kept (the read arriving opens nothing)', () => {
    log.width = 335;
    render({ ohlcvData: D200 });
    runFrames();
    chart().ts.range = { from: 60.5, to: 100.5 };
    render({ ohlcvData: D200, recentBars: true });
    runFrames();
    expect(sets()).toEqual([]);
  });
  it('the read landing on a chart still fitted (no rebuild, a wide screen): opens on the last bars then', () => {
    log.width = 600;
    render({ ohlcvData: D200 });
    runFrames();
    expect(chart().ts.calls).toEqual(['fit']);
    render({ ohlcvData: D200, recentBars: true });
    runFrames();
    expect(sets()).toEqual([{ from: 199 - 85 + 0.5, to: 199.5 }]);
  });
  it('not laid out after a few frames: the fit stays (no range from a width of 0)', () => {
    log.width = 0;
    render({ ohlcvData: D200, recentBars: true });
    runFrames();
    expect(sets()).toEqual([]);
  });
  it('without recentBars (off the read\'s path, and every chart today): no range set, the fit as today', () => {
    log.width = 335;
    render({ ohlcvData: D200 });
    runFrames();
    expect(chart().ts.calls).toEqual(['fit']);
  });
  it('the Battle chart is unchanged: no range set even if handed the prop', () => {
    log.width = 335;
    render({ ohlcvData: D200, timeframe: 'battle', battlePill: { label: 'Battle' }, recentBars: true });
    runFrames();
    expect(sets()).toEqual([]);
    expect(chart().ts.calls).toEqual(['fit']);
  });
});

describe('SE-5: the last-price tag\'s colour follows the day\'s change (the header\'s ▲ / ▼), not the last candle', () => {
  const RED_LAST = [...D60.slice(0, -1), { ...D60.at(-1), open: D60.at(-1).close + 0.8 }]; // today's candle red (close < open)
  const GREEN_LAST = [...D60.slice(0, -1), { ...D60.at(-1), open: D60.at(-1).close - 0.8 }]; // green (close > open)
  const tagColours = (c = chart()) => seriesOf('Candlestick', c)[0].applied.filter((o) => 'priceLineColor' in o).map((o) => o.priceLineColor);
  it('an up day with a red last candle: the tag is the candles\' up colour (HOLO green)', async () => {
    const { HOLO_COLORS } = await import('../../constants/holoTheme');
    render({ ohlcvData: RED_LAST, lastPriceTone: 'up' });
    expect(tagColours()).toEqual([HOLO_COLORS.green]);
  });
  it('a down day with a green last candle: the tag is the candles\' down colour', () => {
    render({ ohlcvData: GREEN_LAST, lastPriceTone: 'down' });
    expect(tagColours()).toEqual(['#ff4757']);
    expect(seriesOf('Candlestick')[0].added.downColor).toBe('#ff4757');
  });
  it('1W too; a rebuilt chart (a new height) is handed the tone again', () => {
    render({ ohlcvData: RED_LAST, timeframe: '1W', lastPriceTone: 'down' });
    expect(tagColours()).toEqual(['#ff4757']);
    render({ ohlcvData: RED_LAST, timeframe: '1W', lastPriceTone: 'down', height: 300 });
    expect(log.charts).toHaveLength(2);
    expect(tagColours()).toEqual(['#ff4757']);
  });
  it('the change no longer known (null): the series goes back to the library\'s own colour (\'\'), once', () => {
    render({ ohlcvData: RED_LAST, lastPriceTone: 'up' });
    render({ ohlcvData: RED_LAST, lastPriceTone: null });
    render({ ohlcvData: RED_LAST, lastPriceTone: null });
    expect(tagColours()).toEqual([expect.any(String), '']);
  });
  it('without a tone (off the read\'s path, every chart today), on the Battle chart and the bomb views: no colour handed', () => {
    render({ ohlcvData: RED_LAST });
    expect(tagColours()).toEqual([]);
    render({ ohlcvData: RED_LAST, timeframe: 'battle', battlePill: { label: 'Battle' }, lastPriceTone: 'up' });
    expect(tagColours()).toEqual([]);
    render({ ohlcvData: RED_LAST, timeframe: 'bomb', bombData: { threshold: 2.5, baselinePrice: 150 }, lastPriceTone: 'up' });
    expect(seriesOf('Candlestick').every((s) => s.applied.every((o) => !('priceLineColor' in o)))).toBe(true);
  });
  // NR-6 (build prompt of 5 Dec 2026): a change that prints as 0.00 % has no arrow, and dayToneOf reads it 'flat'.
  it('one source with the header: dayToneOf reads the header\'s own ▲ / ▼, or no arrow, for every change', async () => {
    const { default: ShellHeader, dayToneOf } = await import('./Sheet/ShellHeader.jsx');
    for (const change of [0.14, 0, -0, 0.004, -0.004, -0.14, -2.5, 3.1]) {
      render({});
      act(() => { root.render(<ShellHeader asset={{ symbol: 'DIS', name: 'Walt Disney', price: 130.14 }} onClose={() => {}} shell={{ views: ['analysis', 'chart'], active: 'chart', onView: () => {}, warm: false, change }} />); });
      const arrow = container.querySelector('[data-shell-change]').textContent.trim()[0];
      expect([change, dayToneOf(change)]).toEqual([change, arrow === '▲' ? 'up' : arrow === '▼' ? 'down' : 'flat']);
    }
    for (const change of [null, undefined, NaN, Infinity, '0.4']) {
      act(() => { root.render(<ShellHeader asset={{ symbol: 'DIS', name: 'Walt Disney', price: 130.14 }} onClose={() => {}} shell={{ views: ['analysis', 'chart'], active: 'chart', onView: () => {}, warm: false, change }} />); });
      expect(container.querySelector('[data-shell-change]')).toBeNull();
      expect(dayToneOf(change)).toBeNull();
    }
  });
});

describe('FA-6: on the read\'s path the crosshair leaves on lift (the library\'s own setting); today\'s chart as it was', () => {
  // lightweight-charts' TrackingModeExitMode: OnTouchEnd = 0, OnNextTap = 1 (its default).
  const exitOf = (c = chart()) => [c.opts?.trackingMode, ...c.applied.map((o) => o?.trackingMode)].filter(Boolean).map((t) => t.exitMode).at(-1);
  const handed = (c = chart()) => !!c.opts?.trackingMode || c.applied.some((o) => o && 'trackingMode' in o);
  it('the read\'s path, 1D: the crosshair\'s tracking ends on the touch\'s end', () => {
    render({ readPath: true });
    expect(exitOf()).toBe(0);
  });
  it('a rebuilt chart (1W) keeps it', () => {
    render({ readPath: true });
    render({ readPath: true, timeframe: '1W' });
    expect(log.charts.length).toBeGreaterThan(1);
    expect(exitOf()).toBe(0);
  });
  it('the read\'s path arriving on a chart already built: handed to that chart', () => {
    render({});
    const built = chart();
    expect(handed(built)).toBe(false);
    render({ readPath: true });
    expect(exitOf(built)).toBe(0);
  });
  it('off the read\'s path (today\'s modal): nothing handed — the library\'s own default', () => {
    render({});
    render({ timeframe: '1W' });
    for (const c of log.charts) expect(handed(c)).toBe(false);
  });
});
