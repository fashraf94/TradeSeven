// api/_utils/planWakes/requests.test.js
//
// Beta task 3.1, the founder's ruling R-9 (Phase 0 Q8): "check now", the request's model. Codes only.

import { describe, it, expect } from 'vitest';
import {
  checkRequestOf, requestSessionOf, openRequestDueOn, requestClosedRecordOf,
  CHECK_REQUEST_CODES, CHECK_REQUEST_GAP_SESSIONS, CHECK_REQUEST_RECENT_MAX,
} from './requests.js';

const PLAN = { planId: 'p1', userId: 'u1', status: 'following' };
const ask = (over = {}) => checkRequestOf({ uid: 'u1', planId: 'p1', requestId: 'r1', nowIso: '2026-12-15T15:00:00.000Z', plan: PLAN, record: null, ...over });
const recordWith = ({ open = null, recent = [] } = {}) => ({ schema: 'fantasytrades.checkRequest/1', planId: 'p1', userId: 'u1', open, recent, updatedAt: 'x' });

describe('the request\'s session', () => {
  it('its US Eastern day when a session, else the next one', () => {
    expect(requestSessionOf('2026-12-15T15:00:00.000Z')).toBe('2026-12-15');
    expect(requestSessionOf('2026-12-15T03:00:00.000Z')).toBe('2026-12-14'); // 10 PM ET the evening before
    expect(requestSessionOf('2026-12-12T15:00:00.000Z')).toBe('2026-12-14'); // a Saturday
    expect(requestSessionOf('2026-11-26T15:00:00.000Z')).toBe('2026-11-27'); // Thanksgiving
    expect(requestSessionOf('2028-03-01T15:00:00.000Z')).toBe(null);
  });
});

describe('checkRequestOf', () => {
  it('the codes', () => {
    expect(CHECK_REQUEST_CODES).toEqual(['check_plan_not_found', 'check_plan_ended', 'check_request_open', 'check_request_too_soon', 'check_request_invalid']);
    expect([CHECK_REQUEST_GAP_SESSIONS, CHECK_REQUEST_RECENT_MAX]).toEqual([5, 10]);
  });
  it('a first request: open, at its session, the owner on the record', () => {
    expect(ask()).toEqual({
      ok: true, replay: false, request: { requestId: 'r1', at: '2026-12-15T15:00:00.000Z', session: '2026-12-15' },
      record: { schema: 'fantasytrades.checkRequest/1', planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: '2026-12-15T15:00:00.000Z', session: '2026-12-15' }, recent: [], updatedAt: '2026-12-15T15:00:00.000Z' },
    });
  });
  it.each([
    ['a malformed request id', { requestId: 'r 1' }, 'check_request_invalid'],
    ['a malformed plan id', { planId: '../p1' }, 'check_request_invalid'],
    ['no plan', { plan: null }, 'check_plan_not_found'],
    ['another player\'s plan (the same answer as a missing one)', { uid: 'u2' }, 'check_plan_not_found'],
    ['a record of another player', { record: { ...recordWith(), userId: 'u2' } }, 'check_plan_not_found'],
    ['a plan that ended', { plan: { ...PLAN, status: 'ended' } }, 'check_plan_ended'],
    ['a request already open', { record: recordWith({ open: { requestId: 'r0', at: 'x', session: '2026-12-14' } }) }, 'check_request_open'],
  ])('%s: %s', (_, over, code) => {
    expect(ask(over)).toEqual({ ok: false, code });
  });
  it('one a plan in any five sessions: too soon names the first session allowed (counted by hand across a weekend)', () => {
    const record = recordWith({ recent: [{ requestId: 'r0', at: 'x', session: '2026-12-01', outcome: 'woken', wakeId: 'w', night: '2026-12-01' }] });
    expect(ask({ record, nowIso: '2026-12-07T15:00:00.000Z' })).toEqual({ ok: false, code: 'check_request_too_soon', allowedFrom: '2026-12-08' });
    expect(ask({ record, nowIso: '2026-12-08T15:00:00.000Z' })).toMatchObject({ ok: true, replay: false, request: { session: '2026-12-08' } });
  });
  it('the same request id again is the same request, answered as stored (a retried tap), even after the plan ended', () => {
    const open = { requestId: 'r1', at: '2026-12-15T15:00:00.000Z', session: '2026-12-15' };
    expect(ask({ record: recordWith({ open }), nowIso: '2026-12-15T16:00:00.000Z' })).toMatchObject({ ok: true, replay: true, request: open });
    const done = { ...open, outcome: 'woken', wakeId: 'w', night: '2026-12-15' };
    expect(ask({ record: recordWith({ recent: [done] }), plan: { ...PLAN, status: 'ended' } })).toMatchObject({ ok: true, replay: true, request: done });
  });
  it('a request time the calendar does not hold throws (no route sends one)', () => {
    expect(() => ask({ nowIso: '2028-03-01T15:00:00.000Z' })).toThrow(TypeError);
  });
});

describe('the record after the night', () => {
  const open = { requestId: 'r1', at: '2026-12-15T15:00:00.000Z', session: '2026-12-15' };
  it('a request is due on the night of its session or after', () => {
    expect(openRequestDueOn(recordWith({ open }), '2026-12-14')).toBe(null);
    expect(openRequestDueOn(recordWith({ open }), '2026-12-15')).toEqual(open);
    expect(openRequestDueOn(recordWith(), '2026-12-15')).toBe(null);
  });
  it('closed `woken` with its wake, or `plan_ended` with none; newest first, ten kept', () => {
    const recent = Array.from({ length: 10 }, (_, i) => ({ requestId: `old${i}` }));
    const closed = requestClosedRecordOf(recordWith({ open, recent }), { night: '2026-12-15', outcome: 'woken', wakeId: 'w1', nowIso: 'now' });
    expect(closed.open).toBe(null);
    expect(closed.recent).toHaveLength(10);
    expect(closed.recent[0]).toEqual({ ...open, outcome: 'woken', wakeId: 'w1', night: '2026-12-15', ruleVersion: 'plan-wake/1' });
    expect(requestClosedRecordOf(recordWith({ open }), { night: '2026-12-15', outcome: 'woken', wakeId: 'w1', nowIso: 'now', ruleVersion: 'plan-wake/2' }).recent[0].ruleVersion).toBe('plan-wake/2');
    expect(closed.recent.at(-1)).toEqual({ requestId: 'old8' });
    expect(requestClosedRecordOf(recordWith({ open }), { night: '2026-12-15', outcome: 'plan_ended', nowIso: 'now' }).recent[0]).toMatchObject({ outcome: 'plan_ended', wakeId: null });
    expect(() => requestClosedRecordOf(recordWith(), { night: '2026-12-15', outcome: 'woken', nowIso: 'now' })).toThrow(TypeError);
    expect(() => requestClosedRecordOf(recordWith({ open }), { night: '2026-12-15', outcome: 'done', nowIso: 'now' })).toThrow(TypeError);
  });
});
