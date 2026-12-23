// api/_utils/planWakes/store.test.js
//
// The wake store (store.js, beta task 3.1, session 2): the reads' shapes (each answered by the automatic single-field
// indexes), one plan's writes applied all or none and only over what was decided on, the night's document, and task
// 3.2's one write. The whole run is run.test.js; the same store on the emulator is test/rules/planWakeStore.rules.mjs.

import { describe, it, expect } from 'vitest';
import {
  wakeProblemOf, readFollowedPlans, readPlansByIds, readWakesByIds, readActiveWakes, readWakeHistory, readUnknownStates,
  readOpenRequests, readNight, applyPlanWrites, recordNight, addCounts, missedNightsOf, closeWakesIn,
  READ_BY_ID_MAX, MISSED_NIGHTS_MAX, NIGHT_STATES, WAKE_PROBLEM_CODES,
} from './store.js';
import { WAKE_STATES, latestNightOf, NIGHT_FINAL_AFTER_MS } from './model.js';
import { PLAN_FIELDS_READ, WAKE_FIELDS_READ } from './rules.js';
import { makeWakeDb } from './__fixtures__/wakeDb.js';

const NIGHT = '2026-12-15';
const NOW = '2026-12-16T11:45:00.000Z';
const id = (c) => c.repeat(64);
const wake = (wakeId, patch = {}) => ({ wakeId, planId: 'plan-1', userId: 'u-1', planRev: 1, reason: 'check_date', key: { date: NIGHT }, state: 'open', opened: { night: NIGHT, late: false, nightCloseIso: '2026-12-15T21:00:00.000Z' }, withdrawn: null, closed: null, facts: { night: NIGHT }, ...patch });
const seedWakes = (...ws) => Object.fromEntries(ws.map((w) => [`ideaWakes/${w.wakeId}`, w]));

describe('the reads: what each asks for, and that none needs a composite index', () => {
  it('every query is one range or one equality on one field, through the rules\' own masks', async () => {
    const db = makeWakeDb();
    await readFollowedPlans(db);
    await readActiveWakes(db);
    await readWakeHistory(db, NIGHT);
    await readUnknownStates(db);
    await readOpenRequests(db);
    await readNight(db, NIGHT);
    expect(db.log.queries).toEqual([
      { collection: 'ideaPlans', where: [['status', '==', 'following']], orderBy: null, limit: null, select: [...PLAN_FIELDS_READ] },
      { collection: 'ideaWakes', where: [['state', '==', 'scheduled']], orderBy: null, limit: null, select: [...WAKE_FIELDS_READ] },
      { collection: 'ideaWakes', where: [['state', '==', 'open']], orderBy: null, limit: null, select: [...WAKE_FIELDS_READ] },
      // 63 sessions before 15 Dec 2026, counted by hand: 10 in December, 20 in November (Thanksgiving closed), 22 in
      // October, and the last 11 of September
      { collection: 'ideaWakes', where: [['opened.night', '>=', '2026-09-16']], orderBy: null, limit: null, select: [...WAKE_FIELDS_READ] },
      { collection: 'ideaWakes', where: [['withdrawn.night', '>=', '2026-09-16']], orderBy: null, limit: null, select: [...WAKE_FIELDS_READ] },
      { collection: 'ideaWakes', where: [['state', 'not-in', [...WAKE_STATES]]], orderBy: null, limit: null, select: [...WAKE_FIELDS_READ] },
      { collection: 'ideaCheckRequests', where: [['open.session', '>', '']], orderBy: null, limit: null, select: null },
      { collection: 'ideaWakeNights', where: [], orderBy: ['night', 'desc'], limit: 1, select: ['night'] },
    ]);
  });
  it('by id: in requests of at most 300, a missing document left out, a plan kept under another\'s id with no id', async () => {
    const db = makeWakeDb({ 'ideaPlans/p-0': { planId: 'p-0', status: 'ended', words: 'x' }, 'ideaPlans/p-1': { planId: 'p-9', status: 'ended' }, ...seedWakes(wake(id('a'))) });
    const ids = Array.from({ length: READ_BY_ID_MAX + 1 }, (_, k) => `p-${k}`);
    expect(await readPlansByIds(db, ids)).toEqual([{ planId: 'p-0', status: 'ended' }, { planId: null, status: 'ended' }]);
    expect(db.log.getAlls.map((g) => [g.paths.length, g.fieldMask])).toEqual([[300, [...PLAN_FIELDS_READ]], [1, [...PLAN_FIELDS_READ]]]);
    expect(await readWakesByIds(db, [id('a'), id('b')])).toEqual([{ id: id('a'), wake: wake(id('a')) }]);
    expect(await readWakesByIds(db, [])).toEqual([]);
  });
  it('an open request is read whole, a closed one is not, and one kept under another plan\'s id has no plan', async () => {
    const open = { requestId: 'r-1', at: NOW, session: NIGHT };
    const db = makeWakeDb({ 'ideaCheckRequests/plan-1': { planId: 'plan-1', userId: 'u-1', open, recent: [] }, 'ideaCheckRequests/plan-2': { planId: 'plan-2', open: null, recent: [{ session: NIGHT }] }, 'ideaCheckRequests/plan-3': { planId: 'plan-1', open } });
    expect(await readOpenRequests(db)).toEqual([{ planId: 'plan-1', userId: 'u-1', open, recent: [] }, { planId: null, open }]);
  });
  it('what is wrong with a stored wake, by code', () => {
    expect(wakeProblemOf(wake(id('a')), id('a'))).toBe(null);
    const cases = [[null, 'unreadable'], [[], 'unreadable'], [wake(id('b')), 'id_mismatch'], [wake(id('a'), { planId: ' ' }), 'plan_missing'], [wake(id('a'), { planId: 'a/b' }), 'plan_missing'], [wake(id('a'), { planId: '..' }), 'plan_missing'], [wake(id('a'), { planId: '__x__' }), 'plan_missing'], [wake(id('a'), { state: 'paused' }), 'state_unknown'], [wake(id('a'), { state: undefined }), 'state_unknown'], [wake(id('a'), { opened: null }), 'opened_missing']];
    for (const [w, code] of cases) expect(wakeProblemOf(w, id('a'))).toBe(code);
    expect(new Set(cases.map(([, c]) => c))).toEqual(new Set(WAKE_PROBLEM_CODES));
    for (const state of WAKE_STATES.filter((s) => s !== 'open')) expect(wakeProblemOf(wake(id('a'), { state, opened: null }), id('a'))).toBe(null);
  });
});

describe('applyPlanWrites: one plan\'s writes, all of them or none, only over what was decided on', () => {
  const plan = { planId: 'plan-1', userId: 'u-1', rev: 3, status: 'following' };
  const record = { schema: 'fantasytrades.checkRequest/1', planId: 'plan-1', userId: 'u-1', open: { requestId: 'r-1', at: NOW, session: NIGHT }, recent: [], updatedAt: NOW };
  const seed = () => ({ 'ideaPlans/plan-1': plan, ...seedWakes(wake(id('a'), { state: 'scheduled', opened: null })), 'ideaCheckRequests/plan-1': record });
  const w = { planId: 'plan-1', planRev: 3 };
  const create = { op: 'create', ...w, wakeId: id('b'), doc: wake(id('b')) };
  const update = { op: 'update', ...w, wakeId: id('a'), from: 'scheduled', patch: { state: 'withdrawn', withdrawn: { night: NIGHT, why: 'date_gone' } } };
  const close = { op: 'request', ...w, from: 'r-1', record: { ...record, open: null, recent: [{ requestId: 'r-1', outcome: 'woken' }] } };
  const all = [create, update, close];

  it('applies every write together, in order, and reads the plan without writing it', async () => {
    const db = makeWakeDb(seed());
    expect(await applyPlanWrites(db, all)).toBe('applied');
    expect(db.log.commits).toHaveLength(1);
    expect(db.log.commits[0].map((x) => [x.op, x.path])).toEqual([['create', `ideaWakes/${id('b')}`], ['update', `ideaWakes/${id('a')}`], ['set', 'ideaCheckRequests/plan-1']]);
    expect(db.peek(`ideaWakes/${id('b')}`)).toEqual(create.doc);
    expect(db.peek(`ideaWakes/${id('a')}`)).toEqual({ ...wake(id('a'), { state: 'scheduled', opened: null }), ...update.patch });
    expect(db.peek('ideaCheckRequests/plan-1')).toEqual(close.record);
    expect(db.peek('ideaPlans/plan-1')).toEqual(plan);
  });
  it.each([
    ['the plan is gone', (db) => db.put('ideaPlans/plan-1', plan) ?? null, 'plan_gone', { 'ideaPlans/plan-1': undefined }],
    ['the plan\'s rev moved', null, 'rev_moved', { 'ideaPlans/plan-1': { ...plan, rev: 4 } }],
    ['the plan has no rev any more', null, 'rev_moved', { 'ideaPlans/plan-1': { planId: 'plan-1' } }],
    ['the new wake is there already', null, 'wake_exists', seedWakes(wake(id('b'), { state: 'closed' }))],
    ['the wake moved on', null, 'wake_moved', seedWakes(wake(id('a')))],
    ['the wake to change is gone', null, 'wake_moved', { [`ideaWakes/${id('a')}`]: undefined }],
    ['the open request is another', null, 'request_moved', { 'ideaCheckRequests/plan-1': { ...record, open: { ...record.open, requestId: 'r-2' } } }],
    ['the open request is closed', null, 'request_moved', { 'ideaCheckRequests/plan-1': { ...record, open: null } }],
    ['the request\'s record is gone', null, 'request_moved', { 'ideaCheckRequests/plan-1': undefined }],
  ])('%s: nothing at all is written, and the code says so', async (_, __, code, patch) => {
    const db = makeWakeDb(Object.fromEntries(Object.entries({ ...seed(), ...patch }).filter(([, v]) => v !== undefined)));
    const before = db.everything();
    expect(await applyPlanWrites(db, all)).toBe(code);
    expect(db.everything()).toEqual(before);
    expect(db.log.commits).toEqual([]);
  });
  // the writes as the rules really make them carry the night, the rev and the run's time (review B-2)
  const at = (iso) => [
    { ...create, doc: { ...create.doc, planRev: w.planRev, createdNight: NIGHT, createdAt: iso } },
    update,
    { ...close, record: { ...close.record, recent: [{ requestId: 'r-1', outcome: 'woken', night: NIGHT }] } },
  ];
  it('saved, and the answer lost: run again, it finds its own writes and says applied, writing nothing more', async () => {
    const db = makeWakeDb(seed());
    expect(await applyPlanWrites(db, at(NOW))).toBe('applied');
    const before = db.everything();
    expect(await applyPlanWrites(db, at(NOW))).toBe('applied');
    expect(db.everything()).toEqual(before);
    expect(db.log.commits).toHaveLength(1);
  });
  it('the same run delivered twice: the second finds all of it there and says so; nothing is missing, so it is no failure', async () => {
    const db = makeWakeDb(seed());
    await applyPlanWrites(db, at(NOW));
    const before = db.everything();
    expect(await applyPlanWrites(db, at('2026-12-16T11:45:00.777Z'))).toBe('already');
    expect(db.everything()).toEqual(before);
  });
  it.each([
    ['one wake of the list is not there', (d) => { delete d[`ideaWakes/${id('b')}`]; }, 'wake_moved'],
    ['the wake there was made on another night', (d) => { d[`ideaWakes/${id('b')}`].createdNight = '2026-12-14'; }, 'wake_exists'],
    ['the wake there was made on another rev', (d) => { d[`ideaWakes/${id('b')}`].planRev = 99; }, 'wake_exists'],
    ['the wake there has been closed since', (d) => { d[`ideaWakes/${id('b')}`].state = 'closed'; }, 'wake_exists'],
    ['the other wake was withdrawn on another night', (d) => { d[`ideaWakes/${id('a')}`].withdrawn.night = '2026-12-14'; }, 'wake_exists'],
    ['the request was not closed', (d) => { d['ideaCheckRequests/plan-1'] = record; }, 'wake_exists'],
  ])('%s: not "already", and refused as before', async (_, spoil, code) => {
    const db = makeWakeDb(seed());
    await applyPlanWrites(db, at(NOW));
    const docs = db.everything();
    spoil(docs);
    const other = makeWakeDb(docs);
    expect(await applyPlanWrites(other, at('2026-12-16T11:45:00.777Z'))).toBe(code);
    expect(other.everything()).toEqual(docs);
  });
  it.each([
    ['opened', 'scheduled', { state: 'open', opened: { night: NIGHT, late: false } }],
    ['reinstated', 'withdrawn', { state: 'scheduled', withdrawn: null, reinstated: { night: NIGHT } }],
  ])('a wake %s on another night is not this night\'s write: refused as moved, not "already" (the refuter, W-7)', async (field, from, patch) => {
    const write = { op: 'update', ...w, wakeId: id('a'), from, patch };
    const there = (night) => makeWakeDb({ ...seed(), ...seedWakes(wake(id('a'), { ...patch, [field]: { ...patch[field], night } })) });
    expect(await applyPlanWrites(there(NIGHT), [write])).toBe('already');
    expect(await applyPlanWrites(there('2026-12-14'), [write])).toBe('wake_moved');
  });
  describe('a night\'s dates added to a wake (the founder\'s answer of 22 Dec 2026)', () => {
    const on = (night, ...dates) => ({ night, dates });
    const held = [on('2026-12-14', '2026-12-17')];
    const heads = (patch) => seedWakes(wake(id('a'), { state: 'scheduled', opened: null, datesRead: held, ...patch }));
    const note = { op: 'update', ...w, wakeId: id('a'), from: 'scheduled', patch: { datesRead: [...held, on(NIGHT, '2026-12-17')] } };
    const gone = { op: 'update', ...w, wakeId: id('a'), from: 'scheduled', patch: { state: 'withdrawn', withdrawn: { night: NIGHT, why: 'date_gone' }, datesRead: [...held, on(NIGHT)] } };
    it('alone, it changes that list and nothing else; delivered twice, the second finds it there', async () => {
      const db = makeWakeDb({ ...seed(), ...heads() });
      expect(await applyPlanWrites(db, [note])).toBe('applied');
      expect(db.peek(`ideaWakes/${id('a')}`)).toEqual(wake(id('a'), { state: 'scheduled', opened: null, datesRead: note.patch.datesRead }));
      expect(await applyPlanWrites(db, [note])).toBe('already');
      expect(db.log.commits).toHaveLength(1);
    });
    it('beside a new wake, delivered twice: the second finds both there, and nothing is refused', async () => {
      const db = makeWakeDb({ ...seed(), ...heads() });
      const [made] = at(NOW);
      expect(await applyPlanWrites(db, [made, note])).toBe('applied');
      expect(await applyPlanWrites(db, [at('2026-12-16T11:45:00.777Z')[0], note])).toBe('already');
    });
    it.each([
      ['another run added the night with other dates', note, { datesRead: [...held, on(NIGHT, '2026-12-18')] }, 'applied', [...held, on(NIGHT, '2026-12-18'), on(NIGHT, '2026-12-17')]],
      ['the list it read is not the one there', note, { datesRead: [] }, 'applied', [on(NIGHT, '2026-12-17')]],
      ['a withdrawal, and another run added the night first', gone, { datesRead: [...held, on(NIGHT, '2026-12-18')] }, 'applied', [...held, on(NIGHT, '2026-12-18'), on(NIGHT)]],
      ['a withdrawal there, its night\'s dates others', gone, { ...gone.patch, datesRead: [...held, on(NIGHT, '2026-12-18')] }, 'already', [...held, on(NIGHT, '2026-12-18'), on(NIGHT)]],
    ])('%s: tonight\'s dates are added after the ones there, so no answer of either run is lost (the fresh review, F-4)', async (_, write, patch, outcome, dates) => {
      const db = makeWakeDb({ ...seed(), ...heads(patch) });
      expect(await applyPlanWrites(db, [write])).toBe(outcome);
      expect(db.peek(`ideaWakes/${id('a')}`)).toEqual(wake(id('a'), { state: 'scheduled', opened: null, ...write.patch, datesRead: dates }));
      // and once: the same run again finds them there
      const before = db.everything();
      expect(await applyPlanWrites(db, [write])).toBe('already');
      expect(db.everything()).toEqual(before);
    });
    it('a wake two runs make at once, each with its own answer: made once, with both (the fresh review, F-4)', async () => {
      const db = makeWakeDb(seed());
      const [made] = at(NOW);
      const makes = (iso, ...dates) => ({ ...made, doc: { ...made.doc, createdAt: iso, datesRead: [on(NIGHT, ...dates)] } });
      expect(await applyPlanWrites(db, [makes(NOW, '2026-12-17')])).toBe('applied');
      expect(await applyPlanWrites(db, [makes('2026-12-16T11:45:00.777Z', '2026-12-17', '2026-12-30')])).toBe('already');
      expect(db.peek(`ideaWakes/${id('b')}`)).toEqual({ ...makes(NOW).doc, datesRead: [on(NIGHT, '2026-12-17'), on(NIGHT, '2026-12-17', '2026-12-30')] });
    });
    it('the wake was closed since: refused as moved, and a closed wake is not written', async () => {
      const db = makeWakeDb({ ...seed(), ...heads({ state: 'closed', datesRead: note.patch.datesRead }) });
      const before = db.everything();
      expect(await applyPlanWrites(db, [note])).toBe('wake_moved');
      expect(db.everything()).toEqual(before);
    });
  });
  it('a request closed on another night is not this night\'s write (the refuter, W-7)', async () => {
    const [, , write] = at(NOW);
    const there = (night) => makeWakeDb({ ...seed(), 'ideaCheckRequests/plan-1': { ...record, open: null, recent: [{ requestId: 'r-1', outcome: 'woken', night }] } });
    expect(await applyPlanWrites(there(NIGHT), [write])).toBe('already');
    expect(await applyPlanWrites(there('2026-12-14'), [write])).toBe('request_moved');
  });
  it('a plan that changes while the transaction runs: it starts over, sees the new rev and writes nothing', async () => {
    const db = makeWakeDb(seed());
    db.beforeNextCommit(() => db.put('ideaPlans/plan-1', { ...plan, rev: 4 }));
    expect(await applyPlanWrites(db, all)).toBe('rev_moved');
    expect(db.log.attempts).toBe(2);
    expect(db.peek(`ideaWakes/${id('b')}`)).toBeUndefined();
  });
  it('a plan with no rev decided on: only while it still has none', async () => {
    const none = { ...create, planRev: null };
    expect(await applyPlanWrites(makeWakeDb({ 'ideaPlans/plan-1': { planId: 'plan-1' } }), [none])).toBe('applied');
    expect(await applyPlanWrites(makeWakeDb({ 'ideaPlans/plan-1': plan }), [none])).toBe('rev_moved');
  });
  it.each([
    ['no writes', []],
    ['two plans', [create, { ...update, planId: 'plan-2' }]],
    ['two revs', [create, { ...update, planRev: 4 }]],
    ['one wake twice', [create, { ...update, wakeId: id('b') }]],
    ['two request closes', [close, close]],
    ['a write it does not know', [create, { ...w, op: 'delete', wakeId: id('a') }]],
  ])('%s: a caller\'s bug, refused before any read', async (_, writes) => {
    const db = makeWakeDb(seed());
    await expect(applyPlanWrites(db, writes)).rejects.toThrow(TypeError);
    expect(db.log.getAlls).toEqual([]);
  });
});

describe('recordNight: a past night is never rewritten (R-5)', () => {
  const summary = { night: NIGHT, ruleVersion: 'plan-wake/2', plans: { woken: 1 }, wokenBy: { check_date: 1 }, changes: { writes: 99 }, window: { from: 'x' } };
  const run = (patch = {}) => ({ night: NIGHT, nowIso: NOW, summary, changes: { created: { open: 1 }, writes: 1 }, vendorRequests: 2, notApplied: {}, wakesUnreadable: {}, requestsUnused: {}, partialWhy: [], pending: null, ...patch });
  const pending = { answers: '{}' };

  it('the first run writes the night whole: the summary, this run\'s own changes, its close, and that no night was missed before the first', async () => {
    const db = makeWakeDb();
    const { written, record } = await recordNight(db, run());
    expect(written).toBe(true);
    expect(db.peek(`ideaWakeNights/${NIGHT}`)).toEqual(record);
    expect(record).toEqual({
      schema: 'fantasytrades.planWakeNight/1', night: NIGHT, nightCloseIso: '2026-12-15T21:00:00.000Z', state: 'complete', partialWhy: [], ruleVersion: 'plan-wake/2',
      plans: { woken: 1 }, wokenBy: { check_date: 1 }, window: { from: 'x' }, notApplied: {}, wakesUnreadable: {}, requestsUnused: {},
      changes: { created: { open: 1 }, writes: 1 }, vendorRequests: 2, missed: { count: 0, nights: [] }, pending: null, runs: 1, createdAt: NOW, updatedAt: NOW,
    });
    expect(db.log.commits[0][0].op).toBe('create');
  });
  it('the night saved, and the answer lost: run again, it is the same record, not a second run (review B-3)', async () => {
    const db = makeWakeDb();
    const args = run({ partialWhy: ['earnings_not_read'], pending });
    const first = await recordNight(db, args);
    expect(await recordNight(db, args)).toEqual(first);
    expect(db.peek(`ideaWakeNights/${NIGHT}`)).toMatchObject({ runs: 1, vendorRequests: 2, changes: { writes: 1 } });
    // a complete one the same: its answer is the record, not "already complete"
    const whole = makeWakeDb();
    const saved = await recordNight(whole, run());
    expect(saved.written).toBe(true);
    expect(await recordNight(whole, run())).toEqual(saved);
    // another run of the night has its own time, and is counted
    await recordNight(db, { ...args, nowIso: '2026-12-16T11:45:00.777Z' });
    expect(db.peek(`ideaWakeNights/${NIGHT}`)).toMatchObject({ runs: 2, vendorRequests: 4, changes: { writes: 2 } });
  });
  it('a partial night is finished by a later run: what it decided is replaced, what it changed is added', async () => {
    const db = makeWakeDb();
    await recordNight(db, run({ partialWhy: ['earnings_not_read'], pending, changes: { created: { open: 1 }, withdrawn: { date_gone: 1 }, writes: 2 } }));
    expect(db.peek(`ideaWakeNights/${NIGHT}`)).toMatchObject({ state: 'partial', pending });
    const later = '2026-12-16T12:45:00.000Z';
    await recordNight(db, run({ nowIso: later, summary: { ...summary, plans: { woken: 4 } }, changes: { created: { open: 3 }, withdrawn: { date_moved: 1 }, writes: 4 }, vendorRequests: 1 }));
    expect(db.peek(`ideaWakeNights/${NIGHT}`)).toMatchObject({
      state: 'complete', pending: null, runs: 2, createdAt: NOW, updatedAt: later, plans: { woken: 4 }, vendorRequests: 3,
      changes: { created: { open: 4 }, withdrawn: { date_gone: 1, date_moved: 1 }, writes: 6 },
    });
  });
  it('a complete night is never written again; a night older than the newest is never written, new or partial', async () => {
    const db = makeWakeDb();
    await recordNight(db, run());
    const done = db.everything();
    const next = '2026-12-16T12:45:00.000Z'; // another run, at its own time
    expect(await recordNight(db, run({ nowIso: next, summary: { ...summary, ruleVersion: 'plan-wake/3' } }))).toEqual({ written: false, why: 'already_complete' });
    expect(await recordNight(db, run({ night: '2026-12-14' }))).toEqual({ written: false, why: 'past_night' });
    expect(db.everything()).toEqual(done);
    const part = makeWakeDb();
    await recordNight(part, run({ partialWhy: ['earnings_not_read'], pending }));
    await recordNight(part, run({ night: '2026-12-16' }));
    const before = part.everything();
    expect(await recordNight(part, run({ nowIso: next }))).toEqual({ written: false, why: 'past_night' });
    expect(part.everything()).toEqual(before);
  });
  it('two runs at once: the second starts over, finds the night complete and writes nothing', async () => {
    const db = makeWakeDb();
    db.beforeNextCommit(() => db.put(`ideaWakeNights/${NIGHT}`, { night: NIGHT, state: 'complete', runs: 1 }));
    expect(await recordNight(db, run())).toEqual({ written: false, why: 'already_complete' });
    expect(db.peek(`ideaWakeNights/${NIGHT}`)).toEqual({ night: NIGHT, state: 'complete', runs: 1 });
  });
  it('a night that is not a session is a caller\'s bug', async () => {
    for (const night of ['2026-12-25', '2026-12-19', 'tonight']) await expect(recordNight(makeWakeDb(), run({ night }))).rejects.toThrow(TypeError);
  });
  it('missed nights: the sessions between, holidays and weekends skipped, the latest twenty named and all counted', () => {
    expect(missedNightsOf(null, NIGHT)).toEqual({ count: 0, nights: [] });
    expect(missedNightsOf('2026-12-14', NIGHT)).toEqual({ count: 0, nights: [] });
    expect(missedNightsOf('2026-11-25', '2026-12-01')).toEqual({ count: 2, nights: ['2026-11-27', '2026-11-30'] });
    expect(missedNightsOf('2026-12-10', NIGHT)).toEqual({ count: 2, nights: ['2026-12-11', '2026-12-14'] });
    const long = missedNightsOf('2026-10-15', NIGHT);
    expect(long.nights).toHaveLength(MISSED_NIGHTS_MAX);
    expect(long.count).toBe(41); // 16 Oct to 14 Dec 2026, by hand: 42 weekdays, less Thanksgiving
    expect(long.nights.at(-1)).toBe('2026-12-14');
    expect(NIGHT_STATES).toEqual(['partial', 'complete']);
  });
  it('counts are added however deep, and a key only one side has is kept', () => {
    expect(addCounts({ a: 1, b: { c: 2 } }, { a: 2, b: { c: 1, d: 5 }, e: { f: 1 } })).toEqual({ a: 3, b: { c: 3, d: 5 }, e: { f: 1 } });
    expect(addCounts(undefined, { a: 1 })).toEqual({ a: 1 });
  });
});

describe('latestNightOf: the night a run decides', () => {
  const at = (iso) => latestNightOf(Date.parse(iso));
  it('the latest session whose close is eight hours behind the clock', () => {
    expect(NIGHT_FINAL_AFTER_MS).toBe(28_800_000);
    // the close of 15 Dec is 21:00 UTC: at 05:00 UTC it is eight hours behind
    expect(at('2026-12-16T05:00:00.000Z')).toEqual({ ok: true, night: '2026-12-15' });
    expect(at('2026-12-16T04:59:59.999Z')).toEqual({ ok: true, night: '2026-12-14' });
    expect(at('2026-12-15T22:00:00.000Z')).toEqual({ ok: true, night: '2026-12-14' });
  });
  it('both scheduled runs, in either season, decide the session of the day before; a holiday and a weekend the last one', () => {
    for (const [iso, night] of [['2026-12-16T11:45:00Z', '2026-12-15'], ['2026-12-16T12:45:00Z', '2026-12-15'], ['2026-07-16T11:45:00Z', '2026-07-15'], ['2026-07-16T12:45:00Z', '2026-07-15'], ['2026-11-27T11:45:00Z', '2026-11-25'], ['2026-11-28T11:45:00Z', '2026-11-27'], ['2026-12-26T11:45:00Z', '2026-12-24'], ['2026-12-21T12:00:00Z', '2026-12-18']]) {
      expect([iso, at(iso)]).toEqual([iso, { ok: true, night }]);
    }
  });
  it('a time that is not one, and one off the calendar, are refused', () => {
    expect(latestNightOf(NaN)).toEqual({ ok: false, code: 'night_unreadable' });
    expect(latestNightOf('2026-12-16')).toEqual({ ok: false, code: 'night_unreadable' });
    expect(at('2031-05-05T12:00:00.000Z')).toEqual({ ok: false, code: 'calendar_missing' });
  });
});

describe('closeWakesIn: task 3.2\'s one write', () => {
  const args = (patch = {}) => ({ planId: 'plan-1', wakeIds: [id('a'), id('b')], checkId: 'check-1', night: NIGHT, nowIso: NOW, ...patch });
  const seed = () => seedWakes(wake(id('a')), wake(id('b'), { reason: 'earnings_own', opened: { night: '2026-12-14', late: false } }), wake(id('c'), { planId: 'plan-2' }), wake(id('d'), { state: 'scheduled', opened: null }), wake(id('e'), { opened: { night: '2026-12-16' } }));
  const close = (db, a, extra = () => {}) => db.runTransaction(async (tx) => { const c = await closeWakesIn(tx, db, a); extra(tx); if (c.ok) c.write(); return c; });

  it('closes a plan\'s open wakes together, whenever each opened, beside the caller\'s own writes', async () => {
    const db = makeWakeDb({ ...seed(), 'ideaPlans/plan-1': { rev: 1 } });
    const c = await close(db, args(), (tx) => tx.update({ path: 'ideaPlans/plan-1' }, { rev: 2 }));
    expect(c).toMatchObject({ ok: true, closing: [id('a'), id('b')], already: [] });
    expect(db.log.commits).toHaveLength(1);
    expect(db.peek(`ideaWakes/${id('a')}`)).toEqual(wake(id('a'), { state: 'closed', closed: { night: NIGHT, checkId: 'check-1', at: NOW } }));
    expect(db.peek(`ideaWakes/${id('b')}`).closed).toEqual({ night: NIGHT, checkId: 'check-1', at: NOW });
    expect(db.peek('ideaPlans/plan-1')).toEqual({ rev: 2 });
  });
  it('the same check again closes nothing twice; another check of a closed wake is refused', async () => {
    const db = makeWakeDb(seed());
    await close(db, args());
    const before = db.everything();
    expect(await close(db, args({ nowIso: '2026-12-16T13:00:00.000Z' }))).toMatchObject({ ok: true, closing: [], already: [id('a'), id('b')] });
    expect(await close(db, args({ checkId: 'check-2' }))).toEqual({ ok: false, code: 'wake_not_open', wakeIds: [id('a'), id('b')] });
    expect(db.everything()).toEqual(before);
  });
  it.each([
    ['another plan\'s', id('c')], ['a heads-up, not open', id('d')], ['one opened on a later night', id('e')], ['one that is not there', id('f')],
  ])('%s: refused by id, and the plan\'s other wakes stay open', async (_, odd) => {
    const db = makeWakeDb(seed());
    const before = db.everything();
    expect(await close(db, args({ wakeIds: [id('a'), odd] }))).toEqual({ ok: false, code: 'wake_not_open', wakeIds: [odd] });
    expect(db.everything()).toEqual(before);
  });
  it.each([
    ['no ids', { wakeIds: [] }], ['ids that are not a list', { wakeIds: id('a') }], ['an id that is not one', { wakeIds: ['ideaPlans/x'] }], ['one id twice', { wakeIds: [id('a'), id('a')] }],
    ['no check id', { checkId: '' }], ['no plan', { planId: null }], ['a night that is not a session', { night: '2026-12-25' }], ['a time that is not one', { nowIso: 'now' }],
  ])('%s: refused before any read', async (_, patch) => {
    const db = makeWakeDb(seed());
    expect(await close(db, args(patch))).toMatchObject({ ok: false, code: 'wakes_invalid' });
    expect(db.log.getAlls).toEqual([]);
  });
});
