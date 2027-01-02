// src/flagship/patterns.test.js
//
// The patterns on a stock's chart: each one on a small chart made for it, at the
// very numbers where it starts and ends; what a coach makes of them; and, for
// the three the game shares with Ideas, the app's own answer on the same days.

import { describe, expect, it } from 'vitest';
import { TF_SETUP_V1_THRESHOLDS as APP } from '../../api/_utils/setupEvaluator/thresholds.js';
import { computeTfFacts, derivePatterns, deriveRegime, entryChecks } from '../../api/_utils/setupEvaluator/tfSetupV1.js';
import { COACHES } from './coaches.js';
import { DAYS_NEEDED, PATTERNS, PATTERN_IDS, checksOf, patternFor, readChart, readDays, writePlan } from './patterns.js';

// ── Small charts ────────────────────────────────────────────────────────────

const dateOf = (k) => new Date(Date.UTC(2026, 9, 1 + k)).toISOString().slice(0, 10);
/** Days from their closes: each one opens at the close before it, goes half a dollar past both, and trades 1,000 shares. */
const daysOf = (closes, from = 0) => closes.map((close, k) => { const open = k ? closes[k - 1] : close; return { date: dateOf(from + k), open, high: Math.max(open, close) + 0.5, low: Math.min(open, close) - 0.5, close, volume: 1000 }; });
const line = (n, at) => Array.from({ length: n }, (_, k) => Math.round(at(k) * 100) / 100);
/** 60 days at $100, and 60 days that gain 20 cents a day, to $111.80. */
const flat = () => daysOf(line(60, () => 100)), rising = () => daysOf(line(60, (k) => 100 + 0.2 * k));
/** Changes some days, counted back from the last one: { 0: { close: 101 } }. */
const change = (days, changes) => days.map((d, k) => ({ ...d, ...changes[days.length - 1 - k] }));
/** The day so many days before the last one of sixty. */
const ago = (k) => dateOf(59 - k);
const FUND = { symbol: 'XLU', days: flat() }, SPY = { symbol: 'SPY', days: flat() };
const UP = { fund: { symbol: 'XLU', days: rising() }, spy: { symbol: 'SPY', days: rising() } };
const read = (days, more = {}) => readChart({ days, normalDayPct: 2, fund: FUND, spy: SPY, ...more });
/** How far a pattern came: its checks that hold, and the one that ended it with what it found. */
const end = (chart, id) => { const { there, checks } = chart.patterns[id], last = checks[checks.length - 1]; return { there, held: checks.filter((c) => c.holds === true).map((c) => c.id), ...(there ? {} : { ended: last.id, holds: last.holds, day: last.day, a: last.a, b: last.b }) }; };
/** It is there, and every one of its checks was made. */
const isThere = (id) => ({ there: true, held: checksOf(id) });

describe('the numbers of a chart', () => {
  it('needs 55 whole days, and reads no day before them', () => {
    const days = rising();
    expect(DAYS_NEEDED).toBe(55);
    expect(readDays(days.slice(-54))).toBeNull();
    expect(readDays(days.slice(-55))).toEqual(readDays(days));
    for (const price of ['open', 'high', 'low', 'close']) for (const gone of [null, undefined, 0, NaN, -5]) expect(readDays(change(days, { 30: { [price]: gone } }))).toBeNull();
    expect(readDays(change(days, { 55: { close: null } }))).not.toBeNull();
    for (const none of [undefined, null, []]) expect(readDays(none)).toBeNull();
    expect(read(days, { normalDayPct: null })).toBeNull();
    expect(read(days, { normalDayPct: 0 })).toBeNull();
  });

  it('are the averages, the highs and the lows of the days that have closed', () => {
    const f = readDays(change(rising(), { 1: { low: 108 }, 4: { low: 107 }, 7: { low: 106 }, 12: { high: 115 }, 25: { high: 130, low: 90 } }));
    expect(f).toMatchObject({
      last: ago(0), close: 111.8, before: 111.6, dayBefore: ago(1), fast: 109.9, slow: 106.9, slowThen: 105.9, slowBefore: 106.7,
      ceiling: { price: 115, date: ago(12) }, ceilingAge: 12, floor: { price: 106, date: ago(7) }, high: { price: 115, date: ago(12) }, low: { price: 106, date: ago(7) },
      low1: { price: 111.1, date: ago(0) }, low3: { price: 108, date: ago(1) }, low5: { price: 107, date: ago(4) }, low5Before: { price: 106, date: ago(7) },
      peak: { price: 115, date: ago(12) }, traded: 1, broke: null, then: { date: ago(20), close: 107.8 },
    });
    // a usual day is 1.20 wide; the one with the low of 108 was 4.10 wide (to 112.10), the one of 107 4.50, the one of 106 4.90, and the one with the high of 115 was 6.30
    expect(f.range).toBeCloseTo((10 * 1.2 + 4.1 + 4.5 + 4.9 + 6.3) / 14, 4);
  });

  it('counts the last day in some of them and not in others', () => {
    const f = readDays(change(flat(), { 0: { high: 105, low: 95, close: 104, volume: 3000 }, 20: { high: 103, low: 97 }, 21: { high: 109, low: 91 } }));
    expect([f.ceiling, f.ceilingAge, f.floor]).toEqual([{ price: 103, date: ago(20) }, 20, { price: 97, date: ago(20) }]); // the 20 days before the last
    expect([f.high, f.low]).toEqual([{ price: 105, date: ago(0) }, { price: 95, date: ago(0) }]); // the last 20 with it
    expect(f.traded).toBe(3);
  });

  it('of two that are even the later one counts', () => {
    const f = readDays(flat());
    expect([f.ceiling, f.ceilingAge, f.floor, f.low3, f.low5]).toEqual([{ price: 100.5, date: ago(1) }, 1, { price: 99.5, date: ago(1) }, { price: 99.5, date: ago(0) }, { price: 99.5, date: ago(0) }]);
  });

  it('a day\'s range takes in the gap it opened with', () => {
    const at = (day) => readDays(change(flat(), { 0: day })).range;
    expect(at({ high: 106, low: 104, close: 105 })).toBeCloseTo((13 + 6) / 14, 4); // up from 100
    expect(at({ high: 96, low: 94, close: 95 })).toBeCloseTo((13 + 6) / 14, 4);
    expect(at({ high: 103, low: 99, close: 102 })).toBeCloseTo((13 + 4) / 14, 4);
  });

  it('say how far each of the last 20 days went from the close before it', () => {
    const { swings } = readDays(change(rising(), { 0: { high: 103, low: 98 }, 19: { high: 105 }, 20: { high: 109 } }));
    expect(swings).toHaveLength(20);
    expect(swings[19].up).toBeCloseTo((103 / 111.6 - 1) * 100, 9);
    expect(swings[19].down).toBeCloseTo((98 / 111.6 - 1) * 100, 9);
    expect(swings[0].up).toBeCloseTo((105 / 107.8 - 1) * 100, 9);
  });

  it('what was traded is not known when one of the days has no number', () => {
    for (const k of [0, 1, 20]) expect(readDays(change(flat(), { [k]: { volume: null } })).traded).toBeNull();
    expect(readDays(change(flat(), { 21: { volume: null } })).traded).toBe(1);
  });
});

describe('each pattern, and what ends it', () => {
  it('eight of them, each of one kind, with names of their own', () => {
    expect(PATTERN_IDS).toEqual(['pullback', 'reclaim', 'climb', 'dip', 'newHigh', 'bounce', 'knock', 'threeUp']);
    expect(PATTERN_IDS.map((id) => PATTERNS[id].style)).toEqual(['balanced', 'balanced', 'balanced', 'bold', 'bold', 'bold', 'bold', 'safe']);
    expect(new Set(PATTERN_IDS.map((id) => PATTERNS[id].name)).size).toBe(8);
  });

  it('nothing is judged after the first check that does not hold', () => {
    const chart = read(flat());
    for (const id of PATTERN_IDS) { const { there, checks } = chart.patterns[id]; expect([id, there, checks.slice(0, -1).every((c) => c.holds === true), checks[checks.length - 1].holds === true]).toEqual([id, false, true, false]); }
    expect(chart.there).toEqual([]);
  });

  it('a pullback: an uptrend that dipped to its 20-day average and closed over it again', () => {
    const dip = (price, more) => read(change(rising(), { 1: { low: price }, ...more }));
    expect(dip(109.9).there).toContain('pullback'); // a low right at the average counts
    expect(dip(109.9).patterns.pullback.checks).toEqual([
      { id: 'trend', holds: true, day: ago(0), a: 109.9, b: 106.9 }, { id: 'rising', holds: true, day: ago(0), a: 106.9, b: 105.9 }, { id: 'dipped', holds: true, day: ago(1), a: 109.9, b: 109.9 },
      { id: 'resumed', holds: true, day: ago(0), a: 111.8, b: 109.9 }, { id: 'notStretched', holds: true, day: ago(0), a: 111.8, b: expect.closeTo(109.9 + (2 * (13 * 1.2 + 2.2)) / 14, 3) },
    ]);
    expect(end(dip(109.91), 'pullback')).toEqual({ there: false, held: ['trend', 'rising'], ended: 'dipped', holds: false, day: ago(1), a: 109.91, b: 109.9 });
    expect(end(read(change(rising(), { 2: { low: 109 } })), 'pullback')).toEqual(isThere('pullback'));
    expect(end(read(change(rising(), { 3: { low: 109 } })), 'pullback').ended).toBe('dipped'); // that is four days ago
    expect(end(dip(109, { 0: { close: 109.8 } }), 'pullback')).toMatchObject({ there: false, ended: 'resumed', a: 109.8, b: 109.8 }); // right at it is not over it
    expect(end(read(daysOf(line(60, (k) => 112 - 0.2 * k))), 'pullback')).toMatchObject({ held: [], ended: 'trend' });
    expect(end(read(flat()), 'pullback')).toMatchObject({ held: [], ended: 'trend', a: 100, b: 100 });
  });

  it('a pullback that ran too far already, by the last cent', () => {
    const limit = (close) => read(change(rising(), { 1: { low: 109 }, 0: { close, high: close } })).patterns.pullback.checks.at(-1);
    const edge = [...Array(600).keys()].map((k) => limit(Math.round((111.8 + k / 100) * 100) / 100)), over = edge.findIndex((c) => !c.holds);
    expect(edge[0]).toMatchObject({ id: 'notStretched', holds: true });
    expect(edge[over - 1].a).toBeLessThanOrEqual(edge[over - 1].b);
    expect(edge[over].a).toBeGreaterThan(edge[over].b);
    expect(edge.slice(over).every((c) => !c.holds)).toBe(true);
    const even = { 1: { low: 109.08 }, 0: { close: 112.6, high: 112.6, low: 111.4 } }; // its average is 109.94 and its range 1.33, so the limit is right at the close
    expect(end(read(change(rising(), even)), 'pullback')).toEqual(isThere('pullback'));
    expect(read(change(rising(), even)).patterns.pullback.checks.at(-1)).toMatchObject({ a: 112.6, b: 112.6 });
  });

  it('a pullback whose 50-day average does not rise is none', () => {
    const closes = [...line(40, (k) => 120 - 0.5 * k), ...line(20, (k) => 101 + 0.9 * k)], chart = read(daysOf(closes)); // it fell for forty days and ran for twenty
    expect(end(chart, 'pullback')).toMatchObject({ held: ['trend'], ended: 'rising' });
    expect(chart.facts.slow).toBeLessThanOrEqual(chart.facts.slowThen);
  });

  it('back above its average: the first close over the 50-day, by a stock that beats its sector', () => {
    const up = { 0: { close: 101 } }, fund = (last) => ({ fund: { symbol: 'XLU', days: change(flat(), { 0: { close: last } }) } });
    expect(end(read(change(flat(), up)), 'reclaim')).toEqual(isThere('reclaim'));
    expect(read(change(flat(), up)).patterns.reclaim.checks).toEqual([
      { id: 'wasUnder', holds: true, day: ago(1), a: 100, b: 100 }, { id: 'closedOver', holds: true, day: ago(0), a: 101, b: 100.02 }, // the day before it was right at the average
      { id: 'beatsSector', holds: true, day: ago(0), a: expect.closeTo(0.01, 9), b: 0, helper: 'XLU', since: ago(20) },
    ]);
    expect(end(read(change(flat(), { ...up, 1: { close: 100.1 } })), 'reclaim')).toMatchObject({ held: [], ended: 'wasUnder', a: 100.1, b: 100.002 });
    expect(end(read(flat()), 'reclaim')).toMatchObject({ held: ['wasUnder'], ended: 'closedOver', a: 100, b: 100 });
    expect(end(read(change(flat(), up), fund(101)), 'reclaim')).toMatchObject({ held: ['wasUnder', 'closedOver'], ended: 'beatsSector', holds: false }); // as fast as its sector is not ahead of it
    expect(end(read(change(flat(), up), fund(100.99)), 'reclaim')).toEqual(isThere('reclaim'));
    expect(read(change(flat(), up), { fund: null }).patterns.reclaim.checks.at(-1)).toMatchObject({ id: 'beatsSector', holds: null, b: null, helper: null }); // nobody knows
  });

  it('a steady climb: an uptrend over its 20-day average whose lows rise', () => {
    expect(end(read(rising()), 'climb')).toEqual(isThere('climb'));
    expect(end(read(change(rising(), { 2: { low: 109.3 } })), 'climb')).toMatchObject({ held: ['trend', 'resumed'], ended: 'higherLows', day: ago(2), a: 109.3, b: 109.3 }); // the week before went down to 109.30: as low is not higher
    expect(end(read(change(rising(), { 2: { low: 109.31 } })), 'climb')).toEqual(isThere('climb'));
    expect(end(read(change(rising(), { 4: { low: 109 } })), 'climb').ended).toBe('higherLows');
    expect(end(read(change(rising(), { 9: { low: 105 }, 4: { low: 106 } })), 'climb')).toEqual(isThere('climb'));
    expect(end(read(change(rising(), { 10: { low: 105 }, 4: { low: 106 } })), 'climb').ended).toBe('higherLows'); // eleven days ago is not the week before
    expect(end(read(change(rising(), { 0: { close: 109.8 } })), 'climb')).toMatchObject({ held: ['trend'], ended: 'resumed' });
  });

  it('a dip taken back: under the lowest price of 20 days and over it again on one busy day', () => {
    const dip = { low: 99.4, close: 99.6, volume: 1200 }, at = (day, more) => read(change(flat(), { 0: { ...dip, ...day }, ...more }));
    expect(end(at({}), 'dip')).toEqual(isThere('dip'));
    expect(at({}).patterns.dip.checks).toEqual([{ id: 'brokeFloor', holds: true, day: ago(0), a: 99.4, b: 99.5, since: ago(1) }, { id: 'closedOverFloor', holds: true, day: ago(0), a: 99.6, b: 99.5 }, { id: 'busy', holds: true, day: ago(0), a: 1.2, b: 1.2 }]);
    expect(end(at({ low: 99.5 }), 'dip')).toMatchObject({ held: [], ended: 'brokeFloor' });
    expect(end(at({ close: 99.5 }), 'dip')).toMatchObject({ held: ['brokeFloor'], ended: 'closedOverFloor' });
    expect(end(at({ volume: 1199 }), 'dip')).toMatchObject({ ended: 'busy', holds: false });
    expect(end(at({ volume: null }), 'dip')).toMatchObject({ ended: 'busy', holds: null, a: null });
    expect(end(at({}, { 20: { low: 99 } }), 'dip').ended).toBe('brokeFloor');
    expect(end(at({}, { 21: { low: 99 } }), 'dip')).toEqual(isThere('dip')); // that low is too old
  });

  it('a new high: a close over the highest price of 20 days, which had stood for a while', () => {
    const high = { 10: { high: 102 } }, at = (day, more) => read(change(flat(), { ...high, 0: { close: 102, high: 102.5, ...day }, ...more }));
    expect(end(at({}), 'newHigh')).toEqual(isThere('newHigh')); // a close right at the old high is enough
    expect(at({}).patterns.newHigh.checks).toEqual([
      { id: 'oldHigh', holds: true, day: ago(10), a: 102, b: 10 }, { id: 'brokeOut', holds: true, day: ago(0), a: 102, b: 102 }, { id: 'busier', holds: true, day: ago(0), a: 1, b: 1 }, { id: 'stillAbove', holds: true, day: ago(0), a: 102, b: 102 },
    ]);
    expect(end(at({ close: 101.99 }), 'newHigh')).toMatchObject({ held: [], ended: 'oldHigh', day: ago(10), a: 102, b: 10 });
    expect(end(at({ volume: 999 }), 'newHigh')).toMatchObject({ held: ['oldHigh', 'brokeOut'], ended: 'busier', holds: false, a: 0.999 });
    expect(end(at({ volume: null }), 'newHigh')).toMatchObject({ ended: 'busier', holds: null });
    expect(end(at({}, { 2: { high: 103 } }), 'newHigh').ended).toBe('oldHigh'); // it has to be over the newer highs too
  });

  it('a high has to have stood for more than three days, and its break is news for three closes', () => {
    const made = (k) => { const { there, checks: [old] } = read(change(flat(), { [k]: { high: 102 }, 0: { close: 102.2, high: 102.5 } })).patterns.newHigh; return [there, old.a]; };
    expect([made(4), made(20)]).toEqual([[true, 102], [true, 102]]);
    expect(made(3)).toEqual([true, 100.5]); // the one of three days ago is too new: the high it broke is the older one
    expect(made(21)).toEqual([true, 100.5]); // and that one is too old
    const first = read(change(flat(), { 15: { high: 102 }, 1: { close: 102, high: 102.3 }, 0: { close: 102.2, high: 102.4 } })).patterns.newHigh;
    expect([first.there, first.checks[1]]).toEqual([true, { id: 'brokeOut', holds: true, day: ago(1), a: 102, b: 102 }]); // the first close at it or over it is the break, not the one after it
    const broke = (k, last) => end(read(change(flat(), { 15: { high: 102 }, ...Object.fromEntries([...Array(k + 1).keys()].map((d) => [d, { close: d === 0 ? last : 102.2, high: 102.4 }])) })), 'newHigh');
    expect(broke(2, 102)).toEqual(isThere('newHigh'));
    expect(broke(2, 101.99)).toMatchObject({ held: ['oldHigh', 'brokeOut', 'busier'], ended: 'stillAbove', a: 101.99, b: 102 }); // it fell back under it
    expect(broke(3, 102.3).there).toBe(false); // four closes ago
  });

  it('a bounce: a hard fall, a new low, and a real turn up from it', () => {
    // a normal day is 2% of the last close: $1.80 at $90
    const fell = (low, close, more) => read(change(flat(), { 4: { close: 98 }, 3: { high: 98, close: 93 }, 2: { high: 93, close: 91 }, 1: { high: 91.5, low, close: 89 }, 0: { high: close + 0.2, low: 88.8, close }, ...more }));
    expect(end(fell(88, 90), 'bounce')).toEqual(isThere('bounce'));
    expect(fell(88, 90).patterns.bounce.checks).toEqual([
      { id: 'fell', holds: true, day: ago(4), a: 100.5, b: expect.closeTo(12.5 / 1.8, 9), needs: 3 }, { id: 'foundLow', holds: true, day: ago(1), a: 88, b: 88 }, { id: 'turnedUp', holds: true, day: ago(0), a: 90, b: 88 },
    ]);
    expect(end(fell(88, 90, { 9: { low: 87.9 } }), 'bounce')).toMatchObject({ held: ['fell'], ended: 'foundLow', a: 88, b: 87.9 });
    expect(end(fell(88, 90, { 19: { low: 87.9 } }), 'bounce').ended).toBe('foundLow');
    expect(end(fell(88, 90, { 20: { low: 87.9 } }), 'bounce')).toEqual(isThere('bounce'));
    expect(end(fell(89.2, 89.1, { 0: { high: 90.5, low: 89.15, close: 90.1 } }), 'bounce')).toEqual(isThere('bounce')); // 95 cents up is half of $1.80 and a bit
    expect(end(fell(89.2, 89.1, { 0: { high: 90.5, low: 89.25, close: 90.1 } }), 'bounce')).toMatchObject({ held: ['fell', 'foundLow'], ended: 'turnedUp' }); // 90 cents are not half of $1.802
    expect(end(fell(87, 89), 'bounce')).toMatchObject({ ended: 'turnedUp', a: 89, b: 87 }); // far over its low, but not over the close before
    const even = (low) => end(read(change(flat(), { 10: { high: 107 }, 1: { low, close: 99.4 }, 0: { close: 100, low: 99.2 } })), 'bounce'); // a normal day is $2
    expect(even(99)).toEqual(isThere('bounce')); // a dollar up is half of it
    expect(even(99.01)).toMatchObject({ ended: 'turnedUp' });
  });

  it('a fall is hard from three normal days on, measured from the highest price of the 20 days that led to the low', () => {
    const from = (high, at = 19) => end(read(change(flat(), { [at]: { high }, 1: { low: 95 }, 0: { close: 100.1 } }), { normalDayPct: 200 / 100.1 }), 'bounce'); // a normal day is $2
    expect(from(101)).toEqual(isThere('bounce'));
    expect(from(100.99)).toMatchObject({ held: [], ended: 'fell', a: 100.99, day: ago(19) });
    expect(from(101, 20)).toEqual(isThere('bounce')); // the low was made a day ago, so its 20 days reach one further
    expect(from(101, 21).ended).toBe('fell');
  });

  it('knocking at its high: right under a high that is not new, with rising lows', () => {
    const at = (day, more) => read(change(rising(), { 8: { high: 112.9 }, 0: { ...day }, ...more }), { normalDayPct: 221 / 111.8 }); // a normal day is $2.21
    expect(end(at({}), 'knock')).toEqual(isThere('knock')); // $1.10 under it: not quite half a normal day
    expect(at({}).patterns.knock.checks).toEqual([{ id: 'highToBeat', holds: true, day: ago(8), a: 112.9, b: 8 }, { id: 'justUnder', holds: true, day: ago(0), a: 111.8, b: 112.9 }, { id: 'higherLows', holds: true, day: ago(4), a: 110.3, b: 109.3 }]);
    expect(end(at({}, { 8: { high: 112.92 } }), 'knock')).toMatchObject({ held: ['highToBeat'], ended: 'justUnder', a: 111.8, b: 112.92 });
    expect(end(at({ close: 112.9, high: 113 }), 'knock')).toMatchObject({ ended: 'justUnder', a: 112.9, b: 112.9 }); // at it is not under it
    expect(end(at({}, { 8: {}, 4: { high: 112.9 } }), 'knock')).toEqual(isThere('knock'));
    expect(end(at({}, { 8: {}, 3: { high: 112.9 } }), 'knock')).toMatchObject({ held: [], ended: 'highToBeat', day: ago(3), a: 112.9, b: 3 }); // three days old is too new
    expect(end(at({}, { 1: { low: 109 } }), 'knock')).toMatchObject({ held: ['highToBeat', 'justUnder'], ended: 'higherLows', a: 109 });
    const under = (high) => end(read(change(flat(), { 8: { high, low: 99 } })), 'knock'); // a normal day is $2
    expect(under(101)).toEqual(isThere('knock')); // half of it
    expect(under(101.01).ended).toBe('justUnder');
  });

  it('all three up: the stock, its sector and SPY over their own 20-day averages', () => {
    const at = (more) => end(read(rising(), { ...UP, ...more }), 'threeUp');
    expect(at({})).toEqual(isThere('threeUp'));
    expect(read(rising(), UP).patterns.threeUp.checks).toEqual([
      { id: 'stockUp', holds: true, day: ago(0), a: 111.8, b: 109.9 }, { id: 'sectorUp', holds: true, day: ago(0), a: 111.8, b: 109.9, helper: 'XLU' }, { id: 'spyUp', holds: true, day: ago(0), a: 111.8, b: 109.9, helper: 'SPY' },
    ]);
    expect(end(read(flat(), UP), 'threeUp')).toMatchObject({ held: [], ended: 'stockUp' }); // at the average is not over it
    expect(at({ fund: FUND })).toMatchObject({ held: ['stockUp'], ended: 'sectorUp', holds: false });
    expect(at({ spy: SPY })).toMatchObject({ held: ['stockUp', 'sectorUp'], ended: 'spyUp', holds: false });
    const lacks = (more) => read(rising(), { ...UP, ...more }).patterns.threeUp.checks.at(-1);
    expect(lacks({ fund: null })).toEqual({ id: 'sectorUp', holds: null, day: ago(0), a: null, b: null, helper: null });
    expect(lacks({ spy: null })).toEqual({ id: 'spyUp', holds: null, day: ago(0), a: null, b: null, helper: null });
  });

  it('a helper is read on the stock\'s own days, and only when it has all of them', () => {
    const fund = (days) => end(read(rising(), { ...UP, fund: { symbol: 'XLU', days } }), 'threeUp'), up = rising();
    expect(fund([...up, { date: dateOf(60), open: 1, high: 1, low: 1, close: 1 }])).toEqual(isThere('threeUp')); // a day the stock has not closed yet
    expect(fund(up.slice(-21))).toEqual(isThere('threeUp'));
    for (const days of [up.slice(-20), up.slice(0, -1), up.filter((d) => d.date !== ago(20)), up.filter((d) => d.date !== ago(7)), change(up, { 5: { close: null } }), change(up, { 20: { close: 0 } }), [], undefined]) expect(fund(days)).toMatchObject({ ended: 'sectorUp', holds: null });
  });

  it('a chart can have several, in the order they are looked at', () => {
    const chart = read(change(rising(), { 1: { low: 109.9 }, 8: { high: 112.9 } }), { ...UP, normalDayPct: 2 });
    expect(chart.there).toEqual(['pullback', 'climb', 'knock', 'threeUp']);
  });
});

describe('the three that Ideas knows too', () => {
  /** A walk of 75 days by dice that are the same every time: prices in whole cents, a few flat days, and now and then a busy one. */
  function walk(seed) {
    let s = seed * 7919 + 13, close = 40 + (seed % 90);
    const roll = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }, cents = (n) => Math.round(n * 100) / 100, drift = (roll() - 0.45) * 0.008;
    return Array.from({ length: 75 }, (_, k) => { const open = close; close = cents(open * (1 + drift + (roll() - 0.5) * 0.045)); return { date: dateOf(k), open, high: cents(Math.max(open, close) * (1 + roll() * 0.012)), low: cents(Math.min(open, close) * (1 - roll() * 0.012)), close, volume: 1000 + Math.round(roll() * 900) + (roll() > 0.85 ? 900 : 0) }; });
  }
  const WALKS = Array.from({ length: 900 }, (_, k) => walk(k + 1)), SECTOR = { symbol: 'XLU', days: walk(4001) };
  /** The app's own facts and checks on the same days. It wants the newest first. */
  const theirs = (days, from = 0) => { const { facts, evidence } = computeTfFacts({ bars: days.slice().reverse().slice(from) }); return { facts, checks: entryChecks(facts, evidence.pullbackLows), low: days[days.length - 1 - from].low }; };
  const compare = (id, app) => { const both = WALKS.map((days) => [readChart({ days, normalDayPct: 2, fund: SECTOR }).patterns[id].there, app(days)]); return { same: both.every(([a, b]) => a === b), found: both.filter(([a]) => a).length }; };

  it('a pullback is the app\'s pullback, in an uptrend and not stretched', () => {
    const { same, found } = compare('pullback', (days) => { const { checks } = theirs(days); return deriveRegime(checks) === 'uptrend' && derivePatterns(checks).pullback_resume === 'satisfied' && checks.find((c) => c.id === 'extension').result === true; });
    expect(same).toBe(true);
    expect(found).toBeGreaterThan(60);
  });

  it('back above its average goes by the app\'s averages of both days', () => {
    const at = (days, k) => days[days.length - 1 - k].close, fund = at(SECTOR.days, 0) / at(SECTOR.days, 20);
    const { same, found } = compare('reclaim', (days) => { const now = theirs(days).facts, then = theirs(days, 1).facts; return now.C > now.SMA_slow && then.C <= then.SMA_slow && at(days, 0) / at(days, 20) > fund; });
    expect(same).toBe(true);
    expect(found).toBeGreaterThan(8);
  });

  it('a dip taken back goes by the app\'s floor and its usual number of shares', () => {
    const { same, found } = compare('dip', (days) => { const { facts: f, low } = theirs(days); return low < f.swingLow && f.C > f.swingLow && f.V >= 1.2 * f.V_avg; });
    expect(same).toBe(true);
    expect(found).toBeGreaterThan(8);
  });

  it('and the windows are the app\'s', () => {
    expect(APP).toMatchObject({ smaFastLength: 20, smaSlowLength: 50, swingLookbackBars: 20, atrLength: 14, slowSmaRisingWindowBars: 5, pullbackTouchWindowBars: 3, extensionGuardAtrMultiple: 2 });
    const [days] = WALKS, mine = readDays(days), { facts } = theirs(days);
    expect([mine.fast, mine.slow, mine.slowThen, mine.ceiling.price, mine.floor.price, mine.range]).toEqual([facts.SMA_fast, facts.SMA_slow, facts.SMA_slow_5ago, facts.swingHigh, facts.swingLow, facts.ATR]);
  });
});

describe('what a coach makes of them', () => {
  const ALL = ['pullback', 'climb', 'newHigh', 'knock', 'threeUp'], plan = (there, push, own = []) => { const { style, pattern } = writePlan({ there, push, own }); return [style, pattern]; };

  it('a careful push takes the safest pattern there is, a hard one the boldest', () => {
    expect(plan(ALL, 'safe')).toEqual(['safe', 'threeUp']);
    expect(plan(ALL, 'bold')).toEqual(['bold', 'newHigh']);
    expect(plan(['climb', 'knock'], 'safe')).toEqual(['balanced', 'climb']);
    expect(plan(['climb', 'threeUp'], 'bold')).toEqual(['balanced', 'climb']);
  });

  it('but neither goes further than one step from itself', () => {
    expect(plan(['newHigh', 'knock'], 'safe')).toEqual(['safe', null]);
    expect(plan(['threeUp'], 'bold')).toEqual(['bold', null]);
  });

  it('in the middle it takes the one it likes best, and is bold only for a pattern of its own', () => {
    expect(plan(ALL, 'balanced', ['newHigh', 'threeUp'])).toEqual(['bold', 'newHigh']);
    expect(plan(ALL, 'balanced', ['threeUp', 'newHigh'])).toEqual(['safe', 'threeUp']);
    expect(plan(ALL, 'balanced', ['dip'])).toEqual(['balanced', 'pullback']); // none of its own is there: the first of the others that is not bold
    expect(plan(['newHigh', 'threeUp'], 'balanced')).toEqual(['safe', 'threeUp']);
    expect(plan(['newHigh', 'knock'], 'balanced', ['knock'])).toEqual(['bold', 'knock']);
    expect(plan(['newHigh', 'knock'], 'balanced', ['climb'])).toEqual(['balanced', null]);
  });

  it('of two that are as bold it takes its own first, in the order it likes them', () => {
    expect(plan(['newHigh', 'bounce', 'knock'], 'bold', ['knock', 'bounce'])).toEqual(['bold', 'knock']);
    expect(plan(['pullback', 'climb'], 'safe', ['climb'])).toEqual(['balanced', 'climb']);
  });

  it('where nothing is there the push alone decides, and the list it was given stays as it was', () => {
    for (const push of ['safe', 'balanced', 'bold']) expect(plan([], push, ['climb'])).toEqual([push, null]);
    const there = ['climb', 'threeUp', 'pullback'];
    writePlan({ there, push: 'safe', own: [] });
    patternFor('balanced', { there, own: ['pullback'] });
    expect(there).toEqual(['climb', 'threeUp', 'pullback']);
  });

  it('a style asks for a pattern of its own kind', () => {
    expect(patternFor('bold', { there: ALL })).toBe('newHigh');
    expect(patternFor('bold', { there: ALL, own: ['climb', 'knock'] })).toBe('knock');
    expect(patternFor('safe', { there: ALL })).toBe('threeUp');
    expect(patternFor('balanced', { there: ['newHigh'] })).toBeNull();
  });

  it('every coach looks for patterns the game knows, and no two for the same ones', () => {
    for (const coach of COACHES) { expect(coach.patterns.length).toBeGreaterThan(1); expect(coach.patterns.every((id) => PATTERN_IDS.includes(id))).toBe(true); expect(new Set(coach.patterns).size).toBe(coach.patterns.length); }
    expect(new Set(COACHES.map((c) => c.patterns.join())).size).toBe(COACHES.length);
  });
});
