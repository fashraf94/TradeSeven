// @vitest-environment jsdom
//
// THE RESEARCH MODAL OUTSIDE A BATTLE (the follow-up build of 2 Dec 2026, OB-1 – OB-5; spec
// docs/specs/CHART_READ_SPEC_V1.md V1.2): under RESEARCH_MODAL_SHEET_MODE 'allowlist', the viewer's own verdict
// (Research/Sheet/sheetViewer.js, asked once per page life at the app root) turns the new modal on for a stock opened
// outside a battle.
//
//   OB-1  the viewer's yes: every mount's trace is what 'on' shows that mount, step for step
//   OB-2  the viewer's no, or no answer yet: every mount's trace is 'off' (today's modal), step for step; a Battle View
//         mount (agentBattleMount) keeps its own battle's verdict whatever the viewer's answer
//   OB-4  read once, when the modal opens: an answer that lands later never changes an open modal
//   OB-5  a crypto, an index and a sector fund keep today's modal under the viewer's yes
//
// A TRACE per mount: the DOM (React's ids renumbered), the chart library's calls (series, price lines, markers, the
// read's primitive scenes), today's tabs as mounted, every request and the focus — after the same taps: open, Chart,
// 1W, Analysis, 💣 (a control a mount does not show is recorded as absent). Every mount's props are its file's own
// (Phase 0's mounts table). The other flags stand as shipped — the read 'allowlist', the opening view 'chart', 💣 'on'
// — and GET /api/research/setup-read answers a body made by the store's own evaluator, so the read is in the trace.
// The viewer's answer is set through sheetViewer.js's own test seam: no route is called here (its rows:
// api/research/sheet-viewer.test.js; the ask: Research/Sheet/sheetViewer.test.js).

import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

vi.hoisted(() => { process.env.TZ = 'UTC'; });
const FLAG = vi.hoisted(() => ({ sheet: 'allowlist', bomb: 'on', read: 'allowlist', open: 'chart' }));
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

const net = vi.hoisted(() => ({ calls: [], why: [], daily: null, reads: {} }));
const rec = vi.hoisted(() => ({ series: [], lines: [], markers: [], prims: [], detached: [], tabs: [], technical: [] }));
const answerFor = vi.hoisted(() => async (u, o) => {
  const url = String(u);
  net.calls.push(['fetchWithAuth', url, o?.method ?? null]);
  if (url.startsWith('/api/research/setup-read')) {
    const body = net.reads[new URL(url, 'http://test.localhost').searchParams.get('symbol')];
    return body
      ? { ok: true, status: 200, json: async () => structuredClone(body) }
      : { ok: false, status: 400, json: async () => ({ error: 'invalid_symbol' }) };
  }
  if (url === '/api/why-moving') {
    net.why.push(JSON.parse(o.body));
    return { ok: true, status: 200, json: async () => ({ success: true, data: { catalyst: 'It rose on demand.', catalystType: 'news', signals: [], peerContext: '', outlook: '', citations: [], timestamp: '2026-10-14T17:00:00.000Z' } }) };
  }
  return { ok: true, status: 200, json: async () => ({ success: true }) };
});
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
vi.mock('../../services/fundamentalsService', () => ({ getCompanyProfile: (s) => { net.calls.push(['profile', s]); return Promise.resolve({ Name: s, sector: 'Utilities', industry: 'Utilities', description: 'It makes power.', ratingText: 'Buy', analystConsensus: { totalAnalysts: 24 } }); } }));
vi.mock('../../services/volatilityService', () => ({ getVolatilityThresholds: () => { net.calls.push(['thresholds']); return Promise.resolve({}); } }));
vi.mock('../../services/websocketService', () => ({ getDailyHL: () => null }));
vi.mock('lightweight-charts', () => {
  const series = (kind, opts) => {
    const s = {
      kind, opts, data: null, setData(d) { s.data = d; }, createPriceLine(o) { rec.lines.push(o); return o; }, removePriceLine() {}, setMarkers() {},
      priceScale() { return { applyOptions() {} }; }, applyOptions() {}, priceToCoordinate: (p) => 1000 - p,
      attachPrimitive(p) { rec.prims.push({ series: s, primitive: p }); p.attached({ chart: s.chart, series: s, requestUpdate() {} }); },
      detachPrimitive(p) { rec.detached.push(p); p.detached(); },
    };
    return s;
  };
  return {
    createChart: () => {
      const chart = {
        addSeries: (k, o) => { const s = series(k, o); s.chart = chart; rec.series.push(s); return s; }, removeSeries() {}, subscribeCrosshairMove() {},
        timeScale() { return { applyOptions() {}, fitContent() {}, scrollToRealTime() {}, setVisibleLogicalRange() {}, getVisibleLogicalRange() { return null; }, timeToCoordinate: (t) => t / 1000, logicalToCoordinate: (l) => l * 8 }; },
        applyOptions() {}, remove() {},
      };
      return chart;
    },
    createSeriesMarkers: (s, m) => { rec.markers.push(m); return { setMarkers(x) { rec.markers.push(x); }, detach() {} }; },
    CandlestickSeries: 'Candlestick', HistogramSeries: 'Histogram', LineSeries: 'Line', AreaSeries: 'Area',
  };
});
// Today's tabs, as recorded stand-ins: which mounted, with which props.
vi.mock('./CompeteTab', () => ({ default: (p) => { rec.tabs.push(['ranks', p]); return <div data-stub="ranks" />; } }));
vi.mock('./SectorTab', () => ({ default: (p) => { rec.tabs.push(['sector', p]); return <div data-stub="sector" />; } }));
vi.mock('../Research/SmartMoneyTab', () => ({ default: (p) => { rec.tabs.push(['smartMoney', p]); return <div data-stub="smartMoney" />; } }));
vi.mock('../Research/TechnicalTabV2', () => ({ default: (p) => { rec.technical.push(p); return <div data-stub="technical" />; } }));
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

import { measuredSheetBattle, SHEET_NOW, RANKINGS } from '../Research/Sheet/__fixtures__/sheetBattles.js';
import { selectBombRecord } from '../Research/BombMode/selectBombRecord.js';
import { STATE_ROWS, bodyFor } from '../Research/ChartRead/__fixtures__/chartReadRecords.js';
import { enrichHeldPosition } from '../../screens/AgentBattleScreen.jsx';
import { buildResearchAsset } from '../../utils/researchAssetBuilder.js';
import { startSheetViewerVerdict, resetSheetViewerVerdict, SHEET_VIEWER_PATH } from '../Research/Sheet/sheetViewer.js';
import { auth } from '../../firebase/config';
import AssetResearchModal from './AssetResearchModal';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
// SHEET_NOW is Wed 14 Oct 2026, 1:07 PM ET: the read is Tuesday's; today's partial bar leads the daily rows.
const SESSION = '2026-10-13';
let BATTLE;
let DAILY;
const oldKey = process.env.EODHD_API_KEY;
beforeAll(async () => {
  BATTLE = await measuredSheetBattle({ archetype: 'momentum_chaser' });
  process.env.EODHD_API_KEY = 'isolated-key';
  for (const symbol of ['CEG', 'AAPL']) net.reads[symbol] = await bodyFor('VALID_PULLBACK', { session: SESSION, symbol });
  const rows = STATE_ROWS.VALID_PULLBACK(SESSION);
  DAILY = [{ date: '2026-10-14', open: rows[0].close, high: rows[0].close + 1.13, low: rows[0].close - 1.07, close: rows[0].close + 0.37, adjusted_close: rows[0].close + 0.37, volume: 400_000 }, ...rows];
});
afterAll(() => { if (oldKey === undefined) delete process.env.EODHD_API_KEY; else process.env.EODHD_API_KEY = oldKey; });

let container, root;
beforeEach(() => {
  auth.currentUser = { uid: 'player-1' }; // the signed-in Firebase user: the viewer's answer is this player's (sheetViewer.js)
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date(SHEET_NOW));
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
  net.calls.length = 0; net.why.length = 0; net.daily = DAILY;
  for (const k of Object.keys(rec)) rec[k].length = 0;
  FLAG.sheet = 'allowlist'; FLAG.bomb = 'on'; FLAG.read = 'allowlist'; FLAG.open = 'chart';
  resetSheetViewerVerdict();
  Element.prototype.scrollIntoView = vi.fn();
  try { localStorage.clear(); } catch { /* none */ }
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { act(() => root.unmount()); container.remove(); resetSheetViewerVerdict(); vi.restoreAllMocks(); vi.useRealTimers(); });
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); }); };
const $ = (sel) => document.body.querySelector(sel);
const $$ = (sel) => [...document.body.querySelectorAll(sel)];
const click = async (el) => { expect(el).toBeTruthy(); await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); await flush(); };
const pill = (v) => $(`[data-shell-pill="${v}"]`);
const remount = () => { act(() => root.unmount()); container.remove(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); };

const heldAsset = () => buildResearchAsset(enrichHeldPosition(BATTLE.portfolio.star[0], 'star', { stockBattle: BATTLE, stockSide: 'agent', stockSlot: 0 }), { livePrices: { AAPL: 103.2 }, thresholds: { AAPL: { threshold: 2.5 } }, startingPrices: { AAPL: 100.75 }, useDefaultThreshold: true });
const ctx = (over = {}) => ({ battleId: 'stock-battle', agentId: 'agent', archetype: 'momentum_chaser', agentName: 'Juno', row: { held: false, positionId: 'position-agent' }, battle: BATTLE, calls: [], rankings: RANKINGS, standing: { player: 62, opponent: 68, digits: 0 }, directive: BATTLE.directive, ...over });
const bombCtx = () => ({ kind: 'agent', battleId: 'stock-battle', held: true, record: selectBombRecord(BATTLE, 'AAPL', SHEET_NOW) });
const WATCH = vi.fn();
const browse = async () => {
  await act(async () => { root.render(<AssetResearchModal asset={{ symbol: 'CEG', name: 'Constellation Energy', price: 344.15, percentChange: 0.6 }} onClose={() => {}} version={2} actionConfig={{ label: 'Add to Watchlist', onClick: WATCH, variant: 'primary' }} />); });
  await flush();
};

// Every mount's props as its file passes them (Phase 0's mounts table: B the BaggerBomb family, C the v1 Film Room,
// D browse, E the League, F the snake draft; the Battle View's A1 – A3 have their own rows below).
const NOOP = () => {};
const ACQUIRABLE = () => true;
const MOUNTS = Object.freeze({
  'B1 BaggerBomb battle view (BaggerBombBattleView.jsx)': { showActionButton: false, isGameContext: true, version: 2, defaultTab: 'baggerbomb', defaultTimeframe: 'bomb', bombContext: { kind: 'bench' } },
  'B2 BaggerBomb free-agent bar (FreeAgentBar.jsx)': { showActionButton: false, version: 2, defaultTab: 'baggerbomb', defaultTimeframe: 'bomb', bombContext: { kind: 'bench' } },
  'B3 BaggerBomb portfolio builder (AssetPickerModal.jsx)': { showActionButton: true, version: 2, actionConfig: { label: 'Add to Portfolio', onClick: NOOP, variant: 'primary' } },
  'C1 the v1 Film Room (FilmRoomScreen.jsx)': { showActionButton: false, isGameContext: true, version: 2, defaultTab: 'baggerbomb', defaultTimeframe: 'bomb' },
  'D1 Search / Explore (SearchDiscover.jsx)': { showActionButton: false, version: 2 },
  'D2 the news feed (FantasyTimesFeed.jsx)': { showActionButton: false, version: 2 },
  'D3 a news story (StoryDetail.jsx)': { showActionButton: false, version: 2 },
  'D4 Forge Discover (DiscoverPanel.jsx)': { showActionButton: false, version: 2 },
  'D5 Forge watchlist analysis (WatchlistAnalysisView.jsx)': { showActionButton: false, version: 2 },
  'D6 old dashboard watchlist (WatchlistContainer.jsx)': { showActionButton: true, version: 2, actionConfig: { label: 'Add to Watchlist', onClick: NOOP, variant: 'primary' } },
  'E1 League draft room (DraftBoardRoom.jsx)': { isMyTurn: true, timeRemaining: 42, canPick: true, onAcquire: NOOP, isAcquirable: ACQUIRABLE },
  'E2 League pod before the open (AwaitingOpenPodView.jsx)': {},
  'F1 classic snake draft room (DraftRoomScreen.jsx)': { isMyTurn: true, timeRemaining: 42, canPick: true, onAcquire: NOOP, version: 2 },
  'F2 snake draft console (CommandConsole.jsx)': { showActionButton: true, actionConfig: null, version: 2 },
  'F3 snake draft top performers (TopPerformersModal.jsx)': { showActionButton: false, version: 2 },
  'F4 snake draft free agency (FreeAgencyResearchModal.jsx)': { showActionButton: true, version: 2, actionConfig: { label: 'Select CEG', onClick: NOOP, variant: 'primary' } },
});
const MOUNT_NAMES = Object.keys(MOUNTS);
const BROWSE = MOUNTS['D1 Search / Explore (SearchDiscover.jsx)'];
const CEG = Object.freeze({ symbol: 'CEG', name: 'Constellation Energy', price: 344.15, percentChange: 0.6 });
// The Battle View's mounts (A1 – A3, AgentBattleScreen.jsx): their props, with the battle's sheetContext only when its
// own verdict said yes.
const battleMount = ({ agentBattleMount = true, sheet = true } = {}) => ({
  showActionButton: false, isGameContext: true, version: 2, ...(agentBattleMount ? { agentBattleMount: true } : {}), defaultTab: 'baggerbomb', defaultTimeframe: 'bomb', wsPrice: 103.2,
  bombContext: bombCtx(), ...(sheet ? { sheetContext: ctx() } : {}),
});

const renumber = (html) => { const ids = new Map(); return html.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, (m) => { if (!ids.has(m)) ids.set(m, `ID${ids.size}`); return ids.get(m); }); };
const focusOf = () => {
  const a = document.activeElement;
  if (!a || a === document.body) return 'body';
  return `${a.tagName}${[...a.attributes].filter((x) => x.name.startsWith('data-') || x.name === 'aria-label').map((x) => `[${x.name}=${x.value}]`).join('')}`;
};
const safe = (x) => { try { return JSON.parse(JSON.stringify(x, (k, v) => (k === 'chart' ? undefined : v))); } catch { return String(x); } };
// SE-4 (build prompt of 4 Dec 2026), for everyone: the volume series carries no price-scale label and no price line. Check,
// then strip: every volume series must say so; only those two keys are then left out of the trace, so every other call
// and option still meets the golden made at main (never regenerated).
const SE4_KEYS = ['lastValueVisible', 'priceLineVisible'];
const se4Stripped = (s) => {
  if (s.kind !== 'Histogram') return s.opts;
  expect(SE4_KEYS.map((k) => s.opts?.[k]), 'the volume series has no price-scale label and no price line (SE-4)').toEqual([false, false]);
  return Object.fromEntries(Object.entries(s.opts).filter(([k]) => !SE4_KEYS.includes(k)));
};
const libLog = () => JSON.stringify({
  series: rec.series.map((s) => safe({ kind: s.kind, opts: se4Stripped(s), data: s.data })),
  lines: rec.lines.map(safe), markers: rec.markers.map(safe),
  prims: rec.prims.map((e) => safe(e.primitive?.scene ?? null)), detached: rec.detached.length,
  tabs: rec.tabs.map(([n, p]) => [n, Object.keys(p).sort()]), technical: rec.technical.map((p) => Object.keys(p).sort()),
});
const tapButton = (t) => $$('button').find((b) => b.textContent.trim() === t) ?? null;
const STEPS = [['Chart', () => pill('chart')], ['1W', () => tapButton('1W')], ['Analysis', () => pill('analysis')], ['💣', () => pill('bomb')]];
/** One mount's trace: open, then the same taps, a snapshot after each. */
async function trace(props, asset = CEG) {
  net.calls.length = 0; net.why.length = 0;
  for (const k of Object.keys(rec)) rec[k].length = 0;
  const steps = [];
  const snap = (name) => steps.push({ name, html: renumber(document.body.innerHTML), lib: libLog(), net: JSON.stringify(net.calls), focus: focusOf() });
  await act(async () => { root.render(<AssetResearchModal asset={asset} onClose={NOOP} {...props} />); });
  await flush();
  snap('open');
  for (const [name, find] of STEPS) {
    const el = find();
    if (el) await click(el);
    snap(el ? name : `${name} (absent)`);
  }
  remount();
  return steps;
}
/** The modal under one flag value; `verdict` (true / false) is the viewer's answer, landed before the modal opens. */
async function under(mode, verdict, props, asset) {
  FLAG.sheet = mode;
  resetSheetViewerVerdict();
  if (verdict !== null) expect(await startSheetViewerVerdict('player-1', { request: async () => verdict })).toBe(verdict);
  return trace(props, asset);
}
const shellShown = (steps) => steps[0].html.includes('data-shell-view');
// The modal itself never asks the viewer route (the one ask is the app root's, OB-4): no step of a trace holds it.
const asksViewer = (steps) => steps.some((s) => s.net.includes(SHEET_VIEWER_PATH));
/** On a failure, print where two traces first part (the step, then 150 characters either side). */
const sameTrace = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    for (const k of ['name', 'html', 'lib', 'net', 'focus']) {
      const x = a[i]?.[k] ?? ''; const y = b[i]?.[k] ?? '';
      if (x !== y) { let j = 0; while (x[j] === y[j]) j++; return `step ${i} (${a[i]?.name}) ${k} @${j}\n  A ${JSON.stringify(x.slice(Math.max(0, j - 150), j + 150))}\n  B ${JSON.stringify(y.slice(Math.max(0, j - 150), j + 150))}`; }
    }
  }
  return 'same';
};

describe('OB-1: under \'allowlist\', a player the server calls allowlisted sees exactly what \'on\' shows that mount', () => {
  it.each(MOUNT_NAMES)('%s: the viewer\'s yes is the \'on\' trace, step for step', async (name) => {
    const on = await under('on', null, MOUNTS[name]);
    const yes = await under('allowlist', true, MOUNTS[name]);
    expect(shellShown(on)).toBe(true); // 'on' is the new modal on this mount: the row compares the new modal
    expect(sameTrace(yes, on)).toBe('same');
    expect(asksViewer(yes) || asksViewer(on)).toBe(false);
  });
  it('the trace holds the read: on a browse mount the new modal opens on Chart and the read\'s request and scene are in it', async () => {
    const yes = await under('allowlist', true, BROWSE);
    expect(yes[0].html).toContain('data-shell-view="chart"');
    expect(yes[0].html).toContain('data-chart-read');
    expect(yes[0].net).toContain('/api/research/setup-read?symbol=CEG');
    expect(JSON.parse(yes[0].lib).prims.length).toBeGreaterThan(0);
  });
  it('A3, the live Battle View mount, with its battle\'s yes (a sheetContext): the viewer\'s yes and no are both the \'on\' trace', async () => {
    const on = await under('on', null, battleMount(), heldAsset());
    const yes = await under('allowlist', true, battleMount(), heldAsset());
    const no = await under('allowlist', false, battleMount(), heldAsset());
    expect(shellShown(on)).toBe(true);
    expect(on[0].html).toContain('data-sheet-root');
    expect(sameTrace(yes, on)).toBe('same');
    expect(sameTrace(no, on)).toBe('same');
  });
});

describe('OB-2: off the list — today\'s modal, byte for byte; a Battle View mount keeps its own battle\'s verdict', () => {
  it.each(MOUNT_NAMES)('%s: the viewer\'s no is the \'off\' trace (today\'s modal), step for step', async (name) => {
    const off = await under('off', null, MOUNTS[name]);
    const no = await under('allowlist', false, MOUNTS[name]);
    expect(shellShown(off)).toBe(false);
    expect(sameTrace(no, off)).toBe('same');
    expect(asksViewer(no) || asksViewer(off)).toBe(false);
  });
  it('no answer yet (the ask still out): today\'s modal, the \'off\' trace', async () => {
    const off = await under('off', null, BROWSE);
    FLAG.sheet = 'allowlist';
    resetSheetViewerVerdict();
    void startSheetViewerVerdict('player-1', { request: () => new Promise(() => {}) });
    expect(sameTrace(await trace(BROWSE), off)).toBe('same');
  });
  it('never asked (signed out): today\'s modal, the \'off\' trace', async () => {
    const off = await under('off', null, BROWSE);
    const none = await under('allowlist', null, BROWSE);
    expect(sameTrace(none, off)).toBe('same');
  });
  it("'off' and 'on' are the flag's own whatever answer the page holds: a kept yes under 'off' is the 'off' trace; a kept no under 'on' is the 'on' trace", async () => {
    const off = await under('off', null, BROWSE);
    const on = await under('on', null, BROWSE);
    FLAG.sheet = 'allowlist';
    await startSheetViewerVerdict('player-1', { request: async () => true });
    FLAG.sheet = 'off';
    expect(sameTrace(await trace(BROWSE), off)).toBe('same');
    FLAG.sheet = 'allowlist';
    resetSheetViewerVerdict();
    await startSheetViewerVerdict('player-1', { request: async () => false });
    FLAG.sheet = 'on';
    expect(sameTrace(await trace(BROWSE), on)).toBe('same');
  });
  it('A Battle View mount whose battle said no (no sheetContext) is today\'s modal under the viewer\'s yes — the \'off\' trace', async () => {
    const off = await under('off', null, battleMount({ sheet: false }), heldAsset());
    const yes = await under('allowlist', true, battleMount({ sheet: false }), heldAsset());
    expect(shellShown(yes)).toBe(false);
    expect(sameTrace(yes, off)).toBe('same');
  });
});

describe('the positive controls: each differential above can fail', () => {
  it('on a browse stock the viewer\'s yes and no DIFFER, from the first step', async () => {
    const no = await under('allowlist', false, BROWSE);
    const yes = await under('allowlist', true, BROWSE);
    expect(shellShown(no)).toBe(false);
    expect(shellShown(yes)).toBe(true);
    expect(sameTrace(yes, no)).toMatch(/^step 0 /);
  });
  it.each(MOUNT_NAMES)('%s: \'on\' and \'off\' DIFFER on this mount (so its two rows compare different modals)', async (name) => {
    const on = await under('on', null, MOUNTS[name]);
    const off = await under('off', null, MOUNTS[name]);
    expect(sameTrace(on, off)).not.toBe('same');
  });
  it('the Battle View mount: the same props WITHOUT agentBattleMount follow the viewer\'s yes (the prop is what holds it)', async () => {
    const yes = await under('allowlist', true, battleMount({ agentBattleMount: false, sheet: false }), heldAsset());
    expect(shellShown(yes)).toBe(true);
    expect(yes[0].html).not.toContain('data-sheet-root'); // the browse shell, not the battle's sheet
  });
});

describe('OB-5: a crypto, an index and a sector fund keep today\'s modal under the viewer\'s yes', () => {
  it.each([
    ['a crypto', { symbol: 'BTC-USD', name: 'Bitcoin', price: 67000, percentChange: 0.6, isCrypto: true }],
    ['an index', { symbol: 'SPY', name: 'SPDR S&P 500', price: 500, percentChange: 0.6 }],
    ['a sector fund', { symbol: 'XLK', name: 'Technology Select Sector SPDR', price: 230, percentChange: 0.6 }],
  ])('%s: the viewer\'s yes is the \'off\' trace', async (_, asset) => {
    const off = await under('off', null, BROWSE, asset);
    const yes = await under('allowlist', true, BROWSE, asset);
    expect(shellShown(yes)).toBe(false);
    expect(sameTrace(yes, off)).toBe('same');
  });
});

describe('OB-4: the verdict is read once, when the modal opens', () => {
  it('a modal opened before the answer lands is today\'s modal and stays so while open; the next one opened is the new modal', async () => {
    let land;
    const asked = startSheetViewerVerdict('player-1', { request: () => new Promise((r) => { land = r; }) });
    await browse();
    expect($('[data-shell-view]')).toBeNull();
    expect($('[data-drawer-root]')).toBeTruthy();
    const before = renumber(document.body.innerHTML);
    await act(async () => { land(true); await asked; });
    await flush();
    await browse(); // the open modal renders again (its parent's update): nothing changes
    expect(renumber(document.body.innerHTML)).toBe(before);
    expect($('[data-shell-view]')).toBeNull();
    remount();
    await browse();
    expect($('[data-shell-view]')).toBeTruthy();
  });
  it('a modal opened on the yes keeps the new modal while open, whatever the page\'s answer does after (a sign-out drops it)', async () => {
    await startSheetViewerVerdict('player-1', { request: async () => true });
    await browse();
    expect($('[data-shell-view]')).toBeTruthy();
    await startSheetViewerVerdict(null); // signed out: the page's answer is gone
    await browse();
    expect($('[data-shell-view]')).toBeTruthy();
    remount();
    await browse();
    expect($('[data-shell-view]')).toBeNull();
  });
});

// ── Review L1-6 (the follow-up build): OB-2 against MAIN, in the repo ────────────────────────────────────────────────
// The rows above compare this tree with itself (the viewer's no is this tree's 'off' trace). This golden pins today's
// modal, for a viewer the allowlist does not name, against MAIN: GENERATED at main d4af2731 (before this build) by this
// same harness — the file's header and this section, run in main's tree under the shipped flags (sheetViewer.js absent
// there, so every answer is a no-op) — and identical at main b8f1389c. Each step of each trace (open, Chart, 1W,
// Analysis, 💣) is kept as four hashes (sha256, 16 hex digits): its DOM (React's ids renumbered), the chart library's
// calls, every request and the focus, the fixture's minted ids masked. A difference here is a change to what a player
// off the list sees. Never regenerate it from a build's tree.
const OFF_LIST_GOLDEN = path.join(path.dirname(fileURLToPath(import.meta.url)), '__goldens__', 'AssetResearchModal.offList.golden.json');
const OFF_LIST_GENERATE = process.env.GENERATE_OFF_LIST_GOLDEN_TO || null; // a path outside the tree; at main only
const OFF_LIST_ASSETS = [
  ['crypto', { symbol: 'BTC-USD', name: 'Bitcoin', price: 67000, percentChange: 0.6, isCrypto: true }],
  ['index', { symbol: 'SPY', name: 'SPDR S&P 500', price: 500, percentChange: 0.6 }],
  ['sector fund', { symbol: 'XLK', name: 'Technology Select Sector SPDR', price: 230, percentChange: 0.6 }],
];
const said = (v) => (v === null ? 'never asked' : `the viewer says ${v ? 'yes' : 'no'}`);
/** [label, the viewer's answer (null: never asked), props, asset ('held': the Battle View's held stock)] */
const OFF_LIST_CASES = [
  ...MOUNT_NAMES.flatMap((n) => [false, null].map((v) => [`${said(v)} · ${n}`, v, MOUNTS[n], undefined])),
  ...[false, true].map((v) => [`${said(v)} · A3 Battle View, its battle said no`, v, battleMount({ sheet: false }), 'held']),
  ...OFF_LIST_ASSETS.flatMap(([k, a]) => [false, true].map((v) => [`${said(v)} · ${k} from Search / Explore`, v, BROWSE, a])),
];
const maskMinted = (s) => String(s ?? '').replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, 'UUID').replace(/\b[0-9a-f]{64}\b/g, 'HASH64');
const hash16 = (s) => createHash('sha256').update(maskMinted(s)).digest('hex').slice(0, 16);
const digest = (steps) => steps.map((s) => ({ name: s.name, html: hash16(s.html), lib: hash16(s.lib), net: hash16(s.net), focus: hash16(s.focus) }));
async function offListTrace(verdict, props, asset) {
  FLAG.sheet = 'allowlist';
  resetSheetViewerVerdict();
  if (verdict !== null) {
    const got = await startSheetViewerVerdict('player-1', { request: async () => verdict });
    if (!OFF_LIST_GENERATE) expect(got).toBe(verdict); // on this tree the answer is held (main has none to hold)
  }
  return trace(props, asset === 'held' ? heldAsset() : asset);
}

describe('review L1-6: off the list, today\'s modal as MAIN renders it (a golden made at main)', () => {
  const golden = OFF_LIST_GENERATE ? null : JSON.parse(readFileSync(OFF_LIST_GOLDEN, 'utf8'));
  const made = {};
  afterAll(() => { if (OFF_LIST_GENERATE) writeFileSync(OFF_LIST_GENERATE, `${JSON.stringify(made, null, 1)}\n`); });
  it('the golden holds every case, and nothing else', () => {
    if (OFF_LIST_GENERATE) return;
    expect(Object.keys(golden).sort()).toEqual(OFF_LIST_CASES.map(([l]) => l).sort());
  });
  it.each(OFF_LIST_CASES.map(([l]) => [l]))('%s: every step as main', async (label) => {
    const [, verdict, props, asset] = OFF_LIST_CASES.find(([l]) => l === label);
    const got = digest(await offListTrace(verdict, props, asset));
    if (OFF_LIST_GENERATE) { made[label] = got; return; }
    expect(got).toEqual(golden[label]);
  });
  it('the positive control: the viewer\'s yes on Search / Explore is not the golden (the new modal), from the first step', async () => {
    if (OFF_LIST_GENERATE) return;
    const yes = digest(await offListTrace(true, BROWSE, undefined));
    expect(yes[0].html).not.toBe(golden[`${said(false)} · D1 Search / Explore (SearchDiscover.jsx)`][0].html);
  });
});
