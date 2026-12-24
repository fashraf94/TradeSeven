// api/_utils/practiceField/tradeSizing.test.js
//
// Beta task 6.2, session 1: how much paper money a setup may take (tradeSizing.js), at the choice. The worked examples
// of the accepted Phase 0 report and Astra's example of 23 Dec 2026, on figures worked by hand; one fixture for every
// "Follow it only" reason; what is stated and never blocks; the rounding at its edges; and the rows that hold that
// nothing the app runs imports the rule yet. The four properties are in tradeSizing.properties.test.js.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf } from '../filmRoom/__fixtures__/jsSource.js';
import { MANDATE_FRICTION_TIERS } from '../mandateConfig.js';
import { executedPriceFor } from '../mandateExecution.js';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { MIN_LEG_USD } from './constants.js';
import { costFractionOf, costTierOf, isCostTier, modelledSaleProceeds } from './fills.js';
import { shareCeilCents, shareLimitCents } from './money.js';
import {
  sizeTradeOf, plannedPositionOf, TRADE_SIZING_VERSION, RISK_OPTIONS, SIZING_SHARES, DAILY_VOLUME_ONE_IN, DAILY_VOLUME_SESSIONS, FALL_BASIS,
  LIMIT_ORDER, MEASURES, FILL_ONLY_LIMITS, MONEY_ANSWERS, LOCKED_REASON, FOLLOW_ONLY_REASONS, STATED, PLAN_HEALTH, POSITION_STATES, EXACT_EQUITY_CENTS,
} from './tradeSizing.js';
import {
  SIGNAL, NIGHT_BEFORE, ENTRY, DUE, SALE, DAY_AFTER_SALE, TIERS, FOLLOW_ONLY_CASES,
  sizingInput, outOfRangeInput, emptyBook, bookBeside, astraBook, position, pullbackBars,
  ratio, whole, times, microWithin, centsDown, centsUp,
} from './__fixtures__/tradeSizingCases.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');

const size = (change = {}) => sizeTradeOf({ ...sizingInput(), ...change });
const limitOf = (answer, id) => answer.limits.find((l) => l.id === id);
const codesOf = (answer) => answer.money.reasons.map((r) => r.code);
const MID = costFractionOf(TIERS.mid);

describe('the worked example: the scan\'s pullback on an empty book of 100,000, mid-size cost', () => {
  it('standard plans to lose two thirds of 1%: 74.726616 shares, 7,510.05 in the position', () => {
    const a = size();
    expect(a.money).toEqual({ answer: 'sized', reasons: [] });
    expect(a.setup).toEqual({ found: true, id: `${SIGNAL}_FIXT_tf1`, symbol: 'FIXT', session: SIGNAL, family: 'tf1' });
    expect(a.option).toEqual({ id: 'standard', share: { num: 2, den: 300 }, budgetUsd: 666.67 });
    // entry: the price paid, 100.40 × 1.001
    expect(a.entry).toEqual({ price: 100.4 * (1 + 0.001), mark: 100.4, basis: 'signal_close', session: ENTRY, costFraction: 0.001 });
    expect(a.entry.price).toBeCloseTo(100.5004, 10);
    // the loss of a share: 3.7545 to the stop + 3.0564 of range + 2.010008 for the worst fall + 0.1005004 to sell
    expect(a.perShare.usd).toBeCloseTo(8.9214084, 10);
    expect(a.perShare.parts.toStop).toBeCloseTo(3.7545, 10);
    expect(a.perShare.parts.atr14).toBe(3.0564);
    expect(a.perShare.parts.overnight).toBeCloseTo(2.010008, 10);
    expect(a.perShare.parts.cost).toBeCloseTo(0.1005004, 10);
    expect(a.perShare.allowance).toBeCloseTo(5.1669084, 10);
    expect(a.perShare.fall).toMatchObject({ basis: 'close_to_low', date: '2026-06-08', sessions: 60 });
    expect(a.perShare.fall.value).toBeCloseTo(0.02, 10);
    expect(a.perShare).toMatchObject({ costTier: 'mid', costFraction: 0.001 });
    // 666.666… ÷ 8.9214084 = 74.7266169…, rounded DOWN
    expect(a.size).toEqual({ shares: 74.726616, microShares: 74_726_616, usd: 7510.05, plannedLossUsd: 666.67, toStopUsd: 280.56, stressedLossUsd: 666.67 });
    expect(a.binding).toBe('budget');
    expect(a.bindingAll).toEqual(['budget']);
    expect(a.stop).toEqual({ price: 96.7459, distance: 3.6541 / 100.4, side: 'inside', forBook: 3.6541 / 100.4, tie: null });
    expect(a.target).toEqual({ price: 108.4, check: 'passed' });
    expect(a.stated).toEqual([]);
  });

  it('low plans to lose one third of 1%: 37.363308 shares, 3,755.03 in the position', () => {
    const a = size({ option: 'low' });
    expect(a.option).toEqual({ id: 'low', share: { num: 1, den: 300 }, budgetUsd: 333.33 });
    expect(a.size).toEqual({ shares: 37.363308, microShares: 37_363_308, usd: 3755.03, plannedLossUsd: 333.33, toStopUsd: 140.28, stressedLossUsd: 333.33 });
    expect(a.binding).toBe('budget');
  });

  it('high is never offered: locked, with its reason, and no number at all', () => {
    const a = size({ option: 'high' });
    expect(a.money).toEqual({ answer: 'locked', reasons: [{ code: LOCKED_REASON, option: 'high', because: 'not_offered_in_this_release' }] });
    expect(a.setup.found).toBe(true);
    expect(a.option).toEqual({ id: 'high', share: { num: 3, den: 300 }, budgetUsd: null });
    for (const key of ['entry', 'stop', 'target', 'perShare', 'size', 'limits', 'binding', 'inputs']) expect(a[key], key).toBeNull();
    // even a high that every other check would refuse says only that it is locked
    expect(size({ option: 'high', health: { state: 'broken' } }).money.answer).toBe('locked');
  });

  it('two answers, never one: with no setup, money is not asked', () => {
    for (const setup of [null, undefined, 'a setup']) {
      const a = sizeTradeOf({ ...sizingInput(), setup });
      expect(a.setup).toEqual({ found: false, id: null, symbol: null, session: null, family: null });
      expect(a.money).toEqual({ answer: 'not_asked', reasons: [] });
      expect(a.size).toBeNull();
    }
    expect(sizeTradeOf().money.answer).toBe('not_asked');
    // and a setup that takes no money is still a setup
    expect(size({ health: { state: 'broken' } })).toMatchObject({ setup: { found: true }, money: { answer: 'follow_only' } });
  });

  it('every limit\'s ceiling on the example, in the fixed order: the budget binds', () => {
    const a = size();
    expect(a.limits.map((l) => l.id)).toEqual(LIMIT_ORDER);
    const row = (id) => { const { shares, limitUsd, usedUsd, roomUsd, role, appliesAt } = limitOf(a, id); return { shares, limitUsd, usedUsd, roomUsd, role, appliesAt }; };
    const atChoice = (shares, limitUsd, role = 'limit') => ({ shares, limitUsd, usedUsd: 0, roomUsd: limitUsd, role, appliesAt: 'choice' });
    expect(row('budget')).toEqual(atChoice(74.726616, 666.67));
    expect(row('cash_kept_free')).toEqual(atChoice(895.518823, 90000)); // 90,000 ÷ 100.5004
    expect(row('planned_risk')).toEqual(atChoice(336.269775, 3000)); // 3,000 ÷ 8.9214084
    expect(row('stop_distance')).toEqual(atChoice(2130.776401, 8000, 'measure')); // 8,000 ÷ 3.7545
    expect(row('joint_stressed_loss')).toEqual(atChoice(896.719401, 8000)); // 8,000 ÷ 8.9214084
    expect(row('single_position')).toEqual(atChoice(199.004183, 20000)); // 20,000 ÷ 100.5004
    expect(row('daily_volume')).toEqual(atChoice(970.642902, 97550)); // 97,550 ÷ 100.5004
    // the opening half hour cannot be known the night before: listed, applied at the fill only
    expect(limitOf(a, 'opening_volume')).toEqual({ id: 'opening_volume', role: 'limit', appliesAt: 'fill', shares: null, limitUsd: null, usedUsd: null, roomUsd: null, perShareUsd: null, microShares: null });
    expect(limitOf(a, 'budget').perShareUsd).toBe(a.perShare.usd);
    expect(limitOf(a, 'single_position').perShareUsd).toBe(a.entry.price);
    expect(limitOf(a, 'stop_distance').perShareUsd).toBeCloseTo(3.7545, 12);
    expect(a.inputs).toEqual({
      book: { equityUsd: 100000, freeCashUsd: 100000, marksSession: SIGNAL, positions: 0 },
      dollarVolume: { value: 97_550_000, from: pullbackBars()[19].date, to: SIGNAL },
      bars: { from: pullbackBars()[60].date, to: SIGNAL },
    });
  });

  it('the price paid is the engine\'s own price for a buy, at every cost tier; a costlier tier buys fewer shares', () => {
    const sizes = [];
    for (const name of ['mega', 'large', 'mid', 'small']) {
      const { slippageBps, spreadProxyBps } = MANDATE_FRICTION_TIERS[name];
      expect(TIERS[name]).toEqual({ capTier: name, slippageBps, spreadProxyBps }); // the fixture's tiers are the engine's
      const a = size({ cost: { tier: TIERS[name], known: true } });
      expect(a.entry.price, name).toBe(executedPriceFor('BUY', 100.4, TIERS[name]));
      expect(a.entry.costFraction, name).toBe((slippageBps + spreadProxyBps) / 10000);
      // the selling cost is charged on the price paid, as plannedLoss.js writes it
      expect(a.perShare.parts.cost, name).toBe(a.entry.price * a.entry.costFraction);
      // the budget's ceiling, worked a second way: equity × 2/300 ÷ the loss of a share, down to six decimals
      expect(BigInt(a.size.microShares), name).toBe(microWithin(times(whole(10_000_000, 100), whole(2, 300)), ratio(a.perShare.usd)));
      sizes.push(a.size.microShares);
    }
    expect(sizes).toEqual([75_935_753, 75_586_397, 74_726_616, 73_063_223]);
  });

  it('the loss of a share is plannedLoss.js\'s own sum, nothing rounded, on g worked here from the 61 bars', () => {
    const bars = pullbackBars();
    let g = 0;
    for (let i = 0; i < 60; i += 1) g = Math.max(g, 1 - bars[i].low / bars[i + 1].close);
    const a = size();
    const paid = 100.4 * (1 + MID);
    expect(a.perShare.fall.value).toBe(g);
    expect(a.perShare.usd).toBe(paid - 96.7459 + 3.0564 + paid * g + paid * MID);
    expect(a.perShare.usd).not.toBe(8.9214084); // floating point, as written: the last digits are kept
  });
});

describe('Astra\'s example (23 Dec 2026): four positions bought at 100, stop 95, 3.80 of allowance, now at 119', () => {
  const a = size({ book: astraBook() });
  const used = (id) => { const { limitUsd, usedUsd, roomUsd } = limitOf(a, id); return { limitUsd, usedUsd, roomUsd }; };

  it('planned risk 2,640 against 3,171; distance to stops 7,200 against 8,456; joint stressed loss 8,340 against 8,456', () => {
    expect(a.inputs.book).toEqual({ equityUsd: 105700, freeCashUsd: 70000, marksSession: SIGNAL, positions: 4 });
    expect(used('planned_risk')).toEqual({ limitUsd: 3171, usedUsd: 2640, roomUsd: 531 });
    expect(used('stop_distance')).toEqual({ limitUsd: 8456, usedUsd: 7200, roomUsd: 1256 });
    expect(used('joint_stressed_loss')).toEqual({ limitUsd: 8456, usedUsd: 8340, roomUsd: 116 });
  });

  it('116 of stressed loss is left for the next trade: it is cut to 13.002431 shares, and the joint stressed loss is named', () => {
    // 116 ÷ 8.9214084 = 13.00243…; the budget alone (704.67) would have allowed 78.986033
    expect(limitOf(a, 'budget')).toMatchObject({ shares: 78.986033, limitUsd: 704.67 });
    expect(a.size).toMatchObject({ shares: 13.002431, microShares: 13_002_431, stressedLossUsd: 116, plannedLossUsd: 116 });
    expect(a.binding).toBe('joint_stressed_loss');
    expect(a.bindingAll).toEqual(['joint_stressed_loss']);
    // the two totals are never added together: each is held to its own 8%
    expect(limitOf(a, 'stop_distance').shares).toBe(334.531895); // 1,256 ÷ 3.7545
  });

  it('the joint stressed loss is always at least as tight as the distance to stops, so the measure is never the one named', () => {
    for (const book of [emptyBook(), astraBook(), bookBeside({ standard: 4 }), bookBeside({ standard: 2, low: 1 })]) {
      const b = size({ book });
      expect(limitOf(b, 'joint_stressed_loss').microShares).toBeLessThanOrEqual(limitOf(b, 'stop_distance').microShares);
      expect(b.binding).not.toBe('stop_distance');
    }
    expect(MEASURES).toEqual(['stop_distance']);
  });
});

describe('beside open positions and plans already chosen', () => {
  it('two standard positions open: the budget still binds; each joint limit shows what is used', () => {
    const a = size({ book: bookBeside({ standard: 2 }) });
    expect(a.size.shares).toBe(74.726616);
    expect(limitOf(a, 'cash_kept_free')).toMatchObject({ shares: 746.265686, limitUsd: 75000 }); // 85,000 free less the 10,000 floor
    expect(limitOf(a, 'planned_risk')).toMatchObject({ shares: 186.818036, usedUsd: 1333.32, roomUsd: 1666.68 });
    expect(limitOf(a, 'stop_distance')).toMatchObject({ shares: 1970.968171, usedUsd: 600, roomUsd: 7400 });
    expect(limitOf(a, 'joint_stressed_loss')).toMatchObject({ usedUsd: 1333.32, roomUsd: 6666.68 });
  });

  it('four standard positions open: 333.36 of planned risk is left, so standard is cut to 37.366297 shares', () => {
    const a = size({ book: bookBeside({ standard: 4 }) });
    expect(limitOf(a, 'planned_risk')).toMatchObject({ limitUsd: 3000, usedUsd: 2666.64, roomUsd: 333.36, shares: 37.366297 });
    expect(a.size).toMatchObject({ shares: 37.366297, usd: 3755.33, plannedLossUsd: 333.36 });
    expect(a.binding).toBe('planned_risk');
    // low fits under what is left, so the budget binds it
    expect(size({ book: bookBeside({ standard: 4 }), option: 'low' })).toMatchObject({ binding: 'budget', size: { shares: 37.363308 } });
  });

  it('four standard and one low: three cents are left, under the book\'s smallest leg: Follow it only, naming the limit', () => {
    const a = size({ book: bookBeside({ standard: 4, low: 1 }) });
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'planned_risk', limits: ['planned_risk'] }] });
    expect(limitOf(a, 'planned_risk')).toMatchObject({ usedUsd: 2999.97, roomUsd: 0.03, shares: 0.003362 });
    expect(a.size).toBeNull();
    expect(MIN_LEG_USD).toBe(1);
  });

  it('the smallest leg is one dollar at the price paid: just under it is no room, just over it is a size', () => {
    // planned risk left: 0.09 → 0.010088 shares = 1.0138 dollars; 0.08 → 0.008967 shares = 0.9012 dollars
    const beside = (plannedLossPerShare) => size({ book: { ...bookBeside({ standard: 4 }), positions: [...bookBeside({ standard: 4 }).positions, position('LAST', { shares: 37.5, plannedLossPerShare })] } });
    expect(beside(8.8872)).toMatchObject({ money: { answer: 'sized' }, size: { shares: 0.010088, usd: 1.01 }, binding: 'planned_risk' }); // 333.27 used, 0.09 left
    expect(beside(8.8875)).toMatchObject({ money: { answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'planned_risk' }] }, size: null }); // 333.28125 used, 0.07875 left
  });

  it('a chosen plan is counted in full by the next sizing on the same book', () => {
    const first = size();
    const plan = plannedPositionOf(first);
    expect(plan).toEqual({ id: `${SIGNAL}_FIXT_tf1`, symbol: 'FIXT', state: 'chosen', shares: 74.726616, stop: 96.7459, price: first.entry.price, plannedLossPerShare: first.perShare.usd, allowancePerShare: first.perShare.allowance });
    const next = sizingInput();
    next.setup.id = `${SIGNAL}_OTHR_tf1`;
    next.setup.symbol = 'OTHR';
    next.book = { equityCents: 10_000_000, freeCashCents: 10_000_000 - 751_005, marksSession: SIGNAL, positions: [plan] };
    const second = sizeTradeOf(next);
    expect(limitOf(second, 'planned_risk').usedUsd).toBe(first.size.plannedLossUsd);
    expect(limitOf(second, 'stop_distance').usedUsd).toBe(first.size.toStopUsd);
    expect(limitOf(second, 'joint_stressed_loss').usedUsd).toBe(first.size.stressedLossUsd);
    expect(second.size.shares).toBe(74.726616);
    // an answer with no size is no plan
    for (const refused of [size({ option: 'high' }), size({ health: { state: 'broken' } }), sizeTradeOf(), null]) expect(plannedPositionOf(refused)).toBeNull();
  });

  it('when rising prices alone take the book over a limit, more risk is refused and nothing is sold', () => {
    // Astra's four positions at 125: equity 107,500; joint stressed loss 300 × 33.80 = 10,140 against 8,600
    const book = astraBook();
    for (const p of book.positions) p.price = 125;
    book.equityCents = 10_750_000;
    const a = size({ book });
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'joint_stressed_loss', limits: ['stop_distance', 'joint_stressed_loss'] }] });
    expect(limitOf(a, 'joint_stressed_loss')).toMatchObject({ limitUsd: 8600, usedUsd: 10140, roomUsd: -1540, shares: 0 });
    expect(limitOf(a, 'stop_distance')).toMatchObject({ limitUsd: 8600, usedUsd: 9000, roomUsd: -400, shares: 0 });
    expect(a.size).toBeNull();
    expect(JSON.stringify(a)).not.toMatch(/sell|sale|reduce/i);
  });

  it('a position below its stop keeps its allowance; each share\'s stressed loss is capped at its price', () => {
    const one = (fields) => size({ book: { equityCents: 10_000_000, freeCashCents: 9_000_000, marksSession: SIGNAL, positions: [position('P', { shares: 100, ...fields })] } });
    const below = one({ price: 90, stop: 95, plannedLossPerShare: 8.8, allowancePerShare: 3.8 });
    expect(limitOf(below, 'stop_distance').usedUsd).toBe(0); // never below zero
    expect(limitOf(below, 'joint_stressed_loss').usedUsd).toBe(380); // 100 × 3.80
    expect(limitOf(below, 'planned_risk').usedUsd).toBe(880); // fixed at admission
    const capped = one({ price: 2, stop: 1.5, plannedLossPerShare: 5.5, allowancePerShare: 5 });
    expect(limitOf(capped, 'stop_distance').usedUsd).toBe(50); // 100 × 0.50
    expect(limitOf(capped, 'joint_stressed_loss').usedUsd).toBe(200); // 100 × 2.00, not 100 × 5.50
  });

  it('a plan chosen and not filled counts at its planned price paid, exactly as an open position does at its mark', () => {
    const book = (state) => ({ equityCents: 10_000_000, freeCashCents: 9_000_000, marksSession: SIGNAL, positions: [position('P', { state })] });
    expect(size({ book: book('chosen') }).limits).toEqual(size({ book: book('open') }).limits);
    expect(POSITION_STATES).toEqual(['open', 'chosen']);
  });
});

describe('Follow it only: one fixture for every reason, each the smallest change that gives that reason and no other', () => {
  it.each(FOLLOW_ONLY_CASES.map((c) => [c.reason, c.name, c]))('%s: %s', (reason, _name, c) => {
    const input = sizingInput();
    c.change(input);
    const a = sizeTradeOf(input);
    expect(a.setup.found).toBe(true);
    expect(a.money.answer).toBe('follow_only');
    expect(codesOf(a)).toEqual([reason]);
    expect(a.size).toBeNull();
    // no ceiling is worked out unless every check passed and every input is known
    if (reason === 'no_room') expect(a.limits).not.toBeNull();
    else expect([a.limits, a.binding, a.bindingAll]).toEqual([null, null, []]);
  });

  it('size_out_of_range: a price so small in a book so large that the shares pass what a double holds', () => {
    const a = sizeTradeOf(outOfRangeInput(EXACT_EQUITY_CENTS));
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'size_out_of_range', limit: 'budget' }] });
    expect(limitOf(a, 'budget').microShares).toBeNull();
    expect(a.size).toBeNull();
  });

  it('every reason has its fixture, and the list is the rule\'s own', () => {
    expect([...FOLLOW_ONLY_CASES.map((c) => c.reason), 'size_out_of_range'].sort()).toEqual([...FOLLOW_ONLY_REASONS].sort());
    expect(new Set(FOLLOW_ONLY_REASONS).size).toBe(FOLLOW_ONLY_REASONS.length);
    expect(FOLLOW_ONLY_REASONS).toHaveLength(29);
  });

  it('each reason names the input it speaks of', () => {
    const named = {};
    for (const c of FOLLOW_ONLY_CASES) { const input = sizingInput(); c.change(input); named[c.reason] = sizeTradeOf(input).money.reasons[0].input ?? null; }
    expect(named).toMatchObject({
      option_unknown: 'option', no_levels: 'setup.levels', levels_unusable: 'setup.levels', close_check_unknown: 'setup.closeCheck', stop_band_unknown: 'setup.stopBand',
      schedule_unknown: 'setup.entrySession', plan_health_unknown: 'health.state', report_inside_hold: 'report.touches', cost_unknown: 'cost',
      fall_unknown: 'prices.fallWindow', fall_window_stale: 'prices.fallWindow', fall_window_not_trusted: 'prices.fallWindowTrusted',
      daily_volume_unknown: 'prices.dollarVolume', daily_volume_stale: 'prices.dollarVolume', book_unknown: 'book', book_marks_stale: 'book.marksSession',
      book_position_unusable: 'book.positions', planned_loss_unknown: 'setup.levels', no_room: null,
    });
  });

  it('every reason is listed, not only the first, and always in the fixed order', () => {
    const input = sizingInput();
    for (const reason of ['book_marks_stale', 'cost_unknown', 'plan_broken', 'stop_too_close', 'option_unknown', 'daily_volume_stale']) FOLLOW_ONLY_CASES.find((c) => c.reason === reason).change(input);
    const a = sizeTradeOf(input);
    expect(codesOf(a)).toEqual(['option_unknown', 'stop_too_close', 'plan_broken', 'cost_unknown', 'daily_volume_stale', 'book_marks_stale']);
    expect(a.size).toBeNull();
    // the scan's failed checks arrive in the scan's order; the answer's order is this rule's
    const both = size({ setup: { ...sizingInput().setup, closeCheck: { passed: false, failed: ['at_or_above_target', 'at_or_below_stop'], tie: null } } });
    expect(codesOf(both)).toEqual(['price_at_or_below_stop', 'price_at_or_above_target']);
  });

  it('a stop a hundredth of a cent under the price gets no size: nothing is worked out for a setup the band refused', () => {
    const input = sizingInput();
    input.setup.levels.stop = 100.3999;
    input.setup.stopBand = { side: 'below', distance: 0.0001 / 100.4, min: 0.03, max: 0.08, tie: null };
    const a = sizeTradeOf(input);
    expect(a.money).toMatchObject({ answer: 'follow_only', reasons: [{ code: 'stop_too_close', min: 0.03, max: 0.08 }] });
    expect([a.size, a.limits, a.binding]).toEqual([null, null, null]);
    expect(a.stop).toMatchObject({ side: 'below', forBook: null });
  });

  it('nothing is filled in: an unknown cost is never the widest tier, a short window is never shortened further', () => {
    const noCost = size({ cost: { tier: costTierOf({ capTier: 'unknown', slippageBps: 5, spreadProxyBps: 15 }), known: false } });
    expect([noCost.entry, noCost.perShare]).toEqual([null, null]);
    // a caller that says "known" for the engine's unknown tier is not believed
    expect(isCostTier({ capTier: 'unknown', slippageBps: 5, spreadProxyBps: 15 })).toBe(false);
    expect(codesOf(size({ cost: { tier: { capTier: 'unknown', slippageBps: 5, spreadProxyBps: 15 }, known: true } }))).toEqual(['cost_unknown']);
    expect(codesOf(size({ cost: { tier: TIERS.mid } }))).toEqual(['cost_unknown']); // nobody said it is known
    // sixty bars hold 59 falls: the 60-session window is never shortened
    const sixty = sizingInput();
    sixty.prices.fallWindow.bars = sixty.prices.fallWindow.bars.slice(0, 60);
    expect(sizeTradeOf(sixty).money.reasons).toEqual([{ code: 'fall_unknown', input: 'prices.fallWindow', because: 'too_few_sessions' }]);
    // a low missing on one session of the window is missing, never read as no fall
    const gap = sizingInput();
    gap.prices.fallWindow.bars[7].low = null;
    expect(sizeTradeOf(gap).money.reasons).toEqual([{ code: 'fall_unknown', input: 'prices.fallWindow', because: 'price_missing' }]);
    // a dollar volume over another number of sessions is not the one ruled
    const ten = sizingInput();
    ten.prices.dollarVolume.window.sessions = 10;
    expect(sizeTradeOf(ten).money.reasons).toEqual([{ code: 'daily_volume_unknown', input: 'prices.dollarVolume', because: 'not_twenty_sessions' }]);
  });

  it('stale is checked twice for the 61 bars: the end the window states, and the newest bar\'s own date', () => {
    const stated = sizingInput();
    stated.prices.fallWindow.window.to = NIGHT_BEFORE;
    expect(sizeTradeOf(stated).money.reasons).toEqual([{ code: 'fall_window_stale', input: 'prices.fallWindow', to: NIGHT_BEFORE, newest: SIGNAL }]);
    const newest = sizingInput();
    newest.prices.fallWindow.bars[0] = { ...newest.prices.fallWindow.bars[0], date: NIGHT_BEFORE };
    expect(sizeTradeOf(newest).money.reasons).toEqual([{ code: 'fall_window_stale', input: 'prices.fallWindow', to: SIGNAL, newest: NIGHT_BEFORE }]);
    // a window that ends the night AFTER is not the signal night's either
    const later = sizingInput();
    later.prices.fallWindow.window.to = ENTRY;
    expect(codesOf(sizeTradeOf(later))).toEqual(['fall_window_stale']);
  });

  it('a dollar volume that is not a positive number is unknown, never a limit of nothing', () => {
    for (const value of [0, -97_550_000, NaN, Infinity, '97550000', null, undefined]) {
      const x = sizingInput();
      x.prices.dollarVolume.value = value;
      expect(sizeTradeOf(x).money.reasons, String(value)).toEqual([{ code: 'daily_volume_unknown', input: 'prices.dollarVolume', because: 'fact_missing' }]);
    }
    expect(size({ prices: { ...sizingInput().prices, dollarVolume: undefined } }).money.reasons).toEqual([{ code: 'daily_volume_unknown', input: 'prices.dollarVolume', because: 'fact_missing' }]);
    expect(size({ prices: null }).money.reasons.map((r) => r.code)).toEqual(['fall_unknown', 'daily_volume_unknown']);
  });

  it('a cost of the whole price or more is not a cost: unknown', () => {
    const at = (slippageBps, spreadProxyBps) => size({ cost: { tier: { capTier: 'mid', slippageBps, spreadProxyBps }, known: true } });
    expect(codesOf(at(6000, 4000))).toEqual(['cost_unknown']); // 100%
    expect(codesOf(at(20000, 0))).toEqual(['cost_unknown']);
    expect(codesOf(at(-1, 2))).toEqual(['cost_unknown']);
    expect(at(0, 0)).toMatchObject({ money: { answer: 'sized' }, entry: { price: 100.4, costFraction: 0 } }); // no cost at all is a known cost
  });

  it('the scan\'s close check is believed only when it is whole: passed with a failure listed is that failure; failed with none listed is said', () => {
    const withCheck = (closeCheck) => size({ setup: { ...sizingInput().setup, closeCheck } });
    expect(codesOf(withCheck({ passed: true, failed: ['under_1_to_1'], tie: null }))).toEqual(['target_nearer_than_stop']);
    expect(withCheck({ passed: true, failed: ['under_1_to_1'], tie: null }).target.check).toBe('failed');
    for (const passed of [false, null]) expect(withCheck({ passed, failed: [], tie: null }).money.reasons, String(passed)).toEqual([{ code: 'close_check_failed', input: 'setup.closeCheck', failed: [] }]);
    for (const check of [null, {}, { passed: true }, { passed: 'yes', failed: [] }, { passed: true, failed: 'none' }]) expect(codesOf(withCheck(check)), JSON.stringify(check)).toEqual(['close_check_unknown']);
    // the same failure listed twice is said once
    expect(codesOf(withCheck({ passed: false, failed: ['no_target', 'no_target'], tie: null }))).toEqual(['no_target']);
  });

  it('the three sessions must be dates in order: the entry after the signal night, the scheduled sale not before the entry', () => {
    const withSessions = (entrySession, saleSessionIfDue) => size({ setup: { ...sizingInput().setup, entrySession, saleSessionIfDue } });
    for (const [entry, sale] of [[SIGNAL, SALE], [NIGHT_BEFORE, SALE], [ENTRY, SIGNAL], [SALE, ENTRY], ['11 Jun 2026', SALE], [ENTRY, 20260626], [ENTRY, null]]) {
      expect(withSessions(entry, sale).money.reasons, `${entry} ${sale}`).toEqual([{ code: 'schedule_unknown', input: 'setup.entrySession' }]);
    }
    expect(size({ setup: { ...sizingInput().setup, signalSession: '10 Jun 2026' } }).money.reasons.map((r) => r.code)).toContain('schedule_unknown');
    // with no schedule the report cannot be placed: it refuses for the schedule and is not also guessed at
    expect(codesOf(size({ setup: { ...sizingInput().setup, entrySession: null }, report: { known: true, touches: DUE } }))).toEqual(['schedule_unknown']);
  });

  it('the caller must say the 61 bars are trusted: saying nothing is not "trusted"', () => {
    const silent = sizingInput();
    delete silent.prices.fallWindowTrusted;
    expect(sizeTradeOf(silent).money.reasons).toEqual([{ code: 'fall_window_not_trusted', input: 'prices.fallWindowTrusted', because: 'not_said' }]);
    expect(size({ prices: { ...sizingInput().prices, fallWindowTrusted: 'yes' } }).money.reasons[0]).toMatchObject({ code: 'fall_window_not_trusted', because: 'not_said' });
  });

  it('a book is never read with a position skipped: an unusable one, an unnamed one and a name used twice all refuse', () => {
    const withPositions = (positions) => size({ book: { ...emptyBook(), positions } });
    const reasonOf = (positions) => withPositions(positions).money.reasons;
    expect(reasonOf([position('B'), position('A', { shares: 0 })])).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: ['A'], unnamed: 0 }]);
    expect(reasonOf([position('A'), position('A')])).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: ['A'], unnamed: 0 }]);
    expect(reasonOf([{ ...position('A'), id: '' }, null])).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: [], unnamed: 2 }]);
    for (const fields of [{ state: 'closed' }, { price: '100' }, { plannedLossPerShare: 0 }, { allowancePerShare: -1 }, { shares: 0.0000004 }, { stop: Infinity }]) {
      expect(codesOf(withPositions([position('A', fields)])), JSON.stringify(fields)).toEqual(['book_position_unusable']);
    }
    // an allowance of zero is a number
    expect(withPositions([position('A', { allowancePerShare: 0 })]).money.answer).toBe('sized');
    // and the book's own fields: each is named
    expect(size({ book: null }).money.reasons).toEqual([{ code: 'book_unknown', input: 'book', because: 'book_missing' }]);
    expect(size({ book: { equityCents: -1, freeCashCents: 1.5, marksSession: SIGNAL } }).money.reasons).toEqual([{ code: 'book_unknown', input: 'book', because: 'fields', fields: ['equityCents', 'freeCashCents', 'positions'] }]);
    expect(codesOf(size({ book: emptyBook(EXACT_EQUITY_CENTS + 1) }))).toEqual(['book_unknown']);
  });

  it('a book with nothing in it, or with cash under its floor, has no room: said, with the limit', () => {
    // every limit that is a share of equity allows nothing, the measure among them; the first in the fixed order is named
    expect(size({ book: emptyBook(0) }).money.reasons).toEqual([{ code: 'no_room', limit: 'budget', limits: ['budget', 'cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position'] }]);
    // free cash of 9,999.99 is under the 10,000.00 the book keeps
    const a = size({ book: { ...emptyBook(), freeCashCents: 999_999 } });
    expect(a.money.reasons).toEqual([{ code: 'no_room', limit: 'cash_kept_free', limits: ['cash_kept_free'] }]);
    expect(limitOf(a, 'cash_kept_free')).toMatchObject({ roomUsd: -0.01, shares: 0 });
  });
});

describe('stated, never blocking', () => {
  it('ruling 9: not checked yet passes and so does holding; a check that is owed is stated and does not block', () => {
    expect(PLAN_HEALTH).toEqual(['not_checked', 'holding', 'strained', 'broken']);
    for (const state of ['not_checked', 'holding']) expect(size({ health: { state } })).toMatchObject({ money: { answer: 'sized' }, stated: [], size: { shares: 74.726616 } });
    expect(size({ health: { state: 'not_checked', checkOwed: true } })).toMatchObject({ money: { answer: 'sized' }, stated: ['plan_check_owed'], size: { shares: 74.726616 } });
    // owed is stated on a refusal too
    expect(size({ health: { state: 'strained', checkOwed: true } })).toMatchObject({ money: { answer: 'follow_only' }, stated: ['plan_check_owed'] });
    for (const state of ['Holding', 'fine', '', 'toString', undefined]) expect(codesOf(size({ health: { state } })), String(state)).toEqual(['plan_health_unknown']);
  });

  it('A8: an unknown report date is stated and does not block', () => {
    for (const report of [null, undefined, { known: false }, { known: true }, { known: true, touches: 'soon' }, { known: 'yes', touches: DUE }]) {
      expect(size({ report }), JSON.stringify(report)).toMatchObject({ money: { answer: 'sized' }, stated: ['report_date_unknown'], size: { shares: 74.726616 } });
    }
    expect(size({ report: null, health: { state: 'holding', checkOwed: true } }).stated).toEqual(STATED);
    expect(STATED).toEqual(['plan_check_owed', 'report_date_unknown']);
  });

  it('A8: a known report inside the exposure, entry session through the scheduled sale, is Follow it only; outside it, nothing is said', () => {
    const at = (touches) => size({ report: { known: true, touches } });
    for (const inside of [ENTRY, '2026-06-18', DUE, SALE]) {
      expect(at(inside).money, inside).toEqual({ answer: 'follow_only', reasons: [{ code: 'report_inside_hold', input: 'report.touches', touches: inside, from: ENTRY, through: SALE }] });
    }
    for (const outside of [NIGHT_BEFORE, SIGNAL, DAY_AFTER_SALE, '2026-07-21']) expect(at(outside), outside).toMatchObject({ money: { answer: 'sized' }, stated: [] });
  });
});

describe('ruling 6: the band is the scan\'s own answer, and a book that compares a raw number is handed the bound at a tie', () => {
  const withBand = (stopBand) => size({ setup: { ...sizingInput().setup, stopBand } });
  it('inside the band: the distance as the scan wrote it', () => {
    expect(withBand({ side: 'inside', distance: 0.0511, min: 0.03, max: 0.08, tie: null }).stop).toMatchObject({ side: 'inside', distance: 0.0511, forBook: 0.0511, tie: null });
  });
  it('exactly 3% or exactly 8%: inside, and the book is handed 0.03 or 0.08 itself whichever side the last digit fell', () => {
    for (const distance of [0.029999999999999995, 0.03, 0.030000000000000002]) {
      const a = withBand({ side: 'inside', distance, min: 0.03, max: 0.08, tie: { at: ['band_min'], agrees: distance >= 0.03 } });
      expect(a.money.answer).toBe('sized');
      expect(a.stop).toMatchObject({ side: 'inside', distance, forBook: 0.03, tie: { at: ['band_min'], agrees: distance >= 0.03 } });
    }
    for (const distance of [0.07999999999999999, 0.08, 0.08000000000000002]) {
      expect(withBand({ side: 'inside', distance, min: 0.03, max: 0.08, tie: { at: ['band_max'], agrees: distance <= 0.08 } }).stop.forBook).toBe(0.08);
    }
  });
  it('inside by the exact answer though the shown figure slipped out by its last digit: the book is handed the bound', () => {
    expect(withBand({ side: 'inside', distance: 0.08000000000000002, min: 0.03, max: 0.08, tie: { at: [], agrees: false } }).stop.forBook).toBe(0.08);
    expect(withBand({ side: 'inside', distance: 0.029999999999999995, min: 0.03, max: 0.08, tie: { at: [], agrees: false } }).stop.forBook).toBe(0.03);
  });
  it('outside the band: which side is said, the stop is never moved, and the book is handed nothing', () => {
    const close = withBand({ side: 'below', distance: 0.0247, min: 0.03, max: 0.08, tie: null });
    expect(close.money.reasons).toEqual([{ code: 'stop_too_close', input: 'setup.stopBand', min: 0.03, max: 0.08 }]);
    expect(close.stop).toEqual({ price: 96.7459, distance: 0.0247, side: 'below', forBook: null, tie: null });
    const far = withBand({ side: 'above', distance: 0.0804, min: 0.03, max: 0.08, tie: null });
    expect(far.money.reasons).toEqual([{ code: 'stop_too_far', input: 'setup.stopBand', min: 0.03, max: 0.08 }]);
    expect(far.stop).toMatchObject({ price: 96.7459, side: 'above', forBook: null });
    for (const side of ['Inside', 'near', '', 'toString']) expect(codesOf(withBand({ side, distance: 0.05 })), side).toEqual(['stop_band_unknown']);
    expect(PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE.short).toEqual({ min: 0.03, max: 0.08 });
  });
});

describe('exact arithmetic: every rounding makes the size smaller', () => {
  it('the numbers of record: 10% cash, 3% planned risk, 8% and 8%, 20% for one setup, 0.1% of daily volume; thirds of 1%', () => {
    expect(SIZING_SHARES).toEqual({ cashKeptFree: 0.10, singlePosition: 0.20, stopDistance: 0.08, plannedRisk: 0.03, jointStressedLoss: 0.08 });
    expect([DAILY_VOLUME_ONE_IN, DAILY_VOLUME_SESSIONS, FALL_BASIS]).toEqual([1000, 20, 'close_to_low']);
    expect(RISK_OPTIONS).toEqual({ low: { num: 1, den: 300, offered: true }, standard: { num: 2, den: 300, offered: true }, high: { num: 3, den: 300, offered: false } });
    // three of them are the idea book's own slots, read not restated
    expect([SIZING_SHARES.cashKeptFree, SIZING_SHARES.singlePosition, SIZING_SHARES.stopDistance]).toEqual([PRACTICE_FIELD_SLOTS.B2_CASH_FLOOR_SHARE, PRACTICE_FIELD_SLOTS.B1_SLOT_CAP_SHARE.short, PRACTICE_FIELD_SLOTS.B7_RISK_BUDGET_SHARE]);
    expect(LIMIT_ORDER).toEqual(['budget', 'cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position', 'daily_volume', 'opening_volume']);
    expect(FILL_ONLY_LIMITS).toEqual(['opening_volume']);
    expect(MONEY_ANSWERS).toEqual({ sized: 'sized', followOnly: 'follow_only', locked: 'locked', notAsked: 'not_asked' });
    expect(TRADE_SIZING_VERSION).toBe('trade-sizing/v0.1-provisional');
  });

  it('shares are rounded down once: 74.7266169 is 74.726616, never 74.726617', () => {
    const exact = (666.6666666666666 / 8.9214084) * 1e6;
    expect(Math.round(exact)).toBe(74_726_617);
    expect(size().size.microShares).toBe(74_726_616);
  });

  it('an equity of 100,000.03: each money limit goes down to the cent, the cash the book keeps goes up', () => {
    const a = size({ book: emptyBook(10_000_003) });
    expect(limitOf(a, 'single_position').limitUsd).toBe(20000); // 20,000.006 down
    expect(limitOf(a, 'planned_risk').limitUsd).toBe(3000); // 3,000.0009 down
    expect(limitOf(a, 'joint_stressed_loss').limitUsd).toBe(8000); // 8,000.0024 down
    expect(limitOf(a, 'stop_distance').limitUsd).toBe(8000);
    expect(limitOf(a, 'cash_kept_free').limitUsd).toBe(90000.02); // 100,000.03 less 10,000.01 (10,000.003 UP); a floor rounded down would leave 90,000.03
    for (const [id, share] of [['single_position', 0.20], ['planned_risk', 0.03], ['joint_stressed_loss', 0.08], ['stop_distance', 0.08]]) {
      expect(Math.round(limitOf(a, id).limitUsd * 100), id).toBe(shareLimitCents(10_000_003, share));
    }
    expect(Math.round(limitOf(a, 'cash_kept_free').limitUsd * 100)).toBe(10_000_003 - shareCeilCents(10_000_003, 0.10));
  });

  it('the budget is an exact fraction of marked equity, never a rounded dollar figure', () => {
    // 100,000.03 × 2 ÷ 300 = 666.6668666…; a budget first rounded to the cent (666.67) would buy more
    const a = size({ book: emptyBook(10_000_003) });
    const exact = microWithin(times(whole(10_000_003, 100), whole(2, 300)), ratio(a.perShare.usd));
    const fromRoundedDollars = microWithin(ratio(666.67), ratio(a.perShare.usd));
    expect(BigInt(a.size.microShares)).toBe(exact);
    expect(exact).toBeLessThan(fromRoundedDollars);
    expect(a.option.budgetUsd).toBe(666.67);
    // A1: the budget is a share of MARKED equity, not of the 100,000 a book starts with
    expect(size({ book: astraBook() }).option.budgetUsd).toBe(704.67);
  });

  it('the book\'s cent limits are exact up to the largest equity the rule takes', () => {
    for (const pct of [3, 8, 10, 20]) {
      expect(BigInt(shareLimitCents(EXACT_EQUITY_CENTS, pct / 100)), `${pct} down`).toBe(centsDown(EXACT_EQUITY_CENTS, pct));
      expect(BigInt(shareCeilCents(EXACT_EQUITY_CENTS, pct / 100)), `${pct} up`).toBe(centsUp(EXACT_EQUITY_CENTS, pct));
    }
    expect(Number.isSafeInteger(EXACT_EQUITY_CENTS * 1_000_000)).toBe(true);
    expect(Number.isSafeInteger((EXACT_EQUITY_CENTS + 1) * 1_000_000)).toBe(false);
  });

  it('the dollars an answer shows are the engine\'s rounding of exact products', () => {
    const a = size();
    // 74.726616 × 100.5004 = 7,510.0547…; × 8.9214084 = 666.66666…; × 3.7545 = 280.5610…
    expect([a.size.usd, a.size.plannedLossUsd, a.size.toStopUsd]).toEqual([7510.05, 666.67, 280.56]);
  });
});

describe('the answer\'s shape', () => {
  const KEYS = ['version', 'plannedLossVersion', 'at', 'setup', 'money', 'option', 'entry', 'stop', 'target', 'perShare', 'size', 'limits', 'binding', 'bindingAll', 'stated', 'inputs'];
  it('every answer has the same fields, and names both versions', () => {
    const answers = [size(), size({ option: 'low' }), size({ option: 'high' }), size({ setup: null }), sizeTradeOf(), size({ book: bookBeside({ standard: 4, low: 1 }) }), sizeTradeOf(outOfRangeInput(EXACT_EQUITY_CENTS))];
    for (const c of FOLLOW_ONLY_CASES) { const input = sizingInput(); c.change(input); answers.push(sizeTradeOf(input)); }
    for (const a of answers) {
      expect(Object.keys(a)).toEqual(KEYS);
      expect(a).toMatchObject({ version: 'trade-sizing/v0.1-provisional', plannedLossVersion: 'planned-loss/v0.1-provisional', at: 'choice' });
      expect(Object.values(MONEY_ANSWERS)).toContain(a.money.answer);
      expect(a.money.answer === 'sized').toBe(a.size !== null);
      expect(() => JSON.stringify(a)).not.toThrow();
    }
  });

  it('the inputs are not changed, and the same inputs give the same answer', () => {
    const freeze = (v) => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
    const input = freeze({ ...sizingInput(), book: astraBook() });
    const before = JSON.stringify(input);
    const first = sizeTradeOf(input);
    expect(JSON.stringify(input)).toBe(before);
    expect(sizeTradeOf(input)).toEqual(first);
    expect(first.money.answer).toBe('sized');
    // a refusal leaves them alone too
    const refused = freeze({ ...sizingInput(), health: { state: 'broken' }, book: { ...emptyBook(), positions: [position('A', { stop: null })] } });
    expect(() => sizeTradeOf(refused)).not.toThrow();
  });

  it('the family is the suffix of the scan\'s id, and an id of another shape names none', () => {
    const named = (id) => size({ setup: { ...sizingInput().setup, id } }).setup.family;
    expect(named(`${SIGNAL}_FIXT_dv1`)).toBe('dv1');
    expect(named(`${SIGNAL}_FIXT_`)).toBeNull();
    expect(named('something_else')).toBeNull();
    expect(named(undefined)).toBeNull();
  });
});

describe('the cost is the book\'s own: one function, exported from fills.js for this rule', () => {
  it('costFractionOf is slippage plus spread over 10,000, and a sale still uses it', () => {
    for (const [name, tier] of Object.entries(MANDATE_FRICTION_TIERS)) {
      expect(costFractionOf(tier), name).toBe((tier.slippageBps + tier.spreadProxyBps) / 10000);
      expect(executedPriceFor('BUY', 50.37, tier), name).toBe(50.37 * (1 + costFractionOf(tier)));
      expect(modelledSaleProceeds(10, 50.37, tier).rawNet, name).toBe(10 * (50.37 * (1 - costFractionOf(tier))));
    }
    expect(Object.values(MANDATE_FRICTION_TIERS).map(costFractionOf)).toEqual([0.0003, 0.0005, 0.001, 0.002, 0.002]);
  });
});

describe('nothing the app runs reads it yet (tasks 6.4 and 7.1 will)', () => {
  const SKIP = new Set(['node_modules', 'dist', 'coverage', 'docs']);
  const walk = (rel, out) => {
    for (const e of readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
      if (e.name.startsWith('.') || SKIP.has(e.name)) continue;
      const child = `${rel}/${e.name}`;
      if (e.isDirectory()) walk(child, out);
      else if (/\.(?:[cm]?js|jsx|ts|tsx)$/.test(e.name)) out.push(child);
    }
    return out;
  };
  const importers = (files) => files.filter((f) => /tradeSizing/i.test(f.text) && importSpecifiersOf(f.text, f.path).some((s) => /(?:^|\/)tradeSizing(?:\.js)?(?:[?#].*)?$/i.test(s))).map((f) => f.path).sort();
  // read once, outside a row's five seconds, as the planned-loss row does
  const files = ['api', 'src', 'scripts', 'test'].flatMap((top) => walk(top, [])).map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') }));
  const text = readFileSync(path.join(HERE, 'tradeSizing.js'), 'utf8');
  const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('its only importers are its two test files', () => {
    expect(files.length).toBeGreaterThan(1000);
    expect(importers(files)).toEqual(['api/_utils/practiceField/tradeSizing.properties.test.js', 'api/_utils/practiceField/tradeSizing.test.js']);
  });
  it('the scan sees each way in: a plain import, a re-export and a dynamic import; a comment is not one', () => {
    const f = (t) => importers([{ path: 'api/x.js', text: t }]);
    expect(f("import { sizeTradeOf } from './_utils/practiceField/tradeSizing.js';")).toHaveLength(1);
    expect(f("export * from './tradeSizing.js';")).toHaveLength(1);
    expect(f("const m = await import('./tradeSizing.js');")).toHaveLength(1);
    expect(f('// see tradeSizing.js\nexport const a = 1;')).toHaveLength(0);
  });
  it('it imports these seven files and no other, and its code names no clock, chance, process or network', () => {
    expect(importSpecifiersOf(text, 'tradeSizing.js')).toEqual([
      '../../../src/data/practiceFieldSlots.js', '../mandateRounding.js', '../setupEvaluator/evidenceValues.js', './constants.js', './fills.js', './money.js', './plannedLoss.js',
    ]);
    const REACH = /\b(?:Date|random|performance|process|globalThis|fetch|console|setTimeout|require)\b/;
    expect(code(text)).not.toMatch(REACH);
    expect(code(text.replace('  const answer = blankAnswer();', '  if (Date.now() < 0) return null;\n  const answer = blankAnswer();'))).toMatch(REACH); // planted
  });
  it('it has no rounding call of its own, so it can join the money path with no entry in the rounding scan', () => {
    const RAW_ROUNDING = /Math\.round\s*\(|Math\.floor\s*\(|Math\.ceil\s*\(|\.toFixed\s*\(/;
    expect(text).not.toMatch(RAW_ROUNDING);
    expect(`${text}\nconst n = Math.floor(1.5);`).toMatch(RAW_ROUNDING); // planted
    // and it never names the engine's price function or calls a fill (exits.test.js holds the folder to that)
    expect(code(text)).not.toMatch(/\b(?:executedPriceFor|executeIdeaFill|computeExecution)\b/);
  });
  it('the plan\'s four health states are the plan check\'s own, read from its file (nothing outside that folder may import it)', () => {
    const model = readFileSync(path.join(ROOT, 'api/_utils/planChecks/model.js'), 'utf8');
    const listed = /export const PLAN_HEALTH_STATES = Object\.freeze\(\[([^\]]+)\]\);/.exec(model);
    expect(listed).not.toBeNull();
    expect(listed[1].split(',').map((s) => s.trim().replace(/^'|'$/g, ''))).toEqual([...PLAN_HEALTH]);
  });
});
