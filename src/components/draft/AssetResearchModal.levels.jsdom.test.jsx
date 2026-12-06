// @vitest-environment jsdom
//
// THE SETUP'S LEVELS, THROUGH THE MODAL (build prompt of 3 Dec 2026, §6: "LV-4 to LV-9: the card, the lines only while it
// is shown, none on Battle"; display agreement; spec docs/specs/CHART_READ_SPEC_V1.md V1.3).
//
// The real modal on records made by the store's own evaluator (chartReadRecords.js), the read ON and CHART_LEVELS_MODE
// per row:
//   LV-1   who sees the card: 'on' everyone the read is shown to; 'allowlist' the viewer's own verdict only, whatever
//          CHART_READ_MODE reads (VW-1, build prompt of 4 Dec 2026), else no one; 'off' no one
//   LV-2   which records carry it: valid with Pullback and Resume among the patterns — not a breakout alone, not extended
//   LV-4   a phone: the strip's last card and its tab; its words, its numbers, the marks it cites; no button (LV-11)
//   LV-5   the line from today's price, at each side of the levels, never changing the card's numbers
//   LV-6   the prior high already reached; LV-7 levels unavailable
//   LV-9   the plan lines and marks 4 and 5 lit only while the card is shown, on 1D and 1W; nothing on the Battle chart;
//          the tags on the price scale say what the card says (BUILD_RULES §9)
//   LV-10  a wide screen: the card under the chart, the lines drawn while any part of it is in view (FA-2, build prompt of
//          4 Dec 2026: was half)
//   BC-5   on a battle mount the only "stop" in the Chart view is the setup's levels card (V1.3's exception, read there)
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
      kind, opts, setData() {}, createPriceLine(o) { rec.lines.push(o); return o; }, removePriceLine() {}, setMarkers() {},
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
import { MARKS_ROOM } from '../Research/ChartRead/chartProps.js';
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
// LT-2 (build prompt of 5 Dec 2026): mark 5 at the target's price to the cent has no label of its own while the Target's
// tag shows (the plan in the scene).
const ownLabel = (i) => !(i.n === 5 && Number.isFinite(scene().plan?.target) && Math.round(i.value * 100) === Math.round(scene().plan.target * 100));
const planTags = () => tags().length - scene().items.filter((i) => i.lit && ownLabel(i)).length;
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

describe('LV-2 / LV-4 / LV-8 / LV-11 — a phone: the setup\'s levels are the strip\'s last card', () => {
  it('LEVELS_ABOVE_ONE (1.6): the last card and the last tab; the title and its close; the stop below mark 4 and the target at mark 5 with their risk and reward; the ratio; the footer; no button', async () => {
    const lv = LV.LEVELS_ABOVE_ONE;
    expect(lv.ratio).toBeGreaterThan(1);
    await open('LEVELS_ABOVE_ONE');
    const tabs = $$('[data-strip-tab]');
    expect(tabs.at(-1).dataset.stripTab).toBe('levels');
    expect(tabs.at(-1).textContent.trim()).toBe(C.tabs.levels);
    // The edges walk to it: it is the strip's last step.
    for (let i = 0; i < 14 && $('[data-strip-edge="next"]'); i++) await click($('[data-strip-edge="next"]'));
    expect(shownKey()).toBe('levels');
    const card = shownCard();
    expect(card.dataset.stripCardKind).toBe('levels');
    expect(card.dataset.levelsState).toBe('full');
    expect(card.querySelector('[data-levels-title]').textContent).toBe(C.levels.title);
    expect(card.querySelector('[data-levels-asof]').textContent).toBe(C.asOf('Tue Oct 13'));
    const [stop, target] = ['stop', 'target'].map((k) => card.querySelector(`[data-levels-row="${k}"]`));
    expect(stop.querySelector('[data-levels-word]').textContent).toBe(C.levels.stop);
    expect(stop.querySelector('[data-levels-price]').textContent).toBe(formatPrice(lv.stop));
    expect(stop.querySelector('[data-levels-cite="4"]').textContent).toBe(`${C.levels.below}4`);
    expect(stop.querySelector('[data-levels-cost]').textContent).toBe(C.levels.risk(formatPrice(lv.risk), `${(lv.risk / lv.close * 100).toFixed(1)}%`));
    expect(target.querySelector('[data-levels-word]').textContent).toBe(C.levels.target);
    expect(target.querySelector('[data-levels-price]').textContent).toBe(formatPrice(lv.target));
    expect(target.querySelector('[data-levels-cite="5"]').textContent).toBe(`${C.levels.at}5`);
    expect(target.querySelector('[data-levels-cost]').textContent).toBe(C.levels.reward(formatPrice(lv.reward), `${(lv.reward / lv.close * 100).toFixed(1)}%`));
    expect(card.querySelector('[data-levels-ratio-row]').textContent).toBe(`${C.levels.ratio}${formatRatio(lv.ratio)}`);
    expect(card.querySelector('[data-levels-ratio]').textContent).toBe('1.6');
    expect(card.querySelector('[data-levels-below-one]')).toBeNull();
    expect(card.querySelector('[data-levels-foot]').textContent).toBe(C.levels.foot);
    // LV-11: no button, no link, nothing to focus.
    expect(card.querySelectorAll('button, a, [role="button"], [tabindex], input, select')).toHaveLength(0);
  });

  // LT-1 (build prompt of 5 Dec 2026, founder Q-1): in the ratio's row, in the note's smaller type (was: under the ratio, in
  // the ratio's own type).
  it('VALID_PULLBACK (below 1:1): "Below 1:1 at this close." in the ratio\'s row, after the ratio, in the note\'s smaller type (LT-1)', async () => {
    expect(LV.VALID_PULLBACK.ratio).toBeLessThan(1);
    await open('VALID_PULLBACK');
    await toLevelsCard();
    const card = shownCard();
    const ratio = card.querySelector('[data-levels-ratio]');
    const below = card.querySelector('[data-levels-below-one]');
    expect(ratio.textContent).toBe(formatRatio(LV.VALID_PULLBACK.ratio));
    expect(below.textContent).toBe(C.levels.belowOne);
    expect(below.parentElement.hasAttribute('data-levels-ratio-row')).toBe(true);
    expect([below.style.fontSize, below.style.color, below.style.fontWeight]).toEqual(['10.5px', 'var(--ft-ink-2)', '']);
    expect(ratio.compareDocumentPosition(below) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('LV-6 BOTH_PATTERNS (the breakout listed first): the stop and its risk, "Prior high already reached" in place of the target, the ratio and today\'s line; mark 4 lit; the plan a stop alone, one tag', async () => {
    expect(RB.BOTH_PATTERNS.read.patternsSatisfied[0]).toBe('breakout');
    expect(LV.BOTH_PATTERNS.target).toBeNull();
    await open('BOTH_PATTERNS');
    await toLevelsCard();
    const card = shownCard();
    expect(card.dataset.levelsState).toBe('noTarget');
    expect(card.querySelector('[data-levels-row="stop"] [data-levels-price]').textContent).toBe(formatPrice(LV.BOTH_PATTERNS.stop));
    expect(card.querySelector('[data-levels-prior-high]').textContent).toBe(C.levels.priorHigh);
    for (const sel of ['[data-levels-row="target"]', '[data-levels-ratio-row]', '[data-levels-below-one]', '[data-levels-today]']) expect(card.querySelector(sel), sel).toBeNull();
    expect(litNs()).toEqual([4]);
    expect(scene().plan).toMatchObject({ stop: LV.BOTH_PATTERNS.stop, target: null });
    expect(tags().filter((t) => t === formatPriceBare(LV.BOTH_PATTERNS.stop))).toHaveLength(1);
    expect(planTags()).toBe(1);
  });

  it('LV-7: a record the rule makes no levels for (its ATR missing) shows one line and no number; nothing lit, no plan, no tag', async () => {
    const body = structuredClone(RB.LEVELS_ABOVE_ONE);
    body.read.facts.ATR = null;
    expect(setupLevelsOf(body.read)).toBeNull();
    await open('LEVELS_ABOVE_ONE', { body });
    await toLevelsCard();
    const card = shownCard();
    expect(card.dataset.levelsState).toBe('unavailable');
    expect(texts(card)).toEqual([C.levels.unavailable]);
    expect(card.textContent).not.toMatch(/\d/);
    expect(litNs()).toEqual([]);
    expect('plan' in scene()).toBe(false);
    expect(tags()).toEqual([]);
  });

  it('LV-2: a breakout alone and an extended record carry no card and no tab', async () => {
    for (const state of ['VALID_BREAKOUT', 'EXTENDED']) {
      if (state !== 'VALID_BREAKOUT') remount();
      await open(state);
      expect($('[data-strip-tab]'), state).toBeTruthy();
      expect($('[data-strip-tab="levels"]'), state).toBeNull();
      expect($('[data-strip-card-kind="levels"]'), state).toBeNull();
    }
  }, 30_000);
});

describe('LV-9 — the plan lines only while the card is shown; nothing on the Battle chart', () => {
  it('a phone, 1D then 1W: every card in turn — the plan and marks 4 and 5 lit only on the levels card; its tags say the card\'s prices (display agreement)', async () => {
    const lv = LV.LEVELS_ABOVE_ONE;
    await open('LEVELS_ABOVE_ONE');
    for (const tf of ['1D', '1W']) {
      if (tf === '1W') { await click(chartBtn('1W')); await click($('[data-strip-tab="read"]')); }
      const seen = [];
      for (let i = 0; i < 14; i++) {
        const key = shownKey();
        seen.push(key);
        if (key === 'levels') {
          expect(scene().plan, tf).toMatchObject({ stop: lv.stop, target: lv.target, close: lv.close, words: { stop: C.levels.stop, target: C.levels.target } });
          expect(litNs(), tf).toEqual(expect.arrayContaining([4, 5]));
          const card = shownCard();
          for (const k of ['stop', 'target']) expect(tags(), `${tf} ${k}`).toContain(bare(card.querySelector(`[data-levels-row="${k}"] [data-levels-price]`).textContent));
          expect(planTags(), tf).toBe(2);
          // LT-2: the target is mark 5's own value — one label at that price, the Target's
          expect(tags().filter((t) => t === formatPriceBare(lv.target)), tf).toHaveLength(1);

        } else {
          expect('plan' in scene(), `${tf} ${key}`).toBe(false);
          expect(planTags(), `${tf} ${key}`).toBe(0);
          // The stop is no mark's value, so its price never shows off the levels card (the target is mark 5's own).
          expect(tags(), `${tf} ${key}`).not.toContain(formatPriceBare(lv.stop));
        }
        if (!$('[data-strip-edge="next"]')) break;
        await click($('[data-strip-edge="next"]'));
      }
      expect(seen.at(-1), tf).toBe('levels');
      expect(seen.length, tf).toBeGreaterThan(2);
    }
  }, 30_000);

  it('a phone, a battle mount: on the Battle chart the card is plain text (no cites, no mark numbers) and nothing is drawn for it; back on 1D its plan returns', async () => {
    await open('LEVELS_ABOVE_ONE', { mount: 'battle' });
    await toLevelsCard();
    expect(scene().plan).toBeTruthy();
    await click(chartBtn('battle'));
    await toLevelsCard();
    const card = shownCard();
    expect(card.dataset.levelsState).toBe('full');
    expect(card.querySelector('[data-levels-cite]')).toBeNull();
    expect(card.querySelector('[data-mark-number]')).toBeNull();
    expect('plan' in scene()).toBe(false);
    expect(litNs()).toEqual([]);
    expect(tags()).toEqual([]);
    await click(chartBtn('1D'));
    await toLevelsCard();
    expect(scene().plan).toBeTruthy();
    expect(litNs()).toEqual(expect.arrayContaining([4, 5]));
  }, 30_000);
});

describe("LV-9 / review LV2-1 — the plan's room past the last bar: the same range on every card", () => {
  // Each chart as it is built ('built', its time-scale options) and each option handed after ('ts'): the room the chart
  // in front keeps now, every room seen, and the rooms handed to a chart already built.
  const roomNow = () => rec.range.reduce((cur, r) => (Array.isArray(r) && r[0] === 'built' ? r[1].rightOffsetPixels ?? 0 : Array.isArray(r) && r[0] === 'ts' && 'rightOffsetPixels' in r[1] ? r[1].rightOffsetPixels : cur), 0);
  const seen = () => rec.range.filter((r) => Array.isArray(r) && ((r[0] === 'built' && 'rightOffsetPixels' in r[1]) || (r[0] === 'ts' && 'rightOffsetPixels' in r[1]))).map((r) => r[1].rightOffsetPixels);
  const handed = () => rec.range.filter((r) => Array.isArray(r) && r[0] === 'ts' && 'rightOffsetPixels' in r[1]).map((r) => r[1].rightOffsetPixels);
  it('a phone: 1D keeps the room and a step through every card hands nothing more; 1W and back to 1D are built with it; the Battle chart has none', async () => {
    await open('LEVELS_ABOVE_ONE', { mount: 'battle' });
    expect(roomNow()).toBe(52);
    expect(new Set(seen())).toEqual(new Set([52]));
    const n = rec.range.length;
    for (let i = 0; i < 14 && $('[data-strip-edge="next"]'); i++) await click($('[data-strip-edge="next"]'));
    expect(shownKey()).toBe('levels');
    expect(rec.range.length).toBe(n);
    rec.range.length = 0;
    await click(chartBtn('1W'));
    expect(roomNow()).toBe(52);
    expect(handed()).toEqual([]);
    rec.range.length = 0;
    await click(chartBtn('battle'));
    expect(rec.range.some((r) => Array.isArray(r) && r[0] === 'built')).toBe(true);
    expect(seen()).toEqual([]);
    rec.range.length = 0;
    await click(chartBtn('1D'));
    expect(roomNow()).toBe(52);
    expect(handed()).toEqual([]);
  }, 30_000);
  it('LV-7 (no levels) and a record without the card: no plan room — the marks\' room only (SE-3, build prompt of 4 Dec 2026)', async () => {
    const body = structuredClone(RB.LEVELS_ABOVE_ONE);
    body.read.facts.ATR = null;
    await open('LEVELS_ABOVE_ONE', { body });
    expect($('[data-strip-tab="levels"]')).toBeTruthy();
    expect(new Set(seen())).toEqual(new Set([MARKS_ROOM]));
    remount();
    await open('VALID_BREAKOUT');
    expect(new Set(seen())).toEqual(new Set([MARKS_ROOM]));
  }, 30_000);
  it('a wide screen: the room whether or not the card is in view', async () => {
    globalThis.IntersectionObserver = IOStub;
    await open('LEVELS_ABOVE_ONE', { width: 1024 });
    expect('plan' in scene()).toBe(false);
    expect(roomNow()).toBe(52);
  }, 30_000);
});

describe('LV-10 / FA-2 — a wide screen: the card under the chart, its lines while any part of it is in view', () => {
  beforeEach(() => { globalThis.IntersectionObserver = IOStub; });
  const see = async (ratio) => {
    const o = io.list.filter((x) => !x.off).at(-1);
    expect(o).toBeTruthy();
    expect(o.els[0]).toBe($('[data-chart-levels-wide]'));
    await act(async () => { o.cb([{ isIntersecting: ratio > 0, intersectionRatio: ratio, target: o.els[0] }]); });
    await flush();
  };

  it('browse at 1024: the card sits in the plot cell after the chart, never in the column or the strip; no plan until any of it shows; with any part in view the plan and marks 4 and 5 lit (with a tapped rule\'s marks); none of it, gone', async () => {
    await open('LEVELS_ABOVE_ONE', { width: 1024 });
    const wide = $('[data-chart-levels-wide]');
    expect(wide).toBeTruthy();
    expect(wide.getAttribute('aria-label')).toBe(C.levels.label);
    expect(wide.parentElement.matches('[data-chart-read-plot]')).toBe(true);
    expect(wide.previousElementSibling).toBeTruthy();
    expect(wide.querySelector('[data-strip-card-kind="levels"]').dataset.levelsState).toBe('full');
    expect($('[data-chart-read-column] [data-strip-card-kind="levels"]')).toBeNull();
    expect($('[data-strip-tab="levels"]')).toBeNull();
    expect(wide.querySelector('[data-levels-cite="4"]')).toBeTruthy();
    // Not yet in view.
    expect('plan' in scene()).toBe(false);
    expect(litNs()).not.toContain(5);
    // FA-2: a sliver of the card (2 %) is enough
    await see(0.02);
    expect(scene().plan).toMatchObject({ stop: LV.LEVELS_ABOVE_ONE.stop, target: LV.LEVELS_ABOVE_ONE.target });
    expect(litNs()).toEqual(expect.arrayContaining([4, 5]));
    expect(tags()).toEqual(expect.arrayContaining([formatPriceBare(LV.LEVELS_ABOVE_ONE.stop), formatPriceBare(LV.LEVELS_ABOVE_ONE.target)]));
    // A tapped rule's marks light with the card's.
    const row = $$('[data-check-row]').find((r) => r.querySelector('[data-mark-number="1"]'));
    if (row) {
      await click(row);
      expect(litNs()).toEqual(expect.arrayContaining([1, 4, 5]));
    }
    await see(0.49);
    expect(scene().plan).toBeTruthy(); // under half, still in view (FA-2)
    await see(0);
    expect('plan' in scene()).toBe(false);
    expect(litNs()).not.toContain(5);
    // the observer is asked at the card's first pixel (threshold 0), so the sliver is reported
    expect(io.list.filter((x) => !x.off).at(-1).opts.threshold).toEqual(expect.arrayContaining([0]));
  }, 30_000);

  // Review L1-5: a card edge to edge with the view is reported intersecting at ratio 0, and scrolling it further in crosses no
  // threshold of [0], so no further entry comes — the plan must follow isIntersecting alone.
  it('review L1-5: the card reported intersecting at ratio 0 (edge to edge with the view) — the plan drawn, and gone when it leaves', async () => {
    await open('LEVELS_ABOVE_ONE', { width: 1024 });
    const o = io.list.filter((x) => !x.off).at(-1);
    expect('plan' in scene()).toBe(false);
    await act(async () => { o.cb([{ isIntersecting: true, intersectionRatio: 0, target: o.els[0] }]); });
    await flush();
    expect(scene().plan).toMatchObject({ stop: LV.LEVELS_ABOVE_ONE.stop, target: LV.LEVELS_ABOVE_ONE.target });
    expect(litNs()).toEqual(expect.arrayContaining([4, 5]));
    await act(async () => { o.cb([{ isIntersecting: false, intersectionRatio: 0, target: o.els[0] }]); });
    await flush();
    expect('plan' in scene()).toBe(false);
  }, 30_000);

  it('a battle mount at 1024: on 1D the card\'s plan while in view; on the Battle chart the card is plain and nothing is drawn', async () => {
    await open('LEVELS_ABOVE_ONE', { width: 1024, mount: 'battle' });
    await see(1);
    expect(scene().plan).toBeTruthy();
    await click(chartBtn('battle'));
    const card = $('[data-chart-levels-wide] [data-strip-card-kind="levels"]');
    expect(card).toBeTruthy();
    expect(card.querySelector('[data-levels-cite]')).toBeNull();
    expect('plan' in scene()).toBe(false);
    expect(litNs()).toEqual([]);
  }, 30_000);
});

describe('LV-5 — the line from today\'s price, through the modal', () => {
  it('between the levels, at and below the stop, at and above the target: each line in turn, and the card\'s numbers never move; never "live"', async () => {
    const lv = LV.LEVELS_ABOVE_ONE;
    const s = Number(formatPriceBare(lv.stop));
    const t = Number(formatPriceBare(lv.target));
    const mid = Number(((s + t) / 2).toFixed(2));
    const cases = [
      [mid, C.levels.fromToday(`$${mid.toFixed(2)}`, formatRatio((lv.target - mid) / (mid - lv.stop)))],
      [s, C.levels.todayStopped(`$${s.toFixed(2)}`)],
      [Number((s - 1.13).toFixed(2)), C.levels.todayStopped(`$${(s - 1.13).toFixed(2)}`)],
      [t, C.levels.todayReached(`$${t.toFixed(2)}`)],
      [Number((t + 2.61).toFixed(2)), C.levels.todayReached(`$${(t + 2.61).toFixed(2)}`)],
    ];
    let first = null;
    for (const [price, line] of cases) {
      if (first) remount();
      await open('LEVELS_ABOVE_ONE', { price });
      await toLevelsCard();
      const card = shownCard();
      expect(card.querySelector('[data-levels-today]')?.textContent, String(price)).toBe(line);
      const numbers = ['[data-levels-row="stop"]', '[data-levels-row="target"]', '[data-levels-ratio-row]'].map((sel) => card.querySelector(sel).textContent);
      if (first) expect(numbers, String(price)).toEqual(first); else first = numbers;
      expect(card.textContent).not.toMatch(/\blive\b/i);
    }
  }, 60_000);
});

describe('LV-1 — who sees the card', () => {
  // VW-1 (build prompt of 4 Dec 2026) replaced V1.3's reading here: the read's own answer under CHART_READ_MODE
  // 'allowlist' is no longer the levels' yes — only the viewer's verdict is.
  it("'allowlist' under CHART_READ_MODE 'allowlist': the read shown is not the list's yes — the viewer's verdict decides (VW-1)", async () => {
    FLAG.levels = 'allowlist'; FLAG.read = 'allowlist';
    VIEWER.yes = false;
    await open('LEVELS_ABOVE_ONE');
    expect($('[data-strip-tab]')).toBeTruthy(); // the premise: the read shows its checks
    expect($('[data-strip-tab="levels"]')).toBeNull();
    expect('plan' in scene()).toBe(false);
    remount();
    VIEWER.yes = true;
    await open('LEVELS_ABOVE_ONE');
    expect($('[data-strip-tab="levels"]')).toBeTruthy();
  }, 30_000);
  it("'allowlist' under CHART_READ_MODE 'on': the viewer's verdict decides — no without it, yes with it; 'off': no one", async () => {
    FLAG.levels = 'allowlist'; FLAG.read = 'on';
    VIEWER.yes = false;
    await open('LEVELS_ABOVE_ONE');
    expect($('[data-strip-tab]')).toBeTruthy();
    expect($('[data-strip-tab="levels"]')).toBeNull();
    remount();
    VIEWER.yes = true;
    await open('LEVELS_ABOVE_ONE');
    expect($('[data-strip-tab="levels"]')).toBeTruthy();
    remount();
    FLAG.levels = 'off';
    await open('LEVELS_ABOVE_ONE');
    expect($('[data-strip-tab]')).toBeTruthy();
    expect($('[data-strip-tab="levels"]')).toBeNull();
    expect('plan' in scene()).toBe(false);
  }, 30_000);
  // Review LB3-1 (refuter LBV3-1): every other 'off' row ran under the read 'on'; main ships the read 'allowlist', where
  // (V1.3) the read's own answer was the list's yes — so an 'off' read as 'allowlist' there passed every row.
  it("'off' under CHART_READ_MODE 'allowlist' (main's read), the viewer on the list: no card, no tab, no plan, no wide card (review LB3-1)", async () => {
    FLAG.levels = 'off'; FLAG.read = 'allowlist'; VIEWER.yes = true;
    await open('LEVELS_ABOVE_ONE');
    expect($('[data-strip-tab]')).toBeTruthy(); // the premise: the read shows its checks
    expect($('[data-strip-tab="levels"]')).toBeNull();
    expect('plan' in scene()).toBe(false);
    remount();
    await open('LEVELS_ABOVE_ONE', { width: 1024 });
    expect($('[data-check-row]')).toBeTruthy(); // the premise: the column
    expect($('[data-chart-levels-wide]')).toBeNull();
    expect('plan' in scene()).toBe(false);
  }, 30_000);
});

describe("BC-5 / SB-8 under V1.3 — on a battle mount the only stop in the Chart view is the setup's levels card", () => {
  const STOP = /\b(stop|stop-loss|stoploss)\b/i;
  const stopsOutsideTheCard = () => {
    const card = (el) => el.parentElement?.closest('[data-strip-card-kind="levels"]');
    const out = [];
    for (const sel of ['[data-shell-header]', '[data-shell-scroll="chart"]', '[data-sheet-actions]']) {
      const el = $(sel);
      if (!el) continue;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const n = w.currentNode; if (STOP.test(n.nodeValue) && !card(n)) out.push(n.nodeValue.trim()); }
    }
    return out;
  };
  it('a phone and a wide screen: the card says Stop; nothing else does, and no price line the chart draws is titled stop', async () => {
    await open('LEVELS_ABOVE_ONE', { mount: 'battle' });
    await toLevelsCard();
    expect(shownCard().textContent).toContain(C.levels.stop);
    expect(stopsOutsideTheCard()).toEqual([]);
    expect(rec.lines.map((l) => l.title ?? '').filter((s) => STOP.test(s))).toEqual([]);
    remount();
    await open('LEVELS_ABOVE_ONE', { mount: 'battle', width: 1024 });
    expect($('[data-chart-levels-wide]').textContent).toContain(C.levels.stop);
    expect(stopsOutsideTheCard()).toEqual([]);
    expect(rec.lines.map((l) => l.title ?? '').filter((s) => STOP.test(s))).toEqual([]);
  }, 30_000);
});
