// @vitest-environment jsdom
//
// WHO SEES THE SETUP'S LEVELS (build prompt of 4 Dec 2026, §4 VW-1 – VW-5; spec docs/specs/CHART_READ_SPEC_V1.md V1.4).
// CHART_LEVELS_MODE 'allowlist' means the signed-in viewer is on the cockpit allowlist — the viewer's own verdict
// (GET /api/research/sheet-viewer), never the read's or the sheet's mode (VW-1). The verdict is asked once per page life
// whenever the sheet flag or the levels flag reads 'allowlist' (VW-2), and on every mount the Levels card needs it true;
// a modal opened before the answer shows no card (VW-3). 'off' and 'on' are as before (VW-4).
// VW-5: every read × sheet × levels mode against an allowlisted and an off-list viewer, on the three mounts (a browse
// mount; the Battle View's mount with the sheet's context where its per-battle gate hands it; the held mount, A1), run
// through the real modal and the real sheetViewer.js — its ask goes out through the auth fetch below for the Firebase user
// AUTH holds, as SheetViewerAsk asks at the app's root. Each cell is checked against the table, and against PR A's own
// output: a golden of every cell's card, ask and screen (a hash of the HTML with React's ids renumbered, the chart calls
// and the requests) made by this harness at PR A's head (GENERATE_VIEWER_VERDICT_GOLDEN=1); every cell the table says is
// unchanged is the same screen.
// NR-1, NR-2, LT-1 (build prompt of 5 Dec 2026): the read's strip, its Read card's header and the Levels card's footer row
// are this build's markup on every cell the read shows; each is checked, then undone on a copy of the page before it is
// hashed (chartRoomUndo.js). The golden is not regenerated.

import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.hoisted(() => { process.env.TZ = 'UTC'; });
const FLAG = vi.hoisted(() => ({ read: 'on', levels: 'on', sheet: 'on' }));
// The viewer: on the cockpit allowlist or not (what sheet-viewer and the read's route answer); `gate` holds the answer back.
// `status`: a failed answer (review L2-2), else 200.
const VIEWER = vi.hoisted(() => ({ listed: false, gate: null, status: null }));
// The signed-in Firebase user (whose token the auth fetch sends; sheetViewer.js asks only for that uid).
const AUTH = vi.hoisted(() => ({ currentUser: null }));
const FLAGS = vi.hoisted(() => ({
  get RESEARCH_MODAL_SHEET_MODE() { return FLAG.sheet; },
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
// The viewer's own verdict: the real sheetViewer.js — its ask is the auth fetch's sheet-viewer route below.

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
  if (String(u).startsWith('/api/research/sheet-viewer')) {
    if (VIEWER.gate) await VIEWER.gate;
    if (VIEWER.status) return { ok: false, status: VIEWER.status, json: async () => ({ error: 'unavailable' }) };
    return { ok: true, status: 200, json: async () => ({ allowlisted: VIEWER.listed }) };
  }
  // The read's route answers only the cockpit allowlist under 'allowlist' (404 off it).
  if (String(u).startsWith('/api/research/setup-read')) return FLAG.read === 'allowlist' && !VIEWER.listed ? { ok: false, status: 404, json: async () => ({ error: 'not found' }) } : net.read();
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
vi.mock('../../firebase/config', () => ({ db: {}, auth: AUTH, default: {} }));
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
import { undoChartRoom, CHART_ROOM_MARKUP } from '../Research/ChartRead/__fixtures__/chartRoomUndo.js';
import { startSheetViewerVerdict, resetSheetViewerVerdict, sheetViewerVerdict } from '../Research/Sheet/sheetViewer.js';
import AssetResearchModal from './AssetResearchModal';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };

const STATES = ['VALID_PULLBACK', 'LEVELS_ABOVE_ONE', 'BOTH_PATTERNS', 'VALID_BREAKOUT', 'EXTENDED'];
const SESSION = '2026-10-13'; // SHEET_NOW is Wed 14 Oct, 1:07 PM ET: the read is Tuesday's
let BATTLE;
const RB = {};
const oldKey = process.env.EODHD_API_KEY;
beforeAll(async () => {
  BATTLE = await measuredSheetBattle({ archetype: 'momentum_chaser' });
  for (const s of STATES) RB[s] = await bodyFor(s, { session: SESSION, symbol: 'AAPL' });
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
  FLAG.read = 'on'; FLAG.levels = 'on'; FLAG.sheet = 'on'; VIEWER.listed = false; VIEWER.gate = null; VIEWER.status = null; AUTH.currentUser = null; AGENT.name = 'Juno';
  resetSheetViewerVerdict();
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.useRealTimers(); setWidth(1024); delete globalThis.IntersectionObserver; });
const flush = async () => { for (let i = 0; i < 8; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); }); };
const $ = (sel) => document.body.querySelector(sel);
const click = async (el) => { expect(el).toBeTruthy(); await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); await flush(); };
const heldAsset = () => buildResearchAsset(enrichHeldPosition(BATTLE.portfolio.star[0], 'star', { stockBattle: BATTLE, stockSide: 'agent', stockSlot: 0 }), { livePrices: { AAPL: 103.2 }, thresholds: { AAPL: { threshold: 2.5 } }, startingPrices: { AAPL: 100.75 }, useDefaultThreshold: true });
// FA-1: the sheet context's agent name (a row may take it away: the sheet then names the archetype, R-23).
const AGENT = { name: 'Juno' };
const ctx = (battle) => ({ battleId: 'stock-battle', agentId: 'agent', archetype: 'momentum_chaser', agentName: AGENT.name, row: { held: true, positionId: 'position-agent' }, battle, calls: [], rankings: RANKINGS, standing: { player: 62, opponent: 68, digits: 0 }, directive: battle.directive });
const toChart = async () => { if ($('[data-shell-view]')?.dataset.shellView !== 'chart') await click($('[data-shell-pill="chart"]')); };

// ── The table ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const MODES = ['off', 'allowlist', 'on'];
const MOUNTS = ['browse', 'battle', 'held'];
const UID = 'viewer-1';
/** The Battle View hands the sheet's context where its per-battle gate (cockpit-status, the same list) admits the viewer. */
const sheetHanded = (S, listed) => S === 'on' || (S === 'allowlist' && listed);
/** The read: the route answers only the allowlist under 'allowlist' (404 off it); 'off' asks nothing. */
const readShown = (R, listed) => R === 'on' || (R === 'allowlist' && listed);
/** PR B (VW-1 – VW-3): the verdict asked under either flag's 'allowlist'; the levels' 'allowlist' is that verdict only. */
const after = ({ R, S, L, listed, mount }) => {
  const asked = S === 'allowlist' || L === 'allowlist';
  const verdict = asked && listed;
  const shell = mount === 'browse' ? S === 'on' || (S === 'allowlist' && verdict) : sheetHanded(S, listed);
  return { asked, card: shell && readShown(R, listed) && (L === 'on' || (L === 'allowlist' && verdict)) };
};
/** PR A (V1.3): the verdict asked under the sheet's 'allowlist' only; the read's own 'allowlist' answered the levels'. */
const before = ({ R, S, L, listed, mount }) => {
  const asked = S === 'allowlist';
  const verdict = asked && listed;
  const shell = mount === 'browse' ? S === 'on' || (S === 'allowlist' && verdict) : sheetHanded(S, listed);
  return { asked, card: shell && readShown(R, listed) && (L === 'on' || (L === 'allowlist' && (R === 'allowlist' || verdict))) };
};
const CELLS = MOUNTS.flatMap((mount) => MODES.flatMap((R) => MODES.flatMap((S) => MODES.flatMap((L) => [true, false].map((listed) => ({ mount, R, S, L, listed }))))));
const keyOf = (c) => `${c.mount} read=${c.R} sheet=${c.S} levels=${c.L} ${c.listed ? 'listed' : 'off-list'}`;
const changed = (c) => before(c).card !== after(c).card;

/** React's useId ids, renumbered in order of appearance (the chartReadOff golden's way). */
const renumber = (html) => {
  const ids = new Map();
  return html.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, (m) => { if (!ids.has(m)) ids.set(m, `_id${ids.size}_`); return ids.get(m); });
};
const undone = { sizers: 0, headers: 0, boxes: 0, tracks: 0, strips: 0, footRows: 0, belowOnes: 0, slots: 0 };
// A page without the read's markup is hashed as it is (nothing to undo; jsdom cannot clone every page).
const pageUndone = () => {
  if (!document.body.querySelector(CHART_ROOM_MARKUP)) return document.body;
  const page = document.body.cloneNode(true);
  for (const [k, v] of Object.entries(undoChartRoom(page))) undone[k] += v;
  return page;
};
const screenHash = () => createHash('sha256').update(JSON.stringify({
  html: renumber(pageUndone().innerHTML),
  range: rec.range,
  lines: rec.lines,
  scenes: rec.prims.map((p) => (rec.detached.includes(p.primitive) ? null : p.primitive.scene ?? null)),
  calls: net.calls,
})).digest('hex');

const asksOf = () => net.calls.filter(([k, u]) => k === 'fetchWithAuth' && u.startsWith('/api/research/sheet-viewer')).length;
const levelsShown = () => !!$('[data-strip-tab="levels"]') || !!$('[data-strip-card-kind="levels"]');
async function render(c) {
  const battle = oneDay();
  // `handed: false`: the battle's own gate said no though the viewer's verdict is yes (review L2-3).
  const sheet = (c.handed ?? sheetHanded(c.S, c.listed)) ? { sheetContext: ctx(battle) } : {};
  const bomb = { bombContext: { kind: 'agent', battleId: 'stock-battle', held: true, record: selectBombRecord(battle, 'AAPL', SHEET_NOW) } };
  await act(async () => {
    if (c.mount === 'browse') root.render(<AssetResearchModal asset={{ symbol: 'AAPL', name: 'Apple Inc', price: 103.2, percentChange: 0.6 }} onClose={() => {}} version={2} actionConfig={{ label: 'Add to Watchlist', onClick: () => {}, variant: 'primary' }} />);
    // Every Battle View mount passes agentBattleMount, the legacy one (wsPrice) too (review L2-3).
    else if (c.mount === 'battle') root.render(<AssetResearchModal asset={heldAsset()} onClose={() => {}} showActionButton={false} isGameContext version={2} agentBattleMount defaultTab="fundamental" wsPrice={103.2} {...sheet} {...bomb} />);
    else root.render(<AssetResearchModal asset={heldAsset()} onClose={() => {}} showActionButton={false} isGameContext version={2} agentBattleMount defaultTab="fundamental" controlledQuote={{ posKey: 'position-agent', symbol: 'AAPL', price: 103.2, extremes: null }} {...sheet} {...bomb} />);
  });
  await flush();
  if ($('[data-shell-pill="chart"]')) await toChart();
}
/** One cell: the flags, the viewer, the root's ask answered, then the modal at 390 px. */
async function cell(c) {
  FLAG.read = c.R; FLAG.sheet = c.S; FLAG.levels = c.L; VIEWER.listed = c.listed;
  resetSheetViewerVerdict();
  AUTH.currentUser = { uid: UID };
  reset('LEVELS_ABOVE_ONE');
  await act(async () => { await startSheetViewerVerdict(UID); }); // SheetViewerAsk, answered before the modal opens
  const asks = asksOf();
  net.calls.length = 0;
  setWidth(390);
  await render(c);
  const out = { card: levelsShown(), asked: asks === 1, hash: screenHash() };
  expect(asks, keyOf(c)).toBeLessThanOrEqual(1);
  act(() => root.unmount()); container.remove(); fresh();
  return out;
}

const GOLDEN = path.join(path.dirname(fileURLToPath(import.meta.url)), '__goldens__', 'AssetResearchModal.viewerVerdict.prA.golden.json');
const GENERATE = process.env.GENERATE_VIEWER_VERDICT_GOLDEN === '1';

describe('VW-5 — the table: every read × sheet × levels mode, an allowlisted and an off-list viewer, three mounts', () => {
  it('the table itself: PR B changes one row of it — an allowlisted viewer under read \'on\', sheet \'on\', levels \'allowlist\' (no card → the card), on every mount', () => {
    expect(CELLS.length).toBe(3 * 27 * 2);
    expect(CELLS.filter(changed).map(keyOf)).toEqual(MOUNTS.map((m) => `${m} read=on sheet=on levels=allowlist listed`));
    // 'off' and 'on' (VW-4): no cell of either moves.
    expect(CELLS.filter((c) => c.L !== 'allowlist' && changed(c))).toEqual([]);
    // The ask moves where the levels' 'allowlist' meets a sheet that is not (VW-2).
    expect(CELLS.filter((c) => before(c).asked !== after(c).asked).every((c) => c.L === 'allowlist' && c.S !== 'allowlist')).toBe(true);
  });
  if (GENERATE) {
    it('GENERATE: PR A\'s card, ask and screen for every cell', async () => {
      const got = {};
      for (const c of CELLS) got[keyOf(c)] = await cell(c);
      for (const c of CELLS) expect(got[keyOf(c)].card, keyOf(c)).toBe(before(c).card);
      if (!existsSync(path.dirname(GOLDEN))) mkdirSync(path.dirname(GOLDEN), { recursive: true });
      writeFileSync(GOLDEN, `${JSON.stringify(got, null, 1)}\n`);
    }, 600_000);
    return;
  }
  const want = existsSync(GOLDEN) ? JSON.parse(readFileSync(GOLDEN, 'utf8')) : {};
  it('the golden is PR A\'s (every cell, and each card as the table had it before)', () => {
    expect(Object.keys(want)).toEqual(CELLS.map(keyOf));
    for (const c of CELLS) {
      expect(want[keyOf(c)].card, keyOf(c)).toBe(before(c).card);
      expect(want[keyOf(c)].asked, keyOf(c)).toBe(before(c).asked);
    }
  });
  it.each(MOUNTS.flatMap((mount) => MODES.map((R) => [mount, R])))('%s, read \'%s\': each sheet × levels × viewer — the card and the ask as the table says; every unchanged cell PR A\'s screen', async (mount, R) => {
    for (const S of MODES) for (const L of MODES) for (const listed of [true, false]) {
      const c = { mount, R, S, L, listed };
      const got = await cell(c);
      const k = keyOf(c);
      expect(got.card, `${k}: card`).toBe(after(c).card);
      expect(got.asked, `${k}: asked`).toBe(after(c).asked);
      if (!changed(c)) expect(got.hash, `${k}: PR A's screen`).toBe(want[k].hash);
      else expect(got.hash, `${k}: moved`).not.toBe(want[k].hash);
    }
  }, 120_000);
  // NR-1, NR-2, LT-1: the undo did undo on the cells the read shows (after the table's rows above).
  it('the chart-room markup was checked and undone on the cells the read shows: sizers, headers, card boxes, footer rows', () => {
    for (const k of ['sizers', 'headers', 'boxes', 'tracks', 'strips', 'footRows']) expect(undone[k], k).toBeGreaterThan(0);
  });
});

describe('review L2-3 — a Battle View mount whose battle said no is today\'s modal under the viewer\'s yes', () => {
  // In the table the battle's gate and the viewer's verdict both follow `listed`, so the modal's agentBattleMount clause
  // never decided a cell. Here they part: the battle hands no context, the viewer is on the list.
  it.each(['battle', 'held'])('%s: sheet \'allowlist\', no context handed, an allowlisted viewer, read and levels \'on\' — no sheet, no card', async (mount) => {
    FLAG.read = 'on'; FLAG.sheet = 'allowlist'; FLAG.levels = 'on'; VIEWER.listed = true;
    AUTH.currentUser = { uid: UID };
    reset('LEVELS_ABOVE_ONE');
    await act(async () => { expect(await startSheetViewerVerdict(UID)).toBe(true); });
    setWidth(390);
    await render({ mount, S: 'allowlist', listed: true, handed: false });
    expect($('[data-shell-view]')).toBeNull();
    expect(levelsShown()).toBe(false);
  }, 60_000);
});

describe('VW-3 — a modal opened before the answer lands shows no card, and keeps none while it is open', () => {
  // Today's flags are read, sheet and levels all 'allowlist': there the battle mounts (the sheet's context handed by the
  // per-battle gate) are the one place a player sees PR B change — at PR A the read's own answer showed the card before the
  // verdict landed. A browse mount under the sheet's 'allowlist' has no shell before the answer, before PR B or after it.
  const LATE = [...MOUNTS.map((m) => [m, 'on']), ['battle', 'allowlist'], ['held', 'allowlist']];
  it.each(LATE)('%s: read \'allowlist\', sheet \'%s\', levels \'allowlist\', an allowlisted viewer — the answer late', async (mount, S) => {
    FLAG.read = 'allowlist'; FLAG.sheet = S; FLAG.levels = 'allowlist'; VIEWER.listed = true;
    AUTH.currentUser = { uid: UID };
    reset('LEVELS_ABOVE_ONE');
    let land;
    VIEWER.gate = new Promise((r) => { land = r; });
    let asked;
    act(() => { asked = startSheetViewerVerdict(UID); });
    setWidth(390);
    await render({ mount, S, listed: true });
    expect($('[data-strip-card-kind="read"]')).toBeTruthy(); // the read is shown (the route answers the list)
    expect(levelsShown()).toBe(false);
    await act(async () => { land(); await asked; });
    await flush();
    expect(levelsShown()).toBe(false); // read once, when it opened
    act(() => root.unmount()); container.remove(); fresh();
    VIEWER.gate = null;
    reset('LEVELS_ABOVE_ONE');
    await render({ mount, S, listed: true });
    expect(levelsShown()).toBe(true); // a modal opened after the answer
  }, 60_000);
  // VW-6 (build prompt of 5 Dec 2026, founder Q-4; it replaces R-82 and, deliberately, this row's letter before it — review
  // L2-2's "none on a reopen"): a failed ask (a 500, a 429) is asked again by the next modal that opens — once an open, never
  // while an ask is out — and that open keeps the verdict it read (the read shows, no card: VW-3); the open after the yes
  // lands shows the card. The root's ask for the same uid still asks nothing more.
  it.each([['battle', 500], ['held', 500], ['held', 429]])('%s: today\'s flags, the ask fails (%i) — the read shows, no card; each open after a failure asks once more, and the open after the yes shows the card', async (mount, status) => {
    FLAG.read = 'allowlist'; FLAG.sheet = 'allowlist'; FLAG.levels = 'allowlist'; VIEWER.listed = true; VIEWER.status = status;
    AUTH.currentUser = { uid: UID };
    reset('LEVELS_ABOVE_ONE');
    await act(async () => { expect(await startSheetViewerVerdict(UID)).toBe(false); });
    await act(async () => { expect(await startSheetViewerVerdict(UID)).toBe(false); }); // the root again: kept, no ask
    expect(asksOf()).toBe(1);
    setWidth(390);
    reset('LEVELS_ABOVE_ONE');
    await render({ mount, S: 'allowlist', listed: true }); // the first open after the failure: one more ask, failing again
    expect(asksOf()).toBe(1);
    expect($('[data-strip-card-kind="read"]')).toBeTruthy();
    expect(levelsShown()).toBe(false);
    act(() => root.unmount()); container.remove(); fresh();
    VIEWER.status = null; // the server answers now
    reset('LEVELS_ABOVE_ONE');
    await render({ mount, S: 'allowlist', listed: true }); // the next open: one more ask — its yes lands while it is open
    expect(asksOf()).toBe(1);
    expect(sheetViewerVerdict()).toBe(true);
    expect(levelsShown()).toBe(false); // read once, when it opened
    act(() => root.unmount()); container.remove(); fresh();
    reset('LEVELS_ABOVE_ONE');
    await render({ mount, S: 'allowlist', listed: true }); // the open after the yes: the card; nothing asked
    expect(asksOf()).toBe(0);
    expect(levelsShown()).toBe(true);
  }, 60_000);
  it('VW-6: a no, then an open — nothing asked again; two opens while a retry is out — one ask in flight', async () => {
    FLAG.read = 'allowlist'; FLAG.sheet = 'allowlist'; FLAG.levels = 'allowlist'; VIEWER.listed = false;
    AUTH.currentUser = { uid: UID };
    reset('LEVELS_ABOVE_ONE');
    await act(async () => { expect(await startSheetViewerVerdict(UID)).toBe(false); }); // a no
    setWidth(390);
    reset('LEVELS_ABOVE_ONE');
    await render({ mount: 'held', S: 'allowlist', listed: false });
    expect(asksOf()).toBe(0);
    act(() => root.unmount()); container.remove(); fresh();
    // a failure, then two opens while the first open's ask is held back
    resetSheetViewerVerdict();
    VIEWER.listed = true; VIEWER.status = 500;
    await act(async () => { expect(await startSheetViewerVerdict(UID)).toBe(false); });
    VIEWER.status = null;
    let land;
    VIEWER.gate = new Promise((r) => { land = r; });
    reset('LEVELS_ABOVE_ONE');
    await render({ mount: 'held', S: 'allowlist', listed: true });
    const second = document.createElement('div'); document.body.appendChild(second);
    const root2 = createRoot(second);
    await act(async () => { root2.render(<AssetResearchModal asset={heldAsset()} onClose={() => {}} showActionButton={false} isGameContext version={2} agentBattleMount defaultTab="fundamental" controlledQuote={{ posKey: 'position-agent', symbol: 'AAPL', price: 103.2, extremes: null }} />); });
    await flush();
    expect(asksOf()).toBe(1);
    await act(async () => { land(); });
    await flush();
    expect(sheetViewerVerdict()).toBe(true);
    expect(asksOf()).toBe(1);
    act(() => root2.unmount()); second.remove();
  }, 60_000);
  it('signed out: nothing is asked and no card shows, under any mode that would show it to the list', async () => {
    FLAG.read = 'on'; FLAG.sheet = 'on'; FLAG.levels = 'allowlist'; VIEWER.listed = true;
    AUTH.currentUser = null;
    reset('LEVELS_ABOVE_ONE');
    await act(async () => { await startSheetViewerVerdict(null); });
    expect(asksOf()).toBe(0);
    setWidth(390);
    await render({ mount: 'browse', S: 'on', listed: true });
    expect($('[data-strip-card-kind="read"]')).toBeTruthy();
    expect(levelsShown()).toBe(false);
  }, 60_000);
});
