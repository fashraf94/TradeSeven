// api/_utils/planChecks/updates.test.js
//
// THE PLAYER'S UPDATES, AS A ROUTE MAY READ THEM (beta task 3.3; the plan thread's rulings of 24 Dec 2026, answers 1 and
// 2): updates.js on the in-memory database. What these rows hold: a player is only ever handed their own updates,
// whatever id is asked and whatever the store answers; the read is ONE equality query with no ordering (so it needs no
// composite index); it writes nothing; one update read by its id is the asking player's or nothing; and the optional
// `read` block is sent whole or not at all.
//
// The rows of readPlayerUpdates are the ones reader.test.js held until the function moved here, unchanged. The update
// they stand on is a REAL one: the job is run once with the doubles of __fixtures__/checkNight.js, and what it stored is
// the base every made-up document is a changed copy of.

import { describe, it, expect, beforeAll } from 'vitest';
import { UPDATES_READ_MAX, UPDATE_READ_FIELDS, readPlayerUpdates, playerUpdateRefOf, ownUpdateOf, updateReadOf, updateReadBlockOf } from './updates.js';
import { IDEA_UPDATES_COLLECTION, UPDATE_SCHEMA_ID } from './model.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { NIGHT, UID, PLAN_ID, checkDbOf, runAt } from './__fixtures__/checkNight.js';

const OTHER = 'player-two';
let REAL_UPDATE; // the update a real quiet check wrote
beforeAll(async () => {
  const db = checkDbOf();
  await runAt(db);
  REAL_UPDATE = Object.values(db.all(IDEA_UPDATES_COLLECTION))[0];
});

const updateOf = (over) => ({ ...structuredClone(REAL_UPDATE), ...over });
/** A database holding these updates, each under its own id (or the id given as `_id`). */
function dbOfUpdates(updates) {
  const db = makeWakeDb();
  for (const { _id, ...u } of updates) db.put(`${IDEA_UPDATES_COLLECTION}/${_id ?? u.updateId}`, u);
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

describe('the real document the rows stand on', () => {
  it('a real update, the one player\'s, with the read block the check wrote: no headline, seven nights of stored prices, and the report calendar', () => {
    expect(REAL_UPDATE).toMatchObject({ schema: UPDATE_SCHEMA_ID, userId: UID, planId: PLAN_ID, night: NIGHT, result: 'quiet' });
    // the vendor of the made-up night has no headline. The plan was followed on Friday the 11th before the close, so its
    // moves start from the close of the 10th: the 10th, 11th, 14th, 15th, 16th, 17th and 18th
    expect(REAL_UPDATE.read).toEqual({ headlines: 0, headlinesCut: false, priceNights: 7, reportCalendar: true });
    expect(updateReadOf(REAL_UPDATE)).toEqual(REAL_UPDATE.read);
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

describe('one update, by its id', () => {
  it('the document is the update\'s own id in the updates\' store', async () => {
    const db = checkDbOf();
    await runAt(db);
    const ref = playerUpdateRefOf(db, REAL_UPDATE.updateId);
    expect(ref.path).toBe(`${IDEA_UPDATES_COLLECTION}/${REAL_UPDATE.updateId}`);
    expect((await ref.get()).data()).toEqual(REAL_UPDATE);
  });
  it.each([['left out', undefined], ['empty', ''], ['blank', '  '], ['a number', 7], ['null', null]])('an id that is %s throws, and no document is named', (_name, id) => {
    const db = makeWakeDb();
    expect(() => playerUpdateRefOf(db, id)).toThrow(new TypeError('playerUpdateRefOf needs the update\'s id'));
  });
  it('the player\'s own update of that id is answered as stored', () => {
    const u = updateOf({ updateId: 'u-1' });
    expect(ownUpdateOf(u, { uid: UID, updateId: 'u-1' })).toBe(u);
    expect(ownUpdateOf(u, { uid: UID, updateId: 'u-1', planId: PLAN_ID })).toBe(u);
  });
  it.each([
    ['another player\'s update', { userId: OTHER }, {}],
    ['an update with no player', { userId: null }, {}],
    ['a document stored under another id than its own', { updateId: 'u-2' }, {}],
    ['an update of another plan, when a plan is named', {}, { planId: 'plan-2' }],
    ['a document of another schema', { schema: 'fantasytrades.update/2' }, {}],
    ['a document whose night is not a day', { night: 'last night' }, {}],
  ])('%s is answered as nothing', (_name, over, asked) => {
    expect(ownUpdateOf(updateOf({ updateId: 'u-1', ...over }), { uid: UID, updateId: 'u-1', ...asked })).toBeNull();
  });
  it('a missing document, or a stored thing that is not one, is answered as nothing', () => {
    for (const data of [undefined, null, 'words', 7, [], {}]) expect(ownUpdateOf(data, { uid: UID, updateId: 'u-1' })).toBeNull();
  });
  it.each([['no player', { updateId: 'u-1' }], ['an empty player', { uid: '', updateId: 'u-1' }], ['no update id', { uid: UID }], ['an empty update id', { uid: UID, updateId: '' }]])('%s throws: the caller always knows who asks and for what', (_name, asked) => {
    expect(() => ownUpdateOf(updateOf({ updateId: 'u-1' }), asked)).toThrow(new TypeError('ownUpdateOf needs the signed-in player\'s id and the update\'s'));
  });
});

describe('what the check read: the optional block', () => {
  const BLOCK = { headlines: 14, headlinesCut: false, priceNights: 6, reportCalendar: true };

  it('its four fields, by name and kind', () => {
    expect(UPDATE_READ_FIELDS).toEqual({ headlines: 'count', headlinesCut: 'boolean', priceNights: 'count', reportCalendar: 'boolean' });
    expect(Object.isFrozen(UPDATE_READ_FIELDS)).toBe(true);
  });
  it('an update that holds the block: its four fields are answered, as a copy', () => {
    const u = updateOf({ read: { ...BLOCK } });
    expect(updateReadOf(u)).toEqual(BLOCK);
    expect(updateReadOf(u)).not.toBe(u.read);
    // zero is a count: a check that was handed no headline read none
    expect(updateReadOf(updateOf({ read: { headlines: 0, headlinesCut: false, priceNights: 0, reportCalendar: false } }))).toEqual({ headlines: 0, headlinesCut: false, priceNights: 0, reportCalendar: false });
  });
  it('an update with no block (one an earlier check wrote), or no update: null', () => {
    const { read: _read, ...earlier } = updateOf({});
    expect(Object.hasOwn(earlier, 'read')).toBe(false);
    for (const u of [earlier, updateOf({ read: null }), null, undefined, 'words']) expect(updateReadOf(u)).toBeNull();
  });
  it.each([
    ['a field missing', { headlines: 14, headlinesCut: false, priceNights: 6 }],
    ['a count that is not a whole number', { ...BLOCK, headlines: 14.5 }],
    ['a count below zero', { ...BLOCK, priceNights: -1 }],
    ['a count as text', { ...BLOCK, headlines: '14' }],
    ['a count that is not finite', { ...BLOCK, priceNights: Number.POSITIVE_INFINITY }],
    ['a flag that is not true or false', { ...BLOCK, headlinesCut: 'no' }],
    ['a flag as a number', { ...BLOCK, reportCalendar: 1 }],
    // a field more than the four: a cost, a call count or a search count never rides in on this block
    ['a fifth field', { ...BLOCK, costUsd: 0.02 }],
    ['a call count beside the four', { ...BLOCK, calls: 3 }],
    ['a list', [14, false, 6, true]],
  ])('a block with %s is read as no block: a player is never sent half of one', (_name, read) => {
    expect(updateReadOf(updateOf({ read }))).toBeNull();
  });
  it('the block, made for the check\'s own build: exactly the four, frozen', () => {
    const made = updateReadBlockOf({ ...BLOCK, costUsd: 0.02, calls: 3 });
    expect(made).toEqual(BLOCK);
    expect(Object.isFrozen(made)).toBe(true);
    // what is made is what is read back
    expect(updateReadOf(updateOf({ read: made }))).toEqual(BLOCK);
  });
  it.each([
    ['no headlines count', { headlinesCut: false, priceNights: 6, reportCalendar: true }],
    ['a count below zero', { ...BLOCK, headlines: -2 }],
    ['a flag left out', { headlines: 14, priceNights: 6, reportCalendar: true }],
    ['a count as text', { ...BLOCK, priceNights: '6' }],
  ])('making it with %s throws', (_name, counts) => {
    expect(() => updateReadBlockOf(counts)).toThrow(new TypeError('updateReadBlockOf: headlines and priceNights are whole numbers, headlinesCut and reportCalendar true or false'));
  });
});
