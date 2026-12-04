// @vitest-environment jsdom
//
// MARKS YOU CAN SEE, THROUGH THE MODAL (build prompt of 4 Dec 2026, §3 and §5; spec docs/specs/CHART_READ_SPEC_V1.md V1.4).
// The real modal on records made by the store's own evaluator (chartReadRecords.js), the read ON and CHART_LEVELS_MODE per
// row — the levels harness (AssetResearchModal.levels.jsdom.test.jsx), its series also keeping what they are handed:
//   SE-5   the chart's last-price tag follows the day's change the header prints, on the read's 1D and 1W; not on Battle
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
      kind, opts, applied: [], setData() {}, createPriceLine(o) { rec.lines.push(o); return o; }, removePriceLine() {}, setMarkers() {},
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
        timeScale() { return { applyOptions(o) { rec.range.push(['ts', o]); }, fitContent() { rec.range.push('fit'); }, scrollToRealTime() { rec.range.push('realtime'); }, setVisibleLogicalRange(r) { rec.range.push(['set', r]); }, getVisibleLogicalRange() { return null; }, timeToCoordinate: (t) => t / 1000, timeToIndex: (t) => t, logicalToCoordinate: (l) => l * 8 }; },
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
import { setupLevelsOf } from '../Research/ChartRead/setupLevels.js';
import { formatPrice, formatPriceBare, formatRatio } from '../Research/ChartRead/format.js';
import { CHART_READ_COPY as C } from '../Research/ChartRead/chartReadCopy.js';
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
  FLAG.read = 'on'; FLAG.levels = 'on'; VIEWER.yes = false;
  io.list.length = 0;
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); setWidth(1024); delete globalThis.IntersectionObserver; });
const remount = () => { act(() => root.unmount()); container.remove(); fresh(); };
const flush = async () => { for (let i = 0; i < 8; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); }); };
const $ = (sel) => document.body.querySelector(sel);
const $$ = (sel) => [...document.body.querySelectorAll(sel)];
const click = async (el) => { expect(el).toBeTruthy(); await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); await flush(); };
const chartBtn = (t) => $(`[data-chart-pill="${t}"]`) ?? $$('[data-shell-scroll="chart"] button').find((b) => b.textContent.trim() === t);
const heldAsset = () => buildResearchAsset(enrichHeldPosition(BATTLE.portfolio.star[0], 'star', { stockBattle: BATTLE, stockSide: 'agent', stockSlot: 0 }), { livePrices: { AAPL: 103.2 }, thresholds: { AAPL: { threshold: 2.5 } }, startingPrices: { AAPL: 100.75 }, useDefaultThreshold: true });
const ctx = (battle) => ({ battleId: 'stock-battle', agentId: 'agent', archetype: 'momentum_chaser', agentName: 'Juno', row: { held: true, positionId: 'position-agent' }, battle, calls: [], rankings: RANKINGS, standing: { player: 62, opponent: 68, digits: 0 }, directive: battle.directive });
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
const open = async (state, { width = 390, mount = 'browse', price, body } = {}) => {
  reset(state, body);
  setWidth(width);
  if (mount === 'browse') await openBrowse(price); else await openBattle();
  await toChart();
};

/** The live marks primitive (the last attached to the current candle series and not detached). */
const live = () => {
  const candle = rec.series.filter((s) => s.kind === 'Candlestick').at(-1);
  const e = rec.prims.at(-1);
  return e && e.series === candle && !rec.detached.includes(e.primitive) ? e.primitive : null;
};
const scene = () => live()?.scene ?? { items: [], stub: null };
const litNs = () => scene().items.filter((i) => i.lit).map((i) => i.n).sort((a, b) => a - b);
const tags = () => (live() ? live().priceAxisViews().map((v) => v.text()) : []);
/** The plan's tags on the price scale: every label less the lit marks' own (jsdom's token colours cannot tell them apart). */
const planTags = () => tags().length - scene().items.filter((i) => i.lit).length;
const shownKey = () => $('[data-strip-shown]')?.dataset.stripCard ?? null;
const shownCard = () => $('[data-strip-shown] [data-strip-card-kind]');
const toLevelsCard = async () => { await click($('[data-strip-tab="levels"]')); expect(shownKey()).toBe('levels'); };
/** Every text node under an element, trimmed, in order. */
const texts = (el) => {
  const out = [];
  if (!el) return out;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const t = w.currentNode.nodeValue.trim(); if (t) out.push(t); }
  return out;
};
const bare = (s) => s.replace(/^\$/, '');
const candle = () => rec.series.filter((s) => s.kind === 'Candlestick').at(-1);
const tagTone = () => candle()?.applied.filter((o) => 'priceLineColor' in o).map((o) => o.priceLineColor).at(-1) ?? null;
const arrow = () => $('[data-shell-change]')?.textContent.trim()[0] ?? null;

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
