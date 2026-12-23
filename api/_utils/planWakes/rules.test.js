// api/_utils/planWakes/rules.test.js
//
// Beta task 3.1, session 1: THE DECISION FOR ONE NIGHT (rules.js), row by row, on one made-up plan. The replay
// (replay.test.js) walks 32 nights; these rows hold the rules the build prompt's section 3.4 names one at a time:
// a failed earnings read is never "nobody reports"; a wake is never written twice; a player no longer admitted is never
// woken; no wake is without a reason; a newer rule version never changes a past night's decision; the job never changes
// a plan. Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { decideNight, wakeIdsToReadOf, changesOf, planMadeSessionOf, WAKE_HISTORY_SESSIONS, REWAKE_NO_PERIOD_SESSIONS, PLAN_FIELDS_READ, WAKE_FIELDS_READ, SUPPRESSED_CODES, BEFORE_PLAN_CODES } from './rules.js';
import { wakeIdOf, WAKE_REASONS, RESERVED_WAKE_REASONS, WITHDRAWN_CODES } from './model.js';

const PLAN = Object.freeze({
  // made on 16 Nov 2026, before every report these rows read (the D-10 ruling)
  planId: 'p1', userId: 'u1', rev: 3, createdAt: '2026-11-16T15:00:00.000Z', status: 'following', choice: { symbol: 'AAA', option: 'follow' },
  nextCheck: { date: '2026-12-15', rule: 'first_check' }, health: { state: 'quiet' }, known: [],
  research: { fields: { peers: { items: [{ symbol: 'BBB', from: 'research' }], dropped: [] } } },
});
const read = (...reports) => ({ state: 'read', reports });
const rep = (date, period = '2026-10-31', timing = 'AfterMarket') => ({ date, timing, period });
const deepFreeze = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); } return v; };
const input = (over = {}) => deepFreeze(structuredClone({
  night: '2026-12-15', nowIso: '2026-12-16T11:45:00.000Z', plans: [PLAN], admission: { u1: 'owner' },
  earnings: { state: 'complete', bySymbol: { AAA: read(), BBB: read() } }, requests: [], peerMap: { linkIds: [], dueLinkIds: [] }, wakes: [], ...over,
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
  req: wakeIdOf({ planId: 'p1', reason: 'request', key: { requestId: 'r1', session: '2026-12-15' } }),
};

describe('a night the calendar does not cover is refused (rule 7)', () => {
  it.each([['2026-12-25', 'night_not_a_session'], ['tonight', 'night_unreadable'], ['2028-01-03', 'calendar_missing'], ['2026-01-05', 'calendar_missing']])('%s → %s', (night, code) => {
    expect(decide({ night })).toEqual({ ok: false, code, ruleVersion: 'plan-wake/2' });
  });
  it('a night handed no readable peer map is refused, `peer_map_unreadable`: its map peers cannot be judged', () => {
    for (const peerMap of [undefined, null, { linkIds: [] }, { linkIds: ['L-1'], dueLinkIds: ['L-2'] }]) {
      expect(decide({ peerMap }), JSON.stringify(peerMap)).toEqual({ ok: false, code: 'peer_map_unreadable', ruleVersion: 'plan-wake/2' });
    }
  });
});

describe('the check date', () => {
  it('due tonight: one open wake, its facts as read, the night\'s close and the rule version (rule 6, R-14)', () => {
    const r = decide();
    expect(r.plans).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'woken', reasons: ['check_date'], wakeIds: [ID.check15], nightCloseIso: '2026-12-15T21:00:00.000Z', since: '2026-12-15', late: false, left: [], suppressed: [] }]);
    expect(r.writes).toHaveLength(1);
    expect(r.writes[0]).toMatchObject({
      op: 'create', planId: 'p1', planRev: 3, wakeId: ID.check15,
      doc: {
        schema: 'fantasytrades.planWake/1', wakeId: ID.check15, userId: 'u1', planId: 'p1', planRev: 3, reason: 'check_date', key: { date: '2026-12-15' },
        state: 'open', dueSession: '2026-12-15', createdNight: '2026-12-15', createdAt: '2026-12-16T11:45:00.000Z', ruleVersion: 'plan-wake/2',
        opened: { night: '2026-12-15', nightCloseIso: '2026-12-15T21:00:00.000Z', late: false, ruleVersion: 'plan-wake/2' },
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

describe('D-10: an earnings wake, late or on time, needs the report\'s session to be on or after the session the plan was made', () => {
  // the plan's next check is far off, so only the report could wake it; the night is Tue 15 Dec 2026
  const madeAt = (createdAt, over = {}) => [{ ...PLAN, createdAt, nextCheck: { date: '2026-12-31', rule: 'interval' }, ...over }];
  const peer = (...reports) => ({ state: 'complete', bySymbol: { AAA: read(), BBB: read(...reports) } });
  const lateOf = (createdAt, date) => decide({ plans: madeAt(createdAt), earnings: peer(rep(date)) });
  it.each([
    // the plan was made, the report's date, is it woken late
    ['a week after the report', '2026-12-14T15:00:00.000Z', '2026-12-08', false],
    ['the session after the report', '2026-12-10T15:00:00.000Z', '2026-12-09', false],
    ['on the report\'s own session', '2026-12-09T15:00:00.000Z', '2026-12-09', true],
    ['the session before the report', '2026-12-08T15:00:00.000Z', '2026-12-09', true],
    ['9 PM Eastern on the report\'s session (already the next day by UTC)', '2026-12-10T02:00:00.000Z', '2026-12-09', true],
    ['12:30 AM Eastern the day after the report', '2026-12-10T05:30:00.000Z', '2026-12-09', false],
    ['on the Saturday after a Friday report (the session it was made is Monday)', '2026-12-12T18:00:00.000Z', '2026-12-11', false],
    ['on the Friday before a Saturday report (due Monday)', '2026-12-11T18:00:00.000Z', '2026-12-12', true],
    ['on the Sunday after a Saturday report: both belong to Monday\'s session', '2026-12-13T18:00:00.000Z', '2026-12-12', true],
  ])('made %s', (_name, createdAt, date, woken) => {
    const r = lateOf(createdAt, date);
    if (woken) {
      expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: true, suppressed: [] });
      expect(r.writes.map((w) => [w.op, w.doc.state, w.doc.opened.late])).toEqual([['create', 'open', true]]);
    } else {
      expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due', suppressed: [{ symbol: 'BBB', date, code: 'earnings_before_plan' }] });
      expect(r.writes).toEqual([]);
      expect(r.summary.earnings.suppressed).toEqual({ earnings_before_plan: 1 });
    }
  });
  it('its facts carry when the plan was made and the session that is, so a second reader can rebuild it (rule 6)', () => {
    expect(lateOf('2026-12-12T18:00:00.000Z', '2026-12-14').writes[0].doc.facts.plan).toEqual({
      planId: 'p1', rev: 3, createdAt: '2026-12-12T18:00:00.000Z', madeSession: '2026-12-14', status: 'following', option: 'follow', healthState: 'quiet',
    });
  });
  it.each([['missing', undefined], ['null', null], ['words', 'last week'], ['a bare day', '2026-12-01'], ['a number', 1765000000000], ['a year the calendar does not hold', '2025-12-01T15:00:00.000Z']])('when the plan was made cannot be read (%s): no late wake, said under its own code, never guessed (rule 7)', (_name, createdAt) => {
    const r = lateOf(createdAt, '2026-12-09');
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', suppressed: [{ symbol: 'BBB', date: '2026-12-09', code: 'plan_made_unreadable' }] });
    expect(r.writes).toEqual([]);
    expect(r.summary.earnings.suppressed).toEqual({ plan_made_unreadable: 1 });
    expect(planMadeSessionOf({ createdAt })).toBe(null);
  });
  it('on the report\'s own night too (the founder\'s answer of 22 Dec 2026): a plan made after midnight Eastern, before that morning\'s run, gets no check for the session before', () => {
    // made at 4 AM Central on Wed 16 Dec, before that morning's run for Tue 15 Dec's night
    const r = lateOf('2026-12-16T10:00:00.000Z', '2026-12-15');
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due', suppressed: [{ symbol: 'BBB', date: '2026-12-15', code: 'earnings_before_plan' }] });
    expect(r.writes).toEqual([]);
    expect(r.summary.earnings.suppressed).toEqual({ earnings_before_plan: 1 });
  });
  it('on its own night, when the plan was made cannot be read: not woken, under its own code', () => {
    const r = lateOf('last week', '2026-12-15');
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', suppressed: [{ symbol: 'BBB', date: '2026-12-15', code: 'plan_made_unreadable' }] });
    expect(r.writes).toEqual([]);
  });
  it('a report on the session the plan was made still pays on its own night: made that day, or in the small hours before it', () => {
    expect(lateOf('2026-12-15T15:00:00.000Z', '2026-12-15').plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: false, suppressed: [] });
    // made at 4 AM Central on Wed 16 Dec: a free heads-up for that day's report from Tue 15 Dec's night, paid on its own
    const small = '2026-12-16T10:00:00.000Z';
    const heads = applied([], lateOf(small, '2026-12-16'));
    expect(heads.map((w) => [w.key.date, w.state])).toEqual([['2026-12-16', 'scheduled']]);
    const r = decide({ night: '2026-12-16', plans: madeAt(small), wakes: heads, earnings: peer(rep('2026-12-16')) });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: false });
  });
  it('a stored wake of the report, made while its session was still ahead, opens on its own night whatever `createdAt` says: still scheduled, or withdrawn and listed again', () => {
    const heads = applied([], decide({ night: '2026-12-11', plans: madeAt('2026-12-10T15:00:00.000Z'), earnings: peer(rep('2026-12-15')) }));
    expect(heads.map((w) => w.state)).toEqual(['scheduled']);
    const gone = applied(heads, decide({ night: '2026-12-14', plans: madeAt('2026-12-10T15:00:00.000Z'), wakes: heads, earnings: peer() }));
    expect(gone.map((w) => w.state)).toEqual(['withdrawn']);
    for (const wakes of [heads, gone]) {
      expect(decide({ plans: madeAt(null), wakes, earnings: peer(rep('2026-12-15')) }).plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: false, suppressed: [] });
    }
  });
  it('a check date and a request already past are still woken late: the ruling is about reports', () => {
    const r = decide({ plans: madeAt('2026-12-14T15:00:00.000Z', { nextCheck: { date: '2026-12-10', rule: 'interval' } }), requests: [{ planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-11' }, recent: [] }] });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['check_date', 'request'], late: true });
  });
  it('a heads-up stored for the report is opened late whatever `createdAt` says: it was made while the report was still ahead', () => {
    const heads = applied([], decide({ night: '2026-12-08', plans: madeAt('2026-12-07T15:00:00.000Z'), earnings: peer(rep('2026-12-10')) }));
    expect(heads.map((w) => w.state)).toEqual(['scheduled']);
    const r = decide({ plans: madeAt(null), wakes: heads, earnings: peer(rep('2026-12-10')) });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: true });
  });
  it('its codes withdraw nothing: they are not R-4\'s, and no wake is withdrawn with them', () => {
    expect(BEFORE_PLAN_CODES).toEqual(['earnings_before_plan', 'plan_made_unreadable']);
    for (const code of BEFORE_PLAN_CODES) {
      expect(SUPPRESSED_CODES).not.toContain(code);
      expect(WITHDRAWN_CODES).not.toContain(code);
    }
  });
});

describe('changesOf: what a list of writes changes, by kind (the summary\'s `changes`, and what the store really applied)', () => {
  it('each kind counted once, by hand', () => {
    const create = (state) => ({ op: 'create', doc: { state } });
    const update = (patch) => ({ op: 'update', patch });
    expect(changesOf([
      create('scheduled'), create('open'), create('open'), create('not_judged'),
      update({ state: 'open', opened: {} }), update({ state: 'open', withdrawn: null, reinstated: { night: 'n' } }), update({ state: 'scheduled', withdrawn: null, reinstated: { night: 'n' } }),
      update({ state: 'withdrawn', withdrawn: { why: 'date_moved' } }), update({ state: 'withdrawn', withdrawn: { why: 'date_moved' } }), update({ state: 'withdrawn', withdrawn: { why: 'plan_ended' } }),
      { op: 'request', record: { recent: [{ outcome: 'woken' }, { outcome: 'plan_ended' }] } }, { op: 'request', record: { recent: [{ outcome: 'plan_ended' }] } },
      update({ datesRead: [] }), update({ datesRead: [] }),
    ])).toEqual({ created: { scheduled: 1, open: 2, not_judged: 1 }, opened: 1, reinstated: 2, withdrawn: { date_moved: 2, plan_ended: 1 }, noted: 2, requests: { woken: 1, closedPlanEnded: 1 }, writes: 14 });
    expect(changesOf([])).toEqual({ created: { scheduled: 0, open: 0, not_judged: 0 }, opened: 0, reinstated: 0, withdrawn: {}, noted: 0, requests: { woken: 0, closedPlanEnded: 0 }, writes: 0 });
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
    expect(gone.writes.find((w) => w.op === 'update')).toEqual({
      op: 'update', planId: 'p1', planRev: 3, wakeId: ID.bbb17, from: 'scheduled',
      patch: { state: 'withdrawn', withdrawn: { night: '2026-12-15', why: 'date_gone', replacedBy: null, checkedBy: null, detail: { symbol: 'BBB', answer: { state: 'read', reports: [] }, window: { from: '2026-12-08', to: '2027-01-07' } }, ruleVersion: 'plan-wake/2' }, datesRead: [{ night: '2026-12-14', dates: ['2026-12-17'] }, { night: '2026-12-15', dates: [] }] },
    });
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
    // the withdrawals first (2a), then each listed report (2b): R-4's test runs on the reinstatement too
    expect(back.writes).toEqual([
      { op: 'update', planId: 'p1', planRev: 4, wakeId: ID.bbb18, from: 'scheduled', patch: { state: 'withdrawn', withdrawn: { night: '2026-12-16', why: 'date_moved', replacedBy: ID.bbb17, checkedBy: null, detail: { symbol: 'BBB', answer: read(rep('2026-12-17')), window: { from: '2026-12-09', to: '2027-01-08' } }, ruleVersion: 'plan-wake/2' }, datesRead: [{ night: '2026-12-15', dates: ['2026-12-18'] }, { night: '2026-12-16', dates: ['2026-12-17'] }] } },
      { op: 'update', planId: 'p1', planRev: 4, wakeId: ID.bbb17, from: 'withdrawn', patch: { state: 'scheduled', rewakeOf: null, rewakeOfNight: null, withdrawn: null, reinstated: { night: '2026-12-16', ruleVersion: 'plan-wake/2', after: { night: '2026-12-15', why: 'date_moved' }, facts: expect.objectContaining({ night: '2026-12-16', plan: expect.objectContaining({ rev: 4 }) }) }, datesRead: [{ night: '2026-12-14', dates: ['2026-12-17'] }, { night: '2026-12-15', dates: ['2026-12-18'] }, { night: '2026-12-16', dates: ['2026-12-17'] }] } },
    ]);
    expect(back.summary.changes.reinstated).toBe(1);
    // the withdrawn wake was never opened and is in no state the contract reads by state: only its id finds it
    expect(wakeIdsToReadOf(input({ night: '2026-12-16', plans: moved, earnings: peerAt(rep('2026-12-17')) }))).toContain(ID.bbb17);
  });
  it('a report up to five sessions back with a check since is not woken: its heads-up is withdrawn, `checked_since`', () => {
    const checkedOn18 = [...afterCheck(), { wakeId: 'other', planId: 'p1', reason: 'check_date', key: { date: '2026-12-18' }, state: 'closed', opened: { night: '2026-12-18' }, closed: { night: '2026-12-18' } }];
    const r = decide({ night: '2026-12-21', plans: moved, wakes: checkedOn18, earnings: peerAt(rep('2026-12-17')) });
    expect(r.writes).toEqual([expect.objectContaining({ wakeId: ID.bbb17, patch: expect.objectContaining({ withdrawn: expect.objectContaining({ why: 'checked_since', checkedBy: { wakeId: 'other', night: '2026-12-18', closedNight: '2026-12-18' } }) }) })]);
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

describe('every date an earnings wake has read, with the night it was read (the founder\'s answer of 22 Dec 2026)', () => {
  const plans = [{ ...PLAN, nextCheck: { date: '2026-12-31', rule: 'interval' } }];
  const bbb = (...dates) => ({ state: 'complete', bySymbol: { AAA: read(), BBB: read(...dates.map((d) => rep(d))) } });
  const on = (night, ...dates) => ({ night, dates });
  /** Nights in order, [night, earnings]; nothing is closed. */
  function walk(steps, wakes = []) {
    const out = [];
    for (const [night, earnings] of steps) {
      const r = decide({ night, plans, earnings, wakes });
      wakes = applied(wakes, r);
      out.push(r);
    }
    return { out, wakes };
  }
  const bbb17 = (wakes) => wakes.find((w) => w.wakeId === ID.bbb17);
  it('made with its first night; on a night nothing else changes, that night is added and nothing else; the same night again adds nothing', () => {
    const { out, wakes } = walk([['2026-12-14', bbb('2026-12-17')], ['2026-12-15', bbb('2026-12-17')]]);
    expect(out[0].writes[0].doc.datesRead).toEqual([on('2026-12-14', '2026-12-17')]);
    expect(out[1].writes).toEqual([{ op: 'update', planId: 'p1', planRev: 3, wakeId: ID.bbb17, from: 'scheduled', patch: { datesRead: [on('2026-12-14', '2026-12-17'), on('2026-12-15', '2026-12-17')] } }]);
    expect(out[1].summary.changes).toMatchObject({ opened: 0, reinstated: 0, withdrawn: {}, noted: 1, writes: 1 });
    expect(out[1].plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due' });
    expect(decide({ night: '2026-12-15', plans, wakes, earnings: bbb('2026-12-17') }).writes).toEqual([]);
  });
  it('withdrawn, then reinstated: every date it was moved to is kept, with its night, though the withdrawal\'s own trace is gone', () => {
    // 29 and 28 Dec are past the three-session look-ahead: no other wake holds them
    const { out, wakes } = walk([['2026-12-14', bbb('2026-12-17')], ['2026-12-15', bbb('2026-12-29')], ['2026-12-16', bbb('2026-12-28')], ['2026-12-17', bbb('2026-12-17')]]);
    expect(out[1].writes.map((w) => [w.op, w.patch.state, w.patch.withdrawn?.why])).toEqual([['update', 'withdrawn', 'date_moved']]);
    expect(out[2].writes.map((w) => [w.op, w.from, Object.keys(w.patch)])).toEqual([['update', 'withdrawn', ['datesRead']]]);
    expect(wakes).toHaveLength(1);
    expect(bbb17(wakes)).toMatchObject({
      state: 'open', withdrawn: null, reinstated: { night: '2026-12-17', after: { night: '2026-12-15', why: 'date_moved' } },
      datesRead: [on('2026-12-14', '2026-12-17'), on('2026-12-15', '2026-12-29'), on('2026-12-16', '2026-12-28'), on('2026-12-17', '2026-12-17')],
    });
  });
  it('a night its symbol was not read, or read as unknown, has no entry; a night the schedule lists no date is an empty one', () => {
    const not = (answer) => ({ state: 'partial', bySymbol: { AAA: read(), BBB: answer } });
    const { out, wakes } = walk([['2026-12-14', bbb('2026-12-17')], ['2026-12-15', not({ state: 'failed', reason: 'http_503' })], ['2026-12-16', not({ state: 'unknown', reason: 'vendor_code_unknown' })], ['2026-12-17', bbb()], ['2026-12-18', bbb()]]);
    expect([out[1].writes, out[2].writes]).toEqual([[], []]);
    expect(bbb17(wakes).datesRead).toEqual([on('2026-12-14', '2026-12-17'), on('2026-12-17'), on('2026-12-18')]);
  });
  it('one night read twice with two answers (a run cut off, the vendor changed since): both are kept', () => {
    const { wakes } = walk([['2026-12-14', bbb('2026-12-17')], ['2026-12-15', bbb('2026-12-17')], ['2026-12-15', bbb('2026-12-18')], ['2026-12-15', bbb('2026-12-18')]]);
    expect(bbb17(wakes)).toMatchObject({ state: 'withdrawn', datesRead: [on('2026-12-14', '2026-12-17'), on('2026-12-15', '2026-12-17'), on('2026-12-15', '2026-12-18')] });
  });
  it('a partial night\'s second run adds only what the first did not read', () => {
    const both = { state: 'complete', bySymbol: { AAA: read(rep('2026-12-17')), BBB: read(rep('2026-12-17')) } };
    const half = { state: 'partial', bySymbol: { AAA: read(rep('2026-12-17')), BBB: { state: 'failed', reason: 'timeout' } } };
    const { out, wakes } = walk([['2026-12-14', both], ['2026-12-15', half], ['2026-12-15', both]]);
    expect(out.slice(1).map((r) => r.writes.map((w) => wakes.find((x) => x.wakeId === w.wakeId).key.symbol))).toEqual([['AAA'], ['BBB']]);
    for (const w of wakes) expect(w.datesRead).toEqual([on('2026-12-14', '2026-12-17'), on('2026-12-15', '2026-12-17')]);
  });
  it('open and unanswered it goes on reading, until its own date is five sessions past: 14 to 24 Dec, and not 28 Dec', () => {
    const nights = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28'];
    const { out, wakes } = walk(nights.map((n) => [n, bbb('2026-12-17')]));
    expect(bbb17(wakes)).toMatchObject({ state: 'open', datesRead: nights.slice(0, 9).map((n) => on(n, '2026-12-17')) });
    expect(out[9].writes).toEqual([]);
  });
  it('closed by its check, it is never written again', () => {
    const { wakes } = walk([['2026-12-16', bbb('2026-12-17')], ['2026-12-17', bbb('2026-12-17')]]);
    expect(decide({ night: '2026-12-18', plans, wakes: wakes.map((w) => close(w, '2026-12-17')), earnings: bbb('2026-12-29') }).writes).toEqual([]);
  });
  it('the dates are those of the read\'s window, each once, in order', () => {
    const earnings = { state: 'complete', bySymbol: { AAA: read(), BBB: read(rep('2026-12-18'), rep('2026-12-17'), rep('2026-12-17', '2026-09-30'), rep('2027-03-01'), rep('2026-12-01')) } };
    for (const w of decide({ night: '2026-12-14', plans, earnings }).writes) expect(w.doc.datesRead).toEqual([on('2026-12-14', '2026-12-17', '2026-12-18')]);
  });
  it('a night the wake is withdrawn for another reason, its symbol not read, adds none: the plan ended; the peer is left out', () => {
    const { wakes } = walk([['2026-12-14', bbb('2026-12-17')]]);
    const ended = decide({ night: '2026-12-15', plans: [{ ...plans[0], status: 'ended' }], wakes, earnings: bbb('2026-12-18') });
    const noPeer = decide({ night: '2026-12-15', plans: [{ ...plans[0], research: { fields: { peers: { items: [], dropped: [] } } } }], wakes, earnings: bbb('2026-12-18') });
    expect([ended, noPeer].map((r) => r.writes.map((w) => [w.patch.withdrawn.why, 'datesRead' in w.patch]))).toEqual([[['plan_ended', false]], [['peer_left_out', false]]]);
  });
  it('a check date\'s wake and a request\'s read no schedule: they carry none', () => {
    const r = decide({ requests: [{ planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-15' }, recent: [] }] });
    expect(r.writes.filter((w) => w.op === 'create').map((w) => [w.doc.reason, w.doc.datesRead])).toEqual([['check_date', null], ['request', null]]);
  });
});

describe('a re-check carries the night its first wake was checked, beside that wake\'s id (the founder\'s answer of 22 Dec 2026)', () => {
  const plans = [{ ...PLAN, nextCheck: { date: '2026-12-31', rule: 'interval' } }];
  const bbb = (...dates) => ({ state: 'complete', bySymbol: { AAA: read(), BBB: read(...dates.map((d) => rep(d))) } });
  const bbbId = (date) => wakeIdOf({ planId: 'p1', reason: 'earnings_peer', key: { symbol: 'BBB', date } });
  it('the night that check ran: not the night the first wake opened, and not tonight', () => {
    const first = { wakeId: bbbId('2026-12-08'), planId: 'p1', userId: 'u1', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-08' }, state: 'closed', dueSession: '2026-12-08', report: { date: '2026-12-08', timing: 'AfterMarket', period: '2026-10-31' }, rewakeOf: null, opened: { night: '2026-12-08' }, closed: { night: '2026-12-09' } };
    expect(decide({ night: '2026-12-10', plans, wakes: [first], earnings: bbb('2026-12-10') }).writes[0].doc).toMatchObject({ state: 'open', rewakeOf: first.wakeId, rewakeOfNight: '2026-12-09' });
  });
  it('a wake that repeats no other carries neither', () => {
    expect(decide({ night: '2026-12-14', plans, earnings: bbb('2026-12-17') }).writes[0].doc).toMatchObject({ rewakeOf: null, rewakeOfNight: null });
  });
  it('a heads-up made while the first check is still owed has none yet; opened, it has the night that check ran', () => {
    const w16 = applied([], decide({ night: '2026-12-16', plans, earnings: bbb('2026-12-16') }));
    const w17 = applied(w16, decide({ night: '2026-12-17', plans, wakes: w16, earnings: bbb('2026-12-18') }));
    expect(w17.find((w) => w.wakeId === ID.bbb18)).toMatchObject({ state: 'scheduled', rewakeOf: bbbId('2026-12-16'), rewakeOfNight: null });
    const checked = w17.map((w) => (w.state === 'open' ? close(w, '2026-12-17') : w));
    const r = decide({ night: '2026-12-18', plans, wakes: checked, earnings: bbb('2026-12-18') });
    expect(r.writes[0]).toMatchObject({ wakeId: ID.bbb18, patch: { state: 'open', rewakeOf: bbbId('2026-12-16'), rewakeOfNight: '2026-12-17' } });
  });
  /** A heads-up for 17 Dec that another reason's check, opened 18 Dec, answered; withdrawn `checked_since` on `night`. */
  const answeredBy = (closedNight, night) => {
    const heads = applied([], decide({ night: '2026-12-14', plans, earnings: bbb('2026-12-17') }));
    const other = { wakeId: 'other', planId: 'p1', reason: 'check_date', key: { date: '2026-12-18' }, state: closedNight ? 'closed' : 'open', opened: { night: '2026-12-18' }, closed: closedNight ? { night: closedNight } : null };
    return applied([...heads, other], decide({ night, plans, wakes: [...heads, other], earnings: bbb('2026-12-17') }));
  };
  it.each([
    ['the night it opened', '2026-12-18', '2026-12-21', '2026-12-22'],
    ['a night later', '2026-12-21', '2026-12-22', '2026-12-23'],
  ])('its first wake was a heads-up another check answered, and that check ran %s: the night it ran', (_name, ran, withdrawnOn, newDate) => {
    const wakes = answeredBy(ran, withdrawnOn);
    expect(wakes.find((w) => w.wakeId === ID.bbb17).withdrawn).toMatchObject({ why: 'checked_since', checkedBy: { wakeId: 'other', night: '2026-12-18', closedNight: ran } });
    expect(decide({ night: newDate, plans, wakes, earnings: bbb(newDate) }).writes[0].doc).toMatchObject({ state: 'open', rewakeOf: ID.bbb17, rewakeOfNight: ran });
  });
  it('…and that check was still owed when the heads-up was withdrawn: read from its own wake once closed; when that wake is no longer read, none, never a guess', () => {
    const wakes = answeredBy(null, '2026-12-21');
    expect(wakes.find((w) => w.wakeId === ID.bbb17).withdrawn.checkedBy).toEqual({ wakeId: 'other', night: '2026-12-18', closedNight: null });
    const since = wakes.map((w) => (w.wakeId === 'other' ? { ...w, state: 'closed', closed: { night: '2026-12-21' } } : w));
    expect(decide({ night: '2026-12-22', plans, wakes: since, earnings: bbb('2026-12-22') }).writes[0].doc).toMatchObject({ rewakeOf: ID.bbb17, rewakeOfNight: '2026-12-21' });
    expect(decide({ night: '2026-12-22', plans, wakes: since.filter((w) => w.wakeId !== 'other'), earnings: bbb('2026-12-22') }).writes[0].doc).toMatchObject({ rewakeOf: ID.bbb17, rewakeOfNight: null });
  });
});

describe('who is woken', () => {
  it('a player no longer admitted is never woken, and nothing is written for the plan (rule 9)', () => {
    for (const admission of [{ u1: null }, {}, { u1: 'admin' }, null]) {
      const r = decide({ admission, requests: [{ planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-15' }, recent: [] }] });
      expect(r.plans, JSON.stringify(admission)).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'not_woken', code: 'not_admitted', nextPossible: '2026-12-15' }]);
      expect(r.writes).toEqual([]);
      expect(r.summary.requestsWaiting).toBe(1);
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
    expect(r.plans).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'ended' }]);
    expect(r.writes.find((w) => w.op === 'update').wakeId).toBe(ID.bbb17);
    expect(r.writes.map((w) => [w.op, w.op === 'update' ? w.patch.withdrawn.why : w.record?.recent?.[0]?.outcome])).toEqual([['update', 'plan_ended'], ['request', 'plan_ended']]);
  });
  it('a plan the job cannot judge is written once as `not_judged`, its code the key; never opened', () => {
    for (const [plan, code] of [
      [{ ...PLAN, nextCheck: { date: 'soon' } }, 'check_date_unreadable'],
      [{ ...PLAN, nextCheck: null }, 'check_date_unreadable'],
      [{ ...PLAN, nextCheck: { date: '2028-03-01' } }, 'check_date_outside_calendar'],
      [{ ...PLAN, research: {} }, 'peers_unreadable'],
      // a status neither of the plan model's two is never guessed to be either (D-4)
      [{ ...PLAN, status: 'paused' }, 'plan_status_unreadable'],
      [{ ...PLAN, status: 'Following' }, 'plan_status_unreadable'],
      [{ ...PLAN, status: undefined }, 'plan_status_unreadable'],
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
    const again = decideNight(input({ wakes: v1, earnings, ruleVersion: 'plan-wake/3' }));
    expect(again.writes).toEqual([]);
    expect(again.plans).toEqual(v1run.plans);
    expect(again.consulted).toEqual(v1run.consulted);
  });
  it('a newer rule version on a later night: the stored wakes are not rewritten, and a closed one is never touched', () => {
    const v1 = applied([], decide({ earnings }));
    const r = decideNight(input({ night: '2026-12-16', wakes: v1, earnings, ruleVersion: 'plan-wake/3' }));
    expect(r.writes.filter((w) => v1.some((x) => x.wakeId === w.wakeId && x.state === 'open'))).toEqual([]);
    const closed = v1.map((w) => close(w, '2026-12-15'));
    const r2 = decideNight(input({ night: '2026-12-16', plans: [{ ...PLAN, nextCheck: { date: '2026-12-22' } }], wakes: closed, earnings, ruleVersion: 'plan-wake/3' }));
    for (const w of r2.writes) expect(closed.some((x) => x.wakeId === w.wakeId && w.op === 'update')).toBe(false);
    expect(r2.ruleVersion).toBe('plan-wake/3');
  });
  it('the job never changes a plan: its input is frozen, and its writes are wake documents and request records only', () => {
    const r = decide({ earnings, requests: [{ planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-15' }, recent: [] }] });
    // the check date (open), two heads-ups (AAA 17 Dec, BBB 16 Dec: inside the three sessions to 18 Dec), the request's wake, its record
    expect(r.writes.map((w) => w.op).sort()).toEqual(['create', 'create', 'create', 'create', 'request']);
    // each write names the plan and the rev it was decided on (C-4): the job applies none of them if the rev moved
    for (const w of r.writes) expect(Object.keys(w).sort()).toEqual(w.op === 'request' ? ['from', 'op', 'planId', 'planRev', 'record'] : ['doc', 'op', 'planId', 'planRev', 'wakeId']);
    for (const w of r.writes) expect([w.planId, w.planRev]).toEqual(['p1', 3]);
    expect(PLAN_FIELDS_READ).toEqual(['planId', 'userId', 'rev', 'createdAt', 'status', 'choice', 'nextCheck', 'health', 'known', 'research.fields.peers']);
  });
  it('the summary carries counts, never a player\'s or a plan\'s id', () => {
    const r = decide({ earnings });
    expect(JSON.stringify(r.summary)).not.toMatch(/p1|u1|AAA|BBB/);
    expect(r.summary).toMatchObject({ plans: { read: 1, considered: 1, woken: 1 }, wokenBy: { check_date: 1 }, changes: { created: { open: 1, scheduled: 2, not_judged: 0 }, writes: 3 } });
    // the night as decided, and this run's own writes apart (C-7): a second run of the night decides the same, writes nothing
    const again = decide({ earnings, wakes: applied([], r) });
    expect({ ...again.summary, changes: null }).toEqual({ ...r.summary, changes: null });
    expect(again.summary.changes).toMatchObject({ created: { open: 0, scheduled: 0, not_judged: 0 }, writes: 0 });
  });
  it('the read contract: wakeIdsToReadOf names the ids the decision looks up, whatever the store holds', () => {
    const ids = wakeIdsToReadOf(input({ earnings, requests: [{ planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-15' }, recent: [] }] }));
    const aaa17 = wakeIdOf({ planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-17' } });
    const bbb16 = wakeIdOf({ planId: 'p1', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-16' } });
    expect(ids).toEqual([ID.check15, ID.notMoved, ID.req, aaa17, bbb16].sort());
  });
});

describe('the review\'s findings, row by row (session 1 review: A, B, C, D)', () => {
  const plans31 = [{ ...PLAN, nextCheck: { date: '2026-12-31', rule: 'interval' } }];
  const bbb = (...reports) => ({ state: 'complete', bySymbol: { AAA: read(), BBB: read(...reports) } });
  const idOf = (symbol, date, reason = 'earnings_peer') => wakeIdOf({ planId: 'p1', reason, key: { symbol, date } });
  /** Walk nights in order; after each, close every wake the night opened (task 3.2 answering it that night) unless told not to. */
  function walk(steps, { closeOpened = true } = {}) {
    let wakes = [];
    const out = [];
    for (const { night, earnings, plans = plans31 } of steps) {
      const r = decide({ night, plans, earnings, wakes });
      out.push(r);
      wakes = applied(wakes, r);
      if (closeOpened) wakes = wakes.map((w) => (w.state === 'open' && w.opened?.night === night ? close(w, night) : w));
    }
    return { out, wakes };
  }
  const wokenNights = (out) => out.filter((r) => r.plans[0].outcome === 'woken').map((r) => r.night);

  it('A-1, D-3: an OPEN wake is never withdrawn for its date; the check it asks for is owed, and it answers the moved report: the date it read is added and nothing else', () => {
    // BBB 16 Dec opened on its night and not yet answered; on 17 Dec the vendor lists 15 Dec instead
    const { wakes } = walk([{ night: '2026-12-16', earnings: bbb(rep('2026-12-16')) }], { closeOpened: false });
    expect(wakes.find((w) => w.wakeId === idOf('BBB', '2026-12-16')).state).toBe('open');
    const r = decide({ night: '2026-12-17', plans: plans31, wakes, earnings: bbb(rep('2026-12-15')) });
    expect(r.writes).toEqual([{ op: 'update', planId: 'p1', planRev: 3, wakeId: idOf('BBB', '2026-12-16'), from: 'open', patch: { datesRead: [{ night: '2026-12-16', dates: ['2026-12-16'] }, { night: '2026-12-17', dates: ['2026-12-15'] }] } }]);
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], wakeIds: [idOf('BBB', '2026-12-16')], since: '2026-12-16' });
  });
  it('D-1: moved 17 → 16 → 17 → 18 in one period: two checks (16 and the re-wake on 17), then spent; the reinstated wake names the first', () => {
    const { out, wakes } = walk([
      { night: '2026-12-14', earnings: bbb(rep('2026-12-17')) },
      { night: '2026-12-15', earnings: bbb(rep('2026-12-16')) },
      { night: '2026-12-16', earnings: bbb(rep('2026-12-16')) },
      { night: '2026-12-17', earnings: bbb(rep('2026-12-17')) },
      { night: '2026-12-18', earnings: bbb(rep('2026-12-18')) },
    ]);
    expect(wokenNights(out)).toEqual(['2026-12-16', '2026-12-17']);
    expect(out[3].writes).toEqual([expect.objectContaining({ wakeId: idOf('BBB', '2026-12-17'), from: 'withdrawn', patch: expect.objectContaining({ state: 'open', rewakeOf: idOf('BBB', '2026-12-16'), rewakeOfNight: '2026-12-16' }) })]);
    expect(out[4].plans[0].suppressed).toEqual([{ symbol: 'BBB', date: '2026-12-18', code: 'earnings_rewake_spent' }]);
    expect(wakes.filter((w) => w.state === 'closed').map((w) => w.key.date).sort()).toEqual(['2026-12-16', '2026-12-17']);
  });
  it('A-2, D-1: two dates listed at once for one period: the second is the one re-wake (two checks at most), and only when the first check ran before it', () => {
    const steps = [
      { night: '2026-12-14', earnings: bbb(rep('2026-12-16'), rep('2026-12-17')) },
      { night: '2026-12-16', earnings: bbb(rep('2026-12-16'), rep('2026-12-17')) },
      { night: '2026-12-17', earnings: bbb(rep('2026-12-16'), rep('2026-12-17'), rep('2026-12-18')) },
      { night: '2026-12-18', earnings: bbb(rep('2026-12-16'), rep('2026-12-17'), rep('2026-12-18')) },
    ];
    const { out } = walk(steps);
    expect(out[0].writes.map((w) => [w.doc.key.date, w.doc.state, w.doc.rewakeOf])).toEqual([['2026-12-16', 'scheduled', null], ['2026-12-17', 'scheduled', null]]);
    expect(wokenNights(out)).toEqual(['2026-12-16', '2026-12-17']);
    expect(out[2].writes.find((w) => w.wakeId === idOf('BBB', '2026-12-17')).patch).toMatchObject({ state: 'open', rewakeOf: idOf('BBB', '2026-12-16') });
    expect(out[3].plans[0].suppressed).toEqual([{ symbol: 'BBB', date: '2026-12-18', code: 'earnings_rewake_spent' }]);
    // the first check not yet run when the second date comes: the heads-up is withdrawn, `earnings_already_checked`
    const lag = walk(steps.slice(0, 3), { closeOpened: false }).out[2];
    // and the 18 Dec heads-up waits for the first check, naming it: R-4's test runs again when it would open
    expect(lag.writes).toEqual([
      expect.objectContaining({ wakeId: idOf('BBB', '2026-12-17'), patch: expect.objectContaining({ state: 'withdrawn', withdrawn: expect.objectContaining({ why: 'earnings_already_checked', detail: { of: idOf('BBB', '2026-12-16') } }) }) }),
      expect.objectContaining({ op: 'create', wakeId: idOf('BBB', '2026-12-18'), doc: expect.objectContaining({ state: 'scheduled', rewakeOf: idOf('BBB', '2026-12-16'), rewakeOfNight: null }) }),
      // the open wake of 16 Dec read the three dates too
      { op: 'update', planId: 'p1', planRev: 3, wakeId: idOf('BBB', '2026-12-16'), from: 'open', patch: { datesRead: [{ night: '2026-12-14', dates: ['2026-12-16', '2026-12-17'] }, { night: '2026-12-16', dates: ['2026-12-16', '2026-12-17'] }, { night: '2026-12-17', dates: ['2026-12-16', '2026-12-17', '2026-12-18'] }] } },
    ]);
    expect(lag.plans[0]).toMatchObject({ outcome: 'woken', wakeIds: [idOf('BBB', '2026-12-16')], suppressed: [{ symbol: 'BBB', date: '2026-12-17', code: 'earnings_already_checked' }] });
  });
  it('D-2: a re-wake whose date moves again the same night is withdrawn, so it is not "spent": the real report is woken on its night', () => {
    const first = { wakeId: idOf('BBB', '2026-12-08'), planId: 'p1', userId: 'u1', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-08' }, state: 'closed', dueSession: '2026-12-08', report: { date: '2026-12-08', timing: 'AfterMarket', period: '2026-10-31' }, rewakeOf: null, opened: { night: '2026-12-08' }, closed: { night: '2026-12-08' } };
    const r11 = decide({ night: '2026-12-11', plans: plans31, wakes: [first], earnings: bbb(rep('2026-12-15')) });
    expect(r11.writes[0].doc).toMatchObject({ state: 'scheduled', rewakeOf: first.wakeId });
    const r16 = decide({ night: '2026-12-16', plans: plans31, wakes: applied([first], r11), earnings: bbb(rep('2026-12-16')) });
    expect(r16.writes.map((w) => [w.op, w.doc?.key?.date ?? w.patch.withdrawn?.why])).toEqual([['update', 'date_moved'], ['create', '2026-12-16']]);
    expect(r16.plans[0]).toMatchObject({ outcome: 'woken', late: false, suppressed: [] });
    expect(r16.writes[1].doc.rewakeOf).toBe(first.wakeId);
  });
  it('A-3: a first check made through a heads-up a check since answered counts: a later move is its one re-wake', () => {
    const headsUp = applied([], decide({ night: '2026-12-14', plans: plans31, earnings: bbb(rep('2026-12-17')) }));
    const check18 = { wakeId: 'other', planId: 'p1', reason: 'check_date', key: { date: '2026-12-18' }, state: 'closed', opened: { night: '2026-12-18' }, closed: { night: '2026-12-18' } };
    const r21 = decide({ night: '2026-12-21', plans: plans31, wakes: [...headsUp, check18], earnings: bbb(rep('2026-12-17')) });
    const store = applied([...headsUp, check18], r21);
    expect(store.find((w) => w.wakeId === ID.bbb17).withdrawn).toMatchObject({ why: 'checked_since', checkedBy: { wakeId: 'other', night: '2026-12-18' } });
    const r22 = decide({ night: '2026-12-22', plans: plans31, wakes: store, earnings: bbb(rep('2026-12-22')) });
    expect(r22.writes[0].doc).toMatchObject({ key: { symbol: 'BBB', date: '2026-12-22' }, state: 'open', rewakeOf: ID.bbb17 });
    const after = applied(store, r22).map((w) => (w.state === 'open' ? close(w, '2026-12-22') : w));
    expect(decide({ night: '2026-12-23', plans: plans31, wakes: after, earnings: bbb(rep('2026-12-23')) }).plans[0].suppressed).toEqual([{ symbol: 'BBB', date: '2026-12-23', code: 'earnings_rewake_spent' }]);
  });
  it('A-4: a player no longer admitted: nothing is written for the plan, even when it ended with wakes and a request open', () => {
    const wakes = applied([], decide({ night: '2026-12-14', earnings: bbb(rep('2026-12-17')) }));
    const record = { planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-16' }, recent: [] };
    const r = decide({ admission: {}, plans: [{ ...PLAN, status: 'ended' }], wakes, requests: [record] });
    expect(r.writes).toEqual([]);
    expect(r.plans).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'not_woken', code: 'not_admitted', nextPossible: null }]);
  });
  it('A-10: the next date it could be counts an open request on a later session', () => {
    const record = { planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-16' }, recent: [] };
    expect(decide({ night: '2026-12-14', plans: [{ ...PLAN, nextCheck: { date: '2026-12-22' } }], requests: [record] }).plans[0]).toMatchObject({ outcome: 'not_woken', nextPossible: '2026-12-16' });
  });
  it('C-5, D-5, D-11: a plan handed in twice is decided once (its highest rev); one with no id is counted, never thrown or skipped in silence', () => {
    const r = decide({ plans: [PLAN, { ...PLAN, rev: 4 }, { ...PLAN, planId: 12345 }, { ...PLAN, planId: '' }] });
    expect(r.writes.map((w) => [w.op, w.wakeId, w.planRev])).toEqual([['create', ID.check15, 4]]);
    expect(r.summary.plans).toMatchObject({ read: 1, duplicates: 1, unreadable: 2, considered: 1, woken: 1 });
  });
  it('D-8: a request record with no id or no session is counted and not used; the night is decided for everyone else', () => {
    const bad = [
      { planId: 'p1', userId: 'u1', open: { at: 'x', session: '2026-12-15' }, recent: [] },
      { planId: 'p1', userId: 'u1', open: 'r1', recent: [] },
      { planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: 'today' }, recent: [] },
    ];
    for (const record of bad) {
      const r = decide({ requests: [record] });
      expect(r.plans[0], JSON.stringify(record)).toMatchObject({ outcome: 'woken', reasons: ['check_date'] });
      expect(r.summary.requestsUnreadable).toBe(1);
      expect(decide({ plans: [{ ...PLAN, status: 'ended' }], requests: [record] }).writes).toEqual([]);
    }
  });
  it('D-9, to R-7\'s letter: a heads-up whose date fell out of the read\'s window is withdrawn `past_catch_up` only when its symbol is read; a failed read withdraws nothing, and the heads-up is no longer a possible night', () => {
    const stale = { wakeId: idOf('BBB', '2026-12-01'), planId: 'p1', userId: 'u1', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-01' }, state: 'scheduled', dueSession: '2026-12-01', report: { date: '2026-12-01', timing: null, period: null }, rewakeOf: null };
    for (const answer of [{ state: 'failed', reason: 'http_503' }, { state: 'unknown', reason: 'vendor_code_unknown' }, undefined]) {
      const r = decide({ plans: plans31, wakes: [stale], earnings: { state: 'partial', bySymbol: { AAA: read(), ...(answer ? { BBB: answer } : {}) } } });
      expect(r.writes, JSON.stringify(answer)).toEqual([]);
      expect(r.plans[0], JSON.stringify(answer)).toMatchObject({ outcome: 'not_woken', nextPossible: '2026-12-31' });
    }
    const r = decide({ plans: plans31, wakes: [stale], earnings: { state: 'complete', bySymbol: { AAA: read(), BBB: read() } } });
    expect(r.writes).toEqual([expect.objectContaining({ wakeId: stale.wakeId, from: 'scheduled', patch: expect.objectContaining({ withdrawn: expect.objectContaining({ why: 'past_catch_up', detail: expect.objectContaining({ symbol: 'BBB', window: { from: '2026-12-08', to: '2027-01-07' } }) }) }) })]);
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', nextPossible: '2026-12-31' });
  });
  it('D-4: only a wake task 3.2 CLOSED says the date was not moved; a check-date wake a past run withdrew is reinstated, open', () => {
    const withdrawn = applied([], decide()).map((w) => ({ ...w, state: 'withdrawn', withdrawn: { night: '2026-12-15', why: 'plan_ended' } }));
    const r = decide({ night: '2026-12-16', wakes: withdrawn });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['check_date'], late: true });
    expect(r.writes).toEqual([expect.objectContaining({ wakeId: ID.check15, from: 'withdrawn', patch: expect.objectContaining({ state: 'open', reinstated: expect.objectContaining({ after: { night: '2026-12-15', why: 'plan_ended' } }) }) })]);
  });
  it('C-9, A-11: a request\'s wake is keyed by its id and session; its record is stamped with the rule version', () => {
    const record = { planId: 'p1', userId: 'u1', open: { requestId: 'r1', at: 'x', session: '2026-12-15' }, recent: [] };
    const r = decideNight(input({ requests: [record], ruleVersion: 'plan-wake/3' }));
    expect(r.writes.find((w) => w.op === 'create' && w.doc.reason === 'request').doc.key).toEqual({ requestId: 'r1', session: '2026-12-15' });
    expect(r.writes.find((w) => w.op === 'request').record.recent[0]).toMatchObject({ requestId: 'r1', outcome: 'woken', wakeId: ID.req, ruleVersion: 'plan-wake/3' });
  });
  it('C-6: the decision reads only the wake fields WAKE_FIELDS_READ names (parts 2 and 3), the ids of part 1 whole', () => {
    expect(WAKE_FIELDS_READ).toEqual(['wakeId', 'planId', 'reason', 'key', 'state', 'dueSession', 'report.period', 'rewakeOf', 'opened.night', 'opened.late', 'closed.night', 'withdrawn.night', 'withdrawn.why', 'withdrawn.checkedBy', 'datesRead']);
  });
});
