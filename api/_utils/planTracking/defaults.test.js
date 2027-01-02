// api/_utils/planTracking/defaults.test.js
//
// The four defaults of the tracked numbers, each in its one named place (defaults.js) and each with its own rows: the rule
// alone first, then the same rule seen through the model.

import { describe, it, expect } from 'vitest';
import { EVENTS, NO_ADD, NOT_TRACKED_WHY, SALE_REASONS, STATES } from './constants.js';
import { COSTS, FOLLOW_UNTIL_DEFAULT, STRAINED, costOf, followUntilOf, isTracked, mayAddAt, strainedSince } from './defaults.js';
import { daysOf, trackedOf } from './model.js';
import { FUND, after, et, finishedNight, iso, kaseOf, planOf, pricesOf, stopEnding, tenEnding } from './__fixtures__/tracking.js';

/** A number, and that number: a line with no result (null) is never "near 0". */
const near = (got, want) => { expect(typeof got).toBe('number'); expect(got).toBeCloseTo(want, 9); };
const LONG = { family: 'tf1', sectorFund: FUND, until: { day: '2027-03-31', from: 'next_report' } };
const STOCK = pricesOf('2027-01-05', '2027-02-12', 41.37, { '2027-01-06': [43.1, 42.9], '2027-01-11': [40.2, 40.9], '2027-01-25': [42.5, 43.3], '2027-01-26': [43.6, 44.1] });
const WORLD = Object.freeze({
  plan: planOf({ atFollow: LONG }), asOfMs: et('2027-01-27', 9), through: '2027-01-26', prices: { stock: STOCK, fund: pricesOf('2027-01-05', '2027-02-12', 187.3) },
  breaks: { stock: {}, fund: {} }, cases: [kaseOf('2027-01-05')], casesNight: '2027-01-26', nights: finishedNight('2027-01-05'), health: [],
});

describe('default 1, costs: every line is before costs, and nothing is charged', () => {
  it('the one place: a trade costs nothing, and the result says how its lines stand to costs', () => {
    expect(costOf()).toBe(0);
    expect(COSTS).toBe('before_costs');
    expect(trackedOf(WORLD).costs).toBe('before_costs');
  });
  it('through the model: a buy and a sale at one price leave exactly the 100, on all three lines', () => {
    const flat = pricesOf('2027-01-05', '2027-02-12', 41.37);
    const kase = kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') });
    const plan = planOf({ atFollow: { ...LONG, until: { day: '2027-01-20', from: 'wrong_if_date' } } });
    const out = trackedOf({ ...WORLD, plan, prices: { stock: flat, fund: flat }, cases: [kase] });
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.additionSale, EVENTS.lastSale]);
    near(out.lines.plan.result, 0);
    near(out.lines.stock.result, 0);
    near(out.lines.fund.result, 0);
    // what was put in is what was bought: 25 and 75, with nothing taken off either
    expect(out.events.slice(0, 2).map((e) => e.amount)).toEqual([25, 75]);
    near(out.events[2].amount, 75);
    near(out.events[3].amount, 25);
  });
});

describe('default 2, strained: no new addition starts while the plan is strained', () => {
  const entryOpenMs = et('2027-01-06', 9, 30);
  const rec = (day, state, hour = 16) => ({ at: iso(day, hour), state });
  it('the one place: the health recorded strictly before the entry decides, and only `strained` stops it', () => {
    expect(STRAINED).toBe('strained');
    // never checked: it may add
    expect(mayAddAt({ health: [], entryOpenMs })).toBe(true);
    expect(mayAddAt({ health: undefined, entryOpenMs })).toBe(true);
    expect(mayAddAt({ health: [rec('2027-01-05', 'not_checked')], entryOpenMs })).toBe(true);
    expect(mayAddAt({ health: [rec('2027-01-05', 'holding')], entryOpenMs })).toBe(true);
    expect(mayAddAt({ health: [rec('2027-01-05', 'strained')], entryOpenMs })).toBe(false);
    // the latest record before the entry, whatever order they come in
    expect(mayAddAt({ health: [rec('2027-01-05', 'holding'), rec('2027-01-04', 'strained')], entryOpenMs })).toBe(true);
    expect(mayAddAt({ health: [rec('2027-01-04', 'holding'), rec('2027-01-05', 'strained')], entryOpenMs })).toBe(false);
    // one recorded at the entry's open or after it plays no part: strictly before
    expect(mayAddAt({ health: [{ at: new Date(entryOpenMs).toISOString(), state: 'strained' }], entryOpenMs })).toBe(true);
    expect(mayAddAt({ health: [{ at: new Date(entryOpenMs - 1).toISOString(), state: 'strained' }], entryOpenMs })).toBe(false);
    expect(mayAddAt({ health: [rec('2027-01-05', 'strained'), rec('2027-01-06', 'holding')], entryOpenMs })).toBe(false);
    // a record with no readable time is left out
    expect(mayAddAt({ health: [{ at: 'soon', state: 'strained' }, null], entryOpenMs })).toBe(true);
  });
  it('the time the strain began: the first record of the strained run that still stands', () => {
    const health = [rec('2027-01-05', 'strained'), rec('2027-01-06', 'holding'), rec('2027-01-07', 'strained'), rec('2027-01-08', 'strained')];
    expect(strainedSince({ health, asOfMs: et('2027-01-11', 9) })).toBe(iso('2027-01-07', 16));
    expect(strainedSince({ health, asOfMs: et('2027-01-07', 9) })).toBe(null);
    expect(strainedSince({ health, asOfMs: et('2027-01-06', 9) })).toBe(iso('2027-01-05', 16));
    expect(strainedSince({ health: [], asOfMs: et('2027-01-11', 9) })).toBe(null);
  });
  it('through the model: strained before the entry, the pattern adds nothing and says why; the starter stays and nothing is sold', () => {
    const out = trackedOf({ ...WORLD, through: '2027-01-08', casesNight: '2027-01-08', asOfMs: et('2027-01-11', 9), health: [rec('2027-01-05', 'strained')] });
    expect(out.events).toEqual([{ kind: EVENTS.starterBuy, day: '2027-01-05', price: 41.37, amount: 25 }]);
    expect(out.patterns.map((p) => p.why)).toEqual([NO_ADD.strained]);
    expect(out.state).toEqual({ id: STATES.notAddingWhileStrained, since: iso('2027-01-05', 16) });
  });
  it('an addition already held keeps its stop: strain after the entry sells nothing', () => {
    const kase = kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') });
    const health = [rec('2027-01-06', 'strained'), rec('2027-01-07', 'strained'), rec('2027-01-08', 'strained')];
    const calm = trackedOf({ ...WORLD, cases: [kase] });
    const strained = trackedOf({ ...WORLD, cases: [kase], health });
    // the same events on the same days at the same prices: the sale is the case's own stop, on 11 Jan
    expect(strained.events).toEqual(calm.events);
    expect(strained.events.map((e) => [e.kind, e.day])).toEqual([[EVENTS.starterBuy, '2027-01-05'], [EVENTS.additionBuy, '2027-01-06'], [EVENTS.additionSale, '2027-01-11']]);
    expect(strained.lines.plan.result).toBe(calm.lines.plan.result);
  });
  it('an addition already held keeps its ten sessions: strained on every night to the tenth session, it is sold on the case\'s own day and no sooner', () => {
    const open = kaseOf('2027-01-05');
    const kase = { ...open, ending: tenEnding(open) };
    // strained from the night after the entry to the night of the sale itself
    const health = ['2027-01-06', '2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22'].map((night) => rec(night, 'strained'));
    const calm = trackedOf({ ...WORLD, cases: [kase] });
    const strained = trackedOf({ ...WORLD, cases: [kase], health });
    expect(strained.events).toEqual(calm.events);
    expect(strained.events.map((e) => [e.kind, e.day, e.reason])).toEqual([
      [EVENTS.starterBuy, '2027-01-05', undefined], [EVENTS.additionBuy, '2027-01-06', undefined], [EVENTS.additionSale, kase.saleSessionIfDue, SALE_REASONS.tenSessions],
    ]);
    // ten sessions after the entry of 6 Jan (18 Jan is a holiday): the tenth closes on 21 Jan, the sale is the next open
    expect(kase.saleSessionIfDue).toBe('2027-01-22');
    expect(strained.lines.plan.result).toBe(calm.lines.plan.result);
    expect(typeof strained.lines.plan.result).toBe('number');
  });
  it('never catch up: a pattern missed while strained does not add once the plan is calm again; the next one does, with the 75 still there', () => {
    const missed = kaseOf('2027-01-05');
    const next = kaseOf('2027-01-22');
    const health = [rec('2027-01-05', 'strained'), rec('2027-01-06', 'holding')];
    const out = trackedOf({ ...WORLD, cases: [missed, next], nights: { ...finishedNight('2027-01-05'), ...finishedNight('2027-01-22') }, health });
    expect(out.events.map((e) => [e.kind, e.day, e.amount])).toEqual([[EVENTS.starterBuy, '2027-01-05', 25], [EVENTS.additionBuy, '2027-01-25', 75], [EVENTS.scheduledSale, next.saleSessionIfDue, undefined]]);
    expect(out.patterns.map((p) => [p.caseId, p.why])).toEqual([[missed.id, NO_ADD.strained]]);
  });
});

describe('default 3, no "Follow until" day: three calendar months from the New York day of the follow, that day included', () => {
  it('the one place: the day kept at the follow stands; with none, three months from the follow\'s day', () => {
    expect(followUntilOf({ atFollow: { until: { day: '2027-02-10', from: 'next_report' } }, followDay: '2027-01-04' })).toEqual({ day: '2027-02-10', from: 'next_report' });
    expect(FOLLOW_UNTIL_DEFAULT).toBe('three_months_from_follow');
    for (const atFollow of [{ until: null }, {}, { until: { day: 'soon', from: 'next_report' } }, { until: { day: '2027-02-10' } }]) {
      expect(followUntilOf({ atFollow, followDay: '2027-01-04' })).toEqual({ day: '2027-04-04', from: 'three_months_from_follow' });
    }
    // a month with no such date gives its last day
    expect(followUntilOf({ atFollow: {}, followDay: '2026-11-30' }).day).toBe('2027-02-28');
  });
  it('through the model: the last open is the first market day after that day, and a stop on that day still comes first', () => {
    const plan = planOf({ atFollow: { family: 'tf1', sectorFund: FUND, until: null } });
    // followed on Monday 4 Jan: until Sunday 4 Apr, so the last open is Monday 5 Apr
    const days = daysOf({ plan, asOfMs: et('2027-01-20', 9) });
    expect([days.until, days.last.day, days.cut]).toEqual([{ day: '2027-04-04', from: 'three_months_from_follow' }, '2027-04-05', null]);
    // the New York day of the follow, not the UTC day: followed at nine in the evening of 4 Jan in New York (5 Jan in UTC)
    expect(daysOf({ plan: planOf({ followedAt: iso('2027-01-04', 21), atFollow: { until: null } }), asOfMs: et('2027-01-20', 9) }).until.day).toBe('2027-04-04');
    // that last day is included: on 4 Apr nothing has cut the plan off, on 5 Apr it has
    expect(daysOf({ plan, asOfMs: et('2027-04-04', 23) }).cut).toBe(null);
    expect(daysOf({ plan, asOfMs: et('2027-04-05', 1) }).cut.day).toBe('2027-04-04');
    const ended = trackedOf({ ...WORLD, plan, asOfMs: et('2027-04-06', 9), through: '2027-04-05', casesNight: '2027-04-05', cases: [], prices: { stock: pricesOf('2027-01-05', '2027-04-05', 41.37, { '2027-04-05': [45.6, 45.9] }), fund: pricesOf('2027-01-05', '2027-04-05', 187.3) } });
    expect(ended.state).toEqual({ id: STATES.endedOnFollowUntil, day: '2027-04-04', lastOpen: '2027-04-05' });
    near(ended.lines.stock.result, (100 / 41.37) * 45.6 - 100);
    near(ended.lines.plan.result, 75 + (25 / 41.37) * 45.6 - 100);
  });
});

describe('default 4, no facts kept at the follow: the plan is not tracked', () => {
  it('the one place: it rests on the facts being there, and on nothing else', () => {
    expect([isTracked({ atFollow: {} }), isTracked({ atFollow: { family: null, sectorFund: null, until: null } })]).toEqual([true, true]);
    for (const plan of [{}, { atFollow: null }, { atFollow: undefined }, { atFollow: 'tf1' }, { atFollow: [] }, null, undefined]) expect(isTracked(plan)).toBe(false);
  });
  it('through the model: nothing is filled in from today\'s facts, and no date decides it', () => {
    for (const followedAt of [iso('2026-03-02', 10), iso('2027-01-04', 10), iso('2027-01-26', 10)]) {
      const { atFollow: _none, ...plan } = planOf({ followedAt });
      const out = trackedOf({ ...WORLD, plan });
      expect(out.state).toEqual({ id: STATES.notTracked, why: NOT_TRACKED_WHY.noFollowFacts });
      expect([out.family, out.lines, out.days, out.events]).toEqual([null, undefined, undefined, undefined]);
    }
    // a plan that kept its facts, each of them empty, IS tracked: a starter, no family, no fund line
    const empty = trackedOf({ ...WORLD, plan: planOf({ atFollow: { family: null, sectorFund: null, until: null } }), cases: null, casesNight: null });
    expect(empty.state).toEqual({ id: STATES.starterOnlyNoFamily });
    expect(empty.days.until.from).toBe('three_months_from_follow');
  });
});

describe('the fixture\'s own arithmetic', () => {
  it('the days after a day are the calendar\'s', () => {
    expect([after('2027-01-15'), after('2027-02-12'), after('2027-01-04', 10)]).toEqual(['2027-01-19', '2027-02-16', '2027-01-19']);
  });
});
