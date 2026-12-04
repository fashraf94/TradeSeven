// @vitest-environment jsdom
//
// MARKS YOU CAN SEE — STOCKCHART (build prompt of 4 Dec 2026, §3; spec docs/specs/CHART_READ_SPEC_V1.md V1.4), on the real
// StockChart with a faked library that records what the chart is built with and keeps its time scale's range.
//   SE-4   no helper series carries a label on the price scale or a price line: the volume (1D, 1W, Battle and the legacy
//          💣 chart alike, for everyone — Phase 0 point 3); the candles keep theirs.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const log = vi.hoisted(() => ({ charts: [] }));
vi.mock('lightweight-charts', () => {
  const makeSeries = (kind, chart, opts) => {
    const s = {
      kind, opts: { ...(opts || {}) }, added: { ...(opts || {}) }, applied: [], data: null, setData(d) { s.data = d; }, createPriceLine(o) { return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions(o) { s.applied.push(o); Object.assign(s.opts, o); }, priceToCoordinate: (p) => 1000 - p,
      attachPrimitive(p) { p.attached({ chart, series: s, requestUpdate() {} }); }, detachPrimitive(p) { p.detached(); },
    };
    return s;
  };
  return {
    createChart: (el, opts) => {
      const ts = {
        range: null, calls: [], width: () => 0,
        applyOptions() {}, scrollToRealTime() {},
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
