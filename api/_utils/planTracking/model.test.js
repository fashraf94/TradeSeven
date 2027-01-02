// api/_utils/planTracking/model.test.js
//
// The tracked numbers of one followed plan — a row for each of Astra's rules, on made-up prices. Every expected number
// is worked out here by hand from the prices of the row, never by asking the model.

import { describe, it, expect } from 'vitest';
import { ENDS, EVENTS, LINE_WHY, NOT_TRACKED_WHY, NO_ADD, SALE_REASONS, STATES, TRACKING_VERSION } from './constants.js';
import { daysOf, nightsAskedOf, starterOf, trackedOf } from './model.js';
import {
  DAYS, FUND, after, brokenEnding, covered, et, failedFill, finishedNight, iso, kaseOf, neverFollowed, notJudged, planOf, pricesOf, stopEnding, tenEnding, waiting,
} from './__fixtures__/tracking.js';

/** A number, and that number: a line with no result (null) is never "near 0". */
const near = (got, want) => { expect(typeof got).toBe('number'); expect(got).toBeCloseTo(want, 9); };

/** A case as it stood on a finished night (the scan's read door hides what a later night added). */
const standingOn = (night, c) => {
  if (c.fillCheck && c.fillCheck.session > night) return { ...c, followed: null, notFollowedWhy: null, fillCheck: null, ending: null };
  return c.ending && (c.ending.sale?.session ?? c.ending.session) > night ? { ...c, ending: null } : c;
};
/** The same world read on the morning after `day`: the prices and the cases are in through that day. */
const seen = (world, day) => ({
  ...world, asOfMs: et(after(day), 9), through: day, casesNight: day,
  cases: world.cases === null ? null : world.cases.filter((c) => c.signalSession <= day).map((c) => standingOn(day, c)),
});

// ── Astra's example: the stock loses 10, the starter takes 2.5 off, the added shares lose 3, the plan ends 5.5 down ──
const STOCK_A = pricesOf('2027-01-05', '2027-01-19', 0, {
  '2027-01-05': [100, 100], '2027-01-06': [100, 99], '2027-01-07': [98, 97], '2027-01-08': [96, 94], '2027-01-11': [96, 95],
  '2027-01-12': [95, 95], '2027-01-13': [94, 93], '2027-01-14': [93, 92], '2027-01-15': [92, 91], '2027-01-19': [90, 89],
});
const FUND_A = pricesOf('2027-01-05', '2027-01-19', 200, { '2027-01-08': [199, 198], '2027-01-19': [204, 203] });
const CASE_A = kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') });
const A = Object.freeze({
  plan: planOf(), asOfMs: et('2027-01-20', 9), through: '2027-01-19', prices: { stock: STOCK_A, fund: FUND_A }, breaks: { stock: {}, fund: {} },
  cases: [CASE_A], casesNight: '2027-01-19', nights: finishedNight('2027-01-05'), health: [],
});

// ── a plan that runs on: its "Follow until" day is the last of March ──
const LONG = { family: 'tf1', sectorFund: FUND, until: { day: '2027-03-31', from: 'next_report' } };
const STOCK_B = pricesOf('2027-01-05', '2027-02-12', 41.37, {
  '2027-01-06': [43.1, 42.9], '2027-01-07': [42.6, 41.8], '2027-01-08': [41.5, 40.6], '2027-01-11': [40.2, 40.9],
  '2027-01-22': [44.4, 44.8], '2027-01-25': [42.5, 43.3], '2027-01-26': [43.6, 44.1],
});
const FUND_B = pricesOf('2027-01-05', '2027-02-12', 187.3, { '2027-01-06': [188.1, 189.4], '2027-01-25': [190.2, 191.6] });
const B = Object.freeze({
  plan: planOf({ atFollow: LONG }), asOfMs: et('2027-01-27', 9), through: '2027-01-26', prices: { stock: STOCK_B, fund: FUND_B }, breaks: { stock: {}, fund: {} },
  cases: [kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') })], casesNight: '2027-01-26', nights: finishedNight('2027-01-05'), health: [],
});

describe('the days of the fixture are the calendar\'s', () => {
  it('Martin Luther King Day is closed, so the market day after Friday 15 Jan 2027 is Tuesday the 19th', () => {
    expect(DAYS.slice(0, 12)).toEqual(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-19', '2027-01-20']);
    expect([CASE_A.entrySession, CASE_A.dueSession, CASE_A.saleSessionIfDue]).toEqual(['2027-01-06', '2027-01-21', '2027-01-22']);
  });
});

describe('Astra\'s example, whole', () => {
  const out = trackedOf(A);
  it('the stock loses 10, the starter takes 2.5 points off, the added shares lose 3, the plan ends 5.5 down, and the split says so', () => {
    near(out.lines.stock.result, -10);
    near(out.lines.plan.result, -5.5);
    near(out.split.starter, -2.5);
    near(out.split.added, -3);
    near(out.split.starter + out.split.added, out.lines.plan.result);
    expect([out.lines.plan.final, out.lines.stock.final, out.lines.fund.final]).toEqual([true, true, true]);
  });
  it('it says its version, the archetype and the family kept with the plan, and that the lines are before costs', () => {
    expect([out.version, out.archetype, out.family, out.costs, out.starter]).toEqual([TRACKING_VERSION, 'momentum_chaser', 'tf1', 'before_costs', 25]);
    expect(TRACKING_VERSION).toBe('plan-tracking/1');
  });
  it('its days: the follow, the first open, the "Follow until" day and the last open; it ended on that day', () => {
    expect(out.days).toEqual({ followed: '2027-01-04', firstOpen: '2027-01-05', until: { day: '2027-01-15', from: 'wrong_if_date' }, lastOpen: '2027-01-19', end: { by: ENDS.until, at: null, day: '2027-01-15', closeDay: null } });
    expect(out.state).toEqual({ id: STATES.endedOnFollowUntil, day: '2027-01-15', lastOpen: '2027-01-19' });
    expect(out.asOf).toBe('2027-01-19');
  });
  it('the events in order: the starter\'s buy, the addition\'s buy and its sale with the reason, the day and the price, and the last sale', () => {
    expect(out.events).toEqual([
      { kind: EVENTS.starterBuy, day: '2027-01-05', price: 100, amount: 25 },
      { kind: EVENTS.additionBuy, day: '2027-01-06', price: 100, amount: 75, caseId: CASE_A.id, ruleVersion: CASE_A.scan },
      { kind: EVENTS.additionSale, day: '2027-01-11', price: 96, amount: 72, reason: SALE_REASONS.stop, closeDay: '2027-01-08', caseId: CASE_A.id, ruleVersion: CASE_A.scan },
      { kind: EVENTS.lastSale, day: '2027-01-19', price: 90, amount: 22.5 },
    ]);
    expect(out.patterns).toEqual([]);
  });
  it('the deepest fall is from the running peak, which starts at the 100 itself: the plan\'s is its 94 on 8 Jan, the stock\'s its last sale at 90', () => {
    near(out.lines.plan.deepestFall, 6);
    near(out.lines.stock.deepestFall, 10);
    // the fund: 200 at the first open, a close of 198 on 8 Jan (99 of the 100), sold at 204
    near(out.lines.fund.result, 2);
    near(out.lines.fund.deepestFall, 1);
    expect([out.lines.fund.symbol, out.lines.fund.listVersion]).toEqual(['XLK', 'sector-funds/1']);
  });
  it('the share of its closes at a full position, the share invested, and that it reached a full position', () => {
    // nine closes, 5 to 15 Jan; the addition is held on three of them (6, 7 and 8 Jan)
    near(out.exposure.atFull, 3 / 9);
    const invested = [25 / 100, 1, 1, 1, 23.75 / 95.75, 23.75 / 95.75, 23.25 / 95.25, 23 / 95, 22.75 / 94.75];
    near(out.exposure.invested, invested.reduce((a, b) => a + b, 0) / 9);
    expect(out.exposure.reachedFull).toBe(true);
  });
  it('no rounding inside: a result is the plain arithmetic of the prices', () => {
    const b = trackedOf(seen(B, '2027-01-07'));
    const units = 25 / 41.37 + 75 / 43.1;
    expect(b.lines.plan.result).toBe(units * 41.8 - 100);
    expect(b.lines.stock.result).toBe((100 / 41.37) * 41.8 - 100);
    expect(b.lines.fund.result).toBe((100 / 187.3) * 187.3 - 100);
  });
});

describe('the starter: 25 of 100 at the first official open strictly after the follow', () => {
  const firstOpenOf = (followedAt) => daysOf({ plan: planOf({ followedAt, atFollow: LONG }), asOfMs: et('2027-02-01', 9) }).first.day;
  it('a follow during Monday\'s session takes Tuesday\'s open; one before Monday\'s open takes Monday\'s', () => {
    expect(firstOpenOf(iso('2027-01-04', 10))).toBe('2027-01-05');
    expect(firstOpenOf(iso('2027-01-04', 8))).toBe('2027-01-04');
  });
  it('a follow at the very moment of an open does not take that open: strictly after', () => {
    expect(firstOpenOf(iso('2027-01-04', 9, 30))).toBe('2027-01-05');
    expect(firstOpenOf(new Date(et('2027-01-04', 9, 30) - 1).toISOString())).toBe('2027-01-04');
  });
  it('a follow on a weekend or before a holiday takes the next market day\'s open', () => {
    expect(firstOpenOf(iso('2027-01-09', 12))).toBe('2027-01-11');
    expect(firstOpenOf(iso('2027-01-15', 17))).toBe('2027-01-19');
  });
  it('it is bought once at that open for 25, has no stop of its own and is never topped up: a stock that halves leaves it held', () => {
    const halved = pricesOf('2027-01-05', '2027-01-26', 50, { '2027-01-05': [100, 100] });
    const out = trackedOf({ ...B, prices: { stock: halved, fund: FUND_B }, cases: [] });
    expect(out.events).toEqual([{ kind: EVENTS.starterBuy, day: '2027-01-05', price: 100, amount: 25 }]);
    // 75 idle, which earns nothing, and a quarter of a share at 50
    near(out.lines.plan.result, 75 + 0.25 * 50 - 100);
    near(out.split.starter, -12.5);
    near(out.split.added, 0);
    expect([out.exposure.reachedFull, out.exposure.atFull]).toEqual([false, 0]);
    expect(out.state).toEqual({ id: STATES.starterOnly });
  });
  it('a plan that began from a setup has none: nothing is bought at the first open, and an addition puts in all that is there', () => {
    expect([starterOf({ setup: null }), starterOf({}), starterOf({ setup: { id: 'setup-1' } })]).toEqual([25, 25, 0]);
    const plan = planOf({ atFollow: LONG, setup: { id: 'setup-1' } });
    const bare = trackedOf({ ...seen(B, '2027-01-07'), plan, cases: [] });
    expect([bare.starter, bare.events, bare.lines.plan.result, bare.split]).toEqual([0, [], 0, { starter: 0, added: 0 }]);
    const added = trackedOf({ ...seen(B, '2027-01-07'), plan });
    // no starter's buy; the addition's buy, and its own sale still ahead
    expect(added.events.map((e) => e.kind)).toEqual([EVENTS.additionBuy, EVENTS.scheduledSale]);
    expect(added.events[0]).toEqual({ kind: EVENTS.additionBuy, day: '2027-01-06', price: 43.1, amount: 100, caseId: B.cases[0].id, ruleVersion: B.cases[0].scan });
    near(added.lines.plan.result, (100 / 43.1) * 41.8 - 100);
  });
});

describe('an addition: a case that counts and was followed, found on the follow\'s New York day or later, its night finished before the entry', () => {
  const runB = (over = {}) => trackedOf({ ...seen(B, '2027-01-07'), ...over });
  it('it puts in the cash that is there, 75, at its entry\'s open', () => {
    const out = runB();
    expect(out.events[1]).toEqual({ kind: EVENTS.additionBuy, day: '2027-01-06', price: 43.1, amount: 75, caseId: B.cases[0].id, ruleVersion: B.cases[0].scan });
    expect(out.state).toEqual({ id: STATES.fullPosition, since: '2027-01-06', scheduledSale: '2027-01-22', caseId: B.cases[0].id });
    // the sale the schedule still holds ahead is the last event
    expect(out.events.at(-1)).toEqual({ kind: EVENTS.scheduledSale, day: '2027-01-22', caseId: B.cases[0].id, ruleVersion: B.cases[0].scan });
  });
  it('a Friday signal never adds to a follow of Monday morning, though its entry is Monday\'s open', () => {
    const plan = planOf({ followedAt: iso('2027-01-11', 8), atFollow: LONG });
    const friday = kaseOf('2027-01-08');
    expect(friday.entrySession).toBe('2027-01-11');
    const out = trackedOf({ ...seen(B, '2027-01-13'), plan, cases: [friday], nights: finishedNight('2027-01-08') });
    expect(out.days.firstOpen).toBe('2027-01-11');
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy]);
    // it is not listed. The piece says the day the plan was followed, and the row's own pattern line names its night:
    // a night earlier than that day is a pattern found before the follow
    expect(out.patterns).toEqual([]);
    expect(out.days.followed > friday.signalSession).toBe(true);
    // the same follow a calendar day earlier (Sunday) changes nothing: Friday is before it too
    const sunday = trackedOf({ ...seen(B, '2027-01-13'), plan: planOf({ followedAt: iso('2027-01-10', 8), atFollow: LONG }), cases: [friday], nights: finishedNight('2027-01-08') });
    expect([sunday.events.map((e) => e.kind), sunday.patterns, sunday.days.followed]).toEqual([[EVENTS.starterBuy], [], '2027-01-10']);
    // and the night of such a case is never asked for: it cannot add
    expect(nightsAskedOf({ plan, asOfMs: et('2027-01-14', 9), cases: [friday] })).toEqual([]);
  });
  it('a signal on the follow\'s own New York day adds: the starter and the addition are bought at the same first open', () => {
    const plan = planOf({ followedAt: iso('2027-01-11', 10), atFollow: LONG });
    const monday = kaseOf('2027-01-11');
    const out = trackedOf({ ...seen(B, '2027-01-13'), plan, cases: [monday], nights: finishedNight('2027-01-11') });
    expect(out.events.slice(0, 2).map((e) => [e.kind, e.day, e.amount])).toEqual([[EVENTS.starterBuy, '2027-01-12', 25], [EVENTS.additionBuy, '2027-01-12', 75]]);
  });
  it('its night must be finished strictly before the entry\'s open: at the open, after it, not finished, or no record, it adds nothing', () => {
    const entryOpen = et('2027-01-06', 9, 30);
    const night = (at, status = 'finished') => ({ '2027-01-05': { status, at: new Date(at).toISOString() } });
    expect(runB({ nights: night(entryOpen - 1) }).events.map((e) => e.kind)).toContain(EVENTS.additionBuy);
    for (const nights of [night(entryOpen), night(entryOpen + 60_000), night(entryOpen - 1, 'waiting'), {}, { '2027-01-05': null }]) {
      const out = runB({ nights });
      expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy]);
      expect(out.patterns).toEqual([{ caseId: B.cases[0].id, signalDay: '2027-01-05', entryDay: '2027-01-06', why: NO_ADD.nightLate, failed: null, caseWhy: null, coveredBy: null }]);
    }
  });
  it('a pattern found that added nothing carries its reason, read off the stored case', () => {
    const why = (kase) => {
      const out = runB({ cases: [kase] });
      expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy]);
      expect(out.patterns).toHaveLength(1);
      const { why: id, failed, caseWhy, coveredBy } = out.patterns[0];
      return { id, failed, caseWhy, coveredBy };
    };
    // the price at the open did not pass, and which part
    for (const part of ['at_or_below_stop', 'at_or_above_target', 'under_1_to_1']) {
      expect(why(failedFill('2027-01-05', [part]))).toEqual({ id: NO_ADD.entryCheckNotPassed, failed: [part], caseWhy: null, coveredBy: null });
    }
    // the case was never followed, with the case's own why
    for (const own of ['no_levels', 'close_check', 'calendar_unsupported']) {
      expect(why(neverFollowed('2027-01-05', own))).toEqual({ id: NO_ADD.neverFollowed, failed: null, caseWhy: own, coveredBy: null });
    }
    // an earlier case on the stock still covers it
    expect(why(covered('2027-01-05', '2026-12-28_NVDA_tf1'))).toEqual({ id: NO_ADD.covered, failed: null, caseWhy: null, coveredBy: '2026-12-28_NVDA_tf1' });
    // the price could not be judged, with its why
    for (const own of ['not_trusted', 'split', 'split_unverified', 'splits_unknown', 'no_price']) {
      expect(why(notJudged('2027-01-05', own))).toEqual({ id: NO_ADD.notJudged, failed: null, caseWhy: own, coveredBy: null });
    }
  });
  it('a covered case adds nothing even when it was followed: both marks are needed', () => {
    const out = runB({ cases: [covered('2027-01-05', '2026-12-28_NVDA_tf1')] });
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy]);
  });
  it('a case of the stock is only the plan\'s while the plan keeps a family: with none, no case is read and the state says so', () => {
    const out = runB({ plan: planOf({ atFollow: { ...LONG, family: null } }) });
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy]);
    expect([out.family, out.patterns, out.state]).toEqual([null, [], { id: STATES.starterOnlyNoFamily }]);
  });
  it('one at a time: a second case that would enter while one is held adds nothing', () => {
    const second = kaseOf('2027-01-07');
    const out = trackedOf({ ...seen(B, '2027-01-11'), cases: [kaseOf('2027-01-05'), second], nights: { ...finishedNight('2027-01-05'), ...finishedNight('2027-01-07') } });
    expect(out.events.filter((e) => e.kind === EVENTS.additionBuy).map((e) => e.day)).toEqual(['2027-01-06']);
    expect(out.patterns.map((p) => [p.caseId, p.why])).toEqual([[second.id, NO_ADD.held]]);
  });
  it('a second case still waiting for its check while one is held: it adds nothing whatever the check will say, so the plan\'s line goes on', () => {
    const second = waiting('2027-01-07');
    const out = trackedOf({ ...seen(B, '2027-01-11'), cases: [kaseOf('2027-01-05'), second], nights: { ...finishedNight('2027-01-05'), ...finishedNight('2027-01-07') } });
    expect(out.patterns.map((p) => [p.caseId, p.why])).toEqual([[second.id, NO_ADD.held]]);
    expect([out.lines.plan.why, out.lines.plan.asOf, out.state.id]).toEqual([null, '2027-01-11', STATES.fullPosition]);
    // THE CONTROL: with no addition held, the same waiting case does hold the line back from its entry day
    const alone = trackedOf({ ...seen(B, '2027-01-11'), cases: [second], nights: finishedNight('2027-01-07') });
    expect([alone.lines.plan.why, alone.lines.plan.on, alone.state.id]).toEqual([LINE_WHY.entryCheckPending, '2027-01-08', STATES.entryCheckPending]);
  });
  it('the entry\'s open is strictly later than the follow, whatever the case\'s signal day says: a stored case whose entry is not after the follow adds nothing and is not listed', () => {
    // followed at ten on Tuesday 5 Jan; a case dated that day whose entry is that same day's open, half an hour before the follow
    const plan = planOf({ followedAt: iso('2027-01-05', 10), atFollow: LONG });
    const odd = kaseOf('2027-01-05', { entrySession: '2027-01-05' });
    const out = trackedOf({ ...seen(B, '2027-01-08'), plan, cases: [odd], nights: { '2027-01-05': { status: 'finished', at: iso('2027-01-05', 3) } } });
    expect(out.days.firstOpen).toBe('2027-01-06');
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy]);
    expect([out.patterns, out.state]).toEqual([[], { id: STATES.starterOnly }]);
    // and no night's record is asked for it: the rule stops it before the night's rule is reached
    expect(nightsAskedOf({ plan, asOfMs: et('2027-01-09', 9), cases: [odd] })).toEqual([]);
    // and one whose entry open is the very moment of the follow: not strictly later
    const atTheOpen = planOf({ followedAt: iso('2027-01-05', 9, 30), atFollow: LONG });
    const same = trackedOf({ ...seen(B, '2027-01-08'), plan: atTheOpen, cases: [odd], nights: { '2027-01-05': { status: 'finished', at: iso('2027-01-05', 3) } } });
    expect([same.events.map((e) => e.kind), same.patterns, same.state]).toEqual([[EVENTS.starterBuy], [], { id: STATES.starterOnly }]);
    expect(nightsAskedOf({ plan: atTheOpen, asOfMs: et('2027-01-09', 9), cases: [odd] })).toEqual([]);
    // THE CONTROL: the same case with its entry on the next market day is asked about
    expect(nightsAskedOf({ plan, asOfMs: et('2027-01-09', 9), cases: [kaseOf('2027-01-05')] })).toEqual(['2027-01-05']);
  });
  it('after a sale a later case puts in only what came back: never 75 again, never another 100', () => {
    const first = kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') });
    const later = kaseOf('2027-01-22');
    const out = trackedOf({ ...B, cases: [first, later], nights: { ...finishedNight('2027-01-05'), ...finishedNight('2027-01-22') } });
    const back = (75 / 43.1) * 40.2;
    expect(back).toBeLessThan(75);
    const [, , sale, again] = out.events;
    expect([sale.kind, sale.day, sale.price]).toEqual([EVENTS.additionSale, '2027-01-11', 40.2]);
    near(sale.amount, back);
    expect([again.kind, again.day, again.price]).toEqual([EVENTS.additionBuy, '2027-01-25', 42.5]);
    near(again.amount, back);
    // 26 Jan's close: the starter's shares and the second addition's, and no cash
    near(out.lines.plan.result, (25 / 41.37 + back / 42.5) * 44.1 - 100);
    expect(out.state.id).toBe(STATES.fullPosition);
  });
});

describe('an addition\'s sale: the stored case\'s own day, and only the added shares', () => {
  it('a stop: sold at the open of the day the stored ending names; the starter stays', () => {
    const out = trackedOf(seen(B, '2027-01-12'));
    const sale = out.events.find((e) => e.kind === EVENTS.additionSale);
    expect([sale.day, sale.price, sale.reason, sale.closeDay]).toEqual(['2027-01-11', 40.2, SALE_REASONS.stop, '2027-01-08']);
    near(sale.amount, (75 / 43.1) * 40.2);
    // after it: the cash that came back, and the starter's quarter still held at 12 Jan's close
    near(out.lines.plan.result, (75 / 43.1) * 40.2 + (25 / 41.37) * 41.37 - 100);
    expect(out.state).toEqual({ id: STATES.backAfterStop, day: '2027-01-11', closeDay: '2027-01-08', caseId: B.cases[0].id });
  });
  it('the tenth session: sold at the open of the stored settlement-sale day', () => {
    const kase = kaseOf('2027-01-05');
    const world = { ...B, cases: [{ ...kase, ending: tenEnding(kase) }] };
    const out = trackedOf(seen(world, '2027-01-25'));
    const sale = out.events.find((e) => e.kind === EVENTS.additionSale);
    expect([sale.day, sale.price, sale.reason, sale.closeDay]).toEqual(['2027-01-22', 44.4, SALE_REASONS.tenSessions, '2027-01-21']);
    expect(out.state).toEqual({ id: STATES.backAfterTen, day: '2027-01-22', closeDay: '2027-01-21', caseId: kase.id });
    // the day before the sale it is still a full position, with that sale ahead
    const before = trackedOf(seen(world, '2027-01-21'));
    expect(before.state).toEqual({ id: STATES.fullPosition, since: '2027-01-06', scheduledSale: '2027-01-22', caseId: kase.id });
  });
  it('the sale day is never counted again here: closes far under the pattern\'s stop sell nothing while the stored case has no ending', () => {
    const open = { ...B, cases: [kaseOf('2027-01-05')] };
    const out = trackedOf(seen(open, '2027-01-20'));
    expect(out.events.filter((e) => e.kind === EVENTS.additionSale)).toEqual([]);
    expect(out.state.id).toBe(STATES.fullPosition);
    // and the stored day is taken as it is, whatever the prices say: an ending that names 13 Jan sells on 13 Jan
    const named = { ...B, cases: [kaseOf('2027-01-05', { ending: stopEnding('2027-01-12') })] };
    expect(trackedOf(seen(named, '2027-01-20')).events.find((e) => e.kind === EVENTS.additionSale).day).toBe('2027-01-13');
  });
  it('a case the scan could not follow leaves the plan\'s line without a result from that day, and the two whole lines stand', () => {
    const world = { ...B, cases: [kaseOf('2027-01-05', { ending: brokenEnding('2027-01-08', 'gap') })] };
    const out = trackedOf(seen(world, '2027-01-12'));
    expect(out.lines.plan).toEqual({ result: null, final: false, asOf: null, deepestFall: null, why: LINE_WHY.additionBroken, on: '2027-01-08', detail: 'gap' });
    expect([out.lines.stock.why, out.lines.fund.why]).toEqual([null, null]);
    // on the very day it broke, with that night's cases in: already no result (not a session later)
    expect(trackedOf(seen(world, '2027-01-08')).lines.plan).toEqual({ result: null, final: false, asOf: null, deepestFall: null, why: LINE_WHY.additionBroken, on: '2027-01-08', detail: 'gap' });
    // the day before it broke the line still stands
    expect(trackedOf(seen(world, '2027-01-07')).lines.plan.why).toBe(null);
  });
});

describe('the end: the earliest of the player\'s stop, an ending by code and the end of the "Follow until" day', () => {
  const stopped = (at, over = {}) => planOf({ atFollow: LONG, ended: { at, by: 'player', reason: 'player_stopped' }, ...over });
  it('the player\'s stop: everything left is sold once, at the first official open strictly after it', () => {
    const out = trackedOf({ ...seen(B, '2027-01-08'), plan: stopped(iso('2027-01-07', 11)) });
    expect(out.days.lastOpen).toBe('2027-01-08');
    expect(out.days.end).toEqual({ by: ENDS.player, at: iso('2027-01-07', 11), day: null, closeDay: null });
    expect(out.events.at(-1).kind).toBe(EVENTS.lastSale);
    near(out.events.at(-1).amount, (25 / 41.37 + 75 / 43.1) * 41.5);
    near(out.lines.plan.result, (25 / 41.37 + 75 / 43.1) * 41.5 - 100);
    near(out.lines.stock.result, (100 / 41.37) * 41.5 - 100);
    expect(out.state).toEqual({ id: STATES.endedByPlayer, at: iso('2027-01-07', 11), closeDay: null, lastOpen: '2027-01-08' });
    expect([out.lines.plan.final, out.lines.plan.asOf, out.lines.stock.asOf, out.lines.fund.asOf]).toEqual([true, '2027-01-08', '2027-01-08', '2027-01-08']);
  });
  it('a stop at the very moment of an open takes the next open, and an entry at that open is cut off', () => {
    const plan = stopped(iso('2027-01-06', 9, 30));
    const out = trackedOf({ ...seen(B, '2027-01-07'), plan });
    expect(out.days.lastOpen).toBe('2027-01-07');
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy, EVENTS.lastSale]);
    expect(out.patterns.map((p) => p.why)).toEqual([NO_ADD.afterTheEnd]);
    // one millisecond later the entry came first
    const later = trackedOf({ ...seen(B, '2027-01-07'), plan: stopped(new Date(et('2027-01-06', 9, 30) + 1).toISOString()) });
    expect(later.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.lastSale]);
  });
  it('what a case does after the end is ignored: its own later sale is not an event, and a pattern found after the end is not listed', () => {
    const plan = stopped(iso('2027-01-07', 11));
    const out = trackedOf({ ...B, plan, cases: [kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') }), kaseOf('2027-01-22')], nights: { ...finishedNight('2027-01-05'), ...finishedNight('2027-01-22') } });
    expect(out.events.map((e) => [e.kind, e.day])).toEqual([[EVENTS.starterBuy, '2027-01-05'], [EVENTS.additionBuy, '2027-01-06'], [EVENTS.lastSale, '2027-01-08']]);
    expect(out.patterns).toEqual([]);
    expect(out.asOf).toBe('2027-01-08');
  });
  it('a pattern found before the end whose entry comes after it is listed, and adds nothing', () => {
    // stopped on the evening of 7 Jan, after that night's close: a signal of 7 Jan was found, its entry of 8 Jan is cut off
    const plan = stopped(iso('2027-01-07', 20));
    const late = kaseOf('2027-01-07');
    const out = trackedOf({ ...seen(B, '2027-01-08'), plan, cases: [late], nights: finishedNight('2027-01-07') });
    expect(out.patterns.map((p) => [p.caseId, p.why])).toEqual([[late.id, NO_ADD.afterTheEnd]]);
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy, EVENTS.lastSale]);
  });
  it('an ending by code uses the recorded end time, and shows the close that set it off apart', () => {
    // the check ran at six on the morning of 8 Jan over the close of 7 Jan
    const plan = planOf({ atFollow: LONG, ended: { at: iso('2027-01-08', 6), by: 'code', reason: 'wrong_if', day: '2027-01-07' } });
    const out = trackedOf({ ...seen(B, '2027-01-08'), plan });
    expect(out.days.end).toEqual({ by: ENDS.code, at: iso('2027-01-08', 6), day: null, closeDay: '2027-01-07' });
    expect(out.state).toEqual({ id: STATES.endedByCode, at: iso('2027-01-08', 6), closeDay: '2027-01-07', lastOpen: '2027-01-08' });
  });
  it('the "Follow until" day is included: an entry on it adds, and the last open is the first market day after it', () => {
    const plan = planOf({ atFollow: { ...LONG, until: { day: '2027-01-06', from: 'wrong_if_date' } } });
    const out = trackedOf({ ...seen(B, '2027-01-07'), plan });
    expect(out.days.lastOpen).toBe('2027-01-07');
    expect(out.events.map((e) => [e.kind, e.day])).toEqual([[EVENTS.starterBuy, '2027-01-05'], [EVENTS.additionBuy, '2027-01-06'], [EVENTS.lastSale, '2027-01-07']]);
    // a day earlier the entry is after the end
    const earlier = trackedOf({ ...seen(B, '2027-01-07'), plan: planOf({ atFollow: { ...LONG, until: { day: '2027-01-05', from: 'wrong_if_date' } } }) });
    expect(earlier.days.lastOpen).toBe('2027-01-06');
    expect(earlier.events.map((e) => [e.kind, e.day])).toEqual([[EVENTS.starterBuy, '2027-01-05'], [EVENTS.lastSale, '2027-01-06']]);
    expect(earlier.patterns.map((p) => p.why)).toEqual([NO_ADD.afterTheEnd]);
  });
  it('the earliest wins: a stop after the "Follow until" day changes nothing, one on that day comes first', () => {
    const until = { ...LONG, until: { day: '2027-01-15', from: 'wrong_if_date' } };
    const after15 = daysOf({ plan: planOf({ atFollow: until, ended: { at: iso('2027-01-16', 10), by: 'player' } }), asOfMs: et('2027-01-25', 9) });
    expect([after15.cut.by, after15.last.day]).toEqual([ENDS.until, '2027-01-19']);
    const on15 = daysOf({ plan: planOf({ atFollow: until, ended: { at: iso('2027-01-15', 23), by: 'player' } }), asOfMs: et('2027-01-25', 9) });
    expect([on15.cut.by, on15.last.day]).toEqual([ENDS.player, '2027-01-19']);
    const before = daysOf({ plan: planOf({ atFollow: until, ended: { at: iso('2027-01-13', 10), by: 'player' } }), asOfMs: et('2027-01-25', 9) });
    expect([before.cut.by, before.last.day]).toEqual([ENDS.player, '2027-01-14']);
  });
  it('before the "Follow until" day has ended nothing has cut the plan off; the day after, it has', () => {
    const plan = planOf();
    expect(daysOf({ plan, asOfMs: et('2027-01-15', 23, 59) }).cut).toBe(null);
    expect(daysOf({ plan, asOfMs: et('2027-01-16', 0, 1) }).cut).toEqual({ by: ENDS.until, at: null, atMs: null, day: '2027-01-15', closeDay: null });
  });
  it('ended before the first open: no line, no result, whatever prices are handed', () => {
    const byPlayer = trackedOf({ ...B, plan: stopped(iso('2027-01-04', 15)) });
    expect(byPlayer.state).toEqual({ id: STATES.endedBeforeAnyOpen, by: ENDS.player });
    expect([byPlayer.lines, byPlayer.events, byPlayer.split, byPlayer.exposure]).toEqual([null, [], null, null]);
    // followed on a Friday evening with that Friday as its last day: Monday's open is both the first and the last
    const byDay = trackedOf({ ...B, plan: planOf({ followedAt: iso('2027-01-08', 17), atFollow: { ...LONG, until: { day: '2027-01-08', from: 'wrong_if_date' } } }) });
    expect(byDay.state).toEqual({ id: STATES.endedBeforeAnyOpen, by: ENDS.until });
    expect(byDay.lines).toBe(null);
    // its days name what ended it once something has cut it off. On that Friday evening itself nothing has yet (a stop
    // by the player may still come first), so they name no end beside the state
    expect(byDay.days.end).toEqual({ by: ENDS.until, at: null, day: '2027-01-08', closeDay: null });
    expect(byPlayer.days.end).toEqual({ by: ENDS.player, at: iso('2027-01-04', 15), day: null, closeDay: null });
    const sameEvening = trackedOf({ ...B, plan: planOf({ followedAt: iso('2027-01-08', 17), atFollow: { ...LONG, until: { day: '2027-01-08', from: 'wrong_if_date' } } }), asOfMs: et('2027-01-08', 18), through: '2027-01-08' });
    expect([sameEvening.state, sameEvening.days.end, sameEvening.days.until.day]).toEqual([{ id: STATES.endedBeforeAnyOpen, by: ENDS.until }, null, '2027-01-08']);
  });
  it('the end of the "Follow until" day cuts off new entries before that day has ended too: a case whose entry falls after it never waits for a check', () => {
    // the "Follow until" day is Saturday 16 Jan. Friday's pattern is stored on Saturday morning; its entry would be
    // Tuesday the 19th, which is the plan's last open
    const saturday = planOf({ atFollow: { ...LONG, until: { day: '2027-01-16', from: 'three_months_from_follow' } } });
    const lateCase = waiting('2027-01-15');
    const world = { ...A, plan: saturday, cases: [lateCase], nights: finishedNight('2027-01-15', 6, 40), through: '2027-01-15', casesNight: '2027-01-15' };
    const thatMorning = trackedOf({ ...world, asOfMs: et('2027-01-16', 10) });
    expect([thatMorning.days.end, thatMorning.days.lastOpen, lateCase.entrySession]).toEqual([null, '2027-01-19', '2027-01-19']);
    expect([thatMorning.state.id, thatMorning.patterns.map((p) => [p.signalDay, p.why])]).toEqual([STATES.starterOnly, [['2027-01-15', NO_ADD.afterTheEnd]]]);
    // the day after, the same reason: it never changes with the hour of the read
    const sunday = trackedOf({ ...world, asOfMs: et('2027-01-17', 10) });
    expect([sunday.state.id, sunday.patterns.map((p) => p.why)]).toEqual([STATES.waitingLastOpen, [NO_ADD.afterTheEnd]]);
    // an entry on the "Follow until" day itself still waits for its check
    const onTheDay = trackedOf({ ...A, cases: [waiting('2027-01-14')], nights: finishedNight('2027-01-14'), through: '2027-01-14', casesNight: '2027-01-14', asOfMs: et('2027-01-14', 23) });
    expect([onTheDay.state.id, onTheDay.patterns.map((p) => p.why)]).toEqual([STATES.entryCheckPending, [NO_ADD.pending]]);
  });
  it('what a case does after the end is ignored, its entry check too: a pattern whose entry is after the end says so whatever that check said later', () => {
    // stopped on 5 Jan after the close; the pattern of 5 Jan would enter at 6 Jan's open, which is the plan's last open
    const plan = stopped(iso('2027-01-05', 17));
    const whys = (kase, day) => trackedOf({ ...seen({ ...B, plan, cases: [kase] }, day) }).patterns.map((p) => [p.why, p.failed, p.caseWhy]);
    const theEnd = [[NO_ADD.afterTheEnd, null, null]];
    // the morning of the last open, the check not in; then, a day later, a check that failed, one not judged, one that passed
    expect(whys(waiting('2027-01-05'), '2027-01-05')).toEqual(theEnd);
    expect(whys(failedFill('2027-01-05', ['at_or_below_stop']), '2027-01-06')).toEqual(theEnd);
    expect(whys(notJudged('2027-01-05', 'no_price'), '2027-01-06')).toEqual(theEnd);
    expect(whys(kaseOf('2027-01-05'), '2027-01-06')).toEqual(theEnd);
    // what the scan decided on the pattern's own night, before the end, is still the reason
    expect(whys(neverFollowed('2027-01-05', 'close_check'), '2027-01-06')).toEqual([[NO_ADD.neverFollowed, null, 'close_check']]);
    // and a check that failed at an open before the end is the check's
    const later = stopped(iso('2027-01-06', 11));
    expect(trackedOf(seen({ ...B, plan: later, cases: [failedFill('2027-01-05', ['at_or_below_stop'])] }, '2027-01-07')).patterns.map((p) => [p.why, p.failed])).toEqual([[NO_ADD.entryCheckNotPassed, ['at_or_below_stop']]]);
  });
});

describe('the two other lines: all 100 in the same stock, and all 100 in the fund kept at the follow', () => {
  it('the three lines start at the same open and end at the same open', () => {
    const out = trackedOf(A);
    expect(out.events[0].day).toBe(out.days.firstOpen);
    expect(out.events.at(-1).day).toBe(out.days.lastOpen);
    expect([out.lines.plan.asOf, out.lines.stock.asOf, out.lines.fund.asOf]).toEqual(['2027-01-19', '2027-01-19', '2027-01-19']);
    // the stock's whole line is the first open's price to the last open's; a close in between moves only the fall
    near(out.lines.stock.result, 100 * (90 / 100) - 100);
    near(out.lines.fund.result, 100 * (204 / 200) - 100);
  });
  it('the fund is the one the plan kept, by name; a plan that kept none has no fund line, and its stock lines are whole', () => {
    const none = trackedOf({ ...A, plan: planOf({ atFollow: { ...A.plan.atFollow, sectorFund: null } }) });
    expect(none.lines.fund).toEqual({ symbol: null, listVersion: null, result: null, final: false, asOf: null, deepestFall: null, why: LINE_WHY.fundNotKept, on: null, detail: null });
    near(none.lines.plan.result, -5.5);
    near(none.lines.stock.result, -10);
  });
  it('the plan\'s result is a quarter of the stock\'s plus what the added shares did, on every day of the example', () => {
    for (const day of Object.keys(STOCK_A)) {
      const out = trackedOf(seen(A, day));
      if (out.lines === null) continue;
      near(out.split.starter, 0.25 * out.lines.stock.result);
      near(out.lines.plan.result, 0.25 * out.lines.stock.result + out.split.added);
      expect(out.lines.plan.asOf).toBe(out.lines.stock.asOf);
    }
  });
  it('cash is never under zero, and no addition puts in more than is there', () => {
    const first = kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') });
    const later = kaseOf('2027-01-22');
    const world = { ...B, cases: [first, { ...later, ending: tenEnding(later) }], nights: { ...finishedNight('2027-01-05'), ...finishedNight('2027-01-22') }, prices: { stock: pricesOf('2027-01-05', '2027-02-12', 41.37, { '2027-01-06': [43.1, 42.9], '2027-01-11': [40.2, 40.9], '2027-01-25': [42.5, 43.3] }), fund: FUND_B } };
    const out = trackedOf(seen(world, '2027-02-12'));
    let cash = 100;
    const puts = [];
    for (const e of out.events) {
      if (e.kind === EVENTS.starterBuy || e.kind === EVENTS.additionBuy) {
        expect(e.amount).toBeLessThanOrEqual(cash + 1e-12);
        cash -= e.amount;
        if (e.kind === EVENTS.additionBuy) puts.push(e.amount);
      } else if (e.kind === EVENTS.additionSale || e.kind === EVENTS.lastSale) cash += e.amount;
      expect(cash).toBeGreaterThanOrEqual(-1e-12);
    }
    expect(out.events.filter((e) => e.kind === EVENTS.additionSale)).toHaveLength(2);
    // the second put is what the first sale brought back
    near(puts[1], (75 / 43.1) * 40.2);
    expect(puts[1]).toBeLessThan(75);
  });
});

describe('the deepest fall: from the running peak, on each close and at the last sale', () => {
  const lineOf = (closes, lastOpen = null) => {
    const days = DAYS.slice(1, 1 + closes.length + (lastOpen === null ? 0 : 1));
    const stock = Object.fromEntries(days.map((d, i) => [d, i < closes.length ? { open: i === 0 ? 50 : closes[i - 1], close: closes[i] } : { open: lastOpen, close: lastOpen }]));
    const untilDay = lastOpen === null ? '2027-03-31' : days[closes.length - 1];
    const plan = planOf({ atFollow: { family: null, sectorFund: null, until: { day: untilDay, from: 'wrong_if_date' } } });
    return trackedOf({ plan, asOfMs: et(after(days.at(-1)), 9), through: days.at(-1), prices: { stock, fund: null }, breaks: { stock: {}, fund: null } }).lines.stock;
  };
  it('a line that only rises never fell: 0', () => {
    expect(lineOf([50, 51.3, 52.7]).deepestFall).toBe(0);
  });
  it('a line that falls from its first price falls from the 100 itself', () => {
    near(lineOf([50, 47.5, 48]).deepestFall, 5);
  });
  it('the peak starts at the 100 itself: a line under it from its very first close has fallen that far, though it never stood higher', () => {
    // bought at 50, and the first close is 47.5: 95 of the 100
    near(lineOf([47.5, 48]).deepestFall, 5);
    near(lineOf([47.5, 46]).deepestFall, 8);
    // the plan's own line: a quarter in, so a quarter of that fall
    const stock = { '2027-01-05': { open: 50, close: 47.5 }, '2027-01-06': { open: 47.5, close: 48 } };
    const out = trackedOf({ plan: planOf({ atFollow: { family: null, sectorFund: null, until: null } }), asOfMs: et('2027-01-07', 9), through: '2027-01-06', prices: { stock, fund: null }, breaks: { stock: {}, fund: null } });
    near(out.lines.plan.deepestFall, 1.25);
    near(out.lines.stock.deepestFall, 5);
  });
  it('a line that rises and then falls is measured from the peak it reached, not from the 100', () => {
    // 100 → 110 → 99: a fall of 11 from 110 is 10 percent, though it is only 1 under the 100
    near(lineOf([50, 55, 49.5]).deepestFall, 10);
  });
  it('the last sale is looked at too: an open under every close deepens the fall', () => {
    near(lineOf([50, 49, 49.5], 45).deepestFall, 10);
    near(lineOf([50, 49, 49.5], 49.8).deepestFall, 2);
  });
  it('the plan\'s own line looks at its last sale too', () => {
    // a starter only: half a share at 50. Closes of 50 and 49.5 (99.75 of the 100), then sold at 44: 97
    const stock = { '2027-01-05': { open: 50, close: 50 }, '2027-01-06': { open: 50, close: 49.5 }, '2027-01-07': { open: 44, close: 44 } };
    const plan = planOf({ atFollow: { family: null, sectorFund: null, until: { day: '2027-01-06', from: 'wrong_if_date' } } });
    const out = trackedOf({ plan, asOfMs: et('2027-01-08', 9), through: '2027-01-07', prices: { stock, fund: null }, breaks: { stock: {}, fund: null } });
    expect([out.lines.plan.final, out.state.id]).toEqual([true, STATES.endedOnFollowUntil]);
    near(out.lines.plan.result, -3);
    near(out.lines.plan.deepestFall, 3);
    near(out.lines.stock.deepestFall, 12);
    // before that sale the deepest fall was the close's
    const before = trackedOf({ plan, asOfMs: et('2027-01-07', 9), through: '2027-01-06', prices: { stock, fund: null }, breaks: { stock: {}, fund: null } });
    near(before.lines.plan.deepestFall, 0.25);
  });
});

describe('a break leaves the line it touches without a result, with the reason and the day', () => {
  it.each([LINE_WHY.split, LINE_WHY.splitUnverified, LINE_WHY.splitsUnknown, LINE_WHY.notTrusted])('the stock\'s: %s takes the plan\'s line and the stock\'s, and leaves the fund\'s', (why) => {
    const out = trackedOf({ ...A, breaks: { stock: { '2027-01-07': why }, fund: {} } });
    expect(out.lines.plan).toEqual({ result: null, final: false, asOf: null, deepestFall: null, why, on: '2027-01-07', detail: null });
    expect(out.lines.stock).toEqual({ result: null, final: false, asOf: null, deepestFall: null, why, on: '2027-01-07', detail: null });
    near(out.lines.fund.result, 2);
  });
  it('a gap in the fund alone leaves the stock\'s two lines whole', () => {
    const out = trackedOf({ ...A, breaks: { stock: {}, fund: { '2027-01-12': LINE_WHY.split } } });
    expect([out.lines.fund.result, out.lines.fund.why, out.lines.fund.on, out.lines.fund.symbol]).toEqual([null, LINE_WHY.split, '2027-01-12', 'XLK']);
    near(out.lines.plan.result, -5.5);
    near(out.lines.stock.result, -10);
    const { '2027-01-12': _gone, ...gap } = FUND_A;
    const missing = trackedOf({ ...A, prices: { stock: STOCK_A, fund: gap } });
    expect([missing.lines.fund.why, missing.lines.fund.on]).toEqual([LINE_WHY.noPrice, '2027-01-12']);
    near(missing.lines.stock.result, -10);
  });
  it('a price that is not there: a close, the first open or the last open', () => {
    const without = (day, key) => ({ ...STOCK_A, [day]: { ...STOCK_A[day], [key]: null } });
    for (const [day, key] of [['2027-01-07', 'close'], ['2027-01-05', 'open'], ['2027-01-19', 'open']]) {
      const out = trackedOf({ ...A, prices: { stock: without(day, key), fund: FUND_A } });
      expect([out.lines.stock.result, out.lines.stock.why, out.lines.stock.on], `${day} ${key}`).toEqual([null, LINE_WHY.noPrice, day]);
      expect([out.lines.plan.result, out.lines.plan.why, out.lines.plan.on], `${day} ${key}`).toEqual([null, LINE_WHY.noPrice, day]);
    }
    // the last day's close is not needed: everything was sold at its open
    near(trackedOf({ ...A, prices: { stock: without('2027-01-19', 'close'), fund: FUND_A } }).lines.plan.result, -5.5);
    // an open in the middle is needed by the plan only where it trades: 11 Jan is the addition's sale
    const sale = trackedOf({ ...A, prices: { stock: without('2027-01-11', 'open'), fund: FUND_A } });
    expect([sale.lines.plan.why, sale.lines.plan.on]).toEqual([LINE_WHY.noPrice, '2027-01-11']);
    near(sale.lines.stock.result, -10);
  });
  it('a break after the common sale changes nothing', () => {
    const out = trackedOf({ ...A, through: '2027-01-21', asOfMs: et('2027-01-22', 9), breaks: { stock: { '2027-01-20': LINE_WHY.split }, fund: { '2027-01-20': LINE_WHY.split } } });
    near(out.lines.plan.result, -5.5);
    near(out.lines.stock.result, -10);
    near(out.lines.fund.result, 2);
    expect(out.asOf).toBe('2027-01-19');
    // and the plan has ended: prices handed past its last open are cut back to it, never waited for
    expect(out.state).toEqual({ id: STATES.endedOnFollowUntil, day: '2027-01-15', lastOpen: '2027-01-19' });
  });
});

describe('late data is a state and never a result', () => {
  it('before the first open, and while its price is not in: waiting for the first open, and no line', () => {
    const early = trackedOf({ ...A, asOfMs: et('2027-01-04', 12), through: '2026-12-31' });
    expect(early.state).toEqual({ id: STATES.waitingFirstOpen, firstOpen: '2027-01-05', opened: false });
    expect([early.lines, early.events, early.asOf]).toEqual([null, [], null]);
    const opened = trackedOf({ ...A, asOfMs: et('2027-01-05', 10), through: '2027-01-04' });
    expect(opened.state).toEqual({ id: STATES.waitingFirstOpen, firstOpen: '2027-01-05', opened: true });
    expect(trackedOf({ ...A, asOfMs: et('2027-01-05', 10), through: null }).state.id).toBe(STATES.waitingFirstOpen);
  });
  it('a fill check that is not in yet is the pending state; the plan\'s line says nothing from the entry on, and the two whole lines stand', () => {
    // the morning of the entry: the case was found last night
    const found = trackedOf(seen(B, '2027-01-05'));
    expect(found.state).toEqual({ id: STATES.entryCheckPending, signalDay: '2027-01-05', entryDay: '2027-01-06', caseId: B.cases[0].id });
    expect(found.patterns.map((p) => p.why)).toEqual([NO_ADD.pending]);
    near(found.lines.plan.result, 0);
    // the entry's prices are in but its check is not: whether the plan added is not known
    const pending = trackedOf({ ...seen(B, '2027-01-06'), cases: [waiting('2027-01-05')] });
    expect(pending.state.id).toBe(STATES.entryCheckPending);
    expect(pending.lines.plan).toEqual({ result: null, final: false, asOf: null, deepestFall: null, why: LINE_WHY.entryCheckPending, on: '2027-01-06', detail: null });
    expect([pending.lines.stock.why, pending.lines.fund.why]).toEqual([null, null]);
    expect([pending.split, pending.exposure]).toEqual([null, null]);
  });
  it('the cases are seen through their own night: a night behind the prices, the plan\'s line stands a day behind and says so', () => {
    const out = trackedOf({ ...seen(B, '2027-01-12'), casesNight: '2027-01-08', cases: [kaseOf('2027-01-05')] });
    expect([out.lines.plan.asOf, out.lines.stock.asOf, out.asOf]).toEqual(['2027-01-08', '2027-01-12', '2027-01-08']);
    // with no finished night at all the plan's line has no result, and the two whole lines stand
    const none = trackedOf({ ...seen(B, '2027-01-12'), casesNight: null, cases: null });
    expect([none.lines.plan.result, none.lines.plan.why]).toEqual([null, LINE_WHY.casesNotIn]);
    expect(none.lines.stock.why).toBe(null);
  });
  it('a last price that is not in yet is "waiting for the last open": the lines stand at the last close, none final', () => {
    const out = trackedOf(seen(A, '2027-01-15'));
    expect(out.state).toEqual({ id: STATES.waitingLastOpen, by: ENDS.until, lastOpen: '2027-01-19', opened: false });
    expect([out.lines.plan.final, out.lines.stock.final, out.lines.fund.final]).toEqual([false, false, false]);
    near(out.lines.plan.result, 72 + 0.25 * 91 - 100);
    expect(out.events.map((e) => e.kind)).not.toContain(EVENTS.lastSale);
    const atNoon = trackedOf({ ...seen(A, '2027-01-15'), asOfMs: et('2027-01-19', 12) });
    expect(atNoon.state.opened).toBe(true);
  });
  it('the last sale needs the cases only through the day before it', () => {
    const out = trackedOf({ ...A, casesNight: '2027-01-15' });
    expect([out.lines.plan.final, out.lines.plan.asOf]).toEqual([true, '2027-01-19']);
    near(out.lines.plan.result, -5.5);
    // a night further behind, it is not final yet
    const behind = trackedOf({ ...A, casesNight: '2027-01-14' });
    expect([behind.lines.plan.final, behind.lines.plan.asOf, behind.lines.stock.final]).toEqual([false, '2027-01-14', true]);
  });
  it('the last price in and the plan\'s own cases late: the plan is not called ended until its own line has reached the last open', () => {
    // THE CONTROL: everything in, it has ended on its "Follow until" day
    expect(trackedOf(A).state).toEqual({ id: STATES.endedOnFollowUntil, day: '2027-01-15', lastOpen: '2027-01-19' });
    // the cases a night behind: the two whole lines are final, the plan's own is not, and the state says waiting
    const behind = trackedOf({ ...A, casesNight: '2027-01-14' });
    expect(behind.state).toEqual({ id: STATES.waitingLastOpen, by: ENDS.until, lastOpen: '2027-01-19', opened: true });
    expect([behind.lines.plan.final, behind.lines.stock.final, behind.lines.fund.final]).toEqual([false, true, true]);
    expect(behind.events.map((e) => e.kind)).not.toContain(EVENTS.lastSale);
    // no finished night of the family at all: the same state, and the plan's line says why it has no result
    const none = trackedOf({ ...A, casesNight: null, cases: null });
    expect([none.state.id, none.lines.plan.why, none.lines.stock.final]).toEqual([STATES.waitingLastOpen, LINE_WHY.casesNotIn, true]);
    // a stop by the player, the same way
    const stopped = { ...A, plan: planOf({ ended: { at: iso('2027-01-12', 11), by: 'player' } }), asOfMs: et('2027-01-14', 9), through: '2027-01-13' };
    expect(trackedOf({ ...stopped, casesNight: '2027-01-13' }).state.id).toBe(STATES.endedByPlayer);
    expect(trackedOf({ ...stopped, casesNight: '2027-01-11' }).state).toEqual({ id: STATES.waitingLastOpen, by: ENDS.player, lastOpen: '2027-01-13', opened: true });
  });
  it('the last price in and an entry check still out: the pending state, never "ended" with a result nobody can know', () => {
    // a second case found on 13 Jan, its entry on 14 Jan, the check not in; the "Follow until" day is 15 Jan
    const second = waiting('2027-01-13');
    const out = trackedOf({ ...A, cases: [CASE_A, second], nights: { ...finishedNight('2027-01-05'), ...finishedNight('2027-01-13') } });
    expect(out.state).toEqual({ id: STATES.entryCheckPending, signalDay: '2027-01-13', entryDay: '2027-01-14', caseId: second.id });
    expect([out.lines.plan.result, out.lines.plan.why, out.lines.plan.on]).toEqual([null, LINE_WHY.entryCheckPending, '2027-01-14']);
    expect([out.lines.stock.final, out.lines.fund.final]).toEqual([true, true]);
  });
  it('a gap is not late data: an ended plan whose line met a break is ended, with the reason on its line', () => {
    const out = trackedOf({ ...A, breaks: { stock: { '2027-01-13': LINE_WHY.split }, fund: {} } });
    expect(out.state.id).toBe(STATES.endedOnFollowUntil);
    expect([out.lines.plan.result, out.lines.plan.why, out.lines.plan.on]).toEqual([null, LINE_WHY.split, '2027-01-13']);
  });
});

describe('late data: a held addition whose own sale day has come and whose stored ending has not', () => {
  // found 5 Jan, entered 6 Jan at 43.1, due 21 Jan, its sale scheduled for the open of 22 Jan; the stored case has no ending
  const held = kaseOf('2027-01-05');
  const open = { ...B, cases: [held] };
  const kinds = (out) => out.events.map((e) => e.kind);
  it('through its due day the sale is still ahead: a full position with its scheduled sale day, and a result', () => {
    const out = trackedOf(seen(open, '2027-01-21'));
    expect(out.state).toEqual({ id: STATES.fullPosition, since: '2027-01-06', scheduledSale: '2027-01-22', caseId: held.id });
    expect(out.events.at(-1)).toEqual({ kind: EVENTS.scheduledSale, day: '2027-01-22', caseId: held.id, ruleVersion: held.scan });
    near(out.lines.plan.result, 75 * (41.37 / 43.1 - 1));
    expect(out.lines.plan.asOf).toBe('2027-01-21');
  });
  it('on its sale day, with the cases of that night in and no ending: no result from that day, and no sale day "ahead" that has come', () => {
    const out = trackedOf(seen(open, '2027-01-22'));
    expect(out.lines.plan).toEqual({ result: null, final: false, asOf: null, deepestFall: null, why: LINE_WHY.additionEndingNotIn, on: '2027-01-22', detail: null });
    expect([out.lines.stock.why, out.lines.fund.why]).toEqual([null, null]);
    // the state is the last one the line knew, without a sale day: 22 Jan is not ahead any more
    expect(out.state).toEqual({ id: STATES.fullPosition, since: '2027-01-06', scheduledSale: null, caseId: held.id });
    expect(kinds(out)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy]);
    expect([out.split, out.exposure]).toEqual([null, null]);
    // days later it is the same: nothing is sold on the schedule alone, and nothing is counted here
    const later = trackedOf(seen(open, '2027-01-26'));
    expect([later.lines.plan.why, later.lines.plan.on, later.state.scheduledSale, kinds(later)]).toEqual([LINE_WHY.additionEndingNotIn, '2027-01-22', null, [EVENTS.starterBuy, EVENTS.additionBuy]]);
  });
  it('when the ending comes the line goes on: sold at the stored sale day\'s open, back after ten sessions', () => {
    const out = trackedOf(seen({ ...B, cases: [{ ...held, ending: tenEnding(held) }] }, '2027-01-22'));
    expect(out.state).toEqual({ id: STATES.backAfterTen, day: '2027-01-22', closeDay: '2027-01-21', caseId: held.id });
    near(out.lines.plan.result, 75 * 44.4 / 43.1 + 25 * 44.8 / 41.37 - 100);
  });
  it('"ahead" is ahead of what the plan\'s own line has seen: with the cases a night behind the prices, the sale of 22 Jan is still ahead', () => {
    const out = trackedOf({ ...seen(open, '2027-01-21'), through: '2027-01-26', asOfMs: et('2027-01-27', 9) });
    expect([out.lines.plan.asOf, out.lines.stock.asOf]).toEqual(['2027-01-21', '2027-01-26']);
    expect(out.state.scheduledSale).toBe('2027-01-22');
    expect(out.events.at(-1).kind).toBe(EVENTS.scheduledSale);
  });
  it('a later case that would have added is listed: the plan\'s line had stopped. With the ending stored it puts in what came back', () => {
    const second = kaseOf('2027-01-25');
    const nights = { ...finishedNight('2027-01-05'), ...finishedNight('2027-01-25') };
    const out = trackedOf(seen({ ...B, cases: [held, second], nights }, '2027-01-26'));
    expect(out.patterns).toEqual([{ caseId: second.id, signalDay: '2027-01-25', entryDay: '2027-01-26', why: NO_ADD.lineStopped, failed: null, caseWhy: null, coveredBy: null }]);
    expect(kinds(out)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy]);
    const whole = trackedOf(seen({ ...B, cases: [{ ...held, ending: tenEnding(held) }, second], nights }, '2027-01-26'));
    expect(whole.patterns).toEqual([]);
    expect(kinds(whole)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.additionSale, EVENTS.additionBuy, EVENTS.scheduledSale]);
    near(whole.events[3].amount, 75 * 44.4 / 43.1);
  });
  it('an ended plan is not called ended on it: it waits, and with the ending stored it ends with its number', () => {
    const plan = planOf({ atFollow: { ...LONG, until: { day: '2027-01-29', from: 'wrong_if_date' } } });
    const out = trackedOf(seen({ ...open, plan }, '2027-02-01'));
    expect(out.state).toEqual({ id: STATES.waitingLastOpen, by: ENDS.until, lastOpen: '2027-02-01', opened: true });
    expect([out.lines.plan.result, out.lines.plan.final, out.lines.plan.why]).toEqual([null, false, LINE_WHY.additionEndingNotIn]);
    // the two whole lines are not the plan's: they have reached the last open
    expect([out.lines.stock.final, out.lines.fund.final]).toEqual([true, true]);
    const whole = trackedOf(seen({ ...B, plan, cases: [{ ...held, ending: tenEnding(held) }] }, '2027-02-01'));
    expect(whole.state.id).toBe(STATES.endedOnFollowUntil);
    expect(whole.lines.plan.final).toBe(true);
    near(whole.lines.plan.result, 75 * (44.4 / 43.1 - 1));
  });
  it('a last open that is the scheduled sale day itself: with the cases through the day before, everything is sold there once; with that night in and no ending, it waits', () => {
    const plan = planOf({ atFollow: { ...LONG, until: { day: '2027-01-21', from: 'wrong_if_date' } } });
    const dayBefore = trackedOf({ ...seen({ ...open, plan }, '2027-01-21'), through: '2027-01-22', asOfMs: et('2027-01-25', 9) });
    expect(dayBefore.state.id).toBe(STATES.endedOnFollowUntil);
    expect(kinds(dayBefore)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.lastSale]);
    near(dayBefore.lines.plan.result, (25 / 41.37 + 75 / 43.1) * 44.4 - 100);
    const thatNight = trackedOf({ ...seen({ ...open, plan }, '2027-01-22'), asOfMs: et('2027-01-25', 9) });
    expect(thatNight.state).toEqual({ id: STATES.waitingLastOpen, by: ENDS.until, lastOpen: '2027-01-22', opened: true });
    expect([thatNight.lines.plan.why, thatNight.lines.plan.on]).toEqual([LINE_WHY.additionEndingNotIn, '2027-01-22']);
  });
});

describe('after the plan\'s line has stopped: the state is the last one it knew, and nothing is dated "ahead" that has come', () => {
  const SPLIT = { stock: { '2027-01-07': LINE_WHY.split }, fund: {} };
  const kinds = (out) => out.events.map((e) => e.kind);
  it('a break while an addition is held: a full position without a sale day once the stored case is over, and no scheduled sale among the events', () => {
    // the stored case was sold on 11 Jan after its stop; the line met a split on 7 Jan and never came to it
    const out = trackedOf({ ...seen(B, '2027-02-09'), breaks: SPLIT });
    expect([out.lines.plan.result, out.lines.plan.why, out.lines.plan.on]).toEqual([null, LINE_WHY.split, '2027-01-07']);
    expect(out.state).toEqual({ id: STATES.fullPosition, since: '2027-01-06', scheduledSale: null, caseId: B.cases[0].id });
    expect(kinds(out)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy]);
    // stopped by the player weeks later: ended, and still no sale dated in the past
    const ended = trackedOf({ ...seen(B, '2027-02-09'), breaks: SPLIT, plan: planOf({ atFollow: LONG, ended: { at: iso('2027-02-03', 11), by: 'player' } }) });
    expect([ended.state.id, ended.state.lastOpen]).toEqual([STATES.endedByPlayer, '2027-02-04']);
    expect(kinds(ended)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy]);
  });
  it('while the stored case has no ending and its sale day is later than the line could be walked to, that sale is still ahead', () => {
    const world = { ...B, cases: [kaseOf('2027-01-05')] };
    const early = trackedOf({ ...seen(world, '2027-01-12'), breaks: SPLIT });
    expect(early.state).toEqual({ id: STATES.fullPosition, since: '2027-01-06', scheduledSale: '2027-01-22', caseId: world.cases[0].id });
    expect(kinds(early)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.scheduledSale]);
    // once that day has come it is not ahead, ending or no ending
    const late = trackedOf({ ...seen(world, '2027-01-22'), breaks: SPLIT });
    expect([late.state.scheduledSale, kinds(late)]).toEqual([null, [EVENTS.starterBuy, EVENTS.additionBuy]]);
    // and a case the scan could not follow has no sale day at all
    const broken = trackedOf(seen({ ...B, cases: [kaseOf('2027-01-05', { ending: brokenEnding('2027-01-08', 'gap') })] }, '2027-01-12'));
    expect([broken.lines.plan.why, broken.state.id, broken.state.scheduledSale, kinds(broken)]).toEqual([LINE_WHY.additionBroken, STATES.fullPosition, null, [EVENTS.starterBuy, EVENTS.additionBuy]]);
  });
  it('a case the scan followed after the line had stopped is listed with that reason; without the break it adds', () => {
    const later = kaseOf('2027-02-05');
    const world = { ...B, cases: [later], nights: finishedNight('2027-02-05') };
    const out = trackedOf({ ...seen(world, '2027-02-09'), breaks: SPLIT });
    expect(out.state.id).toBe(STATES.starterOnly);
    expect(kinds(out)).toEqual([EVENTS.starterBuy]);
    expect(out.patterns).toEqual([{ caseId: later.id, signalDay: '2027-02-05', entryDay: '2027-02-08', why: NO_ADD.lineStopped, failed: null, caseWhy: null, coveredBy: null }]);
    const whole = trackedOf(seen(world, '2027-02-09'));
    expect([kinds(whole), whole.patterns]).toEqual([[EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.scheduledSale], []]);
  });
});

describe('where it stands: every state id is reached', () => {
  const reached = new Set();
  const stateOf = (input) => { const { state } = trackedOf(input); reached.add(state.id); return state; };
  it('the states while the plan runs', () => {
    expect(stateOf({ ...A, asOfMs: et('2027-01-04', 12), through: null }).id).toBe(STATES.waitingFirstOpen);
    expect(stateOf({ ...seen(B, '2027-01-07'), cases: [] }).id).toBe(STATES.starterOnly);
    expect(stateOf({ ...seen(B, '2027-01-07'), plan: planOf({ atFollow: { ...LONG, family: null } }), cases: null, casesNight: null }).id).toBe(STATES.starterOnlyNoFamily);
    expect(stateOf(seen(B, '2027-01-05')).id).toBe(STATES.entryCheckPending);
    expect(stateOf(seen(B, '2027-01-07')).id).toBe(STATES.fullPosition);
    expect(stateOf(seen(B, '2027-01-12')).id).toBe(STATES.backAfterStop);
    const ten = kaseOf('2027-01-05');
    expect(stateOf(seen({ ...B, cases: [{ ...ten, ending: tenEnding(ten) }] }, '2027-01-25')).id).toBe(STATES.backAfterTen);
  });
  it('an entry check that did not pass is the state until something newer happens', () => {
    const failed = failedFill('2027-01-05', ['at_or_below_stop']);
    expect(stateOf({ ...seen(B, '2027-01-07'), cases: [failed] })).toEqual({ id: STATES.entryCheckNotPassed, day: '2027-01-06', failed: ['at_or_below_stop'], caseId: failed.id });
    // a later addition's sale is newer
    const later = kaseOf('2027-01-06', { ending: stopEnding('2027-01-08') });
    const world = { ...B, cases: [failed, later], nights: finishedNight('2027-01-06') };
    expect(stateOf(seen(world, '2027-01-12')).id).toBe(STATES.backAfterStop);
    // and a failed check after a sale is newer than the sale
    const first = kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') });
    const failedLater = failedFill('2027-01-22', ['under_1_to_1']);
    expect(stateOf(seen({ ...B, cases: [first, failedLater] }, '2027-01-26'))).toEqual({ id: STATES.entryCheckNotPassed, day: '2027-01-25', failed: ['under_1_to_1'], caseId: failedLater.id });
  });
  it('not adding while strained, with the time the strain began', () => {
    const health = [{ at: iso('2027-01-05', 16), state: 'holding' }, { at: iso('2027-01-06', 16), state: 'strained' }, { at: iso('2027-01-07', 16), state: 'strained' }];
    expect(stateOf({ ...seen(B, '2027-01-07'), cases: [], health })).toEqual({ id: STATES.notAddingWhileStrained, since: iso('2027-01-06', 16) });
    // an addition already held is still a full position: it keeps its stop and its ten sessions
    expect(stateOf({ ...seen(B, '2027-01-07'), health }).id).toBe(STATES.fullPosition);
    // a plan with no pattern family never adds, strained or not: it says that, which is the whole of why
    expect(stateOf({ ...seen(B, '2027-01-07'), plan: planOf({ atFollow: { ...LONG, family: null } }), cases: null, casesNight: null, health }).id).toBe(STATES.starterOnlyNoFamily);
  });
  it('the states once something has cut the plan off', () => {
    expect(stateOf(seen(A, '2027-01-15')).id).toBe(STATES.waitingLastOpen);
    expect(stateOf(A).id).toBe(STATES.endedOnFollowUntil);
    expect(stateOf({ ...seen(B, '2027-01-08'), plan: planOf({ atFollow: LONG, ended: { at: iso('2027-01-07', 11), by: 'player' } }) }).id).toBe(STATES.endedByPlayer);
    expect(stateOf({ ...seen(B, '2027-01-08'), plan: planOf({ atFollow: LONG, ended: { at: iso('2027-01-08', 6), by: 'code', day: '2027-01-07' } }) }).id).toBe(STATES.endedByCode);
    expect(stateOf({ ...B, plan: planOf({ atFollow: LONG, ended: { at: iso('2027-01-04', 15), by: 'player' } }) }).id).toBe(STATES.endedBeforeAnyOpen);
    // stopped, and the first open's price is not in either: it waits for the last open
    expect(stateOf({ ...B, plan: planOf({ atFollow: LONG, ended: { at: iso('2027-01-05', 11), by: 'player' } }), asOfMs: et('2027-01-05', 12), through: '2027-01-04' })).toEqual({ id: STATES.waitingLastOpen, by: ENDS.player, lastOpen: '2027-01-06', opened: false });
  });
  it('not tracked: a plan that keeps no facts from its follow, whenever it was followed', () => {
    for (const followedAt of [iso('2026-06-01', 10), iso('2027-01-04', 10)]) {
      const { atFollow: _none, ...plan } = planOf({ followedAt });
      const out = trackedOf({ ...A, plan });
      reached.add(out.state.id);
      expect(out).toEqual({ version: TRACKING_VERSION, archetype: 'momentum_chaser', family: null, costs: 'before_costs', state: { id: STATES.notTracked, why: NOT_TRACKED_WHY.noFollowFacts } });
    }
    expect(trackedOf({ ...A, plan: planOf({ atFollow: null }) }).state).toEqual({ id: STATES.notTracked, why: NOT_TRACKED_WHY.noFollowFacts });
    expect(trackedOf({ ...A, plan: planOf({ followedAt: 'soon' }) }).state.why).toBe(NOT_TRACKED_WHY.noFollowMoment);
    expect(trackedOf({ ...A, plan: planOf({ symbol: '' }) }).state.why).toBe(NOT_TRACKED_WHY.noStock);
    // the calendar of record ends with 2027: a follow whose first open it does not hold is not guessed
    expect(trackedOf({ ...A, plan: planOf({ followedAt: '2027-12-31T22:00:00.000Z' }), asOfMs: Date.parse('2028-01-03T15:00:00.000Z') }).state.why).toBe(NOT_TRACKED_WHY.calendarMissing);
  });
  it('every id of the list was reached by a row above', () => {
    expect([...reached].sort()).toEqual(Object.values(STATES).sort());
    expect(Object.values(STATES)).toHaveLength(15);
  });
});

describe('the nights the reader asks for: only the cases that reach the night\'s rule', () => {
  it('a case that counts and was followed, or waits for its check, found since the follow; no other', () => {
    // followed on Wednesday 6 Jan at ten
    const plan = planOf({ followedAt: iso('2027-01-06', 10), atFollow: LONG });
    const cases = [
      kaseOf('2027-01-04'), // found before the follow's day
      kaseOf('2027-01-06'),
      waiting('2027-01-08'),
      failedFill('2027-01-11', ['at_or_below_stop']),
      covered('2027-01-12', 'x'),
      neverFollowed('2027-01-13', 'close_check'),
    ];
    expect(nightsAskedOf({ plan, asOfMs: et('2027-01-20', 9), cases })).toEqual(['2027-01-06', '2027-01-08']);
    expect(nightsAskedOf({ plan: planOf({ atFollow: undefined }), asOfMs: et('2027-01-20', 9), cases })).toEqual([]);
    // a case whose entry comes after the end is not asked about, nor one found after it
    const stopped = planOf({ followedAt: iso('2027-01-06', 10), atFollow: LONG, ended: { at: iso('2027-01-06', 20), by: 'player' } });
    expect(nightsAskedOf({ plan: stopped, asOfMs: et('2027-01-20', 9), cases })).toEqual([]);
  });
});

// ── THE ROWS A READER'S MUTATIONS ASKED FOR (the review of 2 Jan 2027). Each fails for the fault its title names. ──

describe('the ids on the wire, as they are written: a screen and a stored answer read the strings, not the names', () => {
  it('the fifteen states, why a pattern added nothing, the events, the sale reasons, the ends, why a line has no result, why a plan is not tracked', () => {
    expect(STATES).toEqual({
      waitingFirstOpen: 'waiting_first_open', starterOnly: 'starter_only', starterOnlyNoFamily: 'starter_only_no_family',
      entryCheckPending: 'entry_check_pending', entryCheckNotPassed: 'entry_check_not_passed', fullPosition: 'full_position',
      backAfterStop: 'back_to_starter_after_stop', backAfterTen: 'back_after_ten_sessions', waitingLastOpen: 'waiting_last_open',
      endedByPlayer: 'ended_by_player', endedByCode: 'ended_by_code', endedOnFollowUntil: 'ended_on_follow_until',
      endedBeforeAnyOpen: 'ended_before_any_open', notTracked: 'not_tracked', notAddingWhileStrained: 'not_adding_while_strained',
    });
    expect(NO_ADD).toEqual({
      entryCheckNotPassed: 'entry_check_not_passed', neverFollowed: 'never_followed', covered: 'covered_by_earlier_case', notJudged: 'entry_not_judged',
      nightLate: 'night_finished_late', strained: 'plan_strained', afterTheEnd: 'after_the_end', held: 'addition_held', pending: 'entry_check_pending',
      lineStopped: 'plan_line_stopped',
    });
    expect(EVENTS).toEqual({ starterBuy: 'starter_buy', additionBuy: 'addition_buy', additionSale: 'addition_sale', scheduledSale: 'scheduled_sale', lastSale: 'last_sale' });
    expect(SALE_REASONS).toEqual({ stop: 'pattern_stop', tenSessions: 'ten_sessions' });
    expect(ENDS).toEqual({ player: 'player', code: 'code', until: 'follow_until' });
    expect(LINE_WHY).toEqual({
      noPrice: 'no_price', notTrusted: 'not_trusted', split: 'split', splitUnverified: 'split_unverified', splitsUnknown: 'splits_unknown', fundNotKept: 'no_fund_kept',
      casesNotIn: 'cases_not_in', entryCheckPending: 'entry_check_pending', additionBroken: 'addition_broken', additionEndingNotIn: 'addition_ending_not_in',
    });
    expect(NOT_TRACKED_WHY).toEqual({ noFollowFacts: 'no_follow_facts', noFollowMoment: 'no_follow_moment', noStock: 'no_stock', calendarMissing: 'calendar_missing' });
    expect(TRACKING_VERSION).toBe('plan-tracking/1');
  });
});

describe('the last open\'s own day is inside the exposure: the shares are held into that open', () => {
  it('a split on the last open\'s day: the stock\'s line and the plan\'s have no result and no last sale, and the fund\'s stands', () => {
    const out = trackedOf({ ...A, breaks: { stock: { '2027-01-19': LINE_WHY.split }, fund: {} } });
    const none = { result: null, final: false, asOf: null, deepestFall: null, why: LINE_WHY.split, on: '2027-01-19', detail: null };
    expect([out.lines.stock, out.lines.plan]).toEqual([none, none]);
    near(out.lines.fund.result, 2);
    expect(out.events.map((e) => e.kind)).not.toContain(EVENTS.lastSale);
  });
  it('the same on the fund alone leaves the stock\'s pair whole', () => {
    const out = trackedOf({ ...A, breaks: { stock: {}, fund: { '2027-01-19': LINE_WHY.notTrusted } } });
    expect([out.lines.fund.result, out.lines.fund.why, out.lines.fund.on]).toEqual([null, LINE_WHY.notTrusted, '2027-01-19']);
    near(out.lines.plan.result, -5.5);
    near(out.lines.stock.result, -10);
  });
});

describe('the end, at its edges', () => {
  const byCode = (at) => planOf({ atFollow: LONG, ended: { at, by: 'code', reason: 'wrong_if', day: '2027-01-07' } });
  const stoppedAt = (at, more = {}) => planOf({ atFollow: LONG, ended: { at, by: 'player', reason: 'player_stopped', ...more } });
  it('an ending by code that ran after Friday\'s open over Thursday\'s close: the last open is Monday\'s, counted from the recorded time', () => {
    const days = daysOf({ plan: byCode(iso('2027-01-08', 10)), asOfMs: et('2027-01-12', 9) });
    expect([days.cut.by, days.cut.closeDay, days.last.day]).toEqual([ENDS.code, '2027-01-07', '2027-01-11']);
  });
  it('an ending by code that ran days late, on the morning of 12 Jan: the last open is that morning\'s, and the close that set it off is shown apart', () => {
    const at = iso('2027-01-12', 6);
    const out = trackedOf({ ...seen(B, '2027-01-12'), plan: byCode(at) });
    expect(out.days.lastOpen).toBe('2027-01-12');
    expect(out.state).toEqual({ id: STATES.endedByCode, at, closeDay: '2027-01-07', lastOpen: '2027-01-12' });
  });
  it('a player\'s stop shows no "close that set it off", whatever the stored ending carries', () => {
    const at = iso('2027-01-07', 11);
    const out = trackedOf({ ...seen(B, '2027-01-08'), plan: stoppedAt(at, { day: '2027-01-06' }) });
    expect(out.days.end).toEqual({ by: ENDS.player, at, day: null, closeDay: null });
    expect(out.state).toEqual({ id: STATES.endedByPlayer, at, closeDay: null, lastOpen: '2027-01-08' });
  });
  it('a stop during a session: that night\'s signal was found after the end and is not listed. A stop after that close: it was found before, and is', () => {
    const late = kaseOf('2027-01-07');
    const world = { ...seen(B, '2027-01-08'), cases: [late], nights: finishedNight('2027-01-07') };
    expect(trackedOf({ ...world, plan: stoppedAt(iso('2027-01-07', 11)) }).patterns).toEqual([]);
    expect(trackedOf({ ...world, plan: stoppedAt(iso('2027-01-07', 17)) }).patterns.map((p) => [p.caseId, p.why])).toEqual([[late.id, NO_ADD.afterTheEnd]]);
  });
});

describe('the follow day is New York\'s', () => {
  it('a follow on Monday evening there, already Tuesday in UTC: Monday night\'s signal is of the follow day, and adds at Tuesday\'s open', () => {
    const followedAt = iso('2027-01-11', 21);
    expect(followedAt.slice(0, 10)).toBe('2027-01-12');
    const out = trackedOf({ ...seen(B, '2027-01-13'), plan: planOf({ atFollow: LONG, followedAt }), cases: [kaseOf('2027-01-11')], nights: finishedNight('2027-01-11') });
    expect(out.days.followed).toBe('2027-01-11');
    expect(out.events.slice(0, 2).map((e) => [e.kind, e.day, e.amount])).toEqual([[EVENTS.starterBuy, '2027-01-12', 25], [EVENTS.additionBuy, '2027-01-12', 75]]);
    expect(out.patterns).toEqual([]);
  });
});

describe('the latest thing that happened is the state', () => {
  it('two entry checks that did not pass: the state names the later one, with its own failed part', () => {
    const first = failedFill('2027-01-05', ['at_or_below_stop']);
    const second = failedFill('2027-01-22', ['under_1_to_1']);
    const out = trackedOf({ ...B, cases: [first, second], nights: {} });
    expect(out.state).toEqual({ id: STATES.entryCheckNotPassed, day: '2027-01-25', failed: ['under_1_to_1'], caseId: second.id });
  });
});

describe('a held addition whose own sale day is not before the plan\'s last open is sold in the one last sale', () => {
  // the addition of 6 Jan: its tenth session is 21 Jan, its own sale day Friday 22 Jan
  const heldWith = (untilDay) => trackedOf({ ...seen(B, '2027-01-07'), plan: planOf({ atFollow: { ...LONG, until: { day: untilDay, from: 'wrong_if_date' } } }) });
  // THE STATE keeps the case's stored sale day in all three ("full position with its scheduled sale day": the day is the
  // stored case's own and is not counted again here); `days.lastOpen` is sent beside it, and page 2 compares the two.
  // THE EVENTS list a scheduled sale only where it comes before the last open ("Later case events are ignored").
  it.each([
    ['2027-01-15', '2027-01-19', null], // the plan's last open comes first
    ['2027-01-21', '2027-01-22', null], // the last open is the sale day itself: one sale, the last
    ['2027-01-22', '2027-01-25', '2027-01-22'], // the control: its own sale comes before the last open
  ])('"Follow until" %s, last open %s: the state keeps the stored sale day, and the scheduled sale among the events is %s', (untilDay, lastOpen, ahead) => {
    const out = heldWith(untilDay);
    expect(out.days.lastOpen).toBe(lastOpen);
    expect(out.state).toEqual({ id: STATES.fullPosition, since: '2027-01-06', scheduledSale: '2027-01-22', caseId: B.cases[0].id });
    expect(out.events.map((e) => [e.kind, e.day])).toEqual([
      [EVENTS.starterBuy, '2027-01-05'], [EVENTS.additionBuy, '2027-01-06'], ...(ahead === null ? [] : [[EVENTS.scheduledSale, ahead]]),
    ]);
  });
});

describe('what is no price, and numbers that are not cut', () => {
  it('a price of zero, or under it, is no price', () => {
    for (const [day, key, value] of [['2027-01-07', 'close', 0], ['2027-01-05', 'open', 0], ['2027-01-08', 'close', -97]]) {
      const out = trackedOf({ ...A, prices: { stock: { ...STOCK_A, [day]: { ...STOCK_A[day], [key]: value } }, fund: FUND_A } });
      expect([out.lines.stock.result, out.lines.stock.why, out.lines.stock.on], `${day} ${key} ${value}`).toEqual([null, LINE_WHY.noPrice, day]);
      expect([out.lines.plan.result, out.lines.plan.why, out.lines.plan.on], `${day} ${key} ${value}`).toEqual([null, LINE_WHY.noPrice, day]);
    }
  });
  it('the deepest fall and the split, to nine places, on prices that do not come out round', () => {
    // 25 at 41.37, 75 at 43.1; the peak is the close of 6 Jan (42.9), the lowest close after it the 11th: the starter at
    // 40.9 and what the added shares came back as at that morning's open, 40.2. Then 44.1 on the 26th
    const starter = 25 / 41.37;
    const added = 75 / 43.1;
    const peak = (starter + added) * 42.9;
    const low = starter * 40.9 + added * 40.2;
    const out = trackedOf(B);
    near(out.lines.plan.deepestFall, (peak - low) / peak * 100);
    near(out.lines.plan.result, starter * 44.1 + added * 40.2 - 100);
    near(out.split.starter, 25 * 44.1 / 41.37 - 25);
    near(out.split.added, 75 * 40.2 / 43.1 - 75);
    // the stock's own line: bought whole at 41.37, lowest at the close of 8 Jan (40.6) under a peak of 42.9
    near(out.lines.stock.deepestFall, (42.9 - 40.6) / 42.9 * 100);
    near(out.lines.stock.result, 100 * 44.1 / 41.37 - 100);
  });
});
