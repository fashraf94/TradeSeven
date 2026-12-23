// api/_utils/setupScan/dv1.test.js
//
// Beta task 5.2, session 4 — THE DIVERSIFIER'S PATTERN, one stock and one night at a time: the three checks and their ties, each of
// the four kinds of "nothing yet", the two levels, every "could not be judged" reason of the stock's window and of the fund's,
// and the row's fixed names. The arithmetic is in __fixtures__/dv1World.js. The job's rows are dv1.run.test.js's.

import { describe, it, expect, vi } from 'vitest';

// the "not trusted" list holds no fund today: one row below puts one there
const listed = vi.hoisted(() => ({ fund: null }));
vi.mock('../corporateActionsNotTrusted.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, notTrustedIn: (symbol, from, to) => (symbol === listed.fund ? { kind: 'unknown', from: to, to } : real.notTrustedIn(symbol, from, to)) };
});

const { caseOf } = await import('./case.js');
const { ANSWERS } = await import('./constants.js');
const { DV1, DV1_FUND_SESSIONS, DV1_PATTERN, DV1_REASONS, DV1_SESSIONS, DV1_WINDOWS, dv1ReasonOf, evaluateDv1Entry, strengthOf } = await import('./dv1.js');
const { AVERAGE_LEVELS_RULE, checkAt, closedBelowStop, ofAKnownRule, ofThisRule, stopBandOf } = await import('./levels.js');
const { nightsWaitedFor } = await import('./night.js');
const { rowOf } = await import('./row.js');
const { barsAfter, COMPUTED_AT, factsOf, historyFrom, indicatedFor, keptBars, nightsTo, notStorable, pullbackBars } = await import('./__fixtures__/scanBars.js');
const { fundBars, TURN, turnBars } = await import('./__fixtures__/dv1World.js');

// Its longest rows take 2 to 3 seconds alone (the calendar is slow to ask), too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 15_000 });

const S = '2026-06-24';
const at = (i) => keptBars(S)[i].date;
const exact = (date, ratio) => ({ date, ratio, split: 'N/M' });
const NO_FUND = Symbol('none');
const row = ({ symbol = 'CSCO', bars = turnBars(S), fund = fundBars(S), splits = [], fundSplits = [], nights = nightsTo(S), ...rest } = {}) => rowOf({
  session: S, symbol, history: historyFrom(symbol, bars, splits), fundHistory: fund === NO_FUND ? null : historyFrom(rest.fundSymbol ?? 'XLK', fund, fundSplits), nights,
  facts: factsOf(S), factsSource: 'stored', computedAt: COMPUTED_AT, reconstruction: true, rules: DV1, ...rest,
});
const results = (r) => r.entry.checks.map((c) => c.result);
const said = (r) => ({ answer: r.answer, pattern: r.pattern, failed: r.failed, why: r.why, whyBy: r.whyBy });
const reading = (r, name) => r.readings[`dv1/${name}`];

describe('found: the first close back above the 50-day average, ahead of the sector fund', () => {
  it('the three checks, each with its two numbers, and nothing that belongs to the other two answers', () => {
    const r = row();
    expect(said(r)).toEqual({ answer: 'setup', pattern: DV1_PATTERN, failed: null, why: null, whyBy: null });
    expect([r.patternsSatisfied, r.failedChecks, r.missing, r.whyDetail]).toEqual([[DV1_PATTERN], [], [], null]);
    const change = (97.3 * 50) / (94 * 50.1) - 1;
    expect(r.entry.checks).toEqual([
      { id: 'close_above_average', lhs: TURN.close, op: '>', rhs: TURN.average, result: true, facts: ['C', 'SMA_slow'] },
      { id: 'prior_close_at_or_under_average', lhs: TURN.prior, op: '<=', rhs: TURN.averagePrior, result: true, facts: ['C_prior', 'SMA_slow_prior'] },
      { id: 'ahead_of_sector_fund', lhs: expect.closeTo(change, 14), op: '>', rhs: 0, result: true, facts: ['ratioChange'] },
    ]);
  });
  it('the windows are the prompt\'s: 50 for the average, 20 for the prior high and the strength, 14 for the range; 51 sessions of the stock and 21 of the fund', () => {
    expect([DV1_WINDOWS, DV1_SESSIONS, DV1_FUND_SESSIONS]).toEqual([{ average: 50, high: 20, range: 14, strength: 20 }, 51, 21]);
    expect(DV1.versions().ruleSet).toEqual({ setupVersion: 'dv-setup-v1', windows: { average: 50, high: 20, range: 14, strength: 20 } });
  });
  it('the strength is over 20 sessions, today included, and is the ratio\'s change: a fund that rose as much takes it away, and the day before the window does not count', () => {
    const s = strengthOf({ close: 97.3, closeThen: 94, fundClose: 50.1, fundCloseThen: 50 });
    expect([s.move, s.fundMove]).toEqual([expect.closeTo(97.3 / 94 - 1, 14), expect.closeTo(0.002, 14)]);
    expect(s.ratioChange).toBeCloseTo((1 + s.move) / (1 + s.fundMove) - 1, 14);
    expect(s.ratioChange).not.toBeCloseTo(s.move - s.fundMove, 6); // not the difference of the two moves
    // the fund stood at 40 until 21 sessions ago: only the 21st close back differs, and nothing changes
    const far = fundBars(S, { patch: (b) => { for (let i = 21; i < b.length; i += 1) b[i].close = 40; } });
    expect(row({ fund: far }).entry.facts).toEqual(row().entry.facts);
    const near = fundBars(S, { patch: (b) => { b[20].close = 40; } });
    expect(said(row({ fund: near }))).toMatchObject({ answer: 'nothing_yet', failed: 'lagging_sector' });
  });
});

describe('nothing yet: four kinds, told from the checks alone', () => {
  const RISING = keptBars(S); // 100.4 − 0.3·i: above its average for weeks, 100.4 ÷ 94.4 over the 20 sessions
  const KINDS = [
    ['below_average', { bars: turnBars(S, { today: 94.9 }) }, [false, true, true], ['close_above_average']],
    ['below_average_lagging', { bars: turnBars(S, { today: 94.9 }), fund: fundBars(S, { today: 51.5 }) }, [false, true, false], ['close_above_average', 'ahead_of_sector_fund']],
    ['already_above', { bars: RISING }, [true, false, true], ['prior_close_at_or_under_average']],
    ['lagging_sector', { fund: fundBars(S, { today: 52 }) }, [true, true, false], ['ahead_of_sector_fund']],
  ];
  it.each(KINDS)('%s', (kind, world, checks, failed) => {
    const r = row(world);
    expect(said(r)).toEqual({ answer: 'nothing_yet', pattern: null, failed: kind, why: null, whyBy: null });
    expect(results(r)).toEqual(checks);
    expect(r.failedChecks).toEqual(failed.map((id) => ({ id, pattern: DV1_PATTERN })));
    expect([r.levels, r.levelsWhy, r.patternsSatisfied]).toEqual([null, 'not_a_setup', []]);
    expect(dv1ReasonOf(structuredClone(r.entry.checks))).toBe(kind); // by a reader with the stored checks and nothing else
  });
  it('already above, and behind its sector as well: still "already above", and both checks are said', () => {
    const r = row({ bars: RISING, fund: fundBars(S, { today: 55 }) });
    expect([r.failed, results(r), r.failedChecks.map((c) => c.id)]).toEqual(['already_above', [true, false, false], ['prior_close_at_or_under_average', 'ahead_of_sector_fund']]);
  });
  it('fell under it today: under the average is what is said, whatever yesterday was', () => {
    const fell = keptBars(S, { closeAt: (i) => (i === 0 ? 90 : 100.4 - 0.1 * i) });
    expect([results(row({ bars: fell })), row({ bars: fell }).failed]).toEqual([[false, false, false], 'below_average_lagging']);
    expect(row({ bars: fell, fund: fundBars(S, { today: 40 }) }).failed).toBe('below_average');
  });
  it('those four are all there are: every set of three answers has its one kind, and all three together is a setup', () => {
    const of = (a, b, c) => dv1ReasonOf([['close_above_average', a], ['prior_close_at_or_under_average', b], ['ahead_of_sector_fund', c]].map(([id, result]) => ({ id, result })));
    const [T, F] = [true, false];
    expect([of(T, T, T), of(T, T, F), of(T, F, T), of(T, F, F), of(F, T, T), of(F, F, T), of(F, T, F), of(F, F, F)]).toEqual([null, 'lagging_sector', 'already_above', 'already_above', 'below_average', 'below_average', 'below_average_lagging', 'below_average_lagging']);
    expect(DV1_REASONS).toEqual(KINDS.map(([kind]) => kind));
  });
});

describe('exact at a tie', () => {
  it('today\'s close at its average is not above it: (95 + 4,655) ÷ 50 = 95', () => {
    const r = row({ bars: turnBars(S, { today: 95 }) });
    expect([r.entry.checks[0].lhs, r.entry.checks[0].rhs, r.entry.checks[0].result, r.failed]).toEqual([95, 95, false, 'below_average']);
    expect(row({ bars: turnBars(S, { today: 95.01 }) }).answer).toBe('setup'); // the average is then 95.0002
  });
  it('yesterday\'s close at its average is not above it, so today can be the first: (95.2 + 4,664.8) ÷ 50 = 95.2', () => {
    const r = row({ bars: turnBars(S, { patch: (b) => { b[1].close = 95.2; } }) });
    expect([r.entry.checks[1].lhs, r.entry.checks[1].rhs, r.entry.checks[1].result, r.answer]).toEqual([95.2, 95.2, true, 'setup']);
    expect(row({ bars: turnBars(S, { patch: (b) => { b[1].close = 95.21; } }) }).failed).toBe('already_above');
  });
  it('the average compared with is the evaluator\'s, to four decimals: with prices finer than a cent a close can meet it that is a hair above', () => {
    // 48 closes at 0.6 and two at 0.5999: the average is 0.599996, kept as 0.6
    const fine = turnBars(S, { high: null, patch: (b) => b.forEach((x, i) => Object.assign(x, { open: 0.6, high: 0.61, low: 0.59, close: i === 1 || i === 2 ? 0.5999 : 0.6 })) });
    const r = row({ bars: fine });
    expect([r.entry.checks[0].lhs, r.entry.checks[0].rhs, r.entry.checks[0].result]).toEqual([0.6, 0.6, false]);
  });
  it('a ratio that did not change is not ahead, though every way of dividing it in floating point says it rose', () => {
    const [s0, f0, s20, f20] = [97.4, 53.57, 94, 51.7]; // 97.4 × 51.7 = 5,035.58 = 94 × 53.57
    expect([s0 / f0 > s20 / f20, s0 * f20 > s20 * f0, s0 / s20 > f0 / f20, (s0 / f0 - s20 / f20) / (s20 / f20) > 0]).toEqual([true, true, true, true]);
    const r = row({ bars: turnBars(S, { today: s0 }), fund: fundBars(S, { today: f0, then: f20 }) });
    expect([r.entry.checks[2].lhs, r.entry.checks[2].result, r.failed]).toEqual([0, false, 'lagging_sector']);
    const above = row({ bars: turnBars(S, { today: s0 }), fund: fundBars(S, { today: 53.56, then: f20 }) });
    expect([above.entry.checks[2].lhs > 0, above.entry.checks[2].result, above.answer]).toEqual([true, true, 'setup']);
  });
});

describe('the two levels', () => {
  it('stop: the average less one range; target: the prior 20 sessions\' high', () => {
    const { levels, levelsWhy } = row();
    expect(levelsWhy).toBe(null);
    expect(levels).toEqual({
      rule: AVERAGE_LEVELS_RULE, close: TURN.close, average: TURN.average, atr: TURN.atr, high: TURN.high, stop: TURN.stop, risk: TURN.risk, target: TURN.high, reward: TURN.reward,
      ratio: TURN.reward / TURN.risk, targetWhy: null,
    });
    expect(stopBandOf(levels)).toMatchObject({ side: 'inside', distance: TURN.risk / TURN.close });
  });
  it('no target when the prior high is not above the close, at it included: the levels say so by name, and the case is not followed', () => {
    const none = row({ bars: turnBars(S, { high: null }) });
    expect(none.levels).toMatchObject({ high: 95.5, target: null, reward: null, ratio: null, targetWhy: 'prior_high_not_above_close', stop: TURN.stop });
    expect([row({ bars: turnBars(S, { high: 97.3 }) }).levels.target, row({ bars: turnBars(S, { high: 97.31 }) }).levels.target]).toEqual([null, 97.31]);
    const kase = caseOf({ row: none, prior: null });
    expect([kase.closeCheck, kase.followed, kase.notFollowedWhy, kase.independence.counts]).toEqual([{ passed: false, failed: ['no_target'], tie: null }, false, 'close_check', false]);
  });
  it('the high is of the 20 sessions before today: not today\'s, not the 21st back', () => {
    const highAt = (i) => row({ bars: turnBars(S, { high: null, patch: (b) => { b[i].high = 120; } }) }).levels.target;
    expect([highAt(0), highAt(1), highAt(20), highAt(21)]).toEqual([null, 120, 120, null]);
  });
  it('a range as wide as the average leaves no stop: a setup with no levels', () => {
    const r = row({ bars: turnBars(S, { patch: (b) => { for (let i = 1; i < 14; i += 1) b[i].high = 200; } }) });
    expect([r.answer, r.levels, r.levelsWhy, r.entry.facts.ATR > r.entry.facts.SMA_slow]).toEqual(['setup', null, 'no_levels', true]);
    // every bar one price, and today at the average's own height: no range at all, and no levels made up from it
    expect(DV1.levelsFor({ answer: 'setup', entry: { facts: { C: 10, SMA_slow: 9, ATR: 0, swingHigh: 11 } } })).toEqual({ levels: null, levelsWhy: 'no_levels' });
    expect(DV1.levelsFor({ answer: 'setup', entry: { facts: { C: 10, SMA_slow: 9, ATR: 9, swingHigh: 11 } } })).toEqual({ levels: null, levelsWhy: 'no_levels' });
  });
  it('the checks at a price use this rule\'s stop, exactly: at it is no pass and no stop, one ten-thousandth under it stops', () => {
    const { levels } = row();
    expect([checkAt(97.5, levels).passed, checkAt(TURN.stop, levels).failed, checkAt(TURN.stop, levels).tie]).toEqual([true, ['at_or_below_stop'], { at: ['stop'], agrees: true }]);
    expect([closedBelowStop(91.646, levels).below, closedBelowStop(91.6459, levels).below]).toEqual([false, true]);
    // 1 to 1 at 97.823: 104 − 97.823 = 6.177 = 97.823 − 91.646
    expect([checkAt(97.823, levels).passed, checkAt(97.823, levels).tie.at, checkAt(97.8231, levels).failed]).toEqual([true, ['one_to_one'], ['under_1_to_1']]);
  });
  it('a stop exactly 3% or 8% under the close is inside the band, one ten-thousandth further is not: by this rule\'s own stop', () => {
    const side = (average, atr) => { const b = stopBandOf(DV1.levelsFor({ answer: 'setup', entry: { facts: { C: 97.3, SMA_slow: average, ATR: atr, swingHigh: 104 } } }).levels); return [b.side, b.tie?.at ?? null]; };
    // 3% of 97.3 is 2.919: a stop of 94.381; 8% is 7.784: 89.516
    expect([side(97.281, 2.9), side(97.2811, 2.9)]).toEqual([['inside', ['band_min']], ['below', null]]);
    expect([side(92.416, 2.9), side(92.4159, 2.9)]).toEqual([['inside', ['band_max']], ['above', null]]);
  });
  it('a stop read off its own two numbers, where floating point is a digit off: 91.3 − 0.9 is 90.4 and not 90.39999999999999', () => {
    const { levels } = DV1.levelsFor({ answer: 'setup', entry: { facts: { C: 95.7, SMA_slow: 91.3, ATR: 0.9, swingHigh: 101 } } });
    expect([91.3 - 0.9, levels.stop, levels.risk, levels.reward]).toEqual([90.39999999999999, 90.4, 5.3, 5.3]);
    expect(checkAt(levels.close, levels)).toEqual({ passed: true, failed: [], tie: { at: ['one_to_one'], agrees: true } });
  });
  it('a rule\'s levels are its own family\'s: neither is the other\'s, both can be followed, a third cannot', () => {
    const mine = row().levels;
    const theirs = rowOf({ session: S, symbol: 'AAPL', history: historyFrom('AAPL', pullbackBars(S)), nights: nightsTo(S), computedAt: COMPUTED_AT, reconstruction: true }).levels;
    expect([ofThisRule(mine, DV1.levelsRule), ofThisRule(theirs, DV1.levelsRule), ofThisRule(mine), ofThisRule(theirs)]).toEqual([true, false, false, true]);
    expect([ofAKnownRule(mine), ofAKnownRule(theirs), ofAKnownRule({ rule: 'first-close-above-levels/v0.2' })]).toEqual([true, true, false]);
  });
});

describe('could not be judged, each by name, and never "nothing yet"', () => {
  const others = (over) => ({ splits: { held: false, by: 'ratio_check', reason: 'backfill', scan: { at: 'x', indicated: [], unknown: [], ...over } } }).splits;
  const without = (bars, i) => bars.filter((b) => b.date !== at(i));
  const STOCK = {
    'too little history': [{ bars: turnBars(S, { n: 50 }) }, 'insufficient_history', 'adapter'],
    'no bar tonight': [{ bars: without(turnBars(S), 0) }, 'missing_bar', 'adapter'],
    'a gap in the window': [{ bars: without(turnBars(S), 30) }, 'missing_bar', 'adapter'],
    'a large stored split': [{ splits: [exact(at(30), 4)] }, 'basis_discontinuity', 'adapter'],
    'a small stored split': [{ splits: [exact(at(30), 1.05)] }, 'split_in_window', 'splits'],
    'a split with no ratio': [{ nights: nightsTo(S, { [at(30)]: indicatedFor('CSCO') }) }, 'split_unverified', 'splits'],
    'no split answer': [{ nights: nightsTo(S, { [at(30)]: null }) }, 'splits_unknown', 'splits'],
  };
  const FUND = {
    'the fund not held': [{ fund: NO_FUND }, 'fund_not_held', { fund: 'XLK' }],
    'the fund\'s close of tonight missing': [{ fund: without(fundBars(S), 0) }, 'fund_missing_bar', { fund: 'XLK', expected: S, latest: at(1) }],
    'a fund\'s close inside the 20 sessions missing': [{ fund: without(fundBars(S), 7) }, 'fund_missing_bar', { fund: 'XLK', expected: at(7), latest: at(8), after: at(6) }],
    'the fund\'s close of 20 sessions ago missing': [{ fund: without(fundBars(S), 20) }, 'fund_missing_bar', { fund: 'XLK', expected: at(20), latest: at(21), after: at(19) }],
    'the fund too young': [{ fund: fundBars(S, { n: 20 }) }, 'fund_insufficient_history', { fund: 'XLK', required: 21, available: 20 }],
    'a large stored split of the fund': [{ fundSplits: [exact(at(9), 2)] }, 'fund_basis_discontinuity', expect.objectContaining({ fund: 'XLK', date: at(9) })],
    'a small stored split of the fund': [{ fundSplits: [exact(at(9), 1.05)] }, 'fund_split_in_window', { fund: 'XLK', exact: [{ date: at(9), ratio: 1.05 }], indicated: [], unknown: [] }],
    'a split of the fund with no ratio': [{ nights: nightsTo(S, { [at(9)]: indicatedFor('XLK') }) }, 'fund_split_unverified', { fund: 'XLK', exact: [], indicated: [{ date: at(9), by: 'file_row_unreadable' }], unknown: [] }],
    'no split answer for the fund alone': [{ nights: nightsTo(S, { [at(9)]: others({ unknown: ['XLK'] }) }) }, 'fund_splits_unknown', { fund: 'XLK', exact: [], indicated: [], unknown: [at(9)] }],
  };
  it.each(Object.entries(STOCK))('%s', (_, [world, why, whyBy]) => {
    const r = row(world);
    expect(said(r)).toEqual({ answer: 'not_judged', pattern: null, failed: null, why, whyBy });
    expect([r.failedChecks, r.levels, r.levelsWhy]).toEqual([[], null, 'not_judged']);
    // no number of the window may be read as one: each is null with the same reason
    expect(Object.entries(r.readings).filter(([n]) => n.startsWith('dv1/')).map(([, x]) => [x.value, x.why])).toEqual(Array(12).fill([null, why]));
  });
  it.each(Object.entries(FUND))('%s', (_, [world, why, whyDetail]) => {
    const r = row(world);
    expect(said(r)).toEqual({ answer: 'not_judged', pattern: null, failed: null, why, whyBy: 'evaluator' });
    expect(r.whyDetail).toEqual(whyDetail);
    expect([results(r), r.missing, r.failedChecks, r.levelsWhy]).toEqual([[true, true, 'unknown'], ['fundC', 'fundC_then', 'fundMove', 'ratioChange'], [], 'not_judged']);
    // the stock's own numbers are good and stay; the fund's are missing with the fund's reason
    expect([reading(r, 'close').value, reading(r, 'sma50').value, reading(r, 'move20').value]).toEqual([TURN.close, TURN.average, expect.closeTo(97.3 / 94 - 1, 14)]);
    for (const n of ['fund_close', 'fund_close_20ago', 'fund_move20', 'ratio_change20']) expect([reading(r, n).value, reading(r, n).why]).toEqual([null, why]);
  });
  it('a listed date in the stock\'s window; and, were a fund ever listed, in the fund\'s', () => {
    const hon = row({ symbol: 'HON', session: '2026-07-10', bars: turnBars('2026-07-10'), fund: fundBars('2026-07-10'), fundSymbol: 'XLI', nights: nightsTo('2026-07-10'), facts: factsOf('2026-07-10', { fund: 'XLI' }) });
    expect(said(hon)).toMatchObject({ answer: 'not_judged', why: 'not_trusted', whyBy: 'not_trusted' });
    listed.fund = 'XLK';
    try { expect([row().why, row().whyBy, row().whyDetail]).toEqual(['fund_not_trusted', 'evaluator', { fund: 'XLK', kind: 'unknown', from: S, to: S }]); } finally { listed.fund = null; }
  });
  it('a stock under its average with its fund missing is not judged either: which kind it is cannot be said', () => {
    expect(said(row({ bars: turnBars(S, { today: 94.9 }), fund: NO_FUND }))).toMatchObject({ answer: 'not_judged', failed: null, why: 'fund_not_held' });
  });
  it('the edges: 51 sessions are enough and 50 are not; a split on a window\'s oldest session restates nothing in it, one session later it does', () => {
    expect(row({ bars: turnBars(S, { n: 51 }) }).answer).toBe('setup');
    expect([row({ splits: [exact(at(50), 1.05)] }).answer, row({ splits: [exact(at(49), 1.05)] }).why]).toEqual(['setup', 'split_in_window']);
    expect([row({ fund: fundBars(S, { n: 21 }) }).answer, row({ fund: without(fundBars(S), 21) }).answer]).toEqual(['setup', 'setup']);
    expect([row({ fundSplits: [exact(at(20), 1.05)] }).answer, row({ fundSplits: [exact(at(19), 1.05)] }).why]).toEqual(['setup', 'fund_split_in_window']);
  });
  it('a split stored on a day with no session (Saturday 20 Jun) is in the window like any other, the stock\'s and the fund\'s', () => {
    expect([row({ splits: [exact('2026-06-20', 1.05)] }).why, row({ fundSplits: [exact('2026-06-20', 1.05)] }).why]).toEqual(['split_in_window', 'fund_split_in_window']);
  });
  it('the stock\'s own reason comes first when both cannot be read', () => {
    expect(row({ bars: without(turnBars(S), 30), fund: NO_FUND }).why).toBe('missing_bar');
    expect(row({ splits: [exact(at(30), 1.05)], fund: NO_FUND }).why).toBe('split_in_window');
  });
  it('a fund\'s window on other sessions than the stock\'s would be refused, never measured', () => {
    const windowOf = (bars) => ({ evidence: { ok: true, bars, asOf: S }, bars });
    const mine = windowOf(turnBars(S, { n: 51 })).evidence;
    const theirs = (bars) => ({ fund: 'XLK', bars, why: null, whyDetail: null });
    const good = fundBars(S, { n: 21 });
    expect(evaluateDv1Entry({ evidence: mine, fundWindow: theirs(good) }).verdict).toBe('valid');
    for (const bars of [fundBars(at(1), { n: 21 }), good.map((b, i) => (i === 20 ? { ...b, date: at(21) } : b)), good.map((b, i) => (i === 0 ? { ...b, date: at(1) } : b))]) {
      expect(evaluateDv1Entry({ evidence: mine, fundWindow: theirs(bars) })).toMatchObject({ verdict: 'unknown', reason: 'fund_sessions_differ', whyDetail: { fund: 'XLK' } });
    }
  });
});

describe('the row', () => {
  it('has the fields of every family\'s row, its own id and versions, and the readings under their fixed names with the dates of each', () => {
    const r = row();
    const tf1 = rowOf({ session: S, symbol: 'AAPL', history: historyFrom('AAPL', pullbackBars(S)), nights: nightsTo(S), computedAt: COMPUTED_AT, reconstruction: true });
    expect(Object.keys(r)).toEqual(Object.keys(tf1));
    expect([r.id, r.scan]).toEqual([`${S}_CSCO_dv1`, { version: 'setup-scan/v1', ruleSet: DV1.versions().ruleSet, levelsRule: AVERAGE_LEVELS_RULE, listVersion: tf1.scan.listVersion, notTrustedVersion: tf1.scan.notTrustedVersion }]);
    const day = { from: S, to: S };
    const span = { from: at(20), to: S };
    const then = { from: at(20), to: at(20) };
    expect(Object.fromEntries(Object.entries(r.readings).filter(([n]) => n.startsWith('dv1/')))).toEqual({
      'dv1/close': { value: 97.3, ...day }, 'dv1/close_prior': { value: 90.2, from: at(1), to: at(1) },
      'dv1/sma50': { value: 95.046, from: at(49), to: S }, 'dv1/sma50_prior': { value: 95.1, from: at(50), to: at(1) },
      'dv1/atr14': { value: 3.4, from: at(14), to: S }, 'dv1/high20_prior': { value: 104, from: at(20), to: at(1) },
      'dv1/close_20ago': { value: 94, ...then }, 'dv1/move20': { value: expect.closeTo(97.3 / 94 - 1, 14), ...span },
      'dv1/fund_close': { value: 50.1, ...day }, 'dv1/fund_close_20ago': { value: 50, ...then },
      'dv1/fund_move20': { value: expect.closeTo(0.002, 14), ...span }, 'dv1/ratio_change20': { value: r.entry.checks[2].lhs, ...span },
    });
    expect(Object.keys(r.readings).filter((n) => n.startsWith('facts/'))).toEqual(Object.keys(tf1.readings).filter((n) => n.startsWith('facts/')));
  });
  it('and its case is every family\'s case', () => {
    const kase = caseOf({ row: row(), prior: null });
    expect(kase).toMatchObject({ id: `${S}_CSCO_dv1`, pattern: DV1_PATTERN, levels: { rule: AVERAGE_LEVELS_RULE, target: 104 }, closeCheck: { passed: true, failed: [], tie: null }, stopBand: { side: 'inside' }, independence: { counts: true }, followed: null });
    expect(kase.checks).toEqual(row().entry.checks);
  });
  it('is plain stored data in every shape', () => {
    const shapes = [row(), row({ bars: turnBars(S, { high: null }) }), row({ fund: NO_FUND }), row({ fundSplits: [exact(at(9), 2)] }), row({ bars: [] }), row({ bars: keptBars(S) }), row({ splits: [exact(at(30), 1.05)] })];
    expect(new Set(shapes.map((r) => r.answer))).toEqual(new Set(Object.values(ANSWERS)));
    expect(shapes.flatMap((r) => notStorable(r))).toEqual([]);
  });
  it('twice is the same, byte for byte; nothing it was handed is changed; and nothing after the night is read, of the stock or its fund', () => {
    const [bars, fund] = [turnBars(S), fundBars(S)];
    const before = JSON.stringify([bars, fund]);
    const once = JSON.stringify(row({ bars, fund }));
    expect([JSON.stringify(row({ bars, fund })), JSON.stringify([bars, fund])]).toEqual([once, before]);
    const later = barsAfter(S, Array.from({ length: 12 }, () => [999, 1]));
    expect(JSON.stringify(row({ bars: [...later, ...bars], fund: [...later, ...fund], nights: nightsTo('2026-07-20') }))).toBe(once);
  });
  it('a night waits for its own 51 sessions: the 51st back only for its bars, and the 52nd for nothing', () => {
    const late = (i, doc) => { const nights = nightsTo(S); nights.set(at(i), doc); return nightsWaitedFor(S, nights, DV1.sessions); };
    const part = { status: 'partial', splits: { held: true } };
    const noSplits = { status: 'complete', splits: { held: false } };
    expect([late(50, part), late(51, part), late(49, noSplits), late(50, noSplits)]).toEqual([[at(50)], [], [at(49)], []]);
    expect(nightsWaitedFor(S, new Map(), DV1.sessions)).toHaveLength(51);
  });
});
