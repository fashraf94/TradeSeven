// @vitest-environment jsdom
//
// MARKS YOU CAN SEE, THROUGH THE MODAL (build prompt of 4 Dec 2026, §3 and §5; spec docs/specs/CHART_READ_SPEC_V1.md V1.4).
// The real modal on records made by the store's own evaluator (chartReadRecords.js), the read ON and CHART_LEVELS_MODE per
// row — the levels harness (AssetResearchModal.levels.jsdom.test.jsx), its series also keeping what they are handed:
//   SE-1   the phone's open as it happens (built before the read lands, rebuilt at the plot's height): the read's 1D chart
//          lands on its last N bars, the room kept; 1W too where it has more than N; never the Battle chart
//   SE-5   the chart's last-price tag follows the day's change the header prints, on the read's 1D and 1W; not on Battle
//   FA-1   on a battle mount the Levels card's line under its footer, naming the agent the action row names
//   FA-5   the rules column and the card under the chart from 700 px wide; from 431 to 699 the phone's strip
//   FA-9   where the Levels card exists the stop and the target are in the price scale on every card (the range never moves
//          with a step); the plan lines only while the card is shown
// What the chart draws is read off the live marks primitive the modal hands the library (its scene and its price-scale
// labels), the levelsOff golden's way.

import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.hoisted(() => { process.env.TZ = 'UTC'; });
const FLAG = vi.hoisted(() => ({ read: 'on', levels: 'on' }));
const VIEWER = vi.hoisted(() => ({ yes: false }));
const FLAGS = vi.hoisted(() => ({
  RESEARCH_MODAL_SHEET_MODE: 'on',
  RESEARCH_MODAL_SHEET_MODES: Object.freeze(['off', 'allowlist', 'on']),
  RESEARCH_MODAL_BOMB_MODE: 'on',
  RESEARCH_MODAL_BOMB_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get CHART_READ_MODE() { return FLAG.read; },
  CHART_READ_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get CHART_LEVELS_MODE() { return FLAG.levels; },
  CHART_LEVELS_MODES: Object.freeze(['off', 'allowlist', 'on']),
  RESEARCH_MODAL_OPENING_VIEW: 'chart',
  RESEARCH_MODAL_OPENING_VIEWS: Object.freeze(['analysis', 'chart']),
}));
vi.mock('../../config/researchModalFlags', () => FLAGS);
vi.mock('../../config/researchModalFlags.js', () => FLAGS);
// The viewer's own verdict (sheet-viewer, the cockpit allowlist): read once when the modal opens.
vi.mock('../Research/Sheet/sheetViewer.js', async (importOriginal) => ({ ...(await importOriginal()), sheetViewerVerdict: () => VIEWER.yes }));

const net = vi.hoisted(() => ({ calls: [], daily: null, weekly: null, intraday: null, read: null }));
const rec = vi.hoisted(() => ({ prims: [], detached: [], charts: [], series: [], range: [], lines: [] }));
// SE-1: the time scale's width (the plot's, Phase 0 point 1: 335 px on a 390 px phone); 0 before the library lays it out.
const PLOT = vi.hoisted(() => ({ w: 335 }));
vi.mock('../../services/eodhdAPI', () => ({
  fetchHistoricalOHLCV: (symbol, timeframe) => {
    net.calls.push(['history', symbol, timeframe]);
    if (timeframe === '5m' || timeframe === '30m') return Promise.resolve(net.intraday(timeframe));
    if (timeframe === '1w') return Promise.resolve(net.weekly ?? []);
    return Promise.resolve(net.daily);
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
      kind, opts, applied: [], len: 0, setData(d) { s.len = Array.isArray(d) ? d.length : 0; }, createPriceLine(o) { rec.lines.push(o); return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions(o) { s.applied.push(o); }, priceToCoordinate: (p) => 1000 - p,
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
        timeScale() { return { applyOptions(o) { rec.range.push(['ts', o]); }, fitContent() { rec.range.push('fit'); }, scrollToRealTime() { rec.range.push('realtime'); }, setVisibleLogicalRange(r) { rec.range.push(['set', r]); }, getVisibleLogicalRange() { return null; }, width: () => PLOT.w, timeToCoordinate: (t) => t / 1000, timeToIndex: (t) => t, logicalToCoordinate: (l) => l * 8 }; },
        paneSize: () => ({ width: 2_000_000_000, height: 400 }),
        applyOptions(o) { if (o && 'height' in o) rec.range.push(['height', o.height]); }, remove() {},
      };
      rec.charts.push(chart);
      rec.range.push(['built', JSON.parse(JSON.stringify(opts?.timeScale ?? {}))]);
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
  getDoc: () => Promise.resolve({ exists: () => false, data: () => null }),
}));

import { measuredSheetBattle, SHEET_NOW, RANKINGS } from '../Research/Sheet/__fixtures__/sheetBattles.js';
import { selectBombRecord } from '../Research/BombMode/selectBombRecord.js';
import { enrichHeldPosition } from '../../screens/AgentBattleScreen.jsx';
import { buildResearchAsset } from '../../utils/researchAssetBuilder.js';
import { STATE_ROWS, bodyFor } from '../Research/ChartRead/__fixtures__/chartReadRecords.js';
import { recentRange, recentBarCount, PHONE_PLOT_H } from '../Research/ChartRead/chartProps.js';
import { setupLevelsOf } from '../Research/ChartRead/setupLevels.js';
import { CHART_READ_COPY as C } from '../Research/ChartRead/chartReadCopy.js';
import { ST } from '../Research/Sheet/sheetTheme.js';
import AssetResearchModal from './AssetResearchModal';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };

const STATES = ['VALID_PULLBACK', 'LEVELS_ABOVE_ONE', 'BOTH_PATTERNS', 'VALID_BREAKOUT', 'EXTENDED'];
const SESSION = '2026-10-13'; // SHEET_NOW is Wed 14 Oct, 1:07 PM ET: the read is Tuesday's
let BATTLE;
const RB = {};
const LV = {};
const oldKey = process.env.EODHD_API_KEY;
beforeAll(async () => {
  BATTLE = await measuredSheetBattle({ archetype: 'momentum_chaser' });
  for (const s of STATES) { RB[s] = await bodyFor(s, { session: SESSION, symbol: 'AAPL' }); LV[s] = setupLevelsOf(RB[s].read); }
  process.env.EODHD_API_KEY = 'isolated-key';
});
afterAll(() => { if (oldKey === undefined) delete process.env.EODHD_API_KEY; else process.env.EODHD_API_KEY = oldKey; });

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
const oneDay = () => ({ ...BATTLE, timing: { tradingDays: ['2026-10-14'] } });

// LV-10: an IntersectionObserver the rows drive (installed only where a row says so; jsdom has none).
const io = vi.hoisted(() => ({ list: [] }));
class IOStub {
  constructor(cb, opts) { this.cb = cb; this.opts = opts; this.els = []; this.off = false; io.list.push(this); }
  observe(el) { this.els.push(el); }
  unobserve() {}
  disconnect() { this.off = true; }
}

let container;
let root;
const setWidth = (w) => Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: w });
const fresh = () => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); };
const reset = (state, body = null) => {
  net.calls.length = 0; net.daily = STATE_ROWS[state](SESSION); net.weekly = WEEKLY;
  const answer = body ?? RB[state];
  net.read = () => ({ ok: true, status: 200, json: async () => structuredClone(answer) });
  net.intraday = (tf) => bars(tf === '5m' ? 5 : 30, ['2026-10-13', '2026-10-14']);
  for (const k of Object.keys(rec)) rec[k].length = 0;
};
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date(SHEET_NOW));
  fresh();
  FLAG.read = 'on'; FLAG.levels = 'on'; VIEWER.yes = false; AGENT.name = 'Juno';
  io.list.length = 0;
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); setWidth(1024); delete globalThis.IntersectionObserver; });
const flush = async () => { for (let i = 0; i < 8; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); }); };
const $ = (sel) => document.body.querySelector(sel);
const $$ = (sel) => [...document.body.querySelectorAll(sel)];
const click = async (el) => { expect(el).toBeTruthy(); await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); await flush(); };
const chartBtn = (t) => $(`[data-chart-pill="${t}"]`) ?? $$('[data-shell-scroll="chart"] button').find((b) => b.textContent.trim() === t);
const heldAsset = () => buildResearchAsset(enrichHeldPosition(BATTLE.portfolio.star[0], 'star', { stockBattle: BATTLE, stockSide: 'agent', stockSlot: 0 }), { livePrices: { AAPL: 103.2 }, thresholds: { AAPL: { threshold: 2.5 } }, startingPrices: { AAPL: 100.75 }, useDefaultThreshold: true });
// FA-1: the sheet context's agent name (a row may take it away: the sheet then names the archetype, R-23).
const AGENT = { name: 'Juno' };
const ctx = (battle) => ({ battleId: 'stock-battle', agentId: 'agent', archetype: 'momentum_chaser', agentName: AGENT.name, row: { held: true, positionId: 'position-agent' }, battle, calls: [], rankings: RANKINGS, standing: { player: 62, opponent: 68, digits: 0 }, directive: battle.directive });
const openBattle = async () => {
  const battle = oneDay();
  await act(async () => { root.render(<AssetResearchModal asset={heldAsset()} onClose={() => {}} showActionButton={false} isGameContext version={2} defaultTab="fundamental" wsPrice={103.2} sheetContext={ctx(battle)} bombContext={{ kind: 'agent', battleId: 'stock-battle', held: true, record: selectBombRecord(battle, 'AAPL', SHEET_NOW) }} />); });
  await flush();
};
const openBrowse = async (price = 103.2) => {
  await act(async () => { root.render(<AssetResearchModal asset={{ symbol: 'AAPL', name: 'Apple Inc', price, percentChange: 0.6 }} onClose={() => {}} version={2} actionConfig={{ label: 'Add to Watchlist', onClick: () => {}, variant: 'primary' }} />); });
  await flush();
};
const toChart = async () => { if ($('[data-shell-view]')?.dataset.shellView !== 'chart') await click($('[data-shell-pill="chart"]')); };
/** SE-1: a read held back until the row lets it go (`hold.go()`), as a phone's read lands after the chart is built. */
const hold = { go: null };
/** FA-4: the held battle mount (A1, the Battle View's gated mount): bound to the accepted quote — its price and its time. */
const openHeld = async (quote) => {
  const battle = oneDay();
  const q = { posKey: 'position-agent', symbol: 'AAPL', price: 103.2, extremes: null, ...quote };
  await act(async () => { root.render(<AssetResearchModal asset={heldAsset()} onClose={() => {}} showActionButton={false} isGameContext version={2} agentBattleMount defaultTab="fundamental" controlledQuote={q} sheetContext={ctx(battle)} bombContext={{ kind: 'agent', battleId: 'stock-battle', held: true, record: selectBombRecord(battle, 'AAPL', SHEET_NOW) }} />); });
  await flush();
};
const open = async (state, { width = 390, mount = 'browse', price, body, held = false, quote = {} } = {}) => {
  reset(state, body);
  if (held) {
    const answer = body ?? RB[state];
    const gate = new Promise((go) => { hold.go = go; });
    net.read = () => gate.then(() => ({ ok: true, status: 200, json: async () => structuredClone(answer) }));
  }
  setWidth(width);
  if (mount === 'browse') await openBrowse(price); else if (mount === 'held') await openHeld(quote); else await openBattle();
  await toChart();
};

/** The live marks primitive (the last attached to the current candle series and not detached). */
const live = () => {
  const candle = rec.series.filter((s) => s.kind === 'Candlestick').at(-1);
  const e = rec.prims.at(-1);
  return e && e.series === candle && !rec.detached.includes(e.primitive) ? e.primitive : null;
};
const scene = () => live()?.scene ?? { items: [], stub: null };
const shownKey = () => $('[data-strip-shown]')?.dataset.stripCard ?? null;
const shownCard = () => $('[data-strip-shown] [data-strip-card-kind]');
const toLevelsCard = async () => { await click($('[data-strip-tab="levels"]')); expect(shownKey()).toBe('levels'); };
const candle = () => rec.series.filter((s) => s.kind === 'Candlestick').at(-1);
const tagTone = () => candle()?.applied.filter((o) => 'priceLineColor' in o).map((o) => o.priceLineColor).at(-1) ?? null;
const arrow = () => $('[data-shell-change]')?.textContent.trim()[0] ?? null;

describe('SE-1 — the phone\'s open as it happens: the read\'s 1D chart lands on its last N bars', () => {
  // The library's frames, run when a row says so (StockChart applies SE-1 a frame after a build, once the width is known).
  const raf = { next: 1, q: new Map() };
  beforeEach(() => {
    raf.q.clear();
    vi.stubGlobal('requestAnimationFrame', (cb) => { const id = raf.next++; raf.q.set(id, cb); return id; });
    vi.stubGlobal('cancelAnimationFrame', (id) => { raf.q.delete(id); });
  });
  afterEach(() => { vi.unstubAllGlobals(); PLOT.w = 335; });
  const frames = async () => {
    for (let k = 0; k < 10 && raf.q.size > 0; k++) {
      const now = [...raf.q.values()];
      raf.q.clear();
      await act(async () => { for (const f of now) f(0); });
      await flush();
    }
  };
  const builds = () => rec.range.filter((r) => Array.isArray(r) && r[0] === 'built');
  const sets = () => rec.range.filter((r) => Array.isArray(r) && r[0] === 'set').map((r) => r[1]);
  const roomOfLast = () => builds().at(-1)?.[1]?.rightOffsetPixels ?? 0;
  it('a phone: built before the read lands, rebuilt at the plot\'s height, then the last 47 bars with the room kept — set once, after the last build', async () => {
    await open('VALID_BREAKOUT', { held: true });
    await frames();
    // before the read: the chart as today — built, fitted, nothing set
    expect(builds().length).toBeGreaterThan(0);
    expect(sets()).toEqual([]);
    const before = builds().length;
    await act(async () => { hold.go(); });
    await flush();
    await frames();
    expect(builds().length).toBeGreaterThan(before); // premise: the read's landing rebuilds the chart
    expect(rec.charts.at(-1).opts.height).toBe(PHONE_PLOT_H);
    const want = recentRange({ count: candle().len, width: 335, room: roomOfLast() });
    expect(recentBarCount(335)).toBe(47);
    expect(candle().len).toBeGreaterThan(47);
    expect(sets()).toEqual([want]);
    const at = rec.range.findIndex((r) => Array.isArray(r) && r[0] === 'set');
    expect(rec.range.slice(at + 1).filter((r) => Array.isArray(r) && r[0] === 'built')).toEqual([]);
    // the room the range keeps: the last bar ends `room` px short of the right edge
    expect(roomOfLast()).toBeGreaterThan(0);
    expect((want.to - (candle().len - 0.5)) * ((335 - roomOfLast()) / 47)).toBeCloseTo(roomOfLast(), 6);
  }, 30_000);
  it('1W with fewer bars than N: fitted as today; the Battle chart: never; back to 1D: its last bars again', async () => {
    await open('VALID_BREAKOUT', { mount: 'battle' });
    await frames();
    rec.range.length = 0;
    await click(chartBtn('1W'));
    await frames();
    // the fixture's 1W has five bars: fewer than N — fitted, as today, and nothing set
    expect(candle().len).toBeLessThan(recentBarCount(335));
    expect(sets()).toEqual([]);
    rec.range.length = 0;
    await click(chartBtn('battle'));
    await frames();
    expect(sets()).toEqual([]);
    rec.range.length = 0;
    await click(chartBtn('1D'));
    await frames();
    expect(sets()).toEqual([recentRange({ count: candle().len, width: 335, room: roomOfLast() })]);
  }, 30_000);
  it('no width yet (the library has not laid the plot out): nothing set, the chart fitted as today', async () => {
    PLOT.w = 0;
    await open('VALID_BREAKOUT');
    await frames();
    expect(sets()).toEqual([]);
  }, 30_000);
});

describe('FA-1 — on a battle mount the Levels card says whose plan it is not', () => {
  const agentLine = (card = shownCard()) => card?.querySelector('[data-levels-agent]') ?? null;
  /** The name in the card's line, and whether the action row prints the same name. */
  const named = (line) => /^Not (.+)’s plan\. \1 sets its own exits\.$/.exec(line?.textContent ?? '')?.[1] ?? null;
  it('a phone: under the footer, the agent the action row names; on 1W too', async () => {
    await open('LEVELS_ABOVE_ONE', { mount: 'battle' });
    await toLevelsCard();
    const line = agentLine();
    expect(line?.textContent).toBe(C.levels.notAgents('Juno'));
    expect(line.previousElementSibling.matches('[data-levels-foot]')).toBe(true);
    expect($('[data-sheet-ask]').textContent).toContain(named(line));
    await click(chartBtn('1W'));
    expect(shownKey()).toBe('levels');
    expect(agentLine()?.textContent).toBe(C.levels.notAgents('Juno'));
  }, 30_000);
  it('no agent name: the archetype, as the action row names it', async () => {
    AGENT.name = null;
    await open('LEVELS_ABOVE_ONE', { mount: 'battle' });
    await toLevelsCard();
    const who = named(agentLine());
    expect(who).toBeTruthy();
    expect(who).not.toBe('Juno');
    expect($('[data-sheet-ask]').textContent).toContain(who);
  }, 30_000);
  it('LV-6 (no target) on a battle mount: the line under its footer too', async () => {
    await open('BOTH_PATTERNS', { mount: 'battle' });
    await toLevelsCard();
    expect(shownCard().dataset.levelsState).toBe('noTarget');
    expect(agentLine()?.textContent).toBe(C.levels.notAgents('Juno'));
  }, 30_000);
  it('LV-7 on a battle mount: its one line, no footer, no agent\'s line', async () => {
    const body = structuredClone(RB.LEVELS_ABOVE_ONE);
    body.read.facts.ATR = null;
    await open('LEVELS_ABOVE_ONE', { mount: 'battle', body });
    await toLevelsCard();
    expect(shownCard().dataset.levelsState).toBe('unavailable');
    expect(agentLine()).toBeNull();
  }, 30_000);
  it('a browse mount: no agent\'s line', async () => {
    await open('LEVELS_ABOVE_ONE');
    await toLevelsCard();
    expect(shownCard().querySelector('[data-levels-foot]')).toBeTruthy();
    expect(agentLine()).toBeNull();
  }, 30_000);
  it('a wide battle mount: the card under the chart carries it', async () => {
    await open('LEVELS_ABOVE_ONE', { mount: 'battle', width: 1024 });
    expect(agentLine($('[data-chart-levels-wide] [data-strip-card-kind="levels"]'))?.textContent).toBe(C.levels.notAgents('Juno'));
  }, 30_000);
});

describe('FA-5 — the column and the card under the chart from 700 px; the phone\'s strip from 431 to 699', () => {
  const layoutNow = () => ({
    strip: !!$('[data-strip-shown]'),
    levelsTab: !!$('[data-strip-tab="levels"]'),
    column: !!$('[data-chart-read-column]'),
    cardUnder: !!$('[data-chart-levels-wide]'),
  });
  // (The plot's height is not told apart here: jsdom measures no view, and shellChartHeight(0) is PHONE_PLOT_H too — the
  // 600 × 800 browser run shows it.)
  const STRIP = { strip: true, levelsTab: true, column: false, cardUnder: false };
  it.each([[431], [600], [699]])('%i px: the phone\'s strip, its Levels card last', async (w) => {
    await open('LEVELS_ABOVE_ONE', { width: w });
    expect(layoutNow()).toEqual(STRIP);
  }, 30_000);
  it('700 px: the rules column and the Levels card under the chart', async () => {
    await open('LEVELS_ABOVE_ONE', { width: 700 });
    expect(layoutNow()).toEqual({ strip: false, levelsTab: false, column: true, cardUnder: true });
  }, 30_000);
  it('a window narrowed from 1024 to 600 while open: the strip takes the column\'s place', async () => {
    await open('LEVELS_ABOVE_ONE', { width: 1024 });
    expect(layoutNow().column).toBe(true);
    setWidth(600);
    await act(async () => { window.dispatchEvent(new Event('resize')); await vi.advanceTimersByTimeAsync(150); });
    await flush();
    expect(layoutNow()).toEqual(STRIP);
  }, 30_000);
});

describe('FA-8 — from 360 px wide the Levels card sets Stop and Target side by side; below 360 they stack as today', () => {
  /** The card's shape: its columns, and each level's parts in order (word, price, cite, cost). */
  const shape = (card) => {
    const pair = card.querySelector('[data-levels-pair]');
    const rows = [...card.querySelectorAll('[data-levels-row]')];
    return {
      cols: card.dataset.levelsCols ?? null,
      pair: pair ? [...pair.children].map((c) => c.dataset.levelsRow ?? null) : null,
      grid: pair?.style.gridTemplateColumns ?? null,
      rowsInCard: rows.map((r) => r.parentElement === card),
      parts: rows.map((r) => ['[data-levels-word]', '[data-levels-price]', '[data-levels-cite]', '[data-levels-cost]'].map((q) => !!r.querySelector(q))),
    };
  };
  /** What follows the levels, in order: the ratio, LV-5's line, the footer (and on a battle mount FA-1's line). */
  // LT-1 (build prompt of 5 Dec 2026): the footer and FA-1's line share one row — read in its order, inside that row.
  const after = (card) => {
    const pair = card.querySelector('[data-levels-pair]');
    const out = [];
    const key = (el) => Object.keys(el.dataset).find((k) => k.startsWith('levels')) ?? null;
    for (let el = pair?.nextElementSibling; el; el = el.nextElementSibling) {
      if (el.hasAttribute('data-levels-foot-row')) out.push(...[...el.children].map(key)); else out.push(key(el));
    }
    return out;
  };
  const TWO = { cols: '2', pair: ['stop', 'target'], grid: 'repeat(2, minmax(0, 1fr))', rowsInCard: [false, false], parts: [[true, true, true, true], [true, true, true, true]] };
  it.each([[390], [360]])('%i px: two columns, the stop on the left — each with its price, cite and risk or reward; then the ratio, LV-5\'s line and the footer', async (w) => {
    await open('LEVELS_ABOVE_ONE', { width: w, price: 203.4 });
    await toLevelsCard();
    const card = shownCard();
    expect(card.dataset.levelsState).toBe('full');
    expect(shape(card)).toEqual(TWO);
    expect(after(card)).toEqual(['levelsRatioRow', 'levelsToday', 'levelsFoot']);
  }, 30_000);
  it.each([[359], [320]])('%i px: stacked as today — the stop row over the target row', async (w) => {
    await open('LEVELS_ABOVE_ONE', { width: w });
    await toLevelsCard();
    expect(shape(shownCard())).toEqual({ cols: '1', pair: null, grid: null, rowsInCard: [true, true], parts: [[true, true, true, true], [true, true, true, true]] });
  }, 30_000);
  it('a battle mount at 390 on the Battle chart: two columns, no cite (ST-11), FA-1\'s line last', async () => {
    await open('LEVELS_ABOVE_ONE', { mount: 'battle' });
    await toLevelsCard();
    expect(shape(shownCard())).toMatchObject({ cols: '2', pair: ['stop', 'target'] });
    expect(after(shownCard()).at(-1)).toBe('levelsAgent');
    // LT-1: FA-1's line in the footer's row, in the footer's type
    const agent = shownCard().querySelector('[data-levels-agent]');
    expect(agent.parentElement.hasAttribute('data-levels-foot-row')).toBe(true);
    expect([agent.style.fontSize, agent.style.lineHeight]).toEqual(['10px', '13px']);
    await click(chartBtn('battle'));
    const card = shownCard();
    expect(shape(card)).toEqual({ ...TWO, parts: [[true, true, false, true], [true, true, false, true]] });
  }, 30_000);
  it('LV-6 (no target) and LV-7 keep their own shapes at 390', async () => {
    await open('BOTH_PATTERNS', { width: 390 });
    await toLevelsCard();
    expect(shownCard().dataset.levelsState).toBe('noTarget');
    expect(shape(shownCard())).toMatchObject({ cols: '1', pair: null, rowsInCard: [true] });
    expect(shownCard().querySelector('[data-levels-prior-high]')).toBeTruthy();
    const body = structuredClone(RB.LEVELS_ABOVE_ONE);
    body.read.facts.ATR = null;
    act(() => root.unmount()); container.remove(); fresh();
    await open('LEVELS_ABOVE_ONE', { width: 390, body });
    await toLevelsCard();
    expect(shownCard().dataset.levelsState).toBe('unavailable');
    expect(shownCard().querySelectorAll('[data-levels-row], [data-levels-pair]').length).toBe(0);
  }, 30_000);
  // LT-1 (build prompt of 5 Dec 2026, founder Q-1): "Below 1:1 at this close." in the ratio's row stacked too (was: its own line).
  it('side by side the card keeps the rule cards\' gap (4); "Below 1:1 at this close." rides in the ratio\'s row, side by side and stacked (LT-1)', async () => {
    await open('VALID_PULLBACK', { width: 390 });
    await toLevelsCard();
    let card = shownCard();
    expect(card.dataset.levelsCols).toBe('2');
    expect(card.style.gap).toBe('4px');
    expect(card.querySelector('[data-levels-ratio-row] [data-levels-below-one]')?.textContent).toBe(C.levels.belowOne);
    act(() => root.unmount()); container.remove(); fresh();
    await open('VALID_PULLBACK', { width: 320 });
    await toLevelsCard();
    card = shownCard();
    expect(card.dataset.levelsCols).toBe('1');
    expect(card.style.gap).toBe('6px');
    expect(card.querySelector('[data-levels-ratio-row] [data-levels-below-one]')?.textContent).toBe(C.levels.belowOne);
    expect(card.querySelector(':scope > [data-levels-below-one]')).toBeNull();
  }, 30_000);
  // LT-1's type: "the note's smaller type" — the read card's notes' face, size and line (mono 10.5 at 1.4), so where it wraps
  // under the ratio (390: the three do not fit) its line is the note's, not the ratio's 18 px; nothing forces a line of its
  // own; in ink 2, never a tone (LV-4).
  it('"Below 1:1 at this close." in the note\'s face, size and line, in ink 2, with nothing forcing it onto a line of its own (LT-1)', async () => {
    await open('VALID_PULLBACK', { width: 390 });
    await toLevelsCard();
    const card = shownCard();
    const below = card.querySelector('[data-levels-below-one]');
    const ratio = card.querySelector('[data-levels-ratio]');
    expect([below.style.fontFamily === ratio.style.fontFamily, below.style.fontSize, below.style.lineHeight]).toEqual([true, '10.5px', '1.4']);
    expect(below.style.color).toBe(ST.ink2);
    for (const k of ['flexBasis', 'width', 'display', 'flex']) expect(below.style[k], k).toBe('');
  }, 30_000);
  it('the card under the chart on a wide screen: two columns', async () => {
    await open('LEVELS_ABOVE_ONE', { width: 1024 });
    expect(shape($('[data-chart-levels-wide] [data-strip-card-kind="levels"]'))).toEqual(TWO);
  }, 30_000);
  it('a window narrowed from 390 to 320 while open: the levels stack; widened again, side by side', async () => {
    await open('LEVELS_ABOVE_ONE', { width: 390 });
    await toLevelsCard();
    expect(shape(shownCard()).cols).toBe('2');
    const resize = async (w) => { setWidth(w); await act(async () => { window.dispatchEvent(new Event('resize')); await vi.advanceTimersByTimeAsync(150); }); await flush(); };
    await resize(320);
    expect(shownKey()).toBe('levels');
    expect(shape(shownCard()).cols).toBe('1');
    await resize(390);
    expect(shape(shownCard()).cols).toBe('2');
  }, 30_000);
});

describe('FA-4 — the held battle mount: the accepted quote\'s time beside the header\'s price on the top line; no other mount prints one', () => {
  const topRow = () => $('[data-plot-top-line]');
  const AT = SHEET_NOW - 180_000; // Wed 14 Oct, 1:04 PM ET: the quote the Battle View accepted
  it('A1 on 1D: "Today so far $103.20 · 1:04 PM ET · below ①② · below ⑥" — the header\'s price and that quote\'s time; on 1W too', async () => {
    await open('VALID_PULLBACK', { mount: 'held', quote: { marketTimeMs: AT } });
    expect(topRow()?.textContent).toBe('Today so far$103.20· 1:04 PM ET· below12· below6');
    expect($$('[data-plot-top-line] [data-top-line-clause]').length).toBeGreaterThan(0);
    await click(chartBtn('1W'));
    expect(topRow()?.textContent.startsWith('Today so far$103.20· 1:04 PM ET· ')).toBe(true);
  }, 30_000);
  it('A1 with a quote from another day, or without a time: the top line without one', async () => {
    await open('VALID_PULLBACK', { mount: 'held', quote: { marketTimeMs: AT - 86_400_000 } });
    expect(topRow()?.textContent).toBe('Today so far$103.20· below12· below6');
    act(() => root.unmount()); container.remove(); fresh();
    await open('VALID_PULLBACK', { mount: 'held', quote: {} });
    expect(topRow()?.textContent).toBe('Today so far$103.20· below12· below6');
    act(() => root.unmount()); container.remove(); fresh();
    await open('VALID_PULLBACK', { mount: 'held', quote: { marketTimeMs: null } });
    expect(topRow()?.textContent).toBe('Today so far$103.20· below12· below6');
  }, 30_000);
  it('a browse mount and the battle mounts without the accepted quote: no time', async () => {
    await open('VALID_PULLBACK');
    expect(topRow()?.textContent).toBe('Today so far$103.20· below12· below6');
    act(() => root.unmount()); container.remove(); fresh();
    await open('VALID_PULLBACK', { mount: 'battle' });
    await click(chartBtn('1D'));
    expect(topRow()?.textContent).toBe('Today so far$103.20· below12· below6');
  }, 30_000);
  it('CHART_READ_MODE \'off\' on A1: no top line at all', async () => {
    FLAG.read = 'off';
    await open('VALID_PULLBACK', { mount: 'held', quote: { marketTimeMs: AT } });
    expect(topRow()).toBeNull();
    expect(document.body.textContent).not.toContain('1:04 PM ET');
  }, 30_000);
});

describe('FA-9 — where the Levels card exists, the stop and the target are in the price scale on every card', () => {
  // The scale the marks' primitive asks of the library, every bar in view (the fake time scale's index is the time).
  const rangeNow = () => live()?.autoscaleInfo(-1e15, 1e15)?.priceRange ?? null;
  const walk = async () => {
    const seen = [];
    for (let i = 0; i < 16; i++) {
      seen.push({ key: shownKey(), range: rangeNow(), plan: 'plan' in scene() });
      if (!$('[data-strip-edge="next"]')) break;
      await click($('[data-strip-edge="next"]'));
    }
    return seen;
  };
  const holdsLevels = (r, lv) => !!r && r.minValue <= lv.stop && r.maxValue >= lv.target;
  // A wider ATR puts the stop (the touch's low less a quarter ATR, §5) below every mark, so only the levels can hold it.
  const WIDE = () => { const b = structuredClone(RB.LEVELS_ABOVE_ONE); b.read.facts.ATR = 60; return b; };
  it.each([['1D'], ['1W']])('a phone, %s, the Rule chip on, the stop below every mark: one range on every card, the levels in it; the plan lines only on the Levels card', async (tf) => {
    const body = WIDE();
    const lv = setupLevelsOf(body.read);
    expect(lv.target).not.toBeNull();
    expect(lv.stop).toBeLessThan(185.62); // premise: below the lowest mark's value on this record
    await open('LEVELS_ABOVE_ONE', { body });
    if (tf === '1W') await click(chartBtn('1W'));
    const seen = await walk();
    expect(seen.map((s) => s.key)).toContain('levels');
    expect(seen.length).toBeGreaterThan(3);
    for (const s of seen) {
      expect(s.range, s.key).toEqual(seen[0].range);
      expect(s.plan, s.key).toBe(s.key === 'levels');
    }
    expect(holdsLevels(seen[0].range, lv)).toBe(true);
  }, 60_000);
  it('the Rule chip off: the levels are in the scale on every card (with a card\'s own marks beside them)', async () => {
    await open('LEVELS_ABOVE_ONE');
    await click($('[data-chart-rule-chip]') ?? $$('[data-shell-scroll="chart"] button').find((b) => b.textContent.trim() === 'Rule'));
    const seen = await walk();
    expect(seen.length).toBeGreaterThan(3);
    for (const s of seen) expect(holdsLevels(s.range, LV.LEVELS_ABOVE_ONE), s.key).toBe(true);
  }, 60_000);
  it('no Levels card (CHART_LEVELS_MODE \'off\'): no level in the scale — the range as before', async () => {
    FLAG.levels = 'off';
    const body = WIDE();
    await open('LEVELS_ABOVE_ONE', { body });
    const seen = await walk();
    for (const s of seen) expect(s.range?.minValue ?? Infinity, s.key).toBeGreaterThan(setupLevelsOf(body.read).stop);
    expect('planScale' in scene()).toBe(false);
  }, 30_000);
  it('the Battle chart: no level in its scale', async () => {
    const body = WIDE();
    await open('LEVELS_ABOVE_ONE', { mount: 'battle', body });
    await click(chartBtn('battle'));
    expect(rangeNow()?.minValue ?? Infinity).toBeGreaterThan(setupLevelsOf(body.read).stop);
    expect('planScale' in scene()).toBe(false);
  }, 30_000);
});

describe('SE-5 — the last-price tag follows the header\'s ▲ / ▼ on the read\'s 1D and 1W; Battle and today\'s modal untouched', () => {
  it.each([['above', 1, '▲', 'up'], ['below', -1, '▼', 'down']])('the price %s the previous close: the header and the tag agree, on 1D then 1W', async (_k, sign, want, tone) => {
    const prev = STATE_ROWS.LEVELS_ABOVE_ONE(SESSION)[0].close;
    await open('LEVELS_ABOVE_ONE', { price: +(prev * (1 + sign * 0.0014)).toFixed(2) });
    expect(arrow()).toBe(want);
    const { HOLO_COLORS } = await import('../../constants/holoTheme');
    const colour = { up: HOLO_COLORS.green, down: '#ff4757' }[tone];
    expect(tagTone()).toBe(colour);
    await click(chartBtn('1W'));
    expect(arrow()).toBe(want);
    expect(tagTone()).toBe(colour);
  });
  // NR-6 (build prompt of 5 Dec 2026): the price at the previous close — the header prints 0.00 % with no arrow, and the tag
  // takes "the scale's neutral grey": the price scale's own numbers' colour (the chart's layout textColor) over the chart's
  // own paper, made opaque (the library draws a last-value label without its alpha). Review RT2-2: it was HOLO's
  // textSecondary, a grey the scale never draws. On 1D then 1W.
  it('the price at the previous close: no arrow in the header, and the tag in the scale\'s own grey, on 1D then 1W', async () => {
    const prev = STATE_ROWS.LEVELS_ABOVE_ONE(SESSION)[0].close;
    await open('LEVELS_ABOVE_ONE', { price: prev });
    expect($('[data-shell-change]').textContent).toBe('0.00%');
    const { layout } = rec.charts.at(-1).opts;
    const [r, g, b, a] = layout.textColor.match(/[\d.]+/g).map(Number);
    const paper = layout.background.color.match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16));
    const scaleGrey = `rgb(${[r, g, b].map((c, i) => Math.round(a * c + (1 - a) * paper[i])).join(', ')})`;
    expect(scaleGrey).toBe('rgb(182, 183, 185)'); // white at 70 % over #0a0e14
    expect(tagTone()).toBe(scaleGrey);
    await click(chartBtn('1W'));
    expect($('[data-shell-change]').textContent).toBe('0.00%');
    expect(tagTone()).toBe(scaleGrey);
  });
  it('the Battle chart: no colour handed (the library\'s own)', async () => {
    await open('LEVELS_ABOVE_ONE', { mount: 'battle' });
    expect(arrow()).not.toBeNull();
    expect(tagTone()).not.toBeNull(); // 1D on a battle mount: the tag follows the header
    await click(chartBtn('battle'));
    expect(candle().applied.some((o) => 'priceLineColor' in o)).toBe(false);
  });
  it('CHART_READ_MODE \'off\' (today\'s modal): no colour handed on any chart', async () => {
    FLAG.read = 'off';
    await open('LEVELS_ABOVE_ONE');
    await click(chartBtn('1W'));
    expect(rec.series.filter((s) => s.kind === 'Candlestick').some((s) => s.applied.some((o) => 'priceLineColor' in o))).toBe(false);
  });
});
