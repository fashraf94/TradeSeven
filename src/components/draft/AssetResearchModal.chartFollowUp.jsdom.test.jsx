// @vitest-environment jsdom
//
// THE CHART VIEW'S FOLLOW-UP on a BATTLE mount (build prompt of 2 Dec 2026, FU-3, FU-4 and FU-7; spec
// docs/specs/CHART_READ_SPEC_V1.md V1.2): the real modal, the real StockChart, the real read (useChartRead → the client
// read) and the real Battle chart, on the Agent Battle View's mount (a sheetContext from the measured sheet battle).
// The network and the chart library are faked and recorded; GET /api/research/setup-read answers bodies made by the
// store's own evaluator (ChartRead/__fixtures__/chartReadRecords.js). The browse mount's rows live in
// AssetResearchModal.chartRead.jsdom.test.jsx.

import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.hoisted(() => { process.env.TZ = 'UTC'; });
const FLAG = vi.hoisted(() => ({ sheet: 'on', bomb: 'on', read: 'on', open: 'chart' }));
const FLAGS = vi.hoisted(() => ({
  get RESEARCH_MODAL_SHEET_MODE() { return FLAG.sheet; },
  RESEARCH_MODAL_SHEET_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get RESEARCH_MODAL_BOMB_MODE() { return FLAG.bomb; },
  RESEARCH_MODAL_BOMB_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get CHART_READ_MODE() { return FLAG.read; },
  CHART_READ_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get RESEARCH_MODAL_OPENING_VIEW() { return FLAG.open; },
  RESEARCH_MODAL_OPENING_VIEWS: Object.freeze(['analysis', 'chart']),
}));
vi.mock('../../config/researchModalFlags', () => FLAGS);
vi.mock('../../config/researchModalFlags.js', () => FLAGS);

const net = vi.hoisted(() => ({ calls: [], daily: null, dailyGate: null, intraday: null, intradayGate: null, read: null }));
const rec = vi.hoisted(() => ({ prims: [], charts: [] }));
vi.mock('../../services/eodhdAPI', () => ({
  fetchHistoricalOHLCV: (symbol, timeframe, opts) => {
    net.calls.push(['history', symbol, timeframe, opts ?? null]);
    if (timeframe === '5m' || timeframe === '30m') return net.intradayGate ? net.intradayGate.then(() => net.intraday(timeframe)) : Promise.resolve(net.intraday(timeframe));
    if (timeframe === '1w') return Promise.resolve([]);
    return net.dailyGate ? net.dailyGate.then(() => net.daily) : Promise.resolve(net.daily);
  },
  getStockPrice: (symbol) => { net.calls.push(['quote', symbol]); return Promise.resolve({ symbol, price: 0 }); },
}));
vi.mock('../../services/fundamentalsService', () => ({ getCompanyProfile: () => Promise.resolve({ Name: 'Apple Inc', sector: 'Technology', industry: 'Consumer Electronics', description: 'It makes things.', ratingText: 'Buy', analystConsensus: { totalAnalysts: 24 } }) }));
vi.mock('../../services/volatilityService', () => ({ getVolatilityThresholds: () => Promise.resolve({}) }));
vi.mock('../../services/websocketService', () => ({ getDailyHL: () => null }));
const fetchWithAuth = vi.hoisted(() => async (u) => {
  net.calls.push(['fetchWithAuth', String(u)]);
  if (String(u).startsWith('/api/research/setup-read')) return net.read();
  return { ok: true, status: 200, json: async () => ({ success: true }) };
});
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth }));
vi.mock('../../utils/fetchWithAuth.js', () => ({ fetchWithAuth }));
vi.mock('lightweight-charts', () => {
  const series = (kind, opts) => {
    const s = {
      kind, opts, setData() {}, createPriceLine(o) { return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions() {}, priceToCoordinate: (p) => 1000 - p,
      attachPrimitive(p) { rec.prims.push(p); p.attached({ chart: s.chart, series: s, requestUpdate() {} }); },
      detachPrimitive(p) { p.detached(); },
    };
    return s;
  };
  return {
    createChart: (_el, opts) => {
      const chart = {
        opts,
        addSeries: (k, o) => { const s = series(k, o); s.chart = chart; return s; }, removeSeries() {}, subscribeCrosshairMove() {},
        subscribeClick() {}, unsubscribeClick() {},
        timeScale() { return { applyOptions() {}, fitContent() {}, scrollToRealTime() {}, setVisibleLogicalRange() {}, getVisibleLogicalRange() { return null; }, timeToCoordinate: (t) => t / 1000, logicalToCoordinate: (l) => l * 8 }; },
        applyOptions() {}, remove() {},
      };
      rec.charts.push(chart);
      return chart;
    },
    createSeriesMarkers: () => ({ setMarkers() {}, detach() {} }),
    CandlestickSeries: 'Candlestick', HistogramSeries: 'Histogram', LineSeries: 'Line', AreaSeries: 'Area',
  };
});
vi.mock('./CompeteTab', () => ({ default: () => null }));
vi.mock('./SectorTab', () => ({ default: () => null }));
vi.mock('../Research/SmartMoneyTab', () => ({ default: () => null }));
vi.mock('../Research/TechnicalTabV2', () => ({ default: () => <div data-stub="technical" /> }));
vi.mock('../Research/HoldingsTab', () => ({ default: () => null }));
vi.mock('../Research/SectorETFRanksTab', () => ({ default: () => null }));
vi.mock('../Research/MarketContextTab', () => ({ default: () => null }));
vi.mock('../Research/HealthTab', () => ({ default: () => null }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: { currentUser: null }, default: {} }));
vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal()),
  doc: (_db, ...p) => ({ path: p.join('/') }),
  getDoc: (ref) => { net.calls.push(['getDoc', ref.path]); return Promise.resolve({ exists: () => false, data: () => null }); },
}));

import { measuredSheetBattle, SHEET_NOW, RANKINGS } from '../Research/Sheet/__fixtures__/sheetBattles.js';
import { selectBombRecord } from '../Research/BombMode/selectBombRecord.js';
import { enrichHeldPosition } from '../../screens/AgentBattleScreen.jsx';
import { buildResearchAsset } from '../../utils/researchAssetBuilder.js';
import { STATE_ROWS, bodyFor } from '../Research/ChartRead/__fixtures__/chartReadRecords.js';
import AssetResearchModal from './AssetResearchModal';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
let BATTLE;
const RB = {};
const SESSION = '2026-10-13'; // SHEET_NOW is Wed 14 Oct, 1:07 PM ET: the read is Tuesday's
const oldKey = process.env.EODHD_API_KEY;
beforeAll(async () => {
  BATTLE = await measuredSheetBattle({ archetype: 'momentum_chaser' });
  for (const s of ['VALID_PULLBACK', 'REGIME_B']) RB[s] = await bodyFor(s, { session: SESSION, symbol: 'AAPL' });
  process.env.EODHD_API_KEY = 'isolated-key';
});
afterAll(() => { if (oldKey === undefined) delete process.env.EODHD_API_KEY; else process.env.EODHD_API_KEY = oldKey; });

/** Provider bars, newest-first, every `minutes` of each day's session up to now. */
function bars(minutes, days) {
  const out = [];
  for (const day of days) {
    for (let ms = Date.parse(`${day}T13:30:00.000Z`); ms < Date.parse(`${day}T20:00:00.000Z`); ms += minutes * 60_000) {
      if (ms > SHEET_NOW) break;
      const p = 101 + ((ms / 60_000) % 37) / 20;
      out.push({ date: new Date(ms).toISOString(), timestamp: ms / 1000, open: p, high: p + 0.2, low: p - 0.2, close: p + 0.05, volume: 100 });
    }
  }
  return out.reverse();
}
const answer = (status, body) => () => ({ ok: status >= 200 && status < 300, status, json: async () => structuredClone(body) });
const oneDay = () => ({ ...BATTLE, timing: { tradingDays: ['2026-10-14'] } });

let container, root;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date(SHEET_NOW));
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
  net.calls.length = 0; net.daily = STATE_ROWS.VALID_PULLBACK(SESSION); net.dailyGate = null; net.intradayGate = null; net.read = answer(200, RB.VALID_PULLBACK);
  net.intraday = (tf) => bars(tf === '5m' ? 5 : 30, ['2026-10-13', '2026-10-14']);
  rec.prims.length = 0; rec.charts.length = 0;
  FLAG.sheet = 'on'; FLAG.bomb = 'on'; FLAG.read = 'on'; FLAG.open = 'chart';
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); });
const flush = async () => { for (let i = 0; i < 8; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); }); };
const $ = (sel) => document.body.querySelector(sel);
const $$ = (sel) => [...document.body.querySelectorAll(sel)];
const click = async (el) => { expect(el).toBeTruthy(); await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); await flush(); };
const shellPill = (v) => $(`[data-shell-pill="${v}"]`);
const chartPill = (k) => $(`[data-chart-pill="${k}"]`);
const heldAsset = () => buildResearchAsset(enrichHeldPosition(BATTLE.portfolio.star[0], 'star', { stockBattle: BATTLE, stockSide: 'agent', stockSlot: 0 }), { livePrices: { AAPL: 103.2 }, thresholds: { AAPL: { threshold: 2.5 } }, startingPrices: { AAPL: 100.75 }, useDefaultThreshold: true });
const ctx = (battle) => ({ battleId: 'stock-battle', agentId: 'agent', archetype: 'momentum_chaser', agentName: 'Juno', row: { held: true, positionId: 'position-agent' }, battle, calls: [], rankings: RANKINGS, standing: { player: 62, opponent: 68, digits: 0 }, directive: battle.directive });
const open = async (battle = oneDay()) => {
  await act(async () => { root.render(<AssetResearchModal asset={heldAsset()} onClose={() => {}} showActionButton={false} isGameContext version={2} defaultTab="fundamental" wsPrice={103.2} sheetContext={ctx(battle)} bombContext={{ kind: 'agent', battleId: 'stock-battle', held: true, record: selectBombRecord(battle, 'AAPL', SHEET_NOW) }} />); });
  await flush();
};
const toChart = async () => { if (!$('[data-shell-scroll="chart"]') || $('[data-shell-scroll="chart"]').style.display === 'none') await click(shellPill('chart')); };
const rows = () => $$('[data-chart-read-checks] [data-check-row]');
const litSquares = () => $$('[data-chart-read-checks] [data-mark-number]').filter((s) => s.style.background && s.style.background !== 'transparent');

describe('the harness (premise): a battle mount with the read on shows the checks on 1D and on Battle', () => {
  it('the Chart view of the battle mount: 1D · 1W · Battle, the read asked once, the checks on the page', async () => {
    await open();
    await toChart();
    expect($$('[data-chart-pill]').map((b) => b.dataset.chartPill)).toEqual(['1D', '1W', 'battle']);
    expect(net.calls.filter((c) => c[0] === 'fetchWithAuth' && c[1].startsWith('/api/research/setup-read'))).toHaveLength(1);
    expect($('[data-chart-read-checks]')).toBeTruthy();
    expect(rows().length).toBeGreaterThan(3);
  });
});

// ── FU-4 and FU-7: the heights, measured ─────────────────────────────────────────────────────────────────────────────
// jsdom has no layout. Each row lends the page a layout: the view's height (the shell measures [data-shell-view]), the
// chart's control row (the pin's chart root's first child), and where the read's page, its lead and its first line of
// today so far sit. The plot's height is what the modal hands the chart (the library's createChart height).
const browse = async () => {
  await act(async () => { root.render(<AssetResearchModal asset={{ symbol: 'AAPL', name: 'Apple Inc', price: 103.2, percentChange: 0.6 }} onClose={() => {}} version={2} actionConfig={{ label: 'Add to Watchlist', onClick: () => {}, variant: 'primary' }} />); });
  await flush();
};
const PAGE_TOP = 520;
/**
 * Lends the page a layout; returns its undo. `today`: the first line of today so far, px under the page's top (null: none).
 * `ctrl`: the chart's control row, px — or a function, read at each measure (the 1D and Battle charts' rows differ).
 */
function layout({ view = 662, ctrl = 56, today = 180, leadBottom = 150 } = {}) {
  const saved = ['clientHeight', 'offsetHeight'].map((k) => [k, Object.getOwnPropertyDescriptor(HTMLElement.prototype, k)]);
  const savedRect = Element.prototype.getBoundingClientRect;
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return this.hasAttribute('data-shell-view') ? view : 0; } });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { const p = this.parentElement; return p && p.parentElement?.hasAttribute('data-chart-pin') && p.firstElementChild === this ? (typeof ctrl === 'function' ? ctrl() : ctrl) : 0; } });
  Element.prototype.getBoundingClientRect = function rect() {
    const box = (top, height) => ({ top, bottom: top + height, height, left: 0, right: 390, width: 390, x: 0, y: top });
    if (this.hasAttribute('data-chart-read-page')) return box(PAGE_TOP, 800);
    if (this.hasAttribute('data-chart-read-today') && today !== null) return box(PAGE_TOP + today, 34);
    if (this.hasAttribute('data-chart-read-lead')) return box(PAGE_TOP + leadBottom - 42, 42);
    return box(0, 0);
  };
  return () => {
    for (const [k, d] of saved) { if (d) Object.defineProperty(HTMLElement.prototype, k, d); else delete HTMLElement.prototype[k]; }
    Element.prototype.getBoundingClientRect = savedRect;
  };
}
const plotHeight = () => rec.charts.at(-1)?.opts?.height ?? null;
/** Scrolls the Chart view into the checks (PG-2): they reach the pinned chart's lower edge, so the chart goes compact. */
const intoChecks = async () => {
  const view = $('[data-shell-scroll="chart"]');
  Object.defineProperty(view, 'scrollTop', { configurable: true, writable: true, value: 260 });
  const at = (top, height) => () => ({ top, bottom: top + height, left: 0, right: 390, width: 390, height, x: 0, y: top });
  $('[data-chart-read-checks]').getBoundingClientRect = at(270, 600);
  $('[data-chart-pin]').getBoundingClientRect = at(0, 284);
  await act(async () => { view.dispatchEvent(new Event('scroll')); });
  await flush();
};
// today's line box: the band's mono 11.5 px at line-height 1.45 (jsdom reports the unitless 1.45: 11.5 × 1.45)
const headFor = (today) => Math.ceil(today + 11.5 * 1.45) + 8;
const shellChartH = (view) => Math.max(240, Math.min(560, view - 44 - 72));

describe('FU-4: the whole headline is in view on open — the plot takes what is left, never under 220 px', () => {
  it('browse, a 662 px view: the plot is the view less the control row and the headline (eyebrow … first line of today)', async () => {
    const undo = layout({ view: 662, ctrl: 56, today: 180 });
    try {
      await browse();
      expect($('[data-chart-read-today]')).toBeTruthy();
      expect(plotHeight()).toBe(662 - 56 - headFor(180));
      expect(plotHeight()).toBeLessThan(shellChartH(662)); // today's 546 px left the headline under the action row
    } finally { undo(); }
  });
  it('no line of today so far (before the open): the headline ends at the lead\'s last line', async () => {
    vi.setSystemTime(new Date('2026-10-14T12:00:00.000Z')); // Wed 8:00 AM ET: the session has not opened
    const undo = layout({ view: 662, ctrl: 56, today: 180, leadBottom: 150 });
    try {
      await browse();
      expect($('[data-chart-read-today]')).toBeNull();
      expect(plotHeight()).toBe(662 - 56 - (150 + 8));
    } finally { undo(); }
  });
  it('a short view: never under 220 px — the page scrolls for the rest', async () => {
    const undo = layout({ view: 420, ctrl: 56, today: 180 });
    try {
      await browse();
      expect(plotHeight()).toBe(220);
    } finally { undo(); }
  });
  it('a tall view: never taller than today\'s plot', async () => {
    const undo = layout({ view: 1200, ctrl: 56, today: 180 });
    try {
      await browse();
      expect(plotHeight()).toBe(shellChartH(1200));
    } finally { undo(); }
  });
  it('the battle mount: its measured control row (a wrapped battle bar) and the record-day chips inside the headline', async () => {
    const undo = layout({ view: 662, ctrl: 91, today: 230 });
    try {
      await open();
      await toChart();
      expect(plotHeight()).toBe(662 - 91 - headFor(230));
    } finally { undo(); }
  });
  it('no read shown — the read off, still loading, or failed — keeps today\'s height', async () => {
    for (const setup of [
      () => { FLAG.read = 'off'; },
      () => { net.read = () => new Promise(() => {}); },
      () => { net.read = answer(500, { error: 'down' }); },
    ]) {
      setup();
      const undo = layout({ view: 662, ctrl: 56, today: 180 });
      try {
        await browse();
        await toChart(); // the read off opens on Analysis (OV-5)
        expect($('[data-chart-read-today]')).toBeNull();
        expect(plotHeight()).toBe(shellChartH(662));
      } finally {
        undo();
        act(() => root.unmount()); container.remove(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
        FLAG.read = 'on'; net.read = answer(200, RB.VALID_PULLBACK); rec.charts.length = 0;
      }
    }
  });
});

describe('FU-7: the placeholders take the measured control row on the read\'s path', () => {
  // Found by the final browser re-measure (Q-1): the row was measured only when the measure's key changed, and the key
  // named nothing that changes when the 1D bars replace the loading box. Where the read lands first (its headline
  // measured, the bars still loading), the chart landed on the 44 px fallback and kept it until the next change: its
  // block 12 px taller than FU-4 leaves it (the browser: 498 → 511 px at 390 × 844).
  it('the first open, the read before the bars: the chart that replaces the loading box takes its own measured row', async () => {
    const undo = layout({ view: 662, ctrl: 56, today: 180 });
    try {
      let release;
      net.dailyGate = new Promise((r) => { release = r; });
      await browse();
      const box = $('[data-shell-chart-state="loading"]');
      expect(box).toBeTruthy();
      expect($('[data-chart-read-today]')).toBeTruthy(); // the read's headline, measured before the bars land
      expect(box.style.height).toBe(`${662 - headFor(180)}px`); // a plot on today's 44 px row, and that row
      await act(async () => { release(); });
      await flush();
      expect($('[data-shell-chart-state="loading"]')).toBeNull();
      expect(plotHeight()).toBe(662 - 56 - headFor(180)); // FU-4's plot with the row measured: the block is the box's height
    } finally { undo(); }
  });
  it('Battle\'s loading box after the 1D chart measured a wrapped 91 px row: the plot and that row', async () => {
    const undo = layout({ view: 662, ctrl: 91, today: 230 });
    try {
      let release;
      net.intradayGate = new Promise((r) => { release = r; });
      await open();
      await toChart();
      const plot = plotHeight();
      await click(chartPill('battle'));
      const box = $('[data-shell-chart-state^="battle-"]');
      expect(box).toBeTruthy();
      expect(box.style.height).toBe(`${plot + 91}px`);
      release();
    } finally { undo(); }
  });
  // Review L2-2: the Battle chart's row is not 1D's (no Rule chip: 41 px here against 1D's wrapped 91). The compact plot
  // does not give way to the row, so a box taking 1D's row stood 50 px taller than the Battle chart that replaced it.
  it('compact, Battle\'s first loading box takes today\'s 44 px row, not 1D\'s; the Battle chart lands at the same plot', async () => {
    const row = { h: 91 };
    const undo = layout({ view: 662, ctrl: () => row.h, today: 230 });
    try {
      let release;
      net.intradayGate = new Promise((r) => { release = r; });
      await open();
      await toChart();
      await intoChecks();
      const compactPlot = plotHeight();
      expect(compactPlot).toBe(Math.round(662 / 3)); // compact: a third of the view
      row.h = 41; // the Battle chart's own row, measured only once it lands
      await click(chartPill('battle'));
      const box = $('[data-shell-chart-state^="battle-"]');
      expect(box).toBeTruthy();
      expect(box.style.height).toBe(`${compactPlot + 44}px`); // not compactPlot + 91
      await act(async () => { release(); });
      await flush();
      expect($('[data-shell-chart-state^="battle-"]')).toBeNull();
      expect(plotHeight()).toBe(compactPlot); // the block: compactPlot + 41, 3 px under the box (as main)
    } finally { undo(); }
  });
  it('full height, Battle\'s first loading box is the height of the Battle chart that replaces it (its plot and its own row)', async () => {
    const row = { h: 91 };
    const undo = layout({ view: 662, ctrl: () => row.h, today: 230 });
    try {
      let release;
      net.intradayGate = new Promise((r) => { release = r; });
      await open();
      await toChart();
      row.h = 41;
      await click(chartPill('battle'));
      const boxH = parseFloat($('[data-shell-chart-state^="battle-"]').style.height);
      await act(async () => { release(); });
      await flush();
      expect($('[data-shell-chart-state^="battle-"]')).toBeNull();
      expect(boxH).toBe(plotHeight() + 41);
    } finally { undo(); }
  });
  it('the read off: Battle\'s loading box keeps today\'s 44 px row', async () => {
    FLAG.read = 'off';
    const undo = layout({ view: 662, ctrl: 91, today: 230 });
    try {
      net.intradayGate = new Promise(() => {});
      await open();
      await toChart();
      const plot = plotHeight();
      await click(chartPill('battle'));
      expect($('[data-shell-chart-state^="battle-"]').style.height).toBe(`${plot + 44}px`);
    } finally { undo(); }
  });
});

describe('FU-3 (founder Q-3): on the Battle chart, no hint and no lit rows; 1D and 1W stay as built', () => {
  it('on 1D the battle mount keeps the hint and the tappable rows (as built)', async () => {
    await open();
    await toChart();
    expect($('[data-chart-read-hint]')).toBeTruthy();
    expect(rows().some((r) => r.tagName === 'BUTTON' && r.hasAttribute('aria-pressed'))).toBe(true);
  });
  it('on Battle the checks stay on the page with no hint; every row is plain text: no button, no focus, no pressed state', async () => {
    await open();
    await toChart();
    await click(chartPill('battle'));
    expect($('[data-chart-read-checks]')).toBeTruthy();
    expect($('[data-chart-read-hint]')).toBeNull();
    expect(rows().length).toBeGreaterThan(3);
    for (const r of rows()) {
      expect(r.tagName).toBe('DIV');
      expect(r.hasAttribute('aria-pressed')).toBe(false);
      expect(r.hasAttribute('tabindex')).toBe(false);
      expect(r.style.cursor).toBe('default');
    }
    // a tap lights nothing
    await click(rows().find((r) => r.querySelector('[data-mark-number]')));
    expect(litSquares()).toEqual([]);
  });
  it('a row lit on 1D is not lit on Battle; back on 1D the rows are tappable again', async () => {
    await open();
    await toChart();
    const withMarks = rows().find((r) => r.tagName === 'BUTTON');
    await click(withMarks);
    expect(litSquares().length).toBeGreaterThan(0);
    await click(chartPill('battle'));
    expect(litSquares()).toEqual([]);
    expect($$('[data-chart-read-checks] [aria-pressed="true"]')).toEqual([]);
    await click(chartPill('1D'));
    expect($('[data-chart-read-hint]')).toBeTruthy();
    expect(rows().some((r) => r.tagName === 'BUTTON')).toBe(true);
    // Battle cleared the tapped check: back on 1D nothing is lit until a row is tapped again
    expect(litSquares()).toEqual([]);
    expect($$('[data-chart-read-checks] [aria-pressed="true"]')).toEqual([]);
  });
});
