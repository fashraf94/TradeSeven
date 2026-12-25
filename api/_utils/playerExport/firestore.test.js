// api/_utils/playerExport/firestore.test.js
//
// The copy's reads (firestore.js) on the removal's database double, which records every call: each store found the way
// the removal finds it; a store that goes in the file read whole, one that stays out read with the removal's field mask
// and never loaded; only that player's documents, proven from each document's own owner field; the anomalies that
// refuse a copy; and no write of any kind, by a database whose every write throws and by a reading of the source.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { readPlayerStores, findFor } from './firestore.js';
import { REMOVAL_STORES, COPY_STORES, ANOMALY } from './model.js';
import { copySeed, makeCopyDb, readOnly } from './__fixtures__/copySeed.js';
import { memberNamesOf, callNamesOf, importSpecifiersOf, opaqueImportsOf } from '../filmRoom/__fixtures__/jsSource.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const A = 'Xq3PlayerAaaaaaaaaaaaaaaaaa1';
const B = 'Yz9PlayerBbbbbbbbbbbbbbbbbb2';
const seedA = copySeed(A, 'a');
const seedB = copySeed(B, 'b', { day: '2026-12-10' });
/** The app-wide day counter, which sits beside the players' in the same collection: never a player's. */
const GLOBAL_DAY = { 'sharedResearchQuota/_global': { etDate: '2026-12-19', steps: 40, framings: 3, investigationsOpened: 9 } };
const BOTH = { ...seedA.docs, ...seedB.docs, ...GLOBAL_DAY };
const WHOLE = COPY_STORES.filter((s) => s.part !== null).map((s) => s.key);
const pathsOf = (read) => read.stores.flatMap((s) => s.docs.map((d) => d.path)).sort();

describe('each store is found the way the removal finds it', () => {
  it('one equality clause on the owner field and nothing else; a document keyed by the uid read by its id; the ledger\'s ops under the player\'s own ledger', async () => {
    const db = makeCopyDb(BOTH);
    await readPlayerStores(db, A);
    const byOwner = REMOVAL_STORES.filter((s) => s.find === 'by_owner');
    expect(db.calls.queries.filter((q) => q.filters.length > 0).map((q) => [q.collection, q.filters])).toEqual(byOwner.map((s) => [s.collection, [[s.owner, '==', A]]]));
    expect(db.calls.queries.filter((q) => q.filters.length === 0).map((q) => q.collection)).toEqual([`playerSpend/${A}/ops`]);
    expect(db.calls.getAlls.map((g) => g.paths)).toEqual(REMOVAL_STORES.filter((s) => s.find === 'by_id').map((s) => [`${s.collection}/${A}`]));
  });

  it('a store that goes in the file is read whole; one that stays out is read with the removal\'s field mask, and its documents are never handed on', async () => {
    const db = makeCopyDb(BOTH);
    const read = await readPlayerStores(db, A);
    const maskOf = (store) => (WHOLE.includes(store.key) ? null : [...store.fields]);
    const queried = REMOVAL_STORES.filter((s) => s.find !== 'by_id');
    expect(db.calls.queries.map((q) => q.fields)).toEqual(queried.map(maskOf));
    expect(db.calls.getAlls.map((g) => g.fields)).toEqual(REMOVAL_STORES.filter((s) => s.find === 'by_id').map(maskOf));
    expect(read.stores.map((s) => [s.key, s.whole])).toEqual(REMOVAL_STORES.map((s) => [s.key, WHOLE.includes(s.key)]));
    for (const s of read.stores) {
      expect(s.docs.length, s.key).toBeGreaterThan(0);
      for (const d of s.docs) expect(d.data === null, `${s.key} ${d.path}`).toBe(!s.whole);
    }
    // nothing of a store that stays out reaches what is handed on: not one of its planted texts
    const handed = JSON.stringify(read);
    for (const out of ['refusals', 'ledger', 'op-model', 'wake', 'check-model', 'check-line', 'plan-index', 'request-open-id', 'request-wake-id', 'event-step-summary', 'event-check-id', 'event-check-woke', 'event-run-model']) expect(handed.includes(`held-a-${out}`), out).toBe(false);
    // nor the notice's acceptance, whose only text is its time
    expect(seedA.docs[`playerNotices/${A}`].acceptedAt).toBe('2026-12-19T09:00:00.000Z');
    expect(handed).not.toContain('T09:00:00.000Z');
    expect(WHOLE).toEqual(['updates', 'plans', 'records', 'sessions']);
  });

  it('every document of the player\'s, and no other: not the second player\'s, not the app-wide day counter', async () => {
    const read = await readPlayerStores(makeCopyDb(BOTH), A);
    expect(pathsOf(read)).toEqual(Object.keys(seedA.docs).sort());
    expect(read.anomalies).toEqual([]);
    expect(read.uid).toBe(A);
    const readB = await readPlayerStores(makeCopyDb(BOTH), B);
    expect(pathsOf(readB)).toEqual(Object.keys(seedB.docs).sort());
  });

  it('a player with nothing: every store empty, no anomaly', async () => {
    const read = await readPlayerStores(makeCopyDb({ ...seedB.docs, ...GLOBAL_DAY }), A);
    expect(read.stores.map((s) => s.docs.length)).toEqual(Array(14).fill(0));
    expect(read.anomalies).toEqual([]);
  });

  it('an unknown way to find a store throws', async () => {
    await expect(findFor(makeCopyDb({}), { key: 'x', find: 'by_guess', fields: [] }, A, { whole: true })).rejects.toThrow(/unknown way/);
  });
});

describe('only that player: proven from each document\'s own owner field', () => {
  it('a query that answers with someone else\'s documents: none is handed on, each is an anomaly', async () => {
    const db = makeCopyDb(BOTH);
    db.hooks.ignoreWhere = true;
    const read = await readPlayerStores(db, A);
    // every document A's own queries and ids reach is still there; B's, which the broken queries answered with, are not
    expect(pathsOf(read)).toEqual(Object.keys(seedA.docs).sort());
    const stray = read.anomalies.filter((a) => a.why === ANOMALY.OWNER).map((a) => a.path).sort();
    const queried = REMOVAL_STORES.filter((s) => s.find === 'by_owner').map((s) => s.collection);
    expect(stray).toEqual(Object.keys(seedB.docs).filter((p) => queried.includes(p.split('/')[0]) && p.split('/').length === 2).sort());
    expect(stray.length).toBeGreaterThan(8);
    expect(JSON.stringify(read.stores)).not.toMatch(/kept-b-|held-b-/);
  });

  it.each([
    ['the notice', `playerNotices/${A}`, { userId: B, version: 2, acceptedAt: 'x' }, ANOMALY.OWNER],
    ['the ledger', `playerSpend/${A}`, { uid: B }, ANOMALY.OWNER],
    ['the plans\' counter', `ideaPlanIndex/${A}`, { userId: B }, ANOMALY.OWNER],
    ['the day counter, with the app-wide counter\'s shape', `sharedResearchQuota/${A}`, { etDate: '2026-12-19', steps: 4, framings: 1, investigationsOpened: 2 }, ANOMALY.NOT_A_DAY],
    ['an op under the player\'s ledger', `playerSpend/${A}/ops/op_a_1`, { uid: B, kind: 'step' }, ANOMALY.OWNER],
  ])('a document keyed by the uid whose owner is someone else (%s): an anomaly, never handed on', async (_, docPath, data, why) => {
    const read = await readPlayerStores(makeCopyDb({ ...seedA.docs, [docPath]: data }), A);
    expect(read.anomalies).toEqual([{ store: expect.any(String), path: docPath, why }]);
    expect(pathsOf(read)).not.toContain(docPath);
  });

  it.each([
    ['a session that is not a research form', 'sharedResearchSessions/s_a_1', (d) => ({ ...d, shape: 'builder' }), ANOMALY.NOT_A_FORM],
    ['a session with no shape', 'sharedResearchSessions/s_a_1', (d) => { const { shape, ...rest } = d; return shape ? rest : rest; }, ANOMALY.NOT_A_FORM],
    ['a research record of another origin', 'researchWork/rw_a_1', (d) => ({ ...d, origin: 'idea_book' }), ANOMALY.NOT_PILOT],
  ])('a history outside the pilot (%s): an anomaly', async (_, docPath, change, why) => {
    const read = await readPlayerStores(makeCopyDb({ ...seedA.docs, [docPath]: change(seedA.docs[docPath]) }), A);
    expect(read.anomalies).toEqual([{ store: docPath.split('/')[0], path: docPath, why }]);
  });

  it('a subcollection this copy does not know is an anomaly; the ledger\'s ops are known', async () => {
    const clean = await readPlayerStores(makeCopyDb(seedA.docs), A);
    expect(clean.anomalies).toEqual([]);
    const read = await readPlayerStores(makeCopyDb({ ...seedA.docs, 'ideaPlans/s_a_1/notes/n1': { text: 'x' }, [`playerSpend/${A}/later/l1`]: { x: 1 } }), A);
    expect(read.anomalies.map((a) => [a.path, a.why]).sort()).toEqual([['ideaPlans/s_a_1/notes', ANOMALY.SUBCOLLECTION], [`playerSpend/${A}/later`, ANOMALY.SUBCOLLECTION]]);
  });

  it('every document found is asked for its subcollections', async () => {
    const db = makeCopyDb(BOTH);
    await readPlayerStores(db, A);
    expect([...db.calls.lists].sort()).toEqual(Object.keys(seedA.docs).sort());
  });
});

describe('it reads and writes nothing', () => {
  it('on a database whose every write throws, the whole read runs and no write is tried', async () => {
    const base = makeCopyDb(BOTH);
    const db = readOnly(base);
    const before = JSON.stringify(base.paths().map((p) => [p, base.raw(p)]));
    const read = await readPlayerStores(db, A);
    expect(pathsOf(read)).toEqual(Object.keys(seedA.docs).sort());
    expect(db.writeAttempts).toEqual([]);
    expect([base.calls.commits, base.calls.deletes]).toEqual([[], []]);
    // every document as it was: the same data, the same version
    expect(JSON.stringify(base.paths().map((p) => [p, base.raw(p)]))).toBe(before);
  });

  it('the guard bites: each write name tried on it throws and is recorded', () => {
    const db = readOnly(makeCopyDb(seedA.docs));
    for (const tryIt of [
      () => db.batch(), () => db.runTransaction(async () => {}), () => db.bulkWriter(), () => db.recursiveDelete(),
      () => db.collection('ideaPlans').doc('x').set({}), () => db.collection('ideaPlans').doc('x').update({}), () => db.collection('ideaPlans').doc('x').create({}),
      () => db.collection('ideaPlans').doc('x').delete(), () => db.collection('ideaPlans').add({}), () => db.doc('ideaPlans/x').collection('sub').doc('y').set({}),
    ]) expect(tryIt).toThrow(/tried to write/);
    expect(db.writeAttempts).toEqual(['batch', 'runTransaction', 'bulkWriter', 'recursiveDelete', 'set', 'update', 'create', 'delete', 'add', 'set']);
  });

  // The source, read by the house parser, so a comment or a string cannot hide or fake a finding. A write to the
  // database needs one of these member names on a handle; the copy's three shipped files name none of them, on anything.
  const WRITES = ['create', 'set', 'update', 'delete', 'add', 'runTransaction', 'batch', 'commit', 'recursiveDelete', 'bulkWriter', 'createDocument', 'getFirestore'];
  const SHIPPED = ['api/_utils/playerExport/model.js', 'api/_utils/playerExport/firestore.js', 'scripts/export-player-data.mjs'];
  const writesIn = (src, where) => memberNamesOf(src, where).filter((m) => WRITES.includes(m.name)).map((m) => m.name);
  it.each(SHIPPED)('%s names no write, calls nothing by a computed name, and loads nothing by a path no reading follows', (file) => {
    const src = readFileSync(path.join(REPO, file), 'utf8');
    expect(writesIn(src, file)).toEqual([]);
    expect(callNamesOf(src, file).filter((c) => c.name === '[computed]')).toEqual([]);
    expect(opaqueImportsOf(src, file)).toEqual([]);
  });
  it('the scan is alive: planted writes are seen', () => {
    expect(writesIn('await tx.create(ref, x); ref.set({}); db.batch().delete(ref); await b.commit(); db.recursiveDelete(ref); seen.add(1);', 'planted').sort()).toEqual(['add', 'batch', 'commit', 'create', 'delete', 'recursiveDelete', 'set']);
    expect(callNamesOf('db[name](ref);', 'planted').map((c) => c.name)).toContain('[computed]');
  });
  it('what the copy loads, by name: the reads load the removal\'s list and the copy\'s own model, nothing that deletes; the model, the views a player\'s answer is made of', () => {
    const specs = (file) => importSpecifiersOf(readFileSync(path.join(REPO, file), 'utf8'), file);
    expect(specs('api/_utils/playerExport/firestore.js')).toEqual(['../playerRemoval/model.js', './model.js']);
    expect(specs('api/_utils/playerExport/model.js')).toEqual([
      '../playerRemoval/model.js', '../invitedPlayers/playerView.js', '../sharedResearch/session.js', '../sharedResearch/form.js', '../sharedResearch/companies.js', '../directionPlans/startedFrom.js',
    ]);
  });
});
