// api/_utils/planWakes/rules.guards.test.js
//
// Beta task 3.1, session 1: the rows the review's lens E (test integrity) asked for. Lens E planted 38 bugs in the fixed
// code; 34 survived the shipped rows. Each row below turns red under one of them (its id, E01 to E37, names it in the
// review record), and passes on the code as built. The last block is lens E's row held to R-4's letter, which found a
// defect (E-2: two heads-ups answered by one check were counted as two first checks). Every expected value is written
// by hand.

import { describe, it, expect } from 'vitest';
import { decideNight, PLAN_FIELDS_READ } from './rules.js';
import { wakeIdOf } from './model.js';
import { checkRequestOf } from './requests.js';
import { earningsBySymbolOf } from './earnings.js';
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
function applied(wakes, result) {
  const store = new Map(wakes.map((w) => [w.wakeId, structuredClone(w)]));
  for (const w of result.writes) {
    if (w.op === 'create') store.set(w.wakeId, structuredClone(w.doc));
    if (w.op === 'update') store.set(w.wakeId, { ...store.get(w.wakeId), ...structuredClone(w.patch) });
  }
  return [...store.values()];
}
const close = (w, night) => ({ ...w, state: 'closed', closed: { night, checkId: `c-${night}`, at: 'x' } });
const plans31 = [{ ...PLAN, nextCheck: { date: '2026-12-31', rule: 'interval' } }];
const bbb = (...reports) => ({ state: 'complete', bySymbol: { AAA: read(), BBB: read(...reports) } });
const own = (date, period) => ({ state: 'complete', bySymbol: { AAA: read(rep(date, period)), BBB: read() } });
const idOf = (symbol, date, reason = 'earnings_peer') => wakeIdOf({ planId: 'p1', reason, key: { symbol, date } });
const rec = (session, requestId = 'r1', userId = 'u1') => ({ planId: 'p1', userId, open: { requestId, at: `${session}T15:00:00.000Z`, session }, recent: [] });
const fired = (date, period, { closedNight = date, rewakeOf = null } = {}) => ({
  wakeId: idOf('AAA', date, 'earnings_own'), planId: 'p1', userId: 'u1', reason: 'earnings_own', key: { symbol: 'AAA', date }, state: 'closed',
  dueSession: date, report: { date, timing: 'AfterMarket', period }, rewakeOf, opened: { night: date }, closed: { night: closedNight },
});
const ID15 = wakeIdOf({ planId: 'p1', reason: 'check_date', key: { date: '2026-12-15' } });
const mapPlan = [{ ...PLAN, research: { fields: { peers: { items: [{ symbol: 'BBB', from: 'research' }, { symbol: 'CCC', from: 'map', linkId: 'L-GONE', otherLinkIds: [] }], dropped: [] } } } }];

describe('review rows, the summary (R-10: counted in the summary; 3.3: woken by each reason)', () => {
  it('E01 woken by each reason: a check date and a request on one night count both', () => {
    expect(decide({ requests: [rec('2026-12-15')] }).summary.wokenBy).toEqual({ check_date: 1, earnings_own: 0, earnings_peer: 0, request: 1 });
  });
  it('E02 not admitted is counted', () => { expect(decide({ admission: {} }).summary.plans.notWoken.not_admitted).toBe(1); });
  it('E03 not due is counted', () => { expect(decide({ night: '2026-12-14' }).summary.plans.notWoken.not_due).toBe(1); });
  it('E04 not judged is counted by its code', () => { expect(decide({ plans: [{ ...PLAN, nextCheck: { date: 'soon' } }] }).summary.plans.notJudged).toEqual({ check_date_unreadable: 1 }); });
  it('E05 peers left out are counted', () => { expect(decide({ plans: mapPlan, peerMap: { linkIds: ['L-X'], dueLinkIds: [] } }).summary.peersLeftOut).toEqual({ link_gone: 1, link_due: 0 }); });
  it('E06 a suppressed re-wake is counted', () => {
    const first = fired('2026-12-08', '2026-10-31');
    const r = decide({ night: '2026-12-10', plans: plans31, wakes: [first], earnings: own('2026-12-10', '2026-10-31') });
    const after = applied([first], r).map((w) => (w.key.date === '2026-12-10' ? close(w, '2026-12-10') : w));
    expect(decide({ night: '2026-12-14', plans: plans31, wakes: after, earnings: own('2026-12-14', '2026-10-31') }).summary.earnings.suppressed).toEqual({ earnings_rewake_spent: 1 });
  });
  it('E08 a not-judged plan\'s open request is counted as waiting', () => {
    expect(decide({ plans: [{ ...PLAN, nextCheck: { date: 'soon' } }], requests: [rec('2026-12-15')] }).summary.requestsWaiting).toBe(1);
  });
  it('E23 open wakes are counted', () => { expect(decide({ requests: [rec('2026-12-15')] }).summary.openWakes).toBe(2); });
  it('E24 open wakes of plans not handed in are counted', () => {
    const wakes = applied([], decide());
    expect(decide({ night: '2026-12-16', plans: [], wakes }).summary.plans.wakesOfPlansNotRead).toBe(1);
  });
});

describe('review rows, the facts and traces (rule 6, R-2, R-14)', () => {
  it('E07 a peer left out is named in the wake\'s stored facts', () => {
    const r = decide({ plans: mapPlan, peerMap: { linkIds: ['L-X'], dueLinkIds: [] } });
    expect(r.writes[0].doc.facts.symbols.left).toEqual([{ symbol: 'CCC', linkIds: ['L-GONE'], why: 'link_gone' }]);
  });
  it('E10 a request answered after its session\'s night is opened late', () => {
    const r = decide({ requests: [rec('2026-12-14')] });
    expect(r.writes.find((w) => w.op === 'create' && w.doc.reason === 'request').doc.opened.late).toBe(true);
  });
  it('E11 a heads-up opened on its night carries the night\'s close', () => {
    const hu = applied([], decide({ night: '2026-12-14', plans: plans31, earnings: bbb(rep('2026-12-17')) }));
    const r = decide({ night: '2026-12-17', plans: plans31, wakes: hu, earnings: bbb(rep('2026-12-17')) });
    expect(r.writes[0].patch.opened.nightCloseIso).toBe('2026-12-17T21:00:00.000Z');
  });
  it('E28 the request\'s time is in the wake\'s facts', () => {
    const r = decide({ requests: [rec('2026-12-15')] });
    expect(r.writes.find((w) => w.op === 'create' && w.doc.reason === 'request').doc.facts.request.at).toBe('2026-12-15T15:00:00.000Z');
  });
  it('E29 the read\'s window is in the wake\'s facts', () => {
    expect(decide().writes[0].doc.facts.earnings.window).toEqual({ from: '2026-12-08', to: '2027-01-07', aheadSessions: 15 });
  });
  it('E36 a heads-up of a peer left out is withdrawn naming the left-out entry', () => {
    const plan = [{ ...PLAN, nextCheck: { date: '2026-12-31' }, research: { fields: { peers: { items: [{ symbol: 'KMP', from: 'map', linkId: 'L-1', otherLinkIds: [] }], dropped: [] } } } }];
    const hu = applied([], decide({ night: '2026-12-14', plans: plan, peerMap: { linkIds: ['L-1'], dueLinkIds: [] }, earnings: { state: 'complete', bySymbol: { AAA: read(), KMP: read(rep('2026-12-17')) } } }));
    const r = decide({ night: '2026-12-15', plans: plan, peerMap: { linkIds: ['L-1'], dueLinkIds: ['L-1'] }, wakes: hu, earnings: { state: 'complete', bySymbol: { AAA: read() } } });
    expect(r.writes[0].patch.withdrawn).toMatchObject({ why: 'peer_left_out', detail: { left: { symbol: 'KMP', linkIds: ['L-1'], why: 'link_due' } } });
  });
  it('E17 a moved date names the new date of the same fiscal period over a nearer one of another', () => {
    const hu = applied([], decide({ night: '2026-12-14', plans: plans31, earnings: bbb(rep('2026-12-16')) }));
    const r = decide({ night: '2026-12-15', plans: plans31, wakes: hu, earnings: bbb(rep('2026-12-17', '2026-09-30'), rep('2026-12-21', '2026-10-31')) });
    expect(r.writes.find((w) => w.op === 'update').patch.withdrawn).toMatchObject({ why: 'date_moved', replacedBy: idOf('BBB', '2026-12-21') });
  });
  it('E18 equal gaps: the earlier new date is named', () => {
    const hu = applied([], decide({ night: '2026-12-14', plans: plans31, earnings: bbb(rep('2026-12-16')) }));
    const r = decide({ night: '2026-12-15', plans: plans31, wakes: hu, earnings: bbb(rep('2026-12-15'), rep('2026-12-17')) });
    expect(r.writes.find((w) => w.op === 'update').patch.withdrawn).toMatchObject({ why: 'date_moved', replacedBy: idOf('BBB', '2026-12-15') });
  });
  it('E19 rows of one date that disagree on the period give none', () => {
    const r = decide({ night: '2026-12-14', plans: plans31, earnings: bbb(rep('2026-12-17', '2026-09-30'), rep('2026-12-17', '2026-10-31')) });
    expect(r.writes[0].doc.report.period).toBe(null);
  });
  it('E35 rows of one date that disagree on the timing give none', () => {
    const r = decide({ night: '2026-12-14', plans: plans31, earnings: bbb(rep('2026-12-17', '2026-10-31', 'AfterMarket'), rep('2026-12-17', '2026-10-31', 'BeforeMarket')) });
    expect(r.writes[0].doc.report.timing).toBe(null);
  });
});

describe('review rows, who and when (R-7, R-4, R-9, the disclosed departures)', () => {
  it('E09 another player\'s request record never wakes the plan', () => {
    const r = decide({ night: '2026-12-14', requests: [rec('2026-12-14', 'r1', 'u2')] });
    expect(r.writes).toEqual([]);
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due' });
  });
  it('E13 a date moved away and back after its night, no check since: the withdrawn wake is reinstated open, late', () => {
    const w14 = applied([], decide({ night: '2026-12-14', plans: plans31, earnings: bbb(rep('2026-12-17')) }));
    const w15 = applied(w14, decide({ night: '2026-12-15', plans: plans31, wakes: w14, earnings: bbb(rep('2026-12-18')) }));
    const r = decide({ night: '2026-12-21', plans: plans31, wakes: w15, earnings: bbb(rep('2026-12-17')) });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: true, wakeIds: [idOf('BBB', '2026-12-17')] });
  });
  it('E12 the same with a check since: not woken, the withdrawn wake stays withdrawn', () => {
    const w14 = applied([], decide({ night: '2026-12-14', plans: plans31, earnings: bbb(rep('2026-12-17')) }));
    const w15 = applied(w14, decide({ night: '2026-12-15', plans: plans31, wakes: w14, earnings: bbb(rep('2026-12-18')) }));
    const check18 = { wakeId: 'other', planId: 'p1', reason: 'check_date', key: { date: '2026-12-18' }, state: 'closed', opened: { night: '2026-12-18' }, closed: { night: '2026-12-18' } };
    const r = decide({ night: '2026-12-21', plans: plans31, wakes: [...w15, check18], earnings: bbb(rep('2026-12-17')) });
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken' });
    // the date it read that night is added to it, and nothing else (the founder's answer of 22 Dec 2026)
    expect(r.writes.filter((w) => w.wakeId === idOf('BBB', '2026-12-17'))).toEqual([{ op: 'update', planId: 'p1', planRev: 3, wakeId: idOf('BBB', '2026-12-17'), from: 'withdrawn', patch: { datesRead: [{ night: '2026-12-14', dates: ['2026-12-17'] }, { night: '2026-12-15', dates: ['2026-12-18'] }, { night: '2026-12-21', dates: ['2026-12-17'] }] } }]);
  });
  it('E14 no period: a re-wake exactly ten sessions back does not spend this one (no ten-session window holds both)', () => {
    const A = fired('2026-12-01', null);
    const B = fired('2026-12-03', null, { rewakeOf: A.wakeId });
    const r = decide({ night: '2026-12-17', plans: plans31, wakes: [A, B], earnings: own('2026-12-17', null) });
    expect(r.plans[0].suppressed).toEqual([]);
    expect(r.writes.find((w) => w.op === 'create' && w.doc.reason === 'earnings_own').doc).toMatchObject({ state: 'open', rewakeOf: B.wakeId });
  });
  it('E15 no period: a first check exactly ten sessions back is the same report (the code\'s inclusive reading)', () => {
    const A = fired('2026-12-03', null);
    const r = decide({ night: '2026-12-17', plans: plans31, wakes: [A], earnings: own('2026-12-17', null) });
    expect(r.writes.find((w) => w.op === 'create' && w.doc.reason === 'earnings_own').doc.rewakeOf).toBe(A.wakeId);
  });
  it('E16 two first checks of one period with no re-wake named: the re-wake is spent', () => {
    const r = decide({ night: '2026-12-15', plans: plans31, wakes: [fired('2026-12-08', '2026-10-31'), fired('2026-12-09', '2026-10-31')], earnings: own('2026-12-15', '2026-10-31') });
    expect(r.plans[0].suppressed).toEqual([{ symbol: 'AAA', date: '2026-12-15', code: 'earnings_rewake_spent' }]);
  });
  it('E20 a partial night finished by its second run decides as one complete run (R-3): the late report is woken', () => {
    const partial = { state: 'partial', bySymbol: { AAA: read(), BBB: { state: 'failed', reason: 'timeout' } } };
    const full = bbb(rep('2026-12-11'));
    const r1 = decide({ earnings: partial });
    const r2 = decide({ wakes: applied([], r1), earnings: full });
    const once = decide({ earnings: full });
    expect(once.plans[0].reasons).toEqual(['check_date', 'earnings_peer']);
    expect(r2.plans[0].reasons).toEqual(once.plans[0].reasons);
  });
  it('E21 a heads-up exactly five sessions back, no check since: opened late (R-7), not withdrawn', () => {
    const stale = { wakeId: idOf('BBB', '2026-12-08'), planId: 'p1', userId: 'u1', reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-08' }, state: 'scheduled', dueSession: '2026-12-08', report: { date: '2026-12-08', timing: null, period: null }, rewakeOf: null };
    const r = decide({ plans: plans31, wakes: [stale], earnings: bbb(rep('2026-12-08', null, null)) });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: true });
    // one write: the heads-up opened from `scheduled` (never withdrawn `past_catch_up` and reinstated the same night)
    expect(r.writes.map((w) => [w.op, w.wakeId, w.from, w.patch?.state])).toEqual([['update', stale.wakeId, 'scheduled', 'open']]);
  });
  it('E22 a report exactly five sessions back, no wake and no check since: woken late (R-7)', () => {
    expect(decide({ plans: plans31, earnings: bbb(rep('2026-12-08')) }).plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], late: true });
  });
  it('E30 a check opened on the window\'s first session is a check since: the report of that day is not woken again', () => {
    const check08 = { wakeId: wakeIdOf({ planId: 'p1', reason: 'check_date', key: { date: '2026-12-08' } }), planId: 'p1', userId: 'u1', reason: 'check_date', key: { date: '2026-12-08' }, state: 'closed', dueSession: '2026-12-08', opened: { night: '2026-12-08' }, closed: { night: '2026-12-08' } };
    const r = decide({ plans: plans31, wakes: [check08], earnings: bbb(rep('2026-12-08')) });
    expect(r.writes).toEqual([]);
    expect(r.plans[0].outcome).toBe('not_woken');
  });
  it('E27 an ended plan\'s OPEN wake is withdrawn, plan_ended (the disclosed departure)', () => {
    const open = applied([], decide());
    const r = decide({ night: '2026-12-16', plans: [{ ...PLAN, status: 'ended', rev: 4 }], wakes: open });
    expect(r.writes).toEqual([expect.objectContaining({ wakeId: ID15, from: 'open', patch: expect.objectContaining({ state: 'withdrawn', withdrawn: expect.objectContaining({ why: 'plan_ended' }) }) })]);
  });
  it('E31 a new request keeps the record\'s recent requests, so an old request id sent again is answered as stored', () => {
    const r0 = { requestId: 'r0', at: 'x', session: '2026-12-01', outcome: 'woken', wakeId: 'w', night: '2026-12-01' };
    const plan = { planId: 'p1', userId: 'u1', status: 'following' };
    const got = checkRequestOf({ uid: 'u1', planId: 'p1', requestId: 'r1', nowIso: '2026-12-15T15:00:00.000Z', plan, record: { schema: 'fantasytrades.checkRequest/1', planId: 'p1', userId: 'u1', open: null, recent: [r0], updatedAt: 'x' } });
    expect(got.record.recent).toEqual([r0]);
    expect(checkRequestOf({ uid: 'u1', planId: 'p1', requestId: 'r0', nowIso: '2026-12-15T16:00:00.000Z', plan, record: got.record })).toMatchObject({ ok: true, replay: true });
  });
});

describe('review rows, unit-level only (equivalent through the pipeline)', () => {
  it('E32 a report whose timing is neither a word nor null makes the symbol unreadable', () => {
    const r = earningsBySymbolOf({ symbols: ['AAA'], batches: [{ symbols: ['AAA'], answer: { ok: true, dates: {}, reports: { AAA: [{ date: '2026-12-17', timing: 7, period: null }] } } }] });
    expect(r.bySymbol.AAA).toEqual({ state: 'failed', reason: 'unreadable' });
  });
  it('E33 an earnings key with a third field is refused', () => {
    expect(() => wakeIdOf({ planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-17', extra: 1 } })).toThrow(TypeError);
  });
});

describe('review rows, the reader and the field mask', () => {
  it('E37 a plan cut to PLAN_FIELDS_READ decides exactly as the whole plan', () => {
    const maskPlan = (p) => {
      const out = {};
      for (const path of PLAN_FIELDS_READ) {
        const parts = path.split('.');
        let src = p;
        let dst = out;
        for (let i = 0; i < parts.length; i += 1) {
          const k = parts[i];
          if (src === null || typeof src !== 'object' || !Object.hasOwn(src, k)) break;
          if (i === parts.length - 1) dst[k] = structuredClone(src[k]);
          else { dst[k] = dst[k] ?? {}; dst = dst[k]; src = src[k]; }
        }
      }
      return out;
    };
    const whole = { ...PLAN, research: { list: 'research', fields: { peers: PLAN.research.fields.peers, nextCheck: { date: '2026-12-10', rule: 'earnings' } } }, story: 'made up' };
    for (const night of ['2026-12-10', '2026-12-15']) {
      const a = decide({ night, plans: [whole] });
      const b = decide({ night, plans: [maskPlan(whole)] });
      expect(b.plans, night).toEqual(a.plans);
      expect(b.writes.map((w) => [w.op, w.wakeId]), night).toEqual(a.writes.map((w) => [w.op, w.wakeId]));
    }
  });
});

const failed = { state: 'failed', bySymbol: { AAA: { state: 'failed', reason: 'http_503' }, BBB: { state: 'failed', reason: 'http_503' } } };

describe('R-4 by the letter: one check answering two listed dates is ONE first check', () => {
  it('two heads-ups of one period answered by one check (checked_since); the date then moves after that check: its one re-wake is made', () => {
    // 14 Dec: the vendor lists BBB on 16 and 17 Dec, one fiscal period: two heads-ups
    let store = applied([], decide({ plans: plans31, night: '2026-12-14', earnings: bbb(rep('2026-12-16'), rep('2026-12-17')) }));
    expect(store.map((w) => [w.key.date, w.state, w.rewakeOf])).toEqual([['2026-12-16', 'scheduled', null], ['2026-12-17', 'scheduled', null]]);
    // 16, 17, 18 Dec: the read fails: nothing changes
    for (const night of ['2026-12-16', '2026-12-17', '2026-12-18']) expect(decide({ plans: plans31, night, wakes: store, earnings: failed }).writes, night).toEqual([]);
    // one check ran on 18 Dec (another reason): it answers both reports
    const check18 = { wakeId: 'check-18', planId: 'p1', reason: 'check_date', key: { date: '2026-12-18' }, state: 'closed', opened: { night: '2026-12-18' }, closed: { night: '2026-12-18' } };
    store = [...store, check18];
    const r21 = decide({ plans: plans31, night: '2026-12-21', wakes: store, earnings: bbb(rep('2026-12-16'), rep('2026-12-17')) });
    store = applied(store, r21);
    expect(store.filter((w) => w.key.symbol === 'BBB').map((w) => [w.key.date, w.state, w.withdrawn?.why, w.withdrawn?.checkedBy?.wakeId])).toEqual([['2026-12-16', 'withdrawn', 'checked_since', 'check-18'], ['2026-12-17', 'withdrawn', 'checked_since', 'check-18']]);
    // 22 Dec: the vendor now says 22 Dec, same period. ONE check (18 Dec) ran before it, and no re-wake was made: R-4 allows one
    const r22 = decide({ plans: plans31, night: '2026-12-22', wakes: store, earnings: bbb(rep('2026-12-22')) });
    expect(r22.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'] });
  });
});

describe('the refuter\'s rows on the fixed code (R-4: one re-wake per symbol and fiscal period; a re-run says the same)', () => {
  const P = '2026-10-31';
  const farPlans = [{ ...PLAN, nextCheck: { date: '2027-03-01', rule: 'interval' } }];
  /** Nights of AAA's own report [night, date, period]; task 3.2 answers each night's open wakes that night. */
  function walkOwn(steps) {
    let wakes = [];
    const checks = [];
    const codes = [];
    for (const [night, date, period] of steps) {
      const r = decide({ night, plans: farPlans, wakes, earnings: own(date, period) });
      wakes = applied(wakes, r);
      if (wakes.some((w) => w.state === 'open' && w.reason === 'earnings_own')) checks.push(night);
      codes.push(...r.plans[0].suppressed.map((s) => `${night}:${s.code}`));
      wakes = wakes.map((w) => (w.state === 'open' ? close(w, night) : w));
    }
    return { checks, codes };
  }
  it('N-1: the period read, lost and read again (P, none, P) is one report: two checks, then spent', () => {
    const { checks, codes } = walkOwn([['2026-12-14', '2026-12-16', P], ['2026-12-16', '2026-12-16', P], ['2026-12-17', '2026-12-18', null], ['2026-12-18', '2026-12-18', null], ['2026-12-21', '2026-12-22', P], ['2026-12-22', '2026-12-22', P]]);
    expect(checks).toEqual(['2026-12-16', '2026-12-18']);
    expect(codes).toEqual(['2026-12-21:earnings_rewake_spent', '2026-12-22:earnings_rewake_spent']);
  });
  it('N-1: P, none, none, P: two checks', () => {
    const { checks } = walkOwn([['2026-12-14', '2026-12-16', P], ['2026-12-16', '2026-12-16', P], ['2026-12-17', '2026-12-18', null], ['2026-12-18', '2026-12-18', null], ['2026-12-21', '2026-12-22', null], ['2026-12-22', '2026-12-22', null], ['2026-12-23', '2026-12-28', P], ['2026-12-28', '2026-12-28', P]]);
    expect(checks).toEqual(['2026-12-16', '2026-12-18']);
  });
  it('N-1 controls: none, P, none and none, P, P: two checks', () => {
    expect(walkOwn([['2026-12-14', '2026-12-16', null], ['2026-12-16', '2026-12-16', null], ['2026-12-17', '2026-12-18', P], ['2026-12-18', '2026-12-18', P], ['2026-12-21', '2026-12-22', null], ['2026-12-22', '2026-12-22', null]]).checks).toEqual(['2026-12-16', '2026-12-18']);
    expect(walkOwn([['2026-12-14', '2026-12-16', null], ['2026-12-16', '2026-12-16', null], ['2026-12-17', '2026-12-18', P], ['2026-12-18', '2026-12-18', P], ['2026-12-21', '2026-12-22', P], ['2026-12-22', '2026-12-22', P]]).checks).toEqual(['2026-12-16', '2026-12-18']);
  });
  it('N-2: the first check (16 Dec) ran on 17; night 22 lists 17 and 18 of its period: 18 is the one re-wake, 17 already checked, and a re-run says exactly the same', () => {
    const first = fired('2026-12-16', P, { closedNight: '2026-12-17' });
    const earnings = { state: 'complete', bySymbol: { AAA: read(rep('2026-12-17'), rep('2026-12-18')), BBB: read() } };
    const r1 = decide({ night: '2026-12-22', plans: farPlans, wakes: [first], earnings });
    expect(r1.writes.map((w) => [w.op, w.doc?.key?.date, w.doc?.state, w.doc?.rewakeOf])).toEqual([['create', '2026-12-18', 'open', first.wakeId]]);
    expect(r1.plans[0].suppressed).toEqual([{ symbol: 'AAA', date: '2026-12-17', code: 'earnings_already_checked' }]);
    const r2 = decide({ night: '2026-12-22', plans: farPlans, wakes: applied([first], r1), earnings });
    expect(r2.writes).toEqual([]);
    expect(r2.plans).toEqual(r1.plans);
    expect(r2.summary.earnings.suppressed).toEqual(r1.summary.earnings.suppressed);
  });
  // 14 Dec: 17 Dec listed (a heads-up); 15 Dec: moved to 15 (17 withdrawn, 15 checked); 16 Dec: moved to 16 (the one re-wake, checked)
  const spentByThe16th = [['2026-12-14', '2026-12-17', P], ['2026-12-15', '2026-12-15', P], ['2026-12-16', '2026-12-16', P]];
  it('R-4 runs on reinstatement: a withdrawn date back on its own night after its period\'s re-wake is spent is not reinstated open', () => {
    const { checks, codes } = walkOwn([...spentByThe16th, ['2026-12-17', '2026-12-17', P]]);
    expect(checks).toEqual(['2026-12-15', '2026-12-16']);
    expect(codes).toEqual(['2026-12-17:earnings_rewake_spent']);
  });
  it('R-4 runs on reinstatement: the same date back late (no check since its session) is not reinstated late either', () => {
    // 17 Dec still says 16; 18 Dec: back to 17
    const { checks, codes } = walkOwn([...spentByThe16th, ['2026-12-17', '2026-12-16', P], ['2026-12-18', '2026-12-17', P]]);
    expect(checks).toEqual(['2026-12-15', '2026-12-16']);
    expect(codes).toEqual(['2026-12-18:earnings_rewake_spent']);
  });
});

describe('the fresh review of 22 Dec 2026 (claude-sonnet-5-6): a check is dated by the night it ran, not the night it was asked for', () => {
  const P = '2026-10-31';
  const byWake = (a, b) => (a.wakeId < b.wakeId ? -1 : 1);
  const closeAll = (wakes, night) => wakes.map((w) => (w.state === 'open' ? close(w, night) : w));
  const own16 = idOf('AAA', '2026-12-16', 'earnings_own');
  // the plan's check date is Tue 15 Dec, asked for that night and not answered; its stock reports Wed 16 Dec
  const asked15 = (earnings) => applied([], decide({ night: '2026-12-15', earnings }));
  const already16 = [{ symbol: 'AAA', date: '2026-12-16', code: 'earnings_already_checked' }];
  const answeredBy15 = { wakeId: ID15, night: '2026-12-15', closedNight: '2026-12-16' };

  it('F-1: the read fails on the report\'s night, and the check asked for the night before runs that night: a check since, so the report is not paid for again', () => {
    const wakes = asked15(own('2026-12-16', P));
    expect(wakes.map((w) => [w.wakeId, w.state])).toEqual([[ID15, 'open'], [own16, 'scheduled']]);
    expect(decide({ night: '2026-12-16', wakes, earnings: failed }).writes).toEqual([]);
    const checked = closeAll(wakes, '2026-12-16');
    const r = decide({ night: '2026-12-17', plans: plans31, wakes: checked, earnings: own('2026-12-16', P) });
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due', suppressed: already16 });
    expect(r.writes).toEqual([expect.objectContaining({ op: 'update', wakeId: own16, from: 'scheduled', patch: {
      state: 'withdrawn', withdrawn: expect.objectContaining({ why: 'checked_since', checkedBy: answeredBy15 }),
      datesRead: [{ night: '2026-12-15', dates: ['2026-12-16'] }, { night: '2026-12-17', dates: ['2026-12-16'] }],
    } })]);
    // the same night again says the same, and writes nothing
    const again = decide({ night: '2026-12-17', plans: plans31, wakes: applied(checked, r), earnings: own('2026-12-16', P) });
    expect([again.writes, again.plans]).toEqual([[], r.plans]);
    // the date then moves past that check: its one second check, naming the night the check ran
    const moved = decide({ night: '2026-12-21', plans: plans31, wakes: applied(checked, r), earnings: own('2026-12-21', P) });
    expect(moved.writes.find((w) => w.op === 'create').doc).toMatchObject({ key: { date: '2026-12-21' }, state: 'open', rewakeOf: own16, rewakeOfNight: '2026-12-16' });
  });
  it('F-1: no read failed, and the vendor lists the report only the night after: the same, and nothing is stored for it', () => {
    const wakes = closeAll(asked15(own('2026-12-31', P)), '2026-12-16');
    expect(wakes.map((w) => w.wakeId)).toEqual([ID15]);
    const r = decide({ night: '2026-12-17', plans: plans31, wakes, earnings: own('2026-12-16', P) });
    expect([r.plans[0].outcome, r.plans[0].suppressed, r.writes]).toEqual(['not_woken', already16, []]);
  });
  it('F-1: a check asked for two weeks before, left unanswered, and run on the report\'s night is a check since as well', () => {
    const old = { wakeId: 'old', planId: 'p1', reason: 'check_date', key: { date: '2026-12-01' }, state: 'closed', opened: { night: '2026-12-01' }, closed: { night: '2026-12-16' } };
    const r = decide({ night: '2026-12-17', plans: plans31, wakes: [old], earnings: own('2026-12-16', P) });
    expect([r.plans[0].outcome, r.plans[0].suppressed, r.writes]).toEqual(['not_woken', already16, []]);
  });
  it('F-1: a withdrawn date that comes back late is not reinstated either when such a check ran since', () => {
    const w15 = asked15(own('2026-12-16', P));
    const w16 = applied(w15, decide({ night: '2026-12-16', wakes: w15, earnings: own('2026-12-18', P) }));
    expect(w16.find((w) => w.wakeId === own16)).toMatchObject({ state: 'withdrawn', withdrawn: { why: 'date_moved' } });
    const checked = closeAll(w16, '2026-12-16');
    const r = decide({ night: '2026-12-17', plans: plans31, wakes: checked, earnings: own('2026-12-16', P) });
    expect([r.plans[0].outcome, r.plans[0].suppressed]).toEqual(['not_woken', already16]);
    expect(applied(checked, r).find((w) => w.wakeId === own16)).toMatchObject({ state: 'withdrawn', withdrawn: { why: 'date_moved' }, reinstated: null });
  });
  it('F-1 controls: a check that ran the night before the report is none since, and neither is an older one still owed: woken late, and one check answers both', () => {
    const wakes = asked15(own('2026-12-16', P));
    const before = decide({ night: '2026-12-17', plans: plans31, wakes: closeAll(wakes, '2026-12-15'), earnings: own('2026-12-16', P) });
    expect(before.plans[0]).toMatchObject({ outcome: 'woken', wakeIds: [own16], late: true, suppressed: [] });
    const owed = decide({ night: '2026-12-17', wakes, earnings: own('2026-12-16', P) });
    expect(owed.plans[0]).toMatchObject({ outcome: 'woken', wakeIds: [{ wakeId: ID15 }, { wakeId: own16 }].sort(byWake).map((w) => w.wakeId), suppressed: [] });
  });

  // BBB's reports of one fiscal period; the plan's own check date is due on the night the read fails
  const plansOn = (date) => [{ ...PLAN, nextCheck: { date, rule: 'interval' } }];
  it('F-2: one check answers two dates of a report, asked for on two nights: it is ONE first check, and the date that moves after it gets its one second check', () => {
    const p17 = plansOn('2026-12-17');
    const both = bbb(rep('2026-12-16'), rep('2026-12-17'));
    let wakes = applied([], decide({ night: '2026-12-14', plans: p17, earnings: both }));
    wakes = applied(wakes, decide({ night: '2026-12-16', plans: p17, wakes, earnings: both })); // 16 Dec opens
    wakes = applied(wakes, decide({ night: '2026-12-17', plans: p17, wakes, earnings: failed })); // the check date opens
    wakes = applied(wakes, decide({ night: '2026-12-18', plans: p17, wakes, earnings: both })); // 17 Dec: that check answers it
    expect(wakes.find((w) => w.wakeId === idOf('BBB', '2026-12-17'))).toMatchObject({ state: 'withdrawn', withdrawn: { why: 'checked_since', checkedBy: { night: '2026-12-17', closedNight: null } } });
    wakes = closeAll(wakes, '2026-12-18');
    const r21 = decide({ night: '2026-12-21', plans: plans31, wakes, earnings: bbb(rep('2026-12-22')) });
    expect(r21.plans[0].suppressed).toEqual([]);
    const r22 = decide({ night: '2026-12-22', plans: plans31, wakes: applied(wakes, r21), earnings: bbb(rep('2026-12-22')) });
    expect(r22.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_peer'], wakeIds: [idOf('BBB', '2026-12-22')] });
    expect(r22.writes[0].patch).toMatchObject({ state: 'open', rewakeOfNight: '2026-12-18' });
  });
  it('F-2: while the check that answers a report is still owed, a new date it will come after opens nothing; a date after the night it ran is the one second check', () => {
    const p15 = plansOn('2026-12-15');
    const first = idOf('BBB', '2026-12-15');
    let wakes = applied([], decide({ night: '2026-12-14', plans: p15, earnings: bbb(rep('2026-12-15')) }));
    wakes = applied(wakes, decide({ night: '2026-12-15', plans: p15, wakes, earnings: failed }));
    wakes = applied(wakes, decide({ night: '2026-12-16', plans: p15, wakes, earnings: bbb(rep('2026-12-15')) }));
    expect(wakes.find((w) => w.wakeId === first).withdrawn).toMatchObject({ why: 'checked_since', checkedBy: { wakeId: ID15, night: '2026-12-15', closedNight: null } });
    const r17 = decide({ night: '2026-12-17', plans: p15, wakes, earnings: bbb(rep('2026-12-17')) });
    expect(r17.plans[0]).toMatchObject({ outcome: 'woken', wakeIds: [ID15], suppressed: [{ symbol: 'BBB', date: '2026-12-17', code: 'earnings_already_checked' }] });
    wakes = closeAll(applied(wakes, r17), '2026-12-17');
    const r18 = decide({ night: '2026-12-18', plans: plans31, wakes, earnings: bbb(rep('2026-12-21')) });
    expect(applied(wakes, r18).find((w) => w.wakeId === idOf('BBB', '2026-12-21'))).toMatchObject({ state: 'scheduled', rewakeOf: first, rewakeOfNight: '2026-12-17' });
    const r21 = decide({ night: '2026-12-21', plans: plans31, wakes: applied(wakes, r18), earnings: bbb(rep('2026-12-21')) });
    expect(r21.plans[0]).toMatchObject({ outcome: 'woken', wakeIds: [idOf('BBB', '2026-12-21')] });
  });

  it('F-3: on a night the plan cannot be judged, the dates its waiting heads-up read that night are kept, and nothing else of it changes', () => {
    const id17 = idOf('BBB', '2026-12-17');
    // the check ran on 15 Dec and its date was not moved
    let wakes = closeAll(applied([], decide({ earnings: bbb(rep('2026-12-17')) })), '2026-12-15');
    const r16 = decide({ night: '2026-12-16', wakes, earnings: bbb(rep('2026-12-18')) });
    expect(r16.plans[0]).toMatchObject({ outcome: 'not_judged', code: 'check_date_not_moved' });
    expect(r16.writes.map((w) => [w.op, w.doc?.state ?? null, w.patch ?? null])).toEqual([
      ['create', 'not_judged', null],
      ['update', null, { datesRead: [{ night: '2026-12-15', dates: ['2026-12-17'] }, { night: '2026-12-16', dates: ['2026-12-18'] }] }],
    ]);
    expect(r16.summary.changes).toMatchObject({ created: { scheduled: 0, open: 0, not_judged: 1 }, noted: 1, writes: 2 });
    wakes = applied(wakes, r16);
    expect(wakes.find((w) => w.wakeId === id17).state).toBe('scheduled');
    expect(decide({ night: '2026-12-16', wakes, earnings: bbb(rep('2026-12-18')) }).writes).toEqual([]);
    // a failed read adds nothing; neither does a plan whose peers cannot be read, for which no symbol was asked
    expect(decide({ night: '2026-12-17', wakes, earnings: failed }).writes).toEqual([]);
    const unread = decide({ night: '2026-12-17', plans: [{ ...PLAN, research: {} }], wakes, earnings: bbb(rep('2026-12-18')) });
    expect(unread.writes.map((w) => [w.op, w.doc?.key?.code])).toEqual([['create', 'peers_unreadable']]);
  });
});
