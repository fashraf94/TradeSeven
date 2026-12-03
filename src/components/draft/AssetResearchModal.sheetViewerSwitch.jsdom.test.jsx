// @vitest-environment jsdom
//
// THE RESEARCH MODAL OUTSIDE A BATTLE ACROSS A CHANGE OF ACCOUNT (the follow-up build of 2 Dec 2026, OB-4; spec
// docs/specs/CHART_READ_SPEC_V1.md V1.2 §14, R-34; review L1-1, L1-2, L1-3, L1-6): the real SheetViewerAsk (the app
// root's one ask) and the real modal in ONE tree, on Search / Explore's mount, with allowlisted X and non-allowlisted
// Y on one device. `useUser` is the context's uid; `auth.currentUser` is whoever Firebase holds (whose token the auth
// fetch sends); the route answers for the token's owner only.
//
//   · after a change of account has committed, a modal opened is the new player's;
//   · a modal mounting in the SAME commit as X → Y reads no (the root has not handed over Y yet) — review L1-2;
//   · a context still on X while Firebase holds Y asks nothing for X and opens today's modal — review L1-3;
//   · a modal already open keeps what it opened with (OB-4, R-34) — across a sign-out, and across another player
//     signing in from another tab (the report's Q-3).

import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.hoisted(() => { process.env.TZ = 'UTC'; });
const FLAGS = vi.hoisted(() => ({
  RESEARCH_MODAL_SHEET_MODE: 'allowlist',
  RESEARCH_MODAL_SHEET_MODES: Object.freeze(['off', 'allowlist', 'on']),
  RESEARCH_MODAL_BOMB_MODE: 'on',
  RESEARCH_MODAL_BOMB_MODES: Object.freeze(['off', 'allowlist', 'on']),
  CHART_READ_MODE: 'allowlist',
  CHART_READ_MODES: Object.freeze(['off', 'allowlist', 'on']),
  RESEARCH_MODAL_OPENING_VIEW: 'chart',
  RESEARCH_MODAL_OPENING_VIEWS: Object.freeze(['analysis', 'chart']),
}));
vi.mock('../../config/researchModalFlags', () => FLAGS);
vi.mock('../../config/researchModalFlags.js', () => FLAGS);

const net = vi.hoisted(() => ({ calls: [], daily: null, reads: {}, token: null, allow: [] }));
const USER = vi.hoisted(() => ({ value: { user: null, loading: false } }));
const answerFor = vi.hoisted(() => async (u, o) => {
  const url = String(u);
  net.calls.push(['fetchWithAuth', url, o?.method ?? null]);
  if (url.startsWith('/api/research/setup-read')) {
    const body = net.reads[new URL(url, 'http://test.localhost').searchParams.get('symbol')];
    return body
      ? { ok: true, status: 200, json: async () => structuredClone(body) }
      : { ok: false, status: 400, json: async () => ({ error: 'invalid_symbol' }) };
  }
  if (url === '/api/research/sheet-viewer') {
    // The route answers for the verified caller: the token's owner (auth.currentUser), never the context's uid.
    if (!net.token) return { ok: false, status: 401, json: async () => ({ error: 'Authentication required' }) };
    return { ok: true, status: 200, json: async () => ({ allowlisted: net.allow.includes(net.token) }) };
  }
  return { ok: true, status: 200, json: async () => ({ success: true }) };
});
vi.mock('../../contexts/UserContext', () => ({ useUser: () => USER.value }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: (u, o) => answerFor(u, o) }));
vi.mock('../../utils/fetchWithAuth.js', () => ({ fetchWithAuth: (u, o) => answerFor(u, o) }));
vi.mock('../../services/eodhdAPI', () => ({
  fetchHistoricalOHLCV: (symbol, timeframe, opts) => {
    net.calls.push(['history', symbol, timeframe, opts ?? null]);
    if (timeframe === '1d' || timeframe === '1w') return Promise.resolve(structuredClone(net.daily ?? []));
    return Promise.resolve([]);
  },
  getStockPrice: (symbol) => { net.calls.push(['quote', symbol]); return Promise.resolve({ symbol, price: 0 }); },
}));
vi.mock('../../services/fundamentalsService', () => ({ getCompanyProfile: (s) => Promise.resolve({ Name: s, sector: 'Utilities', industry: 'Utilities', description: 'It makes power.', ratingText: 'Buy', analystConsensus: { totalAnalysts: 24 } }) }));
vi.mock('../../services/volatilityService', () => ({ getVolatilityThresholds: () => Promise.resolve({}) }));
vi.mock('../../services/websocketService', () => ({ getDailyHL: () => null }));
vi.mock('lightweight-charts', () => {
  const series = () => {
    const s = {
      data: null, setData(d) { s.data = d; }, createPriceLine(o) { return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions() {}, priceToCoordinate: (p) => 1000 - p,
      attachPrimitive(p) { p.attached({ chart: s.chart, series: s, requestUpdate() {} }); }, detachPrimitive(p) { p.detached(); },
    };
    return s;
  };
  return {
    createChart: () => {
      const chart = {
        addSeries: () => { const s = series(); s.chart = chart; return s; }, removeSeries() {}, subscribeCrosshairMove() {},
        timeScale() { return { applyOptions() {}, fitContent() {}, scrollToRealTime() {}, setVisibleLogicalRange() {}, getVisibleLogicalRange() { return null; }, timeToCoordinate: (t) => t / 1000, logicalToCoordinate: (l) => l * 8 }; },
        applyOptions() {}, remove() {},
      };
      return chart;
    },
    createSeriesMarkers: () => ({ setMarkers() {}, detach() {} }),
    CandlestickSeries: 'Candlestick', HistogramSeries: 'Histogram', LineSeries: 'Line', AreaSeries: 'Area',
  };
});
vi.mock('./CompeteTab', () => ({ default: () => <div data-stub="ranks" /> }));
vi.mock('./SectorTab', () => ({ default: () => <div data-stub="sector" /> }));
vi.mock('../Research/SmartMoneyTab', () => ({ default: () => <div data-stub="smartMoney" /> }));
vi.mock('../Research/TechnicalTabV2', () => ({ default: () => <div data-stub="technical" /> }));
vi.mock('../Research/HoldingsTab', () => ({ default: () => <div data-stub="holdings" /> }));
vi.mock('../Research/SectorETFRanksTab', () => ({ default: () => null }));
vi.mock('../Research/MarketContextTab', () => ({ default: () => null }));
vi.mock('../Research/HealthTab', () => ({ default: () => <div data-stub="health" /> }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: { currentUser: null }, default: {} }));
vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal()),
  doc: (_db, ...path) => ({ path: path.join('/') }),
  getDoc: (ref) => { net.calls.push(['getDoc', ref.path]); return Promise.resolve({ exists: () => false, data: () => null }); },
}));

import { SHEET_NOW } from '../Research/Sheet/__fixtures__/sheetBattles.js';
import { STATE_ROWS, bodyFor } from '../Research/ChartRead/__fixtures__/chartReadRecords.js';
import { sheetViewerVerdict, resetSheetViewerVerdict, SHEET_VIEWER_PATH } from '../Research/Sheet/sheetViewer.js';
import SheetViewerAsk from '../Research/Sheet/SheetViewerAsk';
import { auth } from '../../firebase/config';
import AssetResearchModal from './AssetResearchModal';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
const SESSION = '2026-10-13';
let DAILY;
const oldKey = process.env.EODHD_API_KEY;
beforeAll(async () => {
  process.env.EODHD_API_KEY = 'isolated-key';
  net.reads.CEG = await bodyFor('VALID_PULLBACK', { session: SESSION, symbol: 'CEG' });
  const rows = STATE_ROWS.VALID_PULLBACK(SESSION);
  DAILY = [{ date: '2026-10-14', open: rows[0].close, high: rows[0].close + 1.13, low: rows[0].close - 1.07, close: rows[0].close + 0.37, adjusted_close: rows[0].close + 0.37, volume: 400_000 }, ...rows];
});
afterAll(() => { if (oldKey === undefined) delete process.env.EODHD_API_KEY; else process.env.EODHD_API_KEY = oldKey; });

let container, root;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date(SHEET_NOW));
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
  net.calls.length = 0; net.daily = DAILY; net.token = null; net.allow = [X];
  USER.value = { user: null, loading: false }; auth.currentUser = null;
  resetSheetViewerVerdict();
  Element.prototype.scrollIntoView = vi.fn();
  try { localStorage.clear(); } catch { /* none */ }
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { act(() => root.unmount()); container.remove(); resetSheetViewerVerdict(); vi.restoreAllMocks(); vi.useRealTimers(); });
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); }); };

const X = 'player-x-on-the-list';
const Y = 'player-y-off-the-list';
const NOOP = () => {};
const CEG = Object.freeze({ symbol: 'CEG', name: 'Constellation Energy', price: 344.15, percentChange: 0.6 });
const shell = () => document.body.querySelector('[data-shell-view]') != null;
const viewerAsks = () => net.calls.filter((c) => c[1] === SHEET_VIEWER_PATH).length;
/** The app root's ask and, when `open`, Search / Explore's mount (SearchDiscover.jsx: showActionButton false, version 2). */
function Tree({ open, modalKey }) {
  return (
    <>
      <SheetViewerAsk />
      {open && <AssetResearchModal {...(modalKey ? { key: modalKey } : {})} asset={CEG} onClose={NOOP} version={2} showActionButton={false} />}
    </>
  );
}
/** One render: the context's player is `uid`; Firebase holds `net.token` (the token the auth fetch sends). */
const show = async (uid, props) => {
  USER.value = { user: uid ? { uid } : null, loading: false };
  auth.currentUser = net.token ? { uid: net.token } : null;
  await act(async () => { root.render(<Tree {...props} />); });
  await flush();
};

describe('the modal outside a battle across a change of account (allowlisted X, then Y off the list)', () => {
  it('after the change has committed, a modal Y opens is today\'s modal; one ask each', async () => {
    net.token = X; await show(X, { open: false });
    expect(sheetViewerVerdict()).toBe(true);
    await show(X, { open: true });
    expect(shell()).toBe(true); // X's own: the new modal
    await show(X, { open: false });
    net.token = Y; await show(Y, { open: false });
    expect(sheetViewerVerdict()).toBe(false);
    await show(Y, { open: true });
    expect(shell()).toBe(false);
    expect(viewerAsks()).toBe(2);
  });

  it('review L1-2: a modal mounting in the SAME commit as X → Y is today\'s modal (the root has not handed over Y yet)', async () => {
    net.token = X; await show(X, { open: false }); await show(X, { open: true, modalKey: X });
    expect(shell()).toBe(true);
    net.token = Y; await show(Y, { open: true, modalKey: Y }); // Y's modal mounts in the render that brings Y
    expect(sheetViewerVerdict()).toBe(false);
    expect(shell()).toBe(false);
  });

  it('review L1-3: the context still on X while Firebase holds Y (on the list): nothing is asked for X, and X opens today\'s modal', async () => {
    net.allow = [Y];
    net.token = Y; await show(X, { open: false });
    expect(viewerAsks()).toBe(0);
    expect(sheetViewerVerdict()).toBe(false);
    await show(X, { open: true });
    expect(shell()).toBe(false);
  });

  it('OB-4 / R-34: a modal open across a sign-out and another player\'s sign-in (another tab) keeps what it opened with; the next one is Y\'s', async () => {
    net.token = X; await show(X, { open: false }); await show(X, { open: true });
    expect(shell()).toBe(true);
    net.token = null; await show(null, { open: true });
    expect(sheetViewerVerdict()).toBe(false);
    expect(shell()).toBe(true);
    net.token = Y; await show(Y, { open: true });
    expect(sheetViewerVerdict()).toBe(false);
    expect(shell()).toBe(true); // the report's Q-3: kept as opened, per OB-4
    expect(viewerAsks()).toBe(2); // X's ask, then Y's — nothing for anyone else
    await show(Y, { open: false }); await show(Y, { open: true });
    expect(shell()).toBe(false);
  });

  it('OB-4 / R-34: a modal open across a direct X → Y (no sign-out between) keeps what it opened with', async () => {
    net.token = X; await show(X, { open: false }); await show(X, { open: true });
    expect(shell()).toBe(true);
    net.token = Y; await show(Y, { open: true });
    expect(sheetViewerVerdict()).toBe(false);
    expect(shell()).toBe(true); // Q-3
  });

  it('a modal mounting in the same commit as nobody → Y reads no (the sign-out dropped X\'s yes)', async () => {
    net.token = X; await show(X, { open: false });
    expect(sheetViewerVerdict()).toBe(true);
    net.token = null; await show(null, { open: false });
    net.token = Y; await show(Y, { open: true, modalKey: Y });
    expect(shell()).toBe(false);
  });
});
