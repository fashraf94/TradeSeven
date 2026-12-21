// api/_utils/planWakes/rules.test.js
//
// Beta task 3.1, session 1: THE DECISION FOR ONE NIGHT (rules.js), row by row, on one made-up plan. The replay
// (replay.test.js) walks 32 nights; these rows hold the rules the build prompt's section 3.4 names one at a time:
// a failed earnings read is never "nobody reports"; a wake is never written twice; a player no longer admitted is never
// woken; no wake is without a reason; a newer rule version never changes a past night's decision; the job never changes
// a plan. Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { decideNight, wakeIdsToReadOf, WAKE_HISTORY_SESSIONS, REWAKE_NO_PERIOD_SESSIONS, PLAN_FIELDS_READ } from './rules.js';
import { wakeIdOf, WAKE_REASONS, RESERVED_WAKE_REASONS } from './model.js';

const PLAN = Object.freeze({
  planId: 'p1', userId: 'u1', rev: 3, status: 'following', choice: { symbol: 'AAA', option: 'follow' },
  nextCheck: { date: '2026-12-15', rule: 'first_check' }, health: { state: 'quiet' }, known: [],
  research: { fields: { peers: { items: [{ symbol: 'BBB', from: 'research' }], dropped: [] } } },
});
const read = (...reports) => ({ state: 'read', reports });
const rep = (date, period = '2026-10-31', timing = 'AfterMarket') => ({ date, timing, period });
const deepFreeze = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); } return v; };
const input = (over = {}) => deepFreeze(structuredClone({
  night: '2026-12-15', nowIso: '2026-12-16T11:45:00.000Z', plans: [PLAN], admission: { u1: 'owner' },
  earnings: { state: 'complete', bySymbol: { AAA: read(), BBB: read() } }, requests: [], links: [], wakes: [], ...over,
}));
const decide = (over) => decideNight(input(over));
/** The store after a night's writes, as the job will apply them. */
function applied(wakes, result) {
  const store = new Map(wakes.map((w) => [w.wakeId, structuredClone(w)]));
  for (const w of result.writes) {
    if (w.op === 'create') store.set(w.wakeId, structuredClone(w.doc));
    if (w.op === 'update') store.set(w.wakeId, { ...store.get(w.wakeId), ...structuredClone(w.patch) });
  }
  return [...store.values()];
}
const close = (w, night) => ({ ...w, state: 'closed', closed: { night, checkId: `c-${night}`, at: 'x' } });
const ID = {
  check15: wakeIdOf({ planId: 'p1', reason: 'check_date', key: { date: '2026-12-15' } }),
  bbb17: wakeIdOf({ planId: 'p1', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-17' } }),
  bbb18: wakeIdOf({ planId: 'p1', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-18' } }),
  notMoved: wakeIdOf({ planId: 'p1', reason: 'not_judged', key: { code: 'check_date_not_moved' } }),
  req: wakeIdOf({ planId: 'p1', reason: 'request', key: { requestId: 'r1' } }),
};

describe('a night the calendar does not cover is refused (rule 7)', () => {
  it.each([['2026-12-25', 'night_not_a_session'], ['tonight', 'night_unreadable'], ['2028-01-03', 'calendar_missing'], ['2026-01-05', 'calendar_missing']])('%s → %s', (night, code) => {
    expect(decide({ night })).toEqual({ ok: false, code, ruleVersion: 'plan-wake/1' });
  });
});

describe('the check date', () => {
  it('due tonight: one open wake, its facts as read, the night\'s close and the rule version (rule 6, R-14)', () => {
    const r = decide();
    expect(r.plans).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'woken', reasons: ['check_date'], wakeIds: [ID.check15], since: '2026-12-15', late: false, left: [], suppressed: [] }]);
    expect(r.writes).toHaveLength(1);
    expect(r.writes[0]).toMatchObject({
      op: 'create', wakeId: ID.check15,
      doc: {
        schema: 'fantasytrades.planWake/1', wakeId: ID.check15, userId: 'u1', planId: 'p1', planRev: 3, reason: 'check_date', key: { date: '2026-12-15' },
        state: 'open', dueSession: '2026-12-15', createdNight: '2026-12-15', createdAt: '2026-12-16T11:45:00.000Z', ruleVersion: 'plan-wake/1',
        opened: { night: '2026-12-15', nightCloseIso: '2026-12-15T21:00:00.000Z', late: false, ruleVersion: 'plan-wake/1' },
        withdrawn: null, reinstated: null, closed: null,
      },
    });
    expect(r.writes[0].doc.facts).toMatchObject({ night: '2026-12-15', plan: { planId: 'p1', rev: 3, status: 'following', option: 'follow', healthState: 'quiet' }, admission: 'owner', checkDate: { date: '2026-12-15', rule: 'first_check', dueSession: '2026-12-15' } });
    expect(r.nightCloseIso).toBe('2026-12-15T21:00:00.000Z');
  });
  it('not yet due: not woken, the next date it could be, nothing written', () => {
    expect(decide({ night: '2026-12-14' })).toMatchObject({ plans: [{ outcome: 'not_woken', code: 'not_due', nextPossible: '2026-12-15' }], writes: [] });
  });
  it('a date on a holiday falls due on the next session; a date missed (a night the job did not run) is woken once, late', () => {
    const plans = [{ ...PLAN, nextCheck: { date: '2026-12-25', rule: 'interval' } }];
    expect(decide({ night: '2026-12-24', plans }).plans[0]).toMatchObject({ outcome: 'not_woken', nextPossible: '2026-12-28' });
    expect(decide({ night: '2026-12-28', plans }).writes[0].doc).toMatchObject({ dueSession: '2026-12-28', opened: { late: false } });
    const late = decide({ night: '2026-12-17' });
    expect(late.plans[0]).toMatchObject({ outcome: 'woken', since: '2026-12-17', late: true });
    expect(late.writes[0].doc).toMatchObject({ dueSession: '2026-12-15', opened: { night: '2026-12-17', late: true } });
  });
  it('a wake is never written twice: a second run of the night, and the nights it stays unanswered, write nothing', () => {
    const first = decide();
    const wakes = applied([], first);
    for (const night of ['2026-12-15', '2026-12-16', '2026-12-17']) {
      const again = decide({ night, wakes });
      expect(again.writes, night).toEqual([]);
      expect(again.plans[0], night).toMatchObject({ outcome: 'woken', reasons: ['check_date'], since: '2026-12-15' });
    }
  });
  it('a date task 3.2 closed but did not move: not judged, written once (R-6, R-10)', () => {
    const wakes = applied([], decide()).map((w) => close(w, '2026-12-15'));
    const r = decide({ night: '2026-12-16', wakes });
    expect(r.plans[0]).toEqual({ planId: 'p1', userId: 'u1', outcome: 'not_judged', code: 'check_date_not_moved', nextPossible: null });
    expect(r.writes).toEqual([expect.objectContaining({ op: 'create', wakeId: ID.notMoved, doc: expect.objectContaining({ state: 'not_judged', reason: 'not_judged', key: { code: 'check_date_not_moved' }, userId: 'u1', detail: expect.objectContaining({ closedWakeId: ID.check15 }) }) })]);
    expect(decide({ night: '2026-12-17', wakes: applied(wakes, r) }).writes).toEqual([]);
  });
});

describe('earnings: the free heads-up, the paid check after the report, and a failed read', () => {
  const peerAt = (...reports) => ({ state: 'complete', bySymbol: { AAA: read(), BBB: read(...reports) } });
  // after 3.2 answered the 15 Dec check and moved the date to 22 Dec
  const moved = [{ ...PLAN, rev: 4, nextCheck: { date: '2026-12-22', rule: 'interval' } }];
  it('a report inside the next three sessions: recorded once, `scheduled`, free; further out, nothing', () => {
    expect(decide({ night: '2026-12-11', plans: moved, earnings: peerAt(rep('2026-12-17')) }).writes).toEqual([]);
    const r = decide({ night: '2026-12-14', earnings: peerAt(rep('2026-12-17')) });
    expect(r.writes).toEqual([expect.objectContaining({ op: 'create', wakeId: ID.bbb17, doc: expect.objectContaining({ state: 'scheduled', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-17' }, dueSession: '2026-12-17', report: { date: '2026-12-17', timing: 'AfterMarket', period: '2026-10-31', rows: [rep('2026-12-17')] }, opened: null }) })]);
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due', nextPossible: '2026-12-15' });
  });
  const headsUp = () => applied([], decide({ night: '2026-12-14', earnings: peerAt(rep('2026-12-17')) }));
  const afterCheck = () => applied(headsUp(), decide({ night: '2026-12-15', wakes: headsUp(), earnings: peerAt(rep('2026-12-17')) })).map((w) => (w.wakeId === ID.check15 ? close(w, '2026-12-15') : w));
  it('a FAILED read is never "no report": the heads-up stays, nothing is withdrawn, nothing opens', () => {
    const failed = { state: 'failed', bySymbol: { AAA: { state: 'failed', reason: 'http_503' }, BBB: { state: 'failed', reason: 'http_503' } } };
    const r = decide({ night: '2026-12-15', wakes: headsUp(), earnings: failed });
    expect(r.writes.map((w) => [w.op, w.wakeId])).toEqual([['create', ID.check15]]);
    const onTheNight = decide({ night: '2026-12-17', plans: moved, wakes: afterCheck(), earnings: failed });
    expect(onTheNight.writes).toEqual([]);
    expect(onTheNight.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due', nextPossible: '2026-12-18' });
  });
  it('a counted symbol the night\'s answer does not hold is not read, never "no report": its heads-up stays, and the facts say `not_read`', () => {
    const r = decide({ night: '2026-12-15', wakes: headsUp(), earnings: { state: 'partial', bySymbol: { AAA: read() } } });
    expect(r.writes.map((w) => [w.op, w.wakeId])).toEqual([['create', ID.check15]]);
    expect(r.writes[0].doc.facts.earnings.bySymbol).toEqual({ AAA: { state: 'read', reports: [] }, BBB: { state: 'failed', reason: 'not_read' } });
  });
  it('a read with no report for the date: withdrawn, `date_gone`; a report on another date: withdrawn, `date_moved`, naming the new wake', () => {
    const gone = decide({ night: '2026-12-15', wakes: headsUp(), earnings: peerAt() });
    expect(gone.writes.find((w) => w.op === 'update')).toEqual({ op: 'update', wakeId: ID.bbb17, from: 'scheduled', patch: { state: 'withdrawn', withdrawn: { night: '2026-12-15', why: 'date_gone', replacedBy: null, ruleVersion: 'plan-wake/1' } } });
    const movedDate = decide({ night: '2026-12-15', wakes: headsUp(), earnings: peerAt(rep('2026-12-18')) });
    expect(movedDate.writes.find((w) => w.op === 'update').patch.withdrawn).toMatchObject({ why: 'date_moved', replacedBy: ID.bbb18 });
    expect(movedDate.writes.find((w) => w.wakeId === ID.bbb18).doc.state).toBe('scheduled');
  });
  it('the paid check runs on the report\'s night: the heads-up opens; a night missed or failed opens it late the next night', () => {
    const onTime = decide({ night: '2026-12-17', plans: moved, wakes: afterCheck(), earnings: peerAt(rep('2026-12-17')) });
    expect(onTime.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], since: '2026-12-17', late: false });
    expect(onTime.writes).toEqual([expect.objectContaining({ op: 'update', wakeId: ID.bbb17, from: 'scheduled', patch: expect.objectContaining({ state: 'open', opened: expect.objectContaining({ night: '2026-12-17', late: false }) }) })]);
    const late = decide({ night: '2026-12-18', plans: moved, wakes: afterCheck(), earnings: peerAt(rep('2026-12-17')) });
    expect(late.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: true });
  });
  it('a date that moves and moves back: the withdrawn wake is reinstated, found by its id (the read contract\'s first part), and the other withdrawn naming it', () => {
    const movedAway = decide({ night: '2026-12-15', wakes: headsUp(), earnings: peerAt(rep('2026-12-18')) });
    const store = applied(headsUp(), movedAway).map((w) => (w.wakeId === ID.check15 ? close(w, '2026-12-15') : w));
    const back = decideNight(input({ night: '2026-12-16', plans: moved, wakes: store, earnings: peerAt(rep('2026-12-17')) }));
    expect(back.writes).toEqual([
      { op: 'update', wakeId: ID.bbb17, from: 'withdrawn', patch: { state: 'scheduled', withdrawn: null, reinstated: { night: '2026-12-16', ruleVersion: 'plan-wake/1', after: { night: '2026-12-15', why: 'date_moved', replacedBy: ID.bbb18, ruleVersion: 'plan-wake/1' } } } },
      { op: 'update', wakeId: ID.bbb18, from: 'scheduled', patch: { state: 'withdrawn', withdrawn: { night: '2026-12-16', why: 'date_moved', replacedBy: ID.bbb17, ruleVersion: 'plan-wake/1' } } },
    ]);
    expect(back.summary.wakes.reinstated).toBe(1);
    // the withdrawn wake was never opened and is in no state the contract reads by state: only its id finds it
    expect(wakeIdsToReadOf(input({ night: '2026-12-16', plans: moved, earnings: peerAt(rep('2026-12-17')) }))).toContain(ID.bbb17);
  });
  it('a report up to five sessions back with a check since is not woken: its heads-up is withdrawn, `checked_since`', () => {
    const checkedOn18 = [...afterCheck(), { wakeId: 'other', planId: 'p1', reason: 'check_date', key: { date: '2026-12-18' }, state: 'closed', opened: { night: '2026-12-18' }, closed: { night: '2026-12-18' } }];
    const r = decide({ night: '2026-12-21', plans: moved, wakes: checkedOn18, earnings: peerAt(rep('2026-12-17')) });
    expect(r.writes).toEqual([expect.objectContaining({ wakeId: ID.bbb17, patch: expect.objectContaining({ withdrawn: expect.objectContaining({ why: 'checked_since' }) }) })]);
  });
});

describe('R-4: a moved date after the check, woken again at most once', () => {
  const own = (date, period) => ({ state: 'complete', bySymbol: { AAA: read(rep(date, period)), BBB: read() } });
  const plans = [{ ...PLAN, nextCheck: { date: '2026-12-31', rule: 'interval' } }];
  const firedOn = (date, period, closedNight = date) => {
    const id = wakeIdOf({ planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA', date } });
    return { wakeId: id, planId: 'p1', userId: 'u1', reason: 'earnings_own', key: { symbol: 'AAA', date }, state: 'closed', dueSession: date, report: { date, timing: 'AfterMarket', period }, rewakeOf: null, createdNight: date, opened: { night: date }, closed: { night: closedNight } };
  };
  it('same fiscal period, the first check before the new date: one re-wake naming the wake it repeats; a second move: spent', () => {
    const first = firedOn('2026-12-08', '2026-10-31');
    const r = decide({ night: '2026-12-10', plans, wakes: [first], earnings: own('2026-12-10', '2026-10-31') });
    expect(r.writes[0].doc).toMatchObject({ reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-10' }, state: 'open', rewakeOf: first.wakeId });
    const after = applied([first], r).map((w) => (w.key.date === '2026-12-10' ? close(w, '2026-12-10') : w));
    const again = decide({ night: '2026-12-14', plans, wakes: after, earnings: own('2026-12-14', '2026-10-31') });
    expect(again.writes).toEqual([]);
    expect(again.plans[0].suppressed).toEqual([{ symbol: 'AAA', date: '2026-12-14', code: 'earnings_rewake_spent' }]);
  });
  it('the first check ran on or after the new date: not woken again (`earnings_already_checked`)', () => {
    const first = firedOn('2026-12-08', '2026-10-31', '2026-12-10');
    const r = decide({ night: '2026-12-10', plans, wakes: [first], earnings: own('2026-12-10', '2026-10-31') });
    expect(r.writes).toEqual([]);
    expect(r.plans[0].suppressed).toEqual([{ symbol: 'AAA', date: '2026-12-10', code: 'earnings_already_checked' }]);
  });
  it('no fiscal period: at most one re-wake per plan and symbol in any ten sessions', () => {
    expect(REWAKE_NO_PERIOD_SESSIONS).toBe(10);
    const first = firedOn('2026-12-08', null);
    const r = decide({ night: '2026-12-10', plans, wakes: [first], earnings: own('2026-12-10', null) });
    expect(r.writes[0].doc.rewakeOf).toBe(first.wakeId);
    const after = applied([first], r).map((w) => (w.key.date === '2026-12-10' ? close(w, '2026-12-10') : w));
    expect(decide({ night: '2026-12-14', plans, wakes: after, earnings: own('2026-12-14', null) }).plans[0].suppressed).toEqual([{ symbol: 'AAA', date: '2026-12-14', code: 'earnings_rewake_spent' }]);
  });
  it('the history read is a quarter: a first check opened 63 sessions back is seen, 64 back is not (dates counted by hand)', () => {
    expect(WAKE_HISTORY_SESSIONS).toBe(63);
    const seen = firedOn('2026-09-16', '2026-10-31');
    const r1 = decide({ night: '2026-12-15', plans, wakes: [seen], earnings: own('2026-12-15', '2026-10-31') });
    expect(r1.writes[0].doc.rewakeOf).toBe(seen.wakeId);
    const unseen = firedOn('2026-09-15', '2026-10-31');
    const r2 = decide({ night: '2026-12-15', plans, wakes: [unseen], earnings: own('2026-12-15', '2026-10-31') });
    expect(r2.writes[0].doc.rewakeOf).toBe(null);
  });
});

describe('who is woken', () => {
  it('a player no longer admitted is never woken, and nothing is written for the plan (rule 9)', () => {
    for (const admission of [{ u1: null }, {}, { u1: 'admin' }, null]) {
      const r = decide({ admission, requests: [{ planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-15' }, recent: [] }] });
      expect(r.plans, JSON.stringify(admission)).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'not_woken', code: 'not_admitted', nextPossible: '2026-12-15' }]);
      expect(r.writes).toEqual([]);
      expect(r.summary.requests.waiting).toBe(1);
    }
    expect(decide({ admission: { u1: 'invited' } }).plans[0].outcome).toBe('woken');
  });
  it('a request joins the night\'s wake: one check, every reason; its record is closed `woken` with its wake', () => {
    const record = { planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: '2026-12-15T15:00:00.000Z', session: '2026-12-15' }, recent: [] };
    const r = decide({ requests: [record] });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['check_date', 'request'], wakeIds: [ID.check15, ID.req].sort() });
    expect(r.writes.find((w) => w.op === 'request')).toMatchObject({ planId: 'p1', from: 'r1', record: { open: null, recent: [{ requestId: 'r1', outcome: 'woken', wakeId: ID.req, night: '2026-12-15' }] } });
    expect(decide({ night: '2026-12-14', requests: [record] }).writes).toEqual([]);
  });
  it('a plan that ended: its open and scheduled wakes withdrawn, `plan_ended`; its open request closed `plan_ended`, no wake opened (R-9)', () => {
    const wakes = applied([], decide({ night: '2026-12-14', earnings: { state: 'complete', bySymbol: { AAA: read(), BBB: read(rep('2026-12-17')) } } }));
    const record = { planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-16' }, recent: [] };
    const r = decide({ plans: [{ ...PLAN, status: 'ended' }], wakes, requests: [record] });
    expect(r.plans).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'ended', withdrawn: [ID.bbb17] }]);
    expect(r.writes.map((w) => [w.op, w.op === 'update' ? w.patch.withdrawn.why : w.record?.recent?.[0]?.outcome])).toEqual([['update', 'plan_ended'], ['request', 'plan_ended']]);
  });
  it('a plan the job cannot judge is written once as `not_judged`, its code the key; never opened', () => {
    for (const [plan, code] of [
      [{ ...PLAN, nextCheck: { date: 'soon' } }, 'check_date_unreadable'],
      [{ ...PLAN, nextCheck: null }, 'check_date_unreadable'],
      [{ ...PLAN, nextCheck: { date: '2028-03-01' } }, 'check_date_outside_calendar'],
      [{ ...PLAN, research: {} }, 'peers_unreadable'],
    ]) {
      const r = decide({ plans: [plan] });
      expect(r.plans[0], code).toMatchObject({ outcome: 'not_judged', code });
      expect(r.writes.map((w) => [w.op, w.doc.state, w.doc.key])).toEqual([['create', 'not_judged', { code }]]);
      expect(decide({ plans: [plan], wakes: applied([], r) }).writes).toEqual([]);
    }
  });
});

describe('what holds on every decision', () => {
  const nights = ['2026-12-14', '2026-12-15', '2026-12-17'];
  const earnings = { state: 'complete', bySymbol: { AAA: read(rep('2026-12-17')), BBB: read(rep('2026-12-16')) } };
  it('no wake without a reason, and never a reserved one; every woken plan names at least one', () => {
    let wakes = [];
    for (const night of nights) {
      const r = decide({ night, wakes, earnings });
      for (const w of r.writes.filter((x) => x.op === 'create')) {
        expect([...WAKE_REASONS, 'not_judged']).toContain(w.doc.reason);
        expect(RESERVED_WAKE_REASONS).not.toContain(w.doc.reason);
      }
      for (const a of r.plans.filter((x) => x.outcome === 'woken')) expect(a.reasons.length).toBeGreaterThan(0);
      wakes = applied(wakes, r);
    }
  });
  it('a newer rule version never changes a past night: the same night run again under it writes nothing and answers the same', () => {
    const v1run = decide({ earnings });
    const v1 = applied([], v1run);
    const again = decideNight(input({ wakes: v1, earnings, ruleVersion: 'plan-wake/2' }));
    expect(again.writes).toEqual([]);
    expect(again.plans).toEqual(v1run.plans);
    expect(again.consulted).toEqual(v1run.consulted);
  });
  it('a newer rule version on a later night: the stored wakes are not rewritten, and a closed one is never touched', () => {
    const v1 = applied([], decide({ earnings }));
    const r = decideNight(input({ night: '2026-12-16', wakes: v1, earnings, ruleVersion: 'plan-wake/2' }));
    expect(r.writes.filter((w) => v1.some((x) => x.wakeId === w.wakeId && x.state === 'open'))).toEqual([]);
    const closed = v1.map((w) => close(w, '2026-12-15'));
    const r2 = decideNight(input({ night: '2026-12-16', plans: [{ ...PLAN, nextCheck: { date: '2026-12-22' } }], wakes: closed, earnings, ruleVersion: 'plan-wake/2' }));
    for (const w of r2.writes) expect(closed.some((x) => x.wakeId === w.wakeId && w.op === 'update')).toBe(false);
    expect(r2.ruleVersion).toBe('plan-wake/2');
  });
  it('the job never changes a plan: its input is frozen, and its writes are wake documents and request records only', () => {
    const r = decide({ earnings, requests: [{ planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-15' }, recent: [] }] });
    // the check date (open), two heads-ups (AAA 17 Dec, BBB 16 Dec: inside the three sessions to 18 Dec), the request's wake, its record
    expect(r.writes.map((w) => w.op).sort()).toEqual(['create', 'create', 'create', 'create', 'request']);
    for (const w of r.writes) expect(Object.keys(w).sort()).toEqual(w.op === 'request' ? ['from', 'op', 'planId', 'record'] : ['doc', 'op', 'wakeId']);
    expect(PLAN_FIELDS_READ).toEqual(['planId', 'userId', 'rev', 'status', 'choice', 'nextCheck', 'health', 'known', 'research.fields.peers']);
  });
  it('the summary carries counts, never a player\'s or a plan\'s id', () => {
    const r = decide({ earnings });
    expect(JSON.stringify(r.summary)).not.toMatch(/p1|u1|AAA|BBB/);
    expect(r.summary).toMatchObject({ plans: { read: 1, considered: 1, woken: 1 }, wokenBy: { check_date: 1 }, wakes: { created: { open: 1, scheduled: 2, not_judged: 0 } } });
  });
  it('the read contract: wakeIdsToReadOf names the ids the decision looks up, whatever the store holds', () => {
    const ids = wakeIdsToReadOf(input({ earnings, requests: [{ planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-15' }, recent: [] }] }));
    const aaa17 = wakeIdOf({ planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-17' } });
    const bbb16 = wakeIdOf({ planId: 'p1', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-16' } });
    expect(ids).toEqual([ID.check15, ID.notMoved, ID.req, aaa17, bbb16].sort());
  });
});
