// api/_utils/dailyBars/facts.test.js
//
// Beta task 5.1, session 2 — the risk facts (ruling 5; the Phase 0 table): each fact's window, each missing reason,
// the split-restated case against a hand-worked example from run stop 1's own data, and no default number anywhere.
// Real calendar, real calculateATR, percentileRank, classifyVolume and the adapter's split check (never mocked).

import { describe, it, expect } from 'vitest';
import {
  sessionsBack, historyOf, windowOf, splitAnswerAt, ratioCheckAt, ratioScanOf, swingOf, moveOf, moveOverSwingOf, unusualMoveOf,
  overnightDropsOf, dollarVolumeOf, liquidityTierOf, symbolFactsOf, rankSwings, shortOf, factsDocOf, factsCountOf, FUND_FACTS,
} from './facts.js';
import { FACT_NAMES, FACT_REASONS, FACT_WINDOWS, FIRST_SESSION } from './constants.js';

const NIGHT = '2026-12-16';
const ALL = sessionsBack(NIGHT, 130).reverse(); // oldest first, 130 sessions
const SAT = '2026-12-19T15:00:00.000Z'; // one sitting, after Friday 18 Dec's close: one basis for every bar
const mornings = (d) => `${d}T15:00:00.000Z`; // a nightly-kept bar is fetched the morning after... (see below)

/** A plain bar: prices decimal, not dyadic; volume positive; adjusted close = close; fetched in one sitting. */
const bar = (date, i, patch = {}) => {
  const close = Number((20 + i * 0.137 + (i % 7) * 0.41).toFixed(2));
  return { date, open: Number((close - 0.23).toFixed(2)), high: Number((close + 0.61).toFixed(2)), low: Number((close - 0.74).toFixed(2)), close, volume: 1_000_000 + i * 1_013, adjustedClose: close, fetchedAt: SAT, source: 'eodhd/eod-bulk-last-day/US', ...patch };
};
const barsOf = (sessions, patch = () => ({})) => sessions.map((d, i) => bar(d, i, patch(d, i)));
const H = (bars, splits = []) => historyOf({ symbol: 'AAPL', bars, splits });
const full = () => H(barsOf(ALL));
/** Nights whose stored ratio scan found no split for anyone (the backfill's answer where its check passed everywhere). */
const NONE = new Map(ALL.map((d) => [d, { splits: { held: false, by: 'ratio_check', scan: { at: 'T', indicated: [], unknown: [] } } }]));
/** The nights as the backfill stores them: the real scan of these histories (the adapter's own check). */
const scannedNights = (hs, sessions = ALL) => new Map([...ratioScanOf(hs, sessions)].map(([d, scan]) => [d, { splits: { held: false, by: 'ratio_check', scan } }]));

/** The keys a missing fact may carry: its reason and what the reason names; never a value of its own. */
const MISSING_KEYS = new Set(['ok', 'reason', 'required', 'available', 'since', 'firstBar', 'window', 'dates', 'by', 'date', 'volumeReasons', 'values', 'from', 'fund']);
const expectNoNumber = (fact) => {
  expect(fact.ok).toBe(false);
  expect(FACT_REASONS).toContain(fact.reason);
  for (const k of Object.keys(fact)) expect(MISSING_KEYS.has(k), `missing fact carries ${k}`).toBe(true);
};

describe('the windows (each fact records its first date, last date and sessions)', () => {
  it('sessionsBack walks the calendar back, newest first, never before 2 Jan 2026, and refuses a non-session', () => {
    expect(sessionsBack('2026-12-28', 4)).toEqual(['2026-12-28', '2026-12-24', '2026-12-23', '2026-12-22']);
    expect(sessionsBack('2026-01-06', 10)).toEqual(['2026-01-06', '2026-01-05', '2026-01-02']);
    expect(() => sessionsBack('2026-12-25', 2)).toThrow(/not a session/);
  });
  it.each([
    ['swing', swingOf, 15],
    ['move', moveOf, 2],
    ['unusualMove', unusualMoveOf, 122],
    ['overnightDrops', overnightDropsOf, 121],
    ['dollarVolume', dollarVolumeOf, 20],
  ])('%s: %s bars ending tonight', (name, fn, size) => {
    const f = fn(full(), NIGHT, NONE);
    expect(f.ok).toBe(true);
    expect(FACT_WINDOWS[name]).toBe(size);
    expect(f.window).toEqual({ from: sessionsBack(NIGHT, size)[size - 1], to: NIGHT, sessions: size, required: size });
  });
});

describe('the numbers, worked by hand', () => {
  const S = sessionsBack(NIGHT, 15).reverse();
  it('the swing is calculateATR over 14 true ranges ÷ tonight\'s close (a constant range of 1.00 around 17.00)', () => {
    const h = H(S.map((d) => ({ date: d, open: 17, high: 17.5, low: 16.5, close: 17, volume: 10, adjustedClose: 17, fetchedAt: SAT })));
    const f = swingOf(h, NIGHT, NONE);
    expect([f.atr, f.close]).toEqual([1, 17]);
    expect(f.value).toBe(1 / 17);
  });
  it('tonight\'s move, and move ÷ swing', () => {
    const h = full();
    const m = moveOf(h, NIGHT, NONE);
    const [t, p] = [h.byDate.get(NIGHT).close, h.byDate.get(sessionsBack(NIGHT, 2)[1]).close];
    expect(m).toMatchObject({ ok: true, value: t / p - 1, close: t, priorClose: p });
    const s = swingOf(h, NIGHT, NONE);
    expect(moveOverSwingOf(m, s)).toMatchObject({ ok: true, value: (t / p - 1) / s.value });
  });
  it('the unusual move: how many of the 120 prior moves were smaller, and the line (the third largest)', () => {
    // closes alternate so every prior move is small, but three are big (+9%, -8%, +7%) and tonight is +7.5%
    const W = sessionsBack(NIGHT, 122).reverse();
    let c = 50;
    const closes = W.map((d, i) => {
      if (i === 0) return c;
      const big = { 30: 0.09, 60: -0.08, 90: 0.07, 121: 0.075 }[i];
      c = Number((c * (1 + (big ?? (i % 2 ? 0.003 : -0.002)))).toFixed(4));
      return c;
    });
    const h = H(W.map((d, i) => ({ date: d, open: closes[i], high: closes[i] * 1.01, low: closes[i] * 0.99, close: closes[i], volume: 5, adjustedClose: closes[i], fetchedAt: SAT })));
    const f = unusualMoveOf(h, NIGHT, NONE);
    expect(f.of).toBe(120);
    expect(f.priorMoves).toHaveLength(120);
    expect(f.tonight).toBeCloseTo(0.075, 3);
    expect(f.line).toBeCloseTo(0.07, 3); // the third largest of 0.09, 0.08, 0.07, then 0.003s
    expect(f.smaller).toBe(118); // beats all but 0.09 and 0.08
    expect(f.beyond).toBe(true);
    expect(f.lineRank).toBe(3);
  });
  it('the unusual move compares sizes exactly: tonight\'s +10% from 1.00 ties the line\'s +10% from 1.10, so it is not beyond it', () => {
    // in doubles 1.1 ÷ 1.0 − 1 is 0.10000000000000009 and 1.21 ÷ 1.1 − 1 is 0.09999999999999987: they would part
    const W = sessionsBack(NIGHT, 122).reverse();
    const at = { 30: 1.21, 60: 1.43, 120: 1.0, 121: 1.1 };
    const closes = W.map((d, i) => at[i] ?? 1.1);
    const h = H(W.map((d, i) => ({ date: d, open: closes[i], high: closes[i], low: closes[i], close: closes[i], volume: 5, adjustedClose: closes[i], fetchedAt: SAT })));
    const f = unusualMoveOf(h, NIGHT, NONE);
    expect(f.tonight).toBe(1.1 / 1.0 - 1);
    expect(f.line).toBe(Math.abs(1.21 / 1.1 - 1)); // the third largest: +30%, −23.1%, then this +10%
    expect(f.tonight).toBeGreaterThan(f.line); // the doubles alone would say beyond
    expect(f.beyond).toBe(false);
    expect(f.smaller).toBe(117); // all but +30%, −23.1% and the tie
  });
  it('the worst overnight drops: open ÷ prior close − 1, the worst three with dates, of 120', () => {
    const W = sessionsBack(NIGHT, 121).reverse();
    const drops = { [W[40]]: -0.12, [W[80]]: -0.05, [W[100]]: -0.2, [W[110]]: -0.05 };
    const h = H(W.map((d) => ({ date: d, open: Number((40 * (1 + (drops[d] ?? 0.001))).toFixed(4)), high: 44, low: 36, close: 40, volume: 5, adjustedClose: 40, fetchedAt: SAT })));
    const f = overnightDropsOf(h, NIGHT, NONE);
    expect(f.held).toBe(120);
    expect(f.worst.map((w) => w.date)).toEqual([W[100], W[40], W[80]]); // a tie (-0.05) goes to the earlier date
    expect(f.worst.map((w) => w.value)).toEqual([40 * 0.8 / 40 - 1, 40 * 0.88 / 40 - 1, 40 * 0.95 / 40 - 1]);
  });
  it('the dollar volume is the mean of close × volume over 20 sessions, tonight included; the tier from it', () => {
    const W = sessionsBack(NIGHT, 20).reverse();
    const h = H(W.map((d, i) => ({ date: d, open: 10, high: 11, low: 9, close: 10 + i, volume: 1000 * (i + 1), adjustedClose: 10 + i, fetchedAt: SAT })));
    const f = dollarVolumeOf(h, NIGHT, NONE);
    let sum = 0;
    for (let i = 0; i < 20; i += 1) sum += (10 + i) * 1000 * (i + 1);
    expect(f.value).toBe(sum / 20);
    expect(f.daily).toHaveLength(20);
    expect(liquidityTierOf(f)).toMatchObject({ ok: true, tier: 'very_thin', dollarVolume: sum / 20 });
    // the tier carries the window and the restatements of the dollar volume it rests on
    expect(liquidityTierOf(f)).toMatchObject({ window: f.window, restated: f.restated });
  });
  it.each([
    [250_000_000, 'deep'], [249_999_999.99, 'liquid'], [50_000_000, 'liquid'], [49_999_999.99, 'thin'], [10_000_000, 'thin'], [9_999_999.99, 'very_thin'], [0.01, 'very_thin'],
  ])('a dollar volume of %s is %s (provisional tiers)', (value, tier) => {
    expect(liquidityTierOf({ ok: true, value, window: {} }).tier).toBe(tier);
  });
});

describe('a split inside a window (ruling 4): the hand-worked case from run stop 1', () => {
  // AGL: 2 Jan raw close 0.6736 came back with an adjusted close of 16.84 after a 1-for-25 reverse split
  // ('1.000000/25.000000', ratio 0.04). Here the split is dated tonight; the bars before it are restated.
  const S2 = sessionsBack(NIGHT, 2).reverse();
  const split = { date: NIGHT, ratio: 0.04, split: '1.000000/25.000000', source: 'eodhd/splits' };
  const pre = { date: S2[0], open: 0.66, high: 0.69, low: 0.65, close: 0.6736, volume: 2_500_000, adjustedClose: 0.6736, fetchedAt: SAT };
  const post = { date: NIGHT, open: 16.5, high: 17.2, low: 16.4, close: 16.9, volume: 100_000, adjustedClose: 16.9, fetchedAt: SAT };
  it('tonight\'s move is computed on the restated prior close: 16.90 ÷ (0.6736 ÷ 0.04 = 16.84) − 1', () => {
    const h = H([pre, post], [split]);
    const m = moveOf(h, NIGHT, NONE);
    expect(m.priorClose).toBe(16.84);
    expect(m.value).toBe(16.9 / 16.84 - 1);
    expect(m.restated).toEqual([{ date: NIGHT, ratio: 0.04, split: '1.000000/25.000000', source: 'eodhd/splits' }]);
    // the stored bars are never changed
    expect(h.byDate.get(S2[0])).toEqual(pre);
  });
  it('planted: without the restatement, the move would read as a 2,409% rise', () => {
    const unrestated = 16.9 / 0.6736 - 1;
    expect(unrestated).toBeGreaterThan(24);
    expect(moveOf(H([pre, post], [split]), NIGHT, NONE).value).toBeLessThan(0.01);
  });
  it('prices are divided and volume multiplied, so the dollar volume of a restated day is unchanged', () => {
    const W = sessionsBack(NIGHT, 20).reverse();
    const bars = W.map((d, i) => (d === NIGHT ? post : { ...pre, date: d, volume: 2_500_000 + i }));
    const h = H(bars, [split]);
    const dv = dollarVolumeOf(h, NIGHT, NONE);
    const raw = bars.map((b) => b.close * b.volume);
    expect(dv.daily.reverse().map((x, i) => x - raw[i]).every((d) => Math.abs(d) < 1e-6)).toBe(true);
  });
  it('the swing across the split: every true range is 1.00 once restated (without it one would be 16.82)', () => {
    const W = sessionsBack(NIGHT, 15).reverse();
    const mid = W[8];
    const bars = W.map((d) => (d < mid ? { date: d, open: 0.68, high: 0.70, low: 0.66, close: 0.68, volume: 10, adjustedClose: 0.68, fetchedAt: SAT } : { date: d, open: 17, high: 17.5, low: 16.5, close: 17, volume: 10, adjustedClose: 17, fetchedAt: SAT }));
    const f = swingOf(H(bars, [{ date: mid, ratio: 0.04, split: '1/25' }]), NIGHT, NONE);
    expect(f.atr).toBe(1);
    expect(f.value).toBe(1 / 17);
    expect(f.restated).toEqual([{ date: mid, ratio: 0.04, split: '1/25', source: null }]);
  });
  it('a split dated the window\'s oldest session restates nothing inside it', () => {
    const h = H([pre, post], [{ date: S2[0], ratio: 0.04, split: '1/25' }]);
    expect(moveOf(h, NIGHT, NONE).restated).toEqual([]);
  });
});

describe('the split answer for a session (exact, the night\'s file, the ratio check, or unknown)', () => {
  const S2 = sessionsBack(NIGHT, 2).reverse();
  it('a stored exact split is used first', () => {
    const h = H(barsOf(S2), [{ date: NIGHT, ratio: 2, split: '2/1' }]);
    expect(splitAnswerAt(h, NIGHT, null)).toMatchObject({ kind: 'exact', ratio: 2 });
  });
  it('the night\'s splits file held: none, unless the stock\'s row could not be read', () => {
    const nights = new Map([[NIGHT, { splits: { held: true, rejected: ['MSFT'] } }]]);
    const cron = barsOf(S2, (d) => ({ fetchedAt: mornings(d) })); // two bases: the ratio check cannot speak
    expect(splitAnswerAt(H(cron), NIGHT, nights)).toMatchObject({ kind: 'none', by: 'file' });
    expect(splitAnswerAt(historyOf({ symbol: 'MSFT', bars: cron }), NIGHT, nights)).toMatchObject({ kind: 'indicated', by: 'file_row_unreadable' });
  });
  it('the night\'s file states a split for the stock that is not kept on it (a write that failed): indicated, never none', () => {
    const nights = new Map([[NIGHT, { splits: { held: true, rejected: [], splits: [{ symbol: 'AAPL', date: NIGHT }, { symbol: 'MSFT', date: S2[0] }] } }]]);
    expect(splitAnswerAt(H(barsOf(S2)), NIGHT, nights)).toEqual({ kind: 'indicated', date: NIGHT, by: 'file_split_not_kept' });
    // kept: the exact split answers first
    expect(splitAnswerAt(H(barsOf(S2), [{ date: NIGHT, ratio: 2, split: '2/1' }]), NIGHT, nights)).toMatchObject({ kind: 'exact', ratio: 2 });
    // another stock's split, or the stock's at another date, is not this one
    expect(splitAnswerAt(historyOf({ symbol: 'MSFT', bars: barsOf(S2) }), NIGHT, nights)).toMatchObject({ kind: 'none', by: 'file' });
  });
  it('one basis: the adapter\'s own check trips at an adjusted-close step over 10%, passes under it; the stored scan says so', () => {
    const step = (k) => barsOf(S2, (d, i) => (i === 0 ? { adjustedClose: bar(d, i).close * k } : {}));
    expect(ratioCheckAt(H(step(2)), NIGHT)).toBe('step');
    expect(ratioCheckAt(H(step(1.05)), NIGHT)).toBe('none');
    expect(splitAnswerAt(H(step(2)), NIGHT, scannedNights([H(step(2))], [NIGHT]))).toMatchObject({ kind: 'indicated', by: 'ratio_check' });
    expect(splitAnswerAt(H(step(1.05)), NIGHT, scannedNights([H(step(1.05))], [NIGHT]))).toMatchObject({ kind: 'none', by: 'ratio_check' });
  });
  it('the facts never run the check themselves: with no stored scan and no file, one basis is still unknown', () => {
    expect(splitAnswerAt(H(barsOf(S2)), NIGHT, null)).toEqual({ kind: 'unknown', date: NIGHT });
    expect(splitAnswerAt(H(barsOf(S2)), NIGHT, new Map([[NIGHT, { splits: { held: false, by: 'ratio_check' } }]]))).toEqual({ kind: 'unknown', date: NIGHT });
  });
  it('the scan is the adapter\'s answer for every pair: indicated where it trips, unknown where it cannot speak (2 Jan has no pair)', () => {
    const W = sessionsBack(NIGHT, 6).reverse();
    const one = H(barsOf(W, (d, i) => (i < 3 ? { adjustedClose: bar(d, i).close / 2 } : {})));
    const two = historyOf({ symbol: 'MSFT', bars: barsOf(W, (d) => ({ fetchedAt: `${d}T23:30:00.000Z` })) });
    const scan = ratioScanOf([one, two], W);
    for (const d of W) {
      const want = (h) => ratioCheckAt(historyOf({ symbol: h.symbol, bars: [...h.byDate.values()] }), d);
      expect(scan.get(d).indicated).toEqual([one, two].filter((h) => want(h) === 'step').map((h) => h.symbol));
      expect(scan.get(d).unknown).toEqual([one, two].filter((h) => want(h) === null).map((h) => h.symbol).sort());
    }
    expect(scan.get(W[3])).toEqual({ indicated: ['AAPL'], unknown: ['MSFT'] });
    expect(ratioScanOf([one], ['2026-01-02']).get('2026-01-02')).toEqual({ indicated: [], unknown: ['AAPL'] });
  });
  it('two bases (each bar fetched the morning after its session), and no file: unknown', () => {
    const h = H(barsOf(S2, (d) => ({ fetchedAt: `${d}T23:30:00.000Z` })));
    expect(ratioCheckAt(h, NIGHT)).toBe(null);
    expect(splitAnswerAt(h, NIGHT, null)).toEqual({ kind: 'unknown', date: NIGHT });
  });
  it('an adjusted close that is missing or not positive: the check cannot speak', () => {
    expect(ratioCheckAt(H(barsOf(S2, (d, i) => (i === 1 ? { adjustedClose: null } : {}))), NIGHT)).toBe(null);
    expect(ratioCheckAt(H(barsOf(S2, (d, i) => (i === 1 ? { adjustedClose: 0 } : {}))), NIGHT)).toBe(null);
  });
});

describe('every missing reason, said and never a number', () => {
  it('no bar tonight: every fact is missing, never yesterday\'s values', () => {
    const h = H(barsOf(ALL.filter((d) => d !== NIGHT)));
    const r = symbolFactsOf({ symbol: 'AAPL', session: NIGHT, nights: NONE, history: h });
    expect(Object.keys(r.facts)).toEqual(FACT_NAMES);
    for (const n of FACT_NAMES) { expect(r.facts[n].reason).toBe('no_bar_tonight'); expectNoNumber(r.facts[n]); }
  });
  it('too few sessions: the window reaches before 2 Jan 2026', () => {
    const early = sessionsBack('2026-01-09', 10).reverse();
    const f = swingOf(H(barsOf(early)), '2026-01-09', NONE);
    expect(f).toMatchObject({ reason: 'too_few_sessions', required: 15, available: 6, since: FIRST_SESSION });
    expectNoNumber(f);
  });
  it('too few sessions: the window reaches before the stock\'s first bar (a listing inside the window)', () => {
    const f = unusualMoveOf(H(barsOf(ALL.slice(-50))), NIGHT, NONE);
    expect(f).toMatchObject({ reason: 'too_few_sessions', required: 122, available: 50, firstBar: ALL[ALL.length - 50] });
    expectNoNumber(f);
  });
  it('a stock that holds a bar in a year before those read: sessions of the window with no bar are a gap, not a first bar after them', () => {
    const night = '2027-02-12';
    const W = sessionsBack(night, 15).reverse();
    const bars = barsOf(W.slice(2)); // the stock lacks the window's first two sessions
    const listing = swingOf(historyOf({ symbol: 'AAPL', bars }), night, null);
    expect(listing).toMatchObject({ reason: 'too_few_sessions', available: 13, firstBar: W[2] });
    const held = swingOf(historyOf({ symbol: 'AAPL', bars, heldBefore: true }), night, null);
    expect(held).toMatchObject({ reason: 'gap_in_window', dates: W.slice(0, 2) });
    expectNoNumber(held);
  });
  it('a gap: a session after the first bar with no bar, never bridged, with its dates', () => {
    const holes = [ALL[100], ALL[120]];
    const h = H(barsOf(ALL.filter((d) => !holes.includes(d))));
    expect(unusualMoveOf(h, NIGHT, NONE)).toMatchObject({ reason: 'gap_in_window', dates: holes });
    expect(dollarVolumeOf(h, NIGHT, NONE)).toMatchObject({ reason: 'gap_in_window', dates: [ALL[120]] });
    expect(moveOf(h, NIGHT, NONE).ok).toBe(true); // a short window past the gap is whole
    expectNoNumber(unusualMoveOf(h, NIGHT, NONE));
  });
  it('a split indicated with no exact ratio', () => {
    const d = ALL[125];
    const h = H(barsOf(ALL, (x, i) => (x < d ? { adjustedClose: bar(x, i).close / 3 } : {})));
    const f = swingOf(h, NIGHT, scannedNights([h], sessionsBack(NIGHT, 15)));
    expect(f).toMatchObject({ reason: 'split_in_window', date: d, dates: [d], by: ['ratio_check'] });
    expectNoNumber(f);
    // with the exact ratio stored, the same window is computed, restated
    expect(swingOf(H(barsOf(ALL, (x, i) => (x < d ? { adjustedClose: bar(x, i).close / 3 } : {})), [{ date: d, ratio: 3, split: '3/1' }]), NIGHT, scannedNights([h], sessionsBack(NIGHT, 15)))).toMatchObject({ ok: true, restated: [{ date: d, ratio: 3 }] });
  });
  it('splits unknown: bars kept night by night (two bases) with no splits file; the scan could not check them', () => {
    const h = H(barsOf(ALL, (d) => ({ fetchedAt: `${d}T23:30:00.000Z` })));
    const f = moveOf(h, NIGHT, scannedNights([h], [NIGHT]));
    expect(f).toMatchObject({ reason: 'splits_unknown', dates: [NIGHT] });
    expectNoNumber(f);
    // the same bars with the night's splits file held: answered
    expect(moveOf(h, NIGHT, new Map([[NIGHT, { splits: { held: true, rejected: [] } }]])).ok).toBe(true);
  });
  it.each([[null, 'null'], [0, 'zero'], [-5, 'negative'], [Number.NaN, 'non_finite']])('an unusable volume (%s): the dollar volume is missing with its date; the tier too', (v, why) => {
    const d = ALL[ALL.length - 3];
    const h = H(barsOf(ALL, (x) => (x === d ? { volume: v } : {})));
    const f = dollarVolumeOf(h, NIGHT, NONE);
    expect(f).toMatchObject({ reason: 'unusable_volume', dates: [d], volumeReasons: [why] });
    expectNoNumber(f);
    expect(liquidityTierOf(f)).toMatchObject({ ok: false, reason: 'unusable_volume', from: 'dollarVolume' });
  });
  it('move ÷ swing passes on its input\'s reason, and a zero swing has no ratio', () => {
    const short = H(barsOf(ALL.slice(-5)));
    expect(moveOverSwingOf(moveOf(short, NIGHT, NONE), swingOf(short, NIGHT, NONE))).toMatchObject({ ok: false, reason: 'too_few_sessions', from: 'swing' });
    expect(moveOverSwingOf({ ok: true, value: 0.01 }, { ok: true, value: 0, window: {} })).toMatchObject({ ok: false, reason: 'zero_swing' });
  });
});

describe('the list rank (Q-5) and the night', () => {
  const resultFor = (symbol, value) => ({ symbol, kind: 'stock', facts: { swing: value === null ? { ok: false, reason: 'gap_in_window', dates: ['x'] } : { ok: true, value } } });
  it('percentileRank among the stocks with a swing; a tie takes the highest position of its group', () => {
    const rs = [resultFor('A', 0.01), resultFor('B', 0.02), resultFor('C', 0.02), resultFor('D', 0.03), resultFor('E', null)];
    expect(rankSwings(rs)).toBe(4);
    expect(rs.map((r) => r.facts.swingRank.value ?? r.facts.swingRank.reason)).toEqual([0, 67, 67, 100, 'gap_in_window']);
    expect(rs[4].facts.swingRank).toMatchObject({ from: 'swing' });
  });
  it('the rank carries the window and the restatements of the swing it ranks', () => {
    const window = { from: 'a', to: 'b', sessions: 15, required: 15 };
    const restated = [{ date: 'c', ratio: 0.5 }];
    const rs = [{ symbol: 'A', kind: 'stock', facts: { swing: { ok: true, value: 0.01, window, restated } } }, resultFor('B', 0.02)];
    rankSwings(rs);
    expect(rs[0].facts.swingRank).toMatchObject({ ok: true, swing: 0.01, window, restated });
  });
  it('fewer than two swings: missing, never percentileRank\'s 50', () => {
    const rs = [resultFor('A', 0.01)];
    rankSwings(rs);
    expect(rs[0].facts.swingRank).toEqual({ ok: false, reason: 'too_few_values', values: 1 });
  });
  it('a fund is not ranked and has no sector fund; its other facts apply', () => {
    const r = symbolFactsOf({ symbol: 'XLK', session: NIGHT, nights: NONE, history: historyOf({ symbol: 'XLK', bars: barsOf(ALL) }) });
    expect([r.kind, r.facts.swingRank.reason, r.facts.sectorFund.reason]).toEqual(['sector_fund', 'not_a_stock', 'not_a_stock']);
    expect(FUND_FACTS.every((n) => r.facts[n].ok)).toBe(true);
    expect(shortOf(r)).toEqual([]);
  });
  it('a stock\'s sector fund: its bar and move tonight; missing when the fund has no bar tonight', () => {
    const fund = historyOf({ symbol: 'XLK', bars: barsOf(ALL) });
    const r = symbolFactsOf({ symbol: 'AAPL', session: NIGHT, nights: NONE, history: full(), fundHistory: fund });
    expect(r.facts.sectorFund).toMatchObject({ ok: true, fund: 'XLK', close: fund.byDate.get(NIGHT).close });
    const none = symbolFactsOf({ symbol: 'AAPL', session: NIGHT, nights: NONE, history: full(), fundHistory: historyOf({ symbol: 'XLK', bars: barsOf(ALL.slice(0, -1)) }) });
    expect(none.facts.sectorFund).toEqual({ ok: false, reason: 'no_bar_tonight', fund: 'XLK' });
  });
  it('the stored document: complete only when every fact that applies is; the count per reason', () => {
    const fund = historyOf({ symbol: 'XLK', bars: barsOf(ALL) });
    const a = symbolFactsOf({ symbol: 'AAPL', session: NIGHT, nights: NONE, history: full(), fundHistory: fund });
    const b = symbolFactsOf({ symbol: 'MSFT', session: NIGHT, nights: NONE, history: historyOf({ symbol: 'MSFT', bars: barsOf(ALL.slice(-30)) }), fundHistory: fund });
    const c = symbolFactsOf({ symbol: 'NVDA', session: NIGHT, nights: NONE, history: historyOf({ symbol: 'NVDA', bars: barsOf(ALL.slice(0, -1)) }), fundHistory: fund });
    rankSwings([a, b, c]);
    const doc = factsDocOf({ session: NIGHT, result: a, computedAt: 'T', reconstruction: true });
    expect(doc).toMatchObject({ session: NIGHT, symbol: 'AAPL', kind: 'stock', complete: true, short: [], reconstruction: true, computedAt: 'T', windows: FACT_WINDOWS });
    expect(factsDocOf({ session: NIGHT, result: b, computedAt: 'T' })).toMatchObject({ complete: false, short: ['too_few_sessions'], reconstruction: false });
    expect(factsCountOf([a, b, c])).toEqual({
      stocks: { size: 3, complete: 1, short: 2, byReason: { too_few_sessions: 1, no_bar_tonight: 1 } },
      funds: { size: 0, complete: 0, short: 0, byReason: {} },
    });
  });
});

describe('a fact never reads a bar after its night (planted: a later bar or split changes nothing)', () => {
  it('bars and splits after the night are ignored', () => {
    const before = symbolFactsOf({ symbol: 'AAPL', session: ALL[120], nights: NONE, history: full() });
    const later = H([...barsOf(ALL), bar('2026-12-17', 999, { close: 999, high: 1000 })], [{ date: '2026-12-17', ratio: 10, split: '10/1' }]);
    expect(symbolFactsOf({ symbol: 'AAPL', session: ALL[120], nights: NONE, history: later })).toEqual(before);
  });
});
