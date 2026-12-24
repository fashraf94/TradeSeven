// api/_utils/factSheet/sinceCheck.test.js
//
// The fact sheet and the nightly check (beta task 3.2, session 2; the sheet's version 2):
//   - `plan.later.researchSinceCheck`: what research found at the plan's last check, by the check's own code, dated by
//     the night that check answered. Code only: no reader is shown it.
//   - a plan a check has answered dates its next check by the night the check stored for it (`nextCheck.setOn`),
//     whatever was written to the plan since.
// forReader.test.js already holds the slot's marking and its answer on a plan no check has answered; plan.test.js the
// dating of a plan no check has answered. These rows hold the rest. The plan is made by the form's and the plan model's
// own functions (__fixtures__/stored.js), and every check is written onto it by the plan model's own checkedPlanOf, so
// no stored shape is guessed here. Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { checkedPlanOf } from '../ideaPlans/model.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { READERS, factsOf } from './model.js';
import { forReader } from './forReader.js';
import { readFactSheet } from './reader.js';
import { LATER, NIGHT, followedPlan, priceDocs } from './__fixtures__/stored.js';

// NIGHT is Friday 18 Dec 2026, LATER Monday 21 Dec; the plan was followed on Friday 11 Dec
const WEDNESDAY = '2026-12-16';
const FROM = ['ideaPlans/plan-1'];
const no = (why) => ({ value: null, why });
const sheetOf = async (plan, night = NIGHT) => {
  const r = await readFactSheet(makeWakeDb(priceDocs({ night })), { symbol: 'DE', night, plan });
  expect(r.ok, r.code).toBe(true);
  return r.sheet;
};
const planPart = async (plan, night = NIGHT) => (await sheetOf(plan, night)).plan;
/** The check's own time: the morning after its night. */
const morningAfter = (night) => new Date(Date.parse(`${night}T12:00:00.000Z`) + 86_400_000).toISOString();
const HOLDING = { state: 'holding', reason: 'nothing_new', strainedChecks: 0, calmChecks: 0 };
const STRAINED = { state: 'strained', reason: 'model_strained', strainedChecks: 1, calmChecks: 0 };
/** The plan after the check of one night, written by the plan model's own function. */
const checked = (plan, night, o = {}) => checkedPlanOf(plan, {
  nowIso: morningAfter(night), night, nightCloseIso: `${night}T21:00:00.000Z`, checkId: `check-${night}`, result: 'quiet', health: HOLDING, ...o,
});
const withoutSetOn = (plan) => { const nextCheck = { ...plan.nextCheck }; delete nextCheck.setOn; return { ...plan, nextCheck }; };

describe('plan.later.researchSinceCheck: what research found at the plan\'s last check', () => {
  it('a check of the sheet\'s own night, written the next morning: its result by its code, dated the night', async () => {
    const plan = checked(followedPlan(), NIGHT, { result: 'read_through' });
    expect(plan.updatedAt).toBe('2026-12-19T12:00:00.000Z');
    const p = await planPart(plan);
    expect(p.later.researchSinceCheck).toEqual({ value: 'read_through', asOf: NIGHT, from: FROM });
  });

  it('a check of an earlier night: the same, with how many sessions old it is', async () => {
    const p = await planPart(checked(followedPlan(), WEDNESDAY, { result: 'strained', health: STRAINED }));
    expect(p.later.researchSinceCheck).toEqual({ value: 'strained', asOf: WEDNESDAY, sessionsOld: 2, from: FROM });
  });

  it.each([
    ['quiet', HOLDING],
    ['read_through', HOLDING],
    ['strained', STRAINED],
    ['data_gap', { state: 'not_checked', reason: 'news_not_read', strainedChecks: 0, calmChecks: 0 }],
  ])('the result %s is the slot\'s value, as the check stored it', async (result, health) => {
    const p = await planPart(checked(followedPlan(), WEDNESDAY, { result, health }));
    expect(p.later.researchSinceCheck.value).toBe(result);
  });

  it('it is on the sheet as one fact, in the plan\'s `later` group, beside nothing else', async () => {
    const sheet = await sheetOf(checked(followedPlan(), WEDNESDAY, { result: 'strained', health: STRAINED }));
    expect(Object.keys(sheet.plan.later)).toEqual(['researchSinceCheck']);
    expect(new Map(factsOf(sheet)).get('plan.later.researchSinceCheck')).toEqual({ value: 'strained', asOf: WEDNESDAY, sessionsOld: 2, from: FROM });
  });

  it('a check of a night after the sheet\'s: not known, and its result is nowhere on the sheet\'s plan part', async () => {
    const plan = checked(followedPlan(), LATER, { result: 'data_gap', health: { state: 'not_checked', reason: 'news_not_read', strainedChecks: 0, calmChecks: 0 } });
    const p = await planPart(plan);
    expect(p.later.researchSinceCheck).toEqual(no('changed_after_the_night'));
    expect(JSON.stringify(p)).not.toMatch(/data_gap|news_not_read/);
    // planted: on the later night's own sheet it shows
    expect((await planPart(plan, LATER)).later.researchSinceCheck).toEqual({ value: 'data_gap', asOf: LATER, from: FROM });
  });

  it('the plan keeps only its newest check: after a later one, a sheet of the earlier night cannot say what the earlier check found', async () => {
    const first = checked(followedPlan(), WEDNESDAY, { result: 'strained', health: STRAINED });
    expect((await planPart(first)).later.researchSinceCheck.value).toBe('strained');
    const second = checked(first, LATER, { result: 'quiet', health: { ...STRAINED, strainedChecks: 2, calmChecks: 1 } });
    expect(second.lastCheck.night).toBe(LATER);
    expect((await planPart(second)).later.researchSinceCheck).toEqual(no('changed_after_the_night'));
    expect((await planPart(second, LATER)).later.researchSinceCheck).toEqual({ value: 'quiet', asOf: LATER, from: FROM });
  });

  it.each([
    ['no last check at all', undefined],
    ['null', null],
    ['a word in its place', 'quiet'],
    ['no night', { result: 'quiet', checkId: 'c', at: '2026-12-17T12:00:00.000Z' }],
    ['a night that is not a day', { night: 'last night', result: 'quiet' }],
    ['no result', { night: WEDNESDAY, checkId: 'c' }],
    ['an empty result', { night: WEDNESDAY, result: '' }],
    ['a result that is not text', { night: WEDNESDAY, result: 7 }],
  ])('a plan whose last check is %s holds none: not known, by its own reason', async (_title, lastCheck) => {
    const p = await planPart({ ...followedPlan(), lastCheck });
    expect(p.later.researchSinceCheck).toEqual(no('not_on_the_plan'));
  });

  it('code only: once filled, no reader is shown the slot, its group or its value', async () => {
    const sheet = await sheetOf(checked(followedPlan(), WEDNESDAY, { result: 'read_through' }));
    expect(new Map(factsOf(sheet)).get('plan.later.researchSinceCheck').value).toBe('read_through');
    for (const reader of READERS) {
      const cut = forReader(sheet, reader);
      expect(factsOf(cut).map(([path]) => path), reader).not.toContain('plan.later.researchSinceCheck');
      expect(JSON.stringify(cut), reader).not.toMatch(/read_through|researchSinceCheck|"later"/);
    }
    // planted: the stored sheet does hold the word, so the scan above can fail
    expect(JSON.stringify(sheet)).toMatch(/read_through/);
  });
});

describe('a plan a check has answered dates its next check by the night the check stored for it (nextCheck.setOn)', () => {
  const MOVED = { date: '2026-12-23', rule: 'interval', earningsSymbol: null };

  it('the date and the rule are dated the check\'s night, not the morning the plan was written', async () => {
    const plan = checked(followedPlan(), WEDNESDAY, { nextCheck: MOVED });
    expect([plan.nextCheck.setOn, plan.updatedAt]).toEqual([WEDNESDAY, '2026-12-17T12:00:00.000Z']);
    const p = await planPart(plan);
    expect(p.nextCheck).toEqual({
      date: { value: '2026-12-23', asOf: WEDNESDAY, sessionsOld: 2, from: FROM },
      rule: { value: 'interval', asOf: WEDNESDAY, sessionsOld: 2, from: FROM },
      waitsOn: no('waits_on_no_report'),
    });
    // planted: the same plan with no stored night is dated by the write, a day later
    const byWrite = await planPart(withoutSetOn(plan));
    expect(byWrite.nextCheck.date).toEqual({ value: '2026-12-23', asOf: '2026-12-17', sessionsOld: 1, from: FROM });
  });

  it('a next check that waits on a report says whose, dated the same night', async () => {
    const p = await planPart(checked(followedPlan(), WEDNESDAY, { nextCheck: { date: '2026-12-22', rule: 'earnings', earningsSymbol: 'CAT' } }));
    expect([p.nextCheck.date.value, p.nextCheck.rule.value, p.nextCheck.waitsOn]).toEqual(['2026-12-22', 'earnings', { value: 'CAT', asOf: WEDNESDAY, sessionsOld: 2, from: FROM }]);
  });

  it('a check of the sheet\'s own night, written the next morning: its date, its health and what it found are all known on that night\'s sheet', async () => {
    const plan = checked(followedPlan(), NIGHT, { result: 'strained', health: STRAINED, nextCheck: { date: '2026-12-21', rule: 'interval', earningsSymbol: null } });
    const p = await planPart(plan);
    expect(p.nextCheck.date).toEqual({ value: '2026-12-21', asOf: NIGHT, from: FROM });
    expect(p.health.state).toEqual({ value: 'strained', asOf: NIGHT, from: FROM });
    expect(p.later.researchSinceCheck).toEqual({ value: 'strained', asOf: NIGHT, from: FROM });
    // planted: dated by the write (Saturday morning) the date would be after the night, and not shown
    expect((await planPart(withoutSetOn(plan))).nextCheck.date).toEqual(no('changed_after_the_night'));
    // planted: a health dated the check's own time, not the night's close, would not be shown either
    expect((await planPart({ ...plan, health: { ...plan.health, at: plan.updatedAt } })).health.state).toEqual(no('changed_after_the_night'));
  });

  it('a later check that moved no date leaves the night it was set for: the earlier night\'s sheet says the same date as before', async () => {
    const set = checked(followedPlan(), WEDNESDAY, { nextCheck: MOVED });
    const before = await planPart(set);
    const later = checked(set, LATER, { result: 'quiet' }); // written on Tuesday 22 Dec, after the sheet's night
    expect([later.updatedAt, later.nextCheck.setOn, later.rev]).toEqual(['2026-12-22T12:00:00.000Z', WEDNESDAY, 3]);
    const after = await planPart(later);
    expect(after.nextCheck).toEqual(before.nextCheck);
    expect(after.nextCheck.date).toEqual({ value: '2026-12-23', asOf: WEDNESDAY, sessionsOld: 2, from: FROM });
    // what the later check did write is not shown on the earlier night's sheet
    expect([after.health.state, after.later.researchSinceCheck]).toEqual([no('changed_after_the_night'), no('changed_after_the_night')]);
    // planted: with no stored night, the later write hides the date too
    expect((await planPart(withoutSetOn(later))).nextCheck.date).toEqual(no('changed_after_the_night'));
  });

  it('a check of a later night that moved the date: what the date was on the sheet\'s night is not kept, and the later date is not shown', async () => {
    const set = checked(followedPlan(), WEDNESDAY, { nextCheck: MOVED });
    const moved = checked(set, LATER, { nextCheck: { date: '2026-12-30', rule: 'earnings', earningsSymbol: 'CAT' } });
    expect(moved.nextCheck.setOn).toBe(LATER);
    const p = await planPart(moved);
    expect(Object.values(p.nextCheck)).toEqual(Array(3).fill(no('changed_after_the_night')));
    expect(JSON.stringify(p)).not.toMatch(/2026-12-30|CAT/);
    // planted: on the later night's own sheet they show
    const own = await planPart(moved, LATER);
    expect([own.nextCheck.date, own.nextCheck.waitsOn]).toEqual([{ value: '2026-12-30', asOf: LATER, from: FROM }, { value: 'CAT', asOf: LATER, from: FROM }]);
  });

  it.each([['a word', 'soon'], ['null', null], ['a number', 20261216], ['empty', '']])('a stored night that is %s is not one: the next check is dated by the write, as on a plan no check has answered', async (_title, setOn) => {
    const plan = checked(followedPlan(), WEDNESDAY, { nextCheck: MOVED });
    const p = await planPart({ ...plan, nextCheck: { ...plan.nextCheck, setOn } });
    expect(p.nextCheck.date).toEqual({ value: '2026-12-23', asOf: '2026-12-17', sessionsOld: 1, from: FROM });
  });
});
