// api/_utils/factSheet/plan.test.js
//
// Beta task 5.3 — THE PLAN PART. The plan is made by the research form's and the plan model's own functions, and the
// wakes by the wake job's own decision (__fixtures__/stored.js), so no stored shape is guessed here.

import { describe, it, expect } from 'vitest';
import { stoppedPlanOf } from '../ideaPlans/model.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { checkRequestOf, requestClosedRecordOf } from '../planWakes/requests.js';
import { PLAN_WAKE_SCHEMA_ID, wakeIdOf } from '../planWakes/model.js';
import { factsOf } from './model.js';
import { readFactSheet } from './reader.js';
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
    expect(await owed(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs()))).toEqual({ value: true, asOf: NIGHT, from: [`ideaWakes/${ID}`], since: NIGHT, reasons: ['check_date'] });
  });
  it('two open wakes: the earliest night, and both reasons', async () => {
    const early = followedPlan({ createdAt: '2026-12-08T20:00:00.000Z', form: { date: '2026-12-15' } });
    const docs = wakeDocsAfter(early, [{ night: '2026-12-15' }, { night: '2026-12-16', dates: { DE: ['2026-12-17'] } }, { night: '2026-12-17', dates: { DE: ['2026-12-17'] } }, { night: NIGHT, dates: { DE: ['2026-12-17'] } }], priceDocs());
    const fact = await owed(docs, { plan: early });
    expect([fact.value, fact.since, fact.reasons, fact.from.length]).toEqual([true, '2026-12-15', ['check_date', 'earnings_own'], 2]);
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
    expect(await owed(docs, { plan: peer })).toEqual({ value: true, asOf: NIGHT, from: [`ideaWakes/${wakeId}`], since: '2026-12-17', reasons: ['request'] });
  });
  it('a wake withdrawn after the night was open on it; one withdrawn by the night was not', async () => {
    const withdrawn = (night) => Object.fromEntries(Object.entries(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs())).map(([k, v]) => [k, v.state === 'open' ? { ...v, state: 'withdrawn', withdrawn: { night, why: 'plan_ended' } } : v]));
    expect([(await owed(later(withdrawn(LATER)))).value, (await owed(later(withdrawn(NIGHT)))).value]).toEqual([true, false]);
  });
  it('a wake withdrawn after the night and made again since: its first opening is not kept, so it is not known', async () => {
    const docs = later(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs()));
    docs[`ideaWakes/${ID}`] = { ...docs[`ideaWakes/${ID}`], opened: { night: '2026-12-23' }, reinstated: { night: '2026-12-23', after: { night: LATER, why: 'plan_ended' } } };
    expect(await owed(docs)).toEqual(no('changed_after_the_night'));
    // withdrawn by the night, and made again after it: it was not open on the night
    docs[`ideaWakes/${ID}`].reinstated.after.night = NIGHT;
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
    expect(await next(withDates(['DE', '2026-12-17']))).toEqual(no('none_listed'));
  });
  it('the wake job\'s newest read by the night beats the form\'s older one', async () => {
    const plan = withDates(['DE', '2026-12-29']);
    const docs = wakeDocsAfter(plan, [{ night: '2026-12-17', dates: { DE: ['2026-12-22'] } }, { night: NIGHT, dates: { DE: ['2026-12-23'] } }], priceDocs());
    expect(await next(plan, docs)).toMatchObject({ value: '2026-12-23', asOf: NIGHT, readBy: 'wake_job' });
    expect(await next(plan, docs, { night: '2026-12-17' })).toMatchObject({ value: '2026-12-22', asOf: '2026-12-17', readBy: 'wake_job' });
  });
  it('the newest read listed none: the older date is not shown again', async () => {
    const plan = withDates(['DE', '2026-12-22']);
    const docs = wakeDocsAfter(plan, [{ night: '2026-12-17', dates: { DE: ['2026-12-22'] } }, { night: NIGHT, dates: { DE: [] } }], priceDocs());
    expect(await next(plan, docs)).toEqual(no('none_listed'));
  });
  it('two reads of one night: the later one', async () => {
    const plan = withDates();
    const docs = wakeDocsAfter(plan, [{ night: NIGHT, dates: { DE: ['2026-12-22'] } }], priceDocs());
    const key = Object.keys(docs).find((k) => k.startsWith('ideaWakes/') && docs[k].reason === 'earnings_own');
    docs[key].datesRead.push({ night: NIGHT, dates: ['2026-12-23'] });
    expect((await next(plan, docs)).value).toBe('2026-12-23');
  });
  it('a read that listed none, a read that failed, and a read too old to cover the night are three different answers', async () => {
    expect(await next(withDates())).toEqual(no('none_listed'));
    expect(await next(followedPlan({ form: { earningsRead: 'failed' } }))).toEqual(no('report_dates_read_failed'));
    // read on 24 Nov, 15 sessions ahead is 15 Dec: it says nothing about the days after
    const old = withDates();
    old.createdAt = old.updatedAt = old.research.updatedAt = '2026-11-24T20:00:00.000Z';
    expect(sessionsThrough(NIGHT).filter((d) => d > '2026-11-24').length).toBeGreaterThan(15);
    expect(await next(old)).toEqual(no('not_kept_yet'));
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
  it('followed on the night: no move yet, and the close on that session is the night\'s', async () => {
    const p = await planPart(followedPlan({ createdAt: `${NIGHT}T18:00:00.000Z` }));
    expect([p.moves, p.followed.close.value]).toEqual([{ stock: no('followed_this_night'), sectorFund: no('followed_this_night'), spy: no('followed_this_night') }, 490.02]);
  });
  it('written again after the night: what its next check and health were is not kept, and the later values are not shown', async () => {
    const plan = { ...followedPlan(), rev: 2, updatedAt: `${LATER}T15:00:00.000Z`, health: { state: 'strained', at: LATER, reason: null }, nextCheck: { date: '2026-12-30', rule: 'interval', what: null, earningsSymbol: null } };
    const docs = { ...priceDocs(), [`ideaWakeNights/${NIGHT}`]: { night: NIGHT, state: 'complete' } };
    const p = await planPart(plan, docs);
    expect([p.health.state, ...Object.values(p.nextCheck), p.check.owed]).toEqual(Array(5).fill(no('changed_after_the_night')));
    expect(p.followed.close.value).toBe(477.7);
    expect(JSON.stringify(p)).not.toMatch(/strained|2026-12-30/);
  });
  it('FOLLOWED_AT is a time on a session, so the rows above mean what they say', () => {
    expect(sessionsThrough(NIGHT)).toContain(FOLLOWED_AT.slice(0, 10));
  });
});
