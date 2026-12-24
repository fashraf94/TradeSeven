// scripts/experiments/trade-sizing-count/count.test.js
//
// Beta task 6.2, session 2, THE OFFLINE COUNT'S ROWS, over made-up prices (__fixtures__/world.mjs: real symbols and
// sessions, invented bars). The scan and the sizing rule are not tested again here (each has its own rows). What is held
// is the count's own work:
//   by hand          every made-up setup with its six answers, and each figure of the tally
//   nothing later    bars dated after a signal night change nothing found on or before it
//   the scan's own   each setup is the scan's case; the plan is asked for no outcome and handed no fact
//   a sum            any sharing-out of the stocks gives the same tally
//   the saved file   read through the measurement's loader; the run's two files
//   the folder       one door, and no outcome named

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../../../api/_utils/filmRoom/__fixtures__/jsSource.js';
import {
  COMPUTED_AT, COST_CASES, COST_CASE_NAMES, COUNT_VERSION, FALL_BARS, FAMILY_NAMES, LAST_NIGHT, OPTIONS,
  addSetup, answersOf, blankTally, eachSetup, emptyBookOn, lineOf, mergeTallies, plannedNightsOf, pricesOf, readingOf, sorted, tallyOf,
} from './count.mjs';
import { plannedOfFile, scopeOf, sourceOf, tallyOfShard } from './file.mjs';
import { reportOf, tableOf } from './render.mjs';
import { argsOf, main } from './run.mjs';
import { FAMILIES, MANDATE_FRICTION_TIERS, dollarVolumeOf, historyOf, rankSwings, sectorFundOf, sizeTradeOf, symbolFactsOf, windowOf } from './source.mjs';
import { FUNDS, LAST, SESSIONS, SYMBOLS, at, barsOf, historiesOf, lineBars, nightsOf, savedFileOf } from './__fixtures__/world.mjs';

// The scan asks the calendar for thousands of rows, and the run starts real processes: far over the default 5 seconds.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NIGHTS = nightsOf();
const HISTORIES = historiesOf();
const familyOf = (name) => FAMILIES.find((f) => f.family === name);
const plannedOf = (family, nights = NIGHTS) => plannedNightsOf({ family, sessions: SESSIONS, nights });
/** Every setup the count finds for `stocks`, family by family, in the order found. */
function foundIn({ stocks = SYMBOLS, histories = HISTORIES, nights = NIGHTS } = {}) {
  return Object.fromEntries(FAMILIES.map((family) => {
    const list = [];
    eachSetup({ family, stocks, histories, nights, planned: plannedOf(family, nights), each: (found) => list.push(found) });
    return [family.family, list];
  }));
}

/** One answer in a line: its size and what held it, or its reasons in the rule's order. */
const said = (answer) => (answer.size ? `sized ${answer.size.shares} by ${answer.binding}` : `${answer.money.answer}: ${answer.money.reasons.map(lineOf).join(' | ')}`);
/** One setup in a row: the stock, the session's number, whether it is an independent case, then the six answers. */
const rowOf = ({ kase, answers }) => [kase.symbol, SESSIONS.indexOf(kase.signalSession), kase.independence.counts, ...COST_CASE_NAMES.flatMap((name) => OPTIONS.map((option) => said(answers[name][option])))];

let FOUND;
let TALLY;
beforeAll(() => {
  FOUND = foundIn();
  // each stock counted in a pass of its own, and the eight tallies added
  TALLY = SYMBOLS.map((symbol) => tallyOf({ stocks: [symbol], histories: HISTORIES, nights: NIGHTS, sessions: SESSIONS })).reduce(mergeTallies, blankTally());
});

describe('the made-up prices, counted by hand', () => {
  it('the calendar is the real one: 145 sessions from 2 Jan to 31 Jul 2026', () => {
    expect([SESSIONS.length, at(0), at(57), at(60), at(100), SESSIONS.at(-1)]).toEqual([145, '2026-01-02', '2026-03-26', '2026-03-31', '2026-05-28', LAST]);
    // every family the scan registers, in its own order: the Contrarian's is the third (on main since 24 Dec 2026)
    expect(FAMILY_NAMES).toEqual(['tf1', 'dv1', 'ct1']);
    expect(FAMILIES.map((f) => f.family)).toEqual(FAMILY_NAMES);
    expect(OPTIONS).toEqual(['low', 'standard']);
    expect(COST_CASE_NAMES).toEqual(['cost_unknown', 'no_cost', 'widest_cost']);
  });

  it('every setup the Trend Follower\'s plan keeps, each with its six answers', () => {
    const unknown = 'follow_only: cost_unknown';
    const each = (line) => [line, line, line, line];
    expect(FOUND.tf1.map(rowOf)).toEqual([
      // the scan has its 55 bars on session 57; the worst fall wants 61 and the calendar has 58
      ['JPM', 57, true, `${unknown} | fall_unknown: too_few_sessions`, `${unknown} | fall_unknown: too_few_sessions`, ...each('follow_only: fall_unknown: too_few_sessions')],
      // 5 Jan 2026 is on the "not trusted" list for this stock: outside the scan's 55 bars, inside the fall's 61
      ['CMCSA', 60, true, `${unknown} | fall_window_not_trusted: said_not_trusted`, `${unknown} | fall_window_not_trusted: said_not_trusted`, ...each('follow_only: fall_window_not_trusted: said_not_trusted')],
      // the deep touch is in reach on three nights: one independent case, and the stop over 8% from the price paid on each
      ['KO', 98, true, unknown, unknown, ...each('follow_only: stop_too_far: on price_paid')],
      ['KO', 99, false, unknown, unknown, ...each('follow_only: stop_too_far: on price_paid')],
      ['AAPL', 100, true, unknown, unknown, 'sized 38.232876 by budget', 'sized 76.465752 by budget', 'sized 36.531611 by budget', 'sized 73.063223 by budget'],
      // 40 shares a day: one part in 1,000 of $3,902 is $3.90, the same for either option
      ['MSFT', 100, true, unknown, unknown, 'sized 0.038864 by daily_volume', 'sized 0.038864 by daily_volume', 'sized 0.038786 by daily_volume', 'sized 0.038786 by daily_volume'],
      ['KO', 100, false, unknown, unknown, ...each('follow_only: stop_too_far: on price_paid')],
      // its earlier touch (session 80, not judged: 51 bars) left a worse fall in the 61 bars: 1 less 91.51 ÷ 93.50 = 2.13%
      ['NVDA', 100, true, unknown, unknown, 'sized 37.676041 by budget', 'sized 75.352082 by budget', 'sized 36.021896 by budget', 'sized 72.043792 by budget'],
      // after its turn the flat line touches its average with a target 1.50 away and a stop 2.25 away: the scan keeps the
      // case and its close check fails, which the money answer says first
      ...[115, 116, 117, 118, 119].map((k) => ['CSCO', k, false, `follow_only: target_nearer_than_stop: on signal_close | cost_unknown`, `follow_only: target_nearer_than_stop: on signal_close | cost_unknown`, ...each('follow_only: target_nearer_than_stop: on signal_close')]),
    ]);
  });

  it('and the one the Diversifier\'s plan keeps', () => {
    expect(FOUND.dv1.map(rowOf)).toEqual([
      ['CSCO', 100, true, 'follow_only: cost_unknown', 'follow_only: cost_unknown', 'sized 30.62668 by budget', 'sized 61.25336 by budget', 'sized 29.558674 by budget', 'sized 59.117349 by budget'],
    ]);
    expect(FOUND.dv1[0].kase).toMatchObject({ pattern: 'first_close_above_average', levels: { close: 97.3, stop: 91.646, target: 104 }, closeCheck: { passed: true }, stopBand: { side: 'inside' } });
  });

  it('and the one the Contrarian\'s plan keeps: the dip under the 20-session floor and the close back above it, sized by hand', () => {
    expect(FOUND.ct1.map(rowOf)).toEqual([
      ['INTC', 100, true, 'follow_only: cost_unknown', 'follow_only: cost_unknown', 'sized 36.183213 by budget', 'sized 72.366427 by budget', 'sized 34.663234 by budget', 'sized 69.326469 by budget'],
    ]);
    const { kase, answers } = FOUND.ct1[0];
    // the levels, as the made-up prices' header works them: the stop is the low less a quarter of the range, the target the
    // 20-session average of closes
    expect(kase).toMatchObject({ id: '2026-05-28_INTC_ct1', pattern: 'failed_breakdown_reclaim', closeCheck: { passed: true, failed: [] }, stopBand: { side: 'inside' } });
    expect(kase.levels).toMatchObject({ rule: 'failed-breakdown-levels/v0.1', close: 99.4, low: 97, atr: 3.0643, average: 105.1, stop: 96.233925, risk: 3.166075, target: 105.1, reward: 5.7, targetWhy: null });
    // no cost:     price paid 99.40;   loss = 3.166075 + 3.0643 + 99.40 × 3%               = 9.212375
    // widest cost: price paid 99.5988; loss = 3.364875 + 3.0643 + 99.5988 × 3% + 0.1991976 = 9.6163366
    const microShares = (thirds, lossInTenMillionths) => (BigInt(thirds) * 10_000_000n * 1_000_000n) / (3n * BigInt(lossInTenMillionths));
    expect([microShares(1000, 92_123_750), microShares(2000, 92_123_750), microShares(1000, 96_163_366), microShares(2000, 96_163_366)]).toEqual([36_183_213n, 72_366_427n, 34_663_234n, 69_326_469n]);
    expect(COST_CASE_NAMES.slice(1).flatMap((name) => OPTIONS.map((option) => answers[name][option].size.microShares))).toEqual([36_183_213, 72_366_427, 34_663_234, 69_326_469]);
    expect([answers.no_cost.standard.entry.price, answers.widest_cost.standard.entry.price]).toEqual([99.4, 99.5988]);
    // the worst fall of its 61 bars is the dip's own: the close of 100.00 the night before to the low of 97.00
    expect(answers.no_cost.standard.perShare.fall).toMatchObject({ basis: 'close_to_low', date: '2026-05-28', sessions: 60 });
    expect(answers.no_cost.standard.perShare.fall.value).toBeCloseTo(0.03, 12);
    // the money answer's own check, on the price paid at the widest cost: 3.38% under it, and the target further than the stop
    expect(answers.widest_cost.standard).toMatchObject({ stop: { price: 96.233925, basis: 'price_paid', side: 'inside' }, target: { price: 105.1, check: 'passed', reward: 5.5012, risk: 3.364875 } });
    // and the falling line it sits on is no setup of the other two families
    expect([...FOUND.tf1, ...FOUND.dv1].some((f) => f.kase.symbol === 'INTC')).toBe(false);
  });

  it('the pullback\'s sizes, by hand: the option\'s share of $100,000 over the planned loss of one share, rounded down to six decimals', () => {
    // budget: two thirds of 1% of $100,000 = 2,000/3 dollars; the low option half of it
    // no cost:     price paid 100.40;   loss = 3.6541 + 3.0564 + 100.40 × 2%               = 8.7185
    // widest cost: price paid 100.6008; loss = 3.8549 + 3.0564 + 100.6008 × 2% + 0.2012016 = 9.1245176
    const microShares = (thirds, lossInTenMillionths) => (BigInt(thirds) * 10_000_000n * 1_000_000n) / (3n * BigInt(lossInTenMillionths));
    expect([microShares(1000, 87_185_000), microShares(2000, 87_185_000), microShares(1000, 91_245_176), microShares(2000, 91_245_176)]).toEqual([38_232_876n, 76_465_752n, 36_531_611n, 73_063_223n]);
    const aapl = FOUND.tf1.find((f) => f.kase.symbol === 'AAPL');
    expect(aapl.kase.levels).toMatchObject({ close: 100.4, stop: 96.7459, target: 108.4, atr: 3.0564 });
    expect(COST_CASE_NAMES.slice(1).flatMap((name) => OPTIONS.map((option) => aapl.answers[name][option].size.microShares))).toEqual([38_232_876, 76_465_752, 36_531_611, 73_063_223]);
    expect(aapl.answers.widest_cost.standard.entry.price).toBe(100.6008);
    expect(aapl.answers.no_cost.standard.entry.price).toBe(100.4);
  });

  it('each answer is the rule\'s own on an empty $100,000 book valued on the signal night, a plan not checked yet and no report date known', () => {
    const { kase, answers, prices } = FOUND.tf1.find((f) => f.kase.symbol === 'AAPL');
    const history = HISTORIES.get('AAPL');
    const mine = {
      setup: kase,
      book: { equityCents: 10_000_000, freeCashCents: 10_000_000, marksSession: '2026-05-28', positions: [] },
      prices: { fallWindow: windowOf(history, '2026-05-28', 61, NIGHTS), fallWindowTrusted: true, dollarVolume: dollarVolumeOf(history, '2026-05-28', NIGHTS) },
      health: { state: 'not_checked', checkOwed: false },
      report: { known: false },
    };
    expect(prices).toEqual(mine.prices);
    expect(answers.cost_unknown.low).toEqual(sizeTradeOf({ ...mine, option: 'low', cost: { known: false, tier: null } }));
    expect(answers.no_cost.standard).toEqual(sizeTradeOf({ ...mine, option: 'standard', cost: { known: true, tier: { capTier: 'no_cost', slippageBps: 0, spreadProxyBps: 0 } } }));
    expect(answers.widest_cost.low).toEqual(sizeTradeOf({ ...mine, option: 'low', cost: { known: true, tier: { capTier: 'small', slippageBps: 5, spreadProxyBps: 15 } } }));
    // what the answer itself says of its inputs
    expect(answers.widest_cost.standard).toMatchObject({ option: { id: 'standard', share: { num: 2, den: 300 } }, stated: ['report_date_unknown'], money: { answer: 'sized', reasons: [] } });
    expect(answers.widest_cost.low.option).toMatchObject({ id: 'low', share: { num: 1, den: 300 } });
    expect(emptyBookOn('2026-05-28')).toEqual(mine.book);
    expect(answersOf({ kase, prices })).toEqual(answers);
  });

  it('the cost cases: unknown is the product\'s; the widest is the book\'s widest named tier, 0.20% a side', () => {
    expect(COST_CASES).toEqual({
      cost_unknown: { tier: null, known: false },
      no_cost: { tier: { capTier: 'no_cost', slippageBps: 0, spreadProxyBps: 0 }, known: true },
      widest_cost: { tier: { capTier: 'small', slippageBps: 5, spreadProxyBps: 15 }, known: true },
    });
    const widths = Object.entries(MANDATE_FRICTION_TIERS).filter(([name]) => name !== 'unknown').map(([, t]) => t.slippageBps + t.spreadProxyBps);
    expect(Math.max(...widths)).toBe(20);
    // the engine's own `unknown` tier is as wide, and is no tier a holding may enter with: the count never hands it over
    expect(MANDATE_FRICTION_TIERS.unknown).toMatchObject({ slippageBps: 5, spreadProxyBps: 15 });
    expect(Object.values(COST_CASES).map((c) => c.tier?.capTier ?? null)).not.toContain('unknown');
    // an unknown cost sizes nothing, whatever else is true of the setup
    for (const found of FAMILY_NAMES.flatMap((name) => FOUND[name])) for (const option of OPTIONS) expect(found.answers.cost_unknown[option].money.reasons.map((r) => r.code)).toContain('cost_unknown');
    expect(FAMILY_NAMES.map((name) => FOUND[name].length)).toEqual([13, 1, 1]);
  });

  it('the tally of the Trend Follower\'s setups, figure by figure', () => {
    const tf1 = TALLY.families.tf1;
    expect(TALLY.stocks).toBe(8);
    expect([tf1.setups, tf1.independent]).toEqual([13, 6]);
    // the scan's own answers on the signal close, as the cases hold them
    expect(tf1.closeCheck).toEqual({ passed: 8, failed: 5, noLevels: 0 });
    expect(tf1.scanBand).toEqual({ inside: 5, above: 3, below: 5, none: 0 });
    for (const option of OPTIONS) {
      expect(tf1.sizings.cost_unknown[option].all).toEqual({
        setups: 13, sized: 0, followOnly: 13, other: 0, binding: {}, stated: { report_date_unknown: 13 },
        first: { cost_unknown: 8, 'target_nearer_than_stop: on signal_close': 5 },
        any: { cost_unknown: 13, 'fall_unknown: too_few_sessions': 1, 'fall_window_not_trusted: said_not_trusted': 1, 'target_nearer_than_stop: on signal_close': 5 },
      });
      expect(tf1.sizings.cost_unknown[option].independent).toEqual({
        setups: 6, sized: 0, followOnly: 6, other: 0, binding: {}, stated: { report_date_unknown: 6 },
        first: { cost_unknown: 6 },
        any: { cost_unknown: 6, 'fall_unknown: too_few_sessions': 1, 'fall_window_not_trusted: said_not_trusted': 1 },
      });
      for (const name of ['no_cost', 'widest_cost']) {
        const lines = { 'fall_unknown: too_few_sessions': 1, 'fall_window_not_trusted: said_not_trusted': 1, 'stop_too_far: on price_paid': 3, 'target_nearer_than_stop: on signal_close': 5 };
        expect(tf1.sizings[name][option].all).toEqual({ setups: 13, sized: 3, followOnly: 10, other: 0, binding: { budget: 2, daily_volume: 1 }, stated: { report_date_unknown: 13 }, first: lines, any: lines });
        const mine = { 'fall_unknown: too_few_sessions': 1, 'fall_window_not_trusted: said_not_trusted': 1, 'stop_too_far: on price_paid': 1 };
        expect(tf1.sizings[name][option].independent).toEqual({ setups: 6, sized: 3, followOnly: 3, other: 0, binding: { budget: 2, daily_volume: 1 }, stated: { report_date_unknown: 6 }, first: mine, any: mine });
      }
    }
  });

  it('and of the Diversifier\'s', () => {
    const dv1 = TALLY.families.dv1;
    expect([dv1.setups, dv1.independent, dv1.closeCheck, dv1.scanBand]).toEqual([1, 1, { passed: 1, failed: 0, noLevels: 0 }, { inside: 1, above: 0, below: 0, none: 0 }]);
    for (const option of OPTIONS) {
      for (const which of ['all', 'independent']) {
        expect(dv1.sizings.cost_unknown[option][which]).toEqual({ setups: 1, sized: 0, followOnly: 1, other: 0, binding: {}, stated: { report_date_unknown: 1 }, first: { cost_unknown: 1 }, any: { cost_unknown: 1 } });
        for (const name of ['no_cost', 'widest_cost']) expect(dv1.sizings[name][option][which]).toEqual({ setups: 1, sized: 1, followOnly: 0, other: 0, binding: { budget: 1 }, stated: { report_date_unknown: 1 }, first: {}, any: {} });
      }
    }
  });

  it('and of the Contrarian\'s: one setup, an independent case, its close check passed and its stop inside the band; sized at either cost, by the budget', () => {
    const ct1 = TALLY.families.ct1;
    expect([ct1.setups, ct1.independent, ct1.closeCheck, ct1.scanBand]).toEqual([1, 1, { passed: 1, failed: 0, noLevels: 0 }, { inside: 1, above: 0, below: 0, none: 0 }]);
    for (const option of OPTIONS) {
      for (const which of ['all', 'independent']) {
        expect(ct1.sizings.cost_unknown[option][which]).toEqual({ setups: 1, sized: 0, followOnly: 1, other: 0, binding: {}, stated: { report_date_unknown: 1 }, first: { cost_unknown: 1 }, any: { cost_unknown: 1 } });
        for (const name of ['no_cost', 'widest_cost']) expect(ct1.sizings[name][option][which]).toEqual({ setups: 1, sized: 1, followOnly: 0, other: 0, binding: { budget: 1 }, stated: { report_date_unknown: 1 }, first: {}, any: {} });
      }
    }
    // the three families' tallies are three: none is another's
    expect(Object.keys(TALLY.families)).toEqual(['ct1', 'dv1', 'tf1']);
    expect([TALLY.families.tf1.setups, TALLY.families.dv1.setups, TALLY.families.ct1.setups]).toEqual([13, 1, 1]);
  });

  it('every cell is the test\'s own count of the setups found: sized and Follow it only add up, and the first reasons add up to Follow it only', () => {
    const by = (keys) => keys.reduce((map, key) => ({ ...map, [key]: (map[key] ?? 0) + 1 }), {});
    let cells = 0;
    for (const family of FAMILY_NAMES) {
      for (const name of COST_CASE_NAMES) {
        for (const option of OPTIONS) {
          for (const which of ['all', 'independent']) {
            const answers = FOUND[family].filter((f) => which === 'all' || f.kase.independence.counts).map((f) => f.answers[name][option]);
            const sized = answers.filter((a) => a.money.answer === 'sized');
            const follow = answers.filter((a) => a.money.answer === 'follow_only');
            const cell = TALLY.families[family].sizings[name][option][which];
            expect(cell, `${family} ${name} ${option} ${which}`).toEqual({
              setups: answers.length, sized: sized.length, followOnly: follow.length, other: 0,
              first: by(follow.map((a) => lineOf(a.money.reasons[0]))),
              any: by(follow.flatMap((a) => [...new Set(a.money.reasons.map(lineOf))])),
              binding: by(sized.map((a) => a.binding)),
              stated: by(answers.flatMap((a) => a.stated)),
            });
            expect(cell.sized + cell.followOnly + cell.other).toBe(cell.setups);
            expect(Object.values(cell.first).reduce((a, b) => a + b, 0)).toBe(cell.followOnly);
            expect(Object.values(cell.binding).reduce((a, b) => a + b, 0)).toBe(cell.sized);
            cells += 1;
          }
        }
      }
    }
    // three families, three cost cases, two options, every setup and independent cases only
    expect(cells).toBe(36);
  });
});

describe('a reason\'s line, and what is counted of one answer', () => {
  it('the code, with what tells two cases of one code apart', () => {
    expect(lineOf({ code: 'cost_unknown', input: 'cost' })).toBe('cost_unknown');
    expect(lineOf({ code: 'stop_too_far', input: 'entry.price', basis: 'price_paid', price: 100.6, distance: 0.09, bound: 0.08 })).toBe('stop_too_far: on price_paid');
    expect(lineOf({ code: 'stop_too_close', input: 'setup.closeCheck', basis: 'signal_close' })).toBe('stop_too_close: on signal_close');
    expect(lineOf({ code: 'no_room', limit: 'daily_volume', limits: ['daily_volume', 'budget'] })).toBe('no_room: daily_volume');
    expect(lineOf({ code: 'fall_unknown', input: 'prices.fallWindow', because: 'gap_in_window' })).toBe('fall_unknown: gap_in_window');
    expect(lineOf({ code: 'close_check_failed', basis: 'price_paid', failed: ['a', 'b'] })).toBe('close_check_failed: on price_paid: a+b');
    expect(lineOf({ code: 'levels_unusable', input: 'setup.levels', fields: ['atr', 'stop'] })).toBe('levels_unusable: atr+stop');
    // a number, a session or an id never makes a line of its own
    expect(lineOf({ code: 'book_marks_stale', input: 'book.marksSession', marksSession: '2026-05-28' })).toBe('book_marks_stale');
  });
  it('a sized answer is counted under what held it; one that is Follow it only under its first reason and under each, once', () => {
    const follow = { money: { answer: 'follow_only', reasons: [{ code: 'b' }, { code: 'a', because: 'x' }, { code: 'b' }] }, binding: null, stated: ['s'] };
    expect(readingOf(follow)).toEqual({ answer: 'follow_only', sized: false, first: 'b', lines: ['b', 'a: x'], binding: null, stated: ['s'] });
    const sized = { money: { answer: 'sized', reasons: [] }, binding: 'budget', stated: [] };
    expect(readingOf(sized)).toEqual({ answer: 'sized', sized: true, first: null, lines: [], binding: 'budget', stated: [] });
    const locked = { money: { answer: 'locked', reasons: [{ code: 'option_locked' }] }, binding: null, stated: [] };
    const answers = Object.fromEntries(COST_CASE_NAMES.map((name, i) => [name, { low: [follow, sized, locked][i], standard: sized }]));
    const family = blankTally().families.tf1;
    addSetup(family, { kase: { independence: { counts: false }, levels: null, closeCheck: null, stopBand: null }, answers });
    addSetup(family, { kase: { independence: { counts: true }, levels: {}, closeCheck: { passed: false }, stopBand: { side: 'below' } }, answers });
    expect([family.setups, family.independent, family.closeCheck, family.scanBand]).toEqual([2, 1, { passed: 0, failed: 1, noLevels: 1 }, { inside: 0, below: 1, above: 0, none: 1 }]);
    expect(family.sizings.cost_unknown.low.all).toEqual({ setups: 2, sized: 0, followOnly: 2, other: 0, first: { b: 2 }, any: { b: 2, 'a: x': 2 }, binding: {}, stated: { s: 2 } });
    expect(family.sizings.cost_unknown.low.independent).toEqual({ setups: 1, sized: 0, followOnly: 1, other: 0, first: { b: 1 }, any: { b: 1, 'a: x': 1 }, binding: {}, stated: { s: 1 } });
    expect(family.sizings.no_cost.low.all).toEqual({ setups: 2, sized: 2, followOnly: 0, other: 0, first: {}, any: {}, binding: { budget: 2 }, stated: {} });
    // an answer that is neither is counted as neither, and in no reason's line
    expect(family.sizings.widest_cost.low.all).toEqual({ setups: 2, sized: 0, followOnly: 0, other: 2, first: {}, any: {}, binding: {}, stated: {} });
  });
});

describe('nothing dated after a setup\'s signal night is read', () => {
  const N = '2026-05-28';
  const through = (found, night) => Object.fromEntries(FAMILY_NAMES.map((name) => [name, found[name].filter((f) => f.kase.signalSession <= night)]));
  const after = (found, night) => FAMILY_NAMES.flatMap((name) => found[name].filter((f) => f.kase.signalSession > night));

  it('every bar after 28 May rewritten (three times the price, seven times the volume): the ten setups found through it, and their answers, are the same', () => {
    const rewritten = new Map([...barsOf()].map(([symbol, list]) => [symbol, list.map((bar) => (bar.date <= N ? bar : { ...bar, open: bar.open * 3, high: bar.high * 3, low: bar.low * 3, close: bar.close * 3, adjustedClose: bar.close * 3, volume: bar.volume * 7 }))]));
    const again = foundIn({ histories: historiesOf(rewritten) });
    expect(through(again, N)).toEqual(through(FOUND, N));
    // eight of the Trend Follower's, the Diversifier's one and the Contrarian's one
    expect(FAMILY_NAMES.map((name) => through(FOUND, N)[name].length)).toEqual([8, 1, 1]);
    // the rewrite reached the scan: what is found after that night is not what was
    expect(after(FOUND, N).map(rowOf).map((r) => r.slice(0, 2))).toEqual([115, 116, 117, 118, 119].map((k) => ['CSCO', k]));
    expect(after(again, N).map(rowOf)).not.toEqual(after(FOUND, N).map(rowOf));
  });
  it('and with no bar at all after it', () => {
    const cut = new Map([...barsOf()].map(([symbol, list]) => [symbol, list.filter((bar) => bar.date <= N || FUNDS.includes(symbol))]));
    // one stock of each family's: the pullback, the turn and the dip
    const again = foundIn({ stocks: ['AAPL', 'CSCO', 'INTC'], histories: historiesOf(cut) });
    const mine = (found) => Object.fromEntries(FAMILY_NAMES.map((name) => [name, found[name].filter((f) => ['AAPL', 'CSCO', 'INTC'].includes(f.kase.symbol))]));
    expect(again).toEqual(mine(through(FOUND, N)));
    expect(FAMILY_NAMES.map((name) => again[name].length)).toEqual([1, 1, 1]);
    expect(after(again, N)).toEqual([]);
  });
  it('the prices handed to the rule end on the signal night: 61 bars for the worst fall, 20 sessions of dollar volume', () => {
    expect(FALL_BARS).toBe(61);
    let whole = 0;
    for (const { kase, prices } of FAMILY_NAMES.flatMap((name) => FOUND[name])) {
      expect(prices.dollarVolume.window).toMatchObject({ to: kase.signalSession, sessions: 20 });
      if (!prices.fallWindow.ok) continue;
      whole += 1;
      expect(prices.fallWindow.bars).toHaveLength(61);
      expect(prices.fallWindow.bars[0].date).toBe(kase.signalSession);
      expect(prices.fallWindow.bars.every((bar, i) => i === 0 || bar.date < prices.fallWindow.bars[i - 1].date)).toBe(true);
      expect(prices.fallWindow.window).toMatchObject({ to: kase.signalSession, sessions: 61 });
    }
    expect(whole).toBe(14); // every setup of the three families but the one on session 57
  });
  it('a "not trusted" date inside the 61 bars is said, by the scan\'s own gate; with no window, nothing is said of it', () => {
    const history = HISTORIES.get('CMCSA');
    const on = (k) => pricesOf({ symbol: 'CMCSA', history, session: at(k), nights: NIGHTS });
    // 5 Jan 2026 is session 1: inside the 61 bars that end on sessions 60 and 61, outside those that end on 62
    expect([60, 61, 62, 100].map((k) => on(k).fallWindowTrusted)).toEqual([false, false, true, true]);
    expect(on(59)).toMatchObject({ fallWindow: { ok: false, reason: 'too_few_sessions' }, fallWindowTrusted: null });
    // the same sessions in a stock that is not on the list
    expect(pricesOf({ symbol: 'AAPL', history: HISTORIES.get('AAPL'), session: at(60), nights: NIGHTS }).fallWindowTrusted).toBe(true);
    // a stored split on session 45, inside the 61 bars and outside the scan's 55: task 5.1 restates the bars before it, the
    // window is whole, and the scan's gate refusing the split is not a "not trusted" date
    const split = historyOf({ symbol: 'AAPL', bars: lineBars(), splits: [{ date: at(45), ratio: 2, split: '2.000000/1.000000' }] });
    const restated = pricesOf({ symbol: 'AAPL', history: split, session: at(100), nights: NIGHTS });
    expect(restated).toMatchObject({ fallWindow: { ok: true, restated: [{ date: at(45), ratio: 2 }] }, fallWindowTrusted: true });
    expect(restated.fallWindow.bars).toHaveLength(61);
    // session 50 with no bar: inside the 61 bars that end on session 100, outside its 20 sessions of dollar volume
    const gap = historiesOf(new Map([['AAPL', lineBars().filter((bar) => bar.date !== at(50))]])).get('AAPL');
    expect(pricesOf({ symbol: 'AAPL', history: gap, session: at(100), nights: NIGHTS })).toMatchObject({ fallWindow: { ok: false, reason: 'gap_in_window' }, fallWindowTrusted: null, dollarVolume: { ok: true } });
    // and inside both for session 60: each is missing, by task 5.1's own reason
    expect(pricesOf({ symbol: 'AAPL', history: gap, session: at(60), nights: NIGHTS })).toMatchObject({ fallWindow: { ok: false, reason: 'gap_in_window' }, fallWindowTrusted: null, dollarVolume: { ok: false, reason: 'gap_in_window' } });
  });
  it('a "not trusted" date AFTER the signal night is not asked about: a stock listed for 29 Jun is trusted on the night of the 26th', () => {
    // HON is on the list of record for 2026-06-29, and the made-up calendar runs a month past it. The 61 bars that end
    // on Friday the 26th stop short of the date; those that end on the 29th, or after it, hold it. The gate asked about
    // any later night would say "not trusted" on the 26th too.
    const history = historiesOf(new Map([['HON', lineBars()]])).get('HON');
    const on = (session) => pricesOf({ symbol: 'HON', history, session, nights: NIGHTS });
    expect(SESSIONS.includes('2026-06-26') && SESSIONS.includes('2026-06-29') && LAST > '2026-06-29').toBe(true);
    expect(['2026-06-25', '2026-06-26', '2026-06-29', '2026-06-30', LAST].map((session) => on(session).fallWindowTrusted)).toEqual([true, true, false, false, false]);
    expect(on('2026-06-26').fallWindow).toMatchObject({ ok: true, window: { to: '2026-06-26', sessions: 61 } });
  });
});

describe('the setups are the scan\'s own', () => {
  const tf1 = familyOf('tf1');
  const handed = (symbol, facts = null) => ({ symbol, history: HISTORIES.get(symbol), fundHistory: HISTORIES.get(sectorFundOf(symbol)), facts });
  const night = (session, stocks) => tf1.plan({ session, lastFinished: null, factsSource: 'computed', nights: NIGHTS, held: { rows: new Map(), cases: new Map() }, outcomes: false, computedAt: COMPUTED_AT, reconstruction: true, stocks });

  it('a counted setup is the case the scan\'s plan makes for that stock on that night', () => {
    const plan = night('2026-05-28', [handed('AAPL')]);
    expect(plan.cases).toHaveLength(1);
    expect(FOUND.tf1.find((f) => f.kase.symbol === 'AAPL').kase).toEqual(plan.cases[0]);
    expect(plan.cases[0]).toMatchObject({ id: '2026-05-28_AAPL_tf1', symbol: 'AAPL', signalSession: '2026-05-28', createdAt: COMPUTED_AT, reconstruction: true });
  });
  it('no counted case was followed: none has a fill check or an ending', () => {
    const all = FAMILY_NAMES.flatMap((name) => FOUND[name]);
    expect(all).toHaveLength(15);
    for (const { kase } of all) expect([kase.fillCheck, kase.ending], kase.id).toEqual([null, null]);
    // a case whose close check failed is never to be followed, which the scan says when it makes it; the others wait, unasked
    // (the Trend Follower's thirteen, then the Diversifier's one and the Contrarian's one)
    expect(all.map(({ kase }) => kase.followed)).toEqual([null, null, null, null, null, null, null, null, false, false, false, false, false, null, null]);
  });
  it('a case carries nothing of the night\'s whole-list facts: made with them or with none, it is the same case', () => {
    const session = '2026-05-28';
    const results = SYMBOLS.map((symbol) => symbolFactsOf({ symbol, session, history: HISTORIES.get(symbol), nights: NIGHTS, fundHistory: HISTORIES.get(sectorFundOf(symbol)) }));
    expect(rankSwings(results)).toBe(8); // every made-up stock is ranked
    const facts = results.find((r) => r.symbol === 'AAPL').facts;
    expect(facts).toMatchObject({ swingRank: { ok: true }, liquidityTier: { ok: true }, sectorFund: { ok: true } });
    const [withFacts, without] = [night(session, [handed('AAPL', facts)]), night(session, [handed('AAPL')])];
    // the row is not the same: it holds the facts
    expect(withFacts.rows[0]).not.toEqual(without.rows[0]);
    expect(withFacts.cases).toEqual(without.cases);
    expect(withFacts.cases).toHaveLength(1);
  });
  it('the plan is asked for no outcome, handed no fact and no kept row, every night in order; the cases it made are handed back to it', () => {
    const calls = [];
    const spy = { ...tf1, plan: (a) => { calls.push({ ...a, cases: [...a.held.cases.keys()] }); return tf1.plan(a); } };
    const found = [];
    eachSetup({ family: spy, stocks: ['KO'], histories: HISTORIES, nights: NIGHTS, planned: plannedOf(tf1), each: (f) => found.push(f) });
    expect(calls.map((c) => c.session)).toEqual(SESSIONS);
    expect(calls.map((c) => c.lastFinished)).toEqual([null, ...SESSIONS.slice(0, -1)]);
    for (const c of calls) {
      expect(c).toMatchObject({ outcomes: false, factsSource: 'computed', reconstruction: true, computedAt: COMPUTED_AT, nights: NIGHTS });
      expect(c.held.rows.size).toBe(0);
      expect(c.stocks).toEqual([{ symbol: 'KO', history: HISTORIES.get('KO'), fundHistory: HISTORIES.get(sectorFundOf('KO')), facts: null }]);
    }
    // the first case covers the two after it, which the plan can only know from the cases handed back
    expect(found.map((f) => [f.kase.id, f.kase.independence.counts, f.kase.independence.first])).toEqual([
      ['2026-05-26_KO_tf1', true, null], ['2026-05-27_KO_tf1', false, '2026-05-26_KO_tf1'], ['2026-05-28_KO_tf1', false, '2026-05-26_KO_tf1'],
    ]);
    expect(calls[99].cases).toEqual(['2026-05-26_KO_tf1']);
    expect(calls[100].cases).toEqual(['2026-05-26_KO_tf1', '2026-05-27_KO_tf1']);
  });
  it('a night the plan leaves anything on stops the count: a wait, a refusal, a stock not handed, or anything followed', () => {
    const whole = { waitingFor: [], waitingForFacts: false, rows: [{}], cases: [], refused: [], fillChecks: [], endings: [], notHanded: [] };
    const run = (over) => () => eachSetup({ family: { family: 'tf1', plan: () => ({ ...whole, ...over }) }, stocks: ['AAPL'], histories: HISTORIES, nights: NIGHTS, planned: ['2026-05-28'], each: () => {} });
    expect(run({})).not.toThrow();
    for (const over of [{ waitingFor: ['2026-05-27'] }, { waitingForFacts: true }, { rows: [] }, { rows: [{}, {}] }, { refused: ['x'] }, { notHanded: ['x'] }, { fillChecks: [{}] }, { endings: [{}] }]) {
      expect(run(over), JSON.stringify(over)).toThrow(/2026-05-28 was not planned whole/);
    }
  });
  it('the nights planned: from the first the plan does not wait for; a night that waits after it stops the count', () => {
    expect(FAMILIES.map((family) => plannedOf(family))).toEqual([SESSIONS, SESSIONS, SESSIONS]);
    // the first two nights not complete: every night whose window reaches them waits (55 sessions for the Trend Follower,
    // 51 for the Diversifier, and the Trend Follower's own 55 for the Contrarian)
    const late = nightsOf({ [at(0)]: null, [at(1)]: { status: 'partial' } });
    expect(FAMILIES.map((family) => plannedOf(family, late)[0])).toEqual([at(56), at(52), at(56)]);
    expect(plannedOf(familyOf('tf1'), late)).toEqual(SESSIONS.slice(56));
    expect(plannedOf(familyOf('dv1'), late)).toEqual(SESSIONS.slice(52));
    expect(plannedOf(familyOf('ct1'), late)).toEqual(SESSIONS.slice(56));
    // the setup on session 57 is still found
    const found = foundIn({ stocks: ['JPM'], nights: late });
    expect(found.tf1.map(rowOf).map((r) => r.slice(0, 2))).toEqual([['JPM', 57]]);
    // a hole
    const hole = nightsOf({ [at(90)]: null });
    expect(() => plannedOf(familyOf('tf1'), hole)).toThrow(/2026-05-13 still waits after 2026-01-02 was planned/);
    // no night ready
    expect(plannedOf(familyOf('tf1'), new Map())).toEqual([]);
  });
});

describe('a tally is a sum', () => {
  it('the eight stocks counted one by one and added give the tally of the setups found together', () => {
    const together = blankTally();
    together.stocks = SYMBOLS.length;
    for (const name of FAMILY_NAMES) for (const found of FOUND[name]) addSetup(together.families[name], found);
    expect(TALLY).toEqual(sorted(together));
    expect(JSON.stringify(TALLY)).toBe(JSON.stringify(sorted(together)));
  });
  it('shared out another way, and added in another order, the same', () => {
    const of = (stocks) => tallyOf({ stocks, histories: HISTORIES, nights: NIGHTS, sessions: SESSIONS });
    const [a, b] = [of(['KO', 'CSCO', 'AAPL']), of(['NVDA', 'JPM', 'MSFT', 'CMCSA', 'INTC'])];
    expect(mergeTallies(a, b)).toEqual(TALLY);
    expect(JSON.stringify(mergeTallies(b, a))).toBe(JSON.stringify(TALLY));
    expect(JSON.stringify(mergeTallies(blankTally(), mergeTallies(a, mergeTallies(blankTally(), b))))).toBe(JSON.stringify(TALLY));
    // a part is not the whole: each family's setups are in the share that holds their stocks
    expect(FAMILY_NAMES.map((name) => a.families[name].setups)).toEqual([9, 1, 0]);
    expect(FAMILY_NAMES.map((name) => b.families[name].setups)).toEqual([4, 0, 1]);
  });
  it('adding keeps every line of either, in one order', () => {
    const x = { n: 1, lines: { b: 2, a: 1 }, deep: { only: { x: 1 } } };
    const y = { n: 2, lines: { c: 5, b: 1 }, deep: {} };
    expect(mergeTallies(x, y)).toEqual({ n: 3, lines: { a: 1, b: 3, c: 5 }, deep: { only: { x: 1 } } });
    expect(Object.keys(mergeTallies(x, y).lines)).toEqual(['a', 'b', 'c']);
    expect(Object.keys(sorted({ z: 1, a: { d: 1, c: 2 } }))).toEqual(['a', 'z']);
  });
});

describe('the tables', () => {
  it('one family and option: the three cost cases side by side, the first reasons in one order', () => {
    expect(tableOf(TALLY.families.tf1.sizings, 'standard').split('\n')).toEqual([
      '|  | Cost unknown | No cost | Widest cost |',
      '| --- | ---: | ---: | ---: |',
      '| Setups | 13 | 13 | 13 |',
      '| **Sized** | **0** | **3** | **3** |',
      '| **Follow it only** | **13** | **10** | **10** |',
      '| first reason: `cost_unknown` | 8 | 0 | 0 |',
      '| first reason: `fall_unknown: too_few_sessions` | 0 | 1 | 1 |',
      '| first reason: `fall_window_not_trusted: said_not_trusted` | 0 | 1 | 1 |',
      '| first reason: `stop_too_far: on price_paid` | 0 | 3 | 3 |',
      '| first reason: `target_nearer_than_stop: on signal_close` | 5 | 5 | 5 |',
      '| carries `cost_unknown`, first or not | 13 | 0 | 0 |',
      '| sized, held by `budget` | 0 | 2 | 2 |',
      '| sized, held by `daily_volume` | 0 | 1 | 1 |',
      // no report date is taken as known: the rule states that beside every answer, sized or not
      '| states `report_date_unknown`, sized or not (never a refusal) | 13 | 13 | 13 |',
    ]);
    expect(tableOf(TALLY.families.tf1.sizings, 'low', 'independent').split('\n').slice(2, 5)).toEqual(['| Setups | 6 | 6 | 6 |', '| **Sized** | **0** | **3** | **3** |', '| **Follow it only** | **6** | **3** | **3** |']);
  });

  it('the Contrarian\'s table, whole: its one setup is Follow it only with the cost unknown and sized at either cost, by the budget', () => {
    for (const [option, which] of [['low', 'all'], ['low', 'independent'], ['standard', 'all'], ['standard', 'independent']]) {
      expect(tableOf(TALLY.families.ct1.sizings, option, which).split('\n'), `${option} ${which}`).toEqual([
        '|  | Cost unknown | No cost | Widest cost |',
        '| --- | ---: | ---: | ---: |',
        '| Setups | 1 | 1 | 1 |',
        '| **Sized** | **0** | **1** | **1** |',
        '| **Follow it only** | **1** | **0** | **0** |',
        '| first reason: `cost_unknown` | 1 | 0 | 0 |',
        '| carries `cost_unknown`, first or not | 1 | 0 | 0 |',
        '| sized, held by `budget` | 0 | 1 | 1 |',
        '| states `report_date_unknown`, sized or not (never a refusal) | 1 | 1 | 1 |',
      ]);
    }
  });

  // A TALLY WRITTEN BY HAND IN WHICH NO TWO CELLS HOLD THE SAME NUMBER: a figure printed in another's place, or a table
  // under another's heading, shows. (In the made-up prices many cells are equal, the low option's with the standard's.)
  const madeTally = () => {
    let last = 1000;
    const cell = () => { last += 7; return last; };
    // Each cost case also has a first reason, a limit and a stated code that the other two do not: a table that gathered
    // its rows from fewer than all three cases would lose a line. (In the real count the widest cost has reasons of its own.)
    const lines = (name) => ({
      setups: cell(), sized: cell(), followOnly: cell(), other: 0,
      first: { cost_unknown: cell(), 'stop_too_far: on price_paid': cell(), [`only_${name}`]: cell() }, any: { cost_unknown: cell(), 'stop_too_far: on price_paid': cell() },
      binding: { budget: cell(), daily_volume: cell(), [`limit_of_${name}`]: cell() }, stated: { report_date_unknown: cell(), [`stated_in_${name}`]: cell() },
    });
    const family = () => ({
      setups: cell(), independent: cell(), closeCheck: { passed: cell(), failed: cell(), noLevels: cell() }, scanBand: { inside: cell(), below: cell(), above: cell(), none: 0 },
      sizings: Object.fromEntries(COST_CASE_NAMES.map((name) => [name, Object.fromEntries(OPTIONS.map((option) => [option, { all: lines(name), independent: lines(name) }]))])),
    });
    return { stocks: cell(), families: Object.fromEntries(FAMILY_NAMES.map((name) => [name, family()])) };
  };

  it('a table is its own family\'s, option\'s and kind of case\'s, cell by cell', () => {
    const made = madeTally();
    // the Trend Follower's cells are numbered first: its three closeCheck and three band cells, then cost unknown (low:
    // all, independent; standard: all, independent), no cost, widest cost, thirteen cells a table. A line that only one
    // cost case has is printed once, in the codes' own order, with nothing in the other two columns.
    expect(tableOf(made.families.tf1.sizings, 'low', 'independent').split('\n')).toEqual([
      '|  | Cost unknown | No cost | Widest cost |',
      '| --- | ---: | ---: | ---: |',
      '| Setups | 1,161 | 1,525 | 1,889 |',
      '| **Sized** | **1,168** | **1,532** | **1,896** |',
      '| **Follow it only** | **1,175** | **1,539** | **1,903** |',
      '| first reason: `cost_unknown` | 1,182 | 1,546 | 1,910 |',
      '| first reason: `only_cost_unknown` | 1,196 | 0 | 0 |',
      '| first reason: `only_no_cost` | 0 | 1,560 | 0 |',
      '| first reason: `only_widest_cost` | 0 | 0 | 1,924 |',
      '| first reason: `stop_too_far: on price_paid` | 1,189 | 1,553 | 1,917 |',
      '| carries `cost_unknown`, first or not | 1,203 | 1,567 | 1,931 |',
      '| sized, held by `budget` | 1,217 | 1,581 | 1,945 |',
      '| sized, held by `daily_volume` | 1,224 | 1,588 | 1,952 |',
      '| sized, held by `limit_of_cost_unknown` | 1,231 | 0 | 0 |',
      '| sized, held by `limit_of_no_cost` | 0 | 1,595 | 0 |',
      '| sized, held by `limit_of_widest_cost` | 0 | 0 | 1,959 |',
      '| states `report_date_unknown`, sized or not (never a refusal) | 1,238 | 1,602 | 1,966 |',
      '| states `stated_in_cost_unknown`, sized or not (never a refusal) | 1,245 | 0 | 0 |',
      '| states `stated_in_no_cost`, sized or not (never a refusal) | 0 | 1,609 | 0 |',
      '| states `stated_in_widest_cost`, sized or not (never a refusal) | 0 | 0 | 1,973 |',
    ]);
    const tables = FAMILY_NAMES.flatMap((name) => OPTIONS.flatMap((option) => ['all', 'independent'].map((which) => tableOf(made.families[name].sizings, option, which))));
    // three families, two options, every setup and independent cases only: twelve tables, no two the same
    expect(tables).toHaveLength(12);
    expect(new Set(tables).size).toBe(12);
    // and the third family's own table holds its own cells: numbered after the first two's, 164 cells a family (eight of
    // its own, then twelve tables of thirteen), so 2 × 164 × 7 = 2,296 above the Trend Follower's
    expect(tableOf(made.families.ct1.sizings, 'low', 'independent').split('\n').slice(2, 6)).toEqual([
      '| Setups | 3,457 | 3,821 | 4,185 |', '| **Sized** | **3,464** | **3,828** | **4,192** |', '| **Follow it only** | **3,471** | **3,835** | **4,199** |', '| first reason: `cost_unknown` | 3,478 | 3,842 | 4,206 |',
    ]);
    expect(tableOf(made.families.tf1.sizings, 'standard')).toBe(tableOf(made.families.tf1.sizings, 'standard', 'all'));
  });

  it('the report, whole: what was counted, from what, what every count takes as given, and each table under its own heading', () => {
    const made = madeTally();
    const planned = { tf1: { nights: 201, first: '2026-01-05', last: '2026-11-30' }, dv1: { nights: 187, first: '2026-02-03', last: '2026-12-18' }, ct1: { nights: 172, first: '2026-03-02', last: '2026-12-11' } };
    const text = reportOf({ version: COUNT_VERSION, rule: 'the-rule/v9', source: { file: 'made-up.ndjson', bytes: 1234567, sha256: 'abc', lastNight: LAST_NIGHT }, book: { equityUsd: 100000 }, costCases: COST_CASES, planned, tally: made });
    const n = (v) => v.toLocaleString('en-US');
    const head = [
      '# The offline count: stored setups, sized or Follow it only',
      '',
      'Rule `the-rule/v9`, count `trade-sizing-count/v1`. From `made-up.ndjson` (1,234,567 bytes, SHA-256 `abc`), nights through 2026-12-18.',
      '1,007 stocks. Counts only. No outcome is read: no bar dated after a setup\'s signal night, and no file of an earlier run.',
      '',
      '## What every count here takes as given',
      '',
      '- **The moment** is the choice, the night before the entry: the rule\'s answer on the price paid as planned from the signal night\'s close. The check at the 9:00 AM Central fill is not counted. The next morning\'s price, the opening half hour\'s volume and what is known by then can still cut or refuse every setup counted as sized here.',
      '- **The book** is empty: $100,000, valued on each setup\'s own signal night. It holds no position and no other plan, so no limit is strained by anything already held.',
      '- **The plan** is taken as "not checked yet", which passes. A plan found strained or broken takes no money.',
      '- **The report date** is taken as not known. The rule states `report_date_unknown` beside every such answer and sizing is allowed. A report known to fall inside the hold is Follow it only.',
      '- **The cost.** Cost unknown: not known. No cost: 0% a side. Widest cost: 0.2% a side.',
      '- **Why the cost is unknown.** A stock\'s cost tier is read from its company size, and the saved file holds none. In the product an unknown cost is Follow it only, so the first column sizes nothing. It is the product\'s answer for a stock whose cost it does not know, not for one whose size it knows.',
      '- **The other two columns** put the cost at nothing and at the book\'s widest tier, on both sides. Neither makes a stock eligible in the product.',
      '- **The product\'s answer need not lie between them.** A setup can be refused with no cost (its stop too close), pass at a tier between the two, and be refused at the widest (its target nearer than its stop).',
      '- **So within its column "Sized" is the most that could be sized.** Everything a real book, a checked plan, a known report date or the next morning\'s fill could refuse is left out.',
      '- **The nights** are every night the scan\'s plan does not wait for. The earliest of them have too few sessions behind them to keep a setup, and are counted as nights all the same.',
      '',
    ];
    const section = (name) => {
      const f = made.families[name];
      const j = planned[name];
      return [
        `## Family \`${name}\``, '',
        `${n(f.setups)} setups over ${j.nights} nights (${j.first} to ${j.last}); ${n(f.independent)} are independent cases.`,
        `The scan's own answers on the signal close: the close check passed for ${n(f.closeCheck.passed)}, failed for ${n(f.closeCheck.failed)}, no levels for ${n(f.closeCheck.noLevels)}; the stop inside the band for ${n(f.scanBand.inside)}, too close for ${n(f.scanBand.below)}, too far for ${n(f.scanBand.above)}.`,
        '',
        ...OPTIONS.flatMap((option) => [
          `### \`${name}\`, the ${option} option, every setup`, '', tableOf(f.sizings, option, 'all'), '',
          `### \`${name}\`, the ${option} option, independent cases only`, '', tableOf(f.sizings, option, 'independent'), '',
        ]),
      ];
    };
    expect(text).toBe(`${[...head, ...FAMILY_NAMES.flatMap(section)].join('\n')}\n`);
    // the Trend Follower's own line, figure by figure: the first cells of the hand-written tally
    expect(text).toContain('1,014 setups over 201 nights (2026-01-05 to 2026-11-30); 1,021 are independent cases.');
    expect(text).toContain('the close check passed for 1,028, failed for 1,035, no levels for 1,042; the stop inside the band for 1,049, too close for 1,056, too far for 1,063.');
    // the Contrarian's own lines, under its own heading, with its own planned nights: the third family's first cells
    expect(text).toContain('## Family `ct1`\n\n3,310 setups over 172 nights (2026-03-02 to 2026-12-11); 3,317 are independent cases.\nThe scan\'s own answers on the signal close: the close check passed for 3,324, failed for 3,331, no levels for 3,338; the stop inside the band for 3,345, too close for 3,352, too far for 3,359.');
    expect(text.match(/^## Family .*$/gm)).toEqual(['## Family `tf1`', '## Family `dv1`', '## Family `ct1`']);
    // and on the made-up prices, the count's own tally
    const real = reportOf({ version: COUNT_VERSION, rule: 'the-rule/v9', source: { file: 'made-up.ndjson', bytes: 1234567, sha256: 'abc', lastNight: LAST_NIGHT }, book: { equityUsd: 100000 }, costCases: COST_CASES, planned: Object.fromEntries(FAMILY_NAMES.map((name) => [name, { nights: 145, first: at(0), last: LAST }])), tally: TALLY });
    expect(real).toContain('8 stocks. Counts only.');
    expect(real).toContain('13 setups over 145 nights (2026-01-02 to 2026-07-31); 6 are independent cases.');
    expect(real).toContain('the close check passed for 8, failed for 5, no levels for 0; the stop inside the band for 5, too close for 5, too far for 3.');
    // the Diversifier's one and the Contrarian's one, each under its own heading
    for (const name of ['dv1', 'ct1']) {
      expect(real).toContain(`## Family \`${name}\`\n\n1 setups over 145 nights (2026-01-02 to 2026-07-31); 1 are independent cases.\nThe scan's own answers on the signal close: the close check passed for 1, failed for 0, no levels for 0; the stop inside the band for 1, too close for 0, too far for 0.`);
    }
    expect(real.match(/^### .*$/gm)).toEqual(FAMILY_NAMES.flatMap((name) => OPTIONS.flatMap((option) => [`### \`${name}\`, the ${option} option, every setup`, `### \`${name}\`, the ${option} option, independent cases only`])));
  });
});

describe('the saved file, and the run', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'trade-sizing-count-'));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  const text = savedFileOf();
  const file = path.join(root, 'made-up.ndjson');
  writeFileSync(file, text);
  const quiet = () => {};

  it('the file\'s nights and stocks are read from its lines\' names: the funds are no stocks', () => {
    expect(scopeOf(file)).toEqual({ sessions: SESSIONS, stocks: SYMBOLS, symbols: SYMBOLS.length + FUNDS.length });
    expect(FUNDS.length).toBeGreaterThan(1);
  });
  it('its name, size and SHA-256 go on the tables', async () => {
    expect(await sourceOf(file)).toEqual({ file: 'made-up.ndjson', bytes: Buffer.byteLength(text), sha256: createHash('sha256').update(text).digest('hex'), lastNight: '2026-12-18' });
  });
  it('counted from the file, whole or a share of it, the tally is the one counted from the prices themselves', async () => {
    expect(await tallyOfShard({ file, sessions: SESSIONS, stocks: SYMBOLS })).toEqual(TALLY);
    const part = await tallyOfShard({ file, sessions: SESSIONS, stocks: ['CSCO'] });
    expect([part.stocks, part.families.tf1.setups, part.families.dv1.setups, part.families.ct1.setups]).toEqual([1, 5, 1, 0]);
    const dip = await tallyOfShard({ file, sessions: SESSIONS, stocks: ['INTC'] });
    expect([dip.stocks, dip.families.tf1.setups, dip.families.dv1.setups, dip.families.ct1.setups]).toEqual([1, 0, 0, 1]);
    expect(await plannedOfFile({ file, sessions: SESSIONS })).toEqual({ tf1: { nights: 145, first: '2026-01-02', last: LAST }, dv1: { nights: 145, first: '2026-01-02', last: LAST }, ct1: { nights: 145, first: '2026-01-02', last: LAST } });
  });
  it('a file whose first two nights are not complete: each family\'s planned nights are its own, from the first night its own window is whole', async () => {
    // the Trend Follower's window is 55 sessions and the Diversifier's 51: they begin four nights apart, and neither
    // counts every night of the file. The Contrarian's window is the Trend Follower's own: it begins with it
    const late = path.join(root, 'late.ndjson');
    writeFileSync(late, savedFileOf(barsOf(), { partial: [at(0), at(1)] }));
    expect(await plannedOfFile({ file: late, sessions: SESSIONS })).toEqual({ tf1: { nights: 89, first: at(56), last: LAST }, dv1: { nights: 93, first: at(52), last: LAST }, ct1: { nights: 89, first: at(56), last: LAST } });
    expect(SESSIONS).toHaveLength(145);
  });
  it('the nights are put in the calendar\'s order, whatever the order of the file\'s lines', () => {
    const lines = text.trimEnd().split('\n');
    const turned = path.join(root, 'turned.ndjson');
    writeFileSync(turned, `${[lines[0], ...lines.slice(1, -1).reverse(), lines.at(-1)].join('\n')}\n`);
    expect(scopeOf(turned)).toEqual({ sessions: SESSIONS, stocks: [...SYMBOLS].reverse(), symbols: SYMBOLS.length + FUNDS.length });
  });
  it('a symbol that is not on the list of record, or a file read through another night, stops it', () => {
    const odd = path.join(root, 'odd.ndjson');
    writeFileSync(odd, savedFileOf(barsOf(), { extra: [{ c: 'dailyBars', id: 'ZZZZ_2026', data: { symbol: 'ZZZZ', bars: {}, splits: {} } }] }));
    expect(() => scopeOf(odd)).toThrow(/ZZZZ is not on the list of record/);
    const other = path.join(root, 'other.ndjson');
    writeFileSync(other, savedFileOf(barsOf(), { lastNight: '2026-12-21' }));
    expect(() => scopeOf(other)).toThrow(/not read through 2026-12-18/);
    expect(LAST_NIGHT).toBe('2026-12-18');
  });
  it('the run: three processes give the same tally, in a new folder holding two files and nothing else; it writes over no run', async () => {
    const out = path.join(root, 'run');
    const lines = [];
    const result = await main(['--input', file, '--out', out, '--processes', '3'], (line) => lines.push(line));
    expect(result.tally).toEqual(TALLY);
    expect(result).toMatchObject({
      version: 'trade-sizing-count/v1', computedAt: COMPUTED_AT, nights: 145, options: ['low', 'standard'], costCases: COST_CASES, book: { equityUsd: 100000, positions: 0 },
      source: { file: 'made-up.ndjson', bytes: Buffer.byteLength(text), lastNight: '2026-12-18' },
      planned: { tf1: { nights: 145 }, dv1: { nights: 145 }, ct1: { nights: 145 } },
    });
    // the run's planned nights are for every family the scan registers, in its order, and for no other
    expect(Object.keys(result.planned)).toEqual(['tf1', 'dv1', 'ct1']);
    expect(readdirSync(out).sort()).toEqual(['count.json', 'count.md']);
    expect(JSON.parse(readFileSync(path.join(out, 'count.json'), 'utf8'))).toEqual(JSON.parse(JSON.stringify(result)));
    expect(readFileSync(path.join(out, 'count.md'), 'utf8')).toBe(reportOf(result));
    expect(lines[0]).toBe(`made-up.ndjson: ${SYMBOLS.length + FUNDS.length} symbols, 8 stocks, 145 nights through 2026-12-18`);
    expect(lines[1]).toBe('counting in 3 processes');
    // a second run into the same folder is refused before anything is read, and the first run's files are as they were
    const before = readFileSync(path.join(out, 'count.json'), 'utf8');
    await expect(main(['--input', file, '--out', out], quiet)).rejects.toThrow(/EEXIST/);
    expect(readFileSync(path.join(out, 'count.json'), 'utf8')).toBe(before);
    expect(readdirSync(out).sort()).toEqual(['count.json', 'count.md']);
  });
  it('a process that fails stops the run: no count is written', async () => {
    const bad = path.join(root, 'bad-worker.mjs');
    writeFileSync(bad, 'process.exit(3);\n');
    const out = path.join(root, 'failed-run');
    await expect(main(['--input', file, '--out', out, '--processes', '2'], quiet, { worker: bad })).rejects.toThrow(/a process ended with 3/);
    expect(readdirSync(out)).toEqual(['parts']);
    // the second of two fails and the first ends well: still no count, and the failure is the one named
    const second = path.join(root, 'second-fails.mjs');
    writeFileSync(second, 'if (process.argv[2].endsWith(\'job-1.json\')) process.exit(3);\n');
    const secondOut = path.join(root, 'second-fails-run');
    await expect(main(['--input', file, '--out', secondOut, '--processes', '2'], quiet, { worker: second })).rejects.toThrow(/a process ended with 3/);
    expect(readdirSync(secondOut)).toEqual(['parts']);
  });
  it('the run hands the tables each family\'s own planned nights, where they differ', async () => {
    const late = path.join(root, 'late-run.ndjson');
    writeFileSync(late, savedFileOf(barsOf(), { partial: [at(0), at(1)] }));
    const result = await main(['--input', late, '--out', path.join(root, 'late-run'), '--processes', '1'], quiet);
    expect(result.planned).toEqual({ tf1: { nights: 89, first: at(56), last: LAST }, dv1: { nights: 93, first: at(52), last: LAST }, ct1: { nights: 89, first: at(56), last: LAST } });
  });
  it('the run\'s arguments: the file, a new folder, and from 1 to 8 processes', () => {
    expect(argsOf(['--input', 'a', '--out', 'b'])).toEqual({ input: 'a', out: 'b', processes: 6 });
    expect(argsOf(['--out', 'b', '--processes', '8', '--input', 'a'])).toEqual({ input: 'a', out: 'b', processes: 8 });
    for (const argv of [[], ['--input', 'a'], ['--out', 'b'], ['--input', 'a', '--out', 'b', '--processes', '9'], ['--input', 'a', '--out', 'b', '--processes', '0'], ['--input', 'a', '--out', 'b', '--processes', '2.5'], ['--input', 'a', '--out', 'b', '--outcomes', 'yes'], ['--input', 'a', '--out']]) {
      expect(() => argsOf(argv), JSON.stringify(argv)).toThrow(/trade-sizing-count/);
    }
  });
});

describe('the folder: one door, and no outcome named', () => {
  const FILES = ['count.mjs', 'file.mjs', 'render.mjs', 'run.mjs', 'source.mjs', 'worker.mjs'];
  const textOf = (name) => readFileSync(path.join(HERE, name), 'utf8');
  const codeOf = (name) => stripComments(textOf(name), name);
  const importsOf = (name) => importSpecifiersOf(textOf(name), name);

  it('its files are these six, this test and the made-up prices', () => {
    expect(readdirSync(HERE).sort()).toEqual(['__fixtures__', ...FILES, 'count.test.js'].sort());
    expect(readdirSync(path.join(HERE, '__fixtures__'))).toEqual(['world.mjs']);
  });
  it('each file imports its neighbours, Node\'s own modules and the door; only the door reaches outside the folder', () => {
    expect(Object.fromEntries(FILES.filter((f) => f !== 'source.mjs').map((f) => [f, importsOf(f)]))).toEqual({
      'count.mjs': ['./source.mjs'],
      'file.mjs': ['node:path', './count.mjs', './source.mjs'],
      'render.mjs': ['./count.mjs'],
      'run.mjs': ['node:child_process', 'node:fs', 'node:path', 'node:url', './count.mjs', './file.mjs', './render.mjs', './source.mjs'],
      'worker.mjs': ['node:fs', './file.mjs'],
    });
    for (const f of [...FILES, '__fixtures__/world.mjs']) expect(opaqueImportsOf(textOf(f), f), f).toEqual([]);
    expect(importsOf('__fixtures__/world.mjs')).toEqual(['../source.mjs']);
  });
  it('the door: the measurement\'s loader, the nightly prices\' functions, the scan\'s plan and gate, the book\'s constants and the rule', async () => {
    expect(importsOf('source.mjs')).toEqual([
      '../setup-scan-2026/files.mjs',
      '../setup-scan-2026/offline.mjs',
      '../../../api/_utils/dailyBars/facts.js',
      '../../../api/_utils/dailyBars/factsRun.js',
      '../../../api/_utils/setupScan/families.js',
      '../../../api/_utils/setupScan/gate.js',
      '../../../api/_utils/setupScan/source.js',
      '../../../api/_utils/mandateConfig.js',
      '../../../api/_utils/practiceField/constants.js',
      '../../../api/_utils/practiceField/tradeSizing.js',
    ]);
    expect(Object.keys(await import('./source.mjs')).sort()).toEqual([
      'FAMILIES', 'IDEA_BOOK_STARTING_CAPITAL_USD', 'LIST_VERSION', 'MANDATE_FRICTION_TIERS', 'MONEY_ANSWERS', 'TRADE_SIZING_VERSION',
      'dollarVolumeOf', 'hashOf', 'historyOf', 'kindOf', 'loadFile', 'offlineDb', 'rankSwings', 'readHistories', 'readNightAnswers', 'sectorFundOf', 'sessionsBack', 'sizeTradeOf', 'splitAnswerAt', 'symbolFactsOf',
      'windowOf', 'windowRefusalOf',
    ]);
    // the door is a list of names passed on: no code of its own
    expect(codeOf('source.mjs').replace(/export \{[^}]*\} from '[^']+';/g, '').trim()).toBe('');
  });
  it('nothing that holds or makes an outcome is named: not the scan\'s ending, its fill check or its price sources, not the measurement\'s cases, rows or summary', () => {
    const OUTCOME = /ending|stageB|priceSources|fence|fillCheck\b|summary|parity|cases\.ndjson|rows\.ndjson|live\.mjs|read\.mjs|compute\.mjs|setup-scan-2026\/(?!files\.mjs|offline\.mjs)/i;
    for (const f of FILES) {
      // the one place the plan's own lists of what it followed are named: to stop the count if one is ever not empty
      const code = codeOf(f).replace('fillChecks: plan.fillChecks, endings: plan.endings', '');
      expect(OUTCOME.test(code), f).toBe(false);
    }
    for (const planted of ["import { endingOf } from '../../../api/_utils/setupScan/ending.js';", "readFileSync('run/cases.ndjson')", "import x from '../setup-scan-2026/compute.mjs';", "import x from '../setup-scan-2026/source.mjs';", 'const s = summaryOf(cases);']) expect(OUTCOME.test(planted), planted).toBe(true);
    // every plan is asked for no outcome, in so many words
    const asked = codeOf('count.mjs').match(/outcomes\s*:\s*[\w!]+/g);
    expect(asked).toEqual(['outcomes: false', 'outcomes: false']);
    expect(codeOf('count.mjs').match(/\.plan\(/g)).toHaveLength(2);
    for (const f of FILES.filter((x) => x !== 'count.mjs')) expect(/outcomes|\.plan\(/.test(codeOf(f)), f).toBe(false);
  });
  it('the count and its tables are pure; only the run and its worker write, into the folder they are given; nothing reaches a store, a network or a clock', () => {
    for (const f of ['count.mjs', 'render.mjs', 'source.mjs']) expect(/\bnode:|\bprocess\b|\bDate\b|Math\.random|\bfetch\b|console\./.test(codeOf(f)), f).toBe(false);
    for (const f of FILES) expect(/firebase|firestore|getAdminDb|\bfetch\b|https?:|process\.env|Math\.random|new Date\b|console\./.test(codeOf(f)), f).toBe(false);
    // the run's one clock is its own stopwatch, said at the end and kept in no file
    expect(FILES.filter((f) => /Date\.now/.test(codeOf(f)))).toEqual(['run.mjs']);
    expect(codeOf('run.mjs').match(/Date\.now\(\)/g)).toHaveLength(2);
    // every write makes a new file and fails on one that is there
    const writes = (f) => [...codeOf(f).matchAll(/\b(writeFileSync|mkdirSync|unlinkSync|rmdirSync|appendFileSync|rmSync|renameSync|openSync|writeSync|createWriteStream)\(/g)].map((m) => m[1]).sort();
    expect(Object.fromEntries(FILES.map((f) => [f, writes(f)]))).toEqual({
      'count.mjs': [], 'file.mjs': [], 'render.mjs': [], 'source.mjs': [],
      'run.mjs': ['mkdirSync', 'mkdirSync', 'rmdirSync', 'unlinkSync', 'unlinkSync', 'writeFileSync', 'writeFileSync', 'writeFileSync'],
      'worker.mjs': ['writeFileSync'],
    });
    for (const f of ['run.mjs', 'worker.mjs']) expect(codeOf(f).match(/writeFileSync\([^;]*;/g).every((call) => call.includes("{ flag: 'wx' }")), f).toBe(true);
  });
});
