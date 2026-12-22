// api/_utils/planWakes/reader.test.js
//
// What task 3.2 reads (reader.js): a plan's open wakes together, the asked night's close, what is wrong said by id. The
// replayed nights through this reader are run.test.js's.

import { describe, it, expect } from 'vitest';
import { readWokenPlans, readWokenPlansOf, readWake } from './reader.js';
import { makeWakeDb } from './__fixtures__/wakeDb.js';

const NIGHT = '2026-12-15';
const id = (c) => c.repeat(64);
const wake = (c, patch = {}) => ({ wakeId: id(c), planId: 'plan-1', planRev: 2, userId: 'u-1', reason: 'check_date', key: { date: NIGHT }, state: 'open', opened: { night: NIGHT, late: false, nightCloseIso: '2026-12-15T21:00:00.000Z' }, facts: { secret: 1 }, ...patch });
const dbOf = (...ws) => makeWakeDb(Object.fromEntries(ws.map((w) => [`ideaWakes/${w.wakeId}`, w])));

describe('readWokenPlans', () => {
  it('one row a plan, all its open wakes together: ids, reasons, since when, late; plans in order; no other state', async () => {
    const db = dbOf(
      wake('b'), wake('a', { reason: 'earnings_own', opened: { night: '2026-12-11', late: true } }), wake('c', { reason: 'earnings_own' }),
      wake('d', { planId: 'plan-0', userId: 'u-0' }),
      wake('1', { state: 'scheduled', opened: null }), wake('2', { state: 'closed' }), wake('3', { state: 'withdrawn' }), wake('4', { state: 'not_judged', opened: null }),
    );
    db.put(`ideaWakeNights/${NIGHT}`, { night: NIGHT, state: 'partial' });
    expect(await readWokenPlans(db, { night: NIGHT })).toEqual({
      ok: true, night: NIGHT, nightCloseIso: '2026-12-15T21:00:00.000Z', nightState: 'partial', unreadable: [],
      plans: [
        { planId: 'plan-0', userId: 'u-0', wakeIds: [id('d')], reasons: ['check_date'], since: NIGHT, late: false },
        { planId: 'plan-1', userId: 'u-1', wakeIds: [id('a'), id('b'), id('c')], reasons: ['check_date', 'earnings_own'], since: '2026-12-11', late: true },
      ],
    });
  });
  it('the close is the asked night\'s, not the night the wake opened; a wake of a later night is not in it', async () => {
    const db = dbOf(wake('a'), wake('b', { planId: 'plan-2', opened: { night: '2026-12-24' } }));
    expect(await readWokenPlans(db, { night: NIGHT })).toMatchObject({ nightState: null, plans: [{ planId: 'plan-1' }] });
    const later = await readWokenPlans(db, { night: '2026-12-24' });
    expect([later.nightCloseIso, later.plans.map((p) => [p.planId, p.since])]).toEqual(['2026-12-24T18:00:00.000Z', [['plan-1', NIGHT], ['plan-2', '2026-12-24']]]);
  });
  it('an open wake that cannot be used is named with its reason, never skipped', async () => {
    const db = dbOf(wake('a'), wake('b', { opened: null }), wake('c', { userId: '' }), wake('d', { planId: null }));
    db.put(`ideaWakes/${id('e')}`, wake('f'));
    const got = await readWokenPlans(db, { night: NIGHT });
    expect(got.plans.map((p) => p.wakeIds)).toEqual([[id('a')]]);
    expect(got.unreadable).toEqual([{ wakeId: id('b'), why: 'opened_missing' }, { wakeId: id('c'), why: 'owner_missing' }, { wakeId: id('d'), why: 'plan_missing' }, { wakeId: id('e'), why: 'id_mismatch' }]);
  });
  it.each([['2026-12-25', 'night_not_a_session'], ['tonight', 'night_unreadable'], ['2031-05-05', 'calendar_missing']])('%s is refused with its code, and nothing is read', async (night, code) => {
    const db = dbOf(wake('a'));
    expect(await readWokenPlans(db, { night })).toEqual({ ok: false, code });
    expect(db.log.queries).toEqual([]);
  });
  it('one player\'s: two equalities, that player alone; a missing player id is a caller\'s bug, never everyone\'s wakes', async () => {
    const db = dbOf(wake('a'), wake('b', { planId: 'plan-2', userId: 'u-2' }));
    expect((await readWokenPlansOf(db, { uid: 'u-2', night: NIGHT })).plans.map((p) => p.planId)).toEqual(['plan-2']);
    expect(db.log.queries[0].where).toEqual([['state', '==', 'open'], ['userId', '==', 'u-2']]);
    for (const uid of [undefined, null, '']) expect(() => readWokenPlansOf(db, { uid, night: NIGHT })).toThrow(TypeError);
  });
  it('the facts are not in the list; one wake by its id is whole, with what is wrong with it', async () => {
    const db = dbOf(wake('a'), wake('b', { state: 'paused' }));
    expect(JSON.stringify(await readWokenPlans(db, { night: NIGHT }))).not.toContain('secret');
    expect(await readWake(db, id('a'))).toEqual({ wake: wake('a'), problem: null });
    expect(await readWake(db, id('b'))).toMatchObject({ problem: 'state_unknown' });
    expect(await readWake(db, id('c'))).toBe(null);
    expect(await readWake(db, 'ideaPlans/plan-1')).toBe(null);
    expect(await readWake(db, undefined)).toBe(null);
  });
});
