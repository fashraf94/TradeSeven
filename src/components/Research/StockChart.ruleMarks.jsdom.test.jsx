// @vitest-environment jsdom
//
// The Chart view's read — STOCKCHART'S NEW PROPS (spec docs/specs/CHART_READ_SPEC_V1.md; MK-4 – MK-7, UC-1 – UC-3):
//   · absent (every caller but the read's): no primitive, no chip, no note — no new library call;
//   · candleBasis 'raw': the candles as traded; no note on the plot (R7-3: "unadjusted" is the read card's eyebrow);
//   · ruleMarks: one series primitive, re-attached when the series is rebuilt, updated in place otherwise;
//   · on the Battle chart only the 20-day stub, no daily mark; never on the bomb view;
//   · the Rule chip beside SMA · S/R, pressed state and tap.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const log = vi.hoisted(() => ({ charts: [], attached: [], detached: [], ts: [], range: null }));
vi.mock('lightweight-charts', () => {
  const makeSeries = (kind, chart) => {
    const s = {
      kind, data: null, setData(d) { s.data = d; }, createPriceLine(o) { return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions() {}, priceToCoordinate: (p) => 1000 - p,
      attachPrimitive(p) { log.attached.push({ series: s, primitive: p }); p.attached({ chart, series: s, requestUpdate() { p.updates = (p.updates || 0) + 1; } }); },
      detachPrimitive(p) { log.detached.push(p); p.detached(); },
    };
    return s;
  };
  return {
    createChart: (_el, opts) => {
      const chart = {
        opts, series: [], addSeries(kind) { const s = makeSeries(kind, chart); chart.series.push(s); return s; }, removeSeries() {}, subscribeCrosshairMove() {},
        timeScale() { return { applyOptions(o) { log.ts.push([chart, 'opt', o]); }, fitContent() { log.ts.push([chart, 'fit']); }, scrollToRealTime() {}, setVisibleLogicalRange(r) { log.ts.push([chart, 'set', r]); }, getVisibleLogicalRange() { return log.range; }, width: () => 320, timeToCoordinate: (t) => t / 1000, logicalToCoordinate: (l) => l * 8 }; },
        applyOptions() {}, remove() {},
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
  log.charts.length = 0; log.attached.length = 0; log.detached.length = 0; log.ts.length = 0; log.range = null;
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); });

// Oldest first, as useResearchData hands them; a 2:1 split before the 16th (adjusted = half the raw).
const DAILY = [
  { date: '2026-11-12', open: 282.1, high: 285.3, low: 281.6, close: 284.2, adjusted_close: 142.1, volume: 1000 },
  { date: '2026-11-13', open: 141.3, high: 142.4, low: 140.9, close: 141.9, adjusted_close: 141.9, volume: 1100 },
  { date: '2026-11-16', open: 141.4, high: 142.1, low: 140.7, close: 141.6, adjusted_close: 141.6, volume: 1200 },
  { date: '2026-11-17', open: 141.6, high: 143.1, low: 141.35, close: 142.8, adjusted_close: 142.8, volume: 1300 },
];
const MARKS = [
  { n: 1, id: 'sma_fast', kind: 'tick', value: 141.1, day: '2026-11-17', ruleSet: 'tf-setup-v1', session: '2026-11-17' },
  { n: 4, id: 'touch_low', kind: 'bracket', value: 140.7, day: '2026-11-16', days: ['2026-11-17', '2026-11-16', '2026-11-13'], ruleSet: 'tf-setup-v1', session: '2026-11-17' },
];
const RULE = { marks: MARKS, shown: [1, 4], lit: [], dailyDates: ['2026-11-17', '2026-11-16', '2026-11-13', '2026-11-12'] };
const render = (props) => act(() => {
  root.render(<StockChart rawData={null} onTimeframeChange={() => {}} levels={null} smaData={null} activeHighlight={null} height={200} ohlcvData={DAILY} timeframe="1D" {...props} />);
});
const candle = () => log.charts.at(-1).series.find((s) => s.kind === 'Candlestick');
// A chart time is a local-midnight parse of its date (chartUtils.formatTime): read it back with local getters (review L2-7).
const dayOf = (t) => { const d = new Date(t * 1000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

describe('absent: the chart as today', () => {
  it('no primitive, no Rule pill, no note; the candles adjusted', () => {
    render({});
    expect(log.attached).toEqual([]);
    expect(container.querySelector('[data-rule-pill]')).toBeNull();
    expect(container.querySelector('[data-basis-note]')).toBeNull();
    expect(candle().data[0].close).toBe(142.1);
    expect(candle().data[0].open).toBeCloseTo(141.05, 10);
  });
});

describe("candleBasis 'raw' (UC-1 – UC-3; R7-3)", () => {
  it("the candles as traded; no note on the plot — 'unadjusted' moved to the read card's eyebrow (R7-3)", () => {
    render({ candleBasis: 'raw', basisNote: 'prices unadjusted' });
    expect(candle().data.map((c) => [c.open, c.close])).toEqual(DAILY.map((d) => [d.open, d.close]));
    expect(container.querySelector('[data-basis-note]')).toBeNull();
    expect(container.textContent).not.toContain('prices unadjusted');
  });
});

describe('ruleMarks (MK-4 – MK-6)', () => {
  it('1D: one primitive on the candle series, each mark on its own day\'s bar', () => {
    render({ candleBasis: 'raw', ruleMarks: RULE });
    expect(log.attached).toHaveLength(1);
    expect(log.attached[0].series).toBe(candle());
    const items = log.attached[0].primitive.scene.items;
    expect(items.map((i) => [i.n, dayOf(i.time)])).toEqual([[1, '2026-11-17'], [4, '2026-11-16']]);
    expect(items[1].times.map(dayOf)).toEqual(['2026-11-17', '2026-11-16', '2026-11-13']);
  });
  it('lit and unlit: updated in place (requestUpdate), never re-attached', () => {
    render({ candleBasis: 'raw', ruleMarks: RULE });
    const p = log.attached[0].primitive;
    render({ candleBasis: 'raw', ruleMarks: { ...RULE, lit: [4] } });
    expect(log.attached).toHaveLength(1);
    expect(p.scene.items.find((i) => i.n === 4).lit).toBe(true);
    expect(p.updates).toBeGreaterThanOrEqual(2);
  });
  it('a rebuilt series (the timeframe changes) gets the primitive again', () => {
    render({ candleBasis: 'raw', ruleMarks: RULE });
    render({ candleBasis: null, ruleMarks: RULE, timeframe: '1W', ohlcvData: [{ date: '2026-11-09', open: 140, high: 143, low: 139, close: 141.9, volume: 1 }, { date: '2026-11-16', open: 141, high: 143.1, low: 140.7, close: 142.8, volume: 1 }] });
    expect(log.attached).toHaveLength(2);
    expect(log.attached[1].series).toBe(candle());
    expect(log.attached[1].primitive.scene.items.map((i) => [i.n, dayOf(i.time)])).toEqual([[1, '2026-11-16'], [4, '2026-11-16']]);
  });
  it('the props removed: the primitive detached from the series it is on', () => {
    render({ candleBasis: 'raw', ruleMarks: RULE });
    const p = log.attached[0].primitive;
    render({ candleBasis: 'raw', ruleMarks: null });
    expect(log.detached).toEqual([p]);
  });
  it('the Battle chart: no daily mark; the one stub', () => {
    const bars = [{ datetime: '2026-11-18 14:30:00', open: 142, high: 142.4, low: 141.9, close: 142.3, volume: 10 }, { datetime: '2026-11-18 15:00:00', open: 142.3, high: 142.6, low: 142.1, close: 142.5, volume: 10 }];
    render({ timeframe: 'battle', battlePill: { label: 'Battle' }, ohlcvData: bars, ruleMarks: RULE, dailyStub: { value: 141.1, label: '20-day · daily · Tue close' } });
    const p = log.attached.at(-1).primitive;
    expect(p.scene.items).toEqual([]);
    expect(p.scene.stub).toEqual({ value: 141.1, label: '20-day · daily · Tue close' });
  });
  it('the bomb view: nothing', () => {
    render({ timeframe: 'bomb', bombData: { threshold: 2.5, baselinePrice: 141 }, ruleMarks: RULE, dailyStub: { value: 141.1, label: 'x' } });
    expect(log.attached).toEqual([]);
  });
});

describe("planRoom (LV-9; review LV2-1): the plan's room past the last bar", () => {
  const WEEKLY = [{ date: '2026-11-09', open: 140, high: 143, low: 139, close: 141.9, volume: 1 }, { date: '2026-11-16', open: 141, high: 143.1, low: 140.7, close: 142.8, volume: 1 }];
  const MORE = [...DAILY, { date: '2026-11-18', open: 142.8, high: 143.4, low: 142.2, close: 143.0, adjusted_close: 143.0, volume: 900 }];
  const BARS = [{ datetime: '2026-11-18 14:30:00', open: 142, high: 142.4, low: 141.9, close: 142.3, volume: 10 }, { datetime: '2026-11-18 15:00:00', open: 142.3, high: 142.6, low: 142.1, close: 142.5, volume: 10 }];
  const built = (chart) => chart.opts?.timeScale?.rightOffsetPixels;
  const handed = () => log.ts.filter((t) => t[1] === 'opt' && 'rightOffsetPixels' in t[2]);
  const after = (chart) => log.ts.filter((t) => t[0] === chart).map((t) => (t[1] === 'opt' ? t[2] : t[1] === 'set' ? ['set', t[2]] : t[1]));
  it('absent: no chart is built with a room and the time scale is handed none (the range as before)', () => {
    render({ candleBasis: 'raw', ruleMarks: RULE });
    render({ candleBasis: 'raw', ruleMarks: { ...RULE, lit: [4] } });
    render({ candleBasis: null, ruleMarks: RULE, timeframe: '1W', ohlcvData: WEEKLY });
    expect(log.charts.map(built)).toEqual([undefined, undefined]);
    expect(log.ts.filter((t) => t[1] === 'opt')).toEqual([]);
  });
  it('1D, then 1W: each chart is built with the room in px and fitted with it; nothing more is handed, a re-render with the same room included', () => {
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52 });
    const c1 = log.charts.at(-1);
    expect(built(c1)).toBe(52);
    expect(after(c1)).toEqual(['fit']);
    render({ candleBasis: 'raw', ruleMarks: { ...RULE, lit: [4] }, planRoom: 52 });
    expect(log.charts.at(-1)).toBe(c1);
    expect(after(c1)).toEqual(['fit']);
    render({ candleBasis: null, ruleMarks: RULE, planRoom: 52, timeframe: '1W', ohlcvData: WEEKLY });
    const c2 = log.charts.at(-1);
    expect(c2).not.toBe(c1);
    expect(built(c2)).toBe(52);
    expect(after(c2)).toEqual(['fit']);
    expect(handed()).toEqual([]);
  });
  it('a data update: a fitted range saved without the room is fitted again on the chart built with it; one saved with the room is restored', () => {
    log.range = { from: 0, to: 3 };
    render({ candleBasis: 'raw', ruleMarks: RULE });
    const c1 = log.charts.at(-1);
    expect(built(c1)).toBeUndefined();
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52, ohlcvData: MORE });
    const c2 = log.charts.at(-1);
    expect(c2).not.toBe(c1);
    expect(built(c2)).toBe(52);
    expect(after(c2)).toEqual(['fit']);
    log.range = { from: 3, to: 44 };
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52, ohlcvData: DAILY });
    const c3 = log.charts.at(-1);
    expect(built(c3)).toBe(52);
    expect(after(c3)).toEqual([['set', { from: 3, to: 44 }]]);
    expect(handed()).toEqual([]);
  });
  it('the room comes on a chart built without it (the read arriving): handed in px; a fitted range fitted again, a moved range kept; and goes again', () => {
    render({ candleBasis: 'raw', ruleMarks: RULE });
    const c1 = log.charts.at(-1);
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52 });
    expect(log.charts.at(-1)).toBe(c1);
    expect(after(c1)).toEqual(['fit', { rightOffsetPixels: 52 }, 'fit']);
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: null });
    expect(log.charts.at(-1)).toBe(c1);
    expect(after(c1)).toEqual(['fit', { rightOffsetPixels: 52 }, 'fit', { rightOffsetPixels: 0 }, 'fit']);
    act(() => root.unmount()); root = createRoot(container); log.ts.length = 0;
    log.range = { from: 12, to: 40 };
    render({ candleBasis: 'raw', ruleMarks: RULE });
    const c2 = log.charts.at(-1);
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52 });
    expect(after(c2)).toEqual(['fit', { rightOffsetPixels: 52 }]);
  });
  // Review LB2-5: the library's applyOptions({ rightOffsetPixels }) moves the range's right edge to the room, and a rebuild
  // with a different room used to fit — so a range the reader moved before the read landed was thrown away (headless Edge:
  // 1D -29.21..50.79 → 0..95.15; 1W -18.75..32.25 → 0..19.18). Four bars here (DAILY): the last bar's index is 3.
  it('review LB2-5: the room comes on a chart whose range the reader moved back — that range kept exactly; at the latest bars the zoom kept', () => {
    log.range = { from: -2, to: 1.5 };
    render({ candleBasis: 'raw', ruleMarks: RULE });
    const c1 = log.charts.at(-1);
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52 });
    expect(log.charts.at(-1)).toBe(c1);
    expect(after(c1)).toEqual(['fit', { rightOffsetPixels: 52 }, ['set', { from: -2, to: 1.5 }]]);
    act(() => root.unmount()); root = createRoot(container); log.ts.length = 0;
    log.range = { from: 0.8, to: 2 };
    render({ candleBasis: 'raw', ruleMarks: RULE });
    const c2 = log.charts.at(-1);
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52 });
    expect(after(c2)).toEqual(['fit', { rightOffsetPixels: 52 }, ['set', { from: 0.8, to: 2 }]]);
    act(() => root.unmount()); root = createRoot(container); log.ts.length = 0;
    log.range = { from: 1, to: 3 };
    render({ candleBasis: 'raw', ruleMarks: RULE });
    const c3 = log.charts.at(-1);
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52 });
    expect(after(c3)).toEqual(['fit', { rightOffsetPixels: 52 }]);
  });
  it('review LB2-5: a data update onto a chart built with the room — a range moved back restored exactly; one at the latest bars keeps its zoom, the last bar given the room', () => {
    log.range = { from: 0.8, to: 2 };
    render({ candleBasis: 'raw', ruleMarks: RULE });
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52, ohlcvData: MORE });
    const c2 = log.charts.at(-1);
    expect(built(c2)).toBe(52);
    expect(after(c2)).toEqual([['set', { from: 0.8, to: 2 }]]);
    act(() => root.unmount()); root = createRoot(container); log.ts.length = 0;
    log.range = { from: 1, to: 3 };
    render({ candleBasis: 'raw', ruleMarks: RULE });
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52, ohlcvData: MORE });
    const c4 = log.charts.at(-1);
    const moves = after(c4);
    expect(moves.length).toBe(1);
    expect(moves[0][0]).toBe('set');
    // 52 px over a 320 px time scale showing 2 bars: 0.325 bars further right, the span (the zoom) unchanged.
    expect(moves[0][1].from).toBeCloseTo(1.325, 9);
    expect(moves[0][1].to).toBeCloseTo(3.325, 9);
  });
  it('the room taken back on the same chart: rightOffsetPixels 0; never built or handed on the Battle chart or the bomb view', () => {
    log.range = { from: 12, to: 40 };
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: 52 });
    const c1 = log.charts.at(-1);
    render({ candleBasis: 'raw', ruleMarks: RULE, planRoom: null });
    expect(log.charts.at(-1)).toBe(c1);
    expect(after(c1)).toEqual(['fit', { rightOffsetPixels: 0 }]);
    log.ts.length = 0;
    const n = log.charts.length;
    render({ timeframe: 'battle', battlePill: { label: 'Battle' }, ohlcvData: BARS, ruleMarks: RULE, dailyStub: { value: 141.1, label: 'x' }, planRoom: 52 });
    render({ timeframe: 'bomb', bombData: { threshold: 2.5, baselinePrice: 141 }, ruleMarks: RULE, planRoom: 52 });
    expect(log.charts.slice(n).length).toBeGreaterThan(0);
    expect(log.charts.slice(n).map(built)).toEqual(log.charts.slice(n).map(() => undefined));
    expect(handed()).toEqual([]);
  });
});

// Review LB2-2: the plan's words keep off every line the chart draws itself — the primitive is handed every drawn price
// line's price (an idea line hidden by its pill not among them; S/R once shown, a tapped level), read at paint time.
describe('review LB2-2: the primitive is handed the price lines the chart draws, for the plan\'s words to keep off', () => {
  it('every drawn price line (record, idea, rung; none at zero), a tapped level; S/R only while shown', () => {
    render({
      candleBasis: 'raw', ruleMarks: RULE, activeHighlight: { price: 139.5, type: 'SUPPORT' },
      priceLines: [{ price: 141.5, group: 'idea' }, { price: 143, group: 'record' }, { price: 144.25, group: 'rung' }, { price: 0, group: 'rung' }],
    });
    const p = log.attached.at(-1).primitive;
    expect(typeof p.linePrices).toBe('function');
    expect(p.linePrices()).toEqual([139.5, 141.5, 143, 144.25]);
    render({ candleBasis: 'raw', ruleMarks: RULE });
    expect(log.attached.at(-1).primitive.linePrices()).toEqual([]);
  });
});

describe('the control bar with the Rule chip wraps on a phone; without it, as today', () => {
  it('flexWrap only with the chip', () => {
    render({});
    const bar = () => container.querySelector('[data-rule-pill]')?.closest('div')?.parentElement ?? container.querySelector('button').closest('div').parentElement;
    expect(bar().style.flexWrap).toBe('');
    render({ ruleChip: { on: true, onToggle: () => {}, label: 'Rule' } });
    expect(bar().style.flexWrap).toBe('wrap');
    expect(container.querySelector('[data-rule-pill]').parentElement.style.marginLeft).toBe('auto');
  });
});

describe('review L3-3 / L3-7: the Rule chip is a real 44 × 44 target, its label the size of SMA · S/R; never disabled (the compact chart went)', () => {
  it('no negative margin; at least 44 px each way; the label inherits the buttons\' size; the row centres its pills', () => {
    render({ ruleChip: { on: true, onToggle: () => {}, label: 'Rule' } });
    const b = container.querySelector('[data-rule-pill]');
    expect([b.style.minHeight, b.style.minWidth, b.style.margin]).toEqual(['44px', '44px', '']);
    expect(b.querySelector('span').style.fontSize).toBe('inherit');
    expect(b.parentElement.style.alignItems).toBe('center');
    render({ ruleChip: { on: true, onToggle: () => {}, label: 'Rule', disabled: true } });
    expect(container.querySelector('[data-rule-pill]').disabled).toBe(false);
  });
});

describe('the Rule chip (CR-5, MK-7)', () => {
  it('beside SMA · S/R; its pressed state; a tap calls the caller', () => {
    const onToggle = vi.fn();
    render({ ruleChip: { on: true, onToggle, label: 'Rule' } });
    const pill = container.querySelector('[data-rule-pill]');
    expect([pill.textContent, pill.dataset.rulePill, pill.getAttribute('aria-pressed')]).toEqual(['Rule', 'on', 'true']);
    const labels = [...pill.parentElement.querySelectorAll('button')].map((b) => b.textContent.trim());
    expect(labels).toEqual(['SMA', 'S/R', 'Rule']);
    act(() => { pill.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    expect(onToggle).toHaveBeenCalledTimes(1);
    render({ ruleChip: { on: false, onToggle, label: 'Rule' } });
    expect(container.querySelector('[data-rule-pill]').getAttribute('aria-pressed')).toBe('false');
  });
});
