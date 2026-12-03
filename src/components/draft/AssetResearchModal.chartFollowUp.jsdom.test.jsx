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

const net = vi.hoisted(() => ({ calls: [], daily: null, intraday: null, intradayGate: null, read: null }));
const rec = vi.hoisted(() => ({ prims: [], charts: [] }));
vi.mock('../../services/eodhdAPI', () => ({
  fetchHistoricalOHLCV: (symbol, timeframe, opts) => {
    net.calls.push(['history', symbol, timeframe, opts ?? null]);
    if (timeframe === '5m' || timeframe === '30m') return net.intradayGate ? net.intradayGate.then(() => net.intraday(timeframe)) : Promise.resolve(net.intraday(timeframe));
    if (timeframe === '1w') return Promise.resolve([]);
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
  net.calls.length = 0; net.daily = STATE_ROWS.VALID_PULLBACK(SESSION); net.intradayGate = null; net.read = answer(200, RB.VALID_PULLBACK);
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
