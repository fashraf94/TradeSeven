// @vitest-environment jsdom
//
// THE RULE STRIP ON A PHONE, AND THE BATTLE MOUNT (build prompt of 3 Dec 2026: ST-1, ST-3, ST-5 – ST-12, ST-14, R7-5;
// CL-1, CL-2; spec docs/specs/CHART_READ_SPEC_V1.md), with the follow-up rows of 2 Dec that still apply (FU-3; FU-7 with one constant row):
// the real modal, the real StockChart, the real read (useChartRead → the client read) and the real Battle chart, on a
// browse mount and on the Agent Battle View's mount (a sheetContext from the measured sheet battle). The network and the
// chart library are faked and recorded; GET /api/research/setup-read answers bodies made by the store's own evaluator
// (ChartRead/__fixtures__/chartReadRecords.js). A phone is 390 px wide here (useIsMobile reads window.innerWidth); the
// wide screen's rules column has its rows in AssetResearchModal.chartRead.jsdom.test.jsx.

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

// Reduced motion is the player's setting (framer's hook); a slide is an animate() call with an x track (ChartReadStrip).
const MOTION = vi.hoisted(() => ({ reduced: false, slides: 0 }));
vi.mock('framer-motion', async (importOriginal) => {
  const fm = await importOriginal();
  return {
    ...fm,
    useReducedMotion: () => MOTION.reduced,
    animate: (...a) => { if (a[1] && typeof a[1] === 'object' && Object.prototype.hasOwnProperty.call(a[1], 'x')) MOTION.slides += 1; return fm.animate(...a); },
  };
});

const net = vi.hoisted(() => ({ calls: [], daily: null, dailyGate: null, weekly: null, intraday: null, intradayGate: null, read: null }));
const rec = vi.hoisted(() => ({ prims: [], detached: [], charts: [], series: [], range: [], technical: [] }));
vi.mock('../../services/eodhdAPI', () => ({
  fetchHistoricalOHLCV: (symbol, timeframe, opts) => {
    net.calls.push(['history', symbol, timeframe, opts ?? null]);
    if (timeframe === '5m' || timeframe === '30m') return net.intradayGate ? net.intradayGate.then(() => net.intraday(timeframe)) : Promise.resolve(net.intraday(timeframe));
    if (timeframe === '1w') return Promise.resolve(net.weekly ?? []);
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
      kind, opts, data: null, setData(d) { s.data = d; }, createPriceLine(o) { return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions() {}, priceToCoordinate: (p) => 1000 - p,
      attachPrimitive(p) { rec.prims.push({ series: s, primitive: p }); p.attached({ chart: s.chart, series: s, requestUpdate() {} }); },
      detachPrimitive(p) { rec.detached.push(p); p.detached(); },
    };
    return s;
  };
  return {
    createChart: (_el, opts) => {
      const chart = {
        opts,
        addSeries: (k, o) => { const s = series(k, o); s.chart = chart; rec.series.push(s); return s; }, removeSeries() {}, subscribeCrosshairMove() {},
        subscribeClick() {}, unsubscribeClick() {},
        // Every call that moves what the chart shows is recorded: a scroll, a swipe or a tab must never make one (CL-1, ST-6).
        timeScale() { return { applyOptions() {}, fitContent() { rec.range.push('fit'); }, scrollToRealTime() { rec.range.push('realtime'); }, setVisibleLogicalRange(r) { rec.range.push(['set', r]); }, getVisibleLogicalRange() { return null; }, timeToCoordinate: (t) => t / 1000, logicalToCoordinate: (l) => l * 8 }; },
        applyOptions(o) { if (o && 'height' in o) rec.range.push(['height', o.height]); }, remove() {},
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
vi.mock('../Research/TechnicalTabV2', () => ({ default: (p) => { rec.technical.push(p); return <div data-stub="technical" />; } }));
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
import { readLineOf, backLineOf } from '../Research/ChartRead/chartRead.js';
import { stripOf } from '../Research/ChartRead/strip.js';
import ChartReadStrip from '../Research/ChartRead/ChartReadStrip.jsx';
import { PHONE_PLOT_H, READ_CONTROL_ROW_H } from '../Research/ChartRead/chartProps.js';
import AssetResearchModal from './AssetResearchModal';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
let BATTLE;
const RB = {};
const SESSION = '2026-10-13'; // SHEET_NOW is Wed 14 Oct, 1:07 PM ET: the read is Tuesday's
const oldKey = process.env.EODHD_API_KEY;
beforeAll(async () => {
  BATTLE = await measuredSheetBattle({ archetype: 'momentum_chaser' });
  for (const s of ['VALID_PULLBACK', 'VALID_BREAKOUT', 'NO_SETUP', 'EXTENDED', 'REGIME_B', 'UNKNOWN_V', 'SPLIT']) RB[s] = await bodyFor(s, { session: SESSION, symbol: 'AAPL' });
  RB.ABSENT = { answer: 'absent', symbol: 'AAPL', servedAt: SHEET_NOW, sessionsTried: [SESSION, '2026-10-12'], read: null, previous: null };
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
const WEEKLY = [{ date: '2026-10-12', open: 199, high: 202, low: 197, close: 200.37, volume: 1 }, { date: '2026-10-05', open: 197, high: 200, low: 195, close: 198.1, volume: 1 }, { date: '2026-09-28', open: 195, high: 198, low: 193, close: 196.3, volume: 1 }, { date: '2026-09-21', open: 193, high: 196, low: 191, close: 194.4, volume: 1 }, { date: '2026-09-14', open: 191, high: 194, low: 189, close: 192.2, volume: 1 }];
const answer = (status, body) => () => ({ ok: status >= 200 && status < 300, status, json: async () => structuredClone(body) });
const oneDay = () => ({ ...BATTLE, timing: { tradingDays: ['2026-10-14'] } });

let container, root;
const setWidth = (w) => Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: w });
beforeEach(() => {
  setWidth(390);
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date(SHEET_NOW));
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
  net.calls.length = 0; net.daily = STATE_ROWS.VALID_PULLBACK(SESSION); net.dailyGate = null; net.weekly = WEEKLY; net.intradayGate = null; net.read = answer(200, RB.VALID_PULLBACK);
  net.intraday = (tf) => bars(tf === '5m' ? 5 : 30, ['2026-10-13', '2026-10-14']);
  for (const k of Object.keys(rec)) rec[k].length = 0;
  MOTION.reduced = false; MOTION.slides = 0;
  FLAG.sheet = 'on'; FLAG.bomb = 'on'; FLAG.read = 'on'; FLAG.open = 'chart';
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); setWidth(1024); });
const remount = () => { act(() => root.unmount()); container.remove(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); };
const flush = async () => { for (let i = 0; i < 8; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); }); };
const $ = (sel) => document.body.querySelector(sel);
const $$ = (sel) => [...document.body.querySelectorAll(sel)];
const click = async (el) => { expect(el).toBeTruthy(); await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); await flush(); };
const shellPill = (v) => $(`[data-shell-pill="${v}"]`);
const chartPill = (k) => $(`[data-chart-pill="${k}"]`);
const chartBtn = (t) => $$('[data-shell-scroll="chart"] button').find((b) => b.textContent.trim() === t);
const heldAsset = () => buildResearchAsset(enrichHeldPosition(BATTLE.portfolio.star[0], 'star', { stockBattle: BATTLE, stockSide: 'agent', stockSlot: 0 }), { livePrices: { AAPL: 103.2 }, thresholds: { AAPL: { threshold: 2.5 } }, startingPrices: { AAPL: 100.75 }, useDefaultThreshold: true });
const ctx = (battle) => ({ battleId: 'stock-battle', agentId: 'agent', archetype: 'momentum_chaser', agentName: 'Juno', row: { held: true, positionId: 'position-agent' }, battle, calls: [], rankings: RANKINGS, standing: { player: 62, opponent: 68, digits: 0 }, directive: battle.directive });
const open = async (battle = oneDay()) => {
  await act(async () => { root.render(<AssetResearchModal asset={heldAsset()} onClose={() => {}} showActionButton={false} isGameContext version={2} defaultTab="fundamental" wsPrice={103.2} sheetContext={ctx(battle)} bombContext={{ kind: 'agent', battleId: 'stock-battle', held: true, record: selectBombRecord(battle, 'AAPL', SHEET_NOW) }} />); });
  await flush();
};
const browse = async ({ symbol = 'AAPL', name = 'Apple Inc' } = {}) => {
  await act(async () => { root.render(<AssetResearchModal asset={{ symbol, name, price: 103.2, percentChange: 0.6 }} onClose={() => {}} version={2} actionConfig={{ label: 'Add to Watchlist', onClick: () => {}, variant: 'primary' }} />); });
  await flush();
};
const toChart = async () => { if (!$('[data-shell-scroll="chart"]') || $('[data-shell-scroll="chart"]').style.display === 'none') await click(shellPill('chart')); };
// The read's line as the modal builds it: Wed 14 Oct 1:07 PM ET, the session open, the header's $103.20.
const CTX = { todayEt: '2026-10-14', todayIsSession: true, sessionOpened: true, headerPrice: '103.20' };

// ── what the chart was handed, and what it draws ──────────────────────────────────────────────────────────────────────
const plotHeight = () => rec.charts.at(-1)?.opts?.height ?? null;
const candle = () => rec.series.filter((s) => s.kind === 'Candlestick').at(-1);
const live = () => { const e = rec.prims.at(-1); return e && e.series === candle() && !rec.detached.includes(e.primitive) ? e.primitive : null; };
const drawn = () => live()?.scene.items.map((i) => i.n) ?? [];
const litNow = () => live()?.scene.items.filter((i) => i.lit).map((i) => i.n).sort() ?? [];
const volumeOn = () => rec.series.some((s) => s.chart === rec.charts.at(-1) && s.kind === 'Histogram');
/** The chart as a snapshot: how many were built, the last one's height, every call on its time scale. */
const chartState = () => JSON.stringify({ built: rec.charts.length, h: plotHeight(), range: rec.range, volume: volumeOn() });

// ── the strip ────────────────────────────────────────────────────────────────────────────────────────────────────────
const strip = () => $('[data-chart-read-strip]');
const at = () => Number(strip().dataset.stripIndex);
const shown = () => $('[data-strip-shown]').dataset.stripCard;
const edge = (d) => $(`[data-strip-edge="${d}"]`);
const tab = (k) => $(`[data-strip-tab="${k}"]`);
const selectedTabs = () => $$('[data-strip-tab][aria-selected="true"]').map((t) => t.dataset.stripTab);
const pointer = (el, type, x, y) => { const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }); el.dispatchEvent(e); };
const swipe = async (dx, dy = 0, el = $('[data-strip-cards]')) => {
  await act(async () => { pointer(el, 'pointerdown', 200, 300); pointer(el, 'pointerup', 200 + dx, 300 + dy); });
  await flush();
};
const goTo = async (key) => { for (let i = 0; i < 12 && shown() !== key; i++) await click(edge('next')); expect(shown()).toBe(key); };

// ── a layout: jsdom has none ─────────────────────────────────────────────────────────────────────────────────────────
// The view's height (the shell measures [data-shell-view]) and the chart's control row as it would measure (the plot
// wrapper's chart root's first child), which the modal no longer reads (review RS3-2: a placeholder's row is constant).
function layout({ view = 662, ctrl = 57 } = {}) {
  const saved = ['clientHeight', 'offsetHeight'].map((k) => [k, Object.getOwnPropertyDescriptor(HTMLElement.prototype, k)]);
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return this.hasAttribute('data-shell-view') ? view : 0; } });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { const p = this.parentElement; return p && p.parentElement?.hasAttribute('data-chart-read-plot') && p.firstElementChild === this ? (typeof ctrl === 'function' ? ctrl() : ctrl) : 0; } });
  return () => { for (const [k, d] of saved) { if (d) Object.defineProperty(HTMLElement.prototype, k, d); else delete HTMLElement.prototype[k]; } };
}
const shellChartH = (view) => Math.max(240, Math.min(560, view - 44 - 72));
/** Scrolls the Chart view to `top`; the strip's lower edge sits at `stripBottom` against the view's top at 100. */
const scrollView = async (top, stripBottom) => {
  const view = $('[data-shell-scroll="chart"]');
  Object.defineProperty(view, 'scrollTop', { configurable: true, writable: true, value: top });
  view.getBoundingClientRect = () => ({ top: 100, bottom: 762, left: 0, right: 390, width: 390, height: 662, x: 0, y: 100 });
  if (strip()) strip().getBoundingClientRect = () => ({ top: stripBottom - 300, bottom: stripBottom, left: 0, right: 390, width: 390, height: 300, x: 0, y: stripBottom - 300 });
  await act(async () => { view.dispatchEvent(new Event('scroll')); });
  await flush();
};

describe('the harness (premise): a phone, the read on — the strip under the chart, no rules column', () => {
  it('a browse mount at 390 px: the read asked once; the strip with its tabs; no column, no band', async () => {
    await browse();
    expect($('[data-shell-view]').dataset.shellView).toBe('chart');
    expect(net.calls.filter((c) => c[0] === 'fetchWithAuth' && c[1].startsWith('/api/research/setup-read'))).toHaveLength(1);
    expect(strip()).toBeTruthy();
    expect(strip().getAttribute('aria-label')).toBe('The rules, one card at a time');
    expect($('[data-strip-tabs]').getAttribute('role')).toBe('tablist');
    expect($('[data-chart-read-column]')).toBeNull();
    expect($('[data-chart-read]')).toBeNull();
    expect([at(), shown()]).toEqual([0, 'read']);
  });
  it('the battle mount at 390 px: 1D · 1W · Battle, the strip under the chart', async () => {
    await open();
    await toChart();
    expect($$('[data-chart-pill]').map((b) => b.dataset.chartPill)).toEqual(['1D', '1W', 'battle']);
    expect(strip()).toBeTruthy();
  });
});

describe('ST-1 / CL-1: the plot is one height, set by the view; the strip takes the room the view leaves', () => {
  // NR-1 (build prompt of 5 Dec 2026): the strip is no longer stretched — it is as tall as its tallest card, and the plot
  // takes the rest of the view (AssetResearchModal.chartRoom.jsdom.test.jsx, with a laid-out strip). Here jsdom lays
  // nothing out (every box 0 px): the room cannot be measured, so the plot is PHONE_PLOT_H at every view height.
  it('on the read\'s path, nothing laid out, a phone\'s plot is 240 px at every view height; the first block is the view\'s height; the strip never stretched (NR-1)', async () => {
    for (const view of [520, 662, 780]) {
      const undo = layout({ view });
      try {
        await browse();
        expect(plotHeight(), `${view}`).toBe(PHONE_PLOT_H);
        expect(PHONE_PLOT_H).toBe(240);
        const first = $('[data-chart-read-first]');
        expect([first.style.minHeight, first.style.display, first.style.flexDirection], `${view}`).toEqual([`${view}px`, 'flex', 'column']);
        expect($('[data-chart-read-plot]').style.flexShrink).toBe('0');
        expect(strip().style.flex).toBe(''); // NR-1: as tall as its tallest card, never stretched
        expect($('[data-strip-track]').style.flex).toBe('');
        // the order of the first screen: the plot (its control row and top line inside), then the strip's tabs, then its card
        expect([...first.children].map((c) => (c.hasAttribute('data-chart-read-plot') ? 'plot' : c.hasAttribute('data-chart-read-strip') ? 'strip' : c.tagName))).toEqual(['plot', 'strip']);
        expect([...strip().children].map((c) => (c.hasAttribute('data-strip-tabs') ? 'tabs' : c.hasAttribute('data-strip-track') ? 'card' : c.tagName))).toEqual(['tabs', 'card']);
      } finally { undo(); remount(); for (const k of Object.keys(rec)) rec[k].length = 0; }
    }
  });
  it('unmeasured (no layout): no minimum height — the page simply flows', async () => {
    await browse();
    expect($('[data-chart-read-first]').getAttribute('style')).toBeNull();
    expect(plotHeight()).toBe(PHONE_PLOT_H);
  });
  it('no scroll changes the chart: no rebuild, no new height, no call on its time scale, the volume kept — down the page and back', async () => {
    const undo = layout({ view: 662 });
    try {
      await browse();
      const before = chartState();
      expect(volumeOn()).toBe(true);
      for (const [top, stripBottom] of [[40, 700], [200, 460], [420, 90], [900, -400], [120, 420], [0, 760]]) {
        await scrollView(top, stripBottom);
        expect(chartState(), `scrollTop ${top}`).toBe(before);
      }
      expect($('[data-shell-scroll="chart"]').style.overflowAnchor).toBe(''); // nothing changes height on a scroll: no anchoring to undo
    } finally { undo(); }
  });
  it('before admission is known (\'allowlist\', the read loading) a phone keeps today\'s height; the read lands: one change to 240, once', async () => {
    FLAG.read = 'allowlist';
    let release;
    const gate = new Promise((r) => { release = r; });
    net.read = () => gate.then(() => answer(200, RB.VALID_PULLBACK)());
    const undo = layout({ view: 662 });
    try {
      await browse();
      expect(plotHeight()).toBe(shellChartH(662));
      expect(strip()).toBeNull();
      const built = rec.charts.length;
      await act(async () => { release(); });
      await flush();
      expect(plotHeight()).toBe(PHONE_PLOT_H);
      expect(rec.charts.length).toBe(built + 1); // one rebuild at admission — not on any scroll
      expect(strip()).toBeTruthy();
    } finally { undo(); }
  });
  it('a player the read does not admit (\'allowlist\', a 404) keeps today\'s height and today\'s layout throughout', async () => {
    FLAG.read = 'allowlist';
    net.read = answer(404, { error: 'chart_read_unavailable' });
    const undo = layout({ view: 662 });
    try {
      await browse();
      expect(plotHeight()).toBe(shellChartH(662));
      expect([strip(), $('[data-chart-read]'), $('[data-chart-read-first]').getAttribute('style')]).toEqual([null, null, null]);
      expect(rec.technical.at(-1).tapTargets).toBeUndefined();
    } finally { undo(); }
  });
  it('review RS3-4: under \'allowlist\' a 5xx proves nothing (a gateway or a crash answers before the route\'s admission check) — today\'s height, targets and chips', async () => {
    FLAG.read = 'allowlist';
    net.read = answer(504, { error: 'gateway' });
    const undo = layout({ view: 662 });
    try {
      await browse();
      expect(plotHeight()).toBe(shellChartH(662));
      expect(rec.technical.at(-1).tapTargets).toBeUndefined();
      expect(strip()).toBeNull();
      // the failed line and Try again stay, as on main; Try again answered with a read admits: one rebuild, to 240
      expect($('[data-chart-read]')?.dataset.chartRead).toBe('failed');
      net.read = answer(200, RB.VALID_PULLBACK);
      const built = rec.charts.length;
      await click($('[data-chart-read-retry]'));
      expect(plotHeight()).toBe(PHONE_PLOT_H);
      expect(rec.charts.length).toBe(built + 1);
      expect(strip()).toBeTruthy();
      remount();
      net.read = answer(502, { error: 'gateway' });
      await open();
      await toChart();
      expect($('[data-shell-record-days]')).toBeTruthy(); // the chips as today
      expect(chartPill('battle').textContent).toBe('Battle'); // no count folded into the pill
      // under 'on' every player is admitted: a 5xx is an admitted player's failed read (its one line, the phone's plot)
      remount();
      FLAG.read = 'on';
      net.read = answer(500, { error: 'down' });
      await browse();
      expect(plotHeight()).toBe(PHONE_PLOT_H);
    } finally { undo(); }
  });
  it('review RS3-6: once a read has admitted the player it is kept for the modal\'s life — a later 429, a network failure or another stock\'s answer moves nothing', async () => {
    FLAG.read = 'allowlist';
    const undo = layout({ view: 662 });
    try {
      await browse();
      expect(plotHeight()).toBe(PHONE_PLOT_H);
      const built = rec.charts.length;
      net.read = answer(429, { error: 'slow_down' });
      await browse({ symbol: 'MSFT', name: 'Microsoft' });
      expect(plotHeight()).toBe(PHONE_PLOT_H);
      expect(rec.technical.at(-1).tapTargets).toBe(true);
      net.read = () => { throw new TypeError('Failed to fetch'); };
      await browse({ symbol: 'NVDA', name: 'Nvidia' });
      expect(plotHeight()).toBe(PHONE_PLOT_H);
      net.read = answer(400, { error: 'not_ranked' }); // a stock the read does not cover: the plot keeps its height (a reading)
      await browse({ symbol: 'ZZZZ', name: 'Unranked' });
      expect(plotHeight()).toBe(PHONE_PLOT_H);
      expect(rec.charts.filter((c, i) => i >= built).every((c) => c.opts.height === PHONE_PLOT_H)).toBe(true);
    } finally { undo(); }
  });
});

describe('ST-5 / ST-6: an edge or a swipe moves one card; a tab jumps to its group', () => {
  it('the edges: none left of the first card, none right of the last; each names the card it moves to and is 44 px at least', async () => {
    await browse();
    const s = stripOf(RB.VALID_PULLBACK, readLineOf(RB.VALID_PULLBACK, CTX));
    expect(edge('prev')).toBeNull();
    expect(edge('next').getAttribute('aria-label')).toBe('Next: Close above the 20-day');
    expect(edge('next').querySelector('[data-strip-edge-tag]').textContent).toBe('1');
    expect([edge('next').style.flex, edge('next').style.minHeight]).toEqual(['0 0 44px', '44px']);
    await click(edge('next'));
    expect([at(), shown()]).toEqual([1, 'closeAboveFast']);
    expect(edge('prev').getAttribute('aria-label')).toBe('Previous: The read');
    expect(edge('prev').querySelector('[data-strip-edge-tag]').textContent).toBe('Read');
    await goTo(s.cards.at(-1).key);
    expect(at()).toBe(s.cards.length - 1);
    expect(edge('next')).toBeNull();
    expect(edge('prev')).toBeTruthy();
  });
  it('review RS2-4 / RS2-5: a missing edge keeps its 44 px, so the card\'s cell is one width on every card; an edge\'s chevron and number sit at its top', async () => {
    await browse();
    const s = stripOf(RB.VALID_PULLBACK, readLineOf(RB.VALID_PULLBACK, CTX));
    const slots = () => [...$('[data-strip-track]').children].map((c) => (c.hasAttribute('data-strip-cards') ? 'cell' : c.style.flex));
    expect(slots()).toEqual(['0 0 44px', 'cell', '0 0 44px']);
    // a short phone's fold cuts the card's lower half (320 × 640, the battle's 1D card): the edge's words are at its top
    expect([edge('next').firstElementChild.style.justifyContent, edge('next').firstElementChild.style.paddingTop]).toEqual(['flex-start', '10px']);
    await click(edge('next'));
    expect(slots()).toEqual(['0 0 44px', 'cell', '0 0 44px']);
    await goTo(s.cards.at(-1).key);
    expect(slots()).toEqual(['0 0 44px', 'cell', '0 0 44px']);
    expect(edge('prev').firstElementChild.style.justifyContent).toBe('flex-start');
  });
  it('review RS2-7: stepping onto the last (or the first) card with its edge focused hands the focus to the edge that stays', async () => {
    await browse();
    const s = stripOf(RB.VALID_PULLBACK, readLineOf(RB.VALID_PULLBACK, CTX));
    await goTo(s.cards.at(-2).key);
    edge('next').focus();
    await click(edge('next'));
    expect(at()).toBe(s.cards.length - 1);
    expect(document.activeElement).toBe(edge('prev'));
    for (let i = s.cards.length - 1; i > 1; i--) await click(edge('prev'));
    expect(at()).toBe(1);
    edge('prev').focus();
    await click(edge('prev'));
    expect(at()).toBe(0);
    expect(document.activeElement).toBe(edge('next'));
    // a tap with nothing focused moves no focus
    edge('next').blur();
    await click(edge('next'));
    expect(document.activeElement).toBe(document.body);
  });
  it('a swipe: left moves on, right moves back; too short, mostly vertical, or past either end moves nothing; the cards pan only vertically', async () => {
    await browse();
    expect($('[data-strip-cards]').style.touchAction).toBe('pan-y');
    await swipe(60);
    expect(at()).toBe(0); // the first card: nothing to its left
    await swipe(-60);
    expect(at()).toBe(1);
    await swipe(-30);
    expect(at()).toBe(1); // under 40 px: not a swipe
    await swipe(-50, 80);
    expect(at()).toBe(1); // taller than wide: the page's scroll, not a swipe
    await swipe(-120, 20);
    expect(at()).toBe(2);
    await swipe(70);
    expect(at()).toBe(1);
  });
  it('ST-6: a swipe on the strip never reaches the chart, and a drag on the chart never moves the strip', async () => {
    await browse();
    const before = chartState();
    await swipe(-80);
    await swipe(-80);
    await swipe(80);
    expect(at()).toBe(1);
    expect(chartState()).toBe(before); // no rebuild, no range moved: only the lights change (ST-7)
    const plot = $('[data-chart-read-plot]');
    expect(plot.contains($('[data-strip-cards]'))).toBe(false);
    expect(strip().contains(plot)).toBe(false);
    const target = plot.querySelector('div div') ?? plot;
    await act(async () => { pointer(target, 'pointerdown', 300, 120); pointer(target, 'pointerup', 120, 125); });
    await flush();
    expect(at()).toBe(1);
  });
  it('ST-4: the tabs and their counts; a tap jumps to the group\'s first card and marks its tab; each tab is a 44 × 44 target', async () => {
    await browse();
    expect($$('[data-strip-tab]').map((t) => t.textContent)).toEqual(['Read', 'Uptrend3 of 3', 'Pullback2 of 2', 'Stretch1 of 1', 'Breakout0 of 2']);
    expect($$('[data-strip-tab-dim]')).toEqual([]); // only "not read" dims (ST-3)
    expect(selectedTabs()).toEqual(['read']);
    await click(tab('breakout'));
    expect(shown()).toBe('breakoutClose');
    expect(selectedTabs()).toEqual(['breakout']);
    await click(tab('pullback_resume'));
    expect(shown()).toBe('touch');
    await click(edge('next'));
    expect([shown(), selectedTabs()]).toEqual(['pullbackClose', ['pullback_resume']]); // the second card of the group keeps its tab
    await click(tab('read'));
    expect(shown()).toBe('read');
    for (const t of $$('[data-strip-tab]')) expect([t.style.minWidth, t.style.minHeight, t.getAttribute('role')], t.dataset.stripTab).toEqual(['44px', '44px', 'tab']);
  });
  it('one card at a time: the others are hidden, inert and out of the accessibility tree, in the one cell (the strip never changes height with the card)', async () => {
    await browse();
    const cards = $$('[data-strip-card]');
    expect(cards.length).toBe(9);
    for (const c of cards) {
      expect(c.style.gridArea).toBe('1 / 1');
      if (c.hasAttribute('data-strip-shown')) expect(c.style.visibility).toBe('visible');
      else expect([c.style.visibility, c.getAttribute('aria-hidden'), c.hasAttribute('inert')]).toEqual(['hidden', 'true', true]);
    }
  });
  it('reduced motion: the card changes without sliding; otherwise each step slides', async () => {
    await browse();
    await click(edge('next'));
    await swipe(-60);
    expect(at()).toBe(2);
    expect(MOTION.slides).toBe(2);
    remount();
    MOTION.reduced = true; MOTION.slides = 0;
    await browse();
    await click(edge('next'));
    await swipe(-60);
    await click(tab('breakout'));
    expect(shown()).toBe('breakoutClose');
    expect(MOTION.slides).toBe(0);
  });
});

describe('ST-7: each card lights its own marks; the Rule chip', () => {
  it('valid · Pullback, card by card: what is lit — every mark that exists drawn while the Rule chip is on', async () => {
    await browse();
    const want = { read: [1, 4], closeAboveFast: [1], fastAboveSlow: [1, 2], slowRising: [2, 3], touch: [1, 4], pullbackClose: [1], extension: [7], breakoutClose: [5], volumeFloor: [] };
    for (const [key, lit] of Object.entries(want)) {
      if (shown() !== key) await click(edge('next'));
      expect(shown()).toBe(key);
      expect(litNow(), key).toEqual(lit);
      expect(drawn(), key).toEqual([1, 2, 3, 4, 5, 6, 7]);
    }
  });
  it('the Rule chip off: only the shown card\'s marks are drawn (lit); a card with none draws nothing; on again, every mark', async () => {
    await browse();
    await click($('[data-rule-pill]'));
    expect($('[data-rule-pill]').getAttribute('aria-pressed')).toBe('false');
    expect([drawn(), litNow()]).toEqual([[1, 4], [1, 4]]);
    await goTo('extension');
    expect([drawn(), litNow()]).toEqual([[7], [7]]);
    await goTo('volumeFloor');
    expect(drawn()).toEqual([]);
    await click($('[data-rule-pill]'));
    expect([drawn(), litNow()]).toEqual([[1, 2, 3, 4, 5, 6, 7], []]);
  });
  it.each([['VALID_BREAKOUT', [5]], ['EXTENDED', [1, 7]], ['NO_SETUP', [1, 5]], ['REGIME_B', [1, 2, 3]]])('%s: the read card lights %j', async (k, lit) => {
    net.read = answer(200, RB[k]);
    await browse();
    expect(shown()).toBe('read');
    expect(litNow()).toEqual(lit);
  });
});

describe('ST-8: the strip keeps its place', () => {
  it('across 1D / 1W and Chart → Analysis → Chart; another stock returns it to the read card', async () => {
    await browse();
    await goTo('touch');
    await click(chartBtn('1W'));
    expect(shown()).toBe('touch');
    await click(chartBtn('1D'));
    expect(shown()).toBe('touch');
    await click(shellPill('analysis'));
    await toChart();
    expect(shown()).toBe('touch');
    expect(litNow()).toEqual([1, 4]); // its marks lit again on the way back
    await browse({ symbol: 'MSFT', name: 'Microsoft' });
    await toChart();
    expect(shown()).toBe('read');
    await browse();
    await toChart();
    expect(shown()).toBe('read');
  });
  it('1W with SMA on: marks 1 – 3 are not drawn, and a card that cites them says where they are; a card without them says nothing', async () => {
    await browse();
    await click(chartBtn('1W'));
    await click(chartBtn('SMA'));
    expect(drawn().some((n) => n <= 3)).toBe(false);
    expect($('[data-strip-shown] [data-strip-weekly-note]').textContent).toBe('On 1W the drawn averages are weekly; marks 1 to 3 are on 1D.'); // the read card lights 1 and 4
    await goTo('extension');
    expect($('[data-strip-shown] [data-strip-weekly-note]')).toBeNull(); // mark 7 only
    await click(chartBtn('SMA'));
    await goTo('extension');
    expect(drawn()).toEqual(expect.arrayContaining([1, 2, 3]));
    expect($$('[data-strip-card] [data-strip-weekly-note]')).toEqual([]);
    // NR-1: the note's copies size the cards' cell, hidden and inert, never a card of the strip
    expect($$('[data-strip-weekly-note]').every((n) => n.closest('[data-strip-sizer]')?.getAttribute('aria-hidden') === 'true')).toBe(true);
  });
});

describe('ST-3 on a phone: not in an uptrend', () => {
  it('REGIME_B: the read, the uptrend\'s three rules, then "Entry patterns · not read"; the pattern tabs dimmed, each opening that card; never a failure glyph on it', async () => {
    net.read = answer(200, RB.REGIME_B);
    await browse();
    expect($$('[data-strip-card]').map((c) => c.dataset.stripCard)).toEqual(['read', 'closeAboveFast', 'fastAboveSlow', 'slowRising', 'notRead']);
    expect($$('[data-strip-tab]').map((t) => t.textContent)).toEqual(['Read', 'Uptrend2 of 3', 'Pullbacknot read', 'Stretchnot read', 'Breakoutnot read']);
    expect($$('[data-strip-tab-dim]').map((t) => t.dataset.stripTab)).toEqual(['pullback_resume', 'stretch', 'breakout']);
    for (const k of ['pullback_resume', 'stretch', 'breakout']) {
      await click(tab('read'));
      await click(tab(k));
      expect(shown(), k).toBe('notRead');
      expect(selectedTabs(), k).toEqual([k]); // review RS1-6: the tab just tapped is the one marked
    }
    // arriving by an edge or a swipe marks the first pattern tab (strip.js tabOfCard); a tap on the read tab and back
    await click(tab('read'));
    await goTo('notRead');
    expect(selectedTabs()).toEqual(['pullback_resume']);
    await click(tab('breakout'));
    expect(selectedTabs()).toEqual(['breakout']);
    await click(edge('prev'));
    await click(edge('next'));
    expect(selectedTabs()).toEqual(['pullback_resume']);
    const card = $('[data-strip-shown] [data-strip-card-kind="notRead"]');
    expect(card.textContent).toBe('Entry patterns · not read' + 'Entry patterns are read only in an uptrend. Not read is not a fail.');
    expect(card.querySelector('[role="img"], [data-check-result]')).toBeNull();
    expect(litNow()).toEqual([]);
    expect(edge('next')).toBeNull();
  });
  it('a failed rule card shows its "Not met" line in place of its definition', async () => {
    net.read = answer(200, RB.REGIME_B);
    await browse();
    await goTo('fastAboveSlow');
    expect($('[data-strip-shown] [data-strip-not-met]').textContent).toBe('Not met: the 20-day is below the 50-day. It is met by the 20-day above it.');
    expect($('[data-strip-shown] [data-strip-card-place]').textContent).toBe('2 of 3 · The uptrend');
  });
});

describe('ST-9: the plot\'s top line', () => {
  it('at rest on 1D: "Today so far" with the header\'s price and its clauses, the marks as squares; "prices unadjusted" is not on the plot', async () => {
    await browse();
    const top = readLineOf(RB.VALID_PULLBACK, CTX).top;
    const row = $('[data-plot-top-line]');
    expect(row).toBeTruthy();
    expect(row.textContent.startsWith(`Today so far${top.price}`)).toBe(true);
    expect(top.price).toBe('$103.20');
    expect($$('[data-plot-top-line] [data-top-line-clause]').map((c) => c.dataset.topLineClause)).toEqual(top.clauses.map((c) => c.marks.join('')));
    expect($$('[data-plot-top-line] [data-mark-number]').map((m) => Number(m.dataset.markNumber))).toEqual(top.clauses.flatMap((c) => c.marks));
    expect($('[data-chart-read-plot]').textContent).not.toContain('unadjusted'); // R7-3: off the plot (the read card's eyebrow and the page's footer say it)
    // NR-2 (build prompt of 5 Dec 2026): the read card's one header line says the basis and the record's close
    expect($('[data-strip-card-kind="read"] [data-chart-read-header]').textContent).toMatch(/^Daily · unadjusted · [A-Z][a-z]{2} [A-Z][a-z]{2} \d{1,2} close$/);
    expect($('[data-basis-note]')).toBeNull();
  });
  // The O / H / L / C row (OHLCDisplay's, never its unseen ghost): its first field's label is O.
  const ohlcRow = () => $$('[data-chart-read-plot] div').find((d) => !d.hasAttribute('data-ohlc-ghost') && d.firstElementChild?.firstElementChild?.textContent === 'O');
  it('none where today so far has none: before the open; on the Battle chart; for a quiet state — on 1W with SMA on, the O/H/L/C row (FA-3)', async () => {
    vi.setSystemTime(new Date('2026-10-14T12:00:00.000Z')); // Wed 8:00 AM ET
    await browse();
    expect($('[data-plot-top-line]')).toBeNull();
    remount();
    vi.setSystemTime(new Date(SHEET_NOW));
    await browse();
    await click(chartBtn('1W'));
    expect($('[data-plot-top-line]')).toBeTruthy();
    await click(chartBtn('SMA'));
    // FA-3 (build prompt of 4 Dec 2026, founder Q-4; was review RS1-8): on 1W with SMA on the top line is the O/H/L/C row —
    // the marks today so far would name (1 – 3) are not drawn there (FX-4)
    expect($('[data-plot-top-line]')).toBeNull();
    expect(ohlcRow()).toBeTruthy();
    await click(chartBtn('SMA'));
    expect($('[data-plot-top-line]')?.textContent.startsWith('Today so far')).toBe(true);
    remount();
    await open();
    await toChart();
    expect($('[data-plot-top-line]')).toBeTruthy();
    await click(chartPill('battle'));
    expect($('[data-plot-top-line]')).toBeNull();
    remount();
    net.read = answer(200, RB.UNKNOWN_V);
    await browse();
    expect($('[data-plot-top-line]')).toBeNull();
  });
});

describe('ST-10: the back bar', () => {
  it('hidden while the strip is in view; once the plot and the strip are scrolled out, one button — "Back to the chart" and the lead\'s first clause; a tap scrolls to the top', async () => {
    const undo = layout({ view: 662 });
    try {
      await browse();
      const view = $('[data-shell-scroll="chart"]');
      view.scrollTo = vi.fn();
      await scrollView(200, 400);
      expect($('[data-chart-read-back]')).toBeNull();
      const before = chartState();
      await scrollView(700, 60);
      const bar = $('[data-chart-read-back]');
      expect(bar.tagName).toBe('BUTTON');
      expect(bar.textContent).toBe(`Back to the chart${backLineOf(readLineOf(RB.VALID_PULLBACK, CTX))}`);
      expect($('[data-chart-read-back-line]').textContent).toBe('Pullback and Resume · present'); // the lead's first clause, no closing stop
      expect(bar.textContent).not.toMatch(/\.$/);
      expect(chartState()).toBe(before); // the bar is not a chart: nothing rebuilt
      await click(bar);
      expect(view.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
      expect($('[data-chart-read-back]')).toBeNull();
      await scrollView(800, 40); // the player scrolls on, down
      expect($('[data-chart-read-back]')).toBeTruthy();
      await scrollView(0, 760);
      expect($('[data-chart-read-back]')).toBeNull();
    } finally { undo(); }
  });
  it('review RS2-1: the smooth scroll back never brings the bar up again on its way to the top', async () => {
    const undo = layout({ view: 662 });
    try {
      await browse();
      const view = $('[data-shell-scroll="chart"]');
      view.scrollTo = vi.fn();
      await scrollView(900, 40);
      await click($('[data-chart-read-back]'));
      // the smooth scroll's own events, the strip still out of view
      for (const [top, bottom] of [[700, 60], [450, 80], [200, 90]]) {
        await scrollView(top, bottom);
        expect($('[data-chart-read-back]'), `scrollTop ${top}`).toBeNull();
      }
      await scrollView(0, 760);
      expect($('[data-chart-read-back]')).toBeNull();
      await scrollView(700, 60); // down again from the top: the bar comes back
      expect($('[data-chart-read-back]')).toBeTruthy();
    } finally { undo(); }
  });
  it('review RS1-1 / RS2-1: Chart → Analysis → Chart with the bar up — the Chart view comes back at its top, the bar gone', async () => {
    const undo = layout({ view: 662 });
    try {
      await browse();
      await scrollView(900, 40);
      expect($('[data-chart-read-back]')).toBeTruthy();
      await click(shellPill('analysis'));
      await click(shellPill('chart'));
      expect($('[data-shell-scroll="chart"]').scrollTop).toBe(0);
      expect($('[data-chart-read-back]')).toBeNull();
    } finally { undo(); }
  });
  it('reduced motion: the tap jumps (no smooth scroll)', async () => {
    MOTION.reduced = true;
    const undo = layout({ view: 662 });
    try {
      await browse();
      const view = $('[data-shell-scroll="chart"]');
      view.scrollTo = vi.fn();
      await scrollView(700, 60);
      await click($('[data-chart-read-back]'));
      expect(view.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    } finally { undo(); }
  });
  it('a quiet state has no strip and so no back bar', async () => {
    net.read = answer(200, RB.SPLIT);
    const undo = layout({ view: 662 });
    try {
      await browse();
      await scrollView(700, 60);
      expect($('[data-chart-read-back]')).toBeNull();
    } finally { undo(); }
  });
});

describe('ST-11 / R7-5: in a battle', () => {
  const chipCounts = () => $$('[data-record-day]').map((b) => Number.parseInt(b.textContent, 10));
  it('on 1D and 1W the record-day chips fold into the Battle pill as their count; the read off keeps the chips and today\'s pill', async () => {
    FLAG.read = 'off';
    await open();
    await toChart();
    const counts = chipCounts();
    expect(counts.length).toBeGreaterThan(0); // premise: the measured battle has record days
    const total = counts.reduce((a, b) => a + b, 0);
    expect(chartPill('battle').textContent).toBe('Battle');
    remount();
    FLAG.read = 'on';
    await open();
    await toChart();
    expect($('[data-shell-record-days]')).toBeNull();
    expect(chartPill('battle').textContent).toBe(`Battle · ${total}`);
    await click(chartBtn('1W'));
    expect($('[data-shell-record-days]')).toBeNull();
    expect(chartPill('battle').textContent).toBe(`Battle · ${total}`);
  });
  it('a player not admitted (\'allowlist\', a 404) keeps the chips and today\'s pill', async () => {
    FLAG.read = 'allowlist';
    net.read = answer(404, { error: 'chart_read_unavailable' });
    await open();
    await toChart();
    expect(chipCounts().length).toBeGreaterThan(0);
    expect(chartPill('battle').textContent).toBe('Battle');
  });
  it('on the Battle chart: the strip stays, its cards plain text — no mark numbers, nothing lit; the edges, the swipe and the tabs still step', async () => {
    await open();
    await toChart();
    await click(chartPill('battle'));
    expect(strip()).toBeTruthy();
    await goTo('touch');
    expect($$('[data-chart-read-strip] [data-strip-card] [data-mark-number]')).toEqual([]);
    // NR-1: 1D's cards size the cell on a battle mount, hidden and inert (their mark numbers never shown)
    expect($$('[data-chart-read-strip] [data-mark-number]').every((m) => m.closest('[data-strip-sizer]')?.hasAttribute('inert'))).toBe(true);
    expect(litNow()).toEqual([]);
    expect(drawn()).toEqual([]);
    await swipe(80);
    expect(shown()).toBe('slowRising');
    await click(tab('breakout'));
    expect(shown()).toBe('breakoutClose');
    await click(chartPill('1D'));
    expect(shown()).toBe('breakoutClose'); // the place kept back on 1D, its marks lit again
    expect(litNow()).toEqual([5]);
    expect($$('[data-strip-shown] [data-mark-number]').map((m) => m.dataset.markNumber)).toEqual(['5']);
  });
});

describe('ST-12: the read\'s path only — 44 px tap targets in the control row and on the Technical headers', () => {
  it('admitted: every chart control pill is 44 px tall at least and Technical is asked for its tap targets; the read off: neither', async () => {
    await browse();
    const pills = ['1D', '1W', 'SMA', 'S/R'].map(chartBtn);
    for (const p of pills) expect(p.style.minHeight).toBe('44px');
    expect($('[data-rule-pill]').style.minHeight).toBe('44px');
    expect(rec.technical.at(-1).tapTargets).toBe(true);
    remount();
    FLAG.read = 'off';
    await browse();
    await toChart();
    for (const p of ['1D', '1W', 'SMA', 'S/R'].map(chartBtn)) expect(p.style.minHeight).toBe('');
    expect(rec.technical.at(-1).tapTargets).toBeUndefined();
  });
});

describe('ST-14: a quiet state or a failed read on a phone — its one line; no strip, no tabs; the layout closes up', () => {
  it.each([['UNKNOWN_V'], ['SPLIT'], ['ABSENT'], ['failed']])('%s', async (k) => {
    net.read = k === 'failed' ? answer(500, { error: 'down' }) : answer(200, RB[k]);
    const undo = layout({ view: 662 });
    try {
      await browse();
      expect($('[data-chart-read]').dataset.chartRead).toBe(k === 'failed' ? 'failed' : readLineOf(RB[k], CTX).state);
      expect([strip(), $('[data-strip-tabs]'), $('[data-chart-read-column]'), $('[data-chart-read-page-body]')]).toEqual([null, null, null, null]);
      expect($('[data-chart-read-first]').style.minHeight).toBe(''); // no strip to grow: nothing held open under the chart
      expect(plotHeight()).toBe(PHONE_PLOT_H); // admitted: the phone's one height (CL-1), whatever the state
    } finally { undo(); }
  });
});

describe('review RS1-4 (refuted; its nit fixed): the strip draws its own three kinds of card and nothing else', () => {
  it('a card of another kind draws nothing, and nothing it carries is called (no hook for a card this PR does not have)', async () => {
    const s = stripOf(RB.VALID_PULLBACK, readLineOf(RB.VALID_PULLBACK, CTX));
    const render = vi.fn(() => <p data-foreign-card>foreign</p>);
    const withForeign = { cards: [...s.cards, { kind: 'other', key: 'other', group: 'other', name: 'Other', tag: 'X', lit: [], render }], tabs: s.tabs };
    await act(async () => { root.render(<ChartReadStrip strip={withForeign} index={s.cards.length} onIndex={() => {}} />); });
    await flush();
    expect(strip()).toBeTruthy();
    expect(render).not.toHaveBeenCalled();
    expect($('[data-foreign-card]')).toBeNull();
  });
});

// ── FU-7 (2 Dec, kept): a placeholder stands in for the whole chart block ─────────────────────────────────────────────
// (FU-7's measure came out with the compact chart, Phase 0 point 1: the placeholder's row is one constant.)

describe('FU-7: the placeholders take the read path\'s one constant control row', () => {
  it('the first open, the read before the bars: the loading box is the plot and the read path\'s row before any measure; the chart lands at that plot', async () => {
    const undo = layout({ view: 662, ctrl: 57 });
    try {
      let release;
      net.dailyGate = new Promise((r) => { release = r; });
      await browse();
      const box = $('[data-shell-chart-state="loading"]');
      expect(box).toBeTruthy();
      expect(box.style.height).toBe(`${PHONE_PLOT_H + READ_CONTROL_ROW_H}px`);
      expect(READ_CONTROL_ROW_H).toBe(57);
      await act(async () => { release(); });
      await flush();
      expect($('[data-shell-chart-state="loading"]')).toBeNull();
      expect(plotHeight()).toBe(PHONE_PLOT_H);
    } finally { undo(); }
  });
  it('review L2-2: Battle\'s first loading box takes the read path\'s row, never 1D\'s measured (wrapped) one', async () => {
    const undo = layout({ view: 662, ctrl: 101 });
    try {
      net.intradayGate = new Promise(() => {});
      await open();
      await toChart();
      expect(plotHeight()).toBe(PHONE_PLOT_H);
      await click(chartPill('battle'));
      expect($('[data-shell-chart-state^="battle-"]').style.height).toBe(`${PHONE_PLOT_H + READ_CONTROL_ROW_H}px`); // not 240 + 101
    } finally { undo(); }
  });
  it('review RS3-2: a placeholder is the plot and ONE constant control row, never a measured one (Phase 0 point 1: "the placeholders\' measured rows" come out)', async () => {
    const undo = layout({ view: 662, ctrl: 101 }); // the control row as it would measure, wrapped
    try {
      await browse();
      expect(plotHeight()).toBe(PHONE_PLOT_H);
      net.dailyGate = new Promise(() => {}); // the next stock's bars never land
      await browse({ symbol: 'MSFT', name: 'Microsoft' });
      expect($('[data-shell-chart-state="loading"]').style.height).toBe(`${PHONE_PLOT_H + READ_CONTROL_ROW_H}px`); // not 240 + 101
    } finally { undo(); }
  });
  it('the read off: Battle\'s loading box keeps today\'s 44 px row under today\'s plot', async () => {
    FLAG.read = 'off';
    const undo = layout({ view: 662, ctrl: 91 });
    try {
      net.intradayGate = new Promise(() => {});
      await open();
      await toChart();
      const plot = plotHeight();
      expect(plot).toBe(shellChartH(662));
      await click(chartPill('battle'));
      expect($('[data-shell-chart-state^="battle-"]').style.height).toBe(`${plot + 44}px`);
    } finally { undo(); }
  });
});

// ── FU-3 (founder Q-3, kept) on a wide screen: the rules column on the Battle chart ────────────────────────────────────
describe('FU-3 / ST-11 on a wide screen: on the Battle chart, no hint and no lit rows; 1D and 1W as built', () => {
  beforeEach(() => { setWidth(1024); });
  const rows = () => $$('[data-chart-read-checks] [data-check-row]');
  const litSquares = () => $$('[data-chart-read-checks] [data-mark-number]').filter((s) => s.style.background && s.style.background !== 'transparent');
  it('on 1D the battle mount\'s column keeps the hint and the tappable rows', async () => {
    await open();
    await toChart();
    expect(strip()).toBeNull();
    expect($('[data-chart-read-hint]')).toBeTruthy();
    expect(rows().some((r) => r.tagName === 'BUTTON' && r.hasAttribute('aria-pressed'))).toBe(true);
  });
  it('on Battle the column stays with no hint; every row is plain text: no button, no focus, no pressed state', async () => {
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
    expect($$('[data-chart-read-checks] [data-mark-number]')).toEqual([]);
  });
  it('a row lit on 1D is not lit on Battle; back on 1D the rows are tappable again and nothing is lit', async () => {
    await open();
    await toChart();
    await click(rows().find((r) => r.tagName === 'BUTTON'));
    expect(litSquares().length).toBeGreaterThan(0);
    await click(chartPill('battle'));
    expect(litSquares()).toEqual([]);
    expect($$('[data-chart-read-checks] [aria-pressed="true"]')).toEqual([]);
    await click(chartPill('1D'));
    expect($('[data-chart-read-hint]')).toBeTruthy();
    expect(rows().some((r) => r.tagName === 'BUTTON')).toBe(true);
    expect(litSquares()).toEqual([]);
    expect($$('[data-chart-read-checks] [aria-pressed="true"]')).toEqual([]);
  });
});
