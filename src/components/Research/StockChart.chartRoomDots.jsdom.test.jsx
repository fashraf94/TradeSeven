// @vitest-environment jsdom
//
// NR-4 THROUGH STOCKCHART (build prompt of 5 Dec 2026; Phase 0 point 4; the founder's ruling of 5 Dec): the record-day dots
// the library draws (createSeriesMarkers), where the read's marks are drawn with the Rule chip on, go where the marks'
// layout puts them — the layout hands their sides back once, after a draw, and the chart hands the library the markers
// again; with the chip off they are as today. A card's step (which lights other marks) never moves a dot. The library is
// faked: a 10 px bar spacing, 4 px a dollar, its markers plugin recording every list it is handed.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const log = vi.hoisted(() => ({ charts: [], plugins: [], prims: [], late: [] }));
vi.mock('lightweight-charts', () => {
  const makeSeries = (kind, chart) => {
    const s = {
      kind, data: [], setData(d) { s.data = d; }, createPriceLine(o) { return o; }, removePriceLine() {},
      priceScale() { return { applyOptions() {} }; }, opts: {}, applyOptions(o) { Object.assign(s.opts, o); },
      priceToCoordinate: (p) => 600 - p * 4, coordinateToPrice: (y) => (600 - y) / 4,
      dataByIndex: () => null,
      attachPrimitive(p) { log.prims.push({ series: s, primitive: p }); p.attached({ chart, series: s, requestUpdate() { if (chart.removed) log.late.push(['requestUpdate', log.charts.indexOf(chart)]); } }); },
      detachPrimitive(p) { p.detached(); },
    };
    return s;
  };
  return {
    createChart: (el, opts) => {
      const chart = {
        el, opts, series: [], addSeries(kind) { const s = makeSeries(kind, chart); chart.series.push(s); return s; }, removeSeries() {}, subscribeCrosshairMove() {},
        subscribeClick() {}, unsubscribeClick() {},
        timeScale() {
          const candle = chart.series.find((x) => x.kind === 'Candlestick');
          return {
            applyOptions() {}, fitContent() {}, scrollToRealTime() {}, setVisibleLogicalRange() {}, getVisibleLogicalRange: () => ({ from: 0, to: 10 }),
            width: () => 400, options: () => ({ barSpacing: 10 }), logicalToCoordinate: (l) => 50 + l * 10,
            timeToCoordinate: (t) => { const i = (candle?.data || []).findIndex((b) => b.time === t); return i < 0 ? null : 50 + i * 10; },
            timeToIndex: (t) => (candle?.data || []).findIndex((b) => b.time === t),
          };
        },
        paneSize: () => ({ width: 400, height: 300 }),
        applyOptions() {}, remove() { chart.removed = true; },
      };
      log.charts.push(chart);
      return chart;
    },
    createSeriesMarkers: (series, markers) => {
      const plugin = { series, calls: [markers], setMarkers(m) { plugin.calls.push(m); }, detach() {} };
      log.plugins.push(plugin);
      return plugin;
    },
    CandlestickSeries: 'Candlestick', HistogramSeries: 'Histogram', LineSeries: 'Line', AreaSeries: 'Area',
  };
});
vi.mock('../../services/websocketService', () => ({ getDailyHL: () => null }));

import StockChart from './StockChart.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
let container, root;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date('2026-10-07T17:00:00.000Z'));
  log.charts.length = 0; log.plugins.length = 0; log.prims.length = 0; log.late.length = 0;
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); });

// The record-day dot's bar (Sep 28): its high 101 (y 196), its low 98 (y 208). Mark 7's tick on that high: the library's
// dot above it (y 188, radius 4) is 2.8 px off the tick drawn lit (2.4 px), 3.35 px off it drawn plain (1.3 px). The other
// dot's bar (Oct 6, x 130) is past the tick's 70 px (x 35 – 105).
const DAILY = [
  { date: '2026-09-24', open: 97, high: 99, low: 96, close: 98, volume: 900 },
  { date: '2026-09-25', open: 98, high: 100, low: 97, close: 99, volume: 1000 },
  { date: '2026-09-28', open: 99, high: 101, low: 98, close: 100, volume: 1100 },
  { date: '2026-09-29', open: 100, high: 100.5, low: 99, close: 100, volume: 1200 },
  { date: '2026-09-30', open: 100, high: 100.4, low: 99.2, close: 100, volume: 1300 },
  { date: '2026-10-01', open: 100, high: 100.6, low: 99.4, close: 100.2, volume: 1300 },
  { date: '2026-10-02', open: 100.2, high: 100.8, low: 99.6, close: 100.4, volume: 1300 },
  { date: '2026-10-05', open: 100.4, high: 101, low: 99.8, close: 100.6, volume: 1300 },
  { date: '2026-10-06', open: 100.6, high: 101.2, low: 100, close: 100.8, volume: 1300 },
];
const DATES = DAILY.map((d) => d.date).reverse();
const SEVEN = { n: 7, id: 'swing_high', kind: 'tick', value: 101, day: '2026-09-28', ruleSet: 'tf-setup-v1', session: '2026-09-30' };
const MARKERS = [{ id: 'day:2026-09-28', day: '2026-09-28', color: 'teal' }, { id: 'day:2026-10-06', day: '2026-10-06', color: 'teal' }];
const render = (props) => act(() => {
  root.render(<StockChart rawData={null} onTimeframeChange={() => {}} levels={null} smaData={null} activeHighlight={null} height={300} ohlcvData={DAILY} timeframe="1D" readPath markers={MARKERS} {...props} />);
});
const rule = (on, lit) => ({ ruleMarks: { marks: [SEVEN], shown: [7], lit, dailyDates: DATES }, ruleChip: { on, label: 'Rule', onToggle: () => {} } });
const prim = () => log.prims.at(-1).primitive;
const draw = async () => {
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => (k === 'measureText' ? { width: 20 } : undefined)), set: (t, k, v) => { t[k] = v; return true; } });
  prim().paneViews()[0].renderer().draw({ useMediaCoordinateSpace: (fn) => fn({ context: ctx, mediaSize: { width: 400, height: 300 } }) });
  await act(async () => { vi.runAllTimers(); });
};
const handed = () => log.plugins.at(-1).calls.at(-1);
const placeOf = (id) => handed().find((m) => m.id === id)?.position;

describe('NR-4: the record-day dots off the marks, through the chart', () => {
  it('the Rule chip on, a dot within 3 px of a mark\'s tick: after a draw the library is handed it below its bar; the other dot as built', async () => {
    render(rule(true, [7]));
    expect(placeOf('day:2026-09-28')).toBe('aboveBar'); // as built, before any layout
    await draw();
    expect(placeOf('day:2026-09-28')).toBe('belowBar');
    expect(placeOf('day:2026-10-06')).toBe('aboveBar');
    const calls = log.plugins.at(-1).calls.length;
    await draw(); // the layout agrees with what the library has: nothing handed again
    expect(log.plugins.at(-1).calls.length).toBe(calls);
  });
  it('the Rule chip off: the dots as today — never moved, nothing handed again after a draw', async () => {
    render(rule(false, [7]));
    const before = JSON.stringify(handed());
    const calls = log.plugins.at(-1).calls.length;
    await draw();
    expect(log.plugins.at(-1).calls.length).toBe(calls);
    expect(JSON.stringify(handed())).toBe(before);
    expect(handed().every((m) => m.position === 'aboveBar')).toBe(true);
  });
  it('a card\'s step (the tick plain, then lit): the list handed to the library is the same at every step', async () => {
    render(rule(true, []));
    await draw();
    const first = JSON.stringify(handed());
    for (const lit of [[7], [], [7]]) {
      render(rule(true, lit));
      await draw();
      expect(JSON.stringify(handed()), JSON.stringify(lit)).toBe(first);
    }
    expect(placeOf('day:2026-09-28')).toBe('belowBar');
  });
  it('the chip turned off after a dot moved: the dots go back to where the library puts them today', async () => {
    render(rule(true, [7]));
    await draw();
    expect(placeOf('day:2026-09-28')).toBe('belowBar');
    render(rule(false, [7]));
    expect(placeOf('day:2026-09-28')).toBe('aboveBar');
  });
});

describe('NR-4: a dot moved never moves the price scale (the build\'s browser run: 1W at 390 × 844 cycled without end)', () => {
  // The library sizes the markers' scale margins from the sides its markers are on; the series' autoscale provider is
  // what the chart hands the scale. The fake base: the margins the library would give the list as handed (one dot below
  // its bar, one above) — 21 px on each side.
  const provider = () => log.charts.at(-1).series.find((s) => s.kind === 'Candlestick').opts.autoscaleInfoProvider;
  const BASE = { priceRange: { minValue: 96, maxValue: 101.2 }, margins: { above: 21, below: 21 } };
  it('a dot moved below its bar: the scale keeps the markers\' margins as built — 21 px above, none below', async () => {
    render(rule(true, [7]));
    await draw();
    expect(placeOf('day:2026-09-28')).toBe('belowBar'); // the premise: a dot moved
    // the library's rule at the fake's 10 px spacing (its 12 px floor): a 10 px shape, a 3 px margin — 10 × 1.5 + 3 × 2 =
    // 21 on a side holding a marker; as built both dots are above their bars
    expect(provider()(() => BASE)).toEqual({ priceRange: BASE.priceRange, margins: { above: 21, below: 0 } });
  });
  it('no dot moved (the chip off, or on before any draw): the scale is the library\'s own, untouched', async () => {
    render(rule(true, [7]));
    expect(provider()(() => BASE)).toBe(BASE);
    render(rule(false, [7]));
    await draw();
    expect(provider()(() => BASE)).toBe(BASE);
    expect(provider()(() => null)).toBeNull();
  });
  it('the dots\' bars handed to the layout stay the same object across a hand-back (so DOT_PUSH_MAX counts a run of them)', async () => {
    render(rule(true, [7]));
    const before = prim().dots();
    await draw();
    expect(placeOf('day:2026-09-28')).toBe('belowBar'); // the premise: a hand-back landed
    const after = prim().dots();
    expect(after.sides).not.toBe(before.sides);
    expect(after.bars).toBe(before.bars);
  });
});

describe('NR-5: the open pin\'s caption, handed to the marks\' drawing in the pane\'s frame', () => {
  // jsdom lays nothing out: the caption and the chart's box given places, as a browser would (the caption at left 52 above
  // the time axis; the chart's box 10 px in from the page's).
  const place = (cap) => {
    const saved = Element.prototype.getBoundingClientRect;
    const rect = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h, x: l, y: t });
    Element.prototype.getBoundingClientRect = function r() {
      if (this.hasAttribute('data-pin-caption')) return rect(...cap);
      if (this === log.charts.at(-1)?.el) return rect(10, 20, 400, 300);
      return saved.call(this);
    };
    return () => { Element.prototype.getBoundingClientRect = saved; };
  };
  const captionNow = () => (typeof prim().caption === 'function' ? prim().caption() : 'no caption seam');
  it('the caption\'s box in the chart\'s frame, again where it moves; none without a caption', async () => {
    const PINNED = MARKERS.map((m) => ({ ...m, text: 'Tue · 4' }));
    let undo = place([62, 270, 70, 16]);
    try {
      render({ ...rule(true, [7]), markers: PINNED });
      render({ ...rule(true, [7]), markers: PINNED }); // a render after the chart is up (the layout effect reads the boxes)
      expect(document.querySelector('[data-pin-caption]')).not.toBeNull();
      expect(captionNow()).toEqual({ x0: 52, x1: 122, y0: 250, y1: 266 });
    } finally { undo(); }
    undo = place([62, 240, 90, 16]);
    try {
      render({ ...rule(true, [7]), markers: PINNED });
      expect(captionNow()).toEqual({ x0: 52, x1: 142, y0: 220, y1: 236 });
    } finally { undo(); }
    render({ ...rule(true, [7]), markers: MARKERS }); // no text: no open pin
    expect(document.querySelector('[data-pin-caption]')).toBeNull();
    expect(captionNow()).toBeNull();
  });
});

describe('a chart rebuilt under the marks (the build\'s browser run: "Object is disposed" on a battle mount\'s 1D → 1W)', () => {
  // The library never detaches a series' primitive when its chart is removed; a primitive still holding the removed chart's
  // requestUpdate makes that chart draw. The fake chart records any request for a draw after it was removed.
  const drawOnly = () => {
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => (k === 'measureText' ? { width: 20 } : undefined)), set: (t, k, v) => { t[k] = v; return true; } });
    prim().paneViews()[0].renderer().draw({ useMediaCoordinateSpace: (fn) => fn({ context: ctx, mediaSize: { width: 400, height: 300 } }) });
  };
  it('a rebuild after a dot moved: the removed chart is never asked to draw, and its primitive is told it went', async () => {
    render(rule(true, [7]));
    await draw();
    expect(placeOf('day:2026-09-28')).toBe('belowBar'); // the premise: a dot moved (its sides held)
    const old = prim();
    render({ ...rule(true, [7]), height: 320 }); // a new height: a new chart
    await act(async () => { vi.runAllTimers(); });
    expect(log.charts.length).toBe(2);
    expect(log.charts[0].removed).toBe(true);
    expect(log.late).toEqual([]);
    expect(old.attachedTo).toBeNull();
  });
  it('a hand-back still pending when the chart is rebuilt never reaches the new chart: its dots as built until its own draw', async () => {
    render(rule(true, [7]));
    drawOnly(); // the old chart's layout: its hand-back deferred, not yet run
    render({ ...rule(true, [7]), height: 320 });
    await act(async () => { vi.runAllTimers(); });
    expect(placeOf('day:2026-09-28')).toBe('aboveBar');
    expect(log.late).toEqual([]);
    await draw(); // the new chart's own layout
    expect(placeOf('day:2026-09-28')).toBe('belowBar');
  });
});
