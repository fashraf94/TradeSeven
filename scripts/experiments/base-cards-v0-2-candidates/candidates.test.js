// scripts/experiments/base-cards-v0-2-candidates/candidates.test.js
//
// Two v0.2 candidates for the base cards, tested on an earlier stretch: the stretch and the data edge (stretch.mjs), the
// three entry tests (entry.mjs), results inside the hold (calendar.mjs), the counting and the eight readings
// (counting.mjs), and the report's tables (render.mjs). No network, no store, no model.

import { describe, it, expect } from 'vitest';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { sessionAfter } from '../../../api/_utils/practiceField/windows.js';
import { windowBarStart } from '../base-cards-first-measurement/prices.mjs';
import { levelsOf } from '../base-cards-first-measurement/cards.mjs';
import { followTrade, holdingSessions, stopDistanceBandOf } from '../base-cards-ten-session-replay/follow.mjs';
import { TOO_FEW } from '../base-cards-ten-session-replay/tally.mjs';
import { stretchOf, liquidationOf, cutDaily, cutCandles, calendarWindows, sessionsBefore, dailyFromOf, BOUND } from './stretch.mjs';
import { stopFloorPasses, aboveAveragePasses, entryTests, STOP_FLOOR_ATR } from './entry.mjs';
import { rowOf, rowsOfResponse, reflectedAt, resultsInsideHold, calendarIndex, fetchCalendar, calendarSymbolOf, CAP_CALENDAR } from './calendar.mjs';
import { measuresOf, setsOf, onePerStockSetsOf, readingsOf, lostBeyondPlan, combined, supportOf, groupCountsOf, GROUPS, LINES } from './counting.mjs';
import { renderReportTables } from './render.mjs';
import { todaysList } from './run.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CARD = { C: 100, L: 98, A: 1.6, H: 104 }; // S 97.60 exactly, T 104
const S_CARD = 97.6;

// ── The stretch ──────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the stretch and the data edge (prompt §3, as the founder ruled on 5 Dec 2026)', () => {
  const st = stretchOf();
  it('ends at the last night whose settlement sale falls before 15 June: 27 May, settling 12 June; 28 May would settle on 15 June', () => {
    expect(st.lastNight).toBe('2026-05-27');
    expect(st.lastLiquidation).toBe('2026-06-12');
    expect(st.lastLiquidation < BOUND).toBe(true);
    expect(st.nextNight).toBe('2026-05-28');
    expect(st.nextNightLiquidation).toBe('2026-06-15');
    expect(st.edge).toBe('2026-06-12');
  });
  it('holds every night the calendar of record can name, consecutive, from 2 Jan: 100 of the prompt\'s 119', () => {
    expect(st.named).toBe(100);
    expect(st.shortBy).toBe(19);
    expect(st.nights[0]).toBe('2026-01-02');
    expect(st.nights[st.nights.length - 1]).toBe('2026-05-27');
    for (let i = 1; i < st.nights.length; i += 1) expect(sessionAfter(st.nights[i - 1], 1)).toBe(st.nights[i]);
  });
  it('no night after the stretch\'s end: every night\'s settlement sale falls before the bound', () => {
    for (const n of st.nights) {
      expect(n <= st.lastNight).toBe(true);
      expect(liquidationOf(n) < BOUND).toBe(true);
    }
  });
  it('a smaller cap takes the last nights, still ending at the last night', () => {
    const s10 = stretchOf({ max: 10 });
    expect(s10.nights).toHaveLength(10);
    expect(s10.nights[9]).toBe('2026-05-27');
    expect(s10.nights).toEqual(st.nights.slice(-10));
  });
  it('the daily range starts 160 calendar days before the first night (the first measurement\'s lookback)', () => {
    expect(dailyFromOf('2026-01-02')).toBe('2025-07-26');
  });
  it('cuts daily rows after the edge and keeps the rest unchanged', () => {
    const rows = [{ date: '2026-06-15', close: 9 }, { date: '2026-06-13', close: 8 }, { date: '2026-06-12', close: 7 }, { date: '2026-06-11', close: 6 }];
    expect(cutDaily(rows, '2026-06-12')).toEqual([{ date: '2026-06-12', close: 7 }, { date: '2026-06-11', close: 6 }]);
    expect(sessionsBefore(rows, '2026-06-12')).toBe(1);
  });
  it('cuts 5-minute bars by their Eastern date: an evening bar of the edge stays, a bar on the bound goes', () => {
    const bars = [
      { datetime: '2026-06-12 19:55:00', close: 1 }, // 3:55 pm Eastern on the edge
      { datetime: '2026-06-13 00:30:00', close: 2 }, // 8:30 pm Eastern on the edge
      { datetime: '2026-06-15 13:30:00', close: 3 }, // 9:30 am Eastern on the bound
    ];
    expect(cutCandles(bars, '2026-06-12').map((b) => b.close)).toEqual([1, 2]);
    expect(cutCandles(null, '2026-06-12')).toBe(null);
  });
  it('the calendar\'s windows are 7 days, contiguous, from the first night to the edge: 24 of them, under the cap of 30', () => {
    const w = calendarWindows(st.first, st.edge);
    expect(w).toHaveLength(24);
    expect(w.length <= CAP_CALENDAR).toBe(true);
    expect(w[0].from).toBe('2026-01-02');
    expect(w[w.length - 1].to).toBe('2026-06-12');
    for (let i = 1; i < w.length; i += 1) expect(Date.parse(`${w[i].from}T12:00:00Z`) - Date.parse(`${w[i - 1].to}T12:00:00Z`)).toBe(86_400_000);
    for (const x of w) expect((Date.parse(`${x.to}T12:00:00Z`) - Date.parse(`${x.from}T12:00:00Z`)) / 86_400_000 <= 6).toBe(true);
  });
  it('today\'s list is the first measurement\'s, restated', () => {
    // The first measurement's run.mjs starts with a shebang and is not imported here: its expression is pinned by text.
    const LIST_EXPR = '[...new Set(CANDIDATE_UNIVERSE.map(normSymbol).filter((s) => s !== null && isUniverseStock(s)))].sort()';
    expect(readFileSync(path.join(HERE, '..', 'base-cards-first-measurement', 'run.mjs'), 'utf8')).toContain(`return ${LIST_EXPR};`);
    expect(readFileSync(path.join(HERE, 'run.mjs'), 'utf8')).toContain(`export const todaysList = () => ${LIST_EXPR};`);
    expect(todaysList().length).toBe(131);
  });
});

// ── The entry tests ──────────────────────────────────────────────────────────────────────────────────────────────────

describe('the three entry tests (prompt §2), exact', () => {
  // S = 0.25 − 0.25 × 0.2 = 0.2 exactly; 0.5 × A = 0.1. In floats 0.3 − 0.2 = 0.09999999999999998 < 0.1.
  const TINY = { C: 0.28, L: 0.25, A: 0.2, H: 0.5 };
  const sTiny = levelsOf(TINY).exact.s;
  it('F: equality passes, even where a float subtraction falls a hair short', () => {
    expect(0.3 - 0.2 < 0.5 * 0.2).toBe(true); // the float trap the exact test avoids
    expect(stopFloorPasses({ P: 0.3, exactS: sTiny, A: 0.2 })).toBe(true);
    expect(stopFloorPasses({ P: 0.29999, exactS: sTiny, A: 0.2 })).toBe(false);
    expect(STOP_FLOOR_ATR).toBe(0.5);
  });
  it('F: on the card\'s example, 0.5 × 1.6 = 0.8 above 97.60 is 98.40: 98.40 passes, 98.39 fails', () => {
    const s = levelsOf(CARD).exact.s;
    expect(stopFloorPasses({ P: 98.4, exactS: s, A: 1.6 })).toBe(true);
    expect(stopFloorPasses({ P: 98.39, exactS: s, A: 1.6 })).toBe(false);
  });
  it('F skips exactly the replay\'s closest stop band (under half a range), on a grid of prices', () => {
    const s = levelsOf(CARD).exact.s;
    for (let p = 97.61; p < 100.5; p = Math.round((p + 0.01) * 100) / 100) {
      expect(stopFloorPasses({ P: p, exactS: s, A: 1.6 })).toBe(stopDistanceBandOf({ fill: p, exactS: s, A: 1.6 }) !== 'under_0_5');
    }
  });
  it('A: equality fails; above passes; below fails', () => {
    expect(aboveAveragePasses({ P: 4.77, sma20: 4.77 })).toBe(false);
    expect(aboveAveragePasses({ P: 4.78, sma20: 4.77 })).toBe(true);
    expect(aboveAveragePasses({ P: 4.76, sma20: 4.77 })).toBe(false);
    expect(aboveAveragePasses({ P: 0.3, sma20: 0.1 + 0.2 })).toBe(false); // 0.30000000000000004 is above 0.3 exactly
  });
  const check = (P, closeCls = 'qualifies', fwCls = 'qualifies') => ({ levels: 'measurable', close: { cls: closeCls }, firstWindow: { cls: fwCls, price: P } });
  it('a plan that is not a baseline trade is no trade under any run', () => {
    expect(entryTests({ check: check(100, 'under_1_to_1'), facts: CARD, sma20: 99 })).toMatchObject({ baseline: false, F: false, A: false });
    expect(entryTests({ check: check(100, 'qualifies', 'under_1_to_1'), facts: CARD, sma20: 99 })).toMatchObject({ baseline: false, F: false, A: false });
    expect(entryTests({ check: check(null, 'qualifies', 'no_price'), facts: CARD, sma20: 99 }).cls.kind).toBe('no_entry_price');
  });
  it('a baseline trade gets both candidates\' verdicts at its 10:00 price', () => {
    expect(entryTests({ check: check(100), facts: CARD, sma20: 99 })).toMatchObject({ baseline: true, F: true, A: true, P: 100 });
    expect(entryTests({ check: check(98), facts: CARD, sma20: 99 })).toMatchObject({ baseline: true, F: false, A: false, P: 98 });
    expect(entryTests({ check: check(100), facts: CARD, sma20: 100 })).toMatchObject({ baseline: true, F: true, A: false });
  });
  it('a baseline trade without the signal day\'s SMA20 stops the run (a definition that cannot be built)', () => {
    expect(() => entryTests({ check: check(100), facts: CARD, sma20: null })).toThrow(/stop and ask/);
  });
});

// ── Followed on paper ────────────────────────────────────────────────────────────────────────────────────────────────

const E = '2026-03-02'; // a Monday; session 11 is 16 Mar
const sess = (k) => sessionAfter(E, k);
function payloadOf(closes) {
  return closes.map((c, k) => ({ date: sess(k), open: c, high: c, low: c, close: c, adjusted_close: c, volume: 1000 })).reverse();
}
function candlesOf(prices) {
  return prices.map((p, k) => (p == null ? null : { datetime: new Date(windowBarStart(sess(k), 'open30')).toISOString().replace('T', ' ').slice(0, 19), open: p, high: p, low: p, close: p, volume: 1 })).filter(Boolean);
}
const flat = (v, n = 13) => Array.from({ length: n }, () => v);

describe('a skipped entry is still followed on paper (prompt §2)', () => {
  it('a trade F skips (its stop under half a range away) is the baseline\'s own trade, and its result sits in F\'s skipped column', () => {
    const closes = flat(98.2); closes[3] = 97.5;
    const fw = flat(98.2); fw[4] = 97.0;
    const trade = followTrade({ entrySession: E, fill: 98, facts: CARD, payload: payloadOf(closes), candles: candlesOf(fw), L: '2026-06-12', basisChangedOn: () => false });
    expect(trade.status).toBe('finished');
    expect(trade.exit).toMatchObject({ kind: 'stop', price: 97 });
    const t = entryTests({ check: { levels: 'measurable', close: { cls: 'qualifies' }, firstWindow: { cls: 'qualifies', price: 98 } }, facts: CARD, sma20: 97.9 });
    expect(t).toMatchObject({ baseline: true, F: false, A: true });
    const item = { plan: { group: 'field', book: null, night: '2026-02-27', symbol: 'XYZ', key: '2026-02-27|XYZ' }, trade, extra: { facts: CARD, fundReturn: 0, entry: { F: t.F, A: t.A }, hold: { cls: 'outside' } } };
    const s = setsOf([item]);
    expect(s.F).toHaveLength(0);
    expect(s.skippedF).toEqual([item]);
    const m = measuresOf(s.skippedF);
    expect(m.finished).toBe(1);
    expect(m.perRisk.median).toBeCloseTo((97 - 98) / (98 - S_CARD), 10);
    expect(m.pct.median).toBeCloseTo(97 / 98 - 1, 12);
  });
  it('the last night\'s trade finishes inside the edge, and nothing after the edge changes it', () => {
    const entry = sessionAfter('2026-05-27', 1);
    expect(entry).toBe('2026-05-28');
    const days = [...holdingSessions(entry), '2026-06-12', '2026-06-15', '2026-06-16'];
    expect(days.slice(10)).toEqual(['2026-06-11', '2026-06-12', '2026-06-15', '2026-06-16']);
    const rowsOf = (after) => days.map((d, k) => { const c = d > '2026-06-12' ? after : 100 + k / 10; return { date: d, open: c, high: c, low: c, close: c, adjusted_close: c, volume: 1 }; }).reverse();
    const barsOf = (after) => days.map((d) => ({ datetime: new Date(windowBarStart(d, 'open30')).toISOString().replace('T', ' ').slice(0, 19), open: 1, high: 1, low: 1, close: d > '2026-06-12' ? after : 101, volume: 1 }));
    const run = (after) => followTrade({ entrySession: entry, fill: 100, facts: CARD, payload: cutDaily(rowsOf(after), '2026-06-12'), candles: cutCandles(barsOf(after), '2026-06-12'), L: '2026-06-12', basisChangedOn: () => false });
    const a = run(5);
    expect(a.status).toBe('finished');
    expect(a.exit).toMatchObject({ kind: 'deadline', session: '2026-06-11' });
    expect(a.exit.settlementSale).toMatchObject({ session: '2026-06-12', source: 'first_window', price: 101 });
    expect(JSON.stringify(run(500))).toBe(JSON.stringify(a));
  });
});

// ── Results inside the hold ──────────────────────────────────────────────────────────────────────────────────────────

describe('results inside the hold (prompt §4), the frozen boundary rule', () => {
  it('reads EODHD\'s rows with the product\'s translateTiming; a class-share dot travels as a dash', () => {
    expect(rowOf({ code: 'AAPL.US', report_date: '2026-03-03', before_after_market: 'BeforeMarket' })).toEqual({ symbol: 'AAPL', date: '2026-03-03', timing: 'BMO' });
    expect(rowOf({ code: 'AAPL.US', report_date: '2026-03-03', before_after_market: 'AfterMarket' }).timing).toBe('AMC');
    expect(rowOf({ code: 'AAPL.US', report_date: '2026-03-03', before_after_market: null }).timing).toBe('');
    expect(rowOf({ code: 'SGE.F', report_date: '2026-03-03' })).toBe(null);
    expect(rowOf({ code: 'BRK-B.US', report_date: '2026-03-03' }).symbol).toBe(calendarSymbolOf('BRK.B'));
    expect(rowsOfResponse({ earnings: [1] })).toEqual([1]);
    expect(rowsOfResponse([2])).toEqual([2]);
    expect(rowsOfResponse({ x: 1 })).toBe(null);
  });
  it('a report reaches the price at one session\'s open, or two when its timing is unknown', () => {
    expect(reflectedAt('2026-03-03', 'BMO')).toEqual(['2026-03-03']);
    expect(reflectedAt('2026-03-03', 'AMC')).toEqual(['2026-03-04']);
    expect(reflectedAt('2026-03-03', '')).toEqual(['2026-03-03', '2026-03-04']);
    expect(reflectedAt('2026-03-07', 'BMO')).toEqual(['2026-03-09']); // a Saturday
  });
  // A stopped trade: entry E (session 1, Mon 2 Mar), closed below S on session 4 (Thu 5 Mar), sold 10:00 session 5 (Fri 6 Mar).
  const stopTrade = { status: 'finished', entrySession: E, exit: { kind: 'stop', session: sess(4) } };
  const deadlineTrade = { status: 'finished', entrySession: E, exit: { kind: 'deadline', session: sess(10) } };
  const full = (from, to) => calendarIndex({ plan: [{ label: 'w', from, to }], windows: { w: { from, to, rows: [], datesAny: (() => { const o = []; for (let d = from; d <= to; d = new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)) o.push(d); return o; })() } } });
  const idx = full('2026-02-27', '2026-03-20');
  const one = (date, timing, trade = stopTrade) => resultsInsideHold({ night: '2026-02-27', trade, rows: [{ symbol: 'X', date, timing }], index: idx });
  it.each([
    ['entry day, before the open: priced in before the 10:00 fill', sess(0), 'BMO', stopTrade, 'outside', null],
    ['entry day, after the close', sess(0), 'AMC', stopTrade, 'inside', 2],
    ['a day strictly between, any timing', sess(2), '', stopTrade, 'inside', 3],
    ['a weekend between: the next session', '2026-03-07', 'AMC', deadlineTrade, 'inside', 6],
    ['the stop sale\'s day, before the open: it moved the 10:00 sale', sess(4), 'BMO', stopTrade, 'inside', 5],
    ['the stop sale\'s day, after the close', sess(4), 'AMC', stopTrade, 'outside', null],
    ['the due day, before the open: it moved the due close', sess(10), 'BMO', deadlineTrade, 'inside', 11],
    ['the due day, after the close', sess(10), 'AMC', deadlineTrade, 'outside', null],
    ['no timing on the entry day', sess(0), '', stopTrade, 'timing_unknown', null],
    ['no timing on the exit day', sess(4), '', stopTrade, 'timing_unknown', null],
    ['the signal night, after the close: reaches the entry session\'s open', '2026-02-27', 'AMC', stopTrade, 'outside', null],
  ])('%s', (_, date, timing, trade, cls, session) => {
    const r = one(date, timing, trade);
    expect(r.cls).toBe(cls);
    expect(r.session).toBe(session);
  });
  it('a failed window or a session with no rows leaves "calendar unknown", unless a report inside was found', () => {
    const failed = calendarIndex({ plan: [{ label: 'a', from: '2026-02-27', to: '2026-03-03' }, { label: 'b', from: '2026-03-04', to: '2026-03-20' }], windows: { b: { from: '2026-03-04', to: '2026-03-20', rows: [], datesAny: ['2026-03-04', '2026-03-05', '2026-03-06'] } } });
    expect(resultsInsideHold({ night: '2026-02-27', trade: stopTrade, rows: [], index: failed }).cls).toBe('calendar_unknown');
    expect(resultsInsideHold({ night: '2026-02-27', trade: stopTrade, rows: [{ symbol: 'X', date: sess(3), timing: 'BMO' }], index: failed }).cls).toBe('inside');
    const gappy = calendarIndex({ plan: [{ label: 'w', from: '2026-02-27', to: '2026-03-20' }], windows: { w: { from: '2026-02-27', to: '2026-03-20', rows: [], datesAny: ['2026-03-02', '2026-03-03', '2026-03-05', '2026-03-06'] } } });
    expect(resultsInsideHold({ night: '2026-02-27', trade: stopTrade, rows: [], index: gappy }).cls).toBe('calendar_unknown'); // 4 Mar has no row
    expect(resultsInsideHold({ night: '2026-02-27', trade: stopTrade, rows: [], index: idx }).cls).toBe('outside');
  });
  it('the fetch checks its cap before any request, never asks a window twice, and counts a failure', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'v02cal-'));
    const plan = [{ label: 'a', from: '2026-03-02', to: '2026-03-08' }, { label: 'b', from: '2026-03-09', to: '2026-03-15' }];
    let calls = 0;
    const request = async (url) => { calls += 1; return url.includes('from=2026-03-09') ? { ok: false, status: 500 } : { ok: true, json: async () => ({ earnings: [{ code: 'X.US', report_date: '2026-03-03', before_after_market: 'AfterMarket' }, { code: 'Y.F', report_date: '2026-03-04' }] }) }; };
    const sat = () => Date.parse('2026-03-07T18:00:00Z');
    await expect(fetchCalendar({ plan, dir, apiKey: 'k', cap: 1, request, now: sat })).rejects.toThrow(/above the cap/);
    expect(calls).toBe(0);
    const out = await fetchCalendar({ plan, dir, apiKey: 'k', request, now: sat });
    expect(calls).toBe(2);
    expect(out.failed).toEqual(['b']);
    expect(out.windows.a.rows).toEqual([{ symbol: 'X', date: '2026-03-03', timing: 'AMC' }]);
    expect(out.windows.a.datesAny).toEqual(['2026-03-03', '2026-03-04']);
    const again = await fetchCalendar({ plan, dir, apiKey: 'k', request, now: sat });
    expect(calls).toBe(2);
    expect(again.failed).toEqual(['b']);
    expect(JSON.parse(readFileSync(path.join(dir, 'calendar-requests.json'), 'utf8')).log.map((e) => e.outcome)).toEqual(['rows:2', 'failed:HTTP 500']);
    expect(existsSync(path.join(dir, 'calendar.lock'))).toBe(false);
    expect(readFileSync(path.join(dir, 'calendar', 'a.json'), 'utf8')).not.toMatch(/api_token|k&/);
  });
});

// ── The counting and the readings ────────────────────────────────────────────────────────────────────────────────────

let seq = 0;
/** A finished item with a chosen percent return against the fund, entry verdicts and exit. */
function item({ vs = 0, F = true, A = true, stop = false, exit = null, symbol = null, entry = '2026-03-02', exitSession = null, fundReturn = 0 } = {}) {
  seq += 1;
  const fill = 100;
  const price = exit ?? fill * (1 + vs + fundReturn);
  const t = {
    status: 'finished', fill, entrySession: entry, S: S_CARD, r: (price - fill) / (fill - S_CARD), stopDistanceBand: F ? '0_5_to_1' : 'under_0_5',
    exit: stop ? { kind: 'stop', session: exitSession ?? sessionAfter(entry, 3), moment: 'first_window', price } : { kind: 'deadline', session: exitSession ?? sessionAfter(entry, 10), moment: 'close', price, settlementSale: { session: sessionAfter(entry, 11) } },
  };
  return { plan: { group: 'field', book: null, night: '2026-02-27', symbol: symbol ?? `S${seq}`, key: `k${seq}` }, trade: t, extra: { facts: CARD, fundReturn, entry: { F, A }, hold: { cls: 'outside', session: null } } };
}
const many = (n, o) => Array.from({ length: n }, () => item(o));

describe('the measures (prompt §5)', () => {
  it('a stopped trade loses more than 1.5 times its planned risk only strictly beyond, decided exactly', () => {
    // planned risk 100 − 97.6 = 2.4; 1.5 × 2.4 = 3.6: an exit at 96.4 is exactly at the line
    expect(lostBeyondPlan(item({ stop: true, exit: 96.4 }))).toBe(false);
    expect(lostBeyondPlan(item({ stop: true, exit: 96.39 }))).toBe(true);
    expect(lostBeyondPlan(item({ stop: false, exit: 90 }))).toBe(false);
  });
  it('the headline is the trade\'s percent return minus its fund\'s; a trade without a fund return is counted apart', () => {
    const xs = [item({ vs: 0.01 }), item({ vs: -0.03 }), { ...item({ vs: 0.5 }), extra: { ...item().extra, fundReturn: null } }];
    const m = measuresOf(xs);
    expect(m.vsFund.n).toBe(2);
    expect(m.vsFund.missing).toBe(1);
    expect(m.vsFund.median).toBeCloseTo(-0.01, 12);
    expect(m.vsFund.average.tooFew).toBe(true);
  });
  it('an average over 19 values is too few to tell; over 20 it is a number with a range', () => {
    expect(measuresOf(many(19, { vs: 0.01 })).vsFund.average.tooFew).toBe(true);
    const m = measuresOf(many(20, { vs: 0.01 }));
    expect(m.vsFund.average.tooFew).toBe(false);
    expect(m.vsFund.average.mean).toBeCloseTo(0.01, 12);
    expect(m.vsFund.average.range).not.toBe(null);
    expect(TOO_FEW).toBe(20);
  });
});

describe('the eight readings, at their lines (prompt §5)', () => {
  it('2 and 3: a gap of exactly 0.25 points is true; just under is not', () => {
    const at = [...many(20, { vs: 0.0125, F: true }), ...many(20, { vs: 0.01, F: false })]; // kept 1.25 pts, baseline 1.125 pts
    const r = readingsOf(at).readings;
    expect(r[3].verdict).toBe('true'); // kept − skipped = 0.25 pts
    expect(r[3].gap).toBeCloseTo(0.0025, 12);
    const under = [...many(20, { vs: 0.0125, F: true }), ...many(20, { vs: 0.01001, F: false })];
    expect(readingsOf(under).readings[3].verdict).toBe('not true');
    const helps = [...many(20, { vs: 0.015, F: true }), ...many(20, { vs: 0.01, F: false })]; // kept 1.5, baseline 1.25
    expect(readingsOf(helps).readings[2]).toMatchObject({ verdict: 'true' });
    expect(readingsOf(helps).readings[2].gap).toBeCloseTo(0.0025, 12);
    expect(LINES.helps).toBe(0.0025);
  });
  it('1: baseline below zero against the fund is true; zero is not', () => {
    expect(readingsOf(many(20, { vs: -0.001 })).readings[1].verdict).toBe('true');
    expect(readingsOf(many(20, { vs: 0 })).readings[1].verdict).toBe('not true');
    expect(readingsOf(many(19, { vs: -0.001 })).readings[1].verdict).toBe('too few to tell');
  });
  it('4: a share exactly 10 points lower under F is true; 5 points is not', () => {
    // baseline stopped: 20 F-kept (10 beyond) + 20 F-skipped (14 beyond) = 24 of 40 (60%); F: 10 of 20 (50%)
    const keptBeyond = [...many(10, { stop: true, exit: 96, F: true }), ...many(10, { stop: true, exit: 97, F: true })];
    const skippedBeyond = [...many(14, { stop: true, exit: 96, F: false }), ...many(6, { stop: true, exit: 97, F: false })];
    const r = readingsOf([...keptBeyond, ...skippedBeyond]).readings[4];
    expect(r).toMatchObject({ verdict: 'true', beyondBase: 24, nBase: 40, beyondKept: 10, nKept: 20 });
    const fewer = [...keptBeyond, ...many(12, { stop: true, exit: 96, F: false }), ...many(8, { stop: true, exit: 97, F: false })]; // 22 of 40 = 55%
    expect(readingsOf(fewer).readings[4].verdict).toBe('not true');
    expect(readingsOf([...many(19, { stop: true, exit: 96 }), ...many(20, { stop: true, exit: 96, F: false })]).readings[4].verdict).toBe('too few to tell');
  });
  it('7: keeping exactly half is true; one fewer is not; under 20 baseline trades is too few', () => {
    const half = [...many(20, { F: true, A: true }), ...many(20, { F: false, A: false })];
    expect(readingsOf(half).readings[7]).toMatchObject({ verdict: 'true', F: { verdict: 'true', nKept: 20, nBase: 40 } });
    const less = [...many(19, { F: true, A: true }), ...many(21, { F: false, A: true })];
    expect(readingsOf(less).readings[7]).toMatchObject({ verdict: 'not true', F: { verdict: 'not true' }, A: { verdict: 'true' } });
    expect(readingsOf(many(19)).readings[7].verdict).toBe('too few to tell');
  });
  it('a combined reading is true only when both parts are, not true when either is not', () => {
    const T = { verdict: 'true' }; const N = { verdict: 'not true' }; const X = { verdict: 'too few to tell' };
    expect(combined([T, T])).toBe('true');
    expect(combined([T, N])).toBe('not true');
    expect(combined([X, N])).toBe('not true');
    expect(combined([T, X])).toBe('too few to tell');
  });
  it('supported needs helps, skips and cost all true; any not true is not supported; else too few to tell', () => {
    const T = { verdict: 'true' }; const N = { verdict: 'not true' }; const X = { verdict: 'too few to tell' };
    expect(supportOf(T, T, T)).toBe('supported');
    expect(supportOf(T, T, N)).toBe('not supported');
    expect(supportOf(N, X, T)).toBe('not supported');
    expect(supportOf(T, X, T)).toBe('too few to tell');
  });
});

describe('one trade per stock, per run (prompt §5)', () => {
  it('a trade the baseline\'s rule blocks becomes the candidate\'s when the candidate skipped the earlier one', () => {
    const first = item({ symbol: 'ZZZ', F: false, entry: '2026-03-02', exitSession: sessionAfter('2026-03-02', 10) });
    const second = item({ symbol: 'ZZZ', F: true, entry: '2026-03-04' });
    const o = onePerStockSetsOf([first, second]);
    expect(o.baseline).toEqual([first]);
    expect(o.F).toEqual([second]);
    expect(o.skippedF).toEqual([first]);
  });
  it('8: a gap whose sign flips under the rule is not true', () => {
    // Every trade: F keeps P's three trades (−2, +5, +5 pts; average +2.67) against the baseline's +2 (Q's 0 pts too):
    // gap +0.67. One per stock: F keeps P's first (−2) against the baseline's P first and Q (−1): gap −1.
    const xs = [];
    for (let i = 0; i < 20; i += 1) {
      xs.push(item({ symbol: `P${i}`, F: true, vs: -0.02, entry: '2026-03-02' }));
      xs.push(item({ symbol: `P${i}`, F: true, vs: 0.05, entry: '2026-03-03' })); // blocked under either run's rule
      xs.push(item({ symbol: `P${i}`, F: true, vs: 0.05, entry: '2026-03-04' })); // blocked too
      xs.push(item({ symbol: `Q${i}`, F: false, vs: 0, entry: '2026-03-02' }));
    }
    const r = readingsOf(xs).readings[8];
    expect(r.F.verdict).toBe('not true');
    expect(Math.sign(r.F.gapAll)).toBe(1);
    expect(Math.sign(r.F.gapOnePerStock)).toBe(-1);
  });
});

describe('the report\'s tables', () => {
  it('render from the counts alone, with the eight readings and both candidates\' verdicts per group', () => {
    const groups = {};
    for (const g of GROUPS) groups[g.id] = { entries: { plans: 1, trade: 1, not_measurable: 0, close_not_qualified: 0, no_entry_price: 0, window_not_qualified: 0, skippedF: 0, skippedA: 0 }, noEntryPriceWhy: {}, ...groupCountsOf(many(25, { vs: 0.01 })) };
    const text = renderReportTables({ groups });
    expect(text).toMatch(/### The eight readings/);
    for (const g of GROUPS) expect(text).toContain(g.label);
    expect(text).toMatch(/\| Group \| Candidate F, the stop floor \| Candidate A, the average check \|/);
    expect(text).not.toMatch(/\bS\d+\b/); // no item's symbol reaches the tables
  });
});
