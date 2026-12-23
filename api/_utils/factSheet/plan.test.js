// api/_utils/factSheet/plan.test.js
//
// Beta task 5.3 — THE PLAN PART. The plan is made by the research form's and the plan model's own functions, and the
// wakes by the wake job's own decision (__fixtures__/stored.js), so no stored shape is guessed here.

import { describe, it, expect } from 'vitest';
import { stoppedPlanOf } from '../ideaPlans/model.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { CHECK_REQUEST_RECENT_MAX, checkRequestOf, requestClosedRecordOf } from '../planWakes/requests.js';
import { PLAN_WAKE_SCHEMA_ID, wakeIdOf } from '../planWakes/model.js';
import { factsOf } from './model.js';
import { buildSheet, sectorFundOn, wakeIdsOf } from './build.js';
import { readFactSheet, readNightShared } from './reader.js';
import { FOLLOWED_AT, LATER, NIGHT, followedPlan, priceDocs, sessionsThrough, wakeDocsAfter } from './__fixtures__/stored.js';

const no = (why) => ({ value: null, why });
const sheetFrom = async (db, over = {}) => {
  const r = await readFactSheet(db, { symbol: 'DE', night: NIGHT, ...over });
  expect(r.ok, r.code).toBe(true);
  return r.sheet;
};
const planPart = async (plan, docs = priceDocs(), over = {}) => (await sheetFrom(makeWakeDb(docs), { plan, ...over })).plan;
const closed = (docs, night) => Object.fromEntries(Object.entries(docs).map(([k, v]) => [k, k.startsWith('ideaWakes/') && v.state === 'open' ? { ...v, state: 'closed', closed: { night, checkId: 'c1', at: `${night}T23:00:00.000Z` } } : v]));
const OLD = { asOf: '2026-12-11', sessionsOld: 5 };

describe('the plan', () => {
  it('when it was followed, the close on that session, and the three moves from it to the night', async () => {
    const p = await planPart(followedPlan());
    expect(p.followed).toEqual({
      day: { value: '2026-12-11', ...OLD, from: ['ideaPlans/plan-1'] },
      session: { value: '2026-12-11', ...OLD, from: ['ideaPlans/plan-1'] },
      close: { value: 477.7, ...OLD, from: ['dailyBars/DE_2026'] },
    });
    const move = (value, symbol) => ({ value, asOf: NIGHT, from: [`dailyBars/${symbol}_2026`], window: { from: '2026-12-11', to: NIGHT } });
    expect(p.moves).toEqual({ stock: move(490.02 / 477.7 - 1, 'DE'), sectorFund: move(165.98 / 163.51 - 1, 'XLI'), spy: move(727.39 / 705.29 - 1, 'SPY') });
  });
  it('followed on a Saturday: the day is Saturday\'s, the session and its close are Monday\'s', async () => {
    const docs = priceDocs();
    const p = await planPart(followedPlan({ createdAt: '2026-12-12T16:00:00.000Z' }), docs);
    const monday = docs['dailyBars/DE_2026'].bars['2026-12-14'].close;
    expect(p.followed.session).toMatchObject({ asOf: '2026-12-12', sessionsOld: 5 }); // the session was settled the day it was followed
    expect([p.followed.day.value, p.followed.session.value, p.followed.close]).toEqual(['2026-12-12', '2026-12-14', { value: monday, asOf: '2026-12-14', sessionsOld: 4, from: ['dailyBars/DE_2026'] }]);
    expect([p.moves.stock.window.from, p.moves.stock.value]).toEqual(['2026-12-14', 490.02 / monday - 1]);
  });
  it('the day is New York\'s: 11 PM there on Friday is Friday, though it is Saturday in UTC', async () => {
    expect((await planPart(followedPlan({ createdAt: '2026-12-12T04:00:00.000Z' }))).followed.day.value).toBe('2026-12-11');
  });
  it('health and the next check, as stored, dated by the day they were written', async () => {
    const p = await planPart(followedPlan());
    expect(p.health).toEqual({ state: { value: 'not_checked', ...OLD, from: ['ideaPlans/plan-1'] } });
    expect(p.nextCheck).toEqual({
      date: { value: '2026-12-18', ...OLD, from: ['ideaPlans/plan-1'] }, rule: { value: 'first_check', ...OLD, from: ['ideaPlans/plan-1'] }, waitsOn: no('waits_on_no_report'),
    });
  });
  it('a next check that waits on a report says whose', async () => {
    const p = await planPart(followedPlan({ form: { date: '2026-12-22', rule: 'earnings', earningsSymbol: 'CAT', earningsWithin15: [{ symbol: 'CAT', date: '2026-12-22' }] } }));
    expect([p.nextCheck.date.value, p.nextCheck.rule.value, p.nextCheck.waitsOn.value]).toEqual(['2026-12-22', 'earnings', 'CAT']);
  });
  it('a health state a later task writes carries its own date, and the next check that task moved carries the write\'s', async () => {
    const plan = { ...followedPlan(), rev: 2, updatedAt: '2026-12-17T03:00:00.000Z', health: { state: 'quiet', at: '2026-12-15', reason: null }, nextCheck: { date: LATER, rule: 'interval', what: null, earningsSymbol: null } };
    const p = await planPart(plan);
    expect(p.health.state).toMatchObject({ value: 'quiet', asOf: '2026-12-15', sessionsOld: 3 });
    expect([p.nextCheck.date, p.nextCheck.waitsOn]).toEqual([{ value: LATER, asOf: '2026-12-16', sessionsOld: 2, from: ['ideaPlans/plan-1'] }, no('waits_on_no_report')]);
  });
  it('a health state dated the night itself is the night\'s; and a plan with no next check waits on nothing that is known', async () => {
    const p = await planPart({ ...followedPlan(), nextCheck: null, health: { state: 'quiet', at: NIGHT, reason: null } });
    expect([p.health.state, ...Object.values(p.nextCheck)]).toEqual([{ value: 'quiet', asOf: NIGHT, from: ['ideaPlans/plan-1'] }, ...Array(3).fill(no('not_on_the_plan'))]);
  });
  it('the plan part is built only when a plan is handed in, and the stock part is the same with it, without it and for every player', async () => {
    const db = makeWakeDb(priceDocs());
    const alone = await sheetFrom(db);
    const mine = await sheetFrom(db, { plan: followedPlan() });
    const theirs = await sheetFrom(db, { plan: followedPlan({ sessionId: 'plan-2', userId: 'player-two', createdAt: '2026-12-15T15:00:00.000Z' }) });
    expect([alone.plan, alone.read.plan]).toEqual([null, null]);
    for (const s of [mine, theirs]) expect(JSON.stringify([s.stock, s.read.stock])).toBe(JSON.stringify([alone.stock, alone.read.stock]));
  });
  it('no player\'s id and none of research\'s words is on the sheet (rule 9, section 2)', async () => {
    const plan = followedPlan();
    const text = JSON.stringify(await sheetFrom(makeWakeDb(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs())), { plan }));
    for (const s of ['player-one', plan.nextCheck.what, plan.research.fields.wrongIf.text, plan.research.fields.fact.text, plan.research.fields.question.text, plan.story[0].text]) {
      expect(s.length > 5 && !text.includes(s), s).toBe(true);
    }
  });
  it.each([
    ['no id', { planId: '' }], ['no owner', { userId: null }], ['no stock', { choice: null }], ['a status nobody knows', { status: 'paused' }],
    ['an ended plan with no end', { status: 'ended', ended: null }], ['a time that is not one', { createdAt: 'soon' }], ['no last write', { updatedAt: null }],
  ])('a plan with %s is refused, never guessed', async (_what, over) => {
    expect(await readFactSheet(makeWakeDb(priceDocs()), { symbol: 'DE', night: NIGHT, plan: { ...followedPlan(), ...over } })).toEqual({ ok: false, code: 'plan_unreadable' });
  });
  it('a plan for another stock is refused', async () => {
    expect(await readFactSheet(makeWakeDb(priceDocs()), { symbol: 'XLI', night: NIGHT, plan: followedPlan() })).toEqual({ ok: false, code: 'plan_for_another_symbol' });
  });
});

describe('is a check owed', () => {
  const plan = followedPlan(); // its first check is due on the night
  const owed = async (docs, over = {}) => (await planPart(over.plan ?? plan, docs, over)).check.owed;
  const ID = wakeIdOf({ planId: 'plan-1', reason: 'check_date', key: { date: NIGHT } });
  it('an open wake: owed, since which night, and why', async () => {
    expect(await owed(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs()))).toEqual({ value: true, asOf: NIGHT, from: ['ideaWakes'], since: NIGHT, reasons: ['check_date'] });
  });
  it('two open wakes: the earliest night, and both reasons', async () => {
    const early = followedPlan({ createdAt: '2026-12-08T20:00:00.000Z', form: { date: '2026-12-15' } });
    const docs = wakeDocsAfter(early, [{ night: '2026-12-15' }, { night: '2026-12-16', dates: { DE: ['2026-12-17'] } }, { night: '2026-12-17', dates: { DE: ['2026-12-17'] } }, { night: NIGHT, dates: { DE: ['2026-12-17'] } }], priceDocs());
    const fact = await owed(docs, { plan: early });
    expect([fact.value, fact.since, fact.reasons]).toEqual([true, '2026-12-15', ['check_date', 'earnings_own']]);
  });
  it('the wakes handed in in the other order: the same answer', async () => {
    const early = followedPlan({ createdAt: '2026-12-08T20:00:00.000Z', form: { date: '2026-12-15' } });
    const docs = wakeDocsAfter(early, [{ night: '2026-12-15' }, { night: '2026-12-17', dates: { DE: ['2026-12-17'] } }, { night: NIGHT, dates: { DE: ['2026-12-17'] } }], priceDocs());
    const { nights, funds } = await readNightShared(makeWakeDb(docs), NIGHT);
    const histories = new Map([['DE', funds.get('SPY')], ['SPY', funds.get('SPY')], [sectorFundOn({ symbol: 'DE', night: NIGHT, nights }), funds.get('XLI')]]);
    const mine = Object.values(docs).filter((d) => d.wakeId).map((wake) => ({ id: wake.wakeId, wake }));
    const [a, b] = [mine, [...mine].reverse()].map((m) => buildSheet({ symbol: 'DE', night: NIGHT, nights, histories, plan: early, wakes: { night: docs[`ideaWakeNights/${NIGHT}`], requestsCut: false, mine: m } }).sheet);
    expect(a.plan.check.owed).toMatchObject({ since: '2026-12-15', reasons: ['check_date', 'earnings_own'] });
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });
  it('a complete run and no open wake: not owed, a known "no"', async () => {
    const docs = wakeDocsAfter(plan, [{ night: '2026-12-17' }], priceDocs());
    expect(await owed(docs, { night: '2026-12-17' })).toEqual({ value: false, asOf: '2026-12-17', from: ['ideaWakeNights/2026-12-17'] });
  });
  it('a wake its own night\'s check has closed is owed no more', async () => {
    expect((await owed(closed(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs()), NIGHT))).value).toBe(false);
  });
  it('another plan\'s wake, of this player or of another, is not this plan\'s', async () => {
    const [other, theirs] = [followedPlan({ sessionId: 'plan-2' }), followedPlan({ sessionId: 'plan-3', userId: 'player-two' })];
    const docs = wakeDocsAfter(theirs, [{ night: NIGHT }], wakeDocsAfter(other, [{ night: NIGHT }], priceDocs()));
    expect((await owed(docs)).value).toBe(false);
  });
  it('no finished run, a partial one, and an open wake that cannot be read: not known, never "no"', async () => {
    expect(await owed(priceDocs())).toEqual(no('wake_job_not_run'));
    const partial = { ...priceDocs(), [`ideaWakeNights/${NIGHT}`]: { night: NIGHT, state: 'partial' } };
    expect(await owed(partial)).toEqual(no('wake_night_partial'));
    const bad = { ...priceDocs(), [`ideaWakeNights/${NIGHT}`]: { night: NIGHT, state: 'complete' }, 'ideaWakes/abc': { wakeId: 'abc', planId: 'plan-1', userId: 'player-one', state: 'open', reason: 'check_date', opened: null } };
    expect(await owed(bad)).toEqual(no('wake_unreadable'));
  });
  it('a damaged wake: this plan\'s, or one whose plan cannot be read, is said; another plan\'s, or one made after the night, is not; and the rest of the sheet stands', async () => {
    const good = { wakeId: 'abc', planId: 'plan-1', userId: 'player-one', state: 'open', reason: 'check_date', createdNight: '2026-12-16', opened: { night: '2026-12-16' } };
    const night = { [`ideaWakeNights/${NIGHT}`]: { night: NIGHT, state: 'complete' } };
    const said = async (over) => { const f = await owed({ ...priceDocs(), ...night, 'ideaWakes/abc': { ...good, ...over } }); return f.why ?? f.value; };
    expect(await said({})).toBe(true);
    for (const over of [{ reason: undefined }, { opened: null }, { opened: undefined }, { wakeId: 'xyz' }, { planId: null }, { planId: null, opened: null }]) {
      const doc = Object.fromEntries(Object.entries({ ...good, ...over }).filter(([, v]) => v !== undefined));
      const p = await planPart(plan, { ...priceDocs(), ...night, 'ideaWakes/abc': doc });
      expect([p.check.owed, p.followed.close.value], JSON.stringify(over)).toEqual([no('wake_unreadable'), 477.7]);
    }
    expect([await said({ planId: 'plan-2', opened: null }), await said({ planId: 'plan-2' }), await said({ opened: null, createdNight: LATER })]).toEqual([false, false, false]);
    // by id, a wake in a state the rules do not know, or closed with no night, is found too
    const known = { ...priceDocs(), ...night, [`ideaWakes/${ID}`]: { ...good, wakeId: ID } };
    for (const over of [{ state: 'paused' }, { state: 'closed', closed: null }, { state: 'closed' }, { state: 'withdrawn', withdrawn: {} }, { state: 'withdrawn' }, { state: 'closed', closed: { night: LATER }, opened: null }]) {
      expect(await owed({ ...known, [`ideaWakes/${ID}`]: { ...known[`ideaWakes/${ID}`], ...over } }), over.state).toEqual(no('wake_unreadable'));
    }
  });
  it('an open wake is owed whether or not the night\'s run was complete', async () => {
    const docs = wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs());
    docs[`ideaWakeNights/${NIGHT}`].state = 'partial';
    expect((await owed(docs)).value).toBe(true);
  });

  // a night gone by: what was done to a wake later must not change what the night's sheet says
  const later = (docs) => ({ ...docs, [`ideaWakeNights/${LATER}`]: { night: LATER, state: 'complete' } });
  it.each([['check_date', plan, {}], ['earnings_own', followedPlan({ form: { date: '2026-12-29' } }), { DE: ['2026-12-17'] }]])('a %s wake open on the night and closed by a later night\'s check was owed on the night', async (reason, p, dates) => {
    const open = wakeDocsAfter(p, [{ night: '2026-12-17', dates }, { night: NIGHT, dates }], priceDocs());
    const before = await owed(open, { plan: p });
    expect([before.value, before.reasons]).toEqual([true, [reason]]);
    expect(await owed(later(closed(open, LATER)), { plan: p })).toEqual(before);
  });
  it('a peer\'s report, and a player\'s own request, closed since: found too', async () => {
    const peer = followedPlan({ form: { date: '2026-12-29' } });
    peer.research.fields.peers.items = [{ symbol: 'CAT', from: 'research' }];
    const open = wakeDocsAfter(peer, [{ night: '2026-12-17', dates: { CAT: ['2026-12-17'] } }, { night: NIGHT, dates: { CAT: ['2026-12-17'] } }], priceDocs());
    expect((await owed(open, { plan: peer })).reasons).toEqual(['earnings_peer']);
    expect((await owed(later(closed(open, LATER)), { plan: peer })).reasons).toEqual(['earnings_peer']);

    const asked = checkRequestOf({ uid: 'player-one', planId: 'plan-1', requestId: 'r-1', nowIso: '2026-12-17T16:00:00.000Z', plan: peer, record: null });
    expect(asked.ok).toBe(true);
    const wakeId = wakeIdOf({ planId: 'plan-1', reason: 'request', key: { requestId: 'r-1', session: '2026-12-17' } });
    const docs = later({
      ...priceDocs(), [`ideaWakeNights/${NIGHT}`]: { night: NIGHT, state: 'complete' },
      'ideaCheckRequests/plan-1': requestClosedRecordOf(asked.record, { night: '2026-12-17', outcome: 'woken', wakeId, nowIso: '2026-12-18T12:00:00.000Z' }),
      [`ideaWakes/${wakeId}`]: { schema: PLAN_WAKE_SCHEMA_ID, wakeId, planId: 'plan-1', userId: 'player-one', reason: 'request', key: { requestId: 'r-1', session: '2026-12-17' }, state: 'closed', opened: { night: '2026-12-17' }, closed: { night: LATER }, withdrawn: null, reinstated: null, datesRead: null },
    });
    expect(await owed(docs, { plan: peer })).toEqual({ value: true, asOf: NIGHT, from: ['ideaWakes'], since: '2026-12-17', reasons: ['request'] });
    // ten answers since pushed this one out of the record: its wake cannot be looked for, so there is no "no"
    const recent = Array.from({ length: CHECK_REQUEST_RECENT_MAX }, () => ({ requestId: 'r-9', wakeId: null, night: LATER }));
    const cut = (entries) => ({ ...docs, 'ideaCheckRequests/plan-1': { ...docs['ideaCheckRequests/plan-1'], recent: entries } });
    expect(await owed(cut(recent), { plan: peer })).toEqual(no('changed_after_the_night'));
    expect((await owed(cut(recent.slice(1)), { plan: peer })).value).toBe(false);
    expect((await owed(cut([...recent.slice(1), { requestId: 'r-0', wakeId: null, night: NIGHT }]), { plan: peer })).value).toBe(false);
  });
  it('two open wakes for one reason: the reason once', async () => {
    const p = followedPlan({ form: { date: '2026-12-29' } });
    p.research.fields.peers.items = [{ symbol: 'CAT', from: 'research' }, { symbol: 'PCAR', from: 'research' }];
    const dates = { CAT: ['2026-12-17'], PCAR: ['2026-12-17'] };
    const docs = wakeDocsAfter(p, [{ night: '2026-12-17', dates }, { night: NIGHT, dates }], priceDocs());
    expect(Object.values(docs).filter((d) => d.state === 'open').length).toBe(2);
    expect((await owed(docs, { plan: p })).reasons).toEqual(['earnings_peer']);
  });
  it('a full request record: an open wake that is found does not hide one that may be lost, and a broken one is said first', async () => {
    const full = { 'ideaCheckRequests/plan-1': { planId: 'plan-1', recent: Array.from({ length: CHECK_REQUEST_RECENT_MAX }, () => ({ requestId: 'r-9', wakeId: null, night: LATER })) } };
    expect(await owed({ ...wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs()), ...full })).toEqual(no('changed_after_the_night'));
    const broken = { 'ideaWakes/abc': { wakeId: 'abc', planId: 'plan-1', userId: 'player-one', state: 'open', reason: 'check_date', opened: null } };
    expect(await owed({ ...priceDocs(), ...full, ...broken })).toEqual(no('wake_unreadable'));
  });
  it('a request answered with no wake, or with an id that is none, is never looked for', () => {
    const recent = [{ wakeId: null }, {}, null, { wakeId: 'a/b' }, { wakeId: 'c'.repeat(64) }];
    const ids = wakeIdsOf({ plan, night: NIGHT, requests: { recent } });
    expect([ids.every((id) => /^[0-9a-f]{64}$/.test(id)), ids.at(-1)]).toEqual([true, 'c'.repeat(64)]);
  });
  it('a peer only the plan\'s known entries name: its report\'s wake, closed since, is found', async () => {
    const p = followedPlan({ form: { date: '2026-12-29' } });
    p.research.fields.peers.items = [];
    p.known = [...p.known.filter((k) => k.kind !== 'peer'), { kind: 'peer', symbol: 'CAT', source: { from: 'form' } }];
    const dates = { CAT: ['2026-12-17'] };
    const open = wakeDocsAfter(p, [{ night: '2026-12-17', dates }, { night: NIGHT, dates }], priceDocs());
    expect((await owed(later(closed(open, LATER)), { plan: p })).reasons).toEqual(['earnings_peer']);
  });
  it('a peer\'s report on the Saturday before the Sunday the plan was followed, woken for on Monday and closed since: found', async () => {
    const p = followedPlan({ createdAt: '2026-12-13T17:00:00.000Z', form: { date: '2026-12-29' } });
    p.research.fields.peers.items = [{ symbol: 'CAT', from: 'research' }];
    const open = wakeDocsAfter(p, [{ night: '2026-12-14', dates: { CAT: ['2026-12-12'] } }], priceDocs());
    const before = await owed(open, { plan: p, night: '2026-12-14' });
    expect([before.value, before.reasons]).toEqual([true, ['earnings_peer']]);
    expect(await owed(later(closed(open, LATER)), { plan: p, night: '2026-12-14' })).toEqual(before);
  });
  it('a plan written again after the night with a new check date: the wake of the date it had is found all the same', async () => {
    const p = followedPlan({ createdAt: '2026-12-08T20:00:00.000Z', form: { date: '2026-12-15' } });
    const dates = { DE: ['2026-12-16'] };
    const open = wakeDocsAfter(p, [{ night: '2026-12-15', dates }, { night: '2026-12-16', dates }, { night: NIGHT, dates }], priceDocs());
    const before = await owed(open, { plan: p });
    expect(before).toMatchObject({ since: '2026-12-15', reasons: ['check_date', 'earnings_own'] });
    const moved = { ...p, rev: 2, updatedAt: `${LATER}T15:00:00.000Z`, nextCheck: { ...p.nextCheck, date: '2026-12-30' } };
    for (const docs of [later(closed(open, LATER)), later(open)]) expect(await owed(docs, { plan: moved })).toEqual(before);
  });
  it('a form followed long after its check date: the wake for that date, closed since, is found, and so is the read it keeps, whether or not the check date was moved', async () => {
    const old = followedPlan({ createdAt: '2026-12-16T20:00:00.000Z', form: { date: '2026-11-24' } });
    const open = wakeDocsAfter(old, [{ night: '2026-12-16', dates: { DE: ['2027-01-05'] } }, { night: NIGHT, dates: { DE: ['2027-01-05'] } }], priceDocs());
    expect(Object.values(open).filter((d) => d.wakeId).map((d) => [d.reason, d.key.date])).toEqual([['check_date', '2026-11-24']]);
    const before = await planPart(old, open);
    expect(before.check.owed).toMatchObject({ value: true, since: '2026-12-16' });
    expect(before.report.nextDate).toMatchObject({ value: '2027-01-05', asOf: '2026-12-16', readBy: 'wake_job' });
    const moved = { ...old, rev: 2, updatedAt: `${LATER}T15:00:00.000Z`, nextCheck: { ...old.nextCheck, date: '2026-12-30' } };
    const noForm = structuredClone(old); // the plan's own date is enough while it is the form's
    delete noForm.research.fields.nextCheck.date;
    for (const p of [old, moved, noForm]) {
      const { check, report } = await planPart(p, later(closed(open, LATER)));
      expect([check.owed, report.nextDate]).toEqual([before.check.owed, before.report.nextDate]);
    }
  });
  it('a wake withdrawn after the night was open on it; one withdrawn by the night was not', async () => {
    const withdrawn = (night) => Object.fromEntries(Object.entries(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs())).map(([k, v]) => [k, v.state === 'open' ? { ...v, state: 'withdrawn', opened: { night: '2026-12-16' }, createdNight: '2026-12-16', withdrawn: { night, why: 'plan_ended' } } : v]));
    expect([(await owed(later(withdrawn(LATER)))).value, (await owed(later(withdrawn('2026-12-17')))).value]).toEqual([true, false]);
  });
  it('a wake withdrawn after the night and made again since: its first opening is not kept, so it is not known', async () => {
    const docs = later(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs()));
    docs[`ideaWakes/${ID}`] = { ...docs[`ideaWakes/${ID}`], opened: { night: '2026-12-23' }, reinstated: { night: '2026-12-23', after: { night: LATER, why: 'plan_ended' } } };
    expect(await owed(docs)).toEqual(no('changed_after_the_night'));
    // withdrawn by the night's own run (after the night: the job runs the next morning): the same
    docs[`ideaWakes/${ID}`].reinstated.after.night = NIGHT;
    expect(await owed(docs)).toEqual(no('changed_after_the_night'));
    // withdrawn by the night, and made again after it: it was not open on the night
    docs[`ideaWakes/${ID}`].reinstated.after.night = '2026-12-17';
    expect((await owed(docs)).value).toBe(false);
  });
  it('only what may be this player\'s is read: the plan\'s own wakes by id and the player\'s open ones, and no prices twice', async () => {
    const db = makeWakeDb(later(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs())));
    await sheetFrom(db, { plan });
    expect(db.log.queries.map((q) => [q.collection, q.where, q.orderBy])).toEqual([
      ['ideaWakes', [['state', '==', 'open'], ['userId', '==', 'player-one']], null], ['ideaWakeNights', [], ['night', 'desc']],
    ]);
    expect(db.log.commits).toEqual([]);
    const prices = db.log.getAlls.flatMap((g) => g.paths).filter((p) => p.startsWith('dailyBars/DE_'));
    expect(prices).toEqual(['dailyBars/DE_2026']);
  });
});

describe('the next report date code holds', () => {
  const next = async (plan, docs = priceDocs(), over = {}) => (await planPart(plan, docs, over)).report.nextDate;
  const withDates = (...dates) => followedPlan({ form: { earningsRead: 'ok', earningsWithin15: dates.map(([symbol, date]) => ({ symbol, date })) } });
  it('the research form\'s own read, dated by the day it was read; a peer\'s date is never the stock\'s', async () => {
    expect(await next(withDates(['CAT', '2026-12-21'], ['DE', '2026-12-29']))).toEqual({ value: '2026-12-29', ...OLD, from: ['ideaPlans/plan-1'], readBy: 'research_form' });
  });
  it('a report on the night itself counts; one before it does not', async () => {
    expect((await next(withDates(['DE', '2026-12-17'], ['DE', NIGHT]))).value).toBe(NIGHT);
    expect(await next(withDates(['DE', '2026-12-17']))).toEqual(no('no_report_ahead'));
  });
  it('the wake job\'s newest read by the night beats the form\'s older one', async () => {
    const plan = withDates(['DE', '2026-12-29']);
    const docs = wakeDocsAfter(plan, [{ night: '2026-12-17', dates: { DE: ['2026-12-22'] } }, { night: NIGHT, dates: { DE: ['2026-12-23'] } }], priceDocs());
    expect(await next(plan, docs)).toMatchObject({ value: '2026-12-23', asOf: NIGHT, readBy: 'wake_job' });
    expect(await next(plan, docs, { night: '2026-12-17' })).toMatchObject({ value: '2026-12-22', asOf: '2026-12-17', readBy: 'wake_job' });
  });
  it('a plan written again with a new check date, after the night or before it: the read kept by the old date\'s closed wake is still the newest', async () => {
    const plan = withDates(['DE', '2026-12-29']);
    const docs = closed(wakeDocsAfter(plan, [{ night: NIGHT, dates: { DE: ['2027-01-05'] } }], priceDocs({ night: LATER })), LATER);
    const moved = { ...plan, rev: 2, updatedAt: `${LATER}T15:00:00.000Z`, nextCheck: { ...plan.nextCheck, date: '2026-12-30' } };
    const before = await next(plan, docs);
    expect([before.value, await next(moved, docs)]).toEqual(['2027-01-05', before]);
    expect(await next(moved, docs, { night: LATER })).toMatchObject({ value: '2027-01-05', asOf: NIGHT, sessionsOld: 1 });
  });
  it('a wake withdrawn after the night when its plan ended, and made again since: the read its first opening kept is lost, so the older one is not shown', async () => {
    const plan = withDates(['DE', '2026-12-29']);
    const docs = wakeDocsAfter(plan, [{ night: NIGHT, dates: { DE: ['2027-01-05'] } }], priceDocs());
    const key = Object.keys(docs).find((k) => k.startsWith('ideaWakes/'));
    docs[key] = { ...docs[key], opened: { night: '2026-12-23' }, reinstated: { night: '2026-12-23', after: { night: LATER, why: 'plan_ended' } } };
    expect(await next(plan, docs)).toEqual(no('changed_after_the_night'));
  });
  it('two dates ahead in one read: the nearer one', async () => {
    expect((await next(withDates(['DE', '2027-01-06'], ['DE', '2026-12-29']))).value).toBe('2026-12-29');
  });
  it('the dates kept on a peer\'s report wake are the peer\'s: never the stock\'s', async () => {
    const plan = withDates();
    plan.research.fields.peers.items = [{ symbol: 'CAT', from: 'research' }];
    const docs = wakeDocsAfter(plan, [{ night: '2026-12-17', dates: { CAT: ['2026-12-22'] } }], priceDocs());
    expect(Object.values(docs).filter((d) => d.wakeId).map((d) => [d.reason, d.datesRead])).toEqual([['earnings_peer', [{ night: '2026-12-17', dates: ['2026-12-22'] }]]]);
    expect(await next(plan, docs, { night: '2026-12-17' })).toEqual(no('no_report_ahead'));
  });
  it('the newest read listed none: the older date is not shown again', async () => {
    const plan = withDates(['DE', '2026-12-22']);
    const docs = wakeDocsAfter(plan, [{ night: '2026-12-17', dates: { DE: ['2026-12-22'] } }, { night: NIGHT, dates: { DE: [] } }], priceDocs());
    expect(await next(plan, docs)).toEqual(no('no_report_ahead'));
  });
  it('the wake job\'s read as any wake of the plan keeps it: a check date\'s holds what the schedule said of the stock that night', async () => {
    const plan = withDates(['DE', '2026-12-29']); // its check is due on the night; a report over three sessions ahead gets no wake of its own
    const docs = wakeDocsAfter(plan, [{ night: NIGHT, dates: { DE: ['2027-01-05'] } }], priceDocs());
    expect(Object.values(docs).filter((d) => d.wakeId).map((d) => [d.reason, d.datesRead])).toEqual([['check_date', null]]);
    const fact = { value: '2027-01-05', asOf: NIGHT, from: ['ideaWakes'], readBy: 'wake_job' };
    expect(await next(plan, docs)).toEqual(fact);
    // closed by the night's own check, and by a later one: the read it keeps is the same
    for (const night of [NIGHT, LATER]) expect(await next(plan, closed(docs, night))).toEqual(fact);
    // the form's read stands when the job's of the night failed, and is all there is before it
    const failed = structuredClone(docs);
    for (const d of Object.values(failed)) if (d.facts?.earnings) d.facts.earnings.bySymbol.DE = { state: 'failed', reason: 'timeout' };
    expect(await next(plan, failed)).toMatchObject({ value: '2026-12-29', readBy: 'research_form', sessionsOld: 5 });
    expect(await next({ ...plan, research: null }, failed)).toEqual(no('report_dates_read_failed'));
  });
  it('the read kept when a wake was opened later than it was first made; the one it was made again on is not used, since the next time writes over it', async () => {
    const plan = withDates();
    const docs = wakeDocsAfter(plan, [{ night: NIGHT, dates: { DE: ['2026-12-23'] } }], priceDocs());
    const key = Object.keys(docs).find((k) => k.startsWith('ideaWakes/') && docs[k].reason === 'check_date');
    const wake = docs[key];
    const older = structuredClone(wake.facts);
    older.night = '2026-12-16';
    older.earnings.bySymbol.DE.reports[0].date = '2026-12-31';
    for (const k of Object.keys(docs)) if (k.startsWith('ideaWakes/') && k !== key) delete docs[k];
    const put = async (over) => (await next(plan, { ...docs, [key]: { ...wake, facts: older, ...over } })).value;
    expect([await put({}), await put({ opened: { ...wake.opened, facts: wake.facts } }), await put({ reinstated: { night: NIGHT, after: null, facts: wake.facts } })]).toEqual(['2026-12-31', '2026-12-23', '2026-12-31']);
  });
  it('the form\'s read and the wake job\'s made on one day: the job\'s, which ran after it', async () => {
    const plan = withDates(['DE', '2026-12-29']);
    plan.research.updatedAt = `${NIGHT}T18:00:00.000Z`;
    const docs = wakeDocsAfter(plan, [{ night: NIGHT, dates: { DE: ['2026-12-23'] } }], priceDocs());
    expect(await next(plan)).toMatchObject({ value: '2026-12-29', asOf: NIGHT, readBy: 'research_form' });
    expect(await next(plan, docs)).toMatchObject({ value: '2026-12-23', asOf: NIGHT, readBy: 'wake_job' });
  });
  it('two reads of one night: the later one', async () => {
    const plan = withDates();
    const docs = wakeDocsAfter(plan, [{ night: NIGHT, dates: { DE: ['2026-12-22'] } }], priceDocs());
    const key = Object.keys(docs).find((k) => k.startsWith('ideaWakes/') && docs[k].reason === 'earnings_own');
    docs[key].datesRead.push({ night: NIGHT, dates: ['2026-12-23'] }); // its facts, and the check date's, still hold the 22nd
    expect((await next(plan, docs)).value).toBe('2026-12-23');
  });
  it('a read that listed none, a read that failed, and a read too old to cover the night are three different answers', async () => {
    expect(await next(withDates())).toEqual(no('no_report_ahead'));
    expect(await next(followedPlan({ form: { earningsRead: 'failed' } }))).toEqual(no('report_dates_read_failed'));
    // read on 24 Nov, 15 sessions ahead is 15 Dec: it says nothing about the days after
    const old = withDates();
    old.createdAt = old.updatedAt = old.research.updatedAt = '2026-11-24T20:00:00.000Z';
    expect(sessionsThrough(NIGHT).filter((d) => d > '2026-11-24').length).toBeGreaterThan(15);
    expect(await next(old)).toEqual(no('not_kept_yet'));
    // read on 27 Nov, the 15th session ahead is the night itself: nothing after it was asked about; read on the 30th, one day was
    for (const [day, why] of [['2026-11-27', 'not_kept_yet'], ['2026-11-30', 'no_report_ahead']]) {
      old.createdAt = old.updatedAt = old.research.updatedAt = `${day}T20:00:00.000Z`;
      expect(await next(old), day).toEqual(no(why));
    }
  });
  it('the three symbols whose dates are marked unknown say so, whatever is stored', async () => {
    const plan = withDates(['GEF-B', '2026-12-22']);
    plan.choice.symbol = 'GEF-B';
    const r = await readFactSheet(makeWakeDb(priceDocs({ symbols: ['GEF-B', 'XLB', 'SPY'] })), { symbol: 'GEF-B', night: NIGHT, plan });
    expect(r.sheet.plan.report.nextDate).toEqual(no('vendor_code_unknown'));
  });
});

describe('a plan the night does not know', () => {
  const nulls = (p) => [...new Set(factsOf({ stock: {}, plan: p }).filter(([path]) => !path.startsWith('plan.later')).map(([, f]) => f.why))];
  it('followed after the night: every fact is not known, for that reason, and no wake is looked for', async () => {
    const db = makeWakeDb(priceDocs());
    expect(nulls((await sheetFrom(db, { plan: followedPlan({ createdAt: '2026-12-19T16:00:00.000Z' }) })).plan)).toEqual(['followed_after_the_night']);
    expect(db.log.queries).toEqual([]);
  });
  it('stopped by the night: every fact is not known; stopped after it: the sheet is the one it was', async () => {
    const plan = followedPlan();
    expect(nulls(await planPart(stoppedPlanOf(plan, { nowIso: '2026-12-16T15:00:00.000Z' })))).toEqual(['plan_had_ended']);
    const docs = wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs());
    expect(await planPart(stoppedPlanOf(plan, { nowIso: `${LATER}T15:00:00.000Z` }), docs)).toEqual(await planPart(plan, docs));
  });
  it('followed on the weekend before the night: its first session is the night, so there is no move yet', async () => {
    const p = await planPart(followedPlan({ createdAt: '2026-12-12T16:00:00.000Z' }), priceDocs(), { night: '2026-12-14' });
    expect([p.followed.session.value, ...Object.values(p.moves)]).toEqual(['2026-12-14', ...Array(3).fill(no('followed_this_night'))]);
  });
  it('followed on the night: no move yet, the close on that session is the night\'s, and the next check and health are of the night', async () => {
    const p = await planPart(followedPlan({ createdAt: `${NIGHT}T18:00:00.000Z` }));
    const from = ['ideaPlans/plan-1'];
    expect([p.nextCheck.date, p.nextCheck.rule, p.nextCheck.waitsOn, p.health.state]).toEqual([{ value: NIGHT, asOf: NIGHT, from }, { value: 'first_check', asOf: NIGHT, from }, no('waits_on_no_report'), { value: 'not_checked', asOf: NIGHT, from }]);
    expect([p.moves, p.followed.close.value]).toEqual([{ stock: no('followed_this_night'), sectorFund: no('followed_this_night'), spy: no('followed_this_night') }, 490.02]);
  });
  it('written again after the night: what its next check and health were is not kept, and the later values are not shown', async () => {
    const plan = { ...followedPlan(), rev: 2, updatedAt: `${LATER}T15:00:00.000Z`, health: { state: 'strained', at: LATER, reason: null }, nextCheck: { date: '2026-12-30', rule: 'interval', what: null, earningsSymbol: null } };
    const docs = { ...priceDocs(), [`ideaWakeNights/${NIGHT}`]: { night: NIGHT, state: 'complete' } };
    const p = await planPart(plan, docs);
    expect([p.health.state, ...Object.values(p.nextCheck)]).toEqual(Array(4).fill(no('changed_after_the_night')));
    expect(p.check.owed).toEqual({ value: false, asOf: NIGHT, from: [`ideaWakeNights/${NIGHT}`] });
    expect(p.followed.close.value).toBe(477.7);
    expect(JSON.stringify(p)).not.toMatch(/strained|2026-12-30/);
  });
  it('written again before the night and stopped after it, or written after its stop: when its next check was set is not kept, so it is not shown', async () => {
    const moved = { ...followedPlan(), rev: 2, updatedAt: '2026-12-16T15:00:00.000Z', nextCheck: { date: '2026-12-30', rule: 'interval', what: null, earningsSymbol: null } };
    const stopped = stoppedPlanOf(moved, { nowIso: `${LATER}T15:00:00.000Z` });
    const written = { ...stoppedPlanOf(followedPlan(), { nowIso: `${LATER}T15:00:00.000Z` }), updatedAt: '2026-12-22T15:00:00.000Z' };
    expect([moved.rev, stopped.rev, written.rev]).toEqual([2, 3, 2]);
    expect((await planPart(moved)).nextCheck.date).toMatchObject({ value: '2026-12-30', asOf: '2026-12-16' });
    for (const p of [stopped, written]) expect((await planPart(p)).nextCheck.date).toEqual(no('changed_after_the_night'));
  });
  it('FOLLOWED_AT is a time on a session, so the rows above mean what they say', () => {
    expect(sessionsThrough(NIGHT)).toContain(FOLLOWED_AT.slice(0, 10));
  });
});
