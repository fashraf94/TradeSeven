// scripts/experiments/stop-room/stopRoom.test.js
//
// Beta task 5.4, room below the stop: the measurement, on trades worked by hand. Every trade goes through the replay's
// own follower (follow.mjs followTrade), so a fixture cannot disagree with the definition it tests. Invented stocks, no
// saved folder, no network, no store.

import { describe, it, expect, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sessionAfter } from '../../../api/_utils/practiceField/windows.js';
import { getPreviousSessionDate } from '../../../api/_utils/marketSchedule.js';
import { toDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { followTrade } from '../base-cards-ten-session-replay/follow.mjs';
import { windowBarStart } from '../base-cards-first-measurement/prices.mjs';
import { rowsOf, stopOf, openingVolumeOf, bySession, stopPathOf, historyThrough } from './stops.mjs';
import * as V from './views.mjs';
import { sharesDown, sizeOfEntry, positionsOf, lossesOf, perShareOf, coveredBy, rulesOf, budgetUsd, BUDGETS, SLOT_CAP_USD, WIDEST_COST, roomInRangesOf } from './sizes.mjs';
import { sideOf, bandTableOf, averageOf, sliceOf, setOf, stopLossOf, SWING_CUTS } from './band.mjs';
import { main, measureAll, mustMatch, tidy, beforeReserved, openAgainstSale, checkLate, checkEarly, readerOf, folderOf, namesIn, OPENING } from './run.mjs';
import { renderTables, partsTable, roomTable, coverageTable, sizeTable, lossTable, lossViewsTable, sideViewsTable, bandTable, sliceTable } from './render.mjs';

// The rows that run the whole measurement draw 20,000 resamples for every range: about 3 s each alone, 5 to 8 s when the
// full suite shares the machine, which is past the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const E = '2026-11-02'; // a Monday; its due session is 16 Nov and its settlement sale 17 Nov
const NIGHT = '2026-10-30';
/** The calendar is slow to ask, and every world asks the same dates: each answer is kept. */
const kept = (f) => { const seen = new Map(); return (...a) => { const k = a.join(); if (!seen.has(k)) seen.set(k, f(...a)); return seen.get(k); }; };
const before = kept((from, n) => (n === 0 ? from : getPreviousSessionDate(before(from, n - 1))));
const at = kept((k, from = E) => (k >= 0 ? sessionAfter(from, k) : before(from, -k)));
const CARD = { C: 100, L: 98, A: 1.6, H: 104 }; // the line at 97.60, the target at 104
const FILL = 100.6; // three dollars above the line
const barStart = kept((session) => windowBarStart(session, 'open30'));
const stamp = (session, back = 0) => new Date(barStart(session) - back * 300_000).toISOString().replace('T', ' ').slice(0, 19);
const PAST = 130;

/**
 * One invented stock: 130 flat sessions at 100 before `entry`, then `closes` from the entry session on. `sale` is the
 * first-window price by session offset (default 100). `past` changes a past day by how many sessions before the entry.
 */
function world({ symbol = 'ZZA', entry = E, facts = CARD, fill = FILL, closes = {}, sale = {}, past = {}, adjusted = (c) => c, volume = 1_000_000, opening = 10_000, groups = ['field'], fundReturn = 0, edge = '2026-12-31', basisChangedOn = () => false } = {}) {
  const daily = [];
  const candles = [];
  for (let k = -PAST; k <= 12; k += 1) {
    const d = at(k, entry);
    const p = past[-k] ?? {};
    const close = k < 0 ? (p.close ?? 100) : (closes[k] ?? 101);
    daily.push({ date: d, open: p.open ?? close, high: Math.max(close, 101), low: p.low ?? Math.min(close, 99.5), close, adjusted_close: adjusted(close, k), volume });
    const first = k < 0 ? (p.firstWindow === undefined ? 100 : p.firstWindow) : (sale[k] === undefined ? 100 : sale[k]);
    for (let back = 5; back >= 1; back -= 1) candles.push({ datetime: stamp(d, back), close: 100, volume: opening });
    if (first !== null) candles.push({ datetime: stamp(d), close: first, volume: opening });
  }
  const trade = { ...followTrade({ entrySession: entry, fill, facts, payload: [...daily].reverse(), candles, L: edge, basisChangedOn }), extra: { atr: facts.A, fundReturn } };
  const night = at(-1, entry);
  const pick = (g) => (groups.includes(g) ? [symbol] : []);
  const record = { night, trend: { watchlist: pick('trend') }, cash: { watchlist: pick('cash') }, popA: [], valid: pick('field'), names: { [symbol]: { facts } } };
  return { key: `${night}|${symbol}`, symbol, trade, record, daily: [...daily].reverse(), candles };
}
/** Rows from several worlds, as run.mjs hands them over. */
function rowsFrom(worlds, more = {}) {
  const by = new Map(worlds.map((w) => [w.symbol, w]));
  const nights = new Map();
  for (const w of worlds) {
    const r = nights.get(w.record.night);
    if (!r) nights.set(w.record.night, structuredClone(w.record));
    else { r.names[w.symbol] = w.record.names[w.symbol]; for (const [a, b] of [[r.trend.watchlist, w.record.trend.watchlist], [r.cash.watchlist, w.record.cash.watchlist], [r.valid, w.record.valid]]) a.push(...b); }
  }
  return rowsOf({ trades: Object.fromEntries(worlds.map((w) => [w.key, w.trade])), records: [...nights.values()], dailyOf: (s) => by.get(s).daily, candlesOf: (s) => by.get(s).candles, fetchedAt: '2026-12-04T23:30:00.000Z', ...more });
}
const one = (o) => rowsFrom([world(o)])[0];
/** A stop that broke at 97 on the third session and sold at 96.2 the next morning: 0.60 below the line, then 0.80 more. */
const LOWER = { closes: { 2: 97 }, sale: { 3: 96.2 } };

describe('one stop: the line, the breaking close, the sale', () => {
  it('a close that broke the line and a sale lower still: 0.60, then 0.80, 1.40 in all', () => {
    const r = one(LOWER);
    expect(r.stop).toMatchObject({ usable: true, breakSession: at(2), breakClose: 97, saleSession: at(3), sale: 96.2 });
    expect(r.stop.part1).toBeCloseTo(0.6, 10);
    expect(r.stop.part2).toBeCloseTo(0.8, 10);
    expect(r.stop.whole).toBeCloseTo(1.4, 10);
    expect(V.inRanges.whole(r)).toBeCloseTo(1.4 / 1.6, 10);
    expect(r.ret).toBeCloseTo(96.2 / 100.6 - 1, 12);
  });
  it('a price that recovered by the sale: the second part is below zero, the whole can be too, and both are kept', () => {
    const r = one({ closes: { 2: 97 }, sale: { 3: 98.1 } });
    expect(r.stop.part1).toBeCloseTo(0.6, 10);
    expect(r.stop.part2).toBeCloseTo(-1.1, 10);
    expect(r.stop.whole).toBeCloseTo(-0.5, 10);
    expect(V.recoveredBySale([r])).toBe(1);
    expect(V.recoveredBySale([one({ closes: { 2: 97 }, sale: { 3: 97.6 } })])).toBe(1); // back AT the line counts
    expect(V.recoveredBySale([one(LOWER)])).toBe(0);
  });
  it('a close exactly at the line is not a stop; one cent below it is', () => {
    expect(one({ closes: { 2: 97.6 } }).stop).toBeNull();
    expect(one({ closes: { 2: 97.59 } }).stop).toMatchObject({ usable: true, breakClose: 97.59 });
  });
  it('the deadline\'s settlement sale is not a stop, even when the due close sat below the line', () => {
    const r = one({ closes: { 10: 97 }, sale: { 11: 95 } });
    expect(r.trade.exit).toMatchObject({ kind: 'deadline', dueCloseBelowStop: true });
    expect(r.stop).toBeNull();
    expect(V.stopsOf([r])).toHaveLength(0);
  });
  it('a sale price that is missing: counted apart with its reason, in no percentile, and never a zero shortfall', () => {
    const w = world({ closes: { 2: 97 }, sale: { 3: null } });
    w.daily.find((d) => d.date === at(3)).open = null;
    const again = { ...w, trade: { ...followTrade({ entrySession: E, fill: FILL, facts: CARD, payload: w.daily, candles: w.candles, L: '2026-12-31', basisChangedOn: () => false }), extra: { atr: 1.6, fundReturn: 0 } } };
    const [r] = rowsFrom([again]);
    expect(r.stop).toEqual({ usable: false, why: 'no_exit_price' });
    expect(V.stopsOf([r])).toHaveLength(0);
    expect(V.setApart([r])).toEqual({ no_exit_price: 1 });
    expect(r.ret).toBeNull();
    const gone = structuredClone(world(LOWER)); gone.trade.exit.price = null;
    expect(rowsFrom([gone])[0].stop).toMatchObject({ usable: false, why: 'no_sale_price' });
  });
  it('a sale at the official open is not a first-window sale: counted apart', () => {
    const r = one({ closes: { 2: 97 }, sale: { 3: null } });
    expect(r.trade.exit).toMatchObject({ kind: 'stop', moment: 'official_open' });
    expect(r.stop).toMatchObject({ usable: false, why: 'sold_outside_the_first_window' });
  });
  it('a changed price basis: the replay ends it ungraded, and it is counted apart, not measured', () => {
    const r = one({ ...LOWER, basisChangedOn: (d) => d === at(3) });
    expect(r.stop).toEqual({ usable: false, why: 'split' });
    expect(one({ ...LOWER, basisChangedOn: (d) => (d === at(3) ? null : false) }).stop).toEqual({ usable: false, why: 'basis_unknown' });
  });
  it('an adjusted close is never a trigger: a breaking close that is not the raw one is counted apart', () => {
    // a later dividend moved every adjusted close down by one: the raw closes never broke the line
    expect(one({ closes: { 2: 98 }, adjusted: (c) => c - 1 }).stop).toBeNull();
    const w = world({ ...LOWER, adjusted: (c) => c - 1 });
    expect(rowsFrom([w])[0].stop).toMatchObject({ usable: true, breakClose: 97 });
    const wrong = structuredClone(w); wrong.trade.path[2].close = 96;
    expect(rowsFrom([wrong])[0].stop).toMatchObject({ usable: false, why: 'breaking_close_not_raw' });
  });
  it('a saved sale that is not the first window\'s price, a path that does not end at the break, a close not below the line: each counted apart', () => {
    const sale = structuredClone(world(LOWER)); sale.trade.exit.price = 96.3;
    expect(rowsFrom([sale])[0].stop).toMatchObject({ usable: false, why: 'sale_not_the_first_window_price' });
    const path = structuredClone(world(LOWER)); path.trade.path.pop();
    expect(rowsFrom([path])[0].stop).toMatchObject({ usable: false, why: 'no_breaking_close' });
    const w = world({ closes: { 2: 97 } });
    expect(stopOf({ trade: w.trade, exactS: toDecimal(97), atr: 1.6, payload: w.daily, sessions5: bySession(w.candles) })).toMatchObject({ usable: false, why: 'close_not_below_the_line' });
    expect(stopOf({ trade: w.trade, exactS: toDecimal(97.6), atr: 0, payload: w.daily, sessions5: bySession(w.candles) })).toMatchObject({ usable: false, why: 'no_average_range' });
  });
  it('a stop very close to the fill: a small plan, a large loss in times the plan, an ordinary one in average ranges', () => {
    const r = one({ ...LOWER, fill: 97.7 });
    expect(r.fill - r.S).toBeCloseTo(0.1, 10);
    expect(-r.trade.r).toBeCloseTo(15, 6);
    expect(V.inRanges.whole(r)).toBeCloseTo(0.875, 10);
  });
  it('a line the levels do not rebuild is refused, not measured', () => {
    const w = world(LOWER); w.record.names.ZZA.facts = { ...CARD, L: 97 };
    expect(() => rowsFrom([w])).toThrow(/does not rebuild its own line/);
  });
});

describe('the date fence: nothing after a sale, and no running trade finished', () => {
  it('a running trade that had already closed below its line stays unfinished: no result, no stop, no price opened', () => {
    const w = world({ ...LOWER, edge: at(5) });
    expect(w.trade).toMatchObject({ status: 'running', stoppedByL: { session: at(2) } });
    const [r] = rowsFrom([w], { dailyOf: () => { throw new Error('opened'); }, candlesOf: () => { throw new Error('opened'); } });
    expect(r).toMatchObject({ status: 'running', stop: null, ret: null, vsFund: null, past: null, openingVolume: null });
    expect(V.stopsOf([r])).toHaveLength(0);
    expect(V.independentOf([r])).toHaveLength(0);
  });
  it('rewriting every price after the sale changes nothing: not a row, not a path', () => {
    const w = world(LOWER);
    const later = structuredClone(w);
    const saleBar = stamp(at(3));
    for (const d of later.daily) if (d.date > at(3)) Object.assign(d, { open: 1, high: 1, low: 1, close: 1, adjusted_close: 1, volume: 1 }); else if (d.date === at(3)) Object.assign(d, { high: 9999, low: 0.01, close: 1, adjusted_close: 1, volume: 1 });
    for (const c of later.candles) if (c.datetime > saleBar) Object.assign(c, { close: 1, volume: 1 });
    expect(stopPathOf(rowsFrom([later])[0], true)).toEqual(stopPathOf(rowsFrom([w])[0], true));
    expect(rowsFrom([later])[0]).toEqual(rowsFrom([w])[0]);
  });
  it('the past facts end at the signal night: the entry session\'s own bar changes none of them', () => {
    const w = world(LOWER);
    const later = structuredClone(w);
    Object.assign(later.daily.find((d) => d.date === E), { open: 50, low: 40, volume: 9 });
    expect(rowsFrom([later])[0].past).toEqual(rowsFrom([w])[0].past);
    expect(historyThrough({ symbol: 'ZZA', payload: w.daily, fetchedAt: '2026-12-04T23:30:00.000Z', through: NIGHT }).history.byDate.has(E)).toBe(false);
  });
});

describe('what a plan could have known: g, the volumes', () => {
  it('g on its three bases: a 2% first window, a 4% low, a 1% open; the two on 60 sessions and the stored one on 120', () => {
    const { past } = one({ ...LOWER, past: { 10: { firstWindow: 98 }, 20: { low: 96 }, 30: { open: 99 }, 100: { open: 97, low: 90, firstWindow: 90 } } });
    expect(past.firstWindow).toMatchObject({ ok: true, basis: 'first_window', date: at(-10) });
    expect(past.firstWindow.value).toBeCloseTo(0.02, 10);
    expect(past.closeToLow.value).toBeCloseTo(0.04, 10);
    expect(past.storedOpen).toMatchObject({ ok: true, basis: 'stored_open' });
    expect(past.storedOpen.value).toBeCloseTo(0.03, 10); // session 100 is inside its 120
    expect(past.dollarVolume).toMatchObject({ ok: true, value: 100_000_000 });
  });
  it('one past morning with no 9:00 bar: the first-window rule is missing for that stop; the stand-in is not', () => {
    const { past } = one({ ...LOWER, past: { 33: { firstWindow: null } } });
    expect(past.firstWindow).toMatchObject({ ok: false, reason: 'price_missing', dates: [at(-33)] });
    expect(past.closeToLow.ok).toBe(true);
  });
  it('the other run\'s bars fill only the mornings this run does not hold', () => {
    const w = world(LOWER);
    const cut = at(-20);
    const own = w.candles.filter((c) => c.datetime.slice(0, 10) >= cut);
    const before = w.candles.filter((c) => c.datetime.slice(0, 10) < cut).map((c) => ({ ...c, close: c.datetime === stamp(at(-40)) ? 95 : c.close }));
    const spoiled = w.candles.map((c) => (c.datetime.slice(0, 10) >= cut ? { ...c, close: 1 } : before.find((b) => b.datetime === c.datetime)));
    expect(rowsFrom([w], { candlesOf: () => own })[0].past.firstWindow).toMatchObject({ ok: false, reason: 'price_missing' });
    expect(rowsFrom([w], { candlesOf: () => own, pastCandlesOf: () => spoiled })[0].past.firstWindow).toMatchObject({ ok: true, date: at(-40) });
    expect(rowsFrom([w], { candlesOf: () => own, pastCandlesOf: () => spoiled })[0].past.firstWindow.value).toBeCloseTo(0.05, 10);
  });
  it('a split indicated inside the window: the facts are missing, never a 50% "fall"', () => {
    const half = Object.fromEntries(Array.from({ length: PAST - 25 }, (_, i) => [i + 26, { close: 200, open: 200, low: 199, firstWindow: 200 }]));
    const { past } = one({ ...LOWER, past: half, adjusted: (c) => (c === 200 ? 100 : c) });
    expect(past.closeToLow).toMatchObject({ ok: false, reason: 'split_in_window' });
    expect(past.firstWindow).toMatchObject({ ok: false, reason: 'split_in_window' });
  });
  it('the opening window is six bars, 8:30 to 9:00 Central: their shares added, and one missing bar is missing', () => {
    const w = world(LOWER);
    expect(openingVolumeOf(bySession(w.candles).get(E), E)).toEqual({ ok: true, value: 60_000 });
    const short = w.candles.filter((c) => c.datetime !== stamp(E, 3));
    expect(openingVolumeOf(bySession(short).get(E), E)).toEqual({ ok: false, reason: 'bar_missing' });
    const blank = w.candles.map((c) => (c.datetime === stamp(E, 5) ? { ...c, volume: null } : c));
    expect(openingVolumeOf(bySession(blank).get(E), E)).toEqual({ ok: false, reason: 'volume_missing' });
    expect(openingVolumeOf([], '2026-11-01')).toEqual({ ok: false, reason: 'off_calendar' });
  });
});

/** A bare row for counting: a stop of `whole` average ranges, sold on `day`. */
let made = 0;
const hand = (symbol, day, whole, extra = {}) => ({ key: `k${made += 1}`, symbol, status: 'finished', atr: 1, fill: 100, S: 95, stop: { usable: true, whole, part1: whole, part2: 0, saleSession: day, sale: 95 - whole }, ...extra });

describe('counting by day as well as by trade', () => {
  it('two stops sold on one day are two trades, one day; the day\'s row is its worst stop', () => {
    const rows = [hand('ZZA', '2026-07-01', 0.2), hand('ZZB', '2026-07-01', 1.4), hand('ZZB', '2026-07-01', 0.9), hand('ZZC', '2026-07-02', 0.1)];
    const v = V.viewsOf(rows, rows.slice(0, 1));
    expect([v.trade.length, v.stockDay.length, v.day.length, v.independent.length]).toEqual([4, 3, 2, 1]);
    expect(v.day.map(V.inRanges.whole)).toEqual([1.4, 0.1]);
    expect(V.measuredRoomOf(rows, rows).day).toMatchObject({ n: 2, room: 1.4 });
    expect(V.measuredRoomOf(rows, rows).trade.range.days).toBe(2);
  });
  it('a group\'s row is one real stop, so its two parts still add up to its whole', () => {
    const a = hand('ZZA', '2026-07-01', 1.0, {}); a.stop.part1 = 1.5; a.stop.part2 = -0.5;
    const b = hand('ZZB', '2026-07-01', 1.2, {}); b.stop.part1 = 0.2; b.stop.part2 = 1.0;
    const p = V.partsOf([a, b], []).day;
    expect([p.part1.worst, p.part2.worst, p.whole.worst]).toEqual([0.2, 1.0, 1.2]);
  });
  it('the measured room is the nearest-rank 95th: of twenty stops, the nineteenth', () => {
    const rows = Array.from({ length: 20 }, (_, i) => hand(`Z${i}`, `2026-07-${String(i + 1).padStart(2, '0')}`, (i + 1) / 10));
    const room = V.measuredRoomOf(rows, rows).trade;
    expect(room).toMatchObject({ n: 20, room: 1.9, atOrBeyond: 2 });
    expect(V.coverageOf(rows, rows, coveredBy({ ranges: room.room })).trade).toEqual({ covered: 19, of: 20, undecided: 0 });
    expect(V.percentile([], 0.95)).toBeNull();
  });
  it('a day is covered only when all its stops are', () => {
    const rows = [hand('ZZA', '2026-07-01', 0.2), hand('ZZA', '2026-07-01', 2), hand('ZZB', '2026-07-02', 0.3)];
    expect(V.coverageOf(rows, [], coveredBy({ ranges: 1 }))).toMatchObject({ trade: { covered: 2, of: 3 }, stockDay: { covered: 1, of: 2 }, day: { covered: 1, of: 2 }, independent: { covered: 0, of: 0 } });
    expect(V.coverageOf([...rows].reverse(), [], coveredBy({ ranges: 1 })).day).toEqual({ covered: 1, of: 2, undecided: 0 });
  });
  it('a day that holds an unknown stop is undecided unless another of its stops was not covered', () => {
    const answers = { a: true, b: null, c: false, d: null, e: true };
    const stop = (id, symbol, day) => ({ ...hand(symbol, day, 1), id });
    const rows = [stop('a', 'ZZA', '2026-07-01'), stop('b', 'ZZB', '2026-07-01'), stop('c', 'ZZC', '2026-07-02'), stop('d', 'ZZD', '2026-07-02'), stop('e', 'ZZE', '2026-07-03')];
    for (const list of [rows, [...rows].reverse()]) {
      const c = V.coverageOf(list, list.filter((r) => 'ab'.includes(r.id)), (r) => answers[r.id]);
      expect(c).toMatchObject({ known: 3, missing: 2, trade: { covered: 2, of: 3, undecided: 2 }, day: { covered: 1, of: 2, undecided: 1 }, independent: { covered: 1, of: 1, undecided: 1 } });
    }
  });
  it('the range draws whole days: one day has no spread; the days, not the stops, are drawn; another seed can give another range', () => {
    const oneDay = Array.from({ length: 30 }, (_, i) => hand(`Z${i}`, '2026-07-01', i));
    const p95 = (days) => V.percentile(days.flat().map(V.inRanges.whole), 0.95);
    expect(V.rangeByDay(oneDay, V.dayOf, p95)).toEqual({ lo: 28, hi: 28, days: 1 });
    const two = [...oneDay, hand('ZZQ', '2026-07-02', 100)];
    const seen = [];
    V.rangeByDay(two, V.dayOf, (days) => { seen.push(days.map((d) => d.length).sort((a, b) => a - b).join()); return 0; }, { draws: 200 });
    expect([...new Set(seen)].sort()).toEqual(['1,1', '1,30', '30,30']);
    const count = (seed) => { let n = 0; V.rangeByDay(two, V.dayOf, (days) => { n += days.flat().length; return 0; }, { draws: 200, seed }); return n; };
    expect(count(V.SEED)).not.toBe(count(7));
    expect(V.rangeByDay([], V.dayOf, p95)).toBeNull();
  });
});

describe('independent cases: a stock is reserved through its scheduled settlement sale', () => {
  const trade = (symbol, entrySession, saleSession, liquidationSession, status = 'finished') => ({ key: `${symbol}${entrySession}`, symbol, entrySession, liquidationSession, status, trade: { entrySession, status, exit: { kind: 'stop', session: saleSession } } });
  it('a stop that ended it early does not free the stock; the session after the settlement sale does', () => {
    const rows = [
      trade('ZZA', '2026-07-01', '2026-07-06', '2026-07-16'), trade('ZZA', '2026-07-08', '2026-07-10', '2026-07-23'), trade('ZZA', '2026-07-16', '2026-07-20', '2026-07-31'),
      trade('ZZA', '2026-07-17', '2026-07-21', '2026-08-03'), trade('ZZB', '2026-07-08', '2026-07-09', '2026-07-23'),
    ];
    expect(V.independentOf(rows).map((r) => r.key)).toEqual(['ZZA2026-07-01', 'ZZA2026-07-17', 'ZZB2026-07-08']);
    // the replay's own rule frees the stock at the sale: two of the three set aside come back
    expect(V.onePerStockOf(rows).map((r) => r.key)).toEqual(['ZZA2026-07-01', 'ZZA2026-07-08', 'ZZB2026-07-08', 'ZZA2026-07-16']);
  });
  it('an entry set aside reserves nothing; a trade still running is no case', () => {
    const rows = [trade('ZZA', '2026-07-01', '2026-07-06', '2026-07-16'), trade('ZZA', '2026-07-15', '2026-07-17', '2026-07-30'), trade('ZZA', '2026-07-20', '2026-07-22', '2026-08-04'), trade('ZZB', '2026-07-01', null, '2026-07-16', 'running')];
    expect(V.independentOf(rows).map((r) => r.key)).toEqual(['ZZA2026-07-01', 'ZZA2026-07-20']);
  });
});

const known = (value, basis) => ({ ok: true, value, basis });
/** An entry at 100 with its line at 97, a 2-dollar average range, and volumes too large to matter. */
const entry = (change = {}) => ({ ...hand('ZZA', '2026-07-01', 0.5), fill: 100, S: 97, atr: 2, openingVolume: { ok: true, value: 10_000_000 }, past: { dollarVolume: { ok: true, value: 1e10 }, firstWindow: known(0.02, 'first_window'), closeToLow: known(0.04, 'close_to_low'), storedOpen: known(0.01, 'stored_open') }, ...change });
const RULES = Object.fromEntries(rulesOf({ measuredTrade: 1.5, measuredDay: 2.5 }).map((r) => [r.id, r]));
const size = (row, rule, more = {}) => sizeOfEntry({ row, rule: RULES[rule], budget: BUDGETS.standard, ...more });

describe('what each rule would have bought', () => {
  it('shares are cut down to six decimals, exactly: 666.67 dollars over 4 a share is 166.666666, never 166.666667', () => {
    expect(sharesDown(2000, toDecimal(12))).toBe(166.666666);
    expect(sharesDown(0.3, toDecimal(0.1))).toBe(3); // 0.3 ÷ 0.1 is 2.9999999999999996 in floating point
    expect(sharesDown(1e10, toDecimal(1e-3))).toBe(1e13);
    expect(sharesDown(0, toDecimal(1))).toBe(0);
    expect(budgetUsd(BUDGETS.standard)).toBeCloseTo(666.6667, 4);
    expect(budgetUsd(BUDGETS.low)).toBeCloseTo(333.3333, 4);
  });
  it('the planned loss under each rule, by hand: 3, 6, 8, and 3 + 2 + 100g', () => {
    expect(Object.fromEntries(Object.entries(RULES).map(([id, r]) => [id, Number(perShareOf(r, entry()).perShare.toFixed(9))]))).toEqual({ no_room: 3, measured_trade: 6, measured_day: 8, written_low: 9, written_window: 7, written_open: 6 });
    expect(perShareOf(RULES.written_low, entry(), 0.002).perShare).toBeCloseTo(9.2, 9);
    expect(perShareOf(RULES.no_room, entry(), 0.002).perShare).toBeCloseTo(3.2, 9);
    expect(WIDEST_COST).toBeCloseTo(0.002, 12);
  });
  it('no room: the 20% limit sets the size, 200 shares; without that limit the budget buys 222.222222', () => {
    expect(SLOT_CAP_USD).toBe(20_000);
    expect(size(entry(), 'no_room')).toMatchObject({ follow: null, shares: 200, limit: 'slot', usd: 20_000 });
    expect(size(entry(), 'no_room', { slotCap: false })).toMatchObject({ shares: 222.222222, limit: 'budget' });
    expect(size(entry(), 'written_low')).toMatchObject({ shares: 74.074074, limit: 'budget' });
    expect(size(entry(), 'written_low', { budget: BUDGETS.low })).toMatchObject({ shares: 37.037037 });
  });
  it('the volume caps: 0.1% of the average day\'s dollars, and 1% of the opening half hour\'s shares', () => {
    expect(size(entry({ past: { ...entry().past, dollarVolume: { ok: true, value: 5_000_000 } } }), 'written_low')).toMatchObject({ shares: 50, limit: 'day' });
    expect(size(entry({ openingVolume: { ok: true, value: 3_000 } }), 'written_low')).toMatchObject({ shares: 30, limit: 'opening' });
  });
  it('an unknown room or an unknown volume is Follow with its reason, never a size on a guess', () => {
    const none = { ok: false, reason: 'price_missing' };
    expect(size(entry({ past: { ...entry().past, firstWindow: none } }), 'written_window')).toEqual({ follow: 'room_unknown:price_missing' });
    expect(size(entry({ past: { ...entry().past, firstWindow: none } }), 'written_low').follow).toBeNull();
    expect(size(entry({ past: { ...entry().past, dollarVolume: { ok: false, reason: 'unusable_volume' } } }), 'no_room')).toEqual({ follow: 'day_volume_unknown:unusable_volume' });
    expect(size(entry({ openingVolume: { ok: false, reason: 'bar_missing' } }), 'no_room')).toEqual({ follow: 'opening_volume_unknown:bar_missing' });
    const p = positionsOf({ rows: [entry(), entry({ past: { ...entry().past, firstWindow: none } })], rule: RULES.written_window, budget: BUDGETS.standard });
    expect(p).toMatchObject({ entries: 2, sized: 1, follow: { 'room_unknown:price_missing': 1 }, setBy: { budget: 1, slot: 0, day: 0, opening: 0 } });
  });
  it('coverage: the written rule covers a sale down to entry less the planned loss; an unknown room is null, not false', () => {
    const sold = (sale) => { const r = entry(); r.stop = { ...r.stop, sale, whole: 97 - sale }; return r; };
    expect(coveredBy(RULES.written_low)(sold(91.01))).toBe(true);
    expect(coveredBy(RULES.written_low)(sold(90.99))).toBe(false);
    expect(coveredBy(RULES.no_room)(sold(97))).toBe(true);
    expect(coveredBy(RULES.no_room)(sold(96.99))).toBe(false);
    const r = sold(96); r.past = { ...r.past, firstWindow: { ok: false, reason: 'price_missing' } };
    expect(coveredBy(RULES.written_window)(r)).toBeNull();
    expect(V.coverageOf([r, sold(96)], [r], coveredBy(RULES.written_window))).toMatchObject({ known: 1, missing: 1, trade: { covered: 1, of: 1, undecided: 1 }, day: { covered: 0, of: 0, undecided: 1 }, independent: { covered: 0, of: 0, undecided: 1 } });
  });
  it('dollars at the stop: 200 shares sold two below the line lose 1,000 against a plan of 600', () => {
    const r = entry(); r.stop = { ...r.stop, sale: 95, whole: 2 };
    expect(lossesOf({ stops: [r], rule: RULES.no_room, budget: BUDGETS.standard }).trade).toMatchObject({ of: 1, sized: 1, undecided: 0, plannedMedian: 600, lostMedian: 1000, beyondPlan: 1, beyondBudget: 1 });
    const w = lossesOf({ stops: [r], rule: RULES.written_low, budget: BUDGETS.standard }).trade;
    expect(w.plannedMedian).toBeCloseTo(666.666666, 5);
    expect(w.lostMedian).toBeCloseTo(370.37037, 5);
    expect(w).toMatchObject({ beyondPlan: 0, beyondBudget: 0 });
  });
  it('dollars at the stop, four ways: a day is its worst loss, and past its plan when any of its stops is', () => {
    const sold = (symbol, day, S, sale, change = {}) => { const r = { ...entry(change), key: `${symbol}${day}${sale}`, symbol, S }; r.stop = { ...r.stop, saleSession: day, sale, whole: S - sale }; return r; };
    // 200 shares each. Day one: ZZA loses 400 inside a plan of 600, ZZB 300 past a plan of 200. Day two: ZZA 200 inside 600.
    const rows = [sold('ZZA', '2026-07-01', 97, 98), sold('ZZB', '2026-07-01', 99, 98.5), sold('ZZA', '2026-07-02', 97, 99)];
    const l = lossesOf({ stops: rows, independent: [rows[1]], rule: RULES.no_room, budget: BUDGETS.standard, ranges: true });
    expect(l.trade).toMatchObject({ of: 3, sized: 3, lostMedian: 300, lostWorst: 400, beyondPlan: 1, beyondBudget: 0 });
    expect(l.stockDay).toMatchObject({ of: 3, beyondPlan: 1 });
    expect(l.day).toMatchObject({ of: 2, sized: 2, lostMedian: 300, lostP95: 400, lostP95Range: { lo: 200, hi: 400, days: 2 }, beyondPlan: 1 });
    expect(l.independent).toMatchObject({ of: 1, lostP95: 300, beyondPlan: 1 });
    // one stop of day one has no size: that day is counted apart, whichever comes first
    const unknown = sold('ZZC', '2026-07-01', 97, 80, { openingVolume: { ok: false, reason: 'bar_missing' } });
    for (const list of [[...rows, unknown], [unknown, ...rows]]) expect(lossesOf({ stops: list, rule: RULES.no_room, budget: BUDGETS.standard }).day).toMatchObject({ of: 2, sized: 1, undecided: 1, lostWorst: 400, beyondPlan: 1, planOf: 2 }); // ZZB ran past its plan whatever ZZC did
    // without ZZB, nothing known settles day one
    for (const list of [[rows[0], rows[2], unknown], [unknown, rows[2], rows[0]]]) expect(lossesOf({ stops: list, rule: RULES.no_room, budget: BUDGETS.standard }).day).toMatchObject({ beyondPlan: 0, planOf: 1 });
  });
  it('a missing average range, cost or measured room is Follow, never a size with no room', () => {
    for (const atr of [null, undefined, 0, NaN]) {
      expect(size(entry({ atr }), 'measured_trade'), String(atr)).toEqual({ follow: 'room_unknown:atr14_missing' });
      expect(size(entry({ atr }), 'written_open'), String(atr)).toEqual({ follow: 'room_unknown:atr14_missing' });
      expect(size(entry({ atr }), 'no_room').follow, String(atr)).toBeNull();
    }
    for (const costFraction of [null, NaN, -0.001]) for (const rule of ['no_room', 'measured_trade', 'written_open', 'written_low']) expect(size(entry(), rule, { costFraction }), rule).toEqual({ follow: 'room_unknown:cost_missing' });
    const unmeasured = rulesOf({ measuredTrade: null, measuredDay: null })[1];
    expect(sizeOfEntry({ row: entry(), rule: unmeasured, budget: BUDGETS.standard })).toEqual({ follow: 'room_unknown:room_not_measured' });
    expect(coveredBy(unmeasured)(entry())).toBeNull();
  });
  it('every cap that allows less than the budget is named, not only the one that set the size; the independent middle is its own', () => {
    const tight = entry({ past: { ...entry().past, dollarVolume: { ok: true, value: 15_000_000 } }, openingVolume: { ok: true, value: 21_000 } }); // 150 and 210 shares against the budget's 222
    expect(size(tight, 'no_room')).toMatchObject({ shares: 150, limit: 'day', below: ['slot', 'day', 'opening'] });
    const p = positionsOf({ rows: [tight, entry()], own: new Set([tight]), rule: RULES.no_room, budget: BUDGETS.standard });
    expect(p).toMatchObject({ setBy: { budget: 0, slot: 1, day: 1, opening: 0 }, below: { slot: 2, day: 1, opening: 1 }, independent: { sized: 1, median: 15_000 } });
  });
});

const setup = (fill, S, atr) => ({ key: `s${made += 1}`, fill, exactS: toDecimal(S), S, atr });
describe('the two bands', () => {
  it('today\'s 3% and 8% are both inside, decided exactly where floating point would not', () => {
    expect(21 - 20.37 < 21 * 0.03).toBe(true); // the float reading would call this one too close
    expect(20 - 18.4 > 20 * 0.08).toBe(true); // and this one too far
    expect([sideOf(setup(21, 20.37, 1), 'today'), sideOf(setup(20, 18.4, 1), 'today')]).toEqual(['in', 'in']);
    expect([sideOf(setup(100, 97.01, 1), 'today'), sideOf(setup(100, 91.99, 1), 'today')]).toEqual(['close', 'far']);
  });
  it('the one-range floor: exactly one average range is inside, a hair less is too close, and the 8% ceiling is the same', () => {
    expect(20 - 19.3 < 0.7).toBe(true); // floating point again
    expect(sideOf(setup(20, 19.3, 0.7), 'one_range')).toBe('in');
    expect(sideOf(setup(20, 19.3, 0.71), 'one_range')).toBe('close');
    expect(sideOf(setup(100, 98, 2), 'one_range')).toBe('in'); // two percent away: today's band refuses it
    expect(sideOf(setup(100, 98, 2), 'today')).toBe('close');
    expect(sideOf(setup(100, 91.9, 2), 'one_range')).toBe('far');
  });
  it('the table: every setup is on one side of each band, and a running one has no result', () => {
    const rows = [[100, 98, 1.5], [100, 96, 5], [100, 96, 2], [100, 99.5, 2], [100, 90, 2]].map(([f, s, a]) => ({ ...setup(f, s, a), status: 'running', groups: ['field'], swing: a / f, ret: null, vsFund: null, stop: null, trade: {} }));
    const t = bandTableOf(rows);
    expect(['close', 'in', 'far'].map((s) => t.today[s].setups)).toEqual([2, 2, 1]);
    expect(['close', 'in', 'far'].map((s) => t.one_range[s].setups)).toEqual([2, 2, 1]);
    expect([t.letIn.setups, t.takenOut.setups, t.inBoth.setups]).toEqual([1, 1, 1]);
    expect(t.today.in).toMatchObject({ running: 2, finished: 0, stops: 0, gained: 0 });
    expect(sliceOf(rows)).toMatchObject({ setups: 5, today: { close: { setups: 2, stops: 0, medianLoss: null } } });
  });
  it('a setup with no average range is on no side of the one-range floor: it is counted as unknown, never as inside', () => {
    for (const atr of [null, undefined, 0, NaN]) expect([sideOf(setup(100, 96, atr), 'one_range'), sideOf(setup(100, 96, atr), 'today')], String(atr)).toEqual(['unknown', 'in']);
    expect([sideOf({ ...setup(100, 96, 2), exactS: null }, 'today'), sideOf({ ...setup(100, 96, 2), fill: null }, 'one_range')]).toEqual(['unknown', 'unknown']);
    const rows = [[100, 96, null], [100, 96, 2]].map(([f, s, a]) => ({ ...setup(f, s, a), status: 'running', trade: {} }));
    const t = bandTableOf(rows);
    expect([t.one_range.unknown, t.one_range.in.setups, t.today.unknown, t.today.in.setups, t.takenOut.setups, t.letIn.setups]).toEqual([1, 1, 0, 2, 0, 0]); // unknown is not "taken out"
    const s = sliceOf(rows);
    expect([s.setups, s.one_range.in.setups, s.one_range.unknown, s.today.in.setups, s.today.unknown]).toEqual([2, 1, 1, 2, 0]);
  });
  it('the loss at the stop on a side is counted four ways: a day is its worst stop by that figure', () => {
    const stop = (symbol, day, sale, atr) => ({ ...setup(100, 96, atr), symbol, status: 'finished', ret: -0.04, vsFund: null, trade: { exit: { kind: 'stop', session: day } }, stop: { usable: true, saleSession: day, sale, whole: 96 - sale } });
    const rows = [stop('ZZA', '2026-07-01', 95, 0.5), stop('ZZA', '2026-07-01', 94, 4), stop('ZZB', '2026-07-01', 92, 4), stop('ZZB', '2026-07-02', 96, 4)];
    const { lossViews, wholeViews } = bandTableOf(rows, new Set([rows[0]])).today.in;
    expect(Object.fromEntries(Object.entries(lossViews).map(([v, x]) => [v, [x.n, Number(x.median.toFixed(9)), Number(x.p95.toFixed(9))]]))).toEqual({ trade: [4, 0.055, 0.08], stockDay: [3, 0.06, 0.08], day: [2, 0.06, 0.08], independent: [1, 0.05, 0.05] });
    expect([wholeViews.day.n, wholeViews.day.p95, wholeViews.stockDay.n]).toEqual([2, 2, 3]); // in ranges, day one's worst is ZZA's first: 1 over 0.5
  });
  it('an average needs twenty trades, and its range draws whole exit days', () => {
    const row = (i, day, ret) => ({ key: `a${i}`, status: 'finished', ret, trade: { exit: { session: day } } });
    const few = Array.from({ length: 19 }, (_, i) => row(i, '2026-07-01', 0.01));
    expect(averageOf(few, (r) => r.ret)).toEqual({ n: 19, tooFew: true, mean: null, range: null });
    const enough = averageOf([...few, row(20, '2026-07-02', 0.21)], (r) => r.ret);
    expect(enough).toMatchObject({ n: 20, tooFew: false });
    expect(enough.mean).toBeCloseTo(0.02, 12);
    expect(enough.range).toMatchObject({ days: 2 });
    expect(enough.range.hi).toBeCloseTo(0.21, 12); // both draws the second day
  });
});

describe('the whole measurement, on two small runs', () => {
  const late = kept(() => rowsFrom([
    world({ symbol: 'ZZA', ...LOWER, groups: ['field', 'trend'] }), world({ symbol: 'ZZB', closes: { 2: 97 }, sale: { 3: 98.1 } }), world({ symbol: 'ZZC' }),
    world({ symbol: 'ZZD', closes: { 4: 96 }, sale: { 5: 95 }, past: { 12: { firstWindow: null } } }), world({ symbol: 'ZZE', ...LOWER, edge: at(5) }),
  ]));
  const early = kept(() => rowsFrom([world({ symbol: 'ZZY', entry: '2026-05-04', closes: { 1: 90 }, sale: { 2: 80 } })]));
  it('counts the stops, leaves the running trade out, and measures the rooms on the late run alone', () => {
    const m = measureAll({ lateRows: late(), earlyRows: early() });
    expect(m.late.counts).toMatchObject({ followed: 5, finished: 4, running: 1, stops: 3, beyondPlan: 2, backBySale: 1, stockDays: 3, saleDays: 2, independent: 3 });
    expect(m.early.counts).toMatchObject({ followed: 1, stops: 1 });
    // the early stop fell eleven ranges: it is its own table's, and moves no late room
    expect(m.early.room.trade.room).toBeCloseTo(11, 10);
    expect(m.late.room.trade.room).toBeCloseTo(2.6 / 1.6, 10);
    expect(m.rules.find((r) => r.id === 'measured_trade').ranges).toBe(m.late.room.trade.room);
    expect(m.late.past.missing.firstWindow).toEqual({ price_missing: 1 });
    expect(m.late.past.missingMornings).toEqual({ byDate: { [at(-12)]: 1 }, many: null });
    expect(m.sizes.standard.no_room).toMatchObject({ entries: 4, sized: 4 });
    expect(m.sizes.standard.written_window).toMatchObject({ entries: 4, sized: 3 });
    expect(m.bands.byGroup.find((g) => g.id === 'trend').setups).toBe(1);
    expect(m.late.beforeReserved.stops).toBe(0); // every one of these sold in November
  });
  it('a known total that does not come back stops the run', () => {
    const m = measureAll({ lateRows: late(), earlyRows: early() });
    expect(() => mustMatch(m)).toThrow(/late followed: 5, not the known 491/);
    expect(() => mustMatch(m, { late: { followed: 5, stops: 3 }, early: { stops: 1 } })).not.toThrow();
  });
  it('the summary rounds fractions to seven figures, and leaves whole numbers and the measured rooms alone (a room cut short misses its own stop)', () => {
    expect(tidy({ seed: V.SEED, bytes: [123456789], median: 1.23456789, rules: [{ ranges: 1.50075838 }], trade: { room: 1.50075838 }, missing: null, word: 'x' })).toEqual({ seed: 20261221, bytes: [123456789], median: 1.234568, rules: [{ ranges: 1.50075838 }], trade: { room: 1.50075838 }, missing: null, word: 'x' });
  });
  it('the tables print from it with no undefined, NaN or null, and name no stock', () => {
    const text = renderTables(measureAll({ lateRows: late(), earlyRows: early() }));
    expect(text).not.toMatch(/undefined|NaN|null|\bZZ[A-Z]\b/);
    expect(text).toContain('## The two bands');
  });
  it('a sale on 25 September is not before the kept dates; the day before is', () => {
    const rows = ['2026-09-24', '2026-09-25', '2026-09-28'].map((day, i) => ({ ...hand(`ZZ${i}`, day, 1), status: 'finished', entrySession: '2026-09-15', liquidationSession: '2026-09-30' }));
    expect(beforeReserved(rows)).toMatchObject({ stops: 1, independent: 1 });
  });
  it('the open hid part of the fall only when it sat strictly above the sale; a day with no saved open is counted, not answered', () => {
    const day = (symbol, breakClose, saleOpen, sale) => { const r = hand(symbol, '2026-07-01', 1); r.stop = { ...r.stop, breakClose, saleOpen, sale }; return r; };
    const rows = [day('ZZA', 96, 95.5, 95), day('ZZB', 96, 95, 95), day('ZZC', 96, 97, 95), day('ZZD', 96, 96, 95), day('ZZE', 94, 96, 95), day('ZZF', 96, null, 95)];
    expect(openAgainstSale(rows)).toEqual({ stockDays: 6, openUnknown: 1, understated: 3, openBelowTheClose: 1, openAboveTheClose: 1, openLevel: 1 });
  });
});

describe('one stop, every field', () => {
  it('a missing average range leaves the swing unknown, never calm, and the one-range floor unknown', () => {
    const w = world(LOWER);
    w.trade.extra.atr = null;
    const [r] = rowsFrom([w]);
    expect([r.atr, r.swing]).toEqual([null, null]);
    expect([sideOf(r, 'today'), sideOf(r, 'one_range')]).toEqual(['close', 'unknown']); // 3.00 of 100.60 is 2.98%
  });
  it('the row holds the sale day\'s open, the swing over the signal close, every group, and the return against the fund', () => {
    const r = one({ ...LOWER, groups: ['field', 'trend'], fundReturn: 0.01 });
    expect(r.stop.saleOpen).toBe(101); // the sale day opened at 101; the break day opened at 97
    expect(r.swing).toBeCloseTo(1.6 / 100, 12);
    expect(r.groups).toEqual(['trend', 'field']);
    expect(r.vsFund).toBeCloseTo(96.2 / 100.6 - 1 - 0.01, 12);
    expect([V.inRanges.part1(r), V.inRanges.part2(r)].map((x) => Number(x.toFixed(9)))).toEqual([0.375, 0.5]);
  });
  it('the stop file, field by field: each price under its own name, and a missing fact said, never 0', () => {
    const r = one({ ...LOWER, past: { 33: { firstWindow: null }, 20: { low: 96 } } });
    const p = stopPathOf(r, true);
    expect(p).toMatchObject({
      night: NIGHT, symbol: 'ZZA', groups: ['field'], independent: true, entrySession: E, fill: 100.6, line: 97.6, atr14: 1.6, dueSession: at(10), settlementSession: at(11),
      closes: [{ session: at(0), close: 101 }, { session: at(1), close: 101 }, { session: at(2), close: 97 }],
      usable: true, breakSession: at(2), breakClose: 97, saleSession: at(3), salePrice: 96.2, salePriceKind: 'first_window', saleSessionOpen: 101,
      worstFall: { firstWindow: { missing: 'price_missing' }, storedOpen: 0 }, dollarVolume20: 100_000_000, openingShares: 60_000,
    });
    expect([p.lineToClose, p.closeToSale, p.whole, p.worstFall.closeToLow].map((x) => Number(x.toFixed(9)))).toEqual([0.6, 0.8, 1.4, 0.04]);
  });
  it('two trades of one stock, handed over newest first: each has its own past, with no fall after its night, in entry order', () => {
    const w = world({ ...LOWER, past: { 8: { low: 90 } } }); // a fall between the two signal nights
    const first = at(-15);
    const trade = { ...followTrade({ entrySession: first, fill: FILL, facts: CARD, payload: w.daily, candles: w.candles, L: '2026-12-31', basisChangedOn: () => false }), extra: { atr: 1.6, fundReturn: 0 } };
    const record = { ...structuredClone(w.record), night: at(-16) };
    const rows = rowsOf({ trades: { [w.key]: w.trade, [`${at(-16)}|ZZA`]: trade }, records: [w.record, record], dailyOf: () => w.daily, candlesOf: () => w.candles, fetchedAt: '2026-12-04T23:30:00.000Z' });
    expect(rows.map((r) => r.entrySession)).toEqual([first, E]);
    expect(rows.map((r) => Number(r.past.closeToLow.value.toFixed(9)))).toEqual([0.005, 0.1]); // the first trade must not see it
  });
  it('the opening volume is the ENTRY session\'s; a bar that says zero shares is missing', () => {
    const w = world(LOWER);
    for (const c of w.candles) if (c.datetime.slice(0, 10) === E) c.volume = 20_000;
    expect(rowsFrom([w])[0].openingVolume).toEqual({ ok: true, value: 120_000 });
    expect(rowsFrom([w], { pastCandlesOf: () => w.candles.map((c) => ({ ...c, volume: 1 })) })[0].openingVolume.value).toBe(120_000);
    const zero = w.candles.map((c) => (c.datetime === stamp(E, 5) ? { ...c, volume: 0 } : c));
    expect(openingVolumeOf(bySession(zero).get(E), E)).toEqual({ ok: false, reason: 'volume_missing' });
  });
  it('sixty-one sessions are enough for g, sixty are not; a price outside its day is counted; an open that never fell is 0', () => {
    const w = world(LOWER);
    const from = (k) => rowsFrom([{ ...w, daily: w.daily.filter((d) => d.date >= at(-k)) }])[0].past.closeToLow;
    expect(from(61)).toMatchObject({ ok: true });
    expect(from(60)).toMatchObject({ ok: false, reason: 'too_few_sessions' });
    expect(one({ ...LOWER, past: { 10: { firstWindow: 98 }, 12: { firstWindow: 102 }, 14: { firstWindow: 99.5 } } }).past.offRange).toBe(2);
    const up = one({ ...LOWER, past: Object.fromEntries(Array.from({ length: PAST }, (_, i) => [i + 1, { open: 101 }])) });
    expect(up.past.storedOpen).toEqual({ ok: true, basis: 'stored_open', value: 0 });
  });
});

describe('counting, at the edges', () => {
  it('one stock sold on two days is two stock-days; on a tie the first stop stands for the day', () => {
    const rows = [hand('ZZA', '2026-07-01', 1), hand('ZZA', '2026-07-02', 2), hand('ZZB', '2026-07-02', 2)];
    const v = V.viewsOf(rows, []);
    expect(v.stockDay).toHaveLength(3);
    expect(v.day.map((r) => r.symbol)).toEqual(['ZZA', 'ZZA']);
  });
  it('the range is the middle 90% of 20,000 draws: the 1,000th and the 19,000th', () => {
    let n = 0;
    expect(V.rangeByDay([hand('ZZA', '2026-07-01', 1)], V.dayOf, () => (n += 1))).toEqual({ lo: 1_000, hi: 19_000, days: 1 });
  });
  it('each view\'s range is drawn on that view\'s own rows', () => {
    const rows = ['2026-07-01', '2026-07-02'].flatMap((d) => [...Array.from({ length: 39 }, () => hand('ZZA', d, 0.1)), hand('ZZB', d, 2)]);
    const room = V.measuredRoomOf(rows, rows.filter((r) => r.symbol === 'ZZB'));
    expect(Object.fromEntries(Object.entries(room).map(([k, x]) => [k, [x.room, x.range.lo, x.range.hi]]))).toEqual({ trade: [0.1, 0.1, 0.1], stockDay: [2, 2, 2], day: [2, 2, 2], independent: [2, 2, 2] });
    expect(V.measuredRoomOf(rows, rows).independent.range).toMatchObject({ lo: 0.1, hi: 0.1 }); // every independent stop, not each day's worst
  });
  it('one quantity\'s columns, by hand', () => {
    const rows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 30].map((x) => hand('ZZA', '2026-07-01', x));
    expect(V.spreadOf(rows, V.inRanges.whole)).toEqual({ n: 10, median: 4.5, mean: 6.6, p75: 7, p90: 8, p95: 30, worst: 30, aboveZero: 9 });
  });
  it('a stock is reserved through its settlement sale, not its due session', () => {
    const t = (entrySession, dueSession, liquidationSession) => ({ key: entrySession, symbol: 'ZZA', status: 'finished', entrySession, dueSession, liquidationSession });
    expect(V.independentOf([t('2026-07-01', '2026-07-15', '2026-07-16'), t('2026-07-16', '2026-07-30', '2026-07-31')]).map((r) => r.key)).toEqual(['2026-07-01']);
  });
});

describe('sizes, column by column', () => {
  it('the room in average ranges: 1.5 as given, 3 under the written rule (2 + 4 over 2), null when the fall is missing', () => {
    expect(roomInRangesOf(RULES.measured_trade, entry())).toBe(1.5);
    expect(roomInRangesOf(RULES.written_low, entry())).toBe(3);
    expect(roomInRangesOf(RULES.written_window, entry({ past: { ...entry().past, firstWindow: { ok: false, reason: 'price_missing' } } }))).toBeNull();
  });
  it('a loss of exactly the plan is covered', () => {
    const r = entry(); r.stop = { ...r.stop, sale: 91, whole: 6 };
    expect(coveredBy(RULES.written_low)(r)).toBe(true);
  });
  it('the positions: the middle and both ends of ten; the cost and the dropped limit reach the size', () => {
    const rows = Array.from({ length: 10 }, (_, i) => entry({ past: { ...entry().past, dollarVolume: { ok: true, value: (i + 1) * 1_000_000 } } }));
    expect(positionsOf({ rows, rule: RULES.no_room, budget: BUDGETS.standard })).toMatchObject({ median: 5_500, p10: 1_000, p90: 9_000, setBy: { budget: 0, slot: 0, day: 10, opening: 0 } });
    // when two limits give the same count, the first in the list is the one named
    expect(size(entry({ past: { ...entry().past, dollarVolume: { ok: true, value: 20_000_000 } } }), 'no_room')).toMatchObject({ shares: 200, limit: 'slot' });
    expect(positionsOf({ rows: [entry()], rule: RULES.no_room, budget: BUDGETS.standard, slotCap: false }).median).toBeCloseTo(22_222.2222, 4);
    expect(positionsOf({ rows: [entry()], rule: RULES.written_low, budget: BUDGETS.standard, costFraction: 0.002 }).median).toBeCloseTo(7_246.3768, 4);
  });
  it('the losses, column by column: twenty stops of 200 shares, then one on the low budget', () => {
    const stops = Array.from({ length: 20 }, (_, i) => { const r = entry(); r.stop = { ...r.stop, sale: 97 - (i + 1) / 10, whole: (i + 1) / 10 }; return r; });
    const l = lossesOf({ stops, rule: RULES.no_room, budget: BUDGETS.standard }).trade;
    expect([l.plannedMedian, l.lostMedian, l.lostP95, l.lostWorst, l.worstTimesPlan].map((x) => Number(x.toFixed(6)))).toEqual([600, 810, 980, 1000, 1.666667]);
    expect(l).toMatchObject({ beyondPlan: 20, beyondBudget: 17 }); // 200 × 3.4 = 680 is the first past 666.67
    const low = lossesOf({ stops: stops.slice(19), rule: RULES.no_room, budget: BUDGETS.low }).trade;
    expect([low.plannedMedian, low.lostMedian].map((x) => Number(x.toFixed(3)))).toEqual([333.333, 555.556]);
  });
});

/** A whole row by hand: bought at 100, the line at 97, a 2-dollar average range; `sold` is the sale of a stop. */
const full = (symbol, { saleDay = '2026-09-21', sold = null, entrySession = '2026-09-14', S = 97, atr = 2, swing = 0.02, groups = ['field'], ret = 0.01, vsFund = 0.02, breakClose = 96.5, saleOpen = 96, status = 'finished', firstWindow = known(0.02, 'first_window'), change = {} } = {}) => ({
  key: `${entrySession}|${symbol}`, symbol, status, entrySession, dueSession: '2026-09-28', liquidationSession: '2026-09-29', fill: 100, S, exactS: toDecimal(S), atr, swing, groups,
  trade: { entrySession, status, r: sold === null ? 0.1 : (sold - 100) / (100 - S), exit: status !== 'finished' ? undefined : sold === null ? { kind: 'deadline', session: '2026-09-28', settlementSale: { session: '2026-09-29' } } : { kind: 'stop', session: saleDay } },
  stop: sold === null ? null : { usable: true, saleSession: saleDay, sale: sold, breakClose, saleOpen, part1: S - breakClose, part2: breakClose - sold, whole: S - sold },
  ret: status === 'finished' ? (sold === null ? ret : sold / 100 - 1) : null, vsFund: status === 'finished' ? vsFund : null,
  past: status === 'finished' ? { ...entry().past, firstWindow, offRange: 0, swing: { ok: true, atr } } : null, openingVolume: status === 'finished' ? { ok: true, value: 10_000_000 } : null, ...change,
});

describe('the bands, with results', () => {
  it('one set, by hand: how it ended, who gained, and what its stops lost', () => {
    const s = setOf([full('ZZA', { sold: 95 }), full('ZZB', { sold: 97 }), full('ZZC', { sold: 98 }), full('ZZD', { ret: 0 }), full('ZZE', { ret: 0.05 }), full('ZZF', { status: 'running' })]);
    expect(s).toMatchObject({ setups: 6, running: 1, finished: 5, byStop: 3, atDeadline: 2, gained: 1, stops: 3, lostMoreThanPlanned: 1, backAtTheLineBySale: 2 });
    expect([s.medianLoss, s.p95Loss, s.medianWhole, s.p95Whole].map((x) => Number(x.toFixed(9)))).toEqual([0.03, 0.05, 0, 1]);
    // five more with no fund return: left out of that average, never read as zero
    const many = setOf(Array.from({ length: 25 }, (_, i) => full(`Z${i}`, { vsFund: i < 20 ? 0.02 : null })));
    expect([many.averageReturn.n, many.againstFund.n]).toEqual([25, 20]);
    expect([many.averageReturn.mean, many.againstFund.mean].map((x) => Number(x.toFixed(9)))).toEqual([0.01, 0.02]);
    const loss = stopLossOf(Array.from({ length: 20 }, (_, i) => full(`Z${i}`, { sold: 97 - (i + 1) / 10 })));
    expect([loss.p95Whole, loss.p95Loss].map((x) => Number(x.toFixed(9)))).toEqual([0.95, 0.049]);
  });
  it('the table tells the two bands apart, and what is let in from what is taken out', () => {
    const rows = [[98, 1.5], [98, 1.2], [96, 5], [96, 2], [99.5, 2], [90, 2]].map(([S, atr], i) => full(`Z${i}`, { S, atr, status: 'running' }));
    const t = bandTableOf(rows);
    expect(['close', 'in', 'far'].map((s) => t.today[s].setups)).toEqual([3, 2, 1]);
    expect(['close', 'in', 'far'].map((s) => t.one_range[s].setups)).toEqual([2, 3, 1]);
    expect([t.letIn.setups, t.takenOut.setups, t.inBoth.setups]).toEqual([2, 1, 1]);
  });
  it('one slice: the loss at the stop is a share of the fill, the shortfall is in average ranges', () => {
    const c = sliceOf([full('ZZA', { sold: 95 })]).today.in;
    expect(c).toMatchObject({ setups: 1, stops: 1, lostMoreThanPlanned: 1 });
    expect([c.medianLoss, c.medianWhole].map((x) => Number(x.toFixed(9)))).toEqual([0.05, 1]);
  });
});

/**
 * Two runs by hand. Late: 21 stops sold 0.40 below the line on 24 Sep; a second entry of one of those stocks, back at the
 * line; one sold 4 below it on 25 Sep; one back at the line on 23 Sep; a deadline; a setup too close for both bands, one
 * too close for today's alone, one too far; and one still running.
 */
const lateByHand = () => [
  ...Array.from({ length: 21 }, (_, i) => full(`Z${i}`, { saleDay: '2026-09-24', sold: 96.6, breakClose: 96.8, saleOpen: i < 3 ? 96.7 : i < 5 ? 96.9 : i < 6 ? 96.8 : 96.5, groups: i < 4 ? ['trend', 'field'] : ['field'], swing: i === 0 ? 0.023 : i === 1 ? 0.029 : 0.02, firstWindow: i === 0 ? { ok: false, reason: 'price_missing', dates: ['2026-05-01'] } : known(0.02, 'first_window') })),
  full('Z1', { entrySession: '2026-09-16', saleDay: '2026-09-24', sold: 97 }), full('ZE', { saleDay: '2026-09-25', sold: 93, saleOpen: 92 }),
  full('ZB', { saleDay: '2026-09-23', sold: 97, breakClose: 96, saleOpen: 98 }), full('ZD'), full('ZC', { S: 99 }), full('ZG', { S: 98 }), full('ZF', { S: 91 }), full('ZR', { status: 'running' }),
];
const earlyByHand = () => [full('ZY', { sold: 50, saleDay: '2026-04-01' })];

describe('the whole measurement, by hand', () => {
  const m = kept(() => measureAll({ lateRows: lateByHand(), earlyRows: earlyByHand() }));
  it('the by-trade rule holds the by-trade room and the by-day rule the by-day room', () => {
    expect(m().rules.filter((r) => r.ranges !== null).map((r) => [r.id, Number(r.ranges.toFixed(9))])).toEqual([['no_room', 0], ['measured_trade', 0.2], ['measured_day', 2]]);
  });
  it('the counts, each by hand', () => {
    const c = m().late.counts;
    expect(c).toMatchObject({ followed: 29, finished: 28, running: 1, stops: 24, beyondPlan: 22, backBySale: 2, saleDays: 3, stockDays: 23, finishedIndependent: 27, independent: 23, independentBeyondPlan: 22, backBySaleIndependent: 1, onePerStock: 23, finishedOnePerStock: 27, firstSale: '2026-09-23', lastSale: '2026-09-25' });
    expect(c.medianTimesPlan).toBeCloseTo(3.4 / 3, 9);
  });
  it('a sale ON 25 Sep is in the reserved stretch, in both counts', () => {
    expect(m().late.beforeReserved).toMatchObject({ stops: 23, independent: 22 });
  });
  it('on the same mornings: the stop with no first-window history leaves every rule\'s count, not only its own', () => {
    expect(m().late.onTheSameMornings.written_low).toMatchObject({ known: 23, missing: 0 });
    expect(m().late.coverage.written_window).toMatchObject({ known: 23, missing: 1 });
    expect(m().late.coverage.written_low.medianRoom).toBeCloseTo(3, 9);
    expect(m().late.past.medianFall).toEqual({ firstWindow: 0.02, closeToLow: 0.04, storedOpen: 0.01, closeToLowAll: 0.04 });
  });
  it('the open against the sale: a fall the open hid, by the open\'s side of the breaking close', () => {
    expect(m().late.openAgainstSale).toEqual({ stockDays: 23, openUnknown: 0, understated: 6, openBelowTheClose: 3, openAboveTheClose: 2, openLevel: 1 });
  });
  it('the menu: what each band could offer money on, and the rest is Follow', () => {
    expect(m().bands.menu).toEqual({ today: { offered: 26, follow: 3, unknown: 0 }, one_range: { offered: 27, follow: 2, unknown: 0 } });
    expect(m().bands.independent.today.setups).toBe(24);
    expect(m().sizes.insideTheBand.today.no_room.entries).toBe(25);
  });
  it('each table is on its own budget, limit and cost', () => {
    const s = m().sizes;
    expect(s.low.written_low.median).toBeCloseTo(s.standard.written_low.median / 2, 3);
    expect(s.standard.no_room.median).toBe(20_000);
    expect(s.standardWithoutSlotLimit.no_room.median).toBeGreaterThan(22_000);
    expect(s.standardWidestCost.written_low.median).toBeLessThan(s.standard.written_low.median);
    expect(s.lossesLow.written_low.trade.plannedMedian).toBeCloseTo(1000 / 3, 3);
  });
  it('the swing thirds and the groups: a setup on a cut is in the upper third, and in one only', () => {
    expect(SWING_CUTS.map((c) => [c.from, c.to])).toEqual([[0, 0.023], [0.023, 0.029], [0.029, Infinity]]);
    expect(m().bands.bySwing.map((x) => x.setups)).toEqual([27, 1, 1]);
    expect(m().bands.byGroup.map((x) => [x.id, x.setups])).toEqual([['trend', 4], ['cash', 0], ['books', 0], ['field', 29]]);
  });
  it('Astra\'s figures stand as given, and one that differs says so', () => {
    const list = (run) => Object.fromEntries(m().controls.filter((c) => c.run === run).map((c) => [c.measure, c.astra]));
    expect(list('late')).toEqual({ stops: 237, onePerStock: 127, independent: 121, sixtyMornings: 214, coveredFirstWindow: 212, standInOnTheSame: 213, finishedIndependent: 205, openUnderstated: 53, openBelowTheClose: 36, openAboveTheClose: 16, openLevel: 1, beforeReserved: 167, beforeReservedIndependent: 84, backBySale: 66, backBySaleIndependent: 40, stockDays: 162, saleDays: 68, finishedOnePerStock: 216, tooClose: 351, inside: 131, tooFar: 9, floorInside: 192, letIn: 82, takenOut: 21 });
    expect(list('early')).toEqual({ stops: 208, onePerStock: 94, independent: 91, sixtyMornings: 54, coveredFirstWindow: 52 });
    for (const c of m().controls) expect([c.measure, c.agrees]).toEqual([c.measure, c.here === c.astra]);
    expect(m().controls.find((c) => c.run === 'late' && c.measure === 'openLevel').agrees).toBe(true);
    expect(m().controls.find((c) => c.run === 'late' && c.measure === 'stops').agrees).toBe(false);
  });
  it('the band figures set beside Astra\'s are each band\'s own', () => {
    const here = Object.fromEntries(m().controls.filter((c) => c.run === 'late').map((c) => [c.measure, c.here]));
    expect(['tooClose', 'inside', 'tooFar', 'floorInside', 'letIn', 'takenOut'].map((k) => here[k])).toEqual([2, 26, 1, 27, 1, 0]);
  });
  it('a stop whose saved shortfall is not its line less its sale: the dollars and the coverage disagree, and the run stops', () => {
    const odd = full('ZV', { sold: 95 });
    odd.stop.whole = 0; // it sold 2 below the line
    expect(() => measureAll({ lateRows: [...lateByHand(), odd], earlyRows: earlyByHand() })).toThrow(/no_room, trade: the dollars and the coverage disagree/);
  });
  it('a stop that cannot be sized is unknown to the dollars and to the coverage alike, so the two still agree', () => {
    const odd = full('ZV', { sold: 95, change: { openingVolume: { ok: false, reason: 'bar_missing' } } });
    const s = measureAll({ lateRows: [...lateByHand(), odd], earlyRows: earlyByHand() });
    expect(s.sizes.lossesStandard.no_room.trade).toMatchObject({ of: 25, sized: 24, undecided: 1, beyondPlan: 22, planOf: 24 });
    expect(s.late.coverage.no_room.trade).toEqual({ covered: 2, of: 25, undecided: 0 });
  });
  it('the missing mornings: up to five are named, six or more are counted with the newest of them', () => {
    const gone = (n, symbol) => full(symbol, { sold: 95, firstWindow: { ok: false, reason: 'price_missing', dates: Array.from({ length: n }, (_, i) => `2026-05-${String(20 - i)}`) } });
    const s = measureAll({ lateRows: [...lateByHand(), gone(5, 'ZV'), gone(6, 'ZW'), gone(9, 'ZX')], earlyRows: earlyByHand() });
    expect(s.late.past.missingMornings).toEqual({ byDate: { '2026-05-01': 1, '2026-05-16 and 2026-05-17 and 2026-05-18 and 2026-05-19 and 2026-05-20': 1 }, many: { stops: 2, fewest: 6, most: 9, newest: '2026-05-20' } });
    expect(renderTables(s)).toContain('Past mornings: 2 stops lack 6 to 9 mornings, none later than 2026-05-20; 1 lack 2026-05-01; 1 lack 2026-05-16 and');
    expect(renderTables(s)).toContain('## 5 Dec run: why a fall is missing\n\nFirst window: none. Close to low: none. Stored open: none. Past mornings: none.');
  });
  it('every known total is enforced, in both runs', () => {
    const right = () => ({ late: { counts: { followed: 491, finished: 426, stops: 237, beyondPlan: 171 } }, early: { counts: { followed: 377, finished: 377, stops: 208 } } });
    expect(() => mustMatch(right())).not.toThrow();
    for (const [run, k] of [['late', 'followed'], ['late', 'finished'], ['late', 'stops'], ['late', 'beyondPlan'], ['early', 'followed'], ['early', 'finished'], ['early', 'stops']]) {
      const wrong = right(); wrong[run].counts[k] -= 1;
      expect(() => mustMatch(wrong)).toThrow(new RegExp(`${run} ${k}`));
    }
  });
});

describe('the tables say what the summary says', () => {
  const lines = (t) => t.split('\n').slice(2);
  const four = (f) => Object.fromEntries(['trade', 'stockDay', 'day', 'independent'].map((v, i) => [v, f(i + 1)]));
  it('the parts and the room: each figure under its own heading', () => {
    const cell = (i) => ({ n: 10 * i, median: i, mean: i + 0.1, p75: 77, p90: i + 0.2, p95: i + 0.3, worst: i + 0.4, aboveZero: i });
    const t = lines(partsTable(four((i) => ({ part1: cell(i), part2: cell(i + 4), whole: { ...cell(i), median: null } }))));
    expect(t[0]).toBe('| Line to breaking close | Every stop | 10 | 1.00 | 1.10 | 1.20 | 1.30 | 1.40 | 1 of 10 |');
    expect(t[2]).toBe('| Line to breaking close | By exit day | 30 | 3.00 | 3.10 | 3.20 | 3.30 | 3.40 | 3 of 30 |');
    expect(t[5]).toBe('| Breaking close to sale | By stock and exit day | 60 | 6.00 | 6.10 | 6.20 | 6.30 | 6.40 | 6 of 60 |');
    expect(t[8].split(' | ')[3]).toBe('–'); // a missing figure is a dash, never 0
    expect(lines(roomTable(four((i) => ({ n: i, room: i + 0.5, range: { lo: i, hi: i + 1, days: 9 + i }, atOrBeyond: 20 + i }))))[1]).toBe('| By stock and exit day | 2 | 11 | 2.50 | 2.00 to 3.00 | 22 |');
  });
  it('coverage, sizes and losses: each figure under its own heading', () => {
    const rule = [{ id: 'x', label: 'X', ranges: 1.5 }];
    expect(lines(coverageTable({ x: { known: 8, missing: 2, trade: { covered: 1, of: 8, undecided: 0 }, stockDay: { covered: 2, of: 8, undecided: 0 }, day: { covered: 3, of: 8, undecided: 5 }, independent: { covered: 4, of: 8, undecided: 0 }, medianRoom: 2.85 } }, rule))).toEqual(['| X, 1.50 | 8 / 2 | 1 of 8 (12.5%) | 2 of 8 (25.0%) | 3 of 8 (37.5%), 5 undecided | 4 of 8 (50.0%) | 2.85 |']);
    expect(lines(sizeTable({ x: { entries: 9, sized: 7, median: 6700, independent: { sized: 5, median: 6500 }, p10: 1000, p90: 9000, setBy: { budget: 1, slot: 2, day: 3, opening: 4 }, below: { slot: 5, day: 6, opening: 7 }, follow: { 'room_unknown:price_missing': 2 } } }, rule))).toEqual(['| X | 7 / 2 | $6,700 | $6,500 (5) | $1,000 to $9,000 | 1 / 2 / 3 / 4 | 5 / 6 / 7 | 2 room unknown: price missing |']);
    const loss = (i) => ({ of: 9, sized: 8, undecided: 1, plannedMedian: 600, lostMedian: 810 + i, lostP95: 980 + i, lostP95Range: { lo: 900, hi: 990 + i }, lostWorst: 1000 + i, beyondPlan: 4, planOf: 8, beyondBudget: 2, worstTimesPlan: 1.67 });
    expect(lines(lossTable({ x: four((i) => loss(i - 1)) }, rule))).toEqual(['| X | 8 of 9 | $600 | $810 | $980 | $1,000 | 4 of 8 (50.0%) | 2 of 8 (25.0%) | 1.67 |']);
    const t = lines(lossViewsTable({ x: four((i) => loss(i)) }, rule));
    expect([t[0], t[2]]).toEqual(['| X | Every stop | 8 / 1 | $811 | $981 | $900 to $991 | $1,001 | 4 of 8 (50.0%) |', '| X | By exit day | 8 / 1 | $813 | $983 | $900 to $993 | $1,003 | 4 of 8 (50.0%) |']);
    const side = { lossViews: four((i) => ({ n: 10 * i, median: i / 100, p95: i / 50 })), wholeViews: four((i) => ({ n: i === 4 ? 0 : 20, median: i, p95: i + 1 })) };
    expect(lines(sideViewsTable([['S', side]]))).toEqual(['| S | share of the price paid | 1.0%; too few (10) | 2.0%; 4.0% (20) | 3.0%; 6.0% (30) | 4.0%; 8.0% (40) |', '| S | ranges below the line | 1.00; 2.00 (20) | 2.00; 3.00 (20) | 3.00; 4.00 (20) | – |']);
  });
  it('the band tables: too few stops says so, a percent is a percent', () => {
    const set = { setups: 5, finished: 4, byStop: 3, atDeadline: 1, running: 1, gained: 1, averageReturn: { n: 4, tooFew: true }, againstFund: { n: 40, tooFew: false, mean: 0.012, range: { lo: -0.01, hi: 0.03 } }, stops: 3, lostMoreThanPlanned: 2, medianLoss: 0.055, medianWhole: 0.4, p95Whole: 1.9, backAtTheLineBySale: 1 };
    expect(lines(bandTable([['A', set], ['B', { ...set, stops: 20 }]])).map((l) => l.split(' | ').slice(1).join(' | '))).toEqual([
      '5 | 5 |', '4: 3, 1 | 4: 3, 1 |', '1 | 1 |', '1 of 4 (25.0%) | 1 of 4 (25.0%) |', 'too few (4) | too few (4) |', '+1.20 (−1.00 to +3.00) | +1.20 (−1.00 to +3.00) |',
      '2 of 3 (66.7%) | 2 of 20 (10.0%) |', '5.5% | 5.5% |', '0.40, too few | 0.40, 1.90 |', '1 of 3 (33.3%) | 1 of 20 (5.0%) |',
    ]);
    const c = (setups, stops, medianLoss) => ({ setups, stops, medianLoss });
    expect(lines(sliceTable([{ label: 'L', setups: 9, today: { close: c(1, 0, null), in: c(2, 1, 0.02), far: c(3, 1, 0.03) }, one_range: { close: c(4, 1, 0.04), in: c(5, 1, 0.05), far: c(6, 1, 0.06) } }]))).toEqual(['| L | 9 | 1 / 2 / 3 | 0 / 1 / 1 | – / 2.0% / 3.0% | 4 / 5 / 6 | 1 / 1 / 1 | 4.0% / 5.0% / 6.0% |']);
    const some = { close: c(1, 0, null), in: c(2, 0, null), far: c(3, 0, null) };
    expect(lines(sliceTable([{ label: 'L', setups: 7, today: { ...some, unknown: 0 }, one_range: { ...some, unknown: 1 } }]))[0]).toBe('| L | 7 | 1 / 2 / 3 | 0 / 0 / 0 | – / – / – | 1 / 2 / 3, 1 unknown | 0 / 0 / 0 | – / – / – |');
  });
  it('each section prints its own run, budget and band', () => {
    const s = measureAll({ lateRows: lateByHand(), earlyRows: earlyByHand() });
    s.bands.menu = { today: { offered: 131, follow: 360, unknown: 0 }, one_range: { offered: 192, follow: 299, unknown: 1 } };
    const text = renderTables(s);
    const section = (title) => { const i = text.indexOf(`## ${title}\n\n`); expect([title, i >= 0]).toEqual([title, true]); const from = i + title.length + 5; const end = text.indexOf('\n\n## ', from); return text.slice(from, end < 0 ? undefined : end).trim(); };
    expect(section('4 Dec run: the two parts')).toBe(partsTable(s.late.parts));
    expect(section('4 Dec run: the measured room')).toBe(roomTable(s.late.room));
    expect(section('4 Dec run: sold before 25 Sep only, the measured room')).toBe(roomTable(s.late.beforeReserved.room));
    expect(section('5 Dec run: the two parts')).toBe(partsTable(s.early.parts));
    expect(section('5 Dec run: the measured room')).toBe(roomTable(s.early.room));
    expect(section('Positions, standard budget, finished entries, before selling cost')).toBe(sizeTable(s.sizes.standard, s.rules));
    expect(section('Positions, low budget, finished entries, before selling cost')).toBe(sizeTable(s.sizes.low, s.rules));
    expect(section('Positions, standard budget, without the 20% limit')).toBe(sizeTable(s.sizes.standardWithoutSlotLimit, s.rules));
    expect(section('Positions, standard budget, widest selling cost')).toBe(sizeTable(s.sizes.standardWidestCost, s.rules));
    expect(section('Losses at the stop, standard budget, by trade, before selling cost')).toBe(lossTable(s.sizes.lossesStandard, s.rules));
    expect(section('Losses at the stop, standard budget, counted four ways, before selling cost')).toBe(`${lossViewsTable(s.sizes.lossesStandard, s.rules)}\n\nA day with a stop that could not be sized is undecided: it is in neither the middle nor the 95 of 100. "Worst" counts every stop that could be sized. "Lost more than planned" counts an undecided day when one of its known stops already ran past its plan.`);
    expect(section('Losses at the stop, low budget, by trade, before selling cost')).toBe(lossTable(s.sizes.lossesLow, s.rules));
    expect(section('4 Dec run: stops each room would have covered')).toContain(coverageTable(s.late.coverage, s.rules));
    expect(section('4 Dec run: the same, on the stops with 60 past mornings')).toBe(coverageTable(s.late.onTheSameMornings, s.rules));
    expect(section('5 Dec run: stops each room would have covered (the measured rooms are the 4 Dec run\'s)')).toBe(coverageTable(s.early.coverage, s.rules));
    expect(section('What each band refuses')).toBe(bandTable([['Today: too close', s.bands.all.today.close], ['Today: too far', s.bands.all.today.far], ['One range: too close', s.bands.all.one_range.close], ['One range: too far', s.bands.all.one_range.far]]));
    expect(section('The two bands, independent cases')).toBe(bandTable([['Today, 3% to 8%', s.bands.independent.today], ['One range to 8%', s.bands.independent.one_range]]));
    expect(section('By daily swing')).toBe(sliceTable(s.bands.bySwing));
    expect(section('By group')).toBe(sliceTable(s.bands.byGroup));
    expect(section('What the menu could offer money on')).toContain('| Today, 3% to 8% | 131 | 360 | 0 |\n| One average range to 8% | 192 | 299 | 1 |');
    s.bands.all.letIn = { ...s.bands.all.letIn, setups: 82 }; s.bands.all.takenOut = { ...s.bands.all.takenOut, setups: 21 };
    expect(renderTables(s)).toMatch(/\| {2}\| Today, 3% to 8% \| One range to 8% \| Let in by one range \| Taken out by one range \| Inside both \|\n[-|]+\n\| Setups \| \d+ \| \d+ \| 82 \| 21 \|/);
    expect(section('Astra\'s and the build prompt\'s figures beside this code\'s')).toContain('| All stops | 4 Dec | 237 | 24 | **no** |');
    expect(section('Astra\'s and the build prompt\'s figures beside this code\'s')).toContain('| of those, level | 4 Dec | 1 | 1 | yes |');
  });
});

describe('nothing in a table is another table\'s', () => {
  const gone = { ok: false, reason: 'price_missing', dates: ['2026-02-02'] };
  const s = kept(() => measureAll({
    lateRows: [...lateByHand(), full('ZH', { S: 99, sold: 98 }), full('ZI', { S: 91, sold: 90 }), full('ZJ', { S: 98, sold: 97 })],
    earlyRows: [...earlyByHand(), full('ZX', { sold: 90, saleDay: '2026-04-02', firstWindow: gone })],
  }));
  const body = (title) => { const text = renderTables(s()); const i = text.indexOf(`## ${title}\n\n`); expect([title, i >= 0]).toEqual([title, true]); const from = i + title.length + 5; const end = text.indexOf('\n\n## ', from); return text.slice(from, end < 0 ? undefined : end).trim(); };
  it('the stops sold before 25 Sep, and the January to May stops with every morning, print their own rows', () => {
    const [own, whole] = [partsTable(s().late.beforeReserved.parts), partsTable(s().late.parts)];
    expect(own).not.toBe(whole);
    expect(body('4 Dec run: sold before 25 Sep only, the two parts')).toBe(own);
    const [same, all] = [coverageTable(s().early.onTheSameMornings, s().rules), coverageTable(s().early.coverage, s().rules)];
    expect(same).not.toBe(all);
    expect(body('5 Dec run: the same, on the stops with 60 past mornings')).toBe(same);
  });
  it('the loss on each side stands beside its own side, and each band\'s middle position under its own band', () => {
    const b = s().bands.all;
    expect(['close', 'in', 'far'].map((k) => [b.today[k].stops, b.one_range[k].stops])).toEqual([[2, 1], [24, 25], [1, 1]]);
    expect(body('The loss at the stop on each side, counted four ways')).toBe(sideViewsTable([['Today: too close', b.today.close], ['Today: inside', b.today.in], ['Today: too far', b.today.far], ['One range: too close', b.one_range.close], ['One range: inside', b.one_range.in], ['One range: too far', b.one_range.far]]));
    const real = s().sizes.insideTheBand;
    const put = (entries, median) => Object.fromEntries(s().rules.map((r) => [r.id, { entries, sized: entries, median }]));
    try {
      s().sizes.insideTheBand = { today: put(3, 1_111), one_range: put(4, 2_222) };
      const t = body('Middle standard position on the finished entries each band accepts, before selling cost');
      expect(t).toMatch(/Today \(3 finished of \d+\) \| One range \(4 finished of \d+\)/);
      expect(t).toContain('| No room (the replay\'s plan) | $1,111 | $2,222 |');
    } finally { s().sizes.insideTheBand = real; }
  });
  it('independent means the independent ones: the second entry of a stock is left out of the sizes, the losses and the bands', () => {
    const [z, b] = [s().sizes, s().bands];
    expect([z.standard.no_room.sized, z.standard.no_room.independent.sized, z.low.no_room.independent.sized]).toEqual([31, 30, 30]);
    expect([z.lossesStandard.no_room.trade.of, z.lossesStandard.no_room.independent.of]).toEqual([27, 26]);
    const field = b.byGroup.find((g) => g.id === 'field');
    for (const [what, side] of [['all', b.all.today.in], ['independent', b.independent.today], ['calm', b.bySwing[0].today.in], ['field', field.today.in]]) expect([what, side.lossViews.trade.n - side.lossViews.independent.n]).toEqual([what, what === 'independent' || what === 'calm' ? (what === 'calm' ? 1 : 0) : 1]);
  });
});

describe('the dollars when a day is not wholly known', () => {
  it('a day with one unsized stop: its known loss is still the worst we know, though the day is in no middle or 95 of 100', () => {
    const dark = { firstWindow: { ok: false, reason: 'price_missing', dates: ['2026-05-01'] } };
    const rows = [full('ZZA', { sold: 80, saleDay: '2026-09-21' }), full('ZZB', { sold: 96, saleDay: '2026-09-21', ...dark }), full('ZZC', { sold: 96, saleDay: '2026-09-22' })];
    const l = lossesOf({ stops: rows, rule: RULES.written_window, budget: BUDGETS.standard });
    expect([l.day.sized, l.day.undecided, l.day.beyondPlan, l.day.planOf]).toEqual([1, 1, 1, 2]);
    expect(l.day.lostWorst).toBe(l.trade.lostWorst);
    expect(l.day.worstTimesPlan).toBe(l.trade.worstTimesPlan);
    expect(l.day.lostP95).toBeLessThan(l.day.lostWorst);
    expect(l.day.worstTimesPlan).toBeGreaterThan(1);
  });
  it('the worst times the plan is the worst stop\'s, not that of the day\'s largest loss in dollars', () => {
    // no room: ZZA plans 9 a share and loses 10 of 100, ZZB plans 1 and loses 3 on the same capped $20,000
    const l = lossesOf({ stops: [full('ZZA', { S: 91, sold: 90 }), full('ZZB', { S: 99, sold: 97 })], rule: RULES.no_room, budget: BUDGETS.standard });
    expect(l.day.lostWorst).toBeGreaterThan(l.trade.lostMedian);
    expect(l.day.worstTimesPlan).toBeCloseTo(3, 9);
  });
  it('a sale exactly at the plan is inside it, for the coverage and the dollars alike; a measured room below zero is no room', () => {
    const tie = { ...full('ZZA', { sold: 46.6, S: 47.7, atr: 1.1 }), fill: 50 };
    tie.past = { ...tie.past, firstWindow: known(0, 'first_window') };
    expect(coveredBy(RULES.written_window)(tie)).toBe(true);
    expect(lossesOf({ stops: [tie], rule: RULES.written_window, budget: BUDGETS.standard }).trade.beyondPlan).toBe(0);
    const above = full('ZZB', { sold: 97.5 });
    const under = { id: 'measured_trade', label: '', ranges: -0.4 };
    expect([coveredBy(under)(above), coveredBy(under)(full('ZZC', { sold: 96.9 }))]).toEqual([true, false]);
    expect(lossesOf({ stops: [above], rule: under, budget: BUDGETS.standard }).trade.beyondPlan).toBe(0);
  });
});

describe('the guards before and after the measurement', () => {
  const digest = (text) => createHash('sha256').update(text).digest('hex');
  const folder = (files, body) => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'stop-room-'));
    try {
      for (const [f, text] of Object.entries(files)) { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); writeFileSync(path.join(root, f), text); }
      return body(root);
    } finally { rmSync(root, { recursive: true, force: true }); }
  };
  it('the 4 Dec folder: a changed recorded file, any other changed file, or one file more stops the run', () => {
    folder({ 'trades.json': '{}', 'other.json': '1' }, (root) => {
      const { files, digest: d } = folderOf(root);
      const want = { id: 'late', files, digest: d, sha: { 'trades.json': digest('{}') } };
      expect(checkLate(root, want).files).toBe(2);
      expect(() => checkLate(root, { ...want, files: 3 })).toThrow(/holds 2 files, not 3/);
      expect(() => checkLate(root, { ...want, sha: { 'trades.json': digest('[]') } })).toThrow(/trades.json is not the recorded file/);
      writeFileSync(path.join(root, 'other.json'), '2');
      expect(() => checkLate(root, want)).toThrow(/folder digest differs/);
    });
  });
  it('the 5 Dec folder: its trades must be the listed first attempt\'s in all but the fund return and the results date', () => {
    const trade = (change = {}, extra = {}) => JSON.stringify({ 'n|ZZA': { fill: 1, ...change, extra: { atr: 2, fundReturn: null, hold: null, ...extra } } });
    const make = (mine, body) => {
      const first = trade();
      folder({ 'run/trades.json': mine, 'run-20261205/trades.json': first, 'list.sha256': `${digest(first)}  ./trades.json\n` }, (root) => {
        const { files, digest: d } = folderOf(path.join(root, 'run'));
        body(path.join(root, 'run'), { id: 'early', files, digest: d, list: 'list.sha256', listed: 1 });
      });
    };
    make(trade({}, { fundReturn: 0.1, hold: 'x' }), (dir, want) => {
      expect(checkEarly(dir, want).isListed('trades.json')).toBe(false); // the retry's own file is not the listed one
      expect(checkEarly(dir, want).trades['n|ZZA'].extra.fundReturn).toBeNull(); // so the trades handed on are the first attempt's
      expect(() => checkEarly(dir, { ...want, digest: 'other' })).toThrow(/folder digest differs/);
      expect(() => checkEarly(dir, { ...want, listed: 2 })).toThrow(/names 1 files, not 2/);
    });
    make(trade({ fill: 2 }), (dir, want) => expect(() => checkEarly(dir, want)).toThrow(/differs from the listed first attempt/));
    make(trade({}, { atr: 3 }), (dir, want) => expect(() => checkEarly(dir, want)).toThrow(/differs from the listed first attempt/));
  });
  it('the reader: both series end at the 12 June edge, only the opening hour is kept, and a file off the list is refused', () => {
    const bar = (datetime) => ({ datetime, close: 1, volume: 1 });
    const files = {
      'daily/bars/ZZA.json': JSON.stringify({ payload: [{ date: '2026-06-15', close: 2 }, { date: '2026-06-12', close: 1 }] }),
      'intraday/bars/ZZA.json': JSON.stringify({ payload: ['2026-06-12 13:25:00', '2026-06-12 13:30:00', '2026-06-12 14:55:00', '2026-06-12 15:00:00', '2026-06-15 13:55:00'].map(bar) }),
    };
    folder(files, (root) => {
      const cut = readerOf(root, { edge: '2026-06-12' });
      expect(cut.dailyOf('ZZA').map((r) => r.date)).toEqual(['2026-06-12']);
      expect(cut.candlesOf('ZZA').map((c) => c.datetime)).toEqual(['2026-06-12 13:30:00', '2026-06-12 14:55:00']);
      expect(readerOf(root).candlesOf('ZZA')).toHaveLength(3);
      expect(cut.candlesOf('ZZB')).toBeNull();
      expect(() => cut.dailyOf('ZZB')).toThrow(/no daily bars for ZZB/);
      expect(() => readerOf(root, { allowed: () => false }).candlesOf('ZZA')).toThrow(/not on the run's own hash list/);
    });
    expect([OPENING(bar('2026-01-05 14:55:00')), OPENING(bar('2026-01-05 14:55:01')), OPENING(null)]).toEqual([true, false, false]);
  });
  it('a stock named in the summary is found as a whole word, and only so', () => {
    expect(namesIn(new Set(['ZZA', 'ZZ.B', 'ON']), '{"note": "ZZA, sold.", "x": "ZZ.B.", "y": "TIO ON-ice"}')).toEqual(['ZZA', 'ZZ.B']);
    expect(tidy({ a: [1.23456789], b: null, c: 'x' })).toEqual({ a: [1.234568], b: null, c: 'x' });
  });
  it('a whole run on two small folders: files in, files out; the past mornings come from the other run, up to 12 June and no later', () => {
    const late = world({ ...LOWER, symbol: 'ZZA', entry: '2026-07-01', closes: { 2: 97 }, sale: { 3: 96.2 } });
    const own = late.candles.filter((c) => !['2026-06-10', '2026-06-15'].includes(c.datetime.slice(0, 10)));
    const early = world({ symbol: 'ZZY', entry: '2026-05-04', closes: { 1: 90 }, sale: { 2: 80 } });
    const json = (x) => JSON.stringify(x);
    const payload = (x) => json({ payload: x });
    const run = (mornings, known, body) => {
      const lateFiles = { 'trades.json': json({ [late.key]: late.trade }), 'inputs/nights.json': json([late.record]), 'daily/bars/ZZA.json': payload(late.daily), 'intraday/bars/ZZA.json': payload(mornings) };
      const first = json({ [early.key]: early.trade });
      const earlyFiles = { 'trades.json': json({ [early.key]: { ...early.trade, extra: { ...early.trade.extra, fundReturn: 0.5 } } }), 'stage1/nights.json': json([early.record]), 'daily/bars/ZZY.json': payload(early.daily), 'intraday/bars/ZZY.json': payload(early.candles), 'intraday/bars/ZZA.json': payload(late.candles) };
      const list = Object.entries({ ...earlyFiles, 'trades.json': first }).map(([f, x]) => `${digest(x)}  ./${f}\n`).join('');
      const files = { ...Object.fromEntries(Object.entries(lateFiles).map(([f, x]) => [`late/${f}`, x])), ...Object.fromEntries(Object.entries(earlyFiles).map(([f, x]) => [`run/${f}`, x])), 'run-20261205/trades.json': first, 'list.sha256': list };
      return folder(files, (root) => {
        const [l, e] = [folderOf(path.join(root, 'late')), folderOf(path.join(root, 'run'))];
        const want = { late: { id: 'late', files: l.files, digest: l.digest, sha: {}, fetchedAt: '2026-12-04T23:30:00.000Z' }, early: { id: 'early', files: e.files, digest: e.digest, list: 'list.sha256', listed: 5, fetchedAt: '2026-12-06T00:17:43.937Z' }, must: { late: { stops: 1 }, early: { stops: 1 } }, ...known };
        return body(() => main(['--late', path.join(root, 'late'), '--early', path.join(root, 'run'), '--out', path.join(root, 'out')], want), path.join(root, 'out'));
      });
    };
    const quiet = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    try {
      // this run holds no bar of 10 June and the other does; with 15 June gone too, the other's bars of that day are past its cut
      const only10 = [...own, ...late.candles.filter((c) => c.datetime.startsWith('2026-06-15'))];
      run(only10, {}, (go, out) => {
        const s = go();
        expect([s.late.past.missing.firstWindow, s.late.past.missingMornings]).toEqual([{}, { byDate: {}, many: null }]);
        expect([s.late.counts.stops, s.early.counts.stops]).toEqual([1, 1]);
        const saved = JSON.parse(readFileSync(path.join(out, 'summary.json'), 'utf8'));
        expect(saved.stopPaths.late).toMatchObject({ rows: 1, file: 'stops-20261204.json', sha256: digest(readFileSync(path.join(out, 'stops-20261204.json'), 'utf8')) });
        expect(readFileSync(path.join(out, 'tables.md'), 'utf8')).toBe(renderTables(saved));
        expect(saved.inputs.early.trades).toBe(digest(json({ [early.key]: early.trade })));
      });
      run(own, {}, (go) => expect(go().late.past.missingMornings).toEqual({ byDate: { '2026-06-15': 1 }, many: null }));
      run(only10, { must: { late: { stops: 2 }, early: {} } }, (go) => expect(go).toThrow(/late stops: 1, not the known 2/));
    } finally { quiet.mockRestore(); }
  });
  it('a run that would write a stock\'s name into the summary stops before it writes one', () => {
    const symbol = 'Setups'; // an invented stock whose name the tables do print
    const [late, early] = [world({ ...LOWER, symbol }), world({ symbol: 'ZZY', entry: '2026-05-04' })];
    const files = (w, nights) => ({ 'trades.json': JSON.stringify({ [w.key]: w.trade }), [nights]: JSON.stringify([w.record]), [`daily/bars/${w.symbol}.json`]: JSON.stringify({ payload: w.daily }), [`intraday/bars/${w.symbol}.json`]: JSON.stringify({ payload: w.candles }) });
    const e = files(early, 'stage1/nights.json');
    const under = (dir, list) => Object.fromEntries(Object.entries(list).map(([f, x]) => [`${dir}/${f}`, x]));
    const quiet = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    try {
      folder({ ...under('late', files(late, 'inputs/nights.json')), ...under('run', e), 'run-20261205/trades.json': e['trades.json'], 'list.sha256': Object.entries(e).map(([f, x]) => `${digest(x)}  ${f}\n`).join('') }, (root) => {
        const [l, r] = [folderOf(path.join(root, 'late')), folderOf(path.join(root, 'run'))];
        const known = { late: { id: 'late', files: l.files, digest: l.digest, sha: {}, fetchedAt: '2026-12-04T23:30:00.000Z' }, early: { id: 'early', files: r.files, digest: r.digest, list: 'list.sha256', listed: 4, fetchedAt: '2026-12-06T00:17:43.937Z' }, must: { late: {}, early: {} } };
        expect(() => main(['--late', path.join(root, 'late'), '--early', path.join(root, 'run'), '--out', path.join(root, 'out')], known)).toThrow(/a stock's name reached the summary: Setups/);
        expect(existsSync(path.join(root, 'out', 'summary.json'))).toBe(false);
      });
    } finally { quiet.mockRestore(); }
  });
});
