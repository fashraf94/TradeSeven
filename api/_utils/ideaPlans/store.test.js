// api/_utils/ideaPlans/store.test.js
//
// The plan file's store (beta task 2.1, session 2), on the transaction-faithful fake (mandateFakeFirestore: versioned
// documents, a read-set check at commit, retries, create-if-absent, and a barrier between a transaction's reads and its
// commit), with forms made by the form's own functions (__fixtures__/planForms.js):
//   - save: one transaction, the four reads before any write, ONE create and ONE set; the plan written is planOf's,
//     whole; an existing plan is answered first and nothing is written (a repeat, at the limit, after a stop); then the
//     shape, the record, the choice, the finished state and the limit, each refused with nothing written;
//   - stop: a missing plan and a stranger's answer alike, before the rev is looked at; an ended plan is answered as it
//     is, whatever rev; a stale rev is plan_stale with the plan; the counter loses only its own id;
//   - read and list: the caller's alone; the list by a query on the player's id only, sorted here;
//   - the races (Phase 0 Q5, Q6): a double tap, two tabs, two saves at the limit, a retried stop, a stop beside a save;
//     after every one, the counter holds exactly the ids of the plans still followed.

import { describe, it, expect } from 'vitest';
import { makeMandateFakeDb } from '../__testsupport__/mandateFakeFirestore.js';
import { savePlan, stopPlan, readPlan, listPlans, followingOf, planRowOf, isOwnedPlan, planRefOf, planIndexRefOf } from './store.js';
import { planOf, PLAN_FOLLOW_MAX, PLAN_SCHEMA_ID } from './model.js';
import { formDocs, sessionIdOf } from './__fixtures__/planForms.js';
import { framingSessionOf } from '../sharedResearch/session.js';

const UID = 'u1';
const STRANGER = 'u2';
const T1 = '2026-12-16T19:00:00.000Z';
const T2 = '2026-12-16T19:05:00.000Z';
const T3 = '2026-12-17T15:00:00.000Z';
const A = sessionIdOf(1);
const B = sessionIdOf(2);
const MISSING = sessionIdOf(99);

const seedOf = (...docs) => Object.assign({}, ...docs);
const dbOf = (...docs) => makeMandateFakeDb(seedOf(...docs));
/** Every stored document, by path: a refusal must leave it exactly as it was. */
const snapshot = (db) => JSON.stringify([...db._store.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, e]) => [p, e.version, e.data]));
const plan = (db, id) => db._get(`ideaPlans/${id}`);
const counter = (db, uid = UID) => db._get(`ideaPlanIndex/${uid}`);
/** The refusal a call throws, as the route answers it: its status, code and extra fields. */
const refusalOf = async (p) => {
  try { await p; } catch (e) { return { status: e.status, code: e.code, extra: e.extra ?? {} }; }
  throw new Error('expected a refusal');
};
/** The counter holds exactly the ids of the player's plans still followed (Q6), each once. */
function expectCounterTrue(db, uid = UID) {
  const followed = [...db._store.entries()].filter(([p, e]) => p.startsWith('ideaPlans/') && e.data.userId === uid && e.data.status === 'following').map(([, e]) => e.data.planId).sort();
  const held = counter(db, uid)?.following ?? [];
  expect([...held].sort()).toEqual(followed);
  expect(new Set(held).size).toBe(held.length);
}
/** A db whose every read is logged: [channel, path] for tx.get, a direct get and a query. */
function logged(db) {
  const log = [];
  const wrapDoc = (ref) => ({ ...ref, get: async () => { log.push(['get', ref.path]); return ref.get(); } });
  const wrapQuery = (q, path, parts = []) => ({
    where: (...a) => wrapQuery(q.where(...a), path, [...parts, ['where', ...a]]),
    orderBy: (...a) => wrapQuery(q.orderBy(...a), path, [...parts, ['orderBy', ...a]]),
    limit: (...a) => wrapQuery(q.limit(...a), path, [...parts, ['limit', ...a]]),
    get: async () => { log.push(['query', path, parts]); return q.get(); },
  });
  return {
    log,
    collection: (c) => { const col = db.collection(c); return { ...wrapQuery(col, c), doc: (id) => wrapDoc(col.doc(id)) }; },
    runTransaction: (fn, opts) => db.runTransaction((tx) => fn({
      ...tx,
      get: (ref) => { log.push(['tx.get', ref.path]); return tx.get(ref); },
      create: (ref, d) => { log.push(['tx.create', ref.path]); return tx.create(ref, d); },
      set: (ref, d, o) => { log.push(['tx.set', ref.path]); return tx.set(ref, d, o); },
      update: (ref, d) => { log.push(['tx.update', ref.path]); return tx.update(ref, d); },
      delete: (ref) => { log.push(['tx.delete', ref.path]); return tx.delete(ref); },
    }), opts),
  };
}
/** The fake, with doc() refusing an id that is not a non-empty string, as the real SDK's CollectionReference.doc does
 *  (@google-cloud/firestore 7.11.6, collection-reference.js:179-185 and path.js:481-484); the fake mints an id instead. */
const sdkLike = (db) => ({
  ...db,
  collection: (c) => {
    const col = db.collection(c);
    return { ...col, doc(...args) {
      if (args.length > 0 && (typeof args[0] !== 'string' || args[0] === '')) throw new Error('Value for argument "documentPath" is not a valid resource path. Path must be a non-empty string.');
      return col.doc(...args);
    } };
  },
  runTransaction: (fn, opts) => db.runTransaction(fn, opts),
});
/** `n` plans the player already follows (each a complete form saved), on top of `docs`. */
async function following(n, ...docs) {
  const ids = Array.from({ length: n }, (_, i) => sessionIdOf(50 + i));
  const db = dbOf(...ids.map((sessionId) => formDocs({ sessionId })), ...docs);
  for (const sessionId of ids) await savePlan(db, { uid: UID, sessionId, nowIso: T1 });
  return { db, ids };
}

describe('save: one transaction, four reads before any write, one create and one set', () => {
  it('a complete form: the plan is planOf\'s record, whole; the counter holds its id; nothing else is written', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const l = logged(db);
    const out = await savePlan(l, { uid: UID, sessionId: A, nowIso: T1 });
    const session = db._get(`sharedResearchSessions/${A}`);
    const expected = planOf({ session, record: db._get(`researchWork/sr_${A}`), userId: UID, nowIso: T1 });
    expect(expected.ok).toBe(true);
    expect(out).toEqual({ plan: expected.plan, replay: false });
    expect(plan(db, A)).toEqual(expected.plan);
    expect(counter(db)).toEqual({ userId: UID, following: [A], updatedAt: T1 });
    expect(l.log).toEqual([
      ['tx.get', `sharedResearchSessions/${A}`], ['tx.get', `researchWork/sr_${A}`], ['tx.get', `ideaPlans/${A}`], ['tx.get', `ideaPlanIndex/${UID}`],
      ['tx.create', `ideaPlans/${A}`], ['tx.set', `ideaPlanIndex/${UID}`],
    ]);
    // the session and its record are not touched: nothing about a plan is written on them
    expect(db._versionOf(`sharedResearchSessions/${A}`)).toBe(1);
    expect(db._versionOf(`researchWork/sr_${A}`)).toBe(1);
    expect(plan(db, A)).toMatchObject({ schema: PLAN_SCHEMA_ID, planId: A, userId: UID, rev: 1, status: 'following' });
    expectCounterTrue(db);
  });
  it('a repeat answers the stored plan with replay, and writes nothing', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const first = await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    const before = snapshot(db);
    const l = logged(db);
    expect(await savePlan(l, { uid: UID, sessionId: A, nowIso: T2 })).toEqual({ plan: first.plan, replay: true });
    expect(snapshot(db)).toBe(before);
    expect(l.log.filter(([c]) => !c.endsWith('get'))).toEqual([]);
  });
  it('an existing plan is answered first: also when the player is at the limit', async () => {
    const { db, ids } = await following(PLAN_FOLLOW_MAX);
    const before = snapshot(db);
    const out = await savePlan(db, { uid: UID, sessionId: ids[0], nowIso: T2 });
    expect(out.replay).toBe(true);
    expect(out.plan).toEqual(plan(db, ids[0]));
    expect(snapshot(db)).toBe(before);
  });
  it('an existing plan is answered first: also after a stop, the ended plan as it is (ruling R7)', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    const stopped = await stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 });
    const before = snapshot(db);
    expect(await savePlan(db, { uid: UID, sessionId: A, nowIso: T3 })).toEqual({ plan: stopped.plan, replay: true });
    expect(plan(db, A).status).toBe('ended');
    expect(snapshot(db)).toBe(before);
    expectCounterTrue(db);
  });
  it('an existing plan is answered first: an ended plan saved again while five others are followed (the limit never reached)', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    const stopped = (await stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 })).plan;
    const ids = Array.from({ length: PLAN_FOLLOW_MAX }, (_, i) => sessionIdOf(60 + i));
    for (const sessionId of ids) { for (const [p, d] of Object.entries(formDocs({ sessionId }))) await db.doc(p).set(d); }
    for (const sessionId of ids) await savePlan(db, { uid: UID, sessionId, nowIso: T2 });
    expect(counter(db).following).toEqual(ids); // five followed, and A (ended) not among them: A is not "one of the others"
    const before = snapshot(db);
    expect(await savePlan(db, { uid: UID, sessionId: A, nowIso: T3 })).toEqual({ plan: stopped, replay: true });
    expect(snapshot(db)).toBe(before);
  });
  it('an existing plan is answered first: before the record is looked at (a plan whose research record has since gone)', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const saved = (await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 })).plan;
    await db.doc(`researchWork/sr_${A}`).delete();
    const before = snapshot(db);
    expect(await savePlan(db, { uid: UID, sessionId: A, nowIso: T2 })).toEqual({ plan: saved, replay: true });
    expect(snapshot(db)).toBe(before);
  });
  it('a plan of the same stock from another form is a second plan (ruling R6)', async () => {
    const db = dbOf(formDocs({ sessionId: A }), formDocs({ sessionId: B }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    await savePlan(db, { uid: UID, sessionId: B, nowIso: T2 });
    expect([plan(db, A).choice.symbol, plan(db, B).choice.symbol]).toEqual(['DE', 'DE']);
    expect(counter(db).following).toEqual([A, B]);
  });
});

describe('save: each refusal, in order, with nothing written', () => {
  const refused = async (db, args, want) => {
    const before = snapshot(db);
    expect(await refusalOf(savePlan(db, { uid: UID, nowIso: T1, ...args }))).toEqual(want);
    expect(snapshot(db)).toBe(before);
  };
  it('a missing session and a stranger\'s answer alike: session_not_found', async () => {
    const db = dbOf(formDocs({ sessionId: A, userId: STRANGER }));
    const missing = await refusalOf(savePlan(db, { uid: UID, sessionId: MISSING, nowIso: T1 }));
    expect(missing).toEqual({ status: 404, code: 'session_not_found', extra: {} });
    await refused(db, { sessionId: A }, missing);
  });
  it('the session\'s owner is its own gate: a stranger\'s session pointing at a record of the caller\'s is session_not_found, not a server error', async () => {
    const docs = formDocs({ sessionId: A, userId: STRANGER });
    const record = docs[`researchWork/sr_${A}`];
    await refused(dbOf({ ...docs, [`researchWork/sr_${A}`]: { ...record, userId: UID } }), { sessionId: A }, { status: 404, code: 'session_not_found', extra: {} });
  });
  it('a stranger\'s session with a plan of theirs on it: still session_not_found, their plan never answered', async () => {
    const db = dbOf(formDocs({ sessionId: A, userId: STRANGER }));
    await savePlan(db, { uid: STRANGER, sessionId: A, nowIso: T1 });
    await refused(db, { sessionId: A }, { status: 404, code: 'session_not_found', extra: {} });
  });
  it('the caller\'s own session with a stranger\'s plan at its id: session_not_found, the stranger\'s plan never answered', async () => {
    const db = dbOf(formDocs({ sessionId: A }), { [`ideaPlans/${A}`]: { schema: PLAN_SCHEMA_ID, planId: A, userId: STRANGER, status: 'following', rev: 1 } });
    await refused(db, { sessionId: A }, { status: 404, code: 'session_not_found', extra: {} });
  });
  it('a session whose own id is not the id it is stored at, or has none: session_not_found, never a plan at a second id', async () => {
    const docs = formDocs({ sessionId: A });
    const session = docs[`sharedResearchSessions/${A}`];
    await refused(dbOf({ ...docs, [`sharedResearchSessions/${A}`]: { ...session, sessionId: B } }), { sessionId: A }, { status: 404, code: 'session_not_found', extra: {} });
    const { sessionId: _none, ...noId } = session;
    await refused(dbOf({ ...docs, [`sharedResearchSessions/${A}`]: noId }), { sessionId: A }, { status: 404, code: 'session_not_found', extra: {} });
  });
  it('a session that is not a form: invalid_intent, reason shape', async () => {
    await refused(dbOf(formDocs({ sessionId: A, kind: 'ledger' })), { sessionId: A }, { status: 400, code: 'invalid_intent', extra: { reason: 'shape' } });
  });
  it('a form whose research record is not its own, or is missing: session_not_found, never a server error', async () => {
    const docs = formDocs({ sessionId: A });
    const foreign = { ...docs, [`researchWork/sr_${A}`]: { ...docs[`researchWork/sr_${A}`], userId: STRANGER } };
    await refused(dbOf(foreign), { sessionId: A }, { status: 404, code: 'session_not_found', extra: {} });
    const other = { ...docs, [`researchWork/sr_${A}`]: { ...docs[`researchWork/sr_${A}`], researchWorkId: `sr_${B}` } };
    await refused(dbOf(other), { sessionId: A }, { status: 404, code: 'session_not_found', extra: {} });
    const { [`researchWork/sr_${A}`]: _gone, ...noRecord } = docs;
    await refused(dbOf(noRecord), { sessionId: A }, { status: 404, code: 'session_not_found', extra: {} });
  });
  it('no chosen stock: plan_no_choice; a chosen stock on a form not complete: plan_not_finished', async () => {
    await refused(dbOf(formDocs({ sessionId: A, kind: 'no_choice' })), { sessionId: A }, { status: 400, code: 'plan_no_choice', extra: {} });
    await refused(dbOf(formDocs({ sessionId: A, kind: 'incomplete' })), { sessionId: A }, { status: 400, code: 'plan_not_finished', extra: {} });
  });
  it('the limit: a sixth plan is plan_limit; a stop frees a place', async () => {
    const { db, ids } = await following(PLAN_FOLLOW_MAX, formDocs({ sessionId: A }));
    await refused(db, { sessionId: A }, { status: 409, code: 'plan_limit', extra: {} });
    await stopPlan(db, { uid: UID, planId: ids[2], rev: 1, nowIso: T2 });
    expect((await savePlan(db, { uid: UID, sessionId: A, nowIso: T3 })).replay).toBe(false);
    expect(counter(db).following).toHaveLength(PLAN_FOLLOW_MAX);
    expectCounterTrue(db);
  });
  it('the limit is read from the caller\'s own counter: a stranger\'s plans take no place', async () => {
    const db = dbOf(formDocs({ sessionId: A }), ...[1, 2, 3, 4, 5, 6].map((n) => formDocs({ sessionId: sessionIdOf(70 + n), userId: STRANGER })));
    for (const n of [1, 2, 3, 4, 5]) await savePlan(db, { uid: STRANGER, sessionId: sessionIdOf(70 + n), nowIso: T1 });
    expect((await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 })).replay).toBe(false);
    expect(counter(db, STRANGER).following).toHaveLength(5);
  });
  it('at the limit, the shape, the choice and the finished state are each read before the limit (the GO: shape, choice, finished, limit)', async () => {
    const C = sessionIdOf(3);
    const { db } = await following(PLAN_FOLLOW_MAX, formDocs({ sessionId: A, kind: 'no_choice' }), formDocs({ sessionId: B, kind: 'ledger' }), formDocs({ sessionId: C, kind: 'incomplete' }));
    await refused(db, { sessionId: A }, { status: 400, code: 'plan_no_choice', extra: {} });
    await refused(db, { sessionId: B }, { status: 400, code: 'invalid_intent', extra: { reason: 'shape' } });
    await refused(db, { sessionId: C }, { status: 400, code: 'plan_not_finished', extra: {} });
  });
  it('a closed session whose form is complete can still be followed (completed or abandoned: the builder\'s choice)', async () => {
    for (const [n, status] of [[1, 'completed'], [2, 'abandoned']]) {
      const db = dbOf(formDocs({ sessionId: sessionIdOf(n), status }));
      expect((await savePlan(db, { uid: UID, sessionId: sessionIdOf(n), nowIso: T1 })).replay, status).toBe(false);
    }
  });
  it('an id that is no session id (researchRecords isHostId) is refused before any read', async () => {
    const db = dbOf();
    const l = logged(db);
    for (const sessionId of [undefined, null, '', 7, '../ideaPlans/x', 'a/b', 'x'.repeat(129), { id: A }]) expect(await refusalOf(savePlan(l, { uid: UID, sessionId, nowIso: T1 }))).toEqual({ status: 400, code: 'invalid_request', extra: {} });
    expect(l.log).toEqual([]);
  });
  it('a counter that is not the caller\'s, or has no list, fails closed: the save and the stop are server errors and write nothing', async () => {
    for (const bad of [{ userId: STRANGER, following: [] }, { following: [sessionIdOf(51)] }, { userId: UID, following: 'all' }]) {
      const db = dbOf(formDocs({ sessionId: A }), formDocs({ sessionId: B }));
      await savePlan(db, { uid: UID, sessionId: B, nowIso: T1 });
      await db.doc(`ideaPlanIndex/${UID}`).set(bad);
      const before = snapshot(db);
      await expect(savePlan(db, { uid: UID, sessionId: A, nowIso: T2 }), JSON.stringify(bad)).rejects.toThrow('ideaPlanIndex: a counter that is not the caller\'s');
      await expect(stopPlan(db, { uid: UID, planId: B, rev: 1, nowIso: T2 }), JSON.stringify(bad)).rejects.toThrow('ideaPlanIndex: a counter that is not the caller\'s');
      expect(snapshot(db)).toBe(before);
    }
  });
  it('a counter that already holds the id (a plan never written) is not counted twice, and holds it once after', async () => {
    const db = dbOf(formDocs({ sessionId: A }), { [`ideaPlanIndex/${UID}`]: { userId: UID, following: [sessionIdOf(51), sessionIdOf(52), sessionIdOf(53), sessionIdOf(54), A], updatedAt: T1 } });
    expect((await savePlan(db, { uid: UID, sessionId: A, nowIso: T2 })).replay).toBe(false);
    expect(counter(db).following).toEqual([sessionIdOf(51), sessionIdOf(52), sessionIdOf(53), sessionIdOf(54), A]);
  });
  it('a session that is not a form, whose record is gone: invalid_intent (the shape is read before the record)', async () => {
    const { [`researchWork/sr_${A}`]: gone, ...noRecord } = formDocs({ sessionId: A, kind: 'ledger' });
    expect(gone).toBeTruthy();
    await refused(dbOf(noRecord), { sessionId: A }, { status: 400, code: 'invalid_intent', extra: { reason: 'shape' } });
  });
  it('the caller\'s own framing session (framingSessionOf: not a form, its record id null): invalid_intent, as Q7 says, on a doc() that refuses an empty id as the real SDK does', async () => {
    const session = framingSessionOf({ sessionId: A, userId: UID, requestId: 'req-f', observation: 'Deere sold fewer machines', playerExchange: {}, nowIso: T1 });
    const db = dbOf({ [`sharedResearchSessions/${A}`]: session });
    const before = snapshot(db);
    expect(await refusalOf(savePlan(sdkLike(db), { uid: UID, sessionId: A, nowIso: T2 }))).toEqual({ status: 400, code: 'invalid_intent', extra: { reason: 'shape' } });
    expect(snapshot(db)).toBe(before);
  });
  it('a form session with no research record id: session_not_found, and no researchWork document is read (the fake mints an id where the real SDK refuses)', async () => {
    const docs = formDocs({ sessionId: A });
    const noRecordId = { ...docs[`sharedResearchSessions/${A}`] };
    delete noRecordId.researchWorkId;
    const db = dbOf(docs, { [`sharedResearchSessions/${A}`]: noRecordId });
    const l = logged(db);
    const before = snapshot(db);
    expect(await refusalOf(savePlan(sdkLike(l), { uid: UID, sessionId: A, nowIso: T1 }))).toEqual({ status: 404, code: 'session_not_found', extra: {} });
    expect(l.log.filter(([, path]) => path.startsWith('researchWork/'))).toEqual([]);
    expect(snapshot(db)).toBe(before);
  });
});

describe('stop, read and list', () => {
  it('a stop ends the plan once: rev + 1, one story line, the counter loses only its own id', async () => {
    const db = dbOf(formDocs({ sessionId: A }), formDocs({ sessionId: B }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    await savePlan(db, { uid: UID, sessionId: B, nowIso: T1 });
    const before = plan(db, A);
    const l = logged(db);
    const out = await stopPlan(l, { uid: UID, planId: A, rev: 1, nowIso: T2 });
    expect(out.replay).toBe(false);
    expect(out.plan).toEqual(plan(db, A));
    expect(plan(db, A)).toMatchObject({ status: 'ended', rev: 2, updatedAt: T2, ended: { at: T2, by: 'player', reason: 'player_stopped' } });
    expect(plan(db, A).story).toHaveLength(before.story.length + 1);
    expect(plan(db, A).research).toEqual(before.research);
    expect(counter(db)).toEqual({ userId: UID, following: [B], updatedAt: T2 });
    expect(l.log).toEqual([['tx.get', `ideaPlans/${A}`], ['tx.get', `ideaPlanIndex/${UID}`], ['tx.update', `ideaPlans/${A}`], ['tx.set', `ideaPlanIndex/${UID}`]]);
    expectCounterTrue(db);
  });
  it('a stale rev is plan_stale, with the plan as it is now, and nothing is written', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    const before = snapshot(db);
    for (const rev of [0, 2, 7]) expect(await refusalOf(stopPlan(db, { uid: UID, planId: A, rev, nowIso: T2 }))).toEqual({ status: 409, code: 'plan_stale', extra: { plan: plan(db, A) } });
    expect(snapshot(db)).toBe(before);
  });
  it('an ended plan is answered as it is, whatever rev is sent (ruling R7): a retried stop changes nothing', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    const stopped = await stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 });
    const before = snapshot(db);
    for (const rev of [1, 2, 99]) expect(await stopPlan(db, { uid: UID, planId: A, rev, nowIso: T3 })).toEqual({ plan: stopped.plan, replay: true });
    expect(snapshot(db)).toBe(before);
  });
  it('a stranger\'s plan answers as a missing one, whatever rev, before the rev is looked at: never plan_stale with their plan', async () => {
    const db = dbOf(formDocs({ sessionId: A, userId: STRANGER }));
    await savePlan(db, { uid: STRANGER, sessionId: A, nowIso: T1 });
    const before = snapshot(db);
    const missing = await refusalOf(stopPlan(db, { uid: UID, planId: MISSING, rev: 1, nowIso: T2 }));
    expect(missing).toEqual({ status: 404, code: 'plan_not_found', extra: {} });
    for (const rev of [1, 2, 7]) expect(await refusalOf(stopPlan(db, { uid: UID, planId: A, rev, nowIso: T2 }))).toEqual(missing);
    expect(await refusalOf(readPlan(db, { uid: UID, planId: A }))).toEqual(missing);
    expect(await refusalOf(readPlan(db, { uid: UID, planId: MISSING }))).toEqual(missing);
    expect(snapshot(db)).toBe(before);
  });
  it('read: the caller\'s plan, whole', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const saved = await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    expect(await readPlan(db, { uid: UID, planId: A })).toEqual(saved.plan);
  });
  it('list: a query on the player\'s id alone, no order and no cap in the database; followed first, newest first; the count from the same rows', async () => {
    const ids = [1, 2, 3, 4].map((n) => sessionIdOf(n));
    const db = dbOf(...ids.map((sessionId) => formDocs({ sessionId })), formDocs({ sessionId: sessionIdOf(9), userId: STRANGER }));
    const at = ['2026-12-12T15:00:00.000Z', '2026-12-14T15:00:00.000Z', '2026-12-13T15:00:00.000Z', '2026-12-15T15:00:00.000Z'];
    for (const [i, sessionId] of ids.entries()) await savePlan(db, { uid: UID, sessionId, nowIso: at[i] });
    await savePlan(db, { uid: STRANGER, sessionId: sessionIdOf(9), nowIso: T1 });
    await stopPlan(db, { uid: UID, planId: ids[3], rev: 1, nowIso: T2 }); // the newest, now ended
    const l = logged(db);
    const out = await listPlans(l, { uid: UID });
    expect(l.log).toEqual([['query', 'ideaPlans', [['where', 'userId', '==', UID]]]]);
    expect(out.plans.map((r) => r.planId)).toEqual([ids[1], ids[2], ids[0], ids[3]]);
    expect(out.following).toBe(3);
    expect(out.max).toBe(PLAN_FOLLOW_MAX);
    expect(out.plans[0]).toEqual({
      planId: ids[1], symbol: 'DE', name: 'Deere & Company', status: 'following', health: { state: 'not_checked', at: null, reason: null },
      nextCheckDate: plan(db, ids[1]).nextCheck.date, lastLine: { day: '2026-12-14', text: plan(db, ids[1]).story[0].text },
    });
    expect(out.plans[3].lastLine.text).toBe(plan(db, ids[3]).story.at(-1).text);
    expect(await listPlans(db, { uid: 'u3' })).toEqual({ plans: [], following: 0, max: PLAN_FOLLOW_MAX });
    // a document under the player's id that is not a plan of this schema, or of a known status, is not listed or counted
    await db.doc('ideaPlans/odd-1').set({ schema: 'fantasytrades.plan/0', planId: 'odd-1', userId: UID, status: 'following', createdAt: T3 });
    await db.doc('ideaPlans/odd-2').set({ schema: PLAN_SCHEMA_ID, planId: 'odd-2', userId: UID, status: 'paused', createdAt: T3 });
    expect(await listPlans(db, { uid: UID })).toEqual(out);
  });
  it('list: inside a group, newest by when it was followed (createdAt), not by when it ended; equal times by plan id', async () => {
    const ids = [1, 2, 3].map(sessionIdOf);
    const db = dbOf(...[...ids].reverse().map((sessionId) => formDocs({ sessionId })));
    await savePlan(db, { uid: UID, sessionId: ids[0], nowIso: '2026-12-12T15:00:00.000Z' });
    await savePlan(db, { uid: UID, sessionId: ids[2], nowIso: '2026-12-13T15:00:00.000Z' });
    await savePlan(db, { uid: UID, sessionId: ids[1], nowIso: '2026-12-13T15:00:00.000Z' });
    await stopPlan(db, { uid: UID, planId: ids[1], rev: 1, nowIso: '2026-12-14T15:00:00.000Z' });
    await stopPlan(db, { uid: UID, planId: ids[0], rev: 1, nowIso: '2026-12-15T15:00:00.000Z' });
    await stopPlan(db, { uid: UID, planId: ids[2], rev: 1, nowIso: '2026-12-14T15:00:00.000Z' });
    expect((await listPlans(db, { uid: UID })).plans.map((r) => r.planId)).toEqual([ids[1], ids[2], ids[0]]);
  });
  it('the pure helpers: an owned plan, the counter\'s ids, a row', () => {
    const p = { schema: PLAN_SCHEMA_ID, userId: UID, status: 'following', planId: A, choice: { symbol: 'DE', name: 'Deere & Company' }, story: [] };
    expect([isOwnedPlan(p, UID), isOwnedPlan(p, STRANGER), isOwnedPlan({ ...p, schema: 'x' }, UID), isOwnedPlan({ ...p, status: 'paused' }, UID), isOwnedPlan(null, UID), isOwnedPlan(p, '')]).toEqual([true, false, false, false, false, false]);
    expect(followingOf({ userId: UID, following: [A, A, '', 3, B] }, UID)).toEqual([A, B]);
    expect([followingOf(null, UID), followingOf(undefined, UID), followingOf({ userId: UID, following: [] }, UID)]).toEqual([[], [], []]);
    for (const bad of [{ userId: STRANGER, following: [A] }, { following: [A] }, { userId: UID, following: 'x' }, { userId: UID }]) expect(() => followingOf(bad, UID), JSON.stringify(bad)).toThrow('ideaPlanIndex: a counter that is not the caller\'s');
    expect(planRowOf(p).lastLine).toBeNull();
    expect(planRefOf(makeMandateFakeDb(), A).path).toBe(`ideaPlans/${A}`);
    expect(planIndexRefOf(makeMandateFakeDb(), UID).path).toBe(`ideaPlanIndex/${UID}`);
  });
});

describe('a document at a plan\'s id that is the caller\'s but not a plan (another schema, an unknown status) is never answered or changed', () => {
  const ODD = [['another schema', { schema: 'fantasytrades.plan/0' }], ['an unknown status', { status: 'paused' }]];
  const oddDb = (patch) => dbOf(formDocs({ sessionId: A }), {
    [`ideaPlans/${A}`]: { schema: PLAN_SCHEMA_ID, planId: A, userId: UID, status: 'following', rev: 1, createdAt: T1, story: [], choice: { symbol: 'DE', name: 'Deere & Company' }, ...patch },
  });
  it.each(ODD)('save over it (%s): session_not_found, nothing written', async (_, patch) => {
    const db = oddDb(patch);
    const before = snapshot(db);
    expect(await refusalOf(savePlan(db, { uid: UID, sessionId: A, nowIso: T2 }))).toEqual({ status: 404, code: 'session_not_found', extra: {} });
    expect(snapshot(db)).toBe(before);
  });
  it.each(ODD)('read it (%s): plan_not_found', async (_, patch) => {
    expect(await refusalOf(readPlan(oddDb(patch), { uid: UID, planId: A }))).toEqual({ status: 404, code: 'plan_not_found', extra: {} });
  });
  it.each(ODD)('stop it (%s): plan_not_found, nothing written', async (_, patch) => {
    const db = oddDb(patch);
    const before = snapshot(db);
    expect(await refusalOf(stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 }))).toEqual({ status: 404, code: 'plan_not_found', extra: {} });
    expect(snapshot(db)).toBe(before);
  });
});

describe('the races (Phase 0 Q5, Q6), on the barrier between a transaction\'s reads and its commit', () => {
  it('a double tap: the second save commits first; the first retries, finds the plan and answers it: one plan, one id', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    let inner = null;
    db.setBarrier(async () => { inner = await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 }); });
    const outer = await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    expect(inner.replay).toBe(false);
    expect(outer).toEqual({ plan: inner.plan, replay: true });
    expect(db._versionOf(`ideaPlans/${A}`)).toBe(1);
    expect(counter(db).following).toEqual([A]);
    expectCounterTrue(db);
  });
  it('two tabs, at two times: the plan of record is the one committed first, and the other tab is answered it', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    let inner = null;
    db.setBarrier(async () => { inner = await savePlan(db, { uid: UID, sessionId: A, nowIso: T2 }); });
    const outer = await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    expect(plan(db, A).createdAt).toBe(T2);
    expect(outer.plan).toEqual(inner.plan);
    expect(outer.replay).toBe(true);
    expectCounterTrue(db);
  });
  it('two saves at the limit: only the counter changes under the first; it retries, reads five and is refused', async () => {
    const { db, ids } = await following(PLAN_FOLLOW_MAX - 1, formDocs({ sessionId: A }), formDocs({ sessionId: B }));
    // the barrier writes ONLY the counter (the fifth place taken), so a counter read outside the transaction cannot pass
    db.setBarrier(async () => { await planIndexRefOf(db, UID).set({ userId: UID, following: [...ids, B], updatedAt: T1 }); });
    expect(await refusalOf(savePlan(db, { uid: UID, sessionId: A, nowIso: T1 }))).toEqual({ status: 409, code: 'plan_limit', extra: {} });
    expect(plan(db, A)).toBeUndefined();
    expect(counter(db).following).toEqual([...ids, B]);
  });
  it('two saves at the limit, both real: one plan is made, the other refused, and the counter holds five', async () => {
    const { db, ids } = await following(PLAN_FOLLOW_MAX - 1, formDocs({ sessionId: A }), formDocs({ sessionId: B }));
    let inner = null;
    db.setBarrier(async () => { inner = await savePlan(db, { uid: UID, sessionId: B, nowIso: T1 }); });
    expect(await refusalOf(savePlan(db, { uid: UID, sessionId: A, nowIso: T1 }))).toEqual({ status: 409, code: 'plan_limit', extra: {} });
    expect(inner.replay).toBe(false);
    expect(counter(db).following).toEqual([...ids, B]);
    expectCounterTrue(db);
  });
  it('a retried stop: the second commits first; the first retries and answers the ended plan; the id is removed once', async () => {
    const db = dbOf(formDocs({ sessionId: A }), formDocs({ sessionId: B }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    await savePlan(db, { uid: UID, sessionId: B, nowIso: T1 });
    let inner = null;
    db.setBarrier(async () => { inner = await stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 }); });
    const outer = await stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 });
    expect(inner.replay).toBe(false);
    expect(outer).toEqual({ plan: inner.plan, replay: true });
    expect(plan(db, A)).toMatchObject({ status: 'ended', rev: 2 });
    expect(plan(db, A).story.filter((l) => l.code === 'stopped')).toHaveLength(1);
    expect(counter(db).following).toEqual([B]);
    expectCounterTrue(db);
  });
  it('a stop beside a save: whichever commits second retries on the counter, and the counter stays true', async () => {
    const db = dbOf(formDocs({ sessionId: A }), formDocs({ sessionId: B }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    db.setBarrier(async () => { await stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 }); });
    await savePlan(db, { uid: UID, sessionId: B, nowIso: T2 });
    expect(counter(db).following).toEqual([B]);
    expectCounterTrue(db);
    db.setBarrier(async () => { await savePlan(db, { uid: UID, sessionId: A, nowIso: T3 }); }); // a replay: writes nothing
    await stopPlan(db, { uid: UID, planId: B, rev: 1, nowIso: T3 });
    expect(counter(db).following).toEqual([]);
    expectCounterTrue(db);
  });
  it('a save beside a stop: only the counter changes under the stop (the save touches no document the stop read but it), and the stop keeps the new id', async () => {
    const db = dbOf(formDocs({ sessionId: A }), formDocs({ sessionId: B }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    let inner = null;
    db.setBarrier(async () => { inner = await savePlan(db, { uid: UID, sessionId: B, nowIso: T2 }); });
    const attempts = db._txAttempts();
    const out = await stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 });
    expect([inner.replay, out.replay]).toEqual([false, false]);
    expect(db._txAttempts() - attempts).toBe(3); // the stop, the save inside its barrier, the stop again
    expect(counter(db).following).toEqual([B]);
    expectCounterTrue(db);
  });
  it('only the plan appears under a save (its counter untouched): the save retries and answers that plan', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const built = planOf({ session: db._get(`sharedResearchSessions/${A}`), record: db._get(`researchWork/sr_${A}`), userId: UID, nowIso: T2 }).plan;
    db.setBarrier(async () => { await db.doc(`ideaPlans/${A}`).create(built); });
    expect(await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 })).toEqual({ plan: built, replay: true });
    expect(counter(db)).toBeUndefined();
  });
  it('only the research record changes under a save (it goes): the save retries and is refused, nothing written', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    db.setBarrier(async () => { await db.doc(`researchWork/sr_${A}`).delete(); });
    expect(await refusalOf(savePlan(db, { uid: UID, sessionId: A, nowIso: T1 }))).toEqual({ status: 404, code: 'session_not_found', extra: {} });
    expect(plan(db, A)).toBeUndefined();
    expect(counter(db)).toBeUndefined();
  });
  it('only the plan changes under a stop (rev 2, the counter untouched): the stop retries and is plan_stale', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    db.setBarrier(async () => { await db.doc(`ideaPlans/${A}`).update({ rev: 2 }); });
    expect((await refusalOf(stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 }))).code).toBe('plan_stale');
    expect(plan(db, A)).toMatchObject({ status: 'following', rev: 2 });
    expect(counter(db).following).toEqual([A]);
  });
  it('a save while the session changes under it: the save retries on the session and builds from the session committed', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const session = db._get(`sharedResearchSessions/${A}`);
    const changed = { ...session, form: { ...session.form, fields: { ...session.form.fields, nextCheck: { ...session.form.fields.nextCheck, what: 'Whether the orders hold in March.' } } } };
    db.setBarrier(async () => { await db.doc(`sharedResearchSessions/${A}`).set(changed); });
    const out = await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    expect(out.replay).toBe(false);
    expect(out.plan.nextCheck.what).toBe('Whether the orders hold in March.');
    expect(plan(db, A).research.fields.nextCheck.what).toBe('Whether the orders hold in March.');
  });
});

// ── what a plan keeps from its follow (the plan thread's page of 31 Dec 2026, part 2) ────────────────────────────────────

describe('what a plan keeps from its follow: the caller\'s rule, inside the same transaction', () => {
  const FACTS = { family: 'ct1', sectorFund: { fund: 'XLI', listVersion: 'b30e8feb106b' }, until: { day: '2027-03-11', from: 'three_months' } };
  const SAVE_LOG = [
    ['tx.get', `sharedResearchSessions/${A}`], ['tx.get', `researchWork/sr_${A}`], ['tx.get', `ideaPlans/${A}`], ['tx.get', `ideaPlanIndex/${UID}`],
    ['tx.create', `ideaPlans/${A}`], ['tx.set', `ideaPlanIndex/${UID}`],
  ];
  it('the plan written holds the rule\'s answer, and the save reads and writes exactly what a save with no rule does: NO READ MORE', async () => {
    const [plain, ruled] = [dbOf(formDocs({ sessionId: A })), dbOf(formDocs({ sessionId: A }))];
    const [lp, lr] = [logged(plain), logged(ruled)];
    const seen = [];
    await savePlan(lp, { uid: UID, sessionId: A, nowIso: T1 });
    const out = await savePlan(lr, { uid: UID, sessionId: A, nowIso: T1, atFollow: (p, s) => { seen.push([p, s]); return FACTS; } });
    expect(lp.log).toEqual(SAVE_LOG);
    expect(lr.log).toEqual(SAVE_LOG);
    expect(plan(ruled, A)).toEqual({ ...plan(plain, A), atFollow: FACTS });
    expect(out).toEqual({ plan: plan(ruled, A), replay: false });
    // the rule is handed the plan made (no such field on it yet) and the session this transaction read
    expect(seen).toHaveLength(1);
    expect(seen[0][0]).toEqual(plan(plain, A));
    expect(seen[0][1]).toEqual(ruled._get(`sharedResearchSessions/${A}`));
    expect(counter(ruled)).toEqual(counter(plain));
    expectCounterTrue(ruled);
  });
  it('A FOLLOW NEVER FAILS BECAUSE OF IT: a rule that throws leaves null, and the plan, the counter and the answer are a save\'s', async () => {
    const [plain, failing] = [dbOf(formDocs({ sessionId: A })), dbOf(formDocs({ sessionId: A }))];
    await savePlan(plain, { uid: UID, sessionId: A, nowIso: T1 });
    const l = logged(failing);
    const out = await savePlan(l, { uid: UID, sessionId: A, nowIso: T1, atFollow: () => { throw new Error('test: every lookup failed'); } });
    expect(out.replay).toBe(false);
    expect(l.log).toEqual(SAVE_LOG);
    expect(plan(failing, A)).toEqual({ ...plan(plain, A), atFollow: null });
    expect(counter(failing)).toEqual({ userId: UID, following: [A], updatedAt: T1 });
    expectCounterTrue(failing);
  });
  it('the events\' builder is handed the plan as it is written, the field on it', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const handed = [];
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1, atFollow: () => FACTS, events: (p) => { handed.push(p); return []; } });
    expect(handed).toHaveLength(1);
    expect(handed[0]).toEqual(plan(db, A));
    expect(handed[0].atFollow).toEqual(FACTS);
  });
  it('a repeat answers the stored plan: the rule is not called, and nothing is written', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const first = await savePlan(db, { uid: UID, sessionId: A, nowIso: T1, atFollow: () => FACTS });
    const before = snapshot(db);
    let calls = 0;
    const again = await savePlan(db, { uid: UID, sessionId: A, nowIso: T2, atFollow: () => { calls += 1; return { family: 'tf1' }; } });
    expect(again).toEqual({ plan: first.plan, replay: true });
    expect(calls).toBe(0);
    expect(snapshot(db)).toBe(before);
    expect(plan(db, A).atFollow).toEqual(FACTS);
  });
  it('an older plan is not filled in: a repeat on a plan saved with no rule leaves it with no such field', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1 });
    const before = snapshot(db);
    expect((await savePlan(db, { uid: UID, sessionId: A, nowIso: T2, atFollow: () => FACTS })).replay).toBe(true);
    expect(snapshot(db)).toBe(before);
    expect(Object.hasOwn(plan(db, A), 'atFollow')).toBe(false);
  });
  it('a save the store retries builds the plan again from the session committed: the rule is asked again, the plan written once', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    const session = db._get(`sharedResearchSessions/${A}`);
    const row = { schema: 'plan-row/v1', day: '2026-12-11', at: '2026-12-11T20:00:00.000Z', symbol: 'DE' };
    db.setBarrier(async () => { await db.doc(`sharedResearchSessions/${A}`).set({ ...session, planRow: row }); });
    const rows = [];
    const out = await savePlan(db, { uid: UID, sessionId: A, nowIso: T1, atFollow: (_p, s) => { rows.push(s.planRow ?? null); return { ...FACTS, until: s.planRow ? { day: '2027-03-11', from: 'three_months' } : null }; } });
    expect(rows).toEqual([null, row]);
    expect(out.replay).toBe(false);
    expect(plan(db, A).atFollow.until).toEqual({ day: '2027-03-11', from: 'three_months' });
    expect(db._versionOf(`ideaPlans/${A}`)).toBe(1);
  });
  it('a stop keeps the field as the follow left it', async () => {
    const db = dbOf(formDocs({ sessionId: A }));
    await savePlan(db, { uid: UID, sessionId: A, nowIso: T1, atFollow: () => FACTS });
    const stopped = await stopPlan(db, { uid: UID, planId: A, rev: 1, nowIso: T2 });
    expect(stopped.plan.status).toBe('ended');
    expect(plan(db, A).atFollow).toEqual(FACTS);
  });
  it('a refused save writes nothing, with a rule as without: at the limit, plan_limit', async () => {
    const { db } = await following(PLAN_FOLLOW_MAX, formDocs({ sessionId: MISSING }));
    const before = snapshot(db);
    expect((await refusalOf(savePlan(db, { uid: UID, sessionId: MISSING, nowIso: T2, atFollow: () => FACTS }))).code).toBe('plan_limit');
    expect(snapshot(db)).toBe(before);
  });
});
