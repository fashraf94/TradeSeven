// api/_utils/practiceField/tradeSizing.test.js
//
// Beta task 6.2: how much paper money a setup may take (tradeSizing.js), at the choice. The worked examples of the
// accepted Phase 0 report and Astra's examples of 23 Dec 2026, on figures worked by hand; her three rulings on session
// 1 (the money answer judged on the price paid, a report by the session it affects, 20% for one stock across the
// book); one fixture for every "Follow it only" reason; what is stated and never blocks; the rounding at its edges;
// and the rows that hold that nothing the app runs imports the rule yet. The four properties are in
// tradeSizing.properties.test.js; the fill is tradeSizingFill.test.js and a window of fills tradeSizingBook.test.js.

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
  LIMIT_ORDER, MEASURES, FILL_ONLY_LIMITS, MONEY_ANSWERS, LOCKED_REASON, FOLLOW_ONLY_REASONS, FILL_REASONS, STATED, PLAN_HEALTH, POSITION_STATES, EXACT_EQUITY_CENTS,
  OPENING_VOLUME_ONE_IN, APPLIES_AT, PRICE_BASES, MARK_BASES, REPORT_PLACES, MOMENTS, isSymbol, FILL_WINDOW, RESERVATION_LIMITS, SIZED_FAMILIES, positionUseOf,
  ENTRY_OFF_ITS_ID, entryOffItsIdOf, nightOfId,
} from './tradeSizing.js';
import {
  SIGNAL, NIGHT_BEFORE, ENTRY, DUE, SALE, DAY_AFTER_SALE, SYMBOL, TIERS, FOLLOW_ONLY_CASES,
  sizingInput, outOfRangeInput, notHandedBackInput, roundInput, emptyBook, bookBeside, astraBook, sameStockBook, position, pullbackBars, sessionsBack,
  onLevels, paidEdgeInput, setupOf, scanOf, SCAN_NAMES, pullbackLevels, averageLevels, breakdownLevels, lowFor, pricePaid,
  ratio, whole, less, times, against, microWithin, centsDown, centsUp,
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
    // entry: the price paid, 100.40 × 1.001, exactly
    expect(a.entry).toEqual({ price: 100.5004, mark: 100.4, basis: 'signal_close', session: ENTRY, costFraction: 0.001 });
    expect(a.entry.price).toBe(pricePaid(100.4, 0.001));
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
    // the stop and the target are judged on the price paid: 3.7545 under it (3.7358%), 7.8996 of reward. The scan's own
    // band reading on the close (3.6541 under it, 3.6395%) is reported beside it.
    const onPaid = (100.5004 - 96.7459) / 100.5004;
    expect(a.stop).toEqual({ price: 96.7459, basis: 'price_paid', distance: onPaid, side: 'inside', forBook: onPaid, tie: null, scan: { side: 'inside', distance: (100.4 - 96.7459) / 100.4, tie: null } });
    expect(a.target).toEqual({ price: 108.4, basis: 'price_paid', check: 'passed', reward: 7.8996, risk: 3.7545, tie: null, scan: 'passed' });
    expect(a.plan).toBeNull(); // the plan chosen is the fill's to show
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
    const atChoice = (shares, usd, limitUsd, role = 'limit') => ({ shares, usd, limitUsd, usedUsd: 0, roomUsd: limitUsd, role, appliesAt: 'choice_and_fill' });
    expect(row('budget')).toEqual(atChoice(74.726616, 7510.05, 666.67));
    expect(row('cash_kept_free')).toEqual(atChoice(895.518823, 90000, 90000)); // 90,000 ÷ 100.5004
    expect(row('planned_risk')).toEqual(atChoice(336.269775, 33795.25, 3000)); // 3,000 ÷ 8.9214084
    expect(row('stop_distance')).toEqual(atChoice(2130.776401, 214143.88, 8000, 'measure')); // 8,000 ÷ 3.7545
    expect(row('joint_stressed_loss')).toEqual(atChoice(896.719401, 90120.66, 8000)); // 8,000 ÷ 8.9214084
    expect(row('single_position')).toEqual(atChoice(199.004183, 20000, 20000)); // 20,000 ÷ 100.5004
    expect(row('daily_volume')).toEqual(atChoice(970.642902, 97550, 97550)); // 97,550 ÷ 100.5004
    // the opening half hour cannot be known the night before, and there is no chosen size yet: listed, applied at the fill only
    for (const id of ['opening_volume', 'chosen_size']) {
      expect(limitOf(a, id)).toEqual({ id, role: 'limit', appliesAt: 'fill', shares: null, usd: null, limitUsd: null, usedUsd: null, roomUsd: null, perShareUsd: null, microShares: null });
    }
    expect(a.limits.filter((l) => l.appliesAt === 'fill').map((l) => l.id)).toEqual(FILL_ONLY_LIMITS);
    expect(APPLIES_AT).toEqual({ both: 'choice_and_fill', fill: 'fill' });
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
      report: { known: true, touches: DAY_AFTER_SALE, place: 'after_hold' },
      fill: null,
    });
  });

  it('the price paid is the engine\'s own price for a buy, at every cost tier; a costlier tier buys fewer shares', () => {
    const sizes = [];
    for (const name of ['mega', 'large', 'mid', 'small']) {
      const { slippageBps, spreadProxyBps } = MANDATE_FRICTION_TIERS[name];
      expect(TIERS[name]).toEqual({ capTier: name, slippageBps, spreadProxyBps }); // the fixture's tiers are the engine's
      const a = size({ cost: { tier: TIERS[name], known: true } });
      expect(a.entry.price, name).toBe(executedPriceFor('BUY', 100.4, TIERS[name]));
      expect(a.entry.price, name).toBe(pricePaid(100.4, (slippageBps + spreadProxyBps) / 10000));
      expect(a.entry.costFraction, name).toBe((slippageBps + spreadProxyBps) / 10000);
      // the selling cost is charged on the price paid, as plannedLoss.js writes it
      expect(a.perShare.parts.cost, name).toBe(a.entry.price * a.entry.costFraction);
      // the budget's ceiling, worked a second way: equity × 2/300 ÷ the loss of a share, down to six decimals
      expect(BigInt(a.size.microShares), name).toBe(microWithin(times(whole(10_000_000, 100), whole(2, 300)), ratio(a.perShare.usd)));
      sizes.push(a.size.microShares);
    }
    expect(sizes).toEqual([75_935_753, 75_586_397, 74_726_616, 73_063_223]);
  });

  it('the price paid is that product worked EXACTLY and read as the nearest number: the engine\'s floating product can sit a last digit or two from it', () => {
    // THE READING BUILT (the build record, "where the code chose"): every comparison on the price paid reads one number,
    // as the scan reads a price. A close of 100 at 0.20% is 100.2 and nothing beside it.
    expect(sizeTradeOf(paidEdgeInput({ stop: 95, target: 120 })).entry.price).toBe(100.2);
    // over closes from 1.00 to 400.00 at every tier, the engine's own product is the same number or one within two of its last digits
    let same = 0;
    let apart = 0;
    for (let cents = 100; cents <= 40_000; cents += 7) {
      for (const tier of Object.values(TIERS)) {
        const exact = pricePaid(cents / 100, costFractionOf(tier));
        const engine = executedPriceFor('BUY', cents / 100, tier);
        if (exact === engine) same += 1; else apart += 1;
        expect(Math.abs(engine - exact)).toBeLessThanOrEqual(exact * 2 ** -51);
      }
    }
    expect(same).toBeGreaterThan(10_000);
    expect(apart).toBeGreaterThan(1_000); // the two readings do differ: never by a cent, by the last digits of a double
  });

  it('the loss of a share is plannedLoss.js\'s own sum, nothing rounded, on g worked here from the 61 bars', () => {
    const bars = pullbackBars();
    let g = 0;
    for (let i = 0; i < 60; i += 1) g = Math.max(g, 1 - bars[i].low / bars[i + 1].close);
    const a = size();
    const paid = pricePaid(100.4, MID);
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
    // the record names the option it was chosen with (the fill reads it there), the stop and the target it was chosen on
    // (the fill holds the setup to them), the rule's version, and its claim on cash: 74.726616 shares at 100.5004 are
    // 7,510.0547…, rounded UP to 7,510.06
    expect(plan).toEqual({
      id: `${SIGNAL}_FIXT_tf1`, symbol: 'FIXT', state: 'chosen', option: 'standard', shares: 74.726616, stop: 96.7459, target: 108.4, price: first.entry.price,
      plannedLossPerShare: first.perShare.usd, allowancePerShare: first.perShare.allowance, reservedCents: 751_006,
      // which window it fills in (Astra, 24 Dec 2026, question 2): the setup's own entry session, and the one window
      entrySession: ENTRY, window: '0900_central', version: 'trade-sizing/v0.6-provisional',
    });
    expect(plan.version).toBe(TRADE_SIZING_VERSION);
    expect([plan.window, plan.entrySession]).toEqual([FILL_WINDOW, first.entry.session]);
    const next = sizingInput();
    next.setup = setupOf(next.setup.levels, { symbol: 'OTHR' });
    next.book = { equityCents: 10_000_000, freeCashCents: 10_000_000 - plan.reservedCents, marksSession: SIGNAL, positions: [plan] };
    const second = sizeTradeOf(next);
    expect(second.setup).toMatchObject({ id: `${SIGNAL}_OTHR_tf1`, symbol: 'OTHR' });
    expect(limitOf(second, 'planned_risk').usedUsd).toBe(first.size.plannedLossUsd);
    expect(limitOf(second, 'stop_distance').usedUsd).toBe(first.size.toStopUsd);
    expect(limitOf(second, 'joint_stressed_loss').usedUsd).toBe(first.size.stressedLossUsd);
    expect(limitOf(second, 'single_position').usedUsd).toBe(0); // another stock
    expect(limitOf(second, 'cash_kept_free')).toMatchObject({ limitUsd: 82489.94 }); // 92,489.94 free less the 10,000 kept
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
    const wide = () => onLevels(sizingInput(), { stop: 96.7459, atr: 96 });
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
    onLevels(x, { close, stop: close * 0.95, atr: close * 0.05, target: close * 1.2 });
    x.prices.dollarVolume = { ...x.prices.dollarVolume, value: 1000 }; // one dollar of it may be taken
    const a = sizeTradeOf(x);
    expect(7 * close).toBe(1); // floating point makes it a whole dollar
    expect(a.entry.price).toBe(close); // no cost in this example: the price paid is the close
    expect(a.limits.find((l) => l.id === 'daily_volume')).toMatchObject({ microShares: 7_000_000, shares: 7 });
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'daily_volume', limits: ['daily_volume'] }] });
  });

  it('a book that already holds this setup\'s own plan gets no second size: the budget and the 20% are not handed out twice', () => {
    const first = size();
    const again = size({ book: { ...emptyBook(), freeCashCents: 10_000_000 - 751_006, positions: [plannedPositionOf(first)] } });
    expect(again.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'book_holds_this_setup', input: 'book.positions', id: `${SIGNAL}_FIXT_tf1` }] });
    expect([again.size, again.limits]).toEqual([null, null]);
    // held as an open position, the same
    expect(codesOf(size({ book: { ...emptyBook(), positions: [{ ...plannedPositionOf(first), state: 'open' }] } }))).toEqual(['book_holds_this_setup']);
    // wherever it stands in the list
    expect(codesOf(size({ book: { ...emptyBook(), positions: [position('OTHER'), position('ANOTHER'), { ...plannedPositionOf(first), state: 'open' }] } }))).toEqual(['book_holds_this_setup']);
    // and only this setup's own name: one that begins like it is another setup
    expect(size({ book: { ...emptyBook(), positions: [position(`${SIGNAL}_FIXT_tf10`, { symbol: 'OTHR' }), position(`${SIGNAL}_FIXT_tf`, { symbol: 'ELSE' })] } }).money.answer).toBe('sized');
    // another setup in the SAME stock is not refused by this rule (whether a book may hold one stock twice is task 7.1's):
    // it is sized, within what the stock's 20% has left
    const sameStock = size({ book: { ...emptyBook(), positions: [position(`${SIGNAL}_FIXT_dv1`, { symbol: SYMBOL })] } });
    expect(sameStock.money.answer).toBe('sized');
    expect(limitOf(sameStock, 'single_position')).toMatchObject({ usedUsd: 7500, roomUsd: 12500 });
  });

  it('a plan chosen and not filled counts at its planned price paid, exactly as an open position does at its mark', () => {
    // (a chosen plan is named by its setup's id; an open position by whatever name the book gives it)
    const book = (state) => ({ equityCents: 10_000_000, freeCashCents: 9_000_000, marksSession: SIGNAL, positions: [position(`${SIGNAL}_P_tf1`, { symbol: 'P', state })] });
    expect(size({ book: book('chosen') }).limits).toEqual(size({ book: book('open') }).limits);
    expect(POSITION_STATES).toEqual(['open', 'chosen']);
  });
});

describe('Astra\'s ruling 3: the 20% is for one stock across the book, not one setup', () => {
  it('her example: 100,000 of equity, 10,000 held and 7,500 chosen in the same stock leave 2,500, which at 100.5004 is 24.875522 shares', () => {
    const a = size({ book: sameStockBook() });
    expect(limitOf(a, 'single_position')).toMatchObject({ limitUsd: 20000, usedUsd: 17500, roomUsd: 2500, perShareUsd: 100.5004, shares: 24.875522, microShares: 24_875_522 });
    expect(a.size).toMatchObject({ shares: 24.875522, usd: 2500 });
    expect(a.binding).toBe('single_position');
    expect(a.bindingAll).toEqual(['single_position']);
    // worked a second way: (20,000 less 17,500) ÷ 100.5004, down to six decimals
    expect(BigInt(a.size.microShares)).toBe(microWithin(less(whole(20_000), whole(17_500)), ratio(100.5004)));
  });

  it('open positions count at their current marks, chosen plans at their planned prices paid; other stocks do not count', () => {
    const book = sameStockBook();
    book.positions[0].price = 110; // the held 100 shares now at 110: 11,000
    book.positions.push(position('OTHR', { shares: 150, plannedLossPerShare: 5, allowancePerShare: 1 })); // 15,000 of another stock
    book.equityCents = 10_100_000; // marked up by the 1,000
    book.freeCashCents = 6_750_000;
    const a = size({ book });
    // 20% of 101,000 is 20,200; 11,000 + 7,500 are in the stock; 1,700 is left
    expect(limitOf(a, 'single_position')).toMatchObject({ limitUsd: 20200, usedUsd: 18500, roomUsd: 1700, shares: 16.915355 }); // 1,700 ÷ 100.5004
    expect(a.binding).toBe('single_position');
  });

  it('the room left is never below zero: a stock already at or over its 20% takes no more, said with the limit; nothing is sold', () => {
    const at = (shares) => { const book = sameStockBook(); book.positions[0].shares = shares; book.freeCashCents = 10_000_000 - shares * 10_000 - 750_000; return size({ book }); };
    // 12,500 held and 7,500 chosen are exactly 20,000: nothing is left
    const full = at(125);
    expect(limitOf(full, 'single_position')).toMatchObject({ usedUsd: 20000, roomUsd: 0, shares: 0 });
    expect(full.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'single_position', limits: ['single_position'] }] });
    // 15,000 held: 2,500 over. The room is shown as it is and the ceiling is zero
    const over = at(150);
    expect(limitOf(over, 'single_position')).toMatchObject({ usedUsd: 22500, roomUsd: -2500, shares: 0, microShares: 0 });
    expect(over.money.reasons).toEqual([{ code: 'no_room', limit: 'single_position', limits: ['single_position'] }]);
    expect(JSON.stringify(over)).not.toMatch(/sell|sale|reduce/i);
    // one cent under the limit leaves one cent: under the book's smallest leg
    const book = sameStockBook();
    book.positions[0].price = 124.9999; // 100 shares: 12,499.99
    expect(limitOf(size({ book }), 'single_position')).toMatchObject({ usedUsd: 19999.99, roomUsd: 0.01, shares: 0.000099 }); // 0.01 ÷ 100.5004
  });

  it('every position must carry a usable stock symbol, written one way: one without it makes the book unusable, named', () => {
    const withSymbol = (symbol) => size({ book: { ...emptyBook(), freeCashCents: 9_250_000, positions: [position('HELD', { symbol })] } });
    for (const symbol of [undefined, null, '', 7, 'fixt', 'Fixt', 'FIXT ', ' FIXT', 'BRK.B', 'BRK/B', 'BRK B', 'BRK-', '-B', 'BRK--B', 'BRK-B-C', '1ABC', 'FIXT\n', ['FIXT']]) {
      expect(withSymbol(symbol).money.reasons, String(symbol)).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: ['HELD'], unnamed: 0 }]);
    }
    // the research list's own writing: capital letters and digits, a hyphen before a share class
    for (const symbol of ['FIXT', 'A', 'BRK-B', 'BF-A', 'X9', 'ABC-1']) expect(withSymbol(symbol).money.answer, symbol).toBe('sized');
    expect(['BRK-B', 'A', 'X9'].every(isSymbol) && !['brk-b', 'BRK.B', '', null].some(isSymbol)).toBe(true);
    // another writing of the same stock is never counted as another stock: it is not read at all
    expect(codesOf(withSymbol('fixt'))).toEqual(['book_position_unusable']);
    // and the setup's own symbol is held to the same writing
    for (const symbol of ['fixt', 'FIX.T', '', null]) {
      expect(size({ setup: { ...sizingInput().setup, symbol } }).money.reasons, String(symbol)).toEqual([{ code: 'setup_unreadable', input: 'setup', fields: ['symbol'] }]);
    }
  });

  it('one stock is one symbol, to the letter: a share class of it, or a stock whose symbol only begins like it, is another stock', () => {
    const beside = (symbol) => size({ book: { ...emptyBook(), freeCashCents: 9_250_000, positions: [position('HELD', { symbol })] } });
    // 7,500 held in each of these, none of it this stock's
    for (const symbol of ['FIXT-B', 'FIXTS', 'FIX', 'F', 'AFIXT', 'IXT']) {
      const a = beside(symbol);
      expect(limitOf(a, 'single_position'), symbol).toMatchObject({ limitUsd: 20000, usedUsd: 0, roomUsd: 20000 });
      expect(a.size.shares, symbol).toBe(74.726616);
    }
    expect(limitOf(beside('FIXT'), 'single_position')).toMatchObject({ limitUsd: 20000, usedUsd: 7500, roomUsd: 12500 });
    // and the other way: a setup in the share class beside a holding of the plain symbol
    const classB = sizingInput();
    classB.setup = setupOf(classB.setup.levels, { symbol: 'FIXT-B' });
    classB.book = { ...emptyBook(), freeCashCents: 9_250_000, positions: [position('HELD', { symbol: 'FIXT' })] };
    expect(limitOf(sizeTradeOf(classB), 'single_position')).toMatchObject({ usedUsd: 0, roomUsd: 20000 });
  });

  it('a chosen plan in the same stock is counted by the next sizing on the same book: the two never pass 20% together', () => {
    const first = size();
    const plan = plannedPositionOf(first);
    const next = sizingInput();
    next.setup = setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { family: 'dv1' });
    next.book = { equityCents: 10_000_000, freeCashCents: 10_000_000 - plan.reservedCents, marksSession: SIGNAL, positions: [plan] };
    const second = sizeTradeOf(next);
    expect(second.setup).toMatchObject({ id: `${SIGNAL}_FIXT_dv1`, symbol: 'FIXT', family: 'dv1' });
    // the first plan is 74.726616 shares at 100.5004 = 7,510.0547…; 12,489.945… is left of 20,000
    const used = times(ratio(74.726616), ratio(100.5004));
    expect(limitOf(second, 'single_position')).toMatchObject({ usedUsd: 7510.05, roomUsd: 12489.95 });
    expect(BigInt(limitOf(second, 'single_position').microShares)).toBe(microWithin(less(whole(20_000), used), ratio(second.entry.price)));
    expect(second.money.answer).toBe('sized');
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
    // A close so near the largest number that the price paid, a tenth of 1% above it, is past it. The 20-session high is
    // that close, so the scan found no target, and both are said.
    const x = sizingInput();
    const top = Number.MAX_VALUE;
    x.setup = setupOf(pullbackLevels({ close: top * 0.9999, low: top * 0.965, atr: top / 50, high: top * 0.9999 }));
    expect(x.setup.closeCheck).toEqual({ passed: false, failed: ['no_target'], tie: null });
    const a = sizeTradeOf(x);
    expect(a.money.reasons).toEqual([
      { code: 'no_target', input: 'setup.closeCheck', basis: 'signal_close' },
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
    // every reason the choice can give has its fixture; the five a fill alone can give have theirs in the fill's tests
    expect([...FOLLOW_ONLY_CASES.map((c) => c.reason), 'size_out_of_range', ...FILL_REASONS].sort()).toEqual([...FOLLOW_ONLY_REASONS].sort());
    expect(FILL_REASONS).toEqual(['fill_unreadable', 'opening_volume_unknown', 'plan_not_chosen', 'plan_unusable', 'window_over_limit']);
    expect(new Set(FOLLOW_ONLY_REASONS).size).toBe(FOLLOW_ONLY_REASONS.length);
    // two more with Astra's rulings of 24 Dec 2026: a family that is not a reviewed one (`family_not_supported`), and
    // a plan the fill cannot read (`plan_unusable`)
    expect(FOLLOW_ONLY_REASONS).toHaveLength(38);
    // the list is the order every answer gives its reasons in: held whole here
    expect(FOLLOW_ONLY_REASONS).toEqual([
      'setup_unreadable', 'family_not_supported', 'fill_unreadable', 'option_unknown', 'no_levels', 'levels_unusable', 'close_check_unknown', 'price_at_or_below_stop', 'no_target',
      'price_at_or_above_target', 'target_nearer_than_stop', 'close_check_failed', 'stop_band_unknown', 'stop_too_close', 'stop_too_far', 'schedule_unknown',
      'plan_health_unknown', 'plan_strained', 'plan_broken', 'report_unreadable', 'report_inside_hold', 'cost_unknown', 'fall_unknown', 'fall_window_stale',
      'fall_window_not_trusted', 'daily_volume_unknown', 'daily_volume_stale', 'opening_volume_unknown', 'book_unknown', 'book_marks_stale', 'book_position_unusable',
      'book_holds_this_setup', 'plan_not_chosen', 'plan_unusable', 'planned_loss_unknown', 'no_room', 'size_out_of_range', 'window_over_limit',
    ]);
    // a fixture the scan could not have made says so, and every other one is the scan's own record on its own levels
    expect(FOLLOW_ONLY_CASES.filter((c) => c.byHand).map((c) => c.reason)).toEqual([
      'setup_unreadable', 'family_not_supported', 'levels_unusable', 'close_check_unknown', 'price_at_or_below_stop', 'price_at_or_above_target', 'close_check_failed', 'stop_band_unknown', 'schedule_unknown',
    ]);
  });

  it('none of the choice\'s answers gives a reason of the fill', () => {
    for (const c of FOLLOW_ONLY_CASES) {
      const input = sizingInput();
      c.change(input);
      expect(codesOf(sizeTradeOf(input)).filter((code) => FILL_REASONS.includes(code)), c.reason).toEqual([]);
    }
    expect(MOMENTS).toEqual({ choice: 'choice', fill: 'fill' });
  });

  it('each reason names the input it speaks of, and a reason of a price check says its basis', () => {
    const named = {};
    const basis = {};
    for (const c of FOLLOW_ONLY_CASES) {
      const input = sizingInput();
      c.change(input);
      const [reason] = sizeTradeOf(input).money.reasons;
      named[c.reason] = reason.input ?? null;
      if (reason.basis !== undefined) basis[c.reason] = reason.basis;
    }
    // the scan's own check on the signal close, as stored, and the money answer's check on the price paid
    expect(basis).toEqual({
      price_at_or_below_stop: 'signal_close', no_target: 'signal_close', price_at_or_above_target: 'signal_close', target_nearer_than_stop: 'signal_close',
      close_check_failed: 'signal_close', stop_too_close: 'price_paid', stop_too_far: 'price_paid',
    });
    expect(PRICE_BASES).toEqual({ close: 'signal_close', paid: 'price_paid' });
    expect(MARK_BASES).toEqual({ choice: 'signal_close', fill: 'fill_price' });
    expect(named).toEqual({
      setup_unreadable: 'setup', family_not_supported: 'setup', report_unreadable: 'report', book_holds_this_setup: 'book.positions',
      price_at_or_below_stop: 'setup.closeCheck', no_target: 'setup.closeCheck', price_at_or_above_target: 'setup.closeCheck', target_nearer_than_stop: 'setup.closeCheck',
      close_check_failed: 'setup.closeCheck', stop_too_close: 'entry.price', stop_too_far: 'entry.price', plan_strained: 'health.state', plan_broken: 'health.state',
      option_unknown: 'option', no_levels: 'setup.levels', levels_unusable: 'setup.levels', close_check_unknown: 'setup.closeCheck', stop_band_unknown: 'setup.stopBand',
      schedule_unknown: 'setup.entrySession', plan_health_unknown: 'health.state', report_inside_hold: 'report.touches', cost_unknown: 'cost',
      fall_unknown: 'prices.fallWindow', fall_window_stale: 'prices.fallWindow', fall_window_not_trusted: 'prices.fallWindowTrusted',
      daily_volume_unknown: 'prices.dollarVolume', daily_volume_stale: 'prices.dollarVolume', book_unknown: 'book', book_marks_stale: 'book.marksSession',
      book_position_unusable: 'book.positions', planned_loss_unknown: 'setup.levels', no_room: null,
    });
  });

  it('every reason is listed, not only the first, and always in the fixed order', () => {
    const mixed = (reasons) => { const input = sizingInput(); for (const reason of reasons) FOLLOW_ONLY_CASES.find((c) => c.reason === reason).change(input); return sizeTradeOf(input); };
    const a = mixed(['book_marks_stale', 'plan_broken', 'stop_too_close', 'option_unknown', 'daily_volume_stale']);
    expect(codesOf(a)).toEqual(['option_unknown', 'stop_too_close', 'plan_broken', 'daily_volume_stale', 'book_marks_stale']);
    expect(a.size).toBeNull();
    // with the cost unknown too there is no price paid, so the band has nothing to be judged on: the cost is the reason
    // said, and the scan's own reading on the close (too close, 2.39% under it) is reported and is no reason by itself
    const noCost = mixed(['book_marks_stale', 'cost_unknown', 'plan_broken', 'stop_too_close', 'option_unknown', 'daily_volume_stale']);
    expect(codesOf(noCost)).toEqual(['option_unknown', 'plan_broken', 'cost_unknown', 'daily_volume_stale', 'book_marks_stale']);
    expect(noCost.stop).toEqual({ price: 98, basis: null, distance: null, side: null, forBook: null, tie: null, scan: { side: 'below', distance: (100.4 - 98) / 100.4, tie: null } });
    expect(noCost.target).toEqual({ price: 108.4, basis: null, check: 'unknown', reward: null, risk: null, tie: null, scan: 'passed' });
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

  it('a stop a hundredth of a cent under the close gets no size: nothing is worked out for a setup the band refused', () => {
    const a = sizeTradeOf(onLevels(sizingInput(), { stop: 100.3999 }));
    // 0.1005 under the price paid of 100.5004: a tenth of 1%
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'stop_too_close', input: 'entry.price', basis: 'price_paid', price: 100.5004, distance: (100.5004 - 100.3999) / 100.5004, bound: 0.03 }] });
    expect([a.size, a.limits, a.binding]).toEqual([null, null, null]);
    expect(a.stop).toMatchObject({ price: 100.3999, side: 'below', forBook: null, scan: { side: 'below' } });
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
    // nor one that does not say it is usable: 61 good bars under no `ok` are not read
    for (const ok of [undefined, null, 'true', 1]) {
      const unsaid = sizingInput();
      unsaid.prices.fallWindow.ok = ok;
      expect(sizeTradeOf(unsaid).money.reasons, String(ok)).toEqual([{ code: 'fall_unknown', input: 'prices.fallWindow', because: 'window_missing' }]);
    }
    // the dates a fact states are shown only when they are dates: a start that is not one is shown as none
    const from = sizingInput();
    from.prices.dollarVolume.window.from = 7;
    expect(sizeTradeOf(from)).toMatchObject({ money: { answer: 'sized' }, inputs: { dollarVolume: { value: 97_550_000, from: null, to: SIGNAL } } });
    const to = sizingInput();
    to.prices.dollarVolume.window.to = 7;
    expect(sizeTradeOf(to).money.reasons).toEqual([{ code: 'daily_volume_stale', input: 'prices.dollarVolume', to: null }]);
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
    expect(withCheck({ passed: true, failed: ['under_1_to_1'], tie: null }).money.reasons).toEqual([{ code: 'target_nearer_than_stop', input: 'setup.closeCheck', basis: 'signal_close' }]);
    // the scan's check is shown as failed, and the money answer's own check, on the price paid, is not made for it
    expect(withCheck({ passed: true, failed: ['under_1_to_1'], tie: null }).target).toMatchObject({ scan: 'failed', check: 'unknown', basis: null });
    for (const passed of [false, null]) expect(withCheck({ passed, failed: [], tie: null }).money.reasons, String(passed)).toEqual([{ code: 'close_check_failed', input: 'setup.closeCheck', basis: 'signal_close', failed: [] }]);
    // a failure that is not a word at all is still a failure, and the rule does not throw on it
    expect(withCheck({ passed: false, failed: [Object.create(null), 7], tie: null }).money.reasons).toEqual([{ code: 'close_check_failed', input: 'setup.closeCheck', basis: 'signal_close', failed: ['not_a_word', 'not_a_word'] }]);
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
    expect(withSessions(null, SALE).entry).toMatchObject({ price: 100.5004, session: null });
    expect(size({ setup: { ...sizingInput().setup, signalSession: '10 Jun 2026' } }).money.reasons.map((r) => r.code)).toContain('schedule_unknown');
    // with no schedule the report cannot be placed: it refuses for the schedule and is not also guessed at
    expect(codesOf(size({ setup: { ...sizingInput().setup, entrySession: null }, report: { known: true, touches: DUE } }))).toEqual(['schedule_unknown']);
  });

  // ASTRA'S REVIEW OF PART 3 (25 Dec 2026), QUESTION 25: "Use the already imported getSessionForDate and require both
  // conditions. day?.isTradingDay === true && day.previousEtDate === signalFromId. Apply this when choosing a setup,
  // validating its own fill and checking every chosen reservation before grouping, including omitted plans. A
  // contradiction blocks the affected stock. Calendar uncertainty takes no money."
  it('question 25 when a setup is chosen: its entry session is the one its id gives, a trading day whose session before is the night its id names', () => {
    const moved = (entrySession, signal = SIGNAL) => { const input = sizingInput({ signal }); return sizeTradeOf({ ...input, setup: { ...input.setup, entrySession } }); };
    const refusal = (because, entrySession, night = SIGNAL) => ({ answer: 'follow_only', reasons: [{ code: 'schedule_unknown', input: 'setup.entrySession', because, entrySession, night }] });
    expect(ENTRY_OFF_ITS_ID).toEqual({ unreadable: 'not_a_date', night: 'id_names_no_night', calendar: 'calendar_does_not_reach', closed: 'not_a_trading_session', another: 'not_the_session_after_the_ids_night' });
    // THE CONTROL: Wednesday night's setup enters on Thursday the 11th
    expect(moved(ENTRY)).toEqual(size());
    expect(size().money.answer).toBe('sized');
    // Friday the 12th and Monday the 15th are trading days whose session before is not Wednesday; Saturday, Sunday and
    // Juneteenth (Friday the 19th, a market holiday) are no trading days. Each is after the night and before the sale
    for (const [entry, because] of [['2026-06-12', 'another'], ['2026-06-13', 'closed'], ['2026-06-14', 'closed'], ['2026-06-15', 'another'], ['2026-06-19', 'closed'], ['2026-06-22', 'another']]) {
      const a = moved(entry);
      expect(a.money, entry).toEqual(refusal(ENTRY_OFF_ITS_ID[because], entry));
      expect([a.size, a.limits, a.entry.session], entry).toEqual([null, null, null]);
    }
    // HER CASE: Friday night's setup enters on Monday the 15th. Saturday the 13th has the same session before it, and
    // is no trading day (the session before alone would pass it). Sunday too; and Tuesday is a session too late
    const FRIDAY = '2026-06-12';
    expect(moved('2026-06-15', FRIDAY).money.answer).toBe('sized');
    expect(moved('2026-06-13', FRIDAY).money).toEqual(refusal('not_a_trading_session', '2026-06-13', FRIDAY));
    expect(moved('2026-06-14', FRIDAY).money).toEqual(refusal('not_a_trading_session', '2026-06-14', FRIDAY));
    expect(moved('2026-06-16', FRIDAY).money).toEqual(refusal('not_the_session_after_the_ids_night', '2026-06-16', FRIDAY));
    // AN EARLY-CLOSE DAY IS A TRADING DAY, and the right one for the night before it: the day after Thanksgiving, and
    // Christmas Eve. The night of Christmas Eve enters on Monday the 28th
    for (const [signal, entry] of [['2026-11-25', '2026-11-27'], ['2026-12-23', '2026-12-24'], ['2026-12-24', '2026-12-28']]) {
      const input = sizingInput({ signal });
      expect(input.setup.entrySession, signal).toBe(entry);
      expect(sizeTradeOf(input).money.answer, signal).toBe('sized');
    }
    // Thanksgiving itself is a market holiday; and the early close is the wrong day for Tuesday night's setup
    expect(moved('2026-11-26', '2026-11-25').money).toEqual(refusal('not_a_trading_session', '2026-11-26', '2026-11-25'));
    expect(sizingInput({ signal: '2026-11-24' }).setup.entrySession).toBe('2026-11-25');
    expect(moved('2026-11-27', '2026-11-24').money).toEqual(refusal('not_the_session_after_the_ids_night', '2026-11-27', '2026-11-24'));
    // CALENDAR UNCERTAINTY TAKES NO MONEY. An entry session in a year the calendar does not hold:
    const beyond = size({ setup: { ...sizingInput().setup, entrySession: '2028-01-03', saleSessionIfDue: '2028-01-20' } });
    expect(beyond.money).toEqual(refusal('calendar_does_not_reach', '2028-01-03'));
    // and the first session it holds, whose session before is in a year it does not: the night cannot be confirmed
    const first = size({ setup: { ...sizingInput().setup, id: '2025-12-31_FIXT_tf1', signalSession: '2025-12-31', entrySession: '2026-01-02', saleSessionIfDue: '2026-01-20' } });
    expect(first.money.reasons.find((r) => r.code === 'schedule_unknown')).toEqual({ code: 'schedule_unknown', input: 'setup.entrySession', because: 'calendar_does_not_reach', entrySession: '2026-01-02', night: '2025-12-31' });
    expect(first.size).toBeNull();
    // it is said beside every other reason, in the fixed order, and once
    expect(codesOf(size({ setup: { ...sizingInput().setup, entrySession: '2026-06-13' }, health: { state: 'broken' }, cost: null }))).toEqual(['schedule_unknown', 'plan_broken', 'cost_unknown']);
    // A SETUP WHOSE ID DOES NOT AGREE WITH ITS RECORD has been said, as a setup that cannot be read: its id's night is
    // not asked of the calendar as well
    expect(codesOf(size({ setup: { ...sizingInput().setup, id: `${NIGHT_BEFORE}_FIXT_tf1` } }))).toEqual(['setup_unreadable']);
  });

  it('question 25, the comparison itself: over every night of 2026 and 2027 exactly one date passes, the next session, by a calendar written out here', () => {
    // her two dates: Monday the 15th and Saturday the 13th of June both have Friday the 12th as the session before them
    expect(entryOffItsIdOf('2026-06-15', '2026-06-12')).toBeNull();
    expect(entryOffItsIdOf('2026-06-13', '2026-06-12')).toBe('not_a_trading_session');
    const TABLE = [
      ['2026-06-14', '2026-06-12', 'not_a_trading_session'], ['2026-06-16', '2026-06-12', 'not_the_session_after_the_ids_night'], ['2026-06-12', '2026-06-12', 'not_the_session_after_the_ids_night'],
      ['2026-06-11', '2026-06-12', 'not_the_session_after_the_ids_night'], ['2026-11-27', '2026-11-25', null], ['2026-11-26', '2026-11-25', 'not_a_trading_session'],
      ['2026-11-27', '2026-11-26', 'not_the_session_after_the_ids_night'], ['2026-11-27', '2026-11-24', 'not_the_session_after_the_ids_night'], ['2026-12-24', '2026-12-23', null],
      ['2026-12-28', '2026-12-24', null], ['2026-12-25', '2026-12-24', 'not_a_trading_session'], ['2027-01-04', '2026-12-31', null],
      ['2028-01-03', '2027-12-31', 'calendar_does_not_reach'], ['2025-12-31', '2025-12-30', 'calendar_does_not_reach'], ['2026-01-02', '2025-12-31', 'calendar_does_not_reach'],
      // no date at all: the calendar takes the 31st of June for the 1st of July, a Wednesday, so it is asked to be a date first
      ['2026-06-31', '2026-06-30', 'not_a_date'], ['2026-13-01', '2026-06-30', 'not_a_date'], ['15 Jun 2026', '2026-06-12', 'not_a_date'], [null, '2026-06-12', 'not_a_date'], [undefined, '2026-06-12', 'not_a_date'], [20260615, '2026-06-12', 'not_a_date'],
      // a night the market did not trade: no session is the one after it
      ['2026-06-15', '2026-06-13', 'not_the_session_after_the_ids_night'],
      // and a night that is no date: nothing is the session after it. THE FIRST TRADING DAY THE CALENDAR HOLDS (2 January
      // 2026) has no session before it, and a night of null would equal that: it passed, until the fresh review of Part 4
      ['2026-06-15', null, 'id_names_no_night'], ['2026-06-15', undefined, 'id_names_no_night'], ['2026-06-15', '', 'id_names_no_night'], ['2026-06-15', '2026-06-31', 'id_names_no_night'], ['2026-06-15', 20260612, 'id_names_no_night'],
      ['2026-01-02', null, 'id_names_no_night'], ['2026-01-02', undefined, 'id_names_no_night'], ['2026-01-02', '', 'id_names_no_night'], ['2026-01-02', 'null', 'id_names_no_night'],
      // a date that is none is said first
      [null, null, 'not_a_date'],
    ];
    for (const [entry, night, why] of TABLE) expect(entryOffItsIdOf(entry, night), `${entry} after ${night}`).toBe(why);
    // the night an id names is its first part, for an id of the scan's form and no other
    expect(nightOfId(`${SIGNAL}_FIXT_tf1`)).toBe(SIGNAL);
    expect(nightOfId('2026-06-12_BRK-B_dv1')).toBe('2026-06-12');
    for (const id of ['A_PLAN', `${SIGNAL}_FIXT`, `${SIGNAL}_FIXT_`, `${SIGNAL}_fixt_tf1`, `${SIGNAL}_FIXT_tf1_x`, `x${SIGNAL}_FIXT_tf1`, '2026-06-31_FIXT_tf1', '', null, undefined, 7]) expect(nightOfId(id), String(id)).toBeNull();

    // EVERY NIGHT. The market's days written out a second time, here: Monday to Friday, less the exchange's holidays
    const HOLIDAYS = [
      '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
      '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
    ];
    const DAY = 86_400_000;
    const dateOf = (ms) => new Date(ms).toISOString().slice(0, 10);
    const days = [];
    for (let ms = Date.UTC(2025, 11, 20); ms <= Date.UTC(2028, 0, 15); ms += DAY) days.push(dateOf(ms));
    const trades = (date) => ['2026', '2027'].includes(date.slice(0, 4)) && ![0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay()) && !HOLIDAYS.includes(date);
    const sessions = days.filter(trades);
    expect([sessions.length, sessions[0], sessions.at(-1)]).toEqual([502, '2026-01-02', '2027-12-31']);
    const counted = { nights: 0, others: 0, scanAgrees: 0 };
    const levels = sizingInput().setup.levels;
    for (const [i, night] of days.entries()) {
      // every date from a fortnight before the night to three weeks after it
      const passes = days.slice(Math.max(0, i - 14), i + 22).filter((date) => entryOffItsIdOf(date, night) === null);
      const at = sessions.indexOf(night);
      if (at >= 0 && at + 1 < sessions.length) {
        // a night the market traded, with a session after it in the calendar: that session passes, and no other date
        expect(passes, night).toEqual([sessions[at + 1]]);
        counted.nights += 1;
        // and it is the entry session the scan's own schedule gives that night, wherever the scan gives a whole schedule
        const scans = setupOf(levels, { signal: night });
        if (scans.entrySession !== null && scans.saleSessionIfDue !== null) {
          expect(scans.entrySession, night).toBe(sessions[at + 1]);
          counted.scanAgrees += 1;
        }
      } else {
        // a weekend, a holiday, a date in a year the calendar does not hold, or its last session: no date passes
        expect(passes, night).toEqual([]);
        counted.others += 1;
      }
    }
    expect(counted).toEqual({ nights: 501, others: days.length - 501, scanAgrees: 490 });
  }, 60_000); // the scan's own schedule is worked out for 501 nights: seconds, on a busy machine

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
    // A CHOSEN PLAN SAYS WHICH WINDOW IT FILLS IN (Astra, 24 Dec 2026, question 2): its entry session, and the one window.
    // One that does not is never read as a plan of no window, outside every stock's volume: the book cannot be read
    const A_PLAN = `${SIGNAL}_A_tf1`;
    const chosen = position(A_PLAN, { symbol: 'A', state: 'chosen' });
    expect(chosen).toMatchObject({ entrySession: ENTRY, window: FILL_WINDOW });
    expect(withPositions([chosen]).money.answer).toBe('sized');
    for (const fields of [{ entrySession: null }, { entrySession: undefined }, { entrySession: '2026-6-11' }, { entrySession: '2026-06-31' }, { entrySession: 20260611 }, { window: null }, { window: undefined }, { window: '1200_central' }]) {
      expect(withPositions([{ ...chosen, ...fields }]).money.reasons, JSON.stringify(fields)).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: [A_PLAN], unnamed: 0 }]);
    }
    // A CHOSEN PLAN IS NAMED BY ITS SETUP'S ID (`{session}_{symbol}_{family}`; the fresh review of Part 3). One named
    // any other way names no stock, so it cannot be held to the stock its record says, nor put in any stock's window:
    // the book cannot be read, whichever stock is being sized. An open position is named as the book names it
    for (const id of ['A', 'A_PLAN', `${SIGNAL}_A`, `${SIGNAL}_A_`, `${SIGNAL}_a_tf1`, `${SIGNAL}_A.B_tf1`, `${SIGNAL}_A_tf1_x`, `${SIGNAL}__tf1`, `x${SIGNAL}_A_tf1`, '2026-06-31_A_tf1', '2026-6-10_A_tf1']) {
      expect(withPositions([{ ...chosen, id }]).money.reasons, id).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: [id], unnamed: 0 }]);
      expect(withPositions([{ ...position(id), symbol: 'A' }]).money.answer, id).toBe('sized');
    }
    // (a family's name is not held to the reviewed three: a share class in the symbol, and any family, name a stock)
    for (const id of [`${SIGNAL}_BRK-B_tf1`, `${SIGNAL}_A_zz9`]) expect(withPositions([{ ...chosen, id, symbol: id.split('_')[1] }]).money.answer, id).toBe('sized');
    // A CHOSEN PLAN SAYS ITS CLAIM ON CASH, its shares at its planned price paid rounded up to the cent, whichever
    // setup is being sized: 75 shares at 100 claim 7,500.00. One that says another claim, or none, was changed after
    // the rule made it, and its shares are no more to be trusted than its claim. (v0.4 as first built held only the
    // plan being filled to its claim, and counted every other plan at whatever shares its record said.)
    expect(chosen.reservedCents).toBe(750_000);
    for (const fields of [{ reservedCents: 750_001 }, { reservedCents: 749_999 }, { reservedCents: 0 }, { reservedCents: null }, { reservedCents: undefined }, { reservedCents: '750000' }, { reservedCents: 750_000.5 }, { shares: 74 }, { price: 100.01 }]) {
      expect(withPositions([{ ...chosen, ...fields }]).money.reasons, JSON.stringify(fields)).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: [A_PLAN], unnamed: 0 }]);
      expect(positionUseOf({ ...chosen, ...fields }), JSON.stringify(fields)).toBeNull();
    }
    // the claim is rounded UP: 75.000001 shares at 100.01 are 7,500.7501 dollars, and claim 7,500.76
    expect(withPositions([{ ...chosen, shares: 75.000001, price: 100.01, reservedCents: 750_076 }]).money.answer).toBe('sized');
    expect(codesOf(withPositions([{ ...chosen, shares: 75.000001, price: 100.01, reservedCents: 750_075 }]))).toEqual(['book_position_unusable']);
    expect(positionUseOf(chosen)).toMatchObject({ symbol: 'A', state: 'chosen', claimCents: 750_000n, entrySession: ENTRY });
    // an open position has traded already and says none of the three
    expect(Object.keys(position('A'))).not.toContain('entrySession');
    expect(Object.keys(position('A'))).not.toContain('window');
    expect(Object.keys(position('A'))).not.toContain('reservedCents');
    expect(withPositions([{ ...position('A'), reservedCents: 1 }]).money.answer).toBe('sized');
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

  it('a date is a day its month has: the last day of each month is one, the day after it is not; a day is then asked of the calendar', () => {
    const LAST = { '01': 31, '02': 28, '03': 31, '04': 30, '05': 31, '06': 30, '07': 31, '08': 31, '09': 30, '10': 31, '11': 30, '12': 31 };
    // The last day of each month of 2027 is a day. The market is open on seven of them: sessions after the hold, sized
    // with nothing stated. It is closed on five (three Sundays, a Saturday, and Memorial Day on 31 May): a day, and no
    // session a report can affect.
    const OPEN = ['03', '04', '06', '08', '09', '11', '12'];
    const at = (touches) => size({ report: { known: true, touches } });
    for (const [month, last] of Object.entries(LAST)) {
      const day = `2027-${month}-${last}`;
      if (OPEN.includes(month)) expect(at(day), month).toMatchObject({ money: { answer: 'sized' }, stated: [], inputs: { report: { place: 'after_hold' } } });
      else expect(at(day).money.reasons, month).toEqual([{ code: 'report_unreadable', input: 'report', because: 'not_a_trading_session', touches: day }]);
      // the day after it is no day at all: the date itself cannot be read, and nothing is asked of the calendar
      expect(at(`2027-${month}-${last + 1}`).money.reasons, month).toEqual([{ code: 'report_unreadable', input: 'report' }]);
    }
    // The 29th of February: a day in 2028 and in 2400, none in 2027, 2100 or 2200. Where it is a day, the calendar
    // does not hold that year and the answer says so; where it is none, the date is what cannot be read
    for (const year of [2028, 2400]) expect(at(`${year}-02-29`).money.reasons, String(year)).toEqual([{ code: 'report_unreadable', input: 'report', because: 'calendar_does_not_reach', touches: `${year}-02-29` }]);
    for (const year of [2027, 2100, 2200]) expect(at(`${year}-02-29`).money.reasons, String(year)).toEqual([{ code: 'report_unreadable', input: 'report' }]);
  });

  it('Astra\'s ruling 2: a report date, by the session it affects', () => {
    const at = (touches) => size({ report: { known: true, touches } });
    // THE ENTRY SESSION THROUGH THE SCHEDULED SALE, both included: Follow it only
    for (const inside of [ENTRY, '2026-06-12', '2026-06-18', DUE, SALE]) {
      const a = at(inside);
      expect(a.money, inside).toEqual({ answer: 'follow_only', reasons: [{ code: 'report_inside_hold', input: 'report.touches', touches: inside, from: ENTRY, through: SALE }] });
      expect(a.inputs.report).toEqual({ known: true, touches: inside, place: 'inside_hold' });
      expect(a.stated).toEqual([]);
    }
    // BEFORE THE ENTRY SESSION: a stale date, a report already out. The next one is not known: stated, and sizing is allowed.
    // (Each is a session of a year the market calendar holds: a date of 2025 is no longer one it can confirm.)
    for (const stale of ['2026-01-05', '2026-03-17', NIGHT_BEFORE, SIGNAL]) {
      const a = at(stale);
      expect(a, stale).toMatchObject({ money: { answer: 'sized', reasons: [] }, stated: ['report_date_unknown'], size: { shares: 74.726616 } });
      expect(a.inputs.report).toEqual({ known: true, touches: stale, place: 'before_entry' });
    }
    // AFTER THE SCHEDULED SALE: sizing allowed, nothing stated
    for (const after of [DAY_AFTER_SALE, '2026-07-21', '2027-01-15']) {
      const a = at(after);
      expect(a, after).toMatchObject({ money: { answer: 'sized', reasons: [] }, stated: [], size: { shares: 74.726616 } });
      expect(a.inputs.report).toEqual({ known: true, touches: after, place: 'after_hold' });
    }
    // the two edges, a day either side: the signal night is before, the entry session inside; the sale inside, the day after it after
    expect([SIGNAL, ENTRY, SALE, DAY_AFTER_SALE].map((d) => at(d).inputs.report.place)).toEqual(['before_entry', 'inside_hold', 'inside_hold', 'after_hold']);
    expect(REPORT_PLACES).toEqual({ before: 'before_entry', inside: 'inside_hold', after: 'after_hold' });
    // not known at all is stated the same way, and shown as not known
    expect(size({ report: null }).inputs.report).toEqual({ known: false, touches: null, place: null });
    // said to be known but unreadable: Follow it only, and nothing is shown as read
    expect(size({ report: { known: true, touches: 'soon' } })).toMatchObject({ money: { reasons: [{ code: 'report_unreadable', input: 'report' }] }, inputs: { report: null }, stated: [] });
  });

  it('a stale report date is stated on a refusal too, and never turns one into a size', () => {
    const a = size({ report: { known: true, touches: NIGHT_BEFORE }, health: { state: 'broken' } });
    expect(a).toMatchObject({ money: { answer: 'follow_only', reasons: [{ code: 'plan_broken' }] }, stated: ['report_date_unknown'] });
    // the report released after the signal night's close affects the ENTRY session: handed in as that session, it is caught.
    // Handed in as the signal night, it is not: which session a report affects is the caller's to hand in correctly.
    expect(codesOf(size({ report: { known: true, touches: ENTRY } }))).toEqual(['report_inside_hold']);
    expect(size({ report: { known: true, touches: SIGNAL } }).money.answer).toBe('sized');
  });

  // QUESTION 8, RULED (Astra, 24 Dec 2026, question 4). A known report date must be a real trading session on the
  // maintained market calendar, wherever it lies: a weekend, a holiday or a date the calendar does not hold, handed in
  // as the session a report affects, is `report_unreadable`. (v0.3 refused only a date between the signal night and
  // the entry session, told from the setup's own two sessions, and placed a closed day anywhere else like the session
  // after it. Each of the three rows below fails under that code.)
  const noSession = (touches) => ({ answer: 'follow_only', reasons: [{ code: 'report_unreadable', input: 'report', because: 'not_a_trading_session', touches }] });
  const outOfReach = (touches) => ({ answer: 'follow_only', reasons: [{ code: 'report_unreadable', input: 'report', because: 'calendar_does_not_reach', touches }] });

  it('question 8: Saturday 13 June 2026 given as a known report session is report_unreadable, wherever it lies; so is a Sunday', () => {
    // INSIDE THE HOLD: the worked example enters on Thursday 11 June and is sold by Monday the 29th. v0.3 placed
    // Saturday the 13th like Monday the 15th and said `report_inside_hold`
    const inside = size({ report: { known: true, touches: '2026-06-13' } });
    expect(inside.money).toEqual(noSession('2026-06-13'));
    expect([inside.size, inside.limits, inside.stated, inside.inputs.report]).toEqual([null, null, [], null]);
    // BETWEEN THE SIGNAL NIGHT AND THE ENTRY: the pullback found on Friday 12 June enters on Monday the 15th
    const friday = (report) => sizeTradeOf({ ...sizingInput({ signal: '2026-06-12' }), report });
    expect(sizingInput({ signal: '2026-06-12' }).setup).toMatchObject({ id: '2026-06-12_FIXT_tf1', signalSession: '2026-06-12', entrySession: '2026-06-15', saleSessionIfDue: '2026-07-01' });
    // with no report date known it is the worked example's size, on the same figures a week on
    expect(friday({ known: false })).toMatchObject({ money: { answer: 'sized', reasons: [] }, stated: ['report_date_unknown'], size: { shares: 74.726616 } });
    for (const closed of ['2026-06-13', '2026-06-14']) {
      const a = friday({ known: true, touches: closed });
      expect(a.money, closed).toEqual(noSession(closed));
      expect([a.size, a.limits, a.stated, a.inputs.report], closed).toEqual([null, null, [], null]);
    }
    // BEFORE THE SIGNAL NIGHT: Sunday 7 June. v0.3 placed it like Monday the 8th: stated, and sized
    expect(size({ report: { known: true, touches: '2026-06-07' } }).money).toEqual(noSession('2026-06-07'));
    // AFTER THE SCHEDULED SALE: Saturday 4 July. v0.3 sized it, with nothing stated
    expect(size({ report: { known: true, touches: '2026-07-04' } }).money).toEqual(noSession('2026-07-04'));
    // the sessions either side are read as ever: the signal night is a report already out, the entry session is inside
    expect(friday({ known: true, touches: '2026-06-12' })).toMatchObject({ money: { answer: 'sized' }, stated: ['report_date_unknown'], inputs: { report: { place: 'before_entry' } } });
    expect(friday({ known: true, touches: '2026-06-15' }).money.reasons).toEqual([{ code: 'report_inside_hold', input: 'report.touches', touches: '2026-06-15', from: '2026-06-15', through: '2026-07-01' }]);
  });

  it('question 8: a market holiday is no session either: between the two sessions, inside the hold, or after the sale', () => {
    // Friday 19 June 2026 is a market holiday: the pullback found on Thursday the 18th enters on Monday the 22nd.
    const thursday = (report) => sizeTradeOf({ ...sizingInput({ signal: '2026-06-18' }), report });
    expect(sizingInput({ signal: '2026-06-18' }).setup).toMatchObject({ signalSession: '2026-06-18', entrySession: '2026-06-22' });
    expect(thursday({ known: false })).toMatchObject({ money: { answer: 'sized', reasons: [] }, size: { shares: 74.726616 } });
    // the holiday, then the Saturday and the Sunday after it
    for (const closed of ['2026-06-19', '2026-06-20', '2026-06-21']) {
      const a = thursday({ known: true, touches: closed });
      expect(a.money, closed).toEqual(noSession(closed));
      expect([a.size, a.inputs.report], closed).toEqual([null, null]);
    }
    expect(thursday({ known: true, touches: '2026-06-18' })).toMatchObject({ money: { answer: 'sized' }, stated: ['report_date_unknown'] });
    expect(codesOf(thursday({ known: true, touches: '2026-06-22' }))).toEqual(['report_inside_hold']);
    // the same holiday inside the worked example's hold (11 to 29 June), where v0.3 said `report_inside_hold`; and
    // Friday 3 July, the day the market keeps Independence Day, after the sale, where v0.3 gave a size
    expect(size({ report: { known: true, touches: '2026-06-19' } }).money).toEqual(noSession('2026-06-19'));
    expect(size({ report: { known: true, touches: '2026-07-03' } }).money).toEqual(noSession('2026-07-03'));
    // and on the worked example the sessions themselves are placed as ever
    expect(codesOf(size({ report: { known: true, touches: SIGNAL } }))).toEqual([]);
    expect(codesOf(size({ report: { known: true, touches: ENTRY } }))).toEqual(['report_inside_hold']);
  });

  it('question 8: a session the market closes early is a trading session: a report on it is placed by the schedule like any other', () => {
    // The day after Thanksgiving and Christmas Eve close at 1:00 PM Eastern, and trade. After the worked example's
    // sale each is clear: sized, and nothing stated
    for (const early of ['2026-11-27', '2026-12-24', '2027-11-26']) {
      expect(size({ report: { known: true, touches: early } }), early).toMatchObject({ money: { answer: 'sized', reasons: [] }, stated: [], size: { shares: 74.726616 }, inputs: { report: { known: true, touches: early, place: 'after_hold' } } });
    }
    // INSIDE A HOLD it blocks like any session: the pullback found on Tuesday 24 November enters on Wednesday the 25th
    const tuesday = (report) => sizeTradeOf({ ...sizingInput({ signal: '2026-11-24' }), report });
    expect(sizingInput({ signal: '2026-11-24' }).setup).toMatchObject({ signalSession: '2026-11-24', entrySession: '2026-11-25', saleSessionIfDue: '2026-12-11' });
    expect(tuesday({ known: true, touches: '2026-11-27' }).money).toEqual({ answer: 'follow_only', reasons: [{ code: 'report_inside_hold', input: 'report.touches', touches: '2026-11-27', from: '2026-11-25', through: '2026-12-11' }] });
    // Thanksgiving itself, the day before it, is no session
    expect(tuesday({ known: true, touches: '2026-11-26' }).money).toEqual(noSession('2026-11-26'));
    // AND IT IS AN ENTRY SESSION LIKE ANY OTHER: the pullback found on Wednesday the 25th enters on Friday the 27th
    const wednesday = sizingInput({ signal: '2026-11-25' });
    expect(wednesday.setup).toMatchObject({ entrySession: '2026-11-27' });
    expect(sizeTradeOf({ ...wednesday, report: { known: true, touches: '2026-11-27' } }).money.reasons).toMatchObject([{ code: 'report_inside_hold', touches: '2026-11-27', from: '2026-11-27' }]);
  });

  it('question 8: the calendar is the maintained one; a date in a year it does not hold is unsupported, and no size; a real session is placed by the setup\'s own schedule', () => {
    // 2026 and 2027 are held. A report already out in 2025, or one due in 2028, cannot be confirmed as a session
    for (const beyond of ['2025-11-04', '2025-12-31', '2028-01-03', '2028-02-29']) {
      const a = size({ report: { known: true, touches: beyond } });
      expect(a.money, beyond).toEqual(outOfReach(beyond));
      expect([a.size, a.stated, a.inputs.report], beyond).toEqual([null, [], null]);
    }
    // A REAL SESSION IS PLACED BY THE SETUP'S OWN SCHEDULE, as ever (the Friday setup above), AND THAT SCHEDULE IS THE
    // ONE ITS ID GIVES (Astra, 25 Dec 2026, question 25). A record whose entry session is Monday the 15th for a signal
    // on Wednesday the 10th is no record of the scan's: the session after the 10th is the 11th. No size, whatever its
    // report says. (v0.3 to v0.5 placed a report by that record's own entry session, and sized it.) The report's date
    // is still asked of the calendar, and said beside it
    const later = (touches) => size({ setup: { ...sizingInput().setup, entrySession: '2026-06-15' }, report: { known: true, touches } });
    const offItsId = { code: 'schedule_unknown', input: 'setup.entrySession', because: 'not_the_session_after_the_ids_night', entrySession: '2026-06-15', night: SIGNAL };
    for (const touches of ['2026-06-15', '2026-06-11']) expect(later(touches).money, touches).toEqual({ answer: 'follow_only', reasons: [offItsId] });
    for (const closed of ['2026-06-13', '2026-06-14']) expect(later(closed).money, closed).toEqual({ answer: 'follow_only', reasons: [offItsId, ...noSession(closed).reasons] });
    // it is said beside every other reason, in the fixed order, and never twice
    expect(codesOf(size({ report: { known: true, touches: '2026-06-13' }, health: { state: 'broken' }, cost: null }))).toEqual(['plan_broken', 'report_unreadable', 'cost_unknown']);
    // with no schedule the date is still asked of the calendar: a closed day is said beside the schedule, a session is not
    const noSchedule = (touches) => size({ setup: { ...sizingInput().setup, entrySession: null }, report: { known: true, touches } });
    expect(noSchedule('2026-06-13').money.reasons).toEqual([{ code: 'schedule_unknown', input: 'setup.entrySession' }, ...noSession('2026-06-13').reasons]);
    expect(codesOf(noSchedule('2026-06-15'))).toEqual(['schedule_unknown']);
  });

  it('with no schedule a report date cannot be placed: the schedule is the reason said, and the date is not called unknown', () => {
    const a = size({ setup: { ...sizingInput().setup, saleSessionIfDue: null }, report: { known: true, touches: DUE } });
    expect(codesOf(a)).toEqual(['schedule_unknown']);
    expect(a.stated).toEqual([]);
    expect(a.inputs.report).toEqual({ known: true, touches: DUE, place: null });
    // a report that is not known is stated as ever
    expect(size({ setup: { ...sizingInput().setup, saleSessionIfDue: null }, report: null }).stated).toEqual(['report_date_unknown']);
  });
});

describe('Astra\'s ruling 1: the money answer is judged on the price paid, with the setup\'s own stop and target', () => {
  // A small company, cost 0.20%: a close of 100 is a price paid of 100.20. The pullback's range (3.0564) and bars (g 2%).
  // Every setup here is the scan's own record on levels that agree: the stop asked for is the low less a quarter of the range.
  // (`atr`: a smaller range, for a stop a few cents under the close, so that the low it is worked out from is under the close too)
  const edge = (stop, target = 120, atr = undefined) => sizeTradeOf(paidEdgeInput({ stop, target, atr }));
  const onPaid = (distance, bound) => ({ input: 'entry.price', basis: 'price_paid', price: 100.2, distance, bound });

  it('Astra\'s first case: a stop of 92.05 is 7.95% under the close and 8.1337% under the price paid: Follow it only', () => {
    const a = edge(92.05);
    expect(a.entry).toMatchObject({ price: 100.2, mark: 100, costFraction: 0.002 });
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'stop_too_far', ...onPaid((100.2 - 92.05) / 100.2, 0.08) }] });
    expect(a.money.reasons[0].distance).toBeCloseTo(0.081337, 6);
    expect(a.stop).toEqual({ price: 92.05, basis: 'price_paid', distance: (100.2 - 92.05) / 100.2, side: 'above', forBook: null, tie: null, scan: { side: 'inside', distance: (100 - 92.05) / 100, tie: null } });
    expect([a.size, a.limits]).toEqual([null, null]);
  });

  it('Astra\'s second case: a stop of 97.10 is 2.90% under the close (too close, by the scan) and 3.0938% under the price paid: sized, 79.737186 shares', () => {
    const a = edge(97.1);
    expect(a.money).toEqual({ answer: 'sized', reasons: [] });
    // the scan's side on the close is its own, reported, and no reason by itself
    expect(a.stop).toEqual({ price: 97.1, basis: 'price_paid', distance: (100.2 - 97.1) / 100.2, side: 'inside', forBook: (100.2 - 97.1) / 100.2, tie: null, scan: { side: 'below', distance: (100 - 97.1) / 100, tie: null } });
    expect(a.stop.distance).toBeCloseTo(0.030938, 6);
    // 3.10 to the stop + 3.0564 of range + 2.004 for the worst fall + 0.2004 to sell = 8.3608; 666.666… ÷ 8.3608 = 79.7371862…
    expect(a.perShare.parts.toStop).toBeCloseTo(3.1, 10);
    expect(a.perShare.parts.atr14).toBe(3.0564);
    expect(a.perShare.parts.overnight).toBeCloseTo(2.004, 10);
    expect(a.perShare.parts.cost).toBeCloseTo(0.2004, 10);
    expect(a.perShare.usd).toBeCloseTo(8.3608, 10);
    expect(a.size).toMatchObject({ shares: 79.737186, microShares: 79_737_186 });
    expect(BigInt(a.size.microShares)).toBe(microWithin(times(whole(100_000), whole(2, 300)), ratio(a.perShare.usd)));
    expect(a.binding).toBe('budget');
  });

  it('Astra\'s third case: stop 95, target 105: 5.00 either way on the close, 4.80 of reward against 5.20 of risk on the price paid: Follow it only', () => {
    const a = edge(95, 105);
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'target_nearer_than_stop', ...onPaid(4.8, 5.2) }] });
    expect(a.target).toEqual({ price: 105, basis: 'price_paid', check: 'failed', reward: 4.8, risk: 5.2, tie: null, scan: 'passed' });
    // the scan passed it on the close, at a tie, and that stays its answer
    expect(paidEdgeInput({ stop: 95, target: 105 }).setup.closeCheck).toEqual({ passed: true, failed: [], tie: { at: ['one_to_one'], agrees: true } });
    expect(a.stop).toMatchObject({ side: 'inside', basis: 'price_paid' }); // 5.19% under the price paid: the band is not the reason
  });

  it('exactly 8% on the price paid passes, and the book is handed 0.08 itself: 100.20 with a stop of 92.184 (Astra\'s test)', () => {
    const a = edge(92.184);
    // floating point alone puts it outside: (100.2 less 92.184) ÷ 100.2 is written 0.08000000000000006
    expect((100.2 - 92.184) / 100.2).toBeGreaterThan(0.08);
    expect(a.money).toEqual({ answer: 'sized', reasons: [] });
    expect(a.stop).toMatchObject({ price: 92.184, side: 'inside', distance: (100.2 - 92.184) / 100.2, forBook: 0.08, tie: { at: ['band_max'], agrees: false } });
    // the band's tie is the band's: the target, 19.80 away against 8.016, is no tie
    expect(a.target).toEqual({ price: 120, basis: 'price_paid', check: 'passed', reward: 19.8, risk: 8.016, tie: null, scan: 'passed' });
    // a hundredth of a cent either side of it
    const inside = edge(92.1841);
    expect(inside).toMatchObject({ money: { answer: 'sized' }, stop: { side: 'inside', tie: null } });
    expect(inside.stop.forBook).toBe(inside.stop.distance);
    expect(edge(92.1839).money.reasons).toEqual([{ code: 'stop_too_far', ...onPaid((100.2 - 92.1839) / 100.2, 0.08) }]);
  });

  it('a stop exactly 8% under the close is a tie the scan passes, and with the cost counted it is too far: the tie on the close is not the money\'s', () => {
    const a = edge(92);
    expect(a.stop.scan).toEqual({ side: 'inside', distance: 0.08, tie: { at: ['band_max'], agrees: true } });
    // (100.20 less 92) ÷ 100.20 is 8.1836%
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'stop_too_far', ...onPaid((100.2 - 92) / 100.2, 0.08) }] });
    expect(a.money.reasons[0].distance).toBeCloseTo(0.081836, 6);
    expect(a.stop).toMatchObject({ price: 92, basis: 'price_paid', side: 'above', forBook: null, tie: null });
    expect([a.size, a.limits]).toEqual([null, null]);
  });

  it('exactly 3% on the price paid passes, and the book is handed 0.03 itself: 100.20 with a stop of 97.194', () => {
    const a = edge(97.194);
    expect(a.money).toEqual({ answer: 'sized', reasons: [] });
    expect(a.stop).toMatchObject({ price: 97.194, side: 'inside', forBook: 0.03, tie: { at: ['band_min'] }, scan: { side: 'below' } });
    expect(edge(97.1939)).toMatchObject({ money: { answer: 'sized' }, stop: { side: 'inside', tie: null } });
    expect(edge(97.1941).money.reasons).toEqual([{ code: 'stop_too_close', ...onPaid((100.2 - 97.1941) / 100.2, 0.03) }]);
  });

  it('a target exactly as far above the price paid as the stop is below it passes: 5.20 either way', () => {
    const a = edge(95, 105.4);
    expect(a.money).toEqual({ answer: 'sized', reasons: [] });
    expect(a.target).toEqual({ price: 105.4, basis: 'price_paid', check: 'passed', reward: 5.2, risk: 5.2, tie: { at: ['one_to_one'], agrees: true }, scan: 'passed' });
    // a hundredth of a cent nearer is nearer
    expect(edge(95, 105.3999).money.reasons).toEqual([{ code: 'target_nearer_than_stop', ...onPaid(5.1999, 5.2) }]);
    // the planned-loss allowance is no part of the comparison: the loss of a share here is 10.4608, twice the 5.20 of reward
    expect(a.perShare.usd).toBeGreaterThan(2 * a.target.reward);
  });

  it('at a tie the reward and the risk are shown as the one number they exactly are, though the stored stop sits a last digit from the exact one', () => {
    // close 10.6879, range 0.1411, low 10.198933505: the scan's stop is exactly 10.163658505, stored as the nearest
    // number, 10.163658504999999. Mid-size cost: the price paid is 10.6985879, exactly 0.534929395 above the stop and
    // 0.534929395 under the target
    const a = sizeTradeOf(onLevels(sizingInput(), { close: 10.6879, low: 10.198933505, atr: 0.1411, target: 11.233517295 }));
    expect([a.entry.price, a.stop.price]).toEqual([10.6985879, 10.163658504999999]);
    expect(a.target).toEqual({ price: 11.233517295, basis: 'price_paid', check: 'passed', reward: 0.534929395, risk: 0.534929395, tie: { at: ['one_to_one'], agrees: true }, scan: 'passed' });
    expect(a.money.answer).toBe('sized');
    // from the stored numbers alone the risk would be shown a last digit over the reward, beside a check that passed
    expect(against(less(ratio(a.entry.price), ratio(a.stop.price)), ratio(a.target.reward))).toBe(1);
  });

  it('the order: the stop under the price paid under the target. A target the cost alone carries the price past has no money', () => {
    // close 100, stop 99.95, target 100.10, on a range of 0.10 (the low, 99.975, under the close): the scan passes it
    // (0.10 of reward against 0.05 of risk), and the price paid, 100.20, is above the target
    const x = paidEdgeInput({ stop: 99.95, target: 100.1, atr: 0.1 });
    expect(x.setup.levels).toMatchObject({ close: 100, low: 99.975, atr: 0.1, target: 100.1 });
    expect(x.setup.closeCheck).toEqual({ passed: true, failed: [], tie: null });
    const a = edge(99.95, 100.1, 0.1);
    expect(a.target).toMatchObject({ scan: 'passed', check: 'failed', reward: -0.1 });
    expect(a.target.risk).toBeCloseTo(0.25, 10);
    expect(a.money.reasons).toEqual([
      { code: 'price_at_or_above_target', ...onPaid(-0.1, 0) },
      { code: 'stop_too_close', ...onPaid(a.stop.distance, 0.03) },
    ]);
    expect(a.stop.distance).toBeCloseTo((100.2 - 99.95) / 100.2, 12);
    // the price paid exactly at the target is at it: close 100, stop 99.85, target 100.20
    expect(edge(99.85, 100.2, 0.1).money.reasons[0]).toEqual({ code: 'price_at_or_above_target', ...onPaid(0, 0) });
  });

  it('the stop and the target are the setup\'s own throughout: never moved to qualify', () => {
    for (const [stop, target, atr] of [[92.05, 120], [97.1, 120], [95, 105], [92.184, 120], [99.95, 100.1, 0.1]]) {
      const x = paidEdgeInput({ stop, target, atr });
      const before = JSON.stringify(x.setup);
      const a = sizeTradeOf(x);
      expect([a.stop.price, a.target.price]).toEqual([x.setup.levels.stop, x.setup.levels.target]);
      // (the scan's own arithmetic stores the last of these stops as 99.94999999999999)
      expect(a.stop.price).toBeCloseTo(stop, 12);
      expect(a.target.price).toBe(target);
      expect(JSON.stringify(x.setup)).toBe(before);
    }
  });

  it('with no cost the price paid is the close, and the money answer\'s check gives the scan\'s own answers', () => {
    const free = (stop, target) => { const x = paidEdgeInput({ stop, target }); x.cost = { tier: { capTier: 'mid', slippageBps: 0, spreadProxyBps: 0 }, known: true }; return sizeTradeOf(x); };
    expect(free(95, 105)).toMatchObject({ money: { answer: 'sized' }, entry: { price: 100 }, target: { check: 'passed', reward: 5, risk: 5, tie: { at: ['one_to_one'] } } });
    expect(free(92, 120).stop).toMatchObject({ side: 'inside', forBook: 0.08, tie: { at: ['band_max'] }, scan: { side: 'inside', tie: { at: ['band_max'] } } });
    expect(codesOf(free(97.1, 120))).toEqual(['stop_too_close']);
  });

  it('the scan\'s close check must still pass: a setup it failed on the close is not judged again on the price paid', () => {
    // a target 3.00 above the close with a stop 3.6541 under it: the scan's own check fails, on the close
    const a = sizeTradeOf(onLevels(sizingInput(), { target: 103.4 }));
    expect(a.money.reasons).toEqual([{ code: 'target_nearer_than_stop', input: 'setup.closeCheck', basis: 'signal_close' }]);
    expect(a.target).toEqual({ price: 103.4, basis: null, check: 'unknown', reward: null, risk: null, tie: null, scan: 'failed' });
    expect(a.stop).toMatchObject({ basis: null, side: null, forBook: null, scan: { side: 'inside' } });
    // nor is a setup whose close check is not there: Astra's first case with the check taken off says only that, and
    // nothing of the price paid
    const unchecked = paidEdgeInput({ stop: 92.05, target: 120 });
    delete unchecked.setup.closeCheck;
    const b = sizeTradeOf(unchecked);
    expect(codesOf(b)).toEqual(['close_check_unknown']);
    expect(b.target).toMatchObject({ basis: null, check: 'unknown', reward: null, risk: null });
    expect(b.stop).toMatchObject({ basis: null, side: null, forBook: null });
  });
});

describe('the scan\'s own band reading on the close is reported, never a reason by itself', () => {
  const withBand = (stopBand) => size({ setup: { ...sizingInput().setup, stopBand } });

  it('whichever side the scan read on the close, the money answer is the price paid\'s', () => {
    // inside on the close, outside on the price paid; outside on the close, inside on the price paid
    expect(sizeTradeOf(paidEdgeInput({ stop: 92.05, target: 120 }))).toMatchObject({ money: { answer: 'follow_only' }, stop: { side: 'above', scan: { side: 'inside' } } });
    expect(sizeTradeOf(paidEdgeInput({ stop: 97.1, target: 120 }))).toMatchObject({ money: { answer: 'sized' }, stop: { side: 'inside', scan: { side: 'below' } } });
    expect(PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE.short).toEqual({ min: 0.03, max: 0.08 });
  });

  it('the reading reported is the scan\'s own function\'s on these levels, not the stored figures', () => {
    const stored = sizingInput().setup.stopBand;
    expect(stored).toEqual({ side: 'inside', distance: (100.4 - 96.7459) / 100.4, min: 0.03, max: 0.08, tie: null });
    // a stored distance, bounds or tie that the scan did not write changes nothing: only the side is read
    for (const change of [{ distance: 0.05 }, { distance: null }, { min: 0.02 }, { max: 0.1 }, { tie: { at: ['band_min'], agrees: true } }]) {
      const a = withBand({ ...stored, ...change });
      expect(a.money.answer, JSON.stringify(change)).toBe('sized');
      expect(a.stop.scan).toEqual({ side: 'inside', distance: (100.4 - 96.7459) / 100.4, tie: null });
    }
  });

  it('a record with levels and no side, or a side the scan\'s function does not give on them, is not the scan\'s: no size', () => {
    for (const side of ['Inside', 'near', '', 'toString', undefined, 7]) {
      expect(withBand({ side, distance: 0.05 }).money.reasons, String(side)).toEqual([{ code: 'stop_band_unknown', input: 'setup.stopBand', because: 'side_missing' }]);
    }
    for (const band of [null, undefined, 'inside', 7]) expect(withBand(band).money.reasons, String(band)).toEqual([{ code: 'stop_band_unknown', input: 'setup.stopBand', because: 'side_missing' }]);
    for (const side of ['below', 'above']) {
      const a = withBand({ ...sizingInput().setup.stopBand, side });
      expect(a.money.reasons, side).toEqual([{ code: 'stop_band_unknown', input: 'setup.stopBand', because: 'not_the_scans_own' }]);
      expect(a.stop.scan).toBeNull();
    }
    // a setup with no levels has no band to read: said once, as no levels
    const none = sizingInput();
    none.setup = setupOf(null, { levelsWhy: 'no_levels_rule_for_breakout' });
    expect(none.setup.stopBand).toBeNull();
    expect(codesOf(sizeTradeOf(none))).toEqual(['no_levels']);
    // with levels that cannot be used, a missing side is still said, and a side that is there is not checked against them
    const noRange = (stopBand) => { const x = sizingInput(); x.setup.levels.atr = null; x.setup.stopBand = stopBand; return sizeTradeOf(x); };
    expect(codesOf(noRange(sizingInput().setup.stopBand))).toEqual(['levels_unusable']);
    expect(noRange(null).money.reasons).toEqual([
      { code: 'levels_unusable', input: 'setup.levels', fields: ['atr'] },
      { code: 'stop_band_unknown', input: 'setup.stopBand', because: 'side_missing' },
    ]);
    expect(noRange(sizingInput().setup.stopBand).stop).toEqual({ price: null, basis: null, distance: null, side: null, forBook: null, tie: null, scan: null });
  });
});

describe('a record is believed only where the scan\'s own functions give it again', () => {
  const withLevels = (levels) => size({ setup: { ...sizingInput().setup, levels: { ...sizingInput().setup.levels, ...levels } } }).money.reasons;
  const unusable = (...fields) => [{ code: 'levels_unusable', input: 'setup.levels', fields }];

  it('the stored stop must be the one its rule works out from the stored low and range: session 1\'s three edge fixtures were not', () => {
    // each changed the stored stop and kept the original low and range, so the scan's exact stop was still 96.7459
    for (const stop of [92.05, 97.1, 95]) expect(withLevels({ close: 100, stop, high: 120, target: 120 }), String(stop)).toEqual(unusable('stop'));
    // to a hair: the last digits of a double are the same stop, one part in a hundred million is another
    for (const factor of [1 + 1e-12, 1 - 1e-12]) expect(withLevels({ stop: 96.7459 * factor }), String(factor)).toEqual([]);
    for (const factor of [1 + 1e-8, 1 - 1e-8, 1.001, 0.999]) expect(withLevels({ stop: 96.7459 * factor }), String(factor)).toEqual(unusable('stop'));
    // the same from the other end: the low or the range changed under a stored stop
    expect(withLevels({ low: 97.52 })).toEqual(unusable('stop'));
    expect(withLevels({ atr: 3.06 })).toEqual(unusable('stop'));
    // and a record made again by the scan's rule on the new low is believed
    expect(sizeTradeOf(onLevels(sizingInput(), { low: 97.52 })).money.answer).toBe('sized');
    expect(lowFor(96.7459, 3.0564)).toBe(97.51);
  });

  it('each figure is a price, the rule is one the scan works a stop out by, and what that rule reads is there', () => {
    for (const field of ['close', 'stop', 'atr']) {
      for (const value of [null, undefined, NaN, Infinity, 0, -1, '100']) expect(withLevels({ [field]: value }), `${field} ${String(value)}`).toEqual(unusable(field));
    }
    // A rule the scan works no stop out by is not the one this family was reviewed on either (Astra, 24 Dec 2026,
    // question 3): both are said, the family's first
    const notTheFamilys = { code: 'family_not_supported', input: 'setup', family: 'tf1', because: 'not_as_reviewed', fields: ['levels.rule'], setupVersion: 'tf-setup-v1', levelsRule: 'pullback-resume-levels/v0.1' };
    for (const rule of [undefined, null, '', 'another-rule/v1', 7]) expect(withLevels({ rule }), String(rule)).toEqual([notTheFamilys, ...unusable('rule')]);
    for (const low of [undefined, null, NaN, '97.51', 0]) expect(withLevels({ low }), String(low)).toEqual(unusable('low'));
    expect(withLevels({ close: null, atr: null, rule: 'x' })).toEqual([notTheFamilys, ...unusable('close', 'atr', 'rule')]);
    // levels that are not a record at all are no levels
    for (const levels of [null, undefined, 'levels', 7]) expect(size({ setup: { ...sizingInput().setup, levels } }).money.reasons[0], String(levels)).toEqual({ code: 'no_levels', input: 'setup.levels' });
  });

  it('a check that says it passed is believed only when the scan\'s own check passes those levels at their close', () => {
    // Every target below stands beside the 20-session high that gives it (question 18 of Astra's review holds a target
    // to its high, in the rows after this one): the levels are their rule's own, and only the stored check is wrong.
    const withTarget = (target, high = target) => withLevels({ target, high });
    // no target, where the high is not above the close: the scan's check fails those levels, so one that says it passed is not believed
    for (const high of [100.4, 50]) expect(withTarget(null, high), String(high)).toEqual(unusable('target'));
    // a target that is not a price and is not the scan's "none"
    for (const target of [undefined, NaN, '108.40', 0, -5, Infinity]) expect(withLevels({ target }), String(target)).toEqual(unusable('target'));
    // nor a target nearer than the stop (ruling 8): the example's stop is 3.6541 under its close
    for (const target of [100.41, 101, 104.05, 104.054]) expect(withTarget(target), String(target)).toEqual(unusable('target'));
    // a target exactly as far as the stop on the close is believed: the scan's exact check passes the tie. The money
    // answer then judges it on the price paid, where it is nearer than the stop
    for (const target of [104.0541, 104.0542]) expect(withTarget(target), String(target)).toMatchObject([{ code: 'target_nearer_than_stop', basis: 'price_paid', price: 100.5004 }]);
    // and a target that is not above the close is no target of the rule's at all, whatever high stands beside it
    for (const target of [50, 100.4]) for (const high of [target, 108.4]) expect(withTarget(target, high), `${target} beside ${high}`).toEqual(unusable('target'));
    // a close at or under the stop its rule works out
    for (const close of [96.7459, 96, 90]) expect(withLevels({ close }), String(close)).toEqual(unusable('stop'));
    expect(withLevels({ close: 96, target: 95 })).toEqual(unusable('stop', 'target'));
    // a failed check is the scan's own word: the levels beside it are not asked again. (The record is its rule's own:
    // a 20-session high at the close gives no target, and the scan's check fails it for that.)
    const failed = onLevels(sizingInput(), { target: 100.4 });
    expect(failed.setup).toMatchObject({ levels: { high: 100.4, target: null }, closeCheck: { passed: false, failed: ['no_target'], tie: null } });
    expect(codesOf(sizeTradeOf(failed))).toEqual(['no_target']);
  });

  it('the second family\'s levels are read by their own rule: the stop is the average less one range', () => {
    const made = () => { const x = sizingInput(); x.setup = setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { family: 'dv1' }); return x; };
    const x = made();
    expect(x.setup.levels).toMatchObject({ rule: 'first-close-above-levels/v0.1', average: 99.8, stop: 96.7436, target: 108.4 });
    const a = sizeTradeOf(x);
    expect(a).toMatchObject({ money: { answer: 'sized', reasons: [] }, setup: { family: 'dv1' }, stop: { price: 96.7436, side: 'inside' } });
    expect(a.perShare.parts.toStop).toBeCloseTo(3.7568, 10); // 100.5004 less 96.7436
    expect(a.size.shares).toBe(74.707356); // 666.666… ÷ 8.9237084
    // its stop is worked from the average, not from a low: a stored stop a quarter of a range under the average is not this rule's
    const other = made();
    other.setup.levels.stop = 99.8 - 0.25 * 3.0564;
    expect(sizeTradeOf(other).money.reasons).toEqual(unusable('stop'));
    delete other.setup.levels.average;
    expect(sizeTradeOf(other).money.reasons).toEqual(unusable('average'));
  });

  // THE THIRD FAMILY, `ct1` (the Contrarian's failed breakdown and reclaim; on main since 24 Dec 2026). THE RULE IS NOT
  // CHANGED FOR IT: these rows hold what the rule answers today on a `ct1` setup made by the scan's own
  // `breakdownLevelsFor`. Whether `ct1` takes paper money is with Astra.
  const ct1Input = (figures = {}) => {
    const x = sizingInput();
    x.setup = setupOf(breakdownLevels({ close: 100.4, low: 97.51, atr: 3.0564, average: 108.4, ...figures }), { family: 'ct1', pattern: 'failed_breakdown_reclaim' });
    return x;
  };

  it('ct1, as the rule stands today: a setup made by the scan\'s own breakdownLevelsFor is read by its own rule, its stored stop rebuilt exactly from its low and range, and sized', () => {
    const x = ct1Input();
    // the scan's own record: the stop is the signal night's low less a quarter of the range, the target the 20-session average of closes
    expect(x.setup).toMatchObject({ id: `${SIGNAL}_FIXT_ct1`, pattern: 'failed_breakdown_reclaim', closeCheck: { passed: true, failed: [] }, stopBand: { side: 'inside' }, entrySession: ENTRY, saleSessionIfDue: SALE });
    expect(x.setup.levels).toEqual({ rule: 'failed-breakdown-levels/v0.1', close: 100.4, low: 97.51, atr: 3.0564, average: 108.4, stop: 96.7459, risk: 3.6541, target: 108.4, reward: 8, ratio: 8 / 3.6541, targetWhy: null });
    // rebuilt by the tests' own arithmetic: 97.51 less 0.25 × 3.0564 is 96.7459, exactly
    expect(against(ratio(x.setup.levels.stop), less(ratio(97.51), times(ratio(0.25), ratio(3.0564))))).toBe(0);
    const a = sizeTradeOf(x);
    expect(a).toMatchObject({
      money: { answer: 'sized', reasons: [] }, setup: { found: true, id: `${SIGNAL}_FIXT_ct1`, family: 'ct1' },
      stop: { price: 96.7459, basis: 'price_paid', side: 'inside', scan: { side: 'inside' } }, target: { price: 108.4, check: 'passed', scan: 'passed' },
    });
    // on the pullback's own four figures it is the worked example's answer, figure by figure: the rule reads no family
    const pullback = size();
    expect(a.size).toEqual(pullback.size);
    expect(a.size.shares).toBe(74.726616);
    expect([a.entry, a.perShare, a.limits, a.binding, a.bindingAll, a.stated]).toEqual([pullback.entry, pullback.perShare, pullback.limits, pullback.binding, pullback.bindingAll, pullback.stated]);
    // and its plan is the book's record of it, on its own stop and target
    expect(plannedPositionOf(a)).toMatchObject({ id: `${SIGNAL}_FIXT_ct1`, symbol: 'FIXT', state: 'chosen', option: 'standard', shares: 74.726616, stop: 96.7459, target: 108.4, version: TRADE_SIZING_VERSION });
  });

  it('ct1: a stored stop that is not its low less a quarter of its range is not believed; the low and the range are what the rule reads', () => {
    // a finer figure, the offline count's made-up dip: low 97.00, range 3.0643, so the stop is 96.233925, rebuilt exactly
    const fine = ct1Input({ close: 99.4, low: 97, atr: 3.0643, average: 105.1 });
    expect(fine.setup.levels).toMatchObject({ rule: 'failed-breakdown-levels/v0.1', stop: 96.233925, risk: 3.166075, target: 105.1, reward: 5.7 });
    expect(against(ratio(fine.setup.levels.stop), less(ratio(97), times(ratio(0.25), ratio(3.0643))))).toBe(0);
    expect(sizeTradeOf(fine)).toMatchObject({ money: { answer: 'sized', reasons: [] }, setup: { family: 'ct1' }, stop: { price: 96.233925, side: 'inside' } });
    // another stop beside the same low and range: the second family's (the average less one range), a cent either
    // way, the low itself
    for (const stop of [108.4 - 3.0564, 96.7559, 96.7359, 97.51]) {
      const other = ct1Input();
      other.setup.levels.stop = stop;
      expect(sizeTradeOf(other).money.reasons, String(stop)).toEqual(unusable('stop'));
    }
    // to a hair, as for the first family: the last digits of a double are the same stop
    for (const factor of [1 + 1e-12, 1 - 1e-12]) {
      const same = ct1Input();
      same.setup.levels.stop = 96.7459 * factor;
      expect(sizeTradeOf(same).money.answer, String(factor)).toBe('sized');
    }
    // without the low, or the range, the stop cannot be worked out again
    const noLow = ct1Input();
    delete noLow.setup.levels.low;
    expect(sizeTradeOf(noLow).money.reasons).toEqual(unusable('low'));
    const noRange = ct1Input();
    noRange.setup.levels.atr = null;
    expect(sizeTradeOf(noRange).money.reasons).toEqual(unusable('atr'));
    // THE STORED AVERAGE IS READ AGAIN (Astra, 24 Dec 2026, question 3: v0.3 did not, and sized this): for `ct1` the
    // target is checked against the scan's own rule from the stored signal-night average, so without it there is no check
    const noAverage = ct1Input();
    delete noAverage.setup.levels.average;
    expect(sizeTradeOf(noAverage).money.reasons).toEqual(unusable('average'));
    expect(sizeTradeOf(noAverage).size).toBeNull();
  });

  it('ct1: the target must be the stored average when that is above the close, and none otherwise: a $125 target beside a $108.40 average takes no money', () => {
    // the scan's own record: the average 108.40 is above the close 100.40, so the target is the average
    expect(ct1Input().setup.levels).toMatchObject({ close: 100.4, average: 108.4, target: 108.4 });
    expect(sizeTradeOf(ct1Input())).toMatchObject({ money: { answer: 'sized', reasons: [] }, target: { price: 108.4 }, size: { shares: 74.726616 } });
    // A target of $125 beside that average is not what the scan's rule gives. It is further than the stop on the close
    // and on the price paid, so every other check passes it: v0.3 sized it at the same 74.726616 shares
    const far = ct1Input();
    far.setup.levels.target = 125;
    const a = sizeTradeOf(far);
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] }] });
    expect([a.size, a.limits]).toEqual([null, null]);
    // nor a target a cent off the average, either side, nor a hair off it: the scan's rule gives the average itself
    for (const target of [108.39, 108.41, 108.4 * (1 + 1e-12), 108]) {
      const off = ct1Input();
      off.setup.levels.target = target;
      expect(sizeTradeOf(off).money.reasons, String(target)).toEqual(unusable('target'));
    }
    // the average changed under a stored target is caught from the other end
    const moved = ct1Input();
    moved.setup.levels.average = 110;
    expect(sizeTradeOf(moved).money.reasons).toEqual(unusable('target'));
    // and a record that says "no target" beside an average above the close is not its rule's either: the rule gives that
    // average as the target, so a target left out is a contradiction, not a setup with no target
    const untargeted = ct1Input();
    expect(untargeted.setup.levels).toMatchObject({ average: 108.4, target: 108.4 });
    untargeted.setup.levels.target = null;
    expect(sizeTradeOf(untargeted).money.reasons).toEqual(unusable('target'));
    // the same record with a stored close check that agrees with its missing target (failed for `no_target`): it takes
    // no money either way, and it is still said that its levels are not its rule's
    const agreed = ct1Input();
    agreed.setup.levels.target = null;
    agreed.setup.closeCheck = { ...agreed.setup.closeCheck, passed: false, failed: ['no_target'] };
    expect(sizeTradeOf(agreed).money.answer).toBe('follow_only');
    expect(sizeTradeOf(agreed).money.reasons.map((r) => [r.code, r.fields ?? null])).toEqual([['levels_unusable', ['target']], ['no_target', null]]);
    // an average that is no price is named itself
    for (const average of [null, NaN, '108.40', 0, -1]) {
      const none = ct1Input();
      none.setup.levels.average = average;
      expect(sizeTradeOf(none).money.reasons, String(average)).toEqual(unusable('average'));
    }
    // AN AVERAGE AT OR UNDER THE CLOSE HAS NO TARGET, and that is a valid record: the scan's own check fails it for
    // `no_target`, and the answer is `no_target`, not unusable levels
    for (const average of [100.4, 99.8]) {
      const reclaimed = ct1Input({ average });
      expect(reclaimed.setup.levels, String(average)).toMatchObject({ average, target: null });
      expect(reclaimed.setup.closeCheck).toMatchObject({ passed: false, failed: ['no_target'] });
      expect(sizeTradeOf(reclaimed).money.reasons, String(average)).toEqual([{ code: 'no_target', input: 'setup.closeCheck', basis: 'signal_close' }]);
      // a target written in beside such an average contradicts it, whatever the stored check says: no money, as unusable levels
      const written = ct1Input({ average });
      written.setup.levels.target = 108.4;
      expect(sizeTradeOf(written).money.reasons[0], String(average)).toEqual({ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] });
    }
  });

  // ASTRA'S REVIEW OF SESSION 2, QUESTION 18: "Check both remaining targets at choice and fill." For the Trend Follower
  // and the Diversifier the target is the stored 20-session high when that is above the signal close, and none when it
  // is not. "Contradictions give levels_unusable. A legitimate null retains no_target."
  // Each family's worked setup, made by the scan's own rule for it on a 20-session high: 108.40 unless said.
  const tf1Made = (high = 108.4) => onLevels(sizingInput(), { target: high });
  const dv1Made = (high = 108.4) => { const x = sizingInput(); x.setup = setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high }), { family: 'dv1' }); return x; };
  it.each([
    ['tf1, the Trend Follower', tf1Made, 'tf1', 74.726616],
    ['dv1, the Diversifier', dv1Made, 'dv1', 74.707356],
  ])('%s: the target must be the stored 20-session high when that is above the close, and none otherwise: a target of 125 dollars beside a high of 108.40 takes no money (v0.4 sized it)', (_name, made, family, shares) => {
    // the scan's own record: the high 108.40 is above the close 100.40, so the target is the high
    expect(made().setup).toMatchObject({ id: `${SIGNAL}_FIXT_${family}`, levels: { close: 100.4, high: 108.4, target: 108.4 }, closeCheck: { passed: true, failed: [] } });
    expect(sizeTradeOf(made())).toMatchObject({ money: { answer: 'sized', reasons: [] }, target: { price: 108.4 }, size: { shares } });
    // HER CASE: a target of $125 beside that high. It is further than the stop on the close and on the price paid, so
    // every other check passes it: v0.4 sized it at the same size (the Trend Follower's: 74.726616 shares)
    const far = made();
    far.setup.levels.target = 125;
    const a = sizeTradeOf(far);
    expect([a.money.answer, a.size?.shares ?? null]).toEqual(['follow_only', null]); // v0.4: sized, at the size above
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] }] });
    expect([a.size, a.limits]).toEqual([null, null]);
    // a stop that is not its rule's beside a target that is not: both are named, the stop first
    const twice = made();
    twice.setup.levels.stop += 1;
    twice.setup.levels.target = 125;
    expect(sizeTradeOf(twice).money.reasons).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['stop', 'target'] }]);
    // nor a target a cent off the high, either side, nor a hair off it: the scan's rule gives the high itself
    for (const target of [108.39, 108.41, 108.4 * (1 + 1e-12), 108]) {
      const off = made();
      off.setup.levels.target = target;
      expect(sizeTradeOf(off).money.reasons, String(target)).toEqual(unusable('target'));
    }
    // the high changed under a stored target is caught from the other end
    const moved = made();
    moved.setup.levels.high = 110;
    expect(sizeTradeOf(moved).money.reasons).toEqual(unusable('target'));
    // a record that says "no target" beside a high above the close is not its rule's either: the rule gives that high as
    // the target, so a target left out is a contradiction, not a setup with no target, whatever its stored check says
    const untargeted = made();
    untargeted.setup.levels.target = null;
    expect(sizeTradeOf(untargeted).money.reasons).toEqual(unusable('target'));
    const agreed = made();
    agreed.setup.levels.target = null;
    agreed.setup.closeCheck = { ...agreed.setup.closeCheck, passed: false, failed: ['no_target'] };
    expect(sizeTradeOf(agreed).money.reasons.map((r) => [r.code, r.fields ?? null])).toEqual([['levels_unusable', ['target']], ['no_target', null]]);
    // a high that is no price is named itself
    for (const high of [undefined, null, NaN, '108.40', 0, -1]) {
      const none = made();
      none.setup.levels.high = high;
      expect(sizeTradeOf(none).money.reasons, String(high)).toEqual(unusable('high'));
    }
    // A HIGH AT OR UNDER THE CLOSE HAS NO TARGET, and that is a valid record ("a legitimate null retains no_target"):
    // the scan's own check fails it for `no_target`, and the answer is `no_target`, not unusable levels
    for (const high of [100.4, 99.8]) {
      const none = made(high);
      expect(none.setup.levels, String(high)).toMatchObject({ high, target: null });
      expect(none.setup.closeCheck).toMatchObject({ passed: false, failed: ['no_target'] });
      expect(sizeTradeOf(none).money.reasons, String(high)).toEqual([{ code: 'no_target', input: 'setup.closeCheck', basis: 'signal_close' }]);
      // a target written in beside such a high contradicts it, whatever the stored check says: no money, as unusable levels
      const written = made(high);
      written.setup.levels.target = 108.4;
      expect(sizeTradeOf(written).money.reasons[0], String(high)).toEqual({ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] });
    }
    // and a record the scan's own rule makes on another high is believed: its target is that high
    expect(sizeTradeOf(made(120))).toMatchObject({ money: { answer: 'sized' }, target: { price: 120 } });
  });

  it('ct1: refused on the price paid: the target further than the stop on the close and nearer on the price paid; the stop inside the band on the close and too far on the price paid', () => {
    // close 100.40, stop 96.40 (the low 97.1641 less 0.7641), target the average 104.50. On the close the reward 4.10
    // is over the risk 4.00, and the scan's check passes. The price paid is 100.5004: reward 3.9996 against risk 4.1004
    const near = ct1Input({ low: lowFor(96.4, 3.0564), average: 104.5 });
    expect(near.setup.levels).toMatchObject({ rule: 'failed-breakdown-levels/v0.1', low: 97.1641, stop: 96.4, risk: 4, target: 104.5, reward: 4.1 });
    expect(near.setup).toMatchObject({ closeCheck: { passed: true, failed: [] }, stopBand: { side: 'inside' } });
    const a = sizeTradeOf(near);
    expect(a.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'target_nearer_than_stop', input: 'entry.price', basis: 'price_paid', price: 100.5004, distance: 3.9996, bound: 4.1004 }] });
    expect(a).toMatchObject({ setup: { family: 'ct1' }, size: null, limits: null, target: { check: 'failed', reward: 3.9996, risk: 4.1004, scan: 'passed' }, stop: { side: 'inside' } });
    // close 100.40, stop 92.40 (7.97% under the close: inside), target 110.00. On the price paid the stop is 8.1004 away,
    // 8.06% of 100.5004: too far
    const far = ct1Input({ low: lowFor(92.4, 3.0564), average: 110 });
    expect(far.setup).toMatchObject({ levels: { stop: 92.4, risk: 8, target: 110 }, closeCheck: { passed: true }, stopBand: { side: 'inside' } });
    const b = sizeTradeOf(far);
    expect(b.money.reasons).toMatchObject([{ code: 'stop_too_far', input: 'entry.price', basis: 'price_paid', price: 100.5004, bound: 0.08 }]);
    expect(b.money.reasons[0].distance).toBeCloseTo(8.1004 / 100.5004, 12);
    expect(b).toMatchObject({ money: { answer: 'follow_only' }, size: null, stop: { side: 'above', scan: { side: 'inside' } }, target: { check: 'passed' } });
  });

  it('ct1: with no target (its 20-session average is not above its close) the scan\'s own close check has failed, and that is the reason said', () => {
    // the average exactly at the close, and under it
    for (const average of [100.4, 99.8]) {
      const x = ct1Input({ average });
      expect(x.setup.levels, String(average)).toMatchObject({ rule: 'failed-breakdown-levels/v0.1', average, stop: 96.7459, target: null, reward: null, ratio: null, targetWhy: 'average_not_above_close' });
      expect(x.setup.closeCheck).toMatchObject({ passed: false, failed: ['no_target'] });
      const a = sizeTradeOf(x);
      expect(a.money, String(average)).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_target', input: 'setup.closeCheck', basis: 'signal_close' }] });
      expect(a).toMatchObject({ setup: { family: 'ct1' }, size: null, limits: null, target: { price: null, check: 'unknown', scan: 'failed' }, stop: { price: 96.7459 } });
    }
    // an average a cent over the close is a target: nearer than the stop, which the scan's check says
    const cent = ct1Input({ average: 100.41 });
    expect(cent.setup).toMatchObject({ levels: { target: 100.41, targetWhy: null }, closeCheck: { passed: false, failed: ['under_1_to_1'] } });
    expect(sizeTradeOf(cent).money.reasons).toEqual([{ code: 'target_nearer_than_stop', input: 'setup.closeCheck', basis: 'signal_close' }]);
  });
});

describe('exact arithmetic: every rounding makes the size smaller', () => {
  it('the numbers of record: 10% cash, 3% planned risk, 8% and 8%, 20% for one stock, 0.1% of daily volume, 1% of the opening half hour; thirds of 1%', () => {
    expect(SIZING_SHARES).toEqual({ cashKeptFree: 0.10, singlePosition: 0.20, stopDistance: 0.08, plannedRisk: 0.03, jointStressedLoss: 0.08 });
    expect([DAILY_VOLUME_ONE_IN, DAILY_VOLUME_SESSIONS, FALL_BASIS]).toEqual([1000, 20, 'close_to_low']);
    expect(RISK_OPTIONS).toEqual({ low: { num: 1, den: 300, offered: true }, standard: { num: 2, den: 300, offered: true }, high: { num: 3, den: 300, offered: false } });
    // three of them are the idea book's own slots, read not restated
    expect([SIZING_SHARES.cashKeptFree, SIZING_SHARES.singlePosition, SIZING_SHARES.stopDistance]).toEqual([PRACTICE_FIELD_SLOTS.B2_CASH_FLOOR_SHARE, PRACTICE_FIELD_SLOTS.B1_SLOT_CAP_SHARE.short, PRACTICE_FIELD_SLOTS.B7_RISK_BUDGET_SHARE]);
    expect(OPENING_VOLUME_ONE_IN).toBe(100);
    // the chosen size and the plan's four reservations are last: a fill at an unchanged price names the same limit the
    // choice named. The four are what the plan reserved at the choice, each the ceiling of its own fill (Astra, 24 Dec
    // 2026, question 1); the distance to the stops is not among them
    expect(LIMIT_ORDER).toEqual([
      'budget', 'cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position', 'daily_volume', 'opening_volume', 'chosen_size',
      'reserved_cash', 'reserved_exposure', 'reserved_planned_loss', 'reserved_stressed_loss',
    ]);
    expect(RESERVATION_LIMITS).toEqual(['reserved_cash', 'reserved_exposure', 'reserved_planned_loss', 'reserved_stressed_loss']);
    expect(FILL_ONLY_LIMITS).toEqual(['opening_volume', 'chosen_size', ...RESERVATION_LIMITS]);
    expect(MONEY_ANSWERS).toEqual({ sized: 'sized', followOnly: 'follow_only', locked: 'locked', notAsked: 'not_asked' });
    // the one fill window, as a chosen plan's record names it
    expect(FILL_WINDOW).toBe('0900_central');
    // the rule's version moved on with Astra's three rulings (v0.2), with the plan thread's answer to question 8
    // (v0.3), with Astra's rulings of 24 Dec 2026 on session 2 (v0.4), with the four changes of her review of that
    // session (v0.5), and with questions 25 and 24 of her review of Part 3 (v0.6). It stays provisional
    expect(TRADE_SIZING_VERSION).toBe('trade-sizing/v0.6-provisional');
  });

  it('only the three reviewed families take money, each on the setup version and the levels rule it was reviewed on: written out in the rule itself, and compared here with the scan\'s own of today', () => {
    // Astra's three pairs of family and levels rule, and beside each the scan's setup version her own check matched
    // (the stricter reading, said in the build record). WRITTEN OUT IN THE RULE (her review of session 2, question 22:
    // "Pin the three reviewed families, setup versions and levels rules in sizing itself. Retain a test comparing them
    // with the scan."). When the scan moves a family to another setup version or another levels rule, the rule goes on
    // refusing it (tradeSizing.reviewed.test.js), and THIS ROW GOES RED: the comparison below is with the scan's own
    // list as it stands. It stays red until the new pair is reviewed and written in the rule.
    expect(SIZED_FAMILIES).toEqual([
      { family: 'tf1', setupVersion: 'tf-setup-v1', levelsRule: 'pullback-resume-levels/v0.1' },
      { family: 'dv1', setupVersion: 'dv-setup-v1', levelsRule: 'first-close-above-levels/v0.1' },
      { family: 'ct1', setupVersion: 'ct-setup-v1', levelsRule: 'failed-breakdown-levels/v0.1' },
    ]);
    expect(Object.isFrozen(SIZED_FAMILIES) && SIZED_FAMILIES.every(Object.isFrozen)).toBe(true);
    // THE COMPARISON WITH THE SCAN: its families' ids, and what each says made its rows, are the three written in the rule
    expect(SIZED_FAMILIES.map((f) => f.family)).toEqual(SCAN_NAMES.ids);
    for (const reviewed of SIZED_FAMILIES) {
      const versions = scanOf(reviewed.family);
      expect([versions.ruleSet.setupVersion, versions.levelsRule], reviewed.family).toEqual([reviewed.setupVersion, reviewed.levelsRule]);
    }
    expect(SCAN_NAMES.levelsRules).toEqual(SIZED_FAMILIES.map((f) => f.levelsRule));
    // every family the scan has today is one of the three: a fourth is Follow it only until it is ruled in
    expect([...SCAN_NAMES.families].sort()).toEqual(SIZED_FAMILIES.map((f) => f.family).sort());
    // IN THE RULE'S OWN CODE each family's id, setup version and levels rule is written out once, in that list, and
    // nowhere else: no second copy that could drift from the first
    const ruleCode = stripComments(readFileSync(path.join(HERE, 'tradeSizing.js'), 'utf8'), 'tradeSizing.js');
    for (const word of SIZED_FAMILIES.flatMap((f) => [f.family, f.setupVersion, f.levelsRule])) expect(ruleCode.split(`'${word}'`).length - 1, word).toBe(1);
    for (const stem of ['tf1', 'dv1', 'ct1', 'tf-setup-', 'dv-setup-', 'ct-setup-', 'pullback-resume-levels', 'first-close-above-levels', 'failed-breakdown-levels']) expect(ruleCode.split(stem).length - 1, stem).toBe(1);
    // and the list is made of nothing read from the scan: the rule imports neither the scan's list of families nor its
    // constants (the row on the rule's imports, below, names every file it does import)
    expect(importSpecifiersOf(ruleCode, 'tradeSizing.js').filter((s) => /setupScan\/(?:families|constants)/.test(s))).toEqual([]);
    expect(ruleCode).toMatch(/^export const SIZED_FAMILIES = Object\.freeze\(\[\n(?: {2}Object\.freeze\(\{ family: '[a-z0-9]+', setupVersion: '[a-z0-9.-]+', levelsRule: '[a-z0-9./-]+' \}\),\n){3}\]\);$/m);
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
  const KEYS = ['version', 'plannedLossVersion', 'at', 'setup', 'money', 'option', 'plan', 'entry', 'stop', 'target', 'perShare', 'size', 'limits', 'binding', 'bindingAll', 'stated', 'inputs'];
  it('every answer has the same fields, and names both versions', () => {
    const answers = [
      size(), size({ option: 'low' }), size({ option: 'high' }), size({ setup: null }), size({ setup: 'a setup' }), sizeTradeOf(), sizeTradeOf(null),
      size({ book: bookBeside({ standard: 4, low: 1 }) }), sizeTradeOf(outOfRangeInput(EXACT_EQUITY_CENTS)), sizeTradeOf(notHandedBackInput(EXACT_EQUITY_CENTS)), sizeTradeOf(roundInput()),
    ];
    for (const c of FOLLOW_ONLY_CASES) { const input = sizingInput(); c.change(input); answers.push(sizeTradeOf(input)); }
    for (const stop of [92.05, 97.1, 92.184]) answers.push(sizeTradeOf(paidEdgeInput({ stop, target: 120 })));
    answers.push(size({ book: sameStockBook() }), size({ report: { known: true, touches: NIGHT_BEFORE } }));
    for (const a of answers) {
      expect(Object.keys(a)).toEqual(KEYS);
      expect(a).toMatchObject({ version: 'trade-sizing/v0.6-provisional', plannedLossVersion: 'planned-loss/v0.1-provisional', at: 'choice', plan: null });
      // where a stop, a target or the inputs are shown, they have the same fields in every answer
      if (a.stop !== null) expect(Object.keys(a.stop)).toEqual(['price', 'basis', 'distance', 'side', 'forBook', 'tie', 'scan']);
      if (a.target !== null) expect(Object.keys(a.target)).toEqual(['price', 'basis', 'check', 'reward', 'risk', 'tie', 'scan']);
      if (a.inputs !== null) expect(Object.keys(a.inputs)).toEqual(['book', 'dollarVolume', 'bars', 'report', 'fill']);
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

  it('an id that names another stock, another night or no family contradicts its record: no size, and the id is the field named', () => {
    // On a book holding 17,500 of FIXT, a record of `symbol: ZZZZ` under FIXT's id would be sized whole with none of
    // the 20% used, and its plan filed under FIXT's name. Which stock it is in cannot be told.
    const book = sameStockBook();
    const at = (fields) => size({ setup: { ...sizingInput().setup, ...fields }, book });
    const unreadable = { answer: 'follow_only', reasons: [{ code: 'setup_unreadable', input: 'setup', fields: ['id'] }] };
    expect(at({ symbol: 'ZZZZ' }).money).toEqual(unreadable);
    expect([at({ symbol: 'ZZZZ' }).size, at({ symbol: 'ZZZZ' }).limits]).toEqual([null, null]);
    for (const id of [`${SIGNAL}_ZZZZ_tf1`, `${NIGHT_BEFORE}_FIXT_tf1`, `${SIGNAL}_FIXT_`, `${SIGNAL}_FIXT`, `${SIGNAL}_FIX_tf1`, `${SIGNAL}_FIXT-B_tf1`, `x${SIGNAL}_FIXT_tf1`, 'something_else']) {
      expect(at({ id }).money, id).toEqual(unreadable);
    }
    // The scan reads a family as what follows the id's last underscore, so a family holds none: by the scan's own
    // reading, `..._FIXT_tf1_x` is family `x` of a stock `FIXT_tf1`, which is not this record's.
    for (const id of [`${SIGNAL}_FIXT_tf1_x`, `${SIGNAL}_FIXT__`, `${SIGNAL}_FIXT__tf1`]) expect(at({ id }).money, id).toEqual(unreadable);
    // the record as the scan names it: sized, the 20% counted in its own stock
    expect(at({})).toMatchObject({ money: { answer: 'sized' }, setup: { family: 'tf1' }, size: { shares: 24.875522 } });
    // an id or a symbol that is no word at all is named for that, once
    expect(codesOf(at({ id: 7 }))).toEqual(['setup_unreadable']);
    expect(at({ id: 7 }).money.reasons[0].fields).toEqual(['id']);
    // with no signal night the id is not taken apart: the schedule is the reason said
    expect(codesOf(at({ signalSession: null }))).not.toContain('setup_unreadable');
  });

  it('only a reviewed family takes money: a made-up family, and a ct1 id on Trend Follower levels, take none (v0.3 sized both)', () => {
    const book = sameStockBook();
    const at = (fields) => size({ setup: { ...sizingInput().setup, ...fields }, book });
    // A MADE-UP FAMILY: the id is the scan's shape, and names a family the scan does not have. v0.3 sized it: 24.875522 shares
    const made = at({ id: `${SIGNAL}_FIXT_zzz` });
    expect(made.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'family_not_supported', input: 'setup.id', family: 'zzz', because: 'family_not_reviewed' }] });
    expect([made.setup.family, made.size, made.limits]).toEqual(['zzz', null, null]);
    // A CT1 ID ON TREND FOLLOWER LEVELS: the family is a reviewed one, and nothing of the record is that family's. v0.3
    // sized it too, at the same 24.875522 shares
    const crossed = at({ id: `${SIGNAL}_FIXT_ct1` });
    expect(crossed.money).toEqual({
      answer: 'follow_only',
      reasons: [{
        code: 'family_not_supported', input: 'setup', family: 'ct1', because: 'not_as_reviewed',
        fields: ['scan.ruleSet.setupVersion', 'scan.levelsRule', 'levels.rule'], setupVersion: 'ct-setup-v1', levelsRule: 'failed-breakdown-levels/v0.1',
      }],
    });
    expect([crossed.setup.family, crossed.size, crossed.limits]).toEqual(['ct1', null, null]);
    expect(codesOf(at({ id: `${SIGNAL}_FIXT_dv1` }))).toEqual(['family_not_supported']);

    // EACH OF THE THREE PLACES IS HELD ALONE: what the scan's record says made the setup (its setup version, its
    // levels rule), and the rule the levels themselves name
    const notAs = (...fields) => [{ code: 'family_not_supported', input: 'setup', family: 'tf1', because: 'not_as_reviewed', fields, setupVersion: 'tf-setup-v1', levelsRule: 'pullback-resume-levels/v0.1' }];
    const own = sizingInput().setup.scan;
    expect(own).toMatchObject({ version: 'setup-scan/v1', ruleSet: { setupVersion: 'tf-setup-v1' }, levelsRule: 'pullback-resume-levels/v0.1' });
    const withScan = (scan) => at({ scan }).money.reasons;
    expect(withScan({ ...own, ruleSet: { ...own.ruleSet, setupVersion: 'tf-setup-v2' } })).toEqual(notAs('scan.ruleSet.setupVersion'));
    expect(withScan({ ...own, ruleSet: null })).toEqual(notAs('scan.ruleSet.setupVersion'));
    expect(withScan({ ...own, levelsRule: 'pullback-resume-levels/v0.2' })).toEqual(notAs('scan.levelsRule'));
    // a record that does not say what made it is not the reviewed one
    for (const scan of [undefined, null, 'tf1', {}, { version: 'fixture' }]) expect(withScan(scan), String(scan)).toEqual(notAs('scan.ruleSet.setupVersion', 'scan.levelsRule'));
    // levels of another family's rule, under this family's id: the scan knows the rule, and it is not this family's
    const average = sizingInput();
    average.setup = { ...setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { family: 'dv1' }), id: average.setup.id, scan: own };
    expect(sizeTradeOf(average).money.reasons).toEqual(notAs('levels.rule'));
    // NOT HELD, and said in the build record: the rest of the scan's record (its own version, its list, its thresholds)
    expect(withScan({ ...own, version: 'setup-scan/v2', listVersion: 'another', notTrustedVersion: 'another', ruleSet: { ...own.ruleSet, thresholdsHash: 'another', semanticsId: 'another' } })).toEqual([]);

    // each of the three, made by the scan's own functions and saying what made it as the scan says it, is sized
    const dv1 = sizingInput();
    dv1.setup = setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { family: 'dv1' });
    const ct1 = sizingInput();
    ct1.setup = setupOf(breakdownLevels({ close: 100.4, low: 97.51, atr: 3.0564, average: 108.4 }), { family: 'ct1', pattern: 'failed_breakdown_reclaim' });
    expect([size(), sizeTradeOf(dv1), sizeTradeOf(ct1)].map((a) => [a.setup.family, a.money.answer])).toEqual([['tf1', 'sized'], ['dv1', 'sized'], ['ct1', 'sized']]);
    // it is said beside every other reason, right after a setup that cannot be read
    expect(codesOf(size({ setup: { ...sizingInput().setup, id: `${SIGNAL}_FIXT_zzz` }, health: { state: 'broken' }, option: 'medium' }))).toEqual(['family_not_supported', 'option_unknown', 'plan_broken']);
    // an id that names no family at all is a setup that cannot be read, said once
    expect(codesOf(at({ id: `${SIGNAL}_FIXT_` }))).toEqual(['setup_unreadable']);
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
  // the rule's three files: the rule at a moment, the fill, and a window of fills
  const OWN = ['api/_utils/practiceField/tradeSizing.js', 'api/_utils/practiceField/tradeSizingBook.js', 'api/_utils/practiceField/tradeSizingFill.js'];
  const importers = (files) => files.filter((f) => /tradeSizing/i.test(f.text) && importSpecifiersOf(f.text, f.path).some((s) => /(?:^|\/)tradeSizing(?:Fill|Book)?(?:\.[cm]?[jt]s)?(?:[?#].*)?$/i.test(s))).map((f) => f.path).sort();
  // A wider net for the ways in that no import line shows (a pattern for many files, a loader called by hand): every
  // file whose code, comments apart, so much as names the rule.
  const namers = (files) => files.filter((f) => /tradeSizing/i.test(f.text) && /tradeSizing/i.test(stripComments(f.text, f.path))).map((f) => f.path).sort();
  // read once, outside a row's five seconds, as the planned-loss row does
  const files = walk('', []).map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') }));
  const text = readFileSync(path.join(HERE, 'tradeSizing.js'), 'utf8');
  const code = (s) => stripComments(s, 'tradeSizing.js');

  it('its three files are imported only by one another, by their seven test files, by the one fixture the window\'s tests share and by the offline count\'s one door; no other file\'s code so much as names them', () => {
    expect(files.length).toBeGreaterThan(4000);
    for (const top of ['api/', 'src/', 'scripts/', 'test/', 'research/', 'discovery/', 'tracer/']) expect(files.some((f) => f.path.startsWith(top)), top).toBe(true);
    expect(files.some((f) => !f.path.includes('/'))).toBe(true); // the scripts at the top
    for (const own of OWN) expect(files.some((f) => f.path === own), own).toBe(true);
    // the window has three test files: its rows on the rule's own fills, Astra's two grids of marks, and the combined
    // check as a safeguard (fills the rule would not give, through a double of the fill's file). The rule has three:
    // this file, its four properties, and the reviewed pairs on a scan that has moved on (Astra's review of session 2,
    // question 22: through a double of the scan's list of families)
    const TESTS = [
      'api/_utils/practiceField/tradeSizing.properties.test.js', 'api/_utils/practiceField/tradeSizing.reviewed.test.js', 'api/_utils/practiceField/tradeSizing.test.js', 'api/_utils/practiceField/tradeSizingBook.grid.test.js',
      'api/_utils/practiceField/tradeSizingBook.safeguard.test.js', 'api/_utils/practiceField/tradeSizingBook.test.js', 'api/_utils/practiceField/tradeSizingFill.test.js',
    ];
    // the fixture those three share chooses its made-up plans with the rule itself: a test's helper, under __fixtures__
    const FIXTURE = ['api/_utils/practiceField/__fixtures__/tradeSizingWindows.js'];
    // the offline count (scripts/experiments/trade-sizing-count): a script run by hand on this PC, never by the app. Its one
    // door imports the rule at the choice; its test names the door's imports one by one, this file among them
    const COUNT = ['scripts/experiments/trade-sizing-count/source.mjs'];
    const COUNT_NAMES = [...COUNT, 'scripts/experiments/trade-sizing-count/count.test.js'];
    // tradeSizing.js itself imports neither of the other two: the fill and the window are built on it
    expect(importers(files)).toEqual([...TESTS, ...FIXTURE, 'api/_utils/practiceField/tradeSizingBook.js', 'api/_utils/practiceField/tradeSizingFill.js', ...COUNT].sort());
    // Four more files name it and import nothing of it: the planned-loss rule's and the scan's own lists of who may
    // import them, which name this rule's file; the rule itself, in the one error it throws; and the made-up cases, which
    // import the fixture file whose name begins with the rule's
    expect(namers(files)).toEqual([
      'api/_utils/practiceField/plannedLoss.test.js', 'api/_utils/setupScan/setupScanImportGuard.test.js',
      'api/_utils/practiceField/tradeSizing.js', 'api/_utils/practiceField/__fixtures__/tradeSizingMadeUp.js',
      ...TESTS, ...FIXTURE, 'api/_utils/practiceField/tradeSizingBook.js', 'api/_utils/practiceField/tradeSizingFill.js', ...COUNT_NAMES,
    ].sort());
  });
  it('the offline count\'s door is no way in for the app: outside its own folder no file imports from it, and only the two import guards and this file name it', () => {
    // The door re-exports the rule (and the scan, and the nightly prices' facts). A file of the app that imported the
    // door would run the rule without ever naming the rule's file: it would have to name the count's folder.
    const FOLDER = 'scripts/experiments/trade-sizing-count/';
    const COUNT_NAME = /trade-sizing-count/i;
    const importsIt = (list) => list.filter((f) => COUNT_NAME.test(f.text) && importSpecifiersOf(f.text, f.path).some((s) => COUNT_NAME.test(s))).map((f) => f.path).sort();
    const namesIt = (list) => list.filter((f) => COUNT_NAME.test(f.text) && COUNT_NAME.test(stripComments(f.text, f.path))).map((f) => f.path).sort();
    const own = files.filter((f) => f.path.startsWith(FOLDER));
    const outside = files.filter((f) => !f.path.startsWith(FOLDER));
    expect(own.map((f) => f.path).sort()).toEqual(['__fixtures__/world.mjs', 'count.mjs', 'count.test.js', 'file.mjs', 'render.mjs', 'run.mjs', 'source.mjs', 'worker.mjs'].map((name) => FOLDER + name));
    expect(importsIt(outside)).toEqual([]);
    // the scan's and the nightly prices' lists of who may import them name the door; this file names it here
    expect(namesIt(outside)).toEqual(['api/_utils/dailyBars/dailyBarsImportGuard.test.js', 'api/_utils/practiceField/tradeSizing.test.js', 'api/_utils/setupScan/setupScanImportGuard.test.js']);
    // each way in is seen, from the app's own folders and from the folder beside it; a comment is not one
    const one = (t, p = 'src/x.js') => [{ path: p, text: t }];
    expect(importsIt(one("export { sizeTradeOf } from '../scripts/experiments/trade-sizing-count/source.mjs';"))).toHaveLength(1);
    expect(importsIt(one("const m = await import('../../scripts/experiments/trade-sizing-count/count.mjs');", 'api/x.js'))).toHaveLength(1);
    expect(importsIt(one("import { sizeTradeOf } from './trade-sizing-count/source.mjs';", 'scripts/experiments/x.mjs'))).toHaveLength(1);
    expect(importsIt(one("import { countOf } from '../Trade-Sizing-Count/count';", 'scripts/experiments/other/x.mjs'))).toHaveLength(1);
    expect(importsIt(one("const all = import.meta.glob('../scripts/experiments/trade-sizing-count/*.mjs');"))).toHaveLength(0);
    expect(namesIt(one("const all = import.meta.glob('../scripts/experiments/trade-sizing-count/*.mjs');"))).toHaveLength(1);
    expect(namesIt(one("const m = await import(`../scripts/experiments/${'trade-sizing-count'}/source.mjs`);"))).toHaveLength(1);
    expect(namesIt(one('// see scripts/experiments/trade-sizing-count/source.mjs\nexport const a = 1;'))).toHaveLength(0);
  });
  it('the scan sees each way in: a plain import, a re-export, a dynamic import, another ending; a comment is not one', () => {
    const f = (t, p = 'api/x.js') => importers([{ path: p, text: t }]);
    expect(f("import { sizeTradeOf } from './_utils/practiceField/tradeSizing.js';")).toHaveLength(1);
    expect(f("export * from './tradeSizing.js';")).toHaveLength(1);
    expect(f("const m = await import('./tradeSizing.js');")).toHaveLength(1);
    expect(f("import { sizeTradeOf } from './tradeSizing';")).toHaveLength(1);
    expect(f("import { sizeTradeOf } from './tradeSizing.mjs';")).toHaveLength(1);
    expect(f("import { sizeTradeOf } from '../practiceField/TradeSizing.js?raw';")).toHaveLength(1);
    expect(f("import { fillTradeOf } from './_utils/practiceField/tradeSizingFill.js';")).toHaveLength(1);
    expect(f("export { fillWindowOf } from '../practiceField/tradeSizingBook';")).toHaveLength(1);
    expect(f("import { sizingInput } from './__fixtures__/tradeSizingCases.js';")).toHaveLength(0); // the fixtures are not the rule
    expect(f('// see tradeSizing.js\nexport const a = 1;')).toHaveLength(0);
    // and the wider net sees what no import line shows; a comment is still not one
    const n = (t) => namers([{ path: 'api/x.js', text: t }]);
    expect(n("const all = import.meta.glob('./tradeSizing*.js');")).toHaveLength(1);
    expect(n("const load = createRequire(import.meta.url); const m = load('./tradeSizing.js');")).toHaveLength(1);
    expect(n("const m = await import(`./${'tradeSizing'}.js`);")).toHaveLength(1);
    expect(n('/* tradeSizing.js sizes it */\nexport const a = 1; // see tradeSizing.js')).toHaveLength(0);
    expect(SCRIPT.test('x.mts') && SCRIPT.test('x.cjs') && SCRIPT.test('x.tsx') && !SCRIPT.test('x.json')).toBe(true);
  });
  it('it imports these nine files and no other, and its code names no clock, chance, process or network', () => {
    // One more with Astra's rulings of 24 Dec 2026: the market schedule, for its one pure question of a date (is it a
    // trading session: question 4); it reads no clock for it. Two of the scan's own files were read for the names of
    // the reviewed families (question 3), its constants and its list of families, until her review of session 2
    // (question 22): the three pairs are written out in the rule now, and NEITHER FILE IS IMPORTED. Of the scan it
    // reads one file, levels.js, for the scan's exact checks at a price (Astra's ruling 1 of session 1); the scan's
    // import guard names this file for that.
    expect(importSpecifiersOf(text, 'tradeSizing.js')).toEqual([
      '../../../src/data/practiceFieldSlots.js', '../mandateRounding.js', '../marketSchedule.js', '../setupEvaluator/evidenceValues.js',
      '../setupScan/levels.js', './constants.js', './fills.js', './money.js', './plannedLoss.js',
    ]);
    // of the schedule file it takes that one function and nothing else: no "now", no clock
    expect(text).toMatch(/^import \{ getSessionForDate \} from '\.\.\/marketSchedule\.js';$/m);
    // and it loads nothing by a path worked out as it runs
    expect(opaqueImportsOf(text, 'tradeSizing.js')).toEqual([]);
    const LOADS = /\bimport\s*\(|\bimport\s*\.\s*meta\b/;
    const REACH = /\b(?:Date|random|randomUUID|getRandomValues|performance|process|globalThis|navigator|document|fetch|XMLHttpRequest|WebSocket|console|setTimeout|setInterval|setImmediate|queueMicrotask|require|Intl|Temporal|crypto|localStorage)\b/;
    expect(code(text)).not.toMatch(REACH);
    expect(code(text)).not.toMatch(LOADS);
    // planted, each where the rule begins: a clock read, one hidden between two strings that look like a comment's
    // ends, a timer, and a load by a path worked out as it runs
    const WHERE = '  const answer = blankAnswer(moment.at);';
    expect(text.split(WHERE)).toHaveLength(2); // the line the plants go in before is there, once
    const planted = (line) => code(text.split(WHERE).join(`  ${line}\n${WHERE}`));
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
