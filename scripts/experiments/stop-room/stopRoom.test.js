// scripts/experiments/stop-room/stopRoom.test.js
//
// Beta task 5.4, room below the stop: the measurement, on trades worked by hand. Every trade goes through the replay's
// own follower (follow.mjs followTrade), so a fixture cannot disagree with the definition it tests. Invented stocks, no
// saved folder, no network, no store.

import { describe, it, expect } from 'vitest';
import { sessionAfter } from '../../../api/_utils/practiceField/windows.js';
import { getPreviousSessionDate } from '../../../api/_utils/marketSchedule.js';
import { toDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { followTrade } from '../base-cards-ten-session-replay/follow.mjs';
import { windowBarStart } from '../base-cards-first-measurement/prices.mjs';
import { rowsOf, stopOf, openingVolumeOf, bySession, stopPathOf, historyThrough } from './stops.mjs';
import * as V from './views.mjs';
import { sharesDown, sizeOfEntry, positionsOf, lossesOf, perShareOf, coveredBy, rulesOf, budgetUsd, BUDGETS, SLOT_CAP_USD, WIDEST_COST } from './sizes.mjs';
import { sideOf, bandTableOf, averageOf, sliceOf } from './band.mjs';
import { measureAll, mustMatch, tidy, beforeReserved, openAgainstSale } from './run.mjs';
import { renderTables } from './render.mjs';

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
  it('the range draws whole days: one day has no spread; the days, not the stops, are drawn; the same seed gives the same range', () => {
    const oneDay = Array.from({ length: 30 }, (_, i) => hand(`Z${i}`, '2026-07-01', i));
    const p95 = (days) => V.percentile(days.flat().map(V.inRanges.whole), 0.95);
    expect(V.rangeByDay(oneDay, V.dayOf, p95)).toEqual({ lo: 28, hi: 28, days: 1 });
    const two = [...oneDay, hand('ZZQ', '2026-07-02', 100)];
    const seen = [];
    V.rangeByDay(two, V.dayOf, (days) => { seen.push(days.map((d) => d.length).sort((a, b) => a - b).join()); return 0; }, { draws: 200 });
    expect([...new Set(seen)].sort()).toEqual(['1,1', '1,30', '30,30']);
    expect(V.rangeByDay(two, V.dayOf, p95)).toEqual(V.rangeByDay(two, V.dayOf, p95));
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
    for (const list of [[...rows, unknown], [unknown, ...rows]]) expect(lossesOf({ stops: list, rule: RULES.no_room, budget: BUDGETS.standard }).day).toMatchObject({ of: 2, sized: 1, undecided: 1, lostWorst: 200, beyondPlan: 1, planOf: 2 }); // ZZB ran past its plan whatever ZZC did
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
  it('the table: each side, what is let in and what is taken out; every setup is on one side of each band', () => {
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
    expect([t.one_range.unknown, t.one_range.in.setups, t.today.unknown, t.today.in.setups, t.takenOut.setups]).toEqual([1, 1, 0, 2, 1]);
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
    expect(m.bands.menu.today.offered + m.bands.menu.today.follow).toBe(5);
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
  it('the tables print from it with no blank that reads as a number, and name no stock', () => {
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
