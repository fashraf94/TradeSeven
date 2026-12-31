// api/_utils/ideaPlans/model.atFollow.test.js
//
// WHAT A PLAN KEEPS FROM THE MOMENT IT IS FOLLOWED: the plan's own builder (model.js planOf; the plan thread's page of
// 31 Dec 2026, part 2). The rule that makes the facts is the caller's; these rows hold what the builder does with it:
//   - not handed, the plan holds no such field and is exactly the plan of before;
//   - handed, it is called once, with the plan made and the form's session, and its answer is the plan's `atFollow`,
//     kept as the store can write it; every other field of the plan is the same;
//   - A FOLLOW NEVER FAILS BECAUSE OF IT: a rule that throws, or answers no record, leaves null, and the plan is made;
//   - a stop and a nightly check keep the field as it was.
// The form and its record are the store's own fixture, made by the form's own functions.

import { describe, it, expect, vi } from 'vitest';
import { planOf, stoppedPlanOf, checkedPlanOf } from './model.js';
import { formDocs, sessionIdOf } from './__fixtures__/planForms.js';

const UID = 'u1';
const SID = sessionIdOf(1);
const SAVE = '2026-12-16T19:00:00.000Z';
const docs = formDocs({ sessionId: SID, userId: UID });
const session = docs[`sharedResearchSessions/${SID}`];
const record = docs[`researchWork/sr_${SID}`];
const made = (atFollow) => planOf({ session, record, userId: UID, nowIso: SAVE, ...(atFollow === undefined ? {} : { atFollow }) });
const FACTS = Object.freeze({ family: 'ct1', sectorFund: { fund: 'XLI', listVersion: 'b30e8feb106b' }, until: { day: '2027-03-11', from: 'three_months' } });

describe('not handed a rule: the plan of before', () => {
  it('the plan holds no such field, by any spelling of "none"', () => {
    for (const none of [undefined, null, false, 0, '', 'rule', {}, []]) {
      const out = made(none);
      expect(out.ok).toBe(true);
      expect(Object.hasOwn(out.plan, 'atFollow'), String(JSON.stringify(none))).toBe(false);
    }
  });
  it('and every other field is the same with a rule as without: the rule adds one key, last, and changes nothing', () => {
    const before = made().plan;
    const { atFollow, ...rest } = made(() => FACTS).plan;
    expect(atFollow).toEqual(FACTS);
    expect(rest).toEqual(before);
    expect(Object.keys(made(() => FACTS).plan)).toEqual([...Object.keys(before), 'atFollow']);
  });
});

describe('handed a rule: its answer is the plan\'s `atFollow`', () => {
  it('the rule is called once, with the plan made (no such field on it yet) and the form\'s own session', () => {
    const rule = vi.fn(() => FACTS);
    const out = made(rule);
    expect(rule).toHaveBeenCalledTimes(1);
    const [plan, sess] = rule.mock.calls[0];
    expect(plan).toEqual(made().plan);
    expect(sess).toBe(session);
    expect(out.plan.atFollow).toEqual(FACTS);
  });
  it('the answer is kept as a copy the store can write: a value that is none is dropped, nulls stay', () => {
    const answer = { family: null, sectorFund: { fund: undefined, listVersion: 'b30e8feb106b' }, until: null, later: undefined, f: () => 1 };
    const out = made(() => answer);
    expect(out.plan.atFollow).toEqual({ family: null, sectorFund: { listVersion: 'b30e8feb106b' }, until: null });
    expect(out.plan.atFollow).not.toBe(answer);
    expect(JSON.stringify(out.plan)).not.toContain('undefined');
  });
  it('the same inputs give the same plan: a retried save builds it again, equal', () => {
    expect(made(() => FACTS)).toEqual(made(() => FACTS));
  });
  it('a refusal comes before the rule: a form with no finished plan makes none, and the rule is never called', () => {
    const rule = vi.fn(() => FACTS);
    const unfinished = formDocs({ sessionId: SID, userId: UID, kind: 'incomplete' });
    const out = planOf({ session: unfinished[`sharedResearchSessions/${SID}`], record: unfinished[`researchWork/sr_${SID}`], userId: UID, nowIso: SAVE, atFollow: rule });
    expect(out).toEqual({ ok: false, code: 'plan_not_finished' });
    expect(rule).not.toHaveBeenCalled();
  });
});

describe('a follow never fails because of it', () => {
  it('a rule that throws: the plan is made, whole, and the field is null', () => {
    const out = made(() => { throw new Error('test: the rule failed'); });
    expect(out.ok).toBe(true);
    const { atFollow, ...rest } = out.plan;
    expect(atFollow).toBeNull();
    expect(rest).toEqual(made().plan);
  });
  it.each([
    ['nothing', () => undefined], ['null', () => null], ['a word', () => 'tf1'], ['a number', () => 3], ['a list', () => [FACTS]], ['true', () => true],
    ['a rule of its own', () => () => FACTS],
    ['a record that points at itself', () => { const loop = { family: 'tf1' }; loop.self = loop; return loop; }],
    ['a record that throws when it is read', () => new Proxy({}, { ownKeys() { throw new Error('test: cannot be listed'); } })],
    ['a promise (a rule that reads would be one)', () => Promise.resolve(FACTS)],
    ['a record of a class of its own', () => new (class Facts { constructor() { this.family = 'tf1'; } })()],
  ])('a rule that answers %s: null, never that value', (_what, rule) => {
    const out = made(rule);
    expect(out.ok).toBe(true);
    expect(out.plan.atFollow).toBeNull();
  });
  it('a record with no prototype is a record all the same', () => {
    expect(made(() => Object.assign(Object.create(null), { family: 'tf1' })).plan.atFollow).toEqual({ family: 'tf1' });
  });
});

describe('the field stays as it was through the plan\'s later writes', () => {
  const followed = made(() => FACTS).plan;
  it('a stop keeps it', () => {
    const stopped = stoppedPlanOf(followed, { nowIso: '2026-12-17T15:00:00.000Z' });
    expect([stopped.status, stopped.rev]).toEqual(['ended', 2]);
    expect(stopped.atFollow).toEqual(FACTS);
  });
  it('a nightly check keeps it', () => {
    const checked = checkedPlanOf(followed, {
      nowIso: '2026-12-18T12:00:00.000Z', night: '2026-12-17', nightCloseIso: '2026-12-17T21:00:00.000Z', checkId: 'check-1', result: 'quiet',
      health: { state: 'holding', reason: 'nothing_new', strainedChecks: 0, calmChecks: 0 },
    });
    expect([checked.status, checked.rev]).toEqual(['following', 2]);
    expect(checked.atFollow).toEqual(FACTS);
  });
  it('a plan whose field is null keeps null', () => {
    const none = made(() => { throw new Error('test'); }).plan;
    expect(stoppedPlanOf(none, { nowIso: '2026-12-17T15:00:00.000Z' }).atFollow).toBeNull();
  });
});
