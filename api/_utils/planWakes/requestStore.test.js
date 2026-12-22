// api/_utils/planWakes/requestStore.test.js
//
// "Check now", the request's one write (requestStore.js): the switch, the limits under two requests at once, and that a
// plan is never written. The limits themselves are requests.test.js's.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({ on: true }));
vi.mock('../../../src/config/planWakeFlags.js', () => ({ get PLAN_WAKE_ENABLED() { return state.on; } }));

import { requestCheck, CHECK_REQUEST_OFF } from './requestStore.js';
import { makeWakeDb } from './__fixtures__/wakeDb.js';

const plan = (patch = {}) => ({ planId: 'plan-1', userId: 'u-1', rev: 1, status: 'following', ...patch });
const ask = (patch = {}) => ({ uid: 'u-1', planId: 'plan-1', requestId: 'req-1', nowIso: '2026-12-15T15:00:00.000Z', ...patch });
const RECORD = 'ideaCheckRequests/plan-1';

beforeEach(() => { state.on = true; });

describe('requestCheck', () => {
  it('the switch off: refused before any read, and nothing is kept', async () => {
    state.on = false;
    const db = makeWakeDb({ 'ideaPlans/plan-1': plan() });
    db.runTransaction = vi.fn();
    expect(await requestCheck(db, ask())).toEqual({ ok: false, code: CHECK_REQUEST_OFF });
    expect(db.runTransaction).not.toHaveBeenCalled();
    expect(db.peek(RECORD)).toBeUndefined();
  });
  it('one write, the request\'s record; the plan is read and never written', async () => {
    const db = makeWakeDb({ 'ideaPlans/plan-1': plan() });
    const got = await requestCheck(db, ask());
    expect(got).toMatchObject({ ok: true, replay: false, request: { requestId: 'req-1', session: '2026-12-15' } });
    expect(db.log.commits.map((c) => c.map((w) => [w.op, w.path]))).toEqual([[['set', RECORD]]]);
    expect(db.peek(RECORD)).toEqual(got.record);
    expect(db.peek('ideaPlans/plan-1')).toEqual(plan());
  });
  it('a retried tap is one request: answered as stored, written once', async () => {
    const db = makeWakeDb({ 'ideaPlans/plan-1': plan() });
    await requestCheck(db, ask());
    expect(await requestCheck(db, ask({ nowIso: '2026-12-15T16:00:00.000Z' }))).toMatchObject({ ok: true, replay: true, request: { at: '2026-12-15T15:00:00.000Z' } });
    expect(db.log.commits).toHaveLength(1);
  });
  it('two requests at once: the second starts over, reads the first, and is refused; one request is kept', async () => {
    const db = makeWakeDb({ 'ideaPlans/plan-1': plan() });
    let first;
    db.beforeNextCommit(async () => { first = await requestCheck(db, ask({ requestId: 'req-a' })); });
    const second = await requestCheck(db, ask({ requestId: 'req-b' }));
    expect(first).toMatchObject({ ok: true, replay: false });
    expect(second).toEqual({ ok: false, code: 'check_request_open' });
    expect(db.peek(RECORD).open.requestId).toBe('req-a');
    expect(db.log.commits).toHaveLength(1);
  });
  it('a plan stopped while the request is being written: it starts over and is refused', async () => {
    const db = makeWakeDb({ 'ideaPlans/plan-1': plan() });
    db.beforeNextCommit(() => db.put('ideaPlans/plan-1', plan({ status: 'ended', rev: 2 })));
    expect(await requestCheck(db, ask())).toEqual({ ok: false, code: 'check_plan_ended' });
    expect(db.peek(RECORD)).toBeUndefined();
  });
  it.each([
    ['another player\'s plan', { uid: 'u-2' }, 'check_plan_not_found'], ['no such plan', { planId: 'plan-9' }, 'check_plan_not_found'],
    ['a plan id that is a path', { planId: 'a/b' }, 'check_request_invalid'], ['a request id that is not one', { requestId: 'bad id!' }, 'check_request_invalid'],
  ])('%s: refused, and nothing is written', async (_, patch, code) => {
    const db = makeWakeDb({ 'ideaPlans/plan-1': plan() });
    const before = db.everything();
    expect(await requestCheck(db, ask(patch))).toEqual({ ok: false, code });
    expect(db.everything()).toEqual(before);
  });
});
