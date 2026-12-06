// @vitest-environment jsdom
//
// ROOM FOR THE CHART (build prompt of 5 Dec 2026, NR-1 and NR-2; spec docs/specs/CHART_READ_SPEC_V1.md): the real modal, the
// real StockChart, the real read on a phone, with a layout (jsdom has none): the view, the plot's block and the strip given
// their heights. The plot is the view less the control row and the strip (240 – 400), set once in the frame the strip first
// lays out and laid out again only for a resize or a rotation; the read's arrival builds the chart once, as before; the
// strip's sizers hold the Levels card's other sentences; the Read card's one header line, tight under 375 px. The harness is
// AssetResearchModal.ruleStrip.jsdom.test.jsx's (the network and the chart library faked and recorded; GET
// /api/research/setup-read answers bodies made by the store's own evaluator).
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.hoisted(() => { process.env.TZ = 'UTC'; });
const FLAG = vi.hoisted(() => ({ sheet: 'on', bomb: 'on', read: 'on', open: 'chart', levels: 'off' }));
const FLAGS = vi.hoisted(() => ({
  get RESEARCH_MODAL_SHEET_MODE() { return FLAG.sheet; },
  RESEARCH_MODAL_SHEET_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get RESEARCH_MODAL_BOMB_MODE() { return FLAG.bomb; },
  RESEARCH_MODAL_BOMB_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get CHART_READ_MODE() { return FLAG.read; },
  CHART_READ_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get CHART_LEVELS_MODE() { return FLAG.levels; },
  CHART_LEVELS_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get RESEARCH_MODAL_OPENING_VIEW() { return FLAG.open; },
  RESEARCH_MODAL_OPENING_VIEWS: Object.freeze(['analysis', 'chart']),
}));
vi.mock('../../config/researchModalFlags', () => FLAGS);
vi.mock('../../config/researchModalFlags.js', () => FLAGS);
vi.mock('../Research/Sheet/sheetViewer.js', async (importOriginal) => ({ ...(await importOriginal()), sheetViewerVerdict: () => true }));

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
// Namespace imports: main's source loads this file too, so each row there is red for what it checks (never an import).
import * as LC from '../Research/ChartRead/levelsCard.js';
import * as CRC from '../Research/ChartRead/ChartReadCards.jsx';
import { setupLevelsOf } from '../Research/ChartRead/setupLevels.js';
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
  FLAG.sheet = 'on'; FLAG.bomb = 'on'; FLAG.read = 'on'; FLAG.open = 'chart'; FLAG.levels = 'off'; setHeight(844);
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); setWidth(1024); setHeight(768); });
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

// ── what the chart was handed, and what it draws ──────────────────────────────────────────────────────────────────────
const plotHeight = () => rec.charts.at(-1)?.opts?.height ?? null;

// ── the strip ────────────────────────────────────────────────────────────────────────────────────────────────────────
const strip = () => $('[data-chart-read-strip]');
const edge = (d) => $(`[data-strip-edge="${d}"]`);
const tab = (k) => $(`[data-strip-tab="${k}"]`);
const pointer = (el, type, x, y) => { const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }); el.dispatchEvent(e); };
const swipe = async (dx, dy = 0, el = $('[data-strip-cards]')) => {
  await act(async () => { pointer(el, 'pointerdown', 200, 300); pointer(el, 'pointerup', 200 + dx, 300 + dy); });
  await flush();
};

// ── a layout: jsdom has none ─────────────────────────────────────────────────────────────────────────────────────────
// The view's height (the shell's body, [data-shell-view]); the plot's block ([data-chart-read-plot]) as the browser lays it
// out — a placeholder's own height, else the chart's plot box and its control row (`row`: one row of 44 px targets is 57,
// a battle mount's wrapped 1D row 101); the strip ([data-chart-read-strip]) as tall as its tallest card (`strip`).
const L = { view: 650, strip: 300, row: 57 };
function layout(o = {}) {
  Object.assign(L, { view: 650, strip: 300, row: 57 }, o);
  const savedClient = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
  const savedRect = Element.prototype.getBoundingClientRect;
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return this.hasAttribute('data-shell-view') ? L.view : 0; } });
  const box = (h) => ({ top: 0, bottom: h, left: 0, right: 390, width: 390, height: h, x: 0, y: 0 });
  Element.prototype.getBoundingClientRect = function rect() {
    if (this.hasAttribute('data-chart-read-plot')) {
      const ph = this.querySelector('[data-shell-chart-state]');
      if (ph) return box(parseFloat(ph.style.height));
      const plot = [...this.querySelectorAll('div')].find((d) => d.style.position === 'relative' && d.style.height.endsWith('px'));
      return box(plot ? parseFloat(plot.style.height) + L.row : 0);
    }
    if (this.hasAttribute('data-chart-read-strip')) return box(L.strip);
    return savedRect.call(this);
  };
  return () => {
    if (savedClient) Object.defineProperty(HTMLElement.prototype, 'clientHeight', savedClient); else delete HTMLElement.prototype.clientHeight;
    Element.prototype.getBoundingClientRect = savedRect;
  };
}
const setHeight = (h) => Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: h });
const resize = async ({ width = window.innerWidth, height = window.innerHeight, view }) => {
  setWidth(width); setHeight(height); L.view = view;
  await act(async () => { window.dispatchEvent(new Event('resize')); });
  await flush();
};
const room = (view, row, strip) => Math.min(400, Math.max(240, Math.floor(view - row - strip)));
/** Every chart built since `from`, and every height handed to a built chart, is `h`. */
const onlyHeight = (from, h) => rec.charts.slice(from).every((c) => c.opts.height === h) && rec.range.every((r) => !Array.isArray(r) || r[0] !== 'height' || r[1] === h);

describe('NR-1: the plot takes the room the strip leaves on a phone', () => {
  it.each([
    ['390×844', 650, 293], ['402×874', 680, 323], ['430×932', 738, 381], ['390×664', 470, 240],
  ])('%s: the plot is the view less the control row and the strip — 240 at least, 400 at most', async (_size, view, want) => {
    const undo = layout({ view, strip: 300 });
    try {
      await browse();
      expect(room(view, 57, 300)).toBe(want);
      expect(plotHeight()).toBe(want);
      expect(onlyHeight(rec.charts.length - 1, want)).toBe(true);
      // the strip is never stretched to the view (it is as tall as its tallest card)
      expect([strip().style.flex, $('[data-strip-track]').style.flex]).toEqual(['', '']);
    } finally { undo(); }
  });
  it('a tall strip: the room is short — PHONE_PLOT_H, and the page scrolls; a short one: the cap', async () => {
    let undo = layout({ view: 650, strip: 420 });
    try { await browse(); expect(plotHeight()).toBe(PHONE_PLOT_H); } finally { undo(); }
    remount();
    undo = layout({ view: 900, strip: 200 });
    try { await browse(); expect(plotHeight()).toBe(400); } finally { undo(); }
  });
  it('set once: no swipe, edge, tab, card, timeframe, pill, Rule chip or view switch lays the plot out again — even where the strip would measure otherwise', async () => {
    const undo = layout({ view: 650, strip: 300 });
    try {
      await browse();
      const from = rec.charts.length - 1;
      expect(plotHeight()).toBe(293);
      L.strip = 340; // were the room measured again, the plot would be 253
      await swipe(-120);
      await click(edge('next'));
      await click(tab($$('[data-strip-tab]').at(-1).dataset.stripTab));
      await click(chartPill('1W') ?? chartBtn('1W'));
      await click(chartPill('1D') ?? chartBtn('1D'));
      await click(chartBtn('SMA'));
      await click($('[data-rule-pill]'));
      await click(shellPill('analysis'));
      await click(shellPill('chart'));
      expect(plotHeight()).toBe(293);
      expect(onlyHeight(from, 293)).toBe(true);
    } finally { undo(); }
  });
  it('a resize or a rotation lays it out again, once, for the new view', async () => {
    const undo = layout({ view: 650, strip: 300 });
    try {
      await browse();
      expect(plotHeight()).toBe(293);
      await resize({ height: 874, view: 700 });
      expect(plotHeight()).toBe(room(700, 57, 300));
      await resize({ width: 430, height: 932, view: 738 });
      expect(plotHeight()).toBe(room(738, 57, 300));
    } finally { undo(); }
  });
  it('a rotation while the Analysis view shows: laid out for the new view on the way back to the Chart view (never the 240 of a view with nothing laid out)', async () => {
    const undo = layout({ view: 650, strip: 300 });
    try {
      await browse();
      await click(shellPill('analysis'));
      await resize({ height: 900, view: 700 });
      await click(shellPill('chart'));
      expect(plotHeight()).toBe(room(700, 57, 300));
    } finally { undo(); }
  });
  it('the read\'s arrival: the chart built once more, at its room, as before (the measuring commit builds nothing)', async () => {
    let release;
    const gate = new Promise((r) => { release = r; });
    net.read = () => gate.then(() => answer(200, RB.VALID_PULLBACK)());
    const undo = layout({ view: 650, strip: 300 });
    try {
      await browse();
      expect(strip()).toBeNull();
      const built = rec.charts.length;
      await act(async () => { release(); });
      await flush();
      expect(strip()).toBeTruthy();
      expect(rec.charts.length).toBe(built + 1);
      expect(plotHeight()).toBe(293);
      expect(rec.range.filter((r) => Array.isArray(r) && r[0] === 'height')).toEqual([]);
    } finally { undo(); }
  });
  it('a battle mount: 1D\'s wrapped row measured once; Battle\'s loading box, its chart, 1D and 1W after it — the plot one height throughout, the box the read path\'s one row (RS3-2)', async () => {
    let release;
    net.intradayGate = new Promise((r) => { release = r; });
    const undo = layout({ view: 650, strip: 280, row: 101 });
    try {
      await open();
      await toChart();
      const P = room(650, 101, 280);
      expect(plotHeight()).toBe(P);
      const from = rec.charts.length - 1;
      await click(chartPill('battle'));
      const box = $('[data-shell-chart-state^="battle-"]');
      expect(box.style.height).toBe(`${P + READ_CONTROL_ROW_H}px`);
      L.row = 57; // were the Battle chart's row one row (it keeps the Rule chip's place: review RT1-1), the plot still stays
      await act(async () => { release(); });
      await flush();
      expect($('[data-shell-chart-state^="battle-"]')).toBeNull();
      expect(plotHeight()).toBe(P);
      L.row = 101;
      await click(chartPill('1D'));
      await click(chartPill('1W'));
      expect(plotHeight()).toBe(P);
      expect(onlyHeight(from, P)).toBe(true);
    } finally { undo(); }
  });
  it('RT1-1 (review): a battle mount\'s Battle chart keeps the Rule chip\'s place in its bar — hidden, inert, the chip\'s own label and target — so its rows are 1D\'s and the room the plot took holds', async () => {
    const undo = layout({ view: 650, strip: 280, row: 101 });
    try {
      await open();
      await toChart();
      const chip = $('[data-rule-pill]');
      expect(chip).toBeTruthy();
      expect($('[data-rule-slot]')).toBeNull();
      await click(chartPill('battle'));
      expect($('[data-shell-chart-state^="battle-"]')).toBeNull();
      expect($('[data-rule-pill]')).toBeNull();
      const slot = $('[data-rule-slot]');
      expect(slot).toBeTruthy();
      expect([slot.tagName, slot.getAttribute('aria-hidden'), slot.style.visibility, slot.textContent]).toEqual(['SPAN', 'true', 'hidden', chip.textContent]);
      expect([slot.style.minWidth, slot.style.minHeight, slot.firstChild.style.padding, slot.firstChild.style.fontSize]).toEqual([chip.style.minWidth, chip.style.minHeight, chip.firstChild.style.padding, chip.firstChild.style.fontSize]);
      expect(slot.parentElement.lastElementChild).toBe(slot); // the chip's own place, last in its group
      expect(slot.querySelector('button, [tabindex]')).toBeNull();
      await click(chartPill('1D'));
      expect($('[data-rule-pill]')).toBeTruthy();
      expect($('[data-rule-slot]')).toBeNull();
    } finally { undo(); }
  });
  it('RT1-1 (review): a browse mount (its chip drawn), a wide screen and a quiet read keep no slot (no room to hold)', async () => {
    await browse();
    expect($('[data-rule-pill]')).toBeTruthy();
    expect($('[data-rule-slot]')).toBeNull();
    remount();
    setWidth(1024);
    await open();
    await toChart();
    await click(chartPill('battle'));
    expect($('[data-rule-slot]')).toBeNull();
    remount();
    setWidth(390);
    net.read = answer(200, RB.ABSENT);
    await open();
    await toChart();
    expect(strip()).toBeNull();
    await click(chartPill('battle'));
    expect($('[data-rule-slot]')).toBeNull();
  });
  it('RT1-1 (review): the read before the bars — the room taken over the loading box is taken again, once, when the chart\'s own bar lays out: the block one height (the strip never moves), the chart built once, at its plot', async () => {
    let release;
    net.dailyGate = new Promise((r) => { release = r; });
    const undo = layout({ view: 650, strip: 280, row: 101 });
    try {
      await open();
      await toChart();
      const box = $('[data-shell-chart-state="loading"]');
      expect(box).toBeTruthy();
      const P0 = room(650, READ_CONTROL_ROW_H, 280);
      expect(box.style.height).toBe(`${P0 + READ_CONTROL_ROW_H}px`);
      const from = rec.charts.length;
      await act(async () => { release(); });
      await flush();
      expect($('[data-shell-chart-state="loading"]')).toBeNull();
      const P = room(650, 101, 280);
      expect([P0, P]).toEqual([313, 269]);
      expect(plotHeight()).toBe(P);
      expect(P + 101).toBe(P0 + READ_CONTROL_ROW_H);
      expect(rec.charts.length - from).toBe(1);
      expect(onlyHeight(from, P)).toBe(true);
    } finally { undo(); }
  });
  it('RT1-5 (review): a resize that leaves the room as it was builds nothing again — only a symbol\'s first measure holds the build', async () => {
    const undo = layout({ view: 650, strip: 300 });
    try {
      await browse();
      expect(plotHeight()).toBe(293);
      const built = rec.charts.length;
      await resize({ width: 393, view: 650 }); // a new window, the same room
      expect(rec.charts.length).toBe(built);
      expect(plotHeight()).toBe(293);
      await resize({ height: 640, view: 446 }); // a short view: 240, the floor
      expect(plotHeight()).toBe(240);
      const floor = rec.charts.length;
      await resize({ height: 600, view: 406 }); // shorter still: the floor again
      expect(rec.charts.length).toBe(floor);
      expect(plotHeight()).toBe(240);
    } finally { undo(); }
  });
});

describe('NR-1: the strip\'s sizers — every state of the open, hidden and inert', () => {
  it('RT1-2 (review): before today\'s session opens the card has no line from today\'s price — every sentence it can take is sized for, so the open never makes it taller', async () => {
    FLAG.levels = 'on';
    vi.setSystemTime(new Date('2026-10-14T13:00:00.000Z')); // Wed 9:00 AM ET: the session opens at 9:30
    const undo = layout();
    try {
      await browse();
      const levelsCard = $('[data-strip-card] [data-strip-card-kind="levels"]');
      expect(levelsCard).toBeTruthy();
      expect(levelsCard.querySelector('[data-levels-today]')).toBeNull();
      expect($$('[data-strip-sizer] [data-levels-today]').map((e) => e.textContent)).toEqual(LC.levelsTodaySizes(RB.VALID_PULLBACK, '103.20'));
    } finally { undo(); FLAG.levels = 'off'; }
  });
  it('the Levels card\'s line from today\'s price in its other sentences (at or below the stop, at the target, the longest ratio)', async () => {
    FLAG.levels = 'on';
    const undo = layout();
    try {
      await browse();
      const levelsCard = $('[data-strip-card] [data-strip-card-kind="levels"]');
      expect(levelsCard).toBeTruthy();
      const shownToday = levelsCard.querySelector('[data-levels-today]')?.textContent;
      expect(shownToday).toBe(LC.levelsTodayLine(setupLevelsOf(RB.VALID_PULLBACK.read), '103.20')); // today's price, as LV-5 prints it
      const sized = $$('[data-strip-sizer] [data-levels-today]').map((e) => e.textContent);
      expect(sized).toEqual(LC.levelsTodaySizes(RB.VALID_PULLBACK, '103.20').filter((t) => t !== shownToday));
      for (const z of $$('[data-strip-sizer]')) expect([z.getAttribute('aria-hidden'), z.hasAttribute('inert'), z.style.visibility]).toEqual(['true', true, 'hidden']);
    } finally { undo(); FLAG.levels = 'off'; }
  });
});

describe('NR-2: the Read card\'s one header line', () => {
  it('390 px: `Daily · unadjusted · {day} close` in the eyebrow\'s style, one line; no second line while the record is not behind', async () => {
    await browse();
    const h = $('[data-strip-card] [data-chart-read-header]');
    expect(h.textContent).toBe('Daily · unadjusted · Tue Oct 13 close');
    expect([h.style.fontSize, h.style.letterSpacing, h.style.textTransform, h.style.lineHeight]).toEqual(['9.5px', '0.12em', 'uppercase', '13px']);
    expect($('[data-strip-card] [data-chart-read-asof]')).toBeNull();
    expect($('[data-strip-card] [data-strip-card-kind="read"]').style.height).toBe('');
  });
  it('320 px: the tight form — no letter spacing, 9 px — so the longest header stays one line (READ_HEADER_FULL_MIN 375)', async () => {
    setWidth(320);
    await browse();
    const h = $('[data-strip-card] [data-chart-read-header]');
    expect(h.textContent).toBe('Daily · unadjusted · Tue Oct 13 close');
    expect([h.style.fontSize, h.style.letterSpacing]).toEqual(['9px', '0px']);
    expect(CRC.READ_HEADER_FULL_MIN).toBe(375);
  });
  // The build's browser run: at 1280 × 800 the rules column's Read card is 249 px inside its padding and the full form
  // wrapped to two lines; the column is never wider (minmax(240px, 34%) of a box at most 900 px), so it is always tight.
  it.each([[700], [1024], [1280], [1920]])('%i px: the rules column\'s Read card takes the tight form (the column is 208 – 249 px)', async (w) => {
    setWidth(w);
    await browse();
    expect($('[data-strip-card]')).toBeNull(); // the premise: the column, not the strip
    const h = $('[data-chart-read-column] [data-chart-read-header]');
    expect(h.textContent).toBe('Daily · unadjusted · Tue Oct 13 close');
    expect([h.style.fontSize, h.style.letterSpacing]).toEqual(['9px', '0px']);
  });
});
