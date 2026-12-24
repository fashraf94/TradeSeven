// api/_utils/setupScan/ct1.test.js
//
// Beta task 5.2, session 5 — THE CONTRARIAN'S PATTERN, one stock and one night at a time: the three checks and their ties, each
// of the three kinds of "nothing yet", the two levels with the target there and not, every "could not be judged" reason, the
// trend as a reading that gates nothing, and the row's fixed names. The arithmetic is in __fixtures__/ct1World.js. The job's
// rows are ct1.run.test.js's.

import { describe, it, expect, vi } from 'vitest';
import { caseOf } from './case.js';
import { ANSWERS } from './constants.js';
import { CT1, CT1_NO_VOLUME, CT1_PATTERN, CT1_REASONS, CT1_SESSIONS, CT1_VOLUME_MULTIPLE, CT1_WINDOWS, ct1ReasonOf, evaluateCt1Entry } from './ct1.js';
import { DV1 } from './dv1.js';
import { BREAKDOWN_LEVELS_RULE, checkAt, closedBelowStop, ofAKnownRule, ofThisRule, stopBandOf } from './levels.js';
import { nightsWaitedFor } from './night.js';
import { rowOf, TF1 } from './row.js';
import { barsAfter, COMPUTED_AT, factsOf, historyFrom, indicatedFor, keptBars, nightsTo, notStorable, pullbackBars } from './__fixtures__/scanBars.js';
import { DIP, dipBars, RISE, riseBars } from './__fixtures__/ct1World.js';

// Its longest rows take 2 to 3 seconds alone (the calendar is slow to ask), too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 15_000 });

const S = '2026-06-24';
const at = (i) => keptBars(S)[i].date;
const exact = (date, ratio) => ({ date, ratio, split: 'N/M' });
const row = ({ symbol = 'CSCO', bars = dipBars(S), splits = [], nights = nightsTo(S), ...rest } = {}) => rowOf({
  session: S, symbol, history: historyFrom(symbol, bars, splits), nights, facts: factsOf(S), factsSource: 'stored', computedAt: COMPUTED_AT, reconstruction: true, rules: CT1, ...rest,
});
const dip = (today, patch = null) => row({ bars: dipBars(S, { today, patch }) });
const results = (r) => r.entry.checks.map((c) => c.result);
const said = (r) => ({ answer: r.answer, pattern: r.pattern, failed: r.failed, why: r.why, whyBy: r.whyBy });
const reading = (r, name) => r.readings[`ct1/${name}`];
const NAMES = ['close', 'low', 'low20_prior', 'undercut', 'undercut_share', 'reclaim', 'reclaim_share', 'volume', 'volume_avg20_prior', 'volume_floor', 'atr14', 'sma20', 'trend'];

describe('found: a dip under the 20-session floor, a close back above it, on active volume', () => {
  it('the three checks in their order, each with its two numbers, and nothing that belongs to the other two answers', () => {
    const r = row();
    expect(said(r)).toEqual({ answer: 'setup', pattern: CT1_PATTERN, failed: null, why: null, whyBy: null });
    expect([r.patternsSatisfied, r.failedChecks, r.missing, r.whyDetail]).toEqual([[CT1_PATTERN], [], [], null]);
    expect(r.entry.checks).toEqual([
      { id: 'undercut', lhs: DIP.low, op: '<', rhs: DIP.floor, result: true, facts: ['low', 'floor'] },
      { id: 'reclaim', lhs: DIP.close, op: '>', rhs: DIP.floor, result: true, facts: ['C', 'floor'] },
      { id: 'volume_floor', lhs: DIP.volume, op: '>=', rhs: DIP.volumeFloor, result: true, facts: ['V', 'V_avg'] },
    ]);
  });
  it('the windows are the prompt\'s: 20 sessions for the floor, the average and the volume, 14 for the range, in a window of 55; the multiple is 1.2', () => {
    expect([CT1_WINDOWS, CT1_SESSIONS, CT1_VOLUME_MULTIPLE, CT1.sessions]).toEqual([{ floor: 20, average: 20, range: 14, volume: 20 }, 55, 1.2, TF1.sessions]);
    expect(CT1.versions().ruleSet).toEqual({ setupVersion: 'ct-setup-v1', sessions: 55, windows: { floor: 20, average: 20, range: 14, volume: 20 }, volumeMultiple: 1.2 });
  });
  it('the floor is the lowest low of the 20 sessions before today: today\'s own low is left out, and the 21st back does not count', () => {
    const floorWith = (i, low) => dip({}, (b) => { b[i].low = low; }).entry.facts.floor;
    expect([floorWith(1, 49.1), floorWith(20, 49.1), floorWith(21, 49.1), floorWith(0, 49.1)]).toEqual([49.1, 49.1, DIP.floor, DIP.floor]);
    // and the day it was made on is kept: the most recent of two equal lows
    expect([row().entry.evidence.floorOn, dip({}, (b) => { b[7].low = DIP.floor; }).entry.evidence.floorOn, dip({}, (b) => { b[7].low = 49.1; }).entry.evidence.floorOn]).toEqual([at(1), at(1), at(7)]);
  });
  it('the volume\'s average is of the 20 sessions before today: today\'s own volume is left out, and the 21st back does not count', () => {
    const avgWith = (i) => dip({}, (b) => { b[i].volume = 3_000_000; }).entry.facts.V_avg;
    expect([avgWith(1), avgWith(20), avgWith(21), row().entry.facts.V_avg]).toEqual([1_100_000, 1_100_000, 1_000_000, 1_000_000]);
  });
});

describe('nothing yet: three kinds, named by the first check that failed', () => {
  const KINDS = [
    ['no_undercut', { low: 49.9 }, [false, true, true], ['undercut']],
    ['no_reclaim', { close: 49.7 }, [true, false, true], ['reclaim']],
    ['quiet_volume', { volume: 1_100_000 }, [true, true, false], ['volume_floor']],
  ];
  it.each(KINDS)('%s', (kind, today, checks, failed) => {
    const r = dip(today);
    expect(said(r)).toEqual({ answer: 'nothing_yet', pattern: null, failed: kind, why: null, whyBy: null });
    expect(results(r)).toEqual(checks);
    expect(r.failedChecks).toEqual(failed.map((id) => ({ id, pattern: CT1_PATTERN })));
    expect([r.levels, r.levelsWhy, r.patternsSatisfied, r.missing]).toEqual([null, 'not_a_setup', [], []]);
    expect(ct1ReasonOf(structuredClone(r.entry.checks))).toBe(kind); // by a reader with the stored checks and nothing else
    // every number is there to read it by: none is withheld from a judged row
    expect(NAMES.filter((n) => reading(r, n).value === null)).toEqual([]);
  });
  it('the order is the checks\': no new low on a quiet day is "no new low", a close under the floor on a quiet day is "no reclaim", and each failed check is said', () => {
    const quietAndHigh = dip({ low: 49.9, volume: 1_100_000 });
    expect([quietAndHigh.failed, results(quietAndHigh), quietAndHigh.failedChecks.map((c) => c.id)]).toEqual(['no_undercut', [false, true, false], ['undercut', 'volume_floor']]);
    const quietAndUnder = dip({ close: 49.7, volume: 1_100_000 });
    expect([quietAndUnder.failed, results(quietAndUnder), quietAndUnder.failedChecks.map((c) => c.id)]).toEqual(['no_reclaim', [true, false, false], ['reclaim', 'volume_floor']]);
    // a day that held the floor all through and closed on it: neither a dip nor a close above
    const onIt = dip({ low: DIP.floor, close: DIP.floor });
    expect([onIt.failed, results(onIt)]).toEqual(['no_undercut', [false, false, true]]);
  });
  it('those three are all there are: every set of three answers has its one kind, and all three together is a setup', () => {
    const of = (a, b, c) => ct1ReasonOf([['undercut', a], ['reclaim', b], ['volume_floor', c]].map(([id, result]) => ({ id, result })));
    const [T, F] = [true, false];
    expect([of(T, T, T), of(T, T, F), of(T, F, T), of(T, F, F), of(F, T, T), of(F, F, T), of(F, T, F), of(F, F, F)]).toEqual([null, 'quiet_volume', 'no_reclaim', 'no_reclaim', 'no_undercut', 'no_undercut', 'no_undercut', 'no_undercut']);
    expect(Object.values(CT1_REASONS)).toEqual(KINDS.map(([kind]) => kind));
  });
});

describe('exact at a tie', () => {
  it('a low exactly at the floor is no dip under it; one cent lower is', () => {
    const r = dip({ low: DIP.floor });
    expect([r.entry.checks[0].lhs, r.entry.checks[0].rhs, r.entry.checks[0].result, r.failed, reading(r, 'undercut').value]).toEqual([49.8, 49.8, false, 'no_undercut', 0]);
    expect(dip({ low: 49.79 }).answer).toBe('setup');
  });
  it('a close exactly at the floor is not a reclaim; one cent higher is', () => {
    const r = dip({ close: DIP.floor });
    expect([r.entry.checks[1].lhs, r.entry.checks[1].rhs, r.entry.checks[1].result, r.failed, reading(r, 'reclaim').value]).toEqual([49.8, 49.8, false, 'no_reclaim', 0]);
    expect(dip({ close: 49.81 }).answer).toBe('setup');
  });
  it('a volume exactly at 1.2 times its average holds; one share fewer does not', () => {
    const r = dip({ volume: 1_200_000 });
    expect([r.entry.checks[2].lhs, r.entry.checks[2].rhs, r.entry.checks[2].result, r.answer]).toEqual([1_200_000, 1_200_000, true, 'setup']);
    expect(dip({ volume: 1_199_999 }).failed).toBe('quiet_volume');
  });
  it('the floor of the volume is the exact product, where floating point is a digit under it: 1.2 × 101 is 121.2 and not 121.19999999999999', () => {
    const thin = (volume) => dip({ volume }, (b) => { for (let i = 1; i < b.length; i += 1) b[i].volume = 101; });
    expect(1.2 * 101).toBe(121.19999999999999);
    const onIt = thin(121.2);
    expect([onIt.entry.facts.V_avg, onIt.entry.checks[2].rhs, onIt.entry.checks[2].result, reading(onIt, 'volume_floor').value]).toEqual([101, 121.2, true, 121.2]);
    // floating point's own product is under the floor, and says so, though `v >= 1.2 * average` would call it enough
    const under = thin(121.19999999999999);
    expect([121.19999999999999 >= 1.2 * 101, under.entry.checks[2].result, under.failed]).toEqual([true, false, 'quiet_volume']);
  });
  it('where the exact product is no double at all, the volume is still held against the product itself: one equal to the stored floor is under it', () => {
    // twenty volumes of 3866823.5100000002. In decimals as they print, which is how the family compares, 1.2 times their average is
    // 4640188.21200000024, and the nearest double prints as 4640188.212, under that
    const each = 3866823.5100000002;
    const thin = (volume) => dip({ volume }, (b) => { for (let i = 1; i < b.length; i += 1) b[i].volume = each; });
    const nextUp = (x) => { const f = new Float64Array([x]); new BigUint64Array(f.buffer)[0] += 1n; return f[0]; };
    const under = thin(4640188.212);
    expect([under.entry.facts.V_avg, under.entry.checks[2].lhs, under.entry.checks[2].rhs, under.entry.checks[2].result, under.failed]).toEqual([each, 4640188.212, 4640188.212, false, 'quiet_volume']);
    // the next double up is over the product, and holds
    const over = thin(nextUp(4640188.212));
    expect([nextUp(4640188.212) > 4640188.212, over.entry.checks[2].rhs, over.entry.checks[2].result, over.answer]).toEqual([true, 4640188.212, true, 'setup']);
  });
  it('the distances are the exact differences: 50.1 − 49.8 is 0.3 and not 0.30000000000000426', () => {
    const r = row();
    expect([50.1 - 49.8, r.entry.facts.reclaim, r.entry.facts.undercut]).toEqual([0.30000000000000426, 0.3, 1.5]);
    expect([r.entry.facts.reclaimShare, r.entry.facts.undercutShare]).toEqual([0.3 / 49.8, 1.5 / 49.8]);
  });
});

describe('the two levels', () => {
  it('stop: today\'s low less a quarter of the 14-day range (48.3 − 1.3 ÷ 4); target: the 20-session average of closes, today included', () => {
    const { levels, levelsWhy } = row();
    expect(levelsWhy).toBe(null);
    expect(levels).toEqual({
      rule: BREAKDOWN_LEVELS_RULE, close: DIP.close, low: DIP.low, atr: DIP.atr, average: DIP.sma, stop: DIP.stop, risk: DIP.risk, target: DIP.sma, reward: DIP.reward,
      ratio: DIP.reward / DIP.risk, targetWhy: null,
    });
    expect([BREAKDOWN_LEVELS_RULE, CT1.levelsRule, CT1.versions().levelsRule]).toEqual(Array(3).fill('failed-breakdown-levels/v0.1'));
    expect(stopBandOf(levels)).toMatchObject({ side: 'inside', distance: DIP.risk / DIP.close });
  });
  it('the stop is from today\'s low, not the floor and not the close; a wider range moves it by a quarter of the difference', () => {
    expect([dip({ low: 48.5 }).levels.stop, dip({ close: 50.3 }).levels.stop]).toEqual([expect.any(Number), DIP.stop]);
    // today's range 2.8 in place of 2.6 (the high at 51.1): the 14-day range is (15.6 + 2.8) ÷ 14, kept as 1.3143, and the stop 48.3 − 0.328575
    const wide = dip({ high: 51.1 });
    expect([wide.levels.atr, wide.levels.stop]).toEqual([1.3143, 47.971425]);
    // a low of 48.5: today's range is 2.4, the 14-day range 18 ÷ 14, kept as 1.2857, and the stop 48.5 − 0.321425
    expect([dip({ low: 48.5 }).levels.atr, dip({ low: 48.5 }).levels.stop]).toEqual([1.2857, 48.178575]);
  });
  it('no target when the average is not above the close: the levels say so by name, the case is kept and is not followed', () => {
    const none = row({ bars: riseBars(S) });
    expect(said(none)).toMatchObject({ answer: 'setup', pattern: CT1_PATTERN });
    expect(none.levels).toEqual({ rule: BREAKDOWN_LEVELS_RULE, close: RISE.close, low: RISE.low, atr: RISE.atr, average: RISE.sma, stop: RISE.stop, risk: RISE.risk, target: null, reward: null, ratio: null, targetWhy: 'average_not_above_close' });
    const kase = caseOf({ row: none, prior: null });
    expect([kase.id, kase.closeCheck, kase.followed, kase.notFollowedWhy, kase.independence.counts]).toEqual([`${S}_CSCO_ct1`, { passed: false, failed: ['no_target'], tie: null }, false, 'close_check', false]);
  });
  it('an average exactly at the close is no target: (49 + 931) ÷ 20 = 49; a cent under it, the average is 48.9995 and is one', () => {
    const atIt = row({ bars: riseBars(S, { today: { close: 49 } }) });
    expect([atIt.levels.average, atIt.levels.target, atIt.levels.targetWhy]).toEqual([49, null, 'average_not_above_close']);
    const under = row({ bars: riseBars(S, { today: { close: 48.99 } }) });
    expect([under.levels.average, under.levels.target, under.levels.targetWhy]).toEqual([48.9995, 48.9995, null]);
  });
  it('the average is of the 20 sessions through today: today\'s close is in it, the 21st back is not', () => {
    const targetWith = (i, close) => dip({}, (b) => { b[i].close = close; }).levels.target;
    expect([targetWith(19, 60), targetWith(20, 200)]).toEqual([53.925, DIP.sma]); // 57.6 → 60 adds 2.4 ÷ 20
    expect(dip({ close: 50.3 }).levels.target).toBe(53.815); // today's own close: 0.2 ÷ 20 more
  });
  it('a stop that is no price leaves a setup with no levels', () => {
    expect(CT1.levelsFor({ answer: 'setup', entry: { facts: { C: 0.4, low: 0.3, ATR: 1.2, SMA_fast: 0.5 } } })).toEqual({ levels: null, levelsWhy: 'no_levels' });
    expect(CT1.levelsFor({ answer: 'setup', entry: { facts: { C: 0.4, low: 0.3, ATR: 1.19, SMA_fast: 0.5 } } }).levels).toMatchObject({ stop: 0.0025, risk: 0.3975 });
    for (const answer of ['nothing_yet', 'not_judged']) expect(CT1.levelsFor({ answer, entry: row().entry }).levels).toBe(null);
  });
  it('the checks at a price use this rule\'s stop, exactly: at it is no pass and no stop, one ten-thousandth under it stops', () => {
    const { levels } = row();
    expect([checkAt(50.3, levels).passed, checkAt(DIP.stop, levels).failed, checkAt(DIP.stop, levels).tie]).toEqual([true, ['at_or_below_stop'], { at: ['stop'], agrees: true }]);
    expect([closedBelowStop(47.975, levels).below, closedBelowStop(47.9749, levels).below]).toEqual([false, true]);
    // 1 to 1 at 50.89: 53.805 − 50.89 = 2.915 = 50.89 − 47.975
    expect([checkAt(50.89, levels).passed, checkAt(50.89, levels).tie.at, checkAt(50.8901, levels).failed]).toEqual([true, ['one_to_one'], ['under_1_to_1']]);
  });
  it('a stop exactly 3% or 8% under the close is inside the band, one ten-thousandth further is not: by this rule\'s own stop', () => {
    const side = (low, atr) => { const b = stopBandOf(CT1.levelsFor({ answer: 'setup', entry: { facts: { C: 50, low, ATR: atr, SMA_fast: 56 } } }).levels); return [b.side, b.tie?.at ?? null]; };
    // 3% of 50 is 1.5: a stop of 48.5 = 48.8 − 1.2 ÷ 4; 8% is 4: a stop of 46 = 46.3 − 0.3
    expect([side(48.8, 1.2), side(48.8001, 1.2)]).toEqual([['inside', ['band_min']], ['below', null]]);
    expect([side(46.3, 1.2), side(46.2999, 1.2)]).toEqual([['inside', ['band_max']], ['above', null]]);
  });
  it('a stop read off its own two numbers, where floating point is a digit off: 48.3 − 0.25 × 1.3 is 47.975 and not 47.974999999999994', () => {
    const { levels } = row();
    expect([48.3 - 0.25 * 1.3, levels.stop, levels.risk]).toEqual([47.974999999999994, 47.975, 2.125]);
  });
  it('a rule\'s levels are its own family\'s: none is another\'s, all three can be followed, a fourth cannot', () => {
    const mine = row().levels;
    const first = rowOf({ session: S, symbol: 'AAPL', history: historyFrom('AAPL', pullbackBars(S)), nights: nightsTo(S), computedAt: COMPUTED_AT, reconstruction: true }).levels;
    expect([ofThisRule(mine, CT1.levelsRule), ofThisRule(mine, DV1.levelsRule), ofThisRule(mine), ofThisRule(first, CT1.levelsRule)]).toEqual([true, false, false, false]);
    expect([ofAKnownRule(mine), ofAKnownRule(first), ofAKnownRule({ rule: DV1.levelsRule }), ofAKnownRule({ rule: 'failed-breakdown-levels/v0.2' })]).toEqual([true, true, true, false]);
  });
});

describe('the trend is a reading, never a gate', () => {
  const WORLDS = [
    ['downtrend', dipBars(S)],
    ['uptrend', riseBars(S)],
    ['no_trend', riseBars(S, { today: { close: 48.5 } })], // under its 20-session average, which is over the 50-session one
  ];
  it.each(WORLDS)('found in a %s, and the row says which in one word', (trend, bars) => {
    const r = row({ bars });
    expect([r.answer, r.entry.facts.trend, reading(r, 'trend')]).toEqual(['setup', trend, { value: trend, from: at(54), to: S }]);
  });
  it('no check reads it: the three checks name their own numbers, and the verdict is theirs alone', () => {
    const r = row();
    expect(r.entry.checks.flatMap((c) => c.facts)).toEqual(['low', 'floor', 'C', 'floor', 'V', 'V_avg']);
    // the same three checks under any trend's word give the same verdict
    const entry = evaluateCt1Entry({ evidence: { ok: true, bars: riseBars(S, { n: 55 }), asOf: S } });
    expect([entry.verdict, entry.facts.trend, ct1ReasonOf(entry.checks)]).toEqual(['valid', 'uptrend', null]);
  });
  it('the three nothing-yets keep it too', () => {
    expect([dip({ low: 49.9 }), dip({ close: 49.7 }), dip({ volume: 1 })].map((r) => reading(r, 'trend').value)).toEqual(['downtrend', 'downtrend', 'downtrend']);
  });
});

describe('could not be judged, each by name, and never "nothing yet"', () => {
  const without = (bars, i) => bars.filter((b) => b.date !== at(i));
  const STOCK = {
    'too little history': [{ bars: dipBars(S, { n: 54 }) }, 'insufficient_history', 'adapter'],
    'no bar tonight': [{ bars: without(dipBars(S), 0) }, 'missing_bar', 'adapter'],
    'a gap in the window': [{ bars: without(dipBars(S), 30) }, 'missing_bar', 'adapter'],
    'a large stored split': [{ splits: [exact(at(30), 4)] }, 'basis_discontinuity', 'adapter'],
    'a small stored split': [{ splits: [exact(at(30), 1.05)] }, 'split_in_window', 'splits'],
    'a split with no ratio': [{ nights: nightsTo(S, { [at(30)]: indicatedFor('CSCO') }) }, 'split_unverified', 'splits'],
    'no split answer': [{ nights: nightsTo(S, { [at(30)]: null }) }, 'splits_unknown', 'splits'],
  };
  it.each(Object.entries(STOCK))('%s', (_, [world, why, whyBy]) => {
    const r = row(world);
    expect(said(r)).toEqual({ answer: 'not_judged', pattern: null, failed: null, why, whyBy });
    expect([r.failedChecks, r.levels, r.levelsWhy]).toEqual([[], null, 'not_judged']);
    // no number of the window may be read as one: each is null with the same reason
    expect(NAMES.map((n) => [reading(r, n).value, reading(r, n).why])).toEqual(Array(NAMES.length).fill([null, why]));
  });
  it('a window that could not be read has no fact at all, the trend\'s word among them: each is null and named as missing', () => {
    const entry = evaluateCt1Entry({ evidence: { ok: false, reason: 'insufficient_history' } });
    expect([entry.facts.trend, Object.values(entry.facts).every((x) => x === null), entry.missing]).toEqual([null, true, Object.keys(entry.facts)]);
    const r = row({ bars: dipBars(S, { n: 54 }) });
    expect([r.entry.facts.trend, Object.values(r.entry.facts).every((x) => x === null)]).toEqual([null, true]);
  });
  it('a listed date in the stock\'s window', () => {
    const hon = row({ symbol: 'HON', session: '2026-07-10', bars: dipBars('2026-07-10'), nights: nightsTo('2026-07-10'), facts: factsOf('2026-07-10', { fund: 'XLI' }) });
    expect(said(hon)).toMatchObject({ answer: 'not_judged', why: 'not_trusted', whyBy: 'not_trusted' });
  });

  const VOLUMES = {
    'today\'s volume is 0': [{ volume: 0 }, null, { today: 'zero', sessions: [] }, ['V'], ['volume']],
    'today\'s volume is missing': [{ volume: null }, null, { today: 'null', sessions: [] }, ['V'], ['volume']],
    'one of the twenty is 0': [{}, (b) => { b[7].volume = 0; }, { today: null, sessions: [{ date: at(7), reason: 'zero' }] }, ['V_avg', 'volumeFloor'], ['volume_avg20_prior', 'volume_floor']],
    'the oldest of the twenty is negative, and today\'s is missing': [{ volume: null }, (b) => { b[20].volume = -5; }, { today: 'null', sessions: [{ date: at(20), reason: 'negative' }] }, ['V', 'V_avg', 'volumeFloor'], ['volume', 'volume_avg20_prior', 'volume_floor']],
  };
  it.each(Object.entries(VOLUMES))('unusable volume: %s', (_, [today, patch, whyDetail, missing, names]) => {
    const r = dip(today, patch);
    expect(said(r)).toEqual({ answer: 'not_judged', pattern: null, failed: null, why: CT1_NO_VOLUME, whyBy: 'evaluator' });
    expect([r.why, r.whyDetail, r.missing, r.failedChecks, r.levels, r.levelsWhy]).toEqual(['unusable_volume', whyDetail, missing, [], null, 'not_judged']);
    expect(results(r)).toEqual([true, true, 'unknown']);
    // the prices are good and stay; each volume number that is missing says why, and no other does
    expect(NAMES.filter((n) => reading(r, n).value === null)).toEqual(names);
    for (const n of names) expect(reading(r, n).why).toBe('unusable_volume');
    expect([reading(r, 'low').value, reading(r, 'low20_prior').value, reading(r, 'close').value, reading(r, 'trend').value]).toEqual([DIP.low, DIP.floor, DIP.close, 'downtrend']);
  });
  it('a volume 21 sessions back that is unusable changes nothing', () => {
    expect(dip({}, (b) => { b[21].volume = 0; }).answer).toBe('setup');
  });
  it('with no volume answer the row is not judged, whatever the two price checks say: never one of the three "nothing yet"', () => {
    for (const today of [{ low: 49.9 }, { close: 49.7 }, { low: 49.9, close: 49.9 }]) {
      const r = dip({ ...today, volume: 0 });
      expect([r.answer, r.failed, r.why, r.failedChecks]).toEqual(['not_judged', null, 'unusable_volume', []]);
    }
  });
  it('the edges: 55 sessions are enough and 54 are not; a split on the window\'s oldest session restates nothing in it, one session later it does', () => {
    expect([row({ bars: dipBars(S, { n: 55 }) }).answer, row({ bars: dipBars(S, { n: 54 }) }).why]).toEqual(['setup', 'insufficient_history']);
    expect([row({ splits: [exact(at(54), 1.05)] }).answer, row({ splits: [exact(at(53), 1.05)] }).why]).toEqual(['setup', 'split_in_window']);
  });
  it('a split stored on a day with no session (Saturday 20 Jun) is in the window like any other', () => {
    expect(row({ splits: [exact('2026-06-20', 1.05)] }).why).toBe('split_in_window');
  });
  it('the shared refusal comes first: a window that cannot be used is named, not its volume', () => {
    expect(row({ bars: dipBars(S, { today: { volume: 0 } }), splits: [exact(at(30), 1.05)] }).why).toBe('split_in_window');
  });
});

describe('the row', () => {
  it('has the fields of every family\'s row, its own id and versions, and the readings under their fixed names with the dates of each', () => {
    const r = row();
    const tf1 = rowOf({ session: S, symbol: 'AAPL', history: historyFrom('AAPL', pullbackBars(S)), nights: nightsTo(S), computedAt: COMPUTED_AT, reconstruction: true });
    expect(Object.keys(r)).toEqual(Object.keys(tf1));
    expect([r.id, r.scan]).toEqual([`${S}_CSCO_ct1`, { version: 'setup-scan/v1', ruleSet: CT1.versions().ruleSet, levelsRule: BREAKDOWN_LEVELS_RULE, listVersion: tf1.scan.listVersion, notTrustedVersion: tf1.scan.notTrustedVersion }]);
    const day = { from: S, to: S };
    const before = { from: at(20), to: at(1) };
    const through = { from: at(20), to: S };
    expect(Object.fromEntries(Object.entries(r.readings).filter(([n]) => n.startsWith('ct1/')))).toEqual({
      'ct1/close': { value: 50.1, ...day }, 'ct1/low': { value: 48.3, ...day }, 'ct1/low20_prior': { value: 49.8, ...before },
      'ct1/undercut': { value: 1.5, ...through }, 'ct1/undercut_share': { value: 1.5 / 49.8, ...through },
      'ct1/reclaim': { value: 0.3, ...through }, 'ct1/reclaim_share': { value: 0.3 / 49.8, ...through },
      'ct1/volume': { value: 1_300_000, ...day }, 'ct1/volume_avg20_prior': { value: 1_000_000, ...before }, 'ct1/volume_floor': { value: 1_200_000, ...before },
      'ct1/atr14': { value: 1.3, from: at(14), to: S }, 'ct1/sma20': { value: 53.805, from: at(19), to: S }, 'ct1/trend': { value: 'downtrend', from: at(54), to: S },
    });
    expect(Object.keys(r.readings).filter((n) => n.startsWith('ct1/'))).toEqual(NAMES.map((n) => `ct1/${n}`));
    expect(Object.keys(r.readings).filter((n) => n.startsWith('facts/'))).toEqual(Object.keys(tf1.readings).filter((n) => n.startsWith('facts/')));
    expect(Object.keys(r.readings).filter((n) => !n.startsWith('facts/') && !n.startsWith('ct1/'))).toEqual([]);
  });
  it('and its case is every family\'s case', () => {
    const kase = caseOf({ row: row(), prior: null });
    expect(kase).toMatchObject({ id: `${S}_CSCO_ct1`, pattern: CT1_PATTERN, levels: { rule: BREAKDOWN_LEVELS_RULE, target: DIP.sma, stop: DIP.stop }, closeCheck: { passed: true, failed: [], tie: null }, stopBand: { side: 'inside' }, independence: { counts: true }, followed: null });
    expect(kase.checks).toEqual(row().entry.checks);
  });
  it('is plain stored data in every shape', () => {
    const shapes = [row(), row({ bars: riseBars(S) }), dip({ low: 49.9 }), dip({ close: 49.7 }), dip({ volume: 1 }), dip({ volume: 0 }), dip({}, (b) => { b[3].volume = null; }), row({ bars: [] }), row({ splits: [exact(at(30), 1.05)] })];
    expect(new Set(shapes.map((r) => r.answer))).toEqual(new Set(Object.values(ANSWERS)));
    expect(shapes.flatMap((r) => notStorable(r))).toEqual([]);
  });
  it('twice is the same, byte for byte; nothing it was handed is changed; and nothing after the night is read', () => {
    const bars = dipBars(S);
    const before = JSON.stringify(bars);
    const once = JSON.stringify(row({ bars }));
    expect([JSON.stringify(row({ bars })), JSON.stringify(bars)]).toEqual([once, before]);
    const later = barsAfter(S, Array.from({ length: 12 }, () => [1, 999]));
    expect(JSON.stringify(row({ bars: [...later, ...bars], nights: nightsTo('2026-07-20') }))).toBe(once);
  });
  it('a night waits for its own 55 sessions, as the first family\'s does: the 55th back only for its bars, and the 56th for nothing', () => {
    const late = (i, doc) => { const nights = nightsTo(S); nights.set(at(i), doc); return nightsWaitedFor(S, nights, CT1.sessions); };
    const part = { status: 'partial', splits: { held: true } };
    const noSplits = { status: 'complete', splits: { held: false } };
    expect([late(54, part), late(55, part), late(53, noSplits), late(54, noSplits)]).toEqual([[at(54)], [], [at(53)], []]);
    expect(nightsWaitedFor(S, new Map(), CT1.sessions)).toHaveLength(55);
  });
});
