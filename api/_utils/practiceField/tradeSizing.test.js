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
import { importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import { MANDATE_FRICTION_TIERS } from '../mandateConfig.js';
import { executedPriceFor } from '../mandateExecution.js';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { MIN_LEG_USD } from './constants.js';
import { costFractionOf, costTierOf, isCostTier, modelledSaleProceeds } from './fills.js';
import { shareCeilCents, shareLimitCents, toMicroShares } from './money.js';
import {
  sizeTradeOf, plannedPositionOf, TRADE_SIZING_VERSION, RISK_OPTIONS, SIZING_SHARES, DAILY_VOLUME_ONE_IN, DAILY_VOLUME_SESSIONS, FALL_BASIS,
  LIMIT_ORDER, MEASURES, FILL_ONLY_LIMITS, MONEY_ANSWERS, LOCKED_REASON, FOLLOW_ONLY_REASONS, STATED, PLAN_HEALTH, POSITION_STATES, EXACT_EQUITY_CENTS,
} from './tradeSizing.js';
import {
  SIGNAL, NIGHT_BEFORE, ENTRY, DUE, SALE, DAY_AFTER_SALE, TIERS, FOLLOW_ONLY_CASES,
  sizingInput, outOfRangeInput, notHandedBackInput, roundInput, emptyBook, bookBeside, astraBook, position, pullbackBars, sessionsBack,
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
    for (const setup of [null, undefined]) {
      const a = sizeTradeOf({ ...sizingInput(), setup });
      expect(a.setup).toEqual({ found: false, id: null, symbol: null, session: null, family: null });
      expect(a.money).toEqual({ answer: 'not_asked', reasons: [] });
      expect(a.size).toBeNull();
    }
    // asked with nothing at all, the rule answers the same and does not throw
    for (const asked of [undefined, null, 'a question', 7]) expect(sizeTradeOf(asked).money, String(asked)).toEqual({ answer: 'not_asked', reasons: [] });
    // and a setup that takes no money is still a setup
    expect(size({ health: { state: 'broken' } })).toMatchObject({ setup: { found: true }, money: { answer: 'follow_only' } });
  });

  it('something handed in as a setup that is not the scan\'s record is a setup this rule cannot read: no money, said', () => {
    for (const setup of ['a setup', 7, true]) {
      const a = sizeTradeOf({ ...sizingInput(), setup });
      expect(a.setup, String(setup)).toEqual({ found: true, id: null, symbol: null, session: null, family: null });
      expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'setup_unreadable', input: 'setup', fields: ['setup'] }] });
      expect([a.size, a.limits]).toEqual([null, null]);
    }
    // a record with no name: its plan could not be told from another in the book, nor read back
    const nameless = (fields) => size({ setup: { ...sizingInput().setup, ...fields } });
    expect(nameless({ id: undefined }).money.reasons).toEqual([{ code: 'setup_unreadable', input: 'setup', fields: ['id'] }]);
    expect(nameless({ symbol: '' }).money.reasons).toEqual([{ code: 'setup_unreadable', input: 'setup', fields: ['symbol'] }]);
    const neither = nameless({ id: 12, symbol: Symbol('FIXT') });
    expect(neither.money.reasons).toEqual([{ code: 'setup_unreadable', input: 'setup', fields: ['id', 'symbol'] }]);
    expect(neither.setup).toEqual({ found: true, id: null, symbol: null, session: SIGNAL, family: null });
  });

  it('every limit\'s ceiling on the example, in the fixed order: the budget binds', () => {
    const a = size();
    expect(a.limits.map((l) => l.id)).toEqual(LIMIT_ORDER);
    const row = (id) => { const { shares, usd, limitUsd, usedUsd, roomUsd, role, appliesAt } = limitOf(a, id); return { shares, usd, limitUsd, usedUsd, roomUsd, role, appliesAt }; };
    // `usd` is the position each ceiling allows: its shares at the price paid, 100.5004
    const atChoice = (shares, usd, limitUsd, role = 'limit') => ({ shares, usd, limitUsd, usedUsd: 0, roomUsd: limitUsd, role, appliesAt: 'choice' });
    expect(row('budget')).toEqual(atChoice(74.726616, 7510.05, 666.67));
    expect(row('cash_kept_free')).toEqual(atChoice(895.518823, 90000, 90000)); // 90,000 ÷ 100.5004
    expect(row('planned_risk')).toEqual(atChoice(336.269775, 33795.25, 3000)); // 3,000 ÷ 8.9214084
    expect(row('stop_distance')).toEqual(atChoice(2130.776401, 214143.88, 8000, 'measure')); // 8,000 ÷ 3.7545
    expect(row('joint_stressed_loss')).toEqual(atChoice(896.719401, 90120.66, 8000)); // 8,000 ÷ 8.9214084
    expect(row('single_position')).toEqual(atChoice(199.004183, 20000, 20000)); // 20,000 ÷ 100.5004
    expect(row('daily_volume')).toEqual(atChoice(970.642902, 97550, 97550)); // 97,550 ÷ 100.5004
    // the opening half hour cannot be known the night before: listed, applied at the fill only
    expect(limitOf(a, 'opening_volume')).toEqual({ id: 'opening_volume', role: 'limit', appliesAt: 'fill', shares: null, usd: null, limitUsd: null, usedUsd: null, roomUsd: null, perShareUsd: null, microShares: null });
    // what one share takes of each limit: the price paid of the three that count a position's dollars, the loss of a
    // share of the two that count planned loss, the distance to the stop, and the stressed loss of a share
    for (const id of ['cash_kept_free', 'single_position', 'daily_volume']) expect(limitOf(a, id).perShareUsd, id).toBe(a.entry.price);
    for (const id of ['budget', 'planned_risk']) expect(limitOf(a, id).perShareUsd, id).toBe(a.perShare.usd);
    expect(limitOf(a, 'stop_distance').perShareUsd).toBe(3.7545); // 100.5004 less 96.7459, exactly
    expect(limitOf(a, 'joint_stressed_loss').perShareUsd).toBeCloseTo(8.9214084, 10); // 3.7545 + the allowance of 5.1669084: under the price paid, so not capped
    expect(limitOf(a, 'joint_stressed_loss').perShareUsd).toBeLessThan(a.entry.price);
    for (const l of a.limits) expect(l.microShares, l.id).toBe(l.shares === null ? null : Math.round(l.shares * 1e6));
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

  it('A5: the new trade\'s stressed loss of a share is capped at its price paid too', () => {
    // an average range of 96 a share: 3.7545 to the stop + 96 + 2.010008 + 0.1005004 is more than the 100.5004 paid
    const wide = () => { const x = sizingInput(); x.setup.levels.atr = 96; return x; };
    const alone = sizeTradeOf(wide());
    expect(alone.perShare.usd).toBeCloseTo(101.8650084, 9);
    expect(limitOf(alone, 'joint_stressed_loss')).toMatchObject({ perShareUsd: alone.entry.price, shares: 79.601673 }); // 8,000 ÷ 100.5004, not 8,000 ÷ 101.865
    expect(alone.size).toMatchObject({ shares: 6.544609, usd: 657.74, plannedLossUsd: 666.67, stressedLossUsd: 657.74 }); // the whole position, no more
    // on Astra's book, 116 of stressed loss is left: 116 ÷ 100.5004 = 1.154224 shares; uncapped it would be 1.138762
    const beside = sizeTradeOf({ ...wide(), book: astraBook() });
    expect(beside.binding).toBe('joint_stressed_loss');
    expect(beside.size).toMatchObject({ shares: 1.154224, usd: 116, stressedLossUsd: 116 });
  });

  it('exactly at a limit is within it: 100 of stressed loss left, at 10 a share, is 10 shares and not one micro-share fewer', () => {
    // round figures: close 100, stop 95, range 5, no fall, no cost, so a share plans to lose 10 and its stressed loss is 10
    const x = roundInput();
    x.book = { equityCents: 10_000_000, freeCashCents: 9_000_000, marksSession: SIGNAL, positions: [position('HELD', { shares: 100, price: 100, stop: 30, plannedLossPerShare: 15, allowancePerShare: 9 })] };
    const a = sizeTradeOf(x);
    expect(a.perShare).toMatchObject({ usd: 10, allowance: 5, parts: { toStop: 5, atr14: 5, overnight: 0, cost: 0 } });
    expect(limitOf(a, 'joint_stressed_loss')).toMatchObject({ limitUsd: 8000, usedUsd: 7900, roomUsd: 100, shares: 10 }); // the held 100 × (70 + 9)
    expect(a.size).toEqual({ shares: 10, microShares: 10_000_000, usd: 1000, plannedLossUsd: 100, toStopUsd: 50, stressedLossUsd: 100 });
    expect(a.bindingAll).toEqual(['joint_stressed_loss']);
  });

  it('the smallest leg, exactly: one dollar is a size, a hundredth of a cent under it is no room, each naming its limit', () => {
    const withVolume = (value) => { const x = roundInput(); x.prices.dollarVolume.value = value; return sizeTradeOf(x); };
    // 0.1% of 1,000 a day is 1.00, which buys 0.01 shares at 100
    expect(withVolume(1000)).toMatchObject({ money: { answer: 'sized' }, size: { shares: 0.01, usd: 1 }, binding: 'daily_volume' });
    expect(withVolume(999.99).money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'daily_volume', limits: ['daily_volume'] }] });
    // a book of one dollar: two thirds of a cent to lose buys under a thousandth of a share
    const book = roundInput();
    book.book = emptyBook(100);
    expect(sizeTradeOf(book).money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'budget', limits: ['budget'] }] });
  });

  it('the smallest leg is compared exactly: seven shares at a seventh of a dollar are a hair under one dollar, though the floating product is one', () => {
    const x = roundInput();
    const close = 1 / 7; // written 0.14285714285714285: seven of them are 0.99999999999999995
    x.setup.levels = { ...x.setup.levels, close, stop: close * 0.95, atr: close * 0.05, target: close * 1.2 };
    x.setup.stopBand = { ...x.setup.stopBand, distance: (close - close * 0.95) / close };
    x.prices.dollarVolume = { ...x.prices.dollarVolume, value: 1000 }; // one dollar of it may be taken
    const a = sizeTradeOf(x);
    expect(7 * close).toBe(1); // floating point makes it a whole dollar
    expect(a.entry.price).toBe(close); // no cost in this example: the price paid is the close
    expect(a.limits.find((l) => l.id === 'daily_volume')).toMatchObject({ microShares: 7_000_000, shares: 7 });
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'daily_volume', limits: ['daily_volume'] }] });
  });

  it('a book that already holds this setup\'s own plan gets no second size: the budget and the 20% are not handed out twice', () => {
    const first = size();
    const again = size({ book: { ...emptyBook(), freeCashCents: 10_000_000 - 751_005, positions: [plannedPositionOf(first)] } });
    expect(again.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'book_holds_this_setup', input: 'book.positions', id: `${SIGNAL}_FIXT_tf1` }] });
    expect([again.size, again.limits]).toEqual([null, null]);
    // held as an open position, the same
    expect(codesOf(size({ book: { ...emptyBook(), positions: [{ ...plannedPositionOf(first), state: 'open' }] } }))).toEqual(['book_holds_this_setup']);
    // wherever it stands in the list
    expect(codesOf(size({ book: { ...emptyBook(), positions: [position('OTHER'), position('ANOTHER'), { ...plannedPositionOf(first), state: 'open' }] } }))).toEqual(['book_holds_this_setup']);
    // and only this setup's own name: one that begins like it is another setup
    expect(size({ book: { ...emptyBook(), positions: [position(`${SIGNAL}_FIXT_tf10`), position(`${SIGNAL}_FIXT_tf`)] } }).money.answer).toBe('sized');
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

  it('size_out_of_range: a count the book\'s own share conversion would not hand back is not given either', () => {
    // 6,730,775,269.369661 shares: a double holds the count, but the book reads it back one micro-share more
    const a = sizeTradeOf(notHandedBackInput(EXACT_EQUITY_CENTS));
    expect(limitOf(a, 'budget')).toMatchObject({ microShares: 6_730_775_269_369_661, shares: 6730775269.369661 });
    expect(toMicroShares(6730775269.369661)).toBe(6_730_775_269_369_662);
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'size_out_of_range', limit: 'budget' }] });
    expect(a.size).toBeNull();
    // so the record of every size that IS given reads back as the same count
    for (const sized of [size(), size({ option: 'low' }), size({ book: astraBook() }), sizeTradeOf(roundInput())]) {
      expect(toMicroShares(plannedPositionOf(sized).shares)).toBe(sized.size.microShares);
    }
  });

  it('planned_loss_unknown says which number failed: the price paid itself, or the loss of a share', () => {
    // A close so near the largest number that the price paid, a tenth of 1% above it, is past it. No target fits above
    // such a close, so the scan's check has failed too, and both are said.
    const x = sizingInput();
    const top = Number.MAX_VALUE;
    Object.assign(x.setup.levels, { close: top * 0.9999, stop: top * 0.96, target: null, atr: top / 50 });
    x.setup.closeCheck = { passed: false, failed: ['no_target'], tie: null };
    x.setup.stopBand = { ...x.setup.stopBand, distance: (top * 0.9999 - top * 0.96) / (top * 0.9999) };
    const a = sizeTradeOf(x);
    expect(a.money.reasons).toEqual([
      { code: 'no_target', input: 'setup.closeCheck' },
      { code: 'planned_loss_unknown', input: 'setup.levels', because: 'price_paid_not_a_number' },
    ]);
    expect([a.entry, a.perShare, a.size]).toEqual([null, null, null]);
    // the fixture's prices have a price paid a number holds, and a loss of a share it does not
    const y = sizingInput();
    const made = FOLLOW_ONLY_CASES.find((c) => c.reason === 'planned_loss_unknown').change(y) ?? y;
    const b = sizeTradeOf(made);
    expect(b.money.reasons).toEqual([{ code: 'planned_loss_unknown', input: 'setup.levels', because: 'loss_not_a_number' }]);
    expect(Number.isFinite(b.entry.price)).toBe(true);
    expect(b.perShare).toBeNull();
  });

  it('every reason has its fixture, and the list is the rule\'s own', () => {
    expect([...FOLLOW_ONLY_CASES.map((c) => c.reason), 'size_out_of_range'].sort()).toEqual([...FOLLOW_ONLY_REASONS].sort());
    expect(new Set(FOLLOW_ONLY_REASONS).size).toBe(FOLLOW_ONLY_REASONS.length);
    expect(FOLLOW_ONLY_REASONS).toHaveLength(32);
    // the list is the order every answer gives its reasons in: held whole here
    expect(FOLLOW_ONLY_REASONS).toEqual([
      'setup_unreadable', 'option_unknown', 'no_levels', 'levels_unusable', 'close_check_unknown', 'price_at_or_below_stop', 'no_target', 'price_at_or_above_target',
      'target_nearer_than_stop', 'close_check_failed', 'stop_band_unknown', 'stop_too_close', 'stop_too_far', 'schedule_unknown', 'plan_health_unknown', 'plan_strained',
      'plan_broken', 'report_unreadable', 'report_inside_hold', 'cost_unknown', 'fall_unknown', 'fall_window_stale', 'fall_window_not_trusted', 'daily_volume_unknown',
      'daily_volume_stale', 'book_unknown', 'book_marks_stale', 'book_position_unusable', 'book_holds_this_setup', 'planned_loss_unknown', 'no_room', 'size_out_of_range',
    ]);
  });

  it('each reason names the input it speaks of', () => {
    const named = {};
    for (const c of FOLLOW_ONLY_CASES) { const input = sizingInput(); c.change(input); named[c.reason] = sizeTradeOf(input).money.reasons[0].input ?? null; }
    expect(named).toEqual({
      setup_unreadable: 'setup', report_unreadable: 'report', book_holds_this_setup: 'book.positions',
      price_at_or_below_stop: 'setup.closeCheck', no_target: 'setup.closeCheck', price_at_or_above_target: 'setup.closeCheck', target_nearer_than_stop: 'setup.closeCheck',
      close_check_failed: 'setup.closeCheck', stop_too_close: 'setup.stopBand', stop_too_far: 'setup.stopBand', plan_strained: 'health.state', plan_broken: 'health.state',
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

  it('two things wrong with one input are both named: a stale window that is also not trusted, a bad book with a bad position', () => {
    const window = sizingInput();
    window.prices.fallWindow.window.to = NIGHT_BEFORE;
    window.prices.fallWindowTrusted = false;
    expect(codesOf(sizeTradeOf(window))).toEqual(['fall_window_stale', 'fall_window_not_trusted']);
    const book = size({ book: { equityCents: 1.5, freeCashCents: 10_000_000, marksSession: NIGHT_BEFORE, positions: [position('B', { stop: null }), position('A', { stop: null })] } });
    expect(book.money.reasons).toEqual([
      { code: 'book_unknown', input: 'book', because: 'fields', fields: ['equityCents'] },
      { code: 'book_marks_stale', input: 'book.marksSession', marksSession: NIGHT_BEFORE },
      { code: 'book_position_unusable', input: 'book.positions', ids: ['A', 'B'], unnamed: 0 }, // by name, whatever order the book lists them in
    ]);
    expect(book.inputs.book).toBeNull();
  });

  it('the book\'s money is whole cents: free cash with half a cent in it, or that is not a number, is not read', () => {
    for (const freeCashCents of [8_999_999.5, '9000000', NaN, null, undefined]) {
      expect(size({ book: { ...emptyBook(), freeCashCents } }).money.reasons, String(freeCashCents)).toEqual([{ code: 'book_unknown', input: 'book', because: 'fields', fields: ['freeCashCents'] }]);
    }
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
    // the same bars a night older, under a window that still states the signal night
    const newest = sizingInput();
    const older = sessionsBack(NIGHT_BEFORE, 61);
    newest.prices.fallWindow.bars = newest.prices.fallWindow.bars.map((bar, i) => ({ ...bar, date: older[i] }));
    expect(sizeTradeOf(newest).money.reasons).toEqual([{ code: 'fall_window_stale', input: 'prices.fallWindow', to: SIGNAL, newest: NIGHT_BEFORE }]);
    // a window that ends the night AFTER is not the signal night's either
    const later = sizingInput();
    later.prices.fallWindow.window.to = ENTRY;
    expect(codesOf(sizeTradeOf(later))).toEqual(['fall_window_stale']);
    // and the same for the dollar volume and for the book's marks: dated after the signal night is not dated on it
    const volume = sizingInput();
    volume.prices.dollarVolume.window.to = ENTRY;
    expect(sizeTradeOf(volume).money.reasons).toEqual([{ code: 'daily_volume_stale', input: 'prices.dollarVolume', to: ENTRY }]);
    expect(size({ book: { ...emptyBook(), marksSession: ENTRY } }).money.reasons).toEqual([{ code: 'book_marks_stale', input: 'book.marksSession', marksSession: ENTRY }]);
    // an end, or a marks date, that is not a date at all is shown as none, never handed back as it came
    const odd = sizingInput();
    odd.prices.fallWindow.window.to = 7;
    expect(sizeTradeOf(odd).money.reasons).toEqual([{ code: 'fall_window_stale', input: 'prices.fallWindow', to: null, newest: SIGNAL }]);
    expect(size({ book: { ...emptyBook(), marksSession: 20260610 } }).money.reasons).toEqual([{ code: 'book_marks_stale', input: 'book.marksSession', marksSession: null }]);
  });

  it('the 61 bars are 61 dated sessions, newest first, none twice: a window that repeats a session is a shorter window', () => {
    const withBars = (change) => { const x = sizingInput(); change(x.prices.fallWindow.bars); return sizeTradeOf(x).money.reasons; };
    const outOfOrder = [{ code: 'fall_unknown', input: 'prices.fallWindow', because: 'sessions_not_in_order' }];
    expect(withBars((bars) => { bars[0] = { ...bars[0], date: bars[1].date }; })).toEqual(outOfOrder); // the newest session twice
    expect(withBars((bars) => { bars[40] = { ...bars[40], date: bars[39].date }; })).toEqual(outOfOrder);
    expect(withBars((bars) => { bars.reverse(); })).toEqual(outOfOrder); // oldest first
    for (const date of [[], null, 20260609, '9 Jun 2026', '2026-13-45']) expect(withBars((bars) => { bars[60] = { ...bars[60], date }; }), String(date)).toEqual(outOfOrder);
    expect(withBars((bars) => { bars[7] = null; })).toEqual(outOfOrder);
    // a date that only sorts like one is not one, nor is a day its month does not have; a hole in the list is a bar that is not there
    expect(withBars((bars) => { bars[60] = { ...bars[60], date: '0' }; })).toEqual(outOfOrder);
    expect(withBars((bars) => { bars[60] = { ...bars[60], date: '2026-02-30' }; })).toEqual(outOfOrder);
    expect(withBars((bars) => { delete bars[7]; })).toEqual(outOfOrder);
    // a 62nd bar is not read: the fall is over the newest 61, and the answer records where those begin
    const longer = sizingInput();
    const bars = pullbackBars({ n: 62 });
    longer.prices.fallWindow.bars = bars;
    longer.prices.fallWindow.window = { ...longer.prices.fallWindow.window, from: bars[61].date }; // as a window of 62 states its own start
    expect(sizeTradeOf(longer)).toMatchObject({ money: { answer: 'sized' }, size: { shares: 74.726616 }, inputs: { bars: { from: bars[60].date, to: SIGNAL } } });
    // but every bar handed in is held to the order, the ones past the 61st too
    const repeated = sizingInput();
    repeated.prices.fallWindow.bars = [...bars, { ...bars[61] }];
    expect(sizeTradeOf(repeated).money.reasons).toEqual(outOfOrder);
  });

  it('a fact that says it is not usable is not used, whatever else it carries', () => {
    const window = sizingInput();
    window.prices.fallWindow.ok = false;
    expect(sizeTradeOf(window).money.reasons).toEqual([{ code: 'fall_unknown', input: 'prices.fallWindow', because: 'window_missing' }]);
    const volume = sizingInput();
    volume.prices.dollarVolume.ok = false;
    expect(sizeTradeOf(volume).money.reasons).toEqual([{ code: 'daily_volume_unknown', input: 'prices.dollarVolume', because: 'fact_missing' }]);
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
    // a failure that is not a word at all is still a failure, and the rule does not throw on it
    expect(withCheck({ passed: false, failed: [Object.create(null), 7], tie: null }).money.reasons).toEqual([{ code: 'close_check_failed', input: 'setup.closeCheck', failed: ['not_a_word', 'not_a_word'] }]);
    for (const check of [null, {}, { passed: true }, { passed: 'yes', failed: [] }, { passed: true, failed: 'none' }]) expect(codesOf(withCheck(check)), JSON.stringify(check)).toEqual(['close_check_unknown']);
    // the same failure listed twice is said once
    expect(codesOf(withCheck({ passed: false, failed: ['no_target', 'no_target'], tie: null }))).toEqual(['no_target']);
  });

  it('the three sessions must be dates in order: the entry after the signal night, the scheduled sale after the entry', () => {
    const withSessions = (entrySession, saleSessionIfDue) => size({ setup: { ...sizingInput().setup, entrySession, saleSessionIfDue } });
    for (const [entry, sale] of [[SIGNAL, SALE], [NIGHT_BEFORE, SALE], [ENTRY, SIGNAL], [SALE, ENTRY], [ENTRY, ENTRY], ['11 Jun 2026', SALE], [`${ENTRY}T00:00`, SALE], [ENTRY, `x${SALE}`], ['2026-06-31x', SALE], [ENTRY, '2026-13-01'], [`${ENTRY} `, SALE], [ENTRY, `${SALE}.0`], [ENTRY, ` ${SALE}`], [ENTRY, '2026-06-31'], [ENTRY, '2026-06-00'], [ENTRY, '2027-02-29'], [ENTRY, '2100-02-29'], [ENTRY, 20260626], [ENTRY, null]]) {
      expect(withSessions(entry, sale).money.reasons, `${entry} ${sale}`).toEqual([{ code: 'schedule_unknown', input: 'setup.entrySession' }]);
    }
    // a day its month does not have is no date; the last day of a month is one, and so is the 29th of February in a leap year
    for (const sale of ['2026-06-30', '2026-07-31', '2028-02-29', '2400-02-29']) expect(size({ setup: { ...sizingInput().setup, saleSessionIfDue: sale }, report: null }), sale).toMatchObject({ money: { answer: 'sized' }, stated: ['report_date_unknown'] });
    // with no entry session the answer shows none: the signal night is not put in its place
    expect(withSessions(null, SALE).entry).toMatchObject({ price: 100.4 * (1 + 0.001), session: null });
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
    // 75.0000004 shares is not a count the book holds (six decimals): it is not rounded to 75 and counted.
    // An allowance is above zero and under the planned loss, as a fill makes them (the default is 4.8888 under 8.8888).
    for (const fields of [{ state: 'closed' }, { price: '100' }, { plannedLossPerShare: 0 }, { allowancePerShare: -1 }, { allowancePerShare: 0 }, { allowancePerShare: 8.8888 }, { allowancePerShare: 9 }, { shares: 0.0000004 }, { shares: 75.0000004 }, { stop: Infinity }]) {
      expect(codesOf(withPositions([position('A', fields)])), JSON.stringify(fields)).toEqual(['book_position_unusable']);
    }
    expect(withPositions([position('A', { allowancePerShare: 8.8887 })]).money.answer).toBe('sized');
    // and the book's own fields: each is named
    expect(size({ book: null }).money.reasons).toEqual([{ code: 'book_unknown', input: 'book', because: 'book_missing' }]);
    expect(size({ book: { equityCents: -1, freeCashCents: 1.5, marksSession: SIGNAL } }).money.reasons).toEqual([{ code: 'book_unknown', input: 'book', because: 'fields', fields: ['equityCents', 'freeCashCents', 'positions'] }]);
    expect(size({ book: { ...emptyBook(), positions: {} } }).money.reasons).toEqual([{ code: 'book_unknown', input: 'book', because: 'fields', fields: ['positions'] }]);
    expect(codesOf(size({ book: emptyBook(EXACT_EQUITY_CENTS + 1) }))).toEqual(['book_unknown']);
    // free cash is part of equity: a cent more of it than the book is worth is not a book
    expect(size({ book: { ...emptyBook(), freeCashCents: 10_000_001 } }).money.reasons).toEqual([{ code: 'book_unknown', input: 'book', because: 'fields', fields: ['freeCashCents'] }]);
    expect(size({ book: { ...emptyBook(), freeCashCents: 10_000_000 } }).money.answer).toBe('sized');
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
    // whether a check is owed is said with true or false, or not said: any other word is not read as "not owed"
    for (const checkOwed of [false, undefined]) expect(size({ health: { state: 'holding', checkOwed } })).toMatchObject({ money: { answer: 'sized' }, stated: [] });
    for (const checkOwed of ['true', 'false', 1, 0, null]) {
      expect(size({ health: { state: 'holding', checkOwed } }), String(checkOwed)).toMatchObject({ money: { answer: 'follow_only', reasons: [{ code: 'plan_health_unknown', input: 'health.checkOwed' }] }, stated: [] });
    }
  });

  it('an option is one of the three by name: a word that only looks like one is unknown, never locked', () => {
    for (const option of ['toString', 'constructor', 'HIGH', 'Standard', '', null, undefined, 2]) {
      expect(size({ option }), String(option)).toMatchObject({ money: { answer: 'follow_only', reasons: [{ code: 'option_unknown', input: 'option' }] }, option: null });
    }
  });

  it('A8: an unknown report date is stated and does not block', () => {
    // unknown is said by leaving the report out, or by known: false (whatever date sits beside it)
    for (const report of [null, undefined, { known: false }, { known: false, touches: DUE }]) {
      expect(size({ report }), JSON.stringify(report)).toMatchObject({ money: { answer: 'sized' }, stated: ['report_date_unknown'], size: { shares: 74.726616 } });
    }
    expect(size({ report: null, health: { state: 'holding', checkOwed: true } }).stated).toEqual(STATED);
    expect(STATED).toEqual(['plan_check_owed', 'report_date_unknown']);
  });

  it('a report said to be known whose date cannot be read, or that does not say whether it is known, is not taken for unknown: no size', () => {
    for (const report of [{ known: true }, { known: true, touches: 'soon' }, { known: true, touches: `${DUE}T00:00:00Z` }, { known: true, touches: '2026-13-45' }, { known: true, touches: '2026-06-00' }, { known: true, touches: '2026-06-32' }, { known: true, touches: '2026-06-31' }, { known: true, touches: '2026-02-30' }, { known: true, touches: 20260626 }, { known: 'yes', touches: DUE }, { touches: DUE }, {}, 'soon', DUE]) {
      const a = size({ report });
      expect(a.money, JSON.stringify(report)).toEqual({ answer: 'follow_only', reasons: [{ code: 'report_unreadable', input: 'report' }] });
      expect(a.stated).toEqual([]);
    }
  });

  it('a date is a day its month has: the last day of each month is one, the day after it is not', () => {
    const LAST = { '01': 31, '02': 28, '03': 31, '04': 30, '05': 31, '06': 30, '07': 31, '08': 31, '09': 30, '10': 31, '11': 30, '12': 31 };
    const at = (touches) => size({ report: { known: true, touches } });
    for (const [month, last] of Object.entries(LAST)) {
      expect(at(`2027-${month}-${last}`), month).toMatchObject({ money: { answer: 'sized' }, stated: [] });
      expect(codesOf(at(`2027-${month}-${last + 1}`)), month).toEqual(['report_unreadable']);
    }
    // the 29th of February: in 2028 and in 2400, not in 2027, 2100 or 2200
    for (const year of [2028, 2400]) expect(at(`${year}-02-29`).money.answer, String(year)).toBe('sized');
    for (const year of [2027, 2100, 2200]) expect(codesOf(at(`${year}-02-29`)), String(year)).toEqual(['report_unreadable']);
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
  /**
   * The example with its stop moved to `stop`, the band reading the scan would keep beside it, and a target twice as
   * far as the stop, so the passed check the example carries is one the scan could still have given.
   */
  const withStop = (stop, stopBand) => {
    const x = sizingInput();
    x.setup.levels.stop = stop;
    x.setup.levels.target = 100.4 + 2 * (100.4 - stop);
    x.setup.stopBand = { side: 'inside', distance: (100.4 - stop) / 100.4, min: 0.03, max: 0.08, tie: null, ...stopBand };
    return sizeTradeOf(x);
  };
  it('inside the band: the distance as the scan wrote it', () => {
    expect(withStop(95.27).stop).toEqual({ price: 95.27, distance: (100.4 - 95.27) / 100.4, side: 'inside', forBook: (100.4 - 95.27) / 100.4, tie: null }); // 5.11%
    expect(withStop(95.27).money.answer).toBe('sized');
    // what stands in a tie's list and is not a word is dropped from the tie the answer shows
    expect(withStop(95.27, { tie: { at: [5, null], agrees: true } }).stop.tie).toEqual({ at: [], agrees: true });
  });
  it('exactly 3% or exactly 8%: inside, and the book is handed 0.03 or 0.08 itself whichever side the last digit fell', () => {
    // 100.40 × 0.97 = 97.388 and 100.40 × 0.92 = 92.368
    for (const distance of [0.029999999999999995, 0.03, 0.030000000000000002]) {
      const a = withStop(97.388, { distance, tie: { at: ['band_min'], agrees: distance >= 0.03 } });
      expect(a.money.answer).toBe('sized');
      expect(a.stop).toMatchObject({ side: 'inside', distance, forBook: 0.03, tie: { at: ['band_min'], agrees: distance >= 0.03 } });
    }
    for (const distance of [0.07999999999999999, 0.08, 0.08000000000000002]) {
      expect(withStop(92.368, { distance, tie: { at: ['band_max'], agrees: distance <= 0.08 } }).stop.forBook).toBe(0.08);
    }
  });
  it('inside by the exact answer though the shown figure slipped out by its last digit: the book is handed the bound', () => {
    expect(withStop(92.368, { distance: 0.08000000000000002, tie: { at: [], agrees: false } })).toMatchObject({ money: { answer: 'sized' }, stop: { forBook: 0.08 } });
    expect(withStop(97.388, { distance: 0.029999999999999995, tie: { at: [], agrees: false } })).toMatchObject({ money: { answer: 'sized' }, stop: { forBook: 0.03 } });
  });
  it('"inside" is believed only beside its own figures: the book\'s two bounds, and this stop\'s distance between them', () => {
    const refused = (a, because) => {
      expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'stop_band_unknown', input: 'setup.stopBand', because }] });
      expect(a.stop.forBook).toBeNull();
    };
    for (const distance of [NaN, undefined, null, '0.05', -0.05, Infinity]) refused(withBand({ side: 'inside', distance, min: 0.03, max: 0.08, tie: null }), 'distance_missing');
    // a distance that is not between the bounds, however the last digit fell: more than a hair out is out
    for (const distance of [0.5, 0.0299, 0.0801, 0.029999998, 0.080000002, 0]) refused(withBand({ side: 'inside', distance, min: 0.03, max: 0.08, tie: null }), 'distance_outside');
    // a distance between the bounds that is not this stop's (the example's stop is 3.64% under its close)
    for (const distance of [0.05, 0.0365, 0.036395]) refused(withBand({ side: 'inside', distance, min: 0.03, max: 0.08, tie: null }), 'distance_not_this_stop');
    // a stop 20% away, or a tenth of 1% away, called inside with its true distance
    refused(withStop(80.32), 'distance_outside');
    refused(withStop(100.3), 'distance_outside');
    // a band read against other bounds than the book's is not this band
    refused(withBand({ ...sizingInput().setup.stopBand, min: 0.02 }), 'bounds_differ');
    refused(withBand({ ...sizingInput().setup.stopBand, max: 0.1 }), 'bounds_differ');
    refused(withBand({ side: 'inside', distance: 3.6541 / 100.4 }), 'bounds_differ');
    // a tie said of a distance that is not at that bound: the word alone would hand the book the bound
    refused(withBand({ ...sizingInput().setup.stopBand, tie: { at: ['band_min'], agrees: true } }), 'tie_not_at_bound');
    refused(withBand({ ...sizingInput().setup.stopBand, tie: { at: ['band_max'], agrees: true } }), 'tie_not_at_bound');
    refused(withStop(97.388, { tie: { at: ['band_max'], agrees: true } }), 'tie_not_at_bound'); // at 3%, called a tie at 8%
    refused(withStop(92.368, { tie: { at: ['band_min'], agrees: true } }), 'tie_not_at_bound'); // at 8%, called a tie at 3%
  });
  it('with no usable levels the book is handed nothing, and a band that says inside with no distance is still said', () => {
    const noRange = (stopBand) => { const x = sizingInput(); x.setup.levels.atr = null; x.setup.stopBand = { ...x.setup.stopBand, ...stopBand }; return sizeTradeOf(x); };
    const a = noRange({});
    expect(codesOf(a)).toEqual(['levels_unusable']);
    expect(a.stop).toMatchObject({ price: null, side: 'inside', forBook: null }); // its distance was compared with no stop
    expect(noRange({ distance: undefined }).money.reasons).toEqual([
      { code: 'levels_unusable', input: 'setup.levels', fields: ['atr'] },
      { code: 'stop_band_unknown', input: 'setup.stopBand', because: 'distance_missing' },
    ]);
  });
  it('outside the band: which side is said, the stop is never moved, and the book is handed nothing', () => {
    const close = withBand({ side: 'below', distance: 0.0247, min: 0.03, max: 0.08, tie: null });
    expect(close.money.reasons).toEqual([{ code: 'stop_too_close', input: 'setup.stopBand', min: 0.03, max: 0.08 }]);
    expect(close.stop).toEqual({ price: 96.7459, distance: 0.0247, side: 'below', forBook: null, tie: null });
    const far = withBand({ side: 'above', distance: 0.0804, min: 0.03, max: 0.08, tie: null });
    expect(far.money.reasons).toEqual([{ code: 'stop_too_far', input: 'setup.stopBand', min: 0.03, max: 0.08 }]);
    expect(far.stop).toMatchObject({ price: 96.7459, side: 'above', forBook: null });
    for (const side of ['Inside', 'near', '', 'toString', undefined, 7]) expect(withBand({ side, distance: 0.05 }).money.reasons, String(side)).toEqual([{ code: 'stop_band_unknown', input: 'setup.stopBand', because: 'side_missing' }]);
    expect(PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE.short).toEqual({ min: 0.03, max: 0.08 });
  });
});

describe('at the choice the band and the target are judged on the signal close, as the scan judged them, not on the price paid', () => {
  // THE READING BUILT, put to Astra as a question (the build record, "where the code chose"): ruling 6 says the scan's own
  // side is the band's answer; A2 says entry is the price paid. With a cost of 0.20% the two differ in a thin strip.
  const small = (levels, stopBand) => {
    const x = sizingInput();
    x.cost = { tier: { ...TIERS.small }, known: true };
    x.setup.levels = { ...x.setup.levels, close: 100, ...levels };
    x.setup.stopBand = { ...x.setup.stopBand, ...stopBand };
    return sizeTradeOf(x);
  };
  it('a stop 7.95% under the close is inside and sized, though it is 8.13% under the price paid', () => {
    const a = small({ stop: 92.05, target: 120 }, { side: 'inside', distance: (100 - 92.05) / 100 });
    expect(a.entry.price).toBe(100 * (1 + 0.002));
    expect((a.entry.price - 92.05) / a.entry.price).toBeGreaterThan(0.08);
    expect(a).toMatchObject({ money: { answer: 'sized' }, size: { shares: 49.711178 }, stop: { side: 'inside' } }); // 666.67 ÷ (8.15 + 3.0564 + 2.004 + 0.2004)
  });
  it('a stop 2.90% under the close is too close and gets no size, though it is 3.09% under the price paid', () => {
    const a = small({ stop: 97.1, target: 120 }, { side: 'below', distance: (100 - 97.1) / 100 });
    expect((a.entry.price - 97.1) / a.entry.price).toBeGreaterThan(0.03);
    expect(codesOf(a)).toEqual(['stop_too_close']);
  });
  it('a target exactly as far above the close as the stop is below passes and is sized, though on the price paid it is nearer', () => {
    const a = small({ stop: 95, target: 105 }, { side: 'inside', distance: 0.05 });
    expect(105 - a.entry.price).toBeLessThan(a.entry.price - 95); // 4.80 of reward against 5.20 of risk
    expect(a).toMatchObject({ money: { answer: 'sized' }, size: { shares: 63.729988 }, target: { price: 105, check: 'passed' } }); // 666.67 ÷ (5.20 + 3.0564 + 2.004 + 0.2004)
  });
  it('a check that says it passed is believed only beside levels it could have passed on', () => {
    const withLevels = (levels) => size({ setup: { ...sizingInput().setup, levels: { ...sizingInput().setup.levels, ...levels } } }).money.reasons;
    // no target, or one that is not above the close: the scan passes neither
    for (const target of [null, undefined, NaN, 50, 100.4, '108.40']) expect(withLevels({ target }), String(target)).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] }]);
    // nor a target nearer than the stop (ruling 8): the example's stop is 3.6541 under its close
    for (const target of [100.41, 101, 104.05, 104.054]) expect(withLevels({ target }), String(target)).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] }]);
    // a target as far as the stop to the last digits of a double is as far: the scan's exact check passes such a tie
    for (const target of [100.4 + 3.6541, 100.4 + 3.6541 - 1e-12, 104.0541]) expect(withLevels({ target }), String(target)).toEqual([]);
    // a stop that is not below the close
    for (const stop of [100.4, 101]) expect(withLevels({ stop }), String(stop)).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['stop'] }]);
    expect(withLevels({ stop: 101, target: 99 })).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['stop', 'target'] }]);
    expect(withLevels({ stop: 101, target: 100.4 })).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['stop', 'target'] }]); // a target at the close is not above it
    // a failed check is the scan's own word: the levels beside it are not looked at again
    const failed = sizingInput();
    failed.setup.levels.target = null;
    failed.setup.closeCheck = { passed: false, failed: ['no_target'], tie: null };
    expect(codesOf(sizeTradeOf(failed))).toEqual(['no_target']);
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
    const answers = [
      size(), size({ option: 'low' }), size({ option: 'high' }), size({ setup: null }), size({ setup: 'a setup' }), sizeTradeOf(), sizeTradeOf(null),
      size({ book: bookBeside({ standard: 4, low: 1 }) }), sizeTradeOf(outOfRangeInput(EXACT_EQUITY_CENTS)), sizeTradeOf(notHandedBackInput(EXACT_EQUITY_CENTS)), sizeTradeOf(roundInput()),
    ];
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
    // with no signal night to begin with, an id is not taken apart
    expect(size({ setup: { ...sizingInput().setup, signalSession: null, id: 'null_FIXT_tf1' } }).setup).toMatchObject({ session: null, family: null });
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
  // Every folder of the repository and the scripts at its top. Left out: vendored code at any depth, and at the top
  // only the build output, the coverage report and the written records. A folder whose name begins with a dot is not
  // walked.
  const TOP_ONLY = new Set(['dist', 'coverage', 'docs']);
  const SCRIPT = /\.(?:[cm]?[jt]s|[jt]sx)$/;
  const walk = (rel, out) => {
    for (const e of readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'node_modules') continue;
      const child = rel === '' ? e.name : `${rel}/${e.name}`;
      if (e.isDirectory()) { if (!(rel === '' && TOP_ONLY.has(e.name))) walk(child, out); } else if (SCRIPT.test(e.name)) out.push(child);
    }
    return out;
  };
  const importers = (files) => files.filter((f) => /tradeSizing/i.test(f.text) && importSpecifiersOf(f.text, f.path).some((s) => /(?:^|\/)tradeSizing(?:\.[cm]?[jt]s)?(?:[?#].*)?$/i.test(s))).map((f) => f.path).sort();
  // A wider net for the ways in that no import line shows (a pattern for many files, a loader called by hand): every
  // file whose code, comments apart, so much as names the rule.
  const namers = (files) => files.filter((f) => /tradeSizing/i.test(f.text) && /tradeSizing/i.test(stripComments(f.text, f.path))).map((f) => f.path).sort();
  // read once, outside a row's five seconds, as the planned-loss row does
  const files = walk('', []).map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') }));
  const text = readFileSync(path.join(HERE, 'tradeSizing.js'), 'utf8');
  const code = (s) => stripComments(s, 'tradeSizing.js');

  it('its only importers are its two test files, and no other file\'s code so much as names it', () => {
    expect(files.length).toBeGreaterThan(4000);
    for (const top of ['api/', 'src/', 'scripts/', 'test/', 'research/', 'discovery/', 'tracer/']) expect(files.some((f) => f.path.startsWith(top)), top).toBe(true);
    expect(files.some((f) => !f.path.includes('/'))).toBe(true); // the scripts at the top
    expect(importers(files)).toEqual(['api/_utils/practiceField/tradeSizing.properties.test.js', 'api/_utils/practiceField/tradeSizing.test.js']);
    // the third is the planned-loss rule's own list of who may import it, which names this rule's file
    expect(namers(files)).toEqual(['api/_utils/practiceField/plannedLoss.test.js', 'api/_utils/practiceField/tradeSizing.properties.test.js', 'api/_utils/practiceField/tradeSizing.test.js']);
  });
  it('the scan sees each way in: a plain import, a re-export, a dynamic import, another ending; a comment is not one', () => {
    const f = (t, p = 'api/x.js') => importers([{ path: p, text: t }]);
    expect(f("import { sizeTradeOf } from './_utils/practiceField/tradeSizing.js';")).toHaveLength(1);
    expect(f("export * from './tradeSizing.js';")).toHaveLength(1);
    expect(f("const m = await import('./tradeSizing.js');")).toHaveLength(1);
    expect(f("import { sizeTradeOf } from './tradeSizing';")).toHaveLength(1);
    expect(f("import { sizeTradeOf } from './tradeSizing.mjs';")).toHaveLength(1);
    expect(f("import { sizeTradeOf } from '../practiceField/TradeSizing.js?raw';")).toHaveLength(1);
    expect(f('// see tradeSizing.js\nexport const a = 1;')).toHaveLength(0);
    // and the wider net sees what no import line shows; a comment is still not one
    const n = (t) => namers([{ path: 'api/x.js', text: t }]);
    expect(n("const all = import.meta.glob('./tradeSizing*.js');")).toHaveLength(1);
    expect(n("const load = createRequire(import.meta.url); const m = load('./tradeSizing.js');")).toHaveLength(1);
    expect(n("const m = await import(`./${'tradeSizing'}.js`);")).toHaveLength(1);
    expect(n('/* tradeSizing.js sizes it */\nexport const a = 1; // see tradeSizing.js')).toHaveLength(0);
    expect(SCRIPT.test('x.mts') && SCRIPT.test('x.cjs') && SCRIPT.test('x.tsx') && !SCRIPT.test('x.json')).toBe(true);
  });
  it('it imports these seven files and no other, and its code names no clock, chance, process or network', () => {
    expect(importSpecifiersOf(text, 'tradeSizing.js')).toEqual([
      '../../../src/data/practiceFieldSlots.js', '../mandateRounding.js', '../setupEvaluator/evidenceValues.js', './constants.js', './fills.js', './money.js', './plannedLoss.js',
    ]);
    // and it loads nothing by a path worked out as it runs
    expect(opaqueImportsOf(text, 'tradeSizing.js')).toEqual([]);
    const LOADS = /\bimport\s*\(|\bimport\s*\.\s*meta\b/;
    const REACH = /\b(?:Date|random|randomUUID|getRandomValues|performance|process|globalThis|navigator|document|fetch|XMLHttpRequest|WebSocket|console|setTimeout|setInterval|setImmediate|queueMicrotask|require|Intl|Temporal|crypto|localStorage)\b/;
    expect(code(text)).not.toMatch(REACH);
    expect(code(text)).not.toMatch(LOADS);
    // planted, each where the rule begins: a clock read, one hidden between two strings that look like a comment's
    // ends, a timer, and a load by a path worked out as it runs
    const planted = (line) => code(text.replace('  const answer = blankAnswer();', `  ${line}\n  const answer = blankAnswer();`));
    expect(planted('if (Date.now() < 0) return null;')).toMatch(REACH);
    expect(planted('const open = "/*"; if (Date.now() < 0) return null; const shut = "*/";')).toMatch(REACH);
    expect(planted('queueMicrotask(() => {});')).toMatch(REACH);
    expect(planted('const day = new Intl.DateTimeFormat().format();')).toMatch(REACH);
    expect(planted('const more = import(asked.path);')).toMatch(LOADS);
    expect(planted('// Date.now() is never read here')).not.toMatch(REACH);
  });
  it('it has no rounding call of its own, so it can join the money path with no entry in the rounding scan', () => {
    const RAW_ROUNDING = /Math\.round\s*\(|Math\.floor\s*\(|Math\.ceil\s*\(|\.toFixed\s*\(/;
    expect(text).not.toMatch(RAW_ROUNDING);
    expect(`${text}\nconst n = Math.floor(1.5);`).toMatch(RAW_ROUNDING); // planted
    // nor by another spelling: no member of that name is read at all, called or not, and no shortcut that drops a fraction
    const ROUNDERS = ['round', 'floor', 'ceil', 'trunc', 'fround', 'toFixed', 'toPrecision'];
    const named = (s) => memberNamesOf(s, 'tradeSizing.js').map((m) => m.name).filter((name) => ROUNDERS.includes(name));
    const SHORTCUT = /~~|[^|]\|\s*0\b|>>>?\s*0\b|\bparseInt\s*\(|\bMath\s*\[/;
    expect(named(text)).toEqual([]);
    expect(code(text)).not.toMatch(SHORTCUT);
    expect(named(`${text}\nconst a = Math?.floor(1.5); const b = Math['trunc'](1.5); const c = (1.5).toPrecision(1); const f = Math.round;`).sort()).toEqual(['floor', 'round', 'toPrecision', 'trunc']); // planted
    for (const line of ['const n = ~~1.5;', 'const n = 1.5 | 0;', 'const n = 1.5 >> 0;', "const n = parseInt('1.5', 10);", "const n = Math['flo' + 'or'](1.5);"]) expect(code(`${text}\n${line}`), line).toMatch(SHORTCUT); // planted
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
