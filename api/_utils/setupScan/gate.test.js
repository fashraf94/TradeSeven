// api/_utils/setupScan/gate.test.js
//
// Beta task 5.2, session 1 — THE GATE AND THE ROW (rulings R-1, R-2, R-6 to R-8, R-10): every answer, every "could not be
// judged" reason on its own fixture, the ruled order, the levels, the copied facts, the readings, and that a night
// computed twice is one row.
//
// Importing row.js here unmocked, in Node, is the dependency-surface guard for the src/ module it reads the levels rule's name
// from (docs/BUILD_RULES.md §4).

import { describe, it, expect, vi } from 'vitest';
import { ADAPTER_REFUSALS, buildDailyEvidence } from '../setupEvaluator/dailyBarsAdapter.js';
import { evaluateTfEntry, REGIME_CHECKS } from '../setupEvaluator/tfSetupV1.js';
import { MIN_COMPLETED_BARS } from '../setupEvaluator/thresholds.js';
import { CORPORATE_ACTIONS_NOT_TRUSTED, NOT_TRUSTED_VERSION, notTrustedIn } from '../corporateActionsNotTrusted.js';
import { projectSetupRecord } from '../setupRead/projection.js';
import { setupLevelsOf } from '../../../src/components/Research/ChartRead/setupLevels.js';
import { GATE_REASONS, UPTREND_CHECKS } from './constants.js';
import { gateOf } from './gate.js';
import { rowOf } from './row.js';
import { evidenceFor } from './rows.js';
import {
  barsAfter, breakoutBars, COMPUTED_AT, factsOf, historyFrom, indicatedFor, keptBars, nightsTo, notStorable, PULLBACK, pullbackBars, sessionsAfter,
} from './__fixtures__/scanBars.js';

// Its longest rows take 2 to 3 seconds alone (the calendar is slow to ask), too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 15_000 });

const S = '2026-06-24';
const at = (i, s = S) => keptBars(s)[i].date;
const row = ({ symbol = 'AAPL', session = S, bars = pullbackBars(session), splits = [], nights = nightsTo(session), ...rest } = {}) => rowOf({
  session, symbol, history: historyFrom(symbol, bars, splits), nights, facts: factsOf(session), factsSource: 'stored', computedAt: COMPUTED_AT, reconstruction: true, ...rest,
});
const exact = (date, ratio) => ({ date, ratio, split: 'N/M' });
const answers = (r) => ({ answer: r.answer, pattern: r.pattern, failed: r.failed, why: r.why, whyBy: r.whyBy });

describe('the three answers', () => {
  it('a setup: the pattern, the patterns met, and nothing that belongs to the other two', () => {
    const r = row();
    expect(answers(r)).toEqual({ answer: 'setup', pattern: 'pullback_resume', failed: null, why: null, whyBy: null });
    expect([r.patternsSatisfied, r.failedChecks, r.missing, r.whyDetail]).toEqual([['pullback_resume'], [], [], null]);
  });
  it('nothing yet, the regime: the uptrend checks that failed, never the downtrend mirrors', () => {
    const down = row({ bars: keptBars(S, { closeAt: (i) => 70.13 + 0.31 * i }) });
    expect(answers(down)).toEqual({ answer: 'nothing_yet', pattern: null, failed: 'regime', why: null, whyBy: null });
    expect(down.failedChecks).toEqual([{ id: 'regime_stack', pattern: null }, { id: 'slow_rising', pattern: null }]);
    // a close under the 20-day average with the 50-day still rising: only the stack failed
    expect(row({ bars: keptBars(S, { patch: (b) => { Object.assign(b[0], { close: 96.11, open: 96.11, high: 97.6, low: 94.6 }); } }) }).failedChecks).toEqual([{ id: 'regime_stack', pattern: null }]);
    expect(UPTREND_CHECKS.every((id) => REGIME_CHECKS.includes(id))).toBe(true);
  });
  it('nothing yet, no setup: each failed pattern check with its pattern', () => {
    const r = row({ bars: keptBars(S) });
    expect(r.failed).toBe('no_setup');
    expect(r.failedChecks).toEqual([{ id: 'breakout_close', pattern: 'breakout' }, { id: 'breakout_volume', pattern: 'breakout' }, { id: 'pullback_touch', pattern: 'pullback_resume' }]);
  });
  it('nothing yet, extended: the pattern was met and the close is too far above; no pattern is claimed', () => {
    const r = row({ bars: pullbackBars(S, { range: 0.4 }) });
    expect([r.answer, r.failed, r.pattern, r.patternsSatisfied, r.failedChecks, r.levels, r.levelsWhy]).toEqual(['nothing_yet', 'extended', null, ['pullback_resume'], [{ id: 'extension', pattern: null }], null, 'not_a_setup']);
  });
});

describe('every "could not be judged" reason, on its own fixture', () => {
  // The adapter's refusals a kept history can cause, through the whole row.
  const REACHABLE = {
    missing_bar: { bars: pullbackBars(S).filter((b) => b.date !== at(20)) },
    insufficient_history: { bars: pullbackBars(S, { n: 54 }) },
    missing_fact: { bars: pullbackBars(S, { patch: (b) => { b[8].high = 0; } }) },
    basis_discontinuity: { splits: [exact(at(10), 2)] },
    unordered_bars: { bars: [...pullbackBars(S), { ...pullbackBars(S)[5], date: '2026-06-20' }] }, // a bar dated on a Saturday
  };
  it.each(Object.entries(REACHABLE))('the adapter refuses %s: the reason unchanged', (why, input) => {
    const r = row(input);
    expect(answers(r)).toEqual({ answer: 'not_judged', pattern: null, failed: null, why, whyBy: 'adapter' });
    expect(r.entry.refusal.reason).toBe(why);
    expect([r.failedChecks, r.patternsSatisfied, r.levels]).toEqual([[], [], null]);
  });
  it('no bar tonight is a gap that names the session, never yesterday\'s answer', () => {
    const r = row({ bars: pullbackBars(S).slice(1) });
    expect([r.answer, r.why, r.entry.refusal.expected, r.entry.refusal.detail.latest]).toEqual(['not_judged', 'missing_bar', S, at(1)]);
  });
  // The other four cannot come from a listed stock on a real session with this scan's clock; the gate passes them on all the same.
  const AT = { rows: [], minBars: MIN_COMPLETED_BARS };
  const UNREACHABLE = {
    unsupported_symbol_class: { ...AT, symbol: 'BTC', asOf: S, now: new Date('2026-06-25T10:00:00Z') },
    calendar_missing: { ...AT, asOf: '2028-01-03', now: new Date('2026-06-25T10:00:00Z') },
    asOf_not_a_session: { ...AT, asOf: '2026-07-04', now: new Date('2026-07-06T10:00:00Z') },
    asOf_in_future: { ...AT, asOf: '2026-06-26', now: new Date('2026-06-25T10:00:00Z') },
  };
  it.each(Object.entries(UNREACHABLE))('the adapter refuses %s: passed on unchanged', (why, input) => {
    const evidence = buildDailyEvidence(input);
    expect(gateOf({ symbol: input.symbol ?? 'AAPL', history: historyFrom('AAPL', []), evidence, entry: evaluateTfEntry(evidence), answers: new Map() })).toMatchObject({ answer: 'not_judged', why, whyBy: 'adapter' });
  });
  it('that is every refusal the adapter has', () => {
    expect([...Object.keys(REACHABLE), ...Object.keys(UNREACHABLE)].sort()).toEqual([...ADAPTER_REFUSALS].sort());
  });
  const GATED = {
    not_trusted: { input: { symbol: 'HON', session: '2026-07-15', splits: [exact('2026-06-29', 0.9535)] }, detail: { kind: 'spin_off', from: '2026-06-29', to: '2026-06-29' } },
    split_in_window: { input: { splits: [exact(at(10), 1.03)] }, detail: { exact: [{ date: at(10), ratio: 1.03 }], indicated: [], unknown: [] } },
    split_unverified: { input: { nights: nightsTo(S, { [at(10)]: indicatedFor('AAPL') }) }, detail: { exact: [], indicated: [{ date: at(10), by: 'file_row_unreadable' }], unknown: [] } },
    splits_unknown: { input: { nights: nightsTo(S, { [at(10)]: null }) }, detail: { exact: [], indicated: [], unknown: [at(10)] } },
  };
  it.each(Object.entries(GATED))('the gate says %s, with what it found, where the evaluator had given a setup', (why, { input, detail }) => {
    const r = row(input);
    expect(r.entry.verdict).toBe('valid');
    expect(answers(r)).toEqual({ answer: 'not_judged', pattern: null, failed: null, why, whyBy: why === 'not_trusted' ? 'not_trusted' : 'splits' });
    expect(r.whyDetail).toEqual(detail);
    expect([r.levels, r.levelsWhy, r.patternsSatisfied]).toEqual([null, 'not_judged', []]);
  });
  it('that is every reason of the gate', () => { expect(Object.keys(GATED).sort()).toEqual([...GATE_REASONS].sort()); });
  it('the evaluator could not say: missing_fact, with what was missing', () => {
    const r = row({ bars: breakoutBars(S, { patch: (b) => { b[0].volume = 0; } }) });
    expect(answers(r)).toEqual({ answer: 'not_judged', pattern: null, failed: null, why: 'missing_fact', whyBy: 'evaluator' });
    expect(r.missing).toEqual(['V']);
  });
  it('no split answers at all: unknown for every session but the oldest, never "no split"', () => {
    const r = row({ nights: null });
    expect([r.answer, r.why, r.whyDetail.unknown.length]).toEqual(['not_judged', 'splits_unknown', 54]);
  });
});

describe('the ruled order: the first that holds', () => {
  it('a gap reads as a gap even with a listed date and a split in the window', () => {
    expect(row({ symbol: 'HON', session: '2026-07-15', bars: pullbackBars('2026-07-15').filter((b) => b.date !== at(5, '2026-07-15')), splits: [exact('2026-06-29', 0.9535)] }).why).toBe('missing_bar');
  });
  it('a split above 10% keeps the adapter\'s own reason, for 54 nights and not the 55th', () => {
    const nights = [S, ...sessionsAfter(S, 54)];
    const bars = [...barsAfter(S, nights.slice(1).map((_, i) => [100.7 + 0.1 * i, 100.8 + 0.1 * i])), ...pullbackBars(S)];
    const whyOn = (session) => row({ session, bars, splits: [exact(S, 2)] }).why;
    expect(nights.map(whyOn).filter((w) => w === 'basis_discontinuity')).toHaveLength(54);
    expect(whyOn(nights[53])).toBe('basis_discontinuity');
    expect(row({ session: nights[54], bars, splits: [exact(S, 2)] }).answer).not.toBe('not_judged');
  });
  it('a listed date comes before a split', () => {
    expect(row({ symbol: 'HON', session: '2026-07-15', splits: [exact('2026-06-29', 0.9535)], nights: nightsTo('2026-07-15', { '2026-07-10': null }) }).why).toBe('not_trusted');
  });
  it('an exact split before a flagged one before an unknown one, all named', () => {
    const r = row({ splits: [exact(at(30), 1.03)], nights: nightsTo(S, { [at(10)]: indicatedFor('AAPL'), [at(5)]: null }) });
    expect([r.why, r.whyDetail.exact.length, r.whyDetail.indicated.length, r.whyDetail.unknown]).toEqual(['split_in_window', 1, 1, [at(5)]]);
    expect(row({ nights: nightsTo(S, { [at(10)]: indicatedFor('AAPL'), [at(5)]: null }) }).why).toBe('split_unverified');
  });
  it('the switched-off check: one flagged date hides a 1-for-10 split from the adapter, and the gate still stops it', () => {
    const r = row({ splits: [exact(at(7), 0.1)], nights: nightsTo(S, { [at(10)]: indicatedFor('AAPL') }) });
    expect(r.entry.refusal).toBeUndefined();
    expect(r.entry.evidence.adjustment.metadata).toBe('absent');
    expect(r.why).toBe('split_in_window');
  });
  it.each([['tonight', 0, 'split_in_window'], ['the window\'s second-oldest session', 53, 'split_in_window'], ['its oldest: nothing inside is restated', 54, null]])('a split dated %s', (_n, i, why) => {
    expect(row({ splits: [exact(at(i), 1.03)] }).why).toBe(why);
    expect(row({ nights: nightsTo(S, { [at(i)]: null }) }).why).toBe(why === null ? null : 'splits_unknown');
  });
  it('an exact split stored on a day with no session, inside the window: still a split, by its own date', () => {
    const r = row({ splits: [exact('2026-06-13', 2)] }); // a Saturday
    expect([r.answer, r.why, r.whyDetail.exact]).toEqual(['not_judged', 'split_in_window', [{ date: '2026-06-13', ratio: 2 }]]);
    const day = Date.parse(`${at(54)}T12:00:00Z`);
    expect(row({ splits: [exact(new Date(day - 86_400_000).toISOString().slice(0, 10), 2)] }).why).toBe(null); // before the window
  });
  it('a split after the night is not known to it', () => {
    const [next] = sessionsAfter(S, 1);
    expect(row({ splits: [exact(next, 2)], bars: [...barsAfter(S, [[50, 51]]), ...pullbackBars(S)], nights: nightsTo(next) })).toEqual(row());
  });
});

describe('the "not trusted" list (R-2)', () => {
  it('the six entries, each a span, and its version', () => {
    expect(NOT_TRUSTED_VERSION).toBe('not-trusted/1');
    expect(CORPORATE_ACTIONS_NOT_TRUSTED.map((e) => [e.symbol, e.from, e.to, e.ratio])).toEqual([
      ['CBSH', '2026-12-01', '2026-12-01', null], ['CMCSA', '2026-01-05', '2026-01-05', '1067/1000'], ['HON', '2026-06-29', '2026-06-29', '1907/2000'],
      ['SPGI', '2026-07-01', '2026-07-01', '1057/1000'], ['ENHA', '2026-10-26', '2026-10-29', '1/10'], ['MSGK', '2026-10-26', '2026-10-27', '1328/1000'],
    ]);
    expect(Object.isFrozen(CORPORATE_ACTIONS_NOT_TRUSTED) && CORPORATE_ACTIONS_NOT_TRUSTED.every(Object.isFrozen)).toBe(true);
  });
  it('touching is inclusive at both ends, and only for that stock', () => {
    const touches = (from, to, s = 'ENHA') => notTrustedIn(s, from, to)?.symbol ?? null;
    expect([touches('2026-08-03', '2026-10-23'), touches('2026-08-03', '2026-10-26'), touches('2026-10-27', '2026-10-28'), touches('2026-10-29', '2026-12-18'), touches('2026-10-30', '2026-12-18')]).toEqual([null, 'ENHA', 'ENHA', 'ENHA', null]);
    expect(touches('2026-01-02', '2026-12-18', 'AAPL')).toBe(null);
  });
  it('a listed date on the night itself stops the row that night (HON, 29 Jun)', () => {
    expect(row({ symbol: 'HON', session: '2026-06-29' }).why).toBe('not_trusted');
    expect(row({ symbol: 'HON', session: '2026-06-26' }).answer).toBe('setup');
  });
  it('ENHA: a window that holds only the vendor\'s date is still stopped (the span, not one day)', () => {
    // 29 Oct is the window's oldest session: 26 Oct is out of it
    const session = sessionsAfter('2026-10-29', 54).at(-1);
    expect(session.startsWith('2027-01')).toBe(true);
    const r = row({ symbol: 'ENHA', session, splits: [exact('2026-10-29', 0.1)] });
    expect([r.why, r.whyDetail.from, r.whyDetail.to]).toEqual(['not_trusted', '2026-10-26', '2026-10-29']);
    expect(row({ symbol: 'ENHA', session: sessionsAfter(session, 1)[0], splits: [exact('2026-10-29', 0.1)] }).answer).toBe('setup');
  });
});

describe('the levels (R-6): setupLevels.js\'s own, imported', () => {
  it('the pullback by hand', () => {
    const { levels, levelsWhy } = row();
    expect(levelsWhy).toBe(null);
    expect(levels).toMatchObject({ rule: 'pullback-resume-levels/v0.1', close: PULLBACK.close, low: PULLBACK.low, atr: PULLBACK.atr, target: PULLBACK.target });
    expect(levels.stop).toBeCloseTo(PULLBACK.stop, 9);
    expect(levels.ratio).toBeCloseTo(8.0 / 3.6541, 9);
  });
  it('are the Chart view\'s own number for number, through its own projection', () => {
    const r = row();
    const read = projectSetupRecord({ schemaVersion: 1, key: { session: S, symbol: 'AAPL', ruleSet: r.entry.ruleSet }, status: 'ok', entry: r.entry }, { session: S, symbol: 'AAPL', behind: false });
    expect(r.levels).toEqual(setupLevelsOf(read));
  });
  it('a breakout alone: a setup with no levels, said plainly', () => {
    const r = row({ bars: breakoutBars(S) });
    expect([r.answer, r.pattern, r.levels, r.levelsWhy]).toEqual(['setup', 'breakout', null, 'no_levels_rule_for_breakout']);
  });
  it('both patterns: the pattern reads breakout, and the pullback\'s levels are there with no target left', () => {
    const r = row({ bars: breakoutBars(S, { patch: (b) => { b[2].low = 97.51; } }) });
    expect([r.pattern, r.patternsSatisfied, r.levelsWhy, r.levels.target, r.levels.reward, r.levels.ratio]).toEqual(['breakout', ['breakout', 'pullback_resume'], null, null, null, null]);
    expect(r.levels.stop).toBeGreaterThan(0);
  });
  it('a pullback whose stop would be at or under zero: a setup with no levels', () => {
    // a penny stock whose range is far larger than its low: L3 − ATR ÷ 4 is under zero
    const bars = pullbackBars(S, { patch: (b) => { for (const x of b) { x.open = x.close; x.low = x.close - 0.01; } b[2].low = 0.2; for (let i = 3; i < 13; i += 1) { b[i].low = 60; } } });
    const r = row({ bars });
    expect([r.answer, r.patternsSatisfied, r.levels, r.levelsWhy]).toEqual(['setup', ['pullback_resume'], null, 'no_levels']);
  });
});

describe('the copied facts (R-8) and the readings', () => {
  it('stored facts: copied whole, with the id of their document', () => {
    const r = row();
    const f = factsOf(S);
    expect(r.facts).toEqual({ source: 'stored', storedAs: { collection: 'dailyRiskFacts', id: `${S}_AAPL` }, swingRank: f.swingRank, liquidityTier: f.liquidityTier, sectorFund: f.sectorFund, notTrusted: [] });
  });
  it('computed facts say so and name no document; none held is said; a source must be named', () => {
    expect(row({ factsSource: 'computed' }).facts).toMatchObject({ source: 'computed', storedAs: null });
    const none = row({ facts: null, factsSource: null });
    expect(none.facts).toMatchObject({ source: null, storedAs: null, swingRank: { ok: false, reason: 'facts_not_held' } });
    expect(none.readings['facts/swing_rank']).toMatchObject({ value: null, why: 'facts_not_held' });
    expect(() => row({ factsSource: null })).toThrow('handed in with their source');
    expect(() => row({ factsSource: 'other' })).toThrow('handed in with their source');
    expect(row({ facts: null, factsSource: 'stored' }).facts).toMatchObject({ source: null, storedAs: null }); // nothing held names no document
  });
  it('a stored fact resting on a listed date is named, and its readings are withheld', () => {
    const session = '2026-07-15';
    const r = row({ symbol: 'HON', session, splits: [exact('2026-06-29', 0.9535)], facts: factsOf(session, { fund: 'XLI', from: '2026-06-23' }) });
    expect(r.facts.notTrusted).toEqual(['swingRank', 'liquidityTier']);
    expect(r.facts.swingRank.value).toBe(61.3); // the copy is what 5.1 froze
    expect(r.readings['facts/swing_rank']).toEqual({ value: null, from: '2026-06-23', to: session, why: 'not_trusted' });
    expect(r.readings['facts/sector_fund_move'].value).toBe(0.0063763);
    // the same facts once their own window has left the date
    expect(row({ symbol: 'HON', session, facts: factsOf(session, { fund: 'XLI', from: '2026-06-30' }) }).facts.notTrusted).toEqual([]);
  });
  it('a fact 5.1 restated across a split says so on its reading; the evaluator\'s numbers there are withheld', () => {
    const facts = factsOf(S);
    facts.swingRank.restated = [{ date: at(5), ratio: 1.03, split: '103/100', source: 's' }];
    const r = row({ splits: [exact(at(5), 1.03)], facts });
    expect(r.readings['facts/swing_rank']).toEqual({ value: 61.3, from: '2026-06-01', to: S, restated: [{ date: at(5), ratio: 1.03 }] });
    expect(r.readings['facts/liquidity_tier']).not.toHaveProperty('restated');
    expect(r.readings['tf1/sma20']).toMatchObject({ value: null, why: 'split_in_window' });
  });
  it('a fact across a split of the stock\'s that 5.1 did not restate is withheld (a split dated on a Saturday); the fund\'s is not the stock\'s', () => {
    const r = row({ splits: [exact('2026-06-13', 2)] });
    for (const name of ['swing14', 'swing_rank', 'dollar_volume20', 'liquidity_tier']) expect(r.readings[`facts/${name}`], name).toMatchObject({ value: null, why: 'split_in_window' });
    expect(r.readings['facts/sector_fund_move'].value).not.toBe(null);
    const fundHistory = historyFrom('XLK', keptBars(S), [exact('2026-06-13', 2)]);
    const f = row({ fundHistory });
    expect(f.readings['facts/sector_fund_move']).toMatchObject({ value: null, why: 'split_in_window' });
    expect([f.readings['facts/swing_rank'].value, f.answer]).toEqual([61.3, 'setup']);
    expect(() => row({ fundHistory: historyFrom('XLF', []) })).toThrow('another fund');
    expect(row({ splits: [exact('2026-05-30', 2)] }).readings['facts/swing_rank'].value).toBe(61.3); // before the fact's window
    const facts = factsOf(S); // one split restated, the other not: still withheld
    facts.swingRank.restated = [{ date: at(5), ratio: 1.03, split: '103/100', source: 's' }];
    expect(row({ facts, splits: [exact(at(5), 1.03), exact('2026-06-13', 2)] }).readings['facts/swing_rank']).toMatchObject({ value: null, why: 'split_in_window' });
  });
  it('a fact 5.1 could not give keeps 5.1\'s own reason, and is never called "not trusted"', () => {
    const window = { from: '2026-06-23', to: '2026-07-01', sessions: 6, required: 15 };
    const facts = { ...factsOf('2026-07-01', { from: '2026-06-23' }), swingRank: { ok: false, reason: 'gap_in_window', window } };
    const r = row({ symbol: 'HON', session: '2026-07-01', facts });
    expect(r.readings['facts/swing_rank']).toEqual({ value: null, from: '2026-06-23', to: '2026-07-01', why: 'gap_in_window' });
    expect(r.facts.notTrusted).toEqual(['liquidityTier']);
  });
  it('the whole stored document handed in for its facts is refused, not read as "no facts held"', () => {
    expect(() => row({ facts: { session: S, symbol: 'AAPL', facts: factsOf(S) } })).toThrow('not as the document that holds them');
    expect(() => row({ facts: { ...factsOf(S), liquidityTier: undefined } })).toThrow('by name');
  });
  it('another night\'s facts are refused: a row reads nothing after its night, and names the document it copied', () => {
    expect(() => row({ facts: factsOf(sessionsAfter(S, 2)[1]) })).toThrow(`AAPL's swingRank is ${sessionsAfter(S, 2)[1]}'s, not ${S}'s`);
    expect(() => row({ facts: { ...factsOf(S), sectorFund: factsOf(at(1)).sectorFund } })).toThrow('sectorFund');
  });
  it('the names, their numbers by hand and the dates each was computed on', () => {
    const { readings } = row();
    expect(Object.keys(readings)).toEqual([
      'tf1/close', 'tf1/sma20', 'tf1/sma50', 'tf1/sma50_5ago', 'tf1/high20_prior', 'tf1/low20_prior', 'tf1/atr14', 'tf1/volume', 'tf1/volume_avg20_prior', 'tf1/low3_min', 'tf1/extension_guard', 'tf1/volume_floor',
      'facts/swing14', 'facts/swing_rank', 'facts/dollar_volume20', 'facts/liquidity_tier', 'facts/sector_fund_move',
    ]);
    const span = (a, b) => ({ from: at(b), to: at(a) });
    expect(readings['tf1/close']).toEqual({ value: 100.4, from: S, to: S });
    expect(readings['tf1/sma20']).toEqual({ value: 97.55, ...span(0, 19) });
    expect(readings['tf1/sma50']).toEqual({ value: 93.05, ...span(0, 49) });
    expect(readings['tf1/sma50_5ago']).toEqual({ value: 91.55, ...span(5, 54) });
    expect(readings['tf1/high20_prior']).toEqual({ value: 108.4, ...span(1, 20) });
    expect(readings['tf1/low20_prior']).toEqual({ value: 92.9, ...span(1, 20) });
    expect(readings['tf1/atr14']).toEqual({ value: 3.0564, ...span(0, 14) });
    expect(readings['tf1/volume']).toEqual({ value: 1_000_000, from: S, to: S });
    expect(readings['tf1/volume_avg20_prior']).toEqual({ value: 1_000_000, ...span(1, 20) });
    expect(readings['tf1/low3_min']).toEqual({ value: 97.51, ...span(0, 2) });
    expect(readings['tf1/extension_guard']).toEqual({ value: 103.6628, ...span(0, 19) });
    expect(readings['tf1/volume_floor']).toEqual({ value: 1_500_000, ...span(1, 20) });
    expect(readings['facts/swing14'].value).toBe(0.0304);
    expect(readings['facts/dollar_volume20'].value).toBe(912_345_678.9);
    expect(readings['facts/liquidity_tier'].value).toBe('deep');
  });
  it('a reading across a split is withheld, though the evaluator\'s record keeps the number', () => {
    const r = row({ splits: [exact(at(10), 1.03)] });
    expect(r.entry.factsUsed.SMA_fast.value).toBe(97.55);
    const numbersOf = (x) => Object.entries(x.readings).filter(([n]) => n.startsWith('tf1/')).map(([, v]) => [v.value, v.why]);
    expect(numbersOf(r)).toEqual(Array(12).fill([null, 'split_in_window']));
    expect(numbersOf(row({ symbol: 'HON', session: '2026-07-15' }))).toEqual(Array(12).fill([null, 'not_trusted']));
    expect(numbersOf(row({ bars: pullbackBars(S).slice(0, 30) })).every(([v, why]) => v === null && why === 'insufficient_history')).toBe(true);
  });
  it('one fact missing leaves the others: a null volume takes its own readings and no more', () => {
    const { readings } = row({ bars: breakoutBars(S, { patch: (b) => { b[0].volume = 0; } }) });
    expect(readings['tf1/volume']).toEqual({ value: null, from: S, to: S, why: 'missing_fact' });
    expect(readings['tf1/close'].value).toBe(102);
  });
});

describe('the evaluator\'s record says where tonight\'s bar came from', () => {
  it('tonight\'s own source and fetch time, not the oldest bar\'s; none when there is no bar tonight', () => {
    const own = row({ bars: pullbackBars(S, { patch: (b) => { Object.assign(b[0], { source: 'tonight', fetchedAt: '2026-06-25T00:10:00.000Z' }); } }) }).entry;
    expect([own.source, own.sourceMeta.fetchedAt]).toEqual(['tonight', '2026-06-25T00:10:00.000Z']);
    const none = row({ bars: pullbackBars(S).slice(1) }).entry;
    expect([none.source, none.sourceMeta.fetchedAt]).toEqual([null, null]);
  });
});

describe('an answer this scan does not know', () => {
  it('a verdict or a reason the evaluator does not give today is refused, never written as one of the three', () => {
    const { evidence, entry, answers: given } = evidenceFor({ symbol: 'AAPL', session: S, history: historyFrom('AAPL', pullbackBars(S)), nights: nightsTo(S) });
    const gate = (patch) => gateOf({ symbol: 'AAPL', history: historyFrom('AAPL', []), evidence, entry: { ...entry, ...patch }, answers: given });
    expect(gate({}).answer).toBe('setup');
    expect(() => gate({ verdict: 'maybe' })).toThrow('a verdict this scan does not know');
    expect(() => gate({ verdict: 'invalid', reason: 'new' })).toThrow('a reason this scan does not know');
  });
});

describe('the row', () => {
  it('its fields, its versions, its reserved nulls', () => {
    const r = row();
    expect(Object.keys(r)).toEqual([
      'schemaVersion', 'id', 'session', 'symbol', 'sectorId', 'sectorFund', 'scan', 'answer', 'pattern', 'patternsSatisfied', 'failed', 'failedChecks', 'why', 'whyBy', 'whyDetail', 'missing',
      'entry', 'levels', 'levelsWhy', 'facts', 'readings', 'reserved', 'computedAt', 'reconstruction',
    ].sort((a, b) => Object.keys(r).indexOf(a) - Object.keys(r).indexOf(b)));
    expect([r.schemaVersion, r.id, r.sectorId, r.sectorFund, r.computedAt, r.reconstruction]).toEqual([1, `${S}_AAPL_tf1`, 'XLK', 'XLK', COMPUTED_AT, true]);
    expect(r.scan).toEqual({
      version: 'setup-scan/v1', ruleSet: r.entry.ruleSet, levelsRule: 'pullback-resume-levels/v0.1', listVersion: 'b30e8feb106b', notTrustedVersion: 'not-trusted/1',
    });
    expect(r.reserved).toEqual({ marketStamp: null, sectorStamp: null, reportInHold: null, reportInHoldWhy: 'unknown_for_past_nights' });
    expect(row({ reconstruction: false }).reserved.reportInHoldWhy).toBe('not_read_and_lost_for_good');
    expect(JSON.stringify(r)).not.toMatch(/"(?:score|buy|rank(?:ing)?|recommend\w*|rating)"/i);
  });
  it('every shape of row is plain stored data: no undefined, no nested array, nothing but JSON', () => {
    const shapes = [row(), row({ bars: breakoutBars(S) }), row({ bars: keptBars(S) }), row({ bars: [] }), row({ nights: null }), row({ facts: null, factsSource: null }), row({ splits: [exact(at(10), 2)] })];
    for (const r of shapes) expect(notStorable(r)).toEqual([]);
  });
  it('computed twice, byte for byte the same; and nothing it was handed is changed', () => {
    const input = { bars: pullbackBars(S), splits: [], nights: nightsTo(S) };
    const before = JSON.stringify([input.bars, [...input.nights]]);
    expect(JSON.stringify(row(input))).toBe(JSON.stringify(row(input)));
    expect(JSON.stringify([input.bars, [...input.nights]])).toBe(before);
  });
  it('the raw basis (FD-P3-2): the vendor\'s adjusted close, whatever it says, changes nothing on the row', () => {
    const plain = row();
    for (const f of [(b) => b.close * 0.5, (b, i) => b.close * (1 - 0.004 * i), () => null, () => 0]) {
      expect(JSON.stringify(row({ bars: pullbackBars(S).map((b, i) => ({ ...b, adjustedClose: f(b, i) })) }))).toBe(JSON.stringify(plain));
    }
  });
  it('no look-ahead: everything after the night rewritten, the row is the same', () => {
    const later = (list, over) => ({ bars: [...barsAfter(S, list), ...pullbackBars(S)], nights: nightsTo('2026-07-10', over) });
    const plain = JSON.stringify(row(later([[101, 102], [102, 103]], {})));
    const wild = row({ ...later([[9999, 1], null, [3, 88888]], { [sessionsAfter(S, 1)[0]]: indicatedFor('AAPL'), [sessionsAfter(S, 2)[1]]: null }), splits: [exact(sessionsAfter(S, 2)[1], 50)] });
    expect(JSON.stringify(wild)).toBe(plain);
  });
  it('a fund, an unlisted name or a caller that says no time gets no row', () => {
    expect(() => row({ symbol: 'XLK' })).toThrow('not a stock of the list');
    expect(() => row({ symbol: 'GEFB' })).toThrow('not a stock of the list');
    expect(() => row({ computedAt: undefined })).toThrow('the caller\'s to say');
    expect(() => row({ reconstruction: undefined })).toThrow('the caller\'s to say');
  });
  it('the three share classes are read under their dashed symbols (R-3)', () => {
    for (const symbol of ['GEF-B', 'MKC-V', 'HEI-A']) expect(row({ symbol }).id).toBe(`${S}_${symbol}_tf1`);
  });
});
