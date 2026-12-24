// api/_utils/planChecks/reader.test.js
//
// THE CHECK'S READERS (beta task 3.2, session 2; the go of 23 Dec 2026, section 2 point 6): reader.js on the in-memory
// database. What these rows hold: a player is only ever handed their own updates and their own owed check, whatever id
// is asked and whatever the store answers; each read is ONE equality query with no ordering (so it needs no composite
// index); and none of them writes.
//
// The updates and wakes the rows stand on are REAL ones: the job is run once with the doubles of
// __fixtures__/checkNight.js, and what it stored is the base every made-up document is a changed copy of.

import { describe, it, expect, beforeAll } from 'vitest';
import { UPDATES_READ_MAX, readPlayerUpdates, readCheckOwed, readNightChecks, readUnfinishedChecks } from './reader.js';
import { CHECK_RUN_SCHEMA_ID, IDEA_CHECKS_COLLECTION, IDEA_UPDATES_COLLECTION, UPDATE_SCHEMA_ID } from './model.js';
import { IDEA_WAKES_COLLECTION } from '../planWakes/model.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { NIGHT, UID, PLAN_ID, checkDbOf, runAt } from './__fixtures__/checkNight.js';

const OTHER = 'player-two';
let REAL_UPDATE; // the update a real quiet check wrote
let REAL_WAKE; // the open wake a real night made for the plan
let REAL_CHECK; // the stored check of that night
beforeAll(async () => {
  const db = checkDbOf();
  REAL_WAKE = Object.values(db.all(IDEA_WAKES_COLLECTION))[0];
  await runAt(db);
  REAL_UPDATE = Object.values(db.all(IDEA_UPDATES_COLLECTION))[0];
  REAL_CHECK = Object.values(db.all(IDEA_CHECKS_COLLECTION))[0];
});

const updateOf = (over) => ({ ...structuredClone(REAL_UPDATE), ...over });
const wakeOf = (over) => ({ ...structuredClone(REAL_WAKE), ...over });
/** A database holding these updates, each under its own id (or the id given as `_id`). */
function dbOfUpdates(updates) {
  const db = makeWakeDb();
  for (const { _id, ...u } of updates) db.put(`${IDEA_UPDATES_COLLECTION}/${_id ?? u.updateId}`, u);
  return db;
}
function dbOfWakes(wakes) {
  const db = makeWakeDb();
  for (const { _id, ...w } of wakes) db.put(`${IDEA_WAKES_COLLECTION}/${_id ?? w.wakeId}`, w);
  return db;
}
/** A store that answers EVERY document to any query, whatever was asked: the reader must not lean on the query alone. */
const lyingDbOf = (docs) => ({
  collection: () => ({ where: () => ({ get: async () => ({ docs: docs.map((d) => ({ id: d?.updateId ?? 'x', data: () => d })) }) }) }),
});
const idsOf = (answer) => answer.updates.map((u) => u.updateId);
/** The reads a call made, and that it wrote nothing. */
async function watched(db, call) {
  const before = { queries: db.log.queries.length, commits: db.log.commits.length, all: JSON.stringify(db.everything()) };
  const answer = await call();
  expect(JSON.stringify(db.everything())).toBe(before.all);
  expect(db.log.commits.length).toBe(before.commits);
  return { answer, queries: db.log.queries.slice(before.queries) };
}

describe('the real documents the rows stand on', () => {
  it('a real update, a real open wake and a real stored check, all the one player\'s', () => {
    expect(REAL_UPDATE).toMatchObject({ schema: UPDATE_SCHEMA_ID, userId: UID, planId: PLAN_ID, night: NIGHT, result: 'quiet' });
    expect(REAL_WAKE).toMatchObject({ userId: UID, planId: PLAN_ID, state: 'open', reason: 'check_date', opened: { night: NIGHT } });
    expect(REAL_CHECK).toMatchObject({ schema: CHECK_RUN_SCHEMA_ID, userId: UID, planId: PLAN_ID, night: NIGHT, state: 'done' });
  });
});

describe('one player\'s updates', () => {
  it('the update the job wrote is read back whole, by one equality query on the player, with no ordering', async () => {
    const db = checkDbOf();
    await runAt(db);
    const { answer, queries } = await watched(db, () => readPlayerUpdates(db, { uid: UID }));
    expect(answer).toEqual({ updates: [REAL_UPDATE], more: false });
    // one query, an equality on one field, no orderBy, no limit: the automatic single-field index answers it
    expect(queries).toEqual([{ collection: IDEA_UPDATES_COLLECTION, where: [['userId', '==', UID]], orderBy: null, limit: null, select: null }]);
  });
  it('only that player\'s: another player\'s update of a plan with the same id is never returned', async () => {
    const db = dbOfUpdates([
      updateOf({ updateId: 'mine-1' }),
      updateOf({ updateId: 'theirs-1', userId: OTHER }),
      updateOf({ updateId: 'theirs-2', userId: OTHER, night: '2026-12-17' }),
    ]);
    expect(idsOf(await readPlayerUpdates(db, { uid: UID }))).toEqual(['mine-1']);
    expect(idsOf(await readPlayerUpdates(db, { uid: UID, planId: PLAN_ID }))).toEqual(['mine-1']);
    // planted: the other player, asked for, gets theirs and only theirs
    expect(idsOf(await readPlayerUpdates(db, { uid: OTHER }))).toEqual(['theirs-1', 'theirs-2']);
    expect(await readPlayerUpdates(db, { uid: 'player-nobody' })).toEqual({ updates: [], more: false });
  });
  it('a document whose own userId differs is skipped, whatever id is asked and whatever the store answers', async () => {
    const docs = [
      updateOf({ updateId: 'mine-1' }),
      updateOf({ updateId: 'theirs-1', userId: OTHER }),
      updateOf({ updateId: 'nobody-1', userId: null }),
      updateOf({ updateId: 'list-1', userId: [UID] }),
      updateOf({ updateId: 'near-1', userId: `${UID} ` }),
    ];
    expect(idsOf(await readPlayerUpdates(lyingDbOf(docs), { uid: UID }))).toEqual(['mine-1']);
    expect(idsOf(await readPlayerUpdates(lyingDbOf(docs), { uid: OTHER }))).toEqual(['theirs-1']);
    expect(idsOf(await readPlayerUpdates(lyingDbOf(docs), { uid: 'player-three' }))).toEqual([]);
  });
  it('the newest night first; within a night the newest check; then by id', async () => {
    const db = dbOfUpdates([
      updateOf({ updateId: 'c', night: '2026-12-16', at: '2026-12-17T13:00:00.000Z' }),
      updateOf({ updateId: 'a2', night: '2026-12-18', at: '2026-12-19T13:00:00.000Z', planId: 'plan-2' }),
      updateOf({ updateId: 'a1', night: '2026-12-18', at: '2026-12-19T13:00:00.000Z' }),
      updateOf({ updateId: 'b', night: '2026-12-17', at: '2026-12-18T13:00:00.000Z' }),
      updateOf({ updateId: 'a0', night: '2026-12-18', at: '2026-12-19T13:05:00.000Z', planId: 'plan-3' }),
      // a later clock on an earlier night does not come first: the night decides
      updateOf({ updateId: 'd', night: '2026-12-15', at: '2026-12-22T13:00:00.000Z' }),
    ]);
    expect(idsOf(await readPlayerUpdates(db, { uid: UID }))).toEqual(['a0', 'a1', 'a2', 'b', 'c', 'd']);
  });
  it('the order does not depend on the order the store answers in', async () => {
    const docs = ['2026-12-14', '2026-12-18', '2026-12-16', '2026-12-17', '2026-12-15'].map((night) => updateOf({ updateId: `u-${night}`, night }));
    const want = ['u-2026-12-18', 'u-2026-12-17', 'u-2026-12-16', 'u-2026-12-15', 'u-2026-12-14'];
    expect(idsOf(await readPlayerUpdates(lyingDbOf(docs), { uid: UID }))).toEqual(want);
    expect(idsOf(await readPlayerUpdates(lyingDbOf([...docs].reverse()), { uid: UID }))).toEqual(want);
  });
  it('one plan\'s only, when a plan is named', async () => {
    const db = dbOfUpdates([
      updateOf({ updateId: 'p1-a', planId: 'plan-1', night: '2026-12-18' }),
      updateOf({ updateId: 'p2-a', planId: 'plan-2', night: '2026-12-18' }),
      updateOf({ updateId: 'p1-b', planId: 'plan-1', night: '2026-12-17' }),
      updateOf({ updateId: 'p1-theirs', planId: 'plan-1', night: '2026-12-18', userId: OTHER }),
    ]);
    const { answer, queries } = await watched(db, () => readPlayerUpdates(db, { uid: UID, planId: 'plan-1' }));
    expect(idsOf(answer)).toEqual(['p1-a', 'p1-b']);
    // still the one query on the player: the plan is picked here, not by a second field in the query
    expect(queries).toEqual([{ collection: IDEA_UPDATES_COLLECTION, where: [['userId', '==', UID]], orderBy: null, limit: null, select: null }]);
    expect(idsOf(await readPlayerUpdates(db, { uid: UID, planId: 'plan-2' }))).toEqual(['p2-a']);
    expect(await readPlayerUpdates(db, { uid: UID, planId: 'plan-none' })).toEqual({ updates: [], more: false });
  });

  describe('cut at the limit', () => {
    const many = (n, over = {}) => Array.from({ length: n }, (_, i) => updateOf({ updateId: `u-${String(i).padStart(3, '0')}`, at: new Date(Date.parse('2026-12-19T13:00:00.000Z') - i * 1000).toISOString(), ...over }));
    it('the newest are kept, and `more` says the player has more', async () => {
      const db = dbOfUpdates(many(5));
      expect(await readPlayerUpdates(db, { uid: UID, limit: 2 }).then((a) => [idsOf(a), a.more])).toEqual([['u-000', 'u-001'], true]);
      expect(await readPlayerUpdates(db, { uid: UID, limit: 4 }).then((a) => [a.updates.length, a.more])).toEqual([4, true]);
      // exactly as many as the limit: nothing more
      expect(await readPlayerUpdates(db, { uid: UID, limit: 5 }).then((a) => [a.updates.length, a.more])).toEqual([5, false]);
      expect(await readPlayerUpdates(db, { uid: UID, limit: 6 }).then((a) => [a.updates.length, a.more])).toEqual([5, false]);
    });
    it('`more` counts the named plan\'s updates only, and never another player\'s', async () => {
      const db = dbOfUpdates([...many(2), ...many(3, { planId: 'plan-2' }).map((u) => ({ ...u, updateId: `q-${u.updateId}` })), ...many(4, { userId: OTHER }).map((u) => ({ ...u, updateId: `t-${u.updateId}` }))]);
      expect(await readPlayerUpdates(db, { uid: UID, planId: PLAN_ID, limit: 2 }).then((a) => [a.updates.length, a.more])).toEqual([2, false]);
      expect(await readPlayerUpdates(db, { uid: UID, planId: 'plan-2', limit: 2 }).then((a) => [a.updates.length, a.more])).toEqual([2, true]);
      expect(await readPlayerUpdates(db, { uid: UID, limit: 5 }).then((a) => [a.updates.length, a.more])).toEqual([5, false]);
    });
    it('no read returns more than fifty, whatever limit is asked', async () => {
      expect(UPDATES_READ_MAX).toBe(50);
      const db = dbOfUpdates(many(53));
      for (const limit of [undefined, 51, 5000, 0, -3, 2.5, '7', null, Number.NaN, Infinity]) {
        const a = await readPlayerUpdates(db, { uid: UID, limit });
        expect([limit, a.updates.length, a.more]).toEqual([limit, 50, true]);
      }
      expect((await readPlayerUpdates(db, { uid: UID, limit: 50 })).updates.at(-1).updateId).toBe('u-049');
      expect((await readPlayerUpdates(db, { uid: UID, limit: 1 })).updates.map((u) => u.updateId)).toEqual(['u-000']);
    });
  });

  it.each([
    ['of another schema', { schema: 'fantasytrades.update/2' }],
    ['with no schema', { schema: null }],
    ['with no id of its own', { updateId: '' }],
    ['with no plan', { planId: null }],
    ['whose night is not a day', { night: 'last night' }],
    ['whose night is no calendar day', { night: '2026-13-40' }],
  ])('a document %s is skipped', async (_name, over) => {
    const db = dbOfUpdates([updateOf({ updateId: 'good-1' }), { _id: 'bad-1', ...updateOf({ updateId: 'bad-1', ...over }) }]);
    expect(idsOf(await readPlayerUpdates(db, { uid: UID }))).toEqual(['good-1']);
    // and it is not counted as "more" either
    expect((await readPlayerUpdates(db, { uid: UID, limit: 1 })).more).toBe(false);
  });
  it('a stored thing that is not a document is skipped', async () => {
    expect(await readPlayerUpdates(lyingDbOf([null, 'words', 7, [], updateOf({ updateId: 'good-1' })]), { uid: UID }).then(idsOf)).toEqual(['good-1']);
  });
  it.each([['left out', undefined], ['empty', ''], ['null', null], ['a number', 7], ['a list', [UID]], ['an object', { uid: UID }]])('a player\'s id that is %s throws, and nothing is asked of the store', async (_name, uid) => {
    const db = dbOfUpdates([updateOf({ updateId: 'mine-1' })]);
    const before = db.log.queries.length;
    await expect(readPlayerUpdates(db, { uid })).rejects.toThrow(new TypeError('readPlayerUpdates needs the signed-in player\'s id'));
    expect(db.log.queries.length).toBe(before);
  });
});

describe('is a check owed for this plan', () => {
  it('the real night: owed since the night its wake opened, for its reason; one query, on the open wakes of the plan', async () => {
    const db = checkDbOf();
    const { answer, queries } = await watched(db, () => readCheckOwed(db, { uid: UID, planId: PLAN_ID }));
    expect(answer).toEqual({ owed: true, since: NIGHT, reasons: ['check_date'], wakes: 1, unreadable: 0 });
    expect(queries).toEqual([{ collection: IDEA_WAKES_COLLECTION, where: [['state', '==', 'open'], ['planId', '==', PLAN_ID]], orderBy: null, limit: null, select: null }]);
  });
  it('after the plan\'s check has run, nothing is owed', async () => {
    const db = checkDbOf();
    await runAt(db);
    expect(await readCheckOwed(db, { uid: UID, planId: PLAN_ID })).toEqual({ owed: false, since: null, reasons: [], wakes: 0, unreadable: 0 });
  });
  it('several open wakes: since the EARLIEST night one opened, each reason once, sorted', async () => {
    const db = dbOfWakes([
      wakeOf({ wakeId: 'w1', reason: 'unusual_move', opened: { ...REAL_WAKE.opened, night: '2026-12-17' } }),
      wakeOf({ wakeId: 'w2', reason: 'check_date', opened: { ...REAL_WAKE.opened, night: '2026-12-18' } }),
      wakeOf({ wakeId: 'w3', reason: 'unusual_move', opened: { ...REAL_WAKE.opened, night: '2026-12-15' } }),
      wakeOf({ wakeId: 'w4', reason: 'earnings_own', opened: { ...REAL_WAKE.opened, night: '2026-12-16' } }),
    ]);
    expect(await readCheckOwed(db, { uid: UID, planId: PLAN_ID })).toEqual({ owed: true, since: '2026-12-15', reasons: ['check_date', 'earnings_own', 'unusual_move'], wakes: 4, unreadable: 0 });
  });
  it('only the asking player\'s: another player\'s open wake on a plan with the same id is never counted', async () => {
    const db = dbOfWakes([
      wakeOf({ wakeId: 'mine', reason: 'check_date', opened: { ...REAL_WAKE.opened, night: '2026-12-18' } }),
      wakeOf({ wakeId: 'theirs-1', userId: OTHER, reason: 'unusual_move', opened: { ...REAL_WAKE.opened, night: '2026-12-10' } }),
      wakeOf({ wakeId: 'theirs-2', userId: OTHER, reason: 'earnings_own', opened: { ...REAL_WAKE.opened, night: '2026-12-11' } }),
    ]);
    expect(await readCheckOwed(db, { uid: UID, planId: PLAN_ID })).toEqual({ owed: true, since: '2026-12-18', reasons: ['check_date'], wakes: 1, unreadable: 0 });
    // planted: the other player, asking, is told of theirs and only theirs
    expect(await readCheckOwed(db, { uid: OTHER, planId: PLAN_ID })).toEqual({ owed: true, since: '2026-12-10', reasons: ['earnings_own', 'unusual_move'], wakes: 2, unreadable: 0 });
    // a player with no wake on it is owed nothing, and is told nothing of the others' (no night, no reason, no count)
    expect(await readCheckOwed(db, { uid: 'player-three', planId: PLAN_ID })).toEqual({ owed: false, since: null, reasons: [], wakes: 0, unreadable: 0 });
  });
  it('only this plan\'s, and only wakes still open', async () => {
    const db = dbOfWakes([
      wakeOf({ wakeId: 'other-plan', planId: 'plan-2' }),
      wakeOf({ wakeId: 'closed', state: 'closed', closed: { at: '2026-12-19T13:00:00.000Z', by: 'check' } }),
      wakeOf({ wakeId: 'withdrawn', state: 'withdrawn' }),
    ]);
    expect(await readCheckOwed(db, { uid: UID, planId: PLAN_ID })).toEqual({ owed: false, since: null, reasons: [], wakes: 0, unreadable: 0 });
    expect((await readCheckOwed(db, { uid: UID, planId: 'plan-2' })).wakes).toBe(1);
  });
  it('an open wake that cannot be used is said, never counted as owed and never skipped silently', async () => {
    const db = dbOfWakes([
      { _id: 'stored-under-another-id', ...wakeOf({ wakeId: 'w-own-id' }) },
      wakeOf({ wakeId: 'no-night', opened: null }),
      wakeOf({ wakeId: 'no-owner', userId: null }),
    ]);
    expect(await readCheckOwed(db, { uid: UID, planId: PLAN_ID })).toEqual({ owed: false, since: null, reasons: [], wakes: 0, unreadable: 3 });
    // with a good one beside them: owed by the good one alone
    db.put(`${IDEA_WAKES_COLLECTION}/good`, wakeOf({ wakeId: 'good' }));
    expect(await readCheckOwed(db, { uid: UID, planId: PLAN_ID })).toEqual({ owed: true, since: NIGHT, reasons: ['check_date'], wakes: 1, unreadable: 3 });
  });
  it('a wake with no reason text is owed all the same, under no reason', async () => {
    const db = dbOfWakes([wakeOf({ wakeId: 'w1', reason: null })]);
    expect(await readCheckOwed(db, { uid: UID, planId: PLAN_ID })).toEqual({ owed: true, since: NIGHT, reasons: [], wakes: 1, unreadable: 0 });
  });
  it.each([
    ['no player', { planId: PLAN_ID }],
    ['an empty player', { uid: '', planId: PLAN_ID }],
    ['no plan', { uid: UID }],
    ['an empty plan', { uid: UID, planId: '' }],
    ['a plan that is not text', { uid: UID, planId: 7 }],
  ])('%s throws, and nothing is asked of the store', async (_name, args) => {
    const db = dbOfWakes([wakeOf({ wakeId: 'w1' })]);
    const before = db.log.queries.length;
    await expect(readCheckOwed(db, args)).rejects.toThrow(new TypeError('readCheckOwed needs the signed-in player\'s id and the plan\'s'));
    expect(db.log.queries.length).toBe(before);
  });
});

describe('one night\'s checks, for the night scripts', () => {
  const checkOf = (over) => ({ ...structuredClone(REAL_CHECK), ...over });
  function dbOfChecks(checks) {
    const db = makeWakeDb();
    for (const c of checks) db.put(`${IDEA_CHECKS_COLLECTION}/${c.checkId}`, c);
    return db;
  }
  it('the real night: the stored check, whole, by one equality query on the night', async () => {
    const db = checkDbOf();
    await runAt(db);
    const { answer, queries } = await watched(db, () => readNightChecks(db, { night: NIGHT }));
    expect(answer).toEqual([REAL_CHECK]);
    expect(queries).toEqual([{ collection: IDEA_CHECKS_COLLECTION, where: [['night', '==', NIGHT]], orderBy: null, limit: null, select: null }]);
  });
  it('every player\'s checks of that night, and no other night\'s', async () => {
    const db = dbOfChecks([
      checkOf({ checkId: 'c1' }),
      checkOf({ checkId: 'c2', userId: OTHER, planId: 'plan-2' }),
      checkOf({ checkId: 'c3', night: '2026-12-17' }),
      { schema: CHECK_RUN_SCHEMA_ID, checkId: 'c4', night: NIGHT, state: 'running' },
    ]);
    expect((await readNightChecks(db, { night: NIGHT })).map((c) => c.checkId).sort()).toEqual(['c1', 'c2', 'c4']);
    expect((await readNightChecks(db, { night: '2026-12-17' })).map((c) => c.checkId)).toEqual(['c3']);
    expect(await readNightChecks(db, { night: '2026-12-16' })).toEqual([]);
  });
  it.each([['left out', undefined], ['empty', ''], ['words', 'last night'], ['no calendar day', '2026-13-40'], ['a number', 20261218], ['a time', '2026-12-18T21:00:00.000Z'], ['null', null]])('a night that is %s throws, and nothing is asked of the store', async (_name, night) => {
    const db = dbOfChecks([checkOf({ checkId: 'c1' })]);
    const before = db.log.queries.length;
    await expect(readNightChecks(db, { night })).rejects.toThrow(new TypeError('readNightChecks needs the night'));
    expect(db.log.queries.length).toBe(before);
  });
});

describe('the checks still running, of any night, for the check\'s night script', () => {
  const running = (over) => ({ schema: CHECK_RUN_SCHEMA_ID, checkId: 'r1', planId: PLAN_ID, userId: UID, symbol: 'DE', night: NIGHT, state: 'running', claim: { runId: 'run-x', at: '2026-12-19T13:05:00.000Z' }, steps: { one: { state: 'reserved', opId: 'op-secret' } }, ...over });
  function dbOfChecks(checks) {
    const db = makeWakeDb();
    for (const c of checks) db.put(`${IDEA_CHECKS_COLLECTION}/${c.checkId}`, c);
    return db;
  }

  it('one equality query on the state; each check as its plan, its night and its claim\'s time, and nothing else of it', async () => {
    const db = dbOfChecks([
      running({ checkId: 'r1' }),
      running({ checkId: 'r2', planId: 'plan-2', userId: OTHER, night: '2026-12-17', claim: { runId: 'run-y', at: '2026-12-18T13:10:00.000Z' } }),
      running({ checkId: 'r3', planId: 'plan-3', claim: null }),
      { ...structuredClone(REAL_CHECK), checkId: 'd1' }, // finished: not asked for
    ]);
    const before = db.log.queries.length;
    const answer = await readUnfinishedChecks(db);
    expect(db.log.queries.slice(before)).toEqual([{ collection: IDEA_CHECKS_COLLECTION, where: [['state', '==', 'running']], orderBy: null, limit: null, select: null }]);
    expect([...answer].sort((a, b) => (a.planId < b.planId ? -1 : 1))).toEqual([
      { planId: PLAN_ID, night: NIGHT, claimAt: '2026-12-19T13:05:00.000Z' },
      { planId: 'plan-2', night: '2026-12-17', claimAt: '2026-12-18T13:10:00.000Z' },
      { planId: 'plan-3', night: NIGHT, claimAt: null },
    ]);
    // no player, no stock, no run, no step and no reservation leaves the reader
    const said = JSON.stringify(answer);
    for (const never of [UID, OTHER, '"DE"', 'run-x', 'op-secret', 'userId', 'steps', 'checkId']) expect(said).not.toContain(never);
  });

  it('a stored thing that is not a check, or a check with no plan or no night, is left out', async () => {
    const db = dbOfChecks([
      running({ checkId: 'r1', schema: 'another/1' }),
      running({ checkId: 'r2', planId: '' }),
      running({ checkId: 'r3', night: 'last night' }),
      running({ checkId: 'r4', planId: 'plan-4' }),
    ]);
    expect(await readUnfinishedChecks(db)).toEqual([{ planId: 'plan-4', night: NIGHT, claimAt: '2026-12-19T13:05:00.000Z' }]);
    expect(await readUnfinishedChecks(makeWakeDb())).toEqual([]);
  });
});
