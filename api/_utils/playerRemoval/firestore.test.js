// api/_utils/playerRemoval/firestore.test.js
//
// The by-hand removal's reads and deletes (firestore.js) on a recording double (__fixtures__/removalDoubles.js): the
// shape of every query, the plan that writes nothing, the owner proof at both layers (the query's clause and the
// document's own field), the pilot refusals, the order and the size of the batches, the preconditions, a crash between
// batches and the run after it. The emulator proof (test/rules/playerRemoval.rules.mjs) runs the same on the real SDK.

import { describe, it, expect } from 'vitest';
import { STORES, FIND, ANOMALY, LEDGER_COLLECTION } from './model.js';
import { findIn, planFirestore, deleteFound, countsOf } from './firestore.js';
import { makeRemovalDb, pilotSeed, GLOBAL_DAY } from './__fixtures__/removalDoubles.js';

const A = 'Xq3PlayerAaaaaaaaaaaaaaaaaa1';
const B = 'Yz9PlayerBbbbbbbbbbbbbbbbbb2';
const seedAB = () => ({ ...pilotSeed(A, 'a'), ...pilotSeed(B, 'b', { day: '2026-12-10' }), ...GLOBAL_DAY });
const storeOf = (key) => STORES.find((s) => s.key === key);
const EVERY_A = Object.keys(pilotSeed(A, 'a')).sort();
const EVERY_B = Object.keys(pilotSeed(B, 'b')).sort();
const snapshotOf = (db, paths) => Object.fromEntries(paths.map((p) => [p, db.raw(p)]));

describe('the reads: one equality clause on the owner, a field mask, and nothing else', () => {
  it('every store is read in the shape its index answers: an owner query, a keyed read, or the ledger\'s own ops', async () => {
    const db = makeRemovalDb(seedAB());
    await planFirestore(db, A);
    const byOwner = STORES.filter((s) => s.find === FIND.BY_OWNER);
    expect(db.calls.queries.filter((q) => q.filters.length)).toEqual(byOwner.map((s) => ({
      collection: s.collection, filters: [[s.owner, '==', A]], fields: [...s.fields],
    })));
    expect(db.calls.queries.filter((q) => !q.filters.length)).toEqual([
      { collection: `${LEDGER_COLLECTION}/${A}/ops`, filters: [], fields: [...storeOf('ops').fields] },
    ]);
    expect(db.calls.getAlls).toEqual(STORES.filter((s) => s.find === FIND.BY_ID).map((s) => ({
      paths: [`${s.collection}/${A}`], fields: [...s.fields],
    })));
  });
  it('a field mask on every read: no field outside the store\'s list reaches the plan', async () => {
    const db = makeRemovalDb(seedAB());
    for (const store of STORES) {
      for (const snap of await findIn(db, store, A)) {
        for (const k of Object.keys(snap.data())) expect(store.fields, `${store.key}.${k}`).toContain(k);
      }
    }
  });
});

describe('the plan: every store of the player\'s, nothing of anyone else\'s, and no write', () => {
  it('finds every document of A\'s, none of B\'s, the app-wide counter never; and writes nothing', async () => {
    const db = makeRemovalDb(seedAB());
    const before = snapshotOf(db, db.paths());
    const plan = await planFirestore(db, A);
    expect(plan.anomalies).toEqual([]);
    expect(plan.stores.flatMap((s) => s.found.map((f) => f.path)).sort()).toEqual(EVERY_A);
    expect(countsOf(plan)).toEqual({ notice: 1, refusals: 2, ops: 2, ledger: 1, quota: 1, wakes: 2, checkRequests: 1, checks: 2, updates: 1, plans: 2, planIndex: 1, records: 2, events: 2, sessions: 2 });
    expect(plan.window).toEqual({ first: '2026-12-19T09:30:00.000Z', last: '2026-12-19T16:00:00.000Z' });
    expect(db.calls.commits).toEqual([]);
    expect(snapshotOf(db, db.paths())).toEqual(before);
  });
  it('a player with nothing kept: every store found 0, no window, no anomaly', async () => {
    const db = makeRemovalDb(seedAB());
    const plan = await planFirestore(db, 'NobodyCcccccccccccccccccccc3');
    expect(Object.values(countsOf(plan)).every((n) => n === 0)).toBe(true);
    expect(plan.window).toBeNull();
    expect(plan.undated).toBe(0);
    expect(plan.anomalies).toEqual([]);
  });
  it('a session or an event of the player\'s with no date at all is counted as undated; one date of three is enough (review T-5)', async () => {
    const events = Object.keys(pilotSeed(A, 'a')).find((p) => p.endsWith('/ev_a_1')).split('/')[0];
    const db = makeRemovalDb({
      ...seedAB(),
      'sharedResearchSessions/s_a_9': { userId: A, shape: 'form', createdAt: 'yesterday' },
      'sharedResearchSessions/s_a_8': { userId: A, shape: 'form', updatedAt: '2026-12-19T12:00:00.000Z' },
      [`${events}/ev_a_9`]: { userId: A },
      [`${events}/ev_b_9`]: { userId: B },
    });
    const plan = await planFirestore(db, A);
    expect(plan.undated).toBe(2);
    expect((await planFirestore(db, B)).undated).toBe(1);
    expect((await planFirestore(makeRemovalDb(seedAB()), A)).undated).toBe(0);
  });
  it('the plan keeps each document\'s owner as read and its update time, and the day counter\'s shape', async () => {
    const db = makeRemovalDb(seedAB());
    const plan = await planFirestore(db, A);
    for (const s of plan.stores) {
      for (const f of s.found) {
        expect(f.updateTime, f.path).toBeDefined();
        if (s.key === 'quota') expect([f.owner, f.playerDay]).toEqual([null, true]);
        else expect([f.owner, f.playerDay]).toEqual([A, false]);
      }
    }
  });
});

describe('only that player: the owner proof at both layers', () => {
  it('a document found by the player\'s id whose owner is someone else: never found, and the removal refused', async () => {
    const db = makeRemovalDb({ ...seedAB(), [`playerNotices/${A}`]: { userId: B, version: 'v1' }, [`ideaPlanIndex/${A}`]: { userId: B } });
    const plan = await planFirestore(db, A);
    expect(plan.anomalies).toEqual([
      { store: 'playerNotices', path: `playerNotices/${A}`, why: ANOMALY.OWNER },
      { store: 'ideaPlanIndex', path: `ideaPlanIndex/${A}`, why: ANOMALY.OWNER },
    ]);
    expect(plan.stores.flatMap((s) => s.found.map((f) => f.path))).not.toContain(`playerNotices/${A}`);
    await expect(deleteFound(db, plan)).rejects.toThrow(/anomaly/);
    expect(db.calls.commits).toEqual([]);
  });
  it('a ledger op under the player\'s ledger whose owner is someone else: refused', async () => {
    const db = makeRemovalDb({ ...seedAB(), [`playerSpend/${A}/ops/stray`]: { uid: B } });
    const plan = await planFirestore(db, A);
    expect(plan.anomalies).toEqual([{ store: 'playerSpend/{uid}/ops', path: `playerSpend/${A}/ops/stray`, why: ANOMALY.OWNER }]);
  });
  it('a query that lost its owner clause still deletes no one else\'s: the document\'s own field refuses them', async () => {
    const db = makeRemovalDb(seedAB());
    db.hooks.ignoreWhere = true;
    const plan = await planFirestore(db, A);
    const bPaths = new Set(EVERY_B);
    expect(plan.stores.flatMap((s) => s.found.map((f) => f.path)).filter((p) => bPaths.has(p))).toEqual([]);
    expect(plan.anomalies.length).toBeGreaterThan(0);
    expect(plan.anomalies.every((a) => a.why === ANOMALY.OWNER)).toBe(true);
    await expect(deleteFound(db, plan)).rejects.toThrow(/anomaly/);
    expect(db.calls.commits).toEqual([]);
  });
  it('a day counter at the player\'s id without a player\'s day\'s shape: refused', async () => {
    const db = makeRemovalDb({ ...seedAB(), [`sharedResearchQuota/${A}`]: { etDate: '2026-12-19', steps: 3, framings: 1 } });
    const plan = await planFirestore(db, A);
    expect(plan.anomalies).toEqual([{ store: 'sharedResearchQuota', path: `sharedResearchQuota/${A}`, why: ANOMALY.NOT_A_DAY }]);
  });
  it('at the delete: a found entry whose owner is not the player is never deleted, and nothing after it', async () => {
    const db = makeRemovalDb(seedAB());
    const plan = await planFirestore(db, A);
    plan.stores.find((s) => s.key === 'plans').found[1].owner = B;
    await expect(deleteFound(db, plan)).rejects.toThrow(/not proven/);
    expect(db.calls.deletes.some((p) => p.startsWith('ideaPlans/'))).toBe(false);
    expect(db.calls.deletes.some((p) => p.startsWith('researchWork/'))).toBe(false);
  });
  it('at the delete: the day counter needs both its shape and the player\'s id as its own', async () => {
    for (const tamper of [(f) => { f.playerDay = false; }, (f) => { f.path = 'sharedResearchQuota/_global'; }]) {
      const db = makeRemovalDb(seedAB());
      const plan = await planFirestore(db, A);
      tamper(plan.stores.find((s) => s.key === 'quota').found[0]);
      await expect(deleteFound(db, plan)).rejects.toThrow(/not proven/);
      expect(db.has(`sharedResearchQuota/${A}`)).toBe(true);
      expect(db.has('sharedResearchQuota/_global')).toBe(true);
    }
  });
});

describe('pilot data only: a history outside the pilot refuses the whole removal', () => {
  it.each([
    ['a session that is not a form', { [`sharedResearchSessions/s_a_9`]: { userId: A, shape: 'builder', createdAt: '2026-12-01T00:00:00.000Z' } }, 'sharedResearchSessions', ANOMALY.NOT_A_FORM],
    ['a session with no shape', { [`sharedResearchSessions/s_a_9`]: { userId: A } }, 'sharedResearchSessions', ANOMALY.NOT_A_FORM],
    ['a record of another origin', { [`researchWork/rw_a_9`]: { userId: A, origin: 'dialogue' } }, 'researchWork', ANOMALY.NOT_PILOT],
  ])('%s', async (_, extra, label, why) => {
    const db = makeRemovalDb({ ...seedAB(), ...extra });
    const plan = await planFirestore(db, A);
    expect(plan.anomalies).toEqual([{ store: label, path: Object.keys(extra)[0], why }]);
    await expect(deleteFound(db, plan)).rejects.toThrow(/anomaly/);
    expect(db.calls.commits).toEqual([]);
  });
  it('a subcollection the removal does not know: refused; the ledger\'s ops are known', async () => {
    const db = makeRemovalDb({ ...seedAB(), 'ideaPlans/plan_a_1/notes/n1': { userId: A } });
    const plan = await planFirestore(db, A);
    expect(plan.anomalies).toEqual([{ store: 'ideaPlans', path: 'ideaPlans/plan_a_1/notes', why: ANOMALY.SUBCOLLECTION }]);
    expect(db.calls.lists).toContain(`playerSpend/${A}`);
  });
});

describe('the delete: A\'s documents, in batches, store by store; B\'s untouched', () => {
  it('every document of A\'s deleted, every one of B\'s the same as before, the app-wide counter kept; a second plan finds 0', async () => {
    const db = makeRemovalDb(seedAB());
    const keep = snapshotOf(db, [...EVERY_B, 'sharedResearchQuota/_global']);
    const plan = await planFirestore(db, A);
    const deleted = await deleteFound(db, plan);
    expect(deleted).toEqual(countsOf(plan));
    expect([...db.calls.deletes].sort()).toEqual(EVERY_A);
    expect(snapshotOf(db, [...EVERY_B, 'sharedResearchQuota/_global'])).toEqual(keep);
    const again = await planFirestore(db, A);
    expect(Object.values(countsOf(again)).every((n) => n === 0)).toBe(true);
    expect(await deleteFound(db, again)).toEqual(Object.fromEntries(STORES.map((s) => [s.key, 0])));
  });
  // Plain plan ideas, Part A (its build prompt, section 4: "the player's copy and removal cover what is newly stored"). Newly stored,
  // all on the research session: the offered direction's id beside `run`, and on the board's row where the plan came from and the
  // company's "sells" line. The removal deletes that document whole, so they go with it; its plan reads the owner fields only, so none
  // of them reaches the plan or the command's table. Every word below is made up.
  it('what the plain-ideas build newly stores goes with its session: the offered id, where the plan came from and the "sells" line', async () => {
    const path = 'sharedResearchSessions/s_a_1';
    const theirs = 'sharedResearchSessions/s_b_1';
    const more = (id) => ({ offerId: id, planRow: { cameFrom: { kind: 'offered', offerId: id }, sells: `It sells pumps to ${id}.` } });
    const seed = seedAB();
    const db = makeRemovalDb({ ...seed, [path]: { ...seed[path], ...more('made-up-area') }, [theirs]: { ...seed[theirs], ...more('another-area') } });
    const left = () => JSON.stringify(snapshotOf(db, db.paths()));
    expect(db.raw(path).data).toMatchObject(more('made-up-area'));
    const plan = await planFirestore(db, A);
    expect(plan.anomalies).toEqual([]);
    expect(JSON.stringify(plan)).not.toContain('made-up-area');
    expect(left()).toContain('made-up-area');
    await deleteFound(db, plan);
    expect(db.raw(path)).toBeNull();
    expect(left()).not.toContain('made-up-area');
    // the other player's session, with its own three, is as it was
    expect(db.raw(theirs).data).toMatchObject(more('another-area'));
  });
  // The go of 29 Dec 2026: the companies a direction that came to no plan found are kept on its run (directionPlans/named.js). The run is in
  // the research session, so they go with that document.
  it('the companies a run found go with its session, and are named nowhere the removal says', async () => {
    const path = 'sharedResearchSessions/s_a_1';
    const theirs = 'sharedResearchSessions/s_b_1';
    const run = (name) => ({ run: { named: [{ symbol: 'MADE', name }] } });
    const seed = seedAB();
    const db = makeRemovalDb({ ...seed, [path]: { ...seed[path], ...run('Made-up Airways') }, [theirs]: { ...seed[theirs], ...run('Another Made-up Line') } });
    const left = () => JSON.stringify(snapshotOf(db, db.paths()));
    const plan = await planFirestore(db, A);
    expect([plan.anomalies, JSON.stringify(plan).includes('Made-up Airways'), left().includes('Made-up Airways')]).toEqual([[], false, true]);
    await deleteFound(db, plan);
    expect([db.raw(path), left().includes('Made-up Airways'), db.raw(theirs).data.run]).toEqual([null, false, run('Another Made-up Line').run]);
  });
  // Plain plan ideas, Part B (its build prompt, rule 12: "A new stored field of a player's plan joins the player's copy and the
  // removal, with their tests."). Newly stored: `plainLines`, beside the form on the research session, and, once the plan is
  // followed, on the plan. The removal deletes both documents whole, so the lines go with them; its plan reads the owner fields
  // only, so no line reaches the plan or the command's table. Every word below is made up.
  it('what the plain-lines build newly stores goes with its session and its plan: the plain lines, as written and as shown', async () => {
    const session = 'sharedResearchSessions/s_a_1';
    const theirs = 'sharedResearchSessions/s_b_1';
    const plain = (tag) => ({ plainLines: { schema: 'plain-lines/1', test: { written: `a made-up clause ${tag}`, shown: `a made-up clause ${tag}` }, question: { written: `A made-up question ${tag}?`, shown: null } } });
    const seed = seedAB();
    const planPath = Object.keys(seed).find((p) => p.startsWith('ideaPlans/') && seed[p].userId === A);
    expect(typeof planPath).toBe('string');
    const db = makeRemovalDb({
      ...seed, [session]: { ...seed[session], ...plain('of-player-a') }, [planPath]: { ...seed[planPath], ...plain('on-plan-a') }, [theirs]: { ...seed[theirs], ...plain('of-player-b') },
    });
    const left = () => JSON.stringify(snapshotOf(db, db.paths()));
    expect(left()).toContain('of-player-a');
    expect(left()).toContain('on-plan-a');
    const plan = await planFirestore(db, A);
    expect(plan.anomalies).toEqual([]);
    expect(JSON.stringify(plan)).not.toMatch(/of-player-a|on-plan-a|made-up clause|made-up question/);
    await deleteFound(db, plan);
    expect(db.raw(session)).toBeNull();
    expect(db.raw(planPath)).toBeNull();
    expect(left()).not.toMatch(/of-player-a|on-plan-a/);
    // the other player's session, with its own lines, is as it was
    expect(db.raw(theirs).data).toMatchObject(plain('of-player-b'));
  });
  it('the stores in model.js\'s order: the ops before the ledger, the plans before their index, the sessions last', async () => {
    const db = makeRemovalDb(seedAB());
    await deleteFound(db, await planFirestore(db, A));
    const firstOf = (prefix) => db.calls.deletes.findIndex((p) => p.startsWith(prefix));
    expect(firstOf(`playerSpend/${A}/ops/`)).toBeLessThan(db.calls.deletes.indexOf(`playerSpend/${A}`));
    for (const child of ['ideaWakes/', 'ideaCheckRequests/', 'ideaChecks/', 'ideaUpdates/']) {
      const last = db.calls.deletes.findLastIndex((p) => p.startsWith(child));
      expect(last, child).toBeGreaterThan(-1);
      expect(last, child).toBeLessThan(firstOf('ideaPlans/'));
    }
    expect(firstOf('ideaPlans/')).toBeLessThan(db.calls.deletes.indexOf(`ideaPlanIndex/${A}`));
    expect(db.calls.deletes.slice(-2).every((p) => p.startsWith('sharedResearchSessions/'))).toBe(true);
  });
  it('batches of at most the size asked; one store per batch', async () => {
    const db = makeRemovalDb(seedAB());
    await deleteFound(db, await planFirestore(db, A), { batchSize: 1 });
    expect(db.calls.commits.every((c) => c.length === 1)).toBe(true);
    expect(db.calls.commits).toHaveLength(EVERY_A.length);
    const db2 = makeRemovalDb(seedAB());
    await deleteFound(db2, await planFirestore(db2, A), { batchSize: 200 });
    expect(db2.calls.commits).toHaveLength(STORES.length);
    for (const c of db2.calls.commits) expect(new Set(c.map((p) => p.split('/').slice(0, -1).join('/'))).size).toBe(1);
  });
  it('each delete is tied to the version the plan read: a document written since is not deleted, its batch fails whole, a fresh run finishes', async () => {
    const db = makeRemovalDb(seedAB());
    const plan = await planFirestore(db, A);
    db.touch('ideaPlans/plan_a_2', { status: 'following' }); // a late write after the plan
    await expect(deleteFound(db, plan)).rejects.toThrow(/FAILED_PRECONDITION/);
    expect(db.has('ideaPlans/plan_a_1')).toBe(true); // the batch failed whole
    expect(db.has('ideaPlans/plan_a_2')).toBe(true);
    expect(db.has(`playerNotices/${A}`)).toBe(false); // the batches before it landed
    await deleteFound(db, await planFirestore(db, A));
    expect(db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
  });
  it('a crash between batches, then a rerun: the removal finishes and nothing of B\'s is touched', async () => {
    const db = makeRemovalDb(seedAB());
    const keep = snapshotOf(db, EVERY_B);
    db.hooks.failCommitAt = 4;
    await expect(deleteFound(db, await planFirestore(db, A), { batchSize: 2 })).rejects.toThrow(/crash between batches/);
    const partly = db.paths().filter((p) => EVERY_A.includes(p)).length;
    expect(partly).toBeGreaterThan(0);
    expect(partly).toBeLessThan(EVERY_A.length);
    db.hooks.failCommitAt = null;
    const rerun = await planFirestore(db, A);
    expect(rerun.anomalies).toEqual([]);
    await deleteFound(db, rerun, { batchSize: 2 });
    expect(db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    expect(snapshotOf(db, EVERY_B)).toEqual(keep);
    expect(db.calls.deletes.filter((p) => EVERY_B.includes(p))).toEqual([]);
  });
  it('refuses what is not a plan', async () => {
    const db = makeRemovalDb({});
    await expect(deleteFound(db, null)).rejects.toThrow(/not a plan/);
    await expect(deleteFound(db, { stores: [] })).rejects.toThrow(/not a plan/);
  });
});
