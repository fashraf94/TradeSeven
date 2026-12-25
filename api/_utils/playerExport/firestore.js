// api/_utils/playerExport/firestore.js
//
// THE COPY'S READS IN FIRESTORE (model.js says what goes in the file and why). One call, and the database is handed in
// (the Admin SDK on the founder's machine, or a test double). IT READS AND WRITES NOTHING: no call here creates, changes
// or deletes a document (firestore.test.js reads this source for a write's name and runs it on a database whose every
// write throws).
//
//   readPlayerStores   every store of the removal's list, found for the uid the way the removal finds it
//                      (playerRemoval/model.js STORES: one equality clause on the owner field, or the document keyed
//                      by the uid, or the documents under the player's own ledger). A store whose documents go in the
//                      file is read whole. A store that stays out is read with the removal's own field mask (the owner
//                      fields only): its documents are counted, and nothing else of them is ever loaded.
//
// ONLY THAT PLAYER. A document is the player's only when its own owner field holds the uid, read from the document
// itself (the removal's check, readingOf): a query that answered with someone else's document, or a document keyed by
// the uid whose owner field holds another id, is never handed on. It is an anomaly, and the command writes no file
// while there is one. So is a session that is not a research form or a research record of another origin (a history
// outside the pilot: the founder's own account and the test account have both; the lists this copy cuts by are the
// invited player's), and a subcollection this copy does not know (it would hold data the file leaves out unsaid).

import { STORES, FIND, ANOMALY, LEDGER_COLLECTION, readingOf, inPool } from '../playerRemoval/model.js';
import { copyStoreOf, storeListProblemsOf } from './model.js';

/** How many subcollection lists run at once. */
const LIST_AT_ONCE = 8;

/**
 * One store's documents for the uid, as snapshots that exist: found as the removal finds them. `whole`: every field;
 * otherwise only the store's owner fields (its field mask).
 */
export async function findFor(db, store, uid, { whole }) {
  const narrowed = (query) => (whole ? query : query.select(...store.fields));
  if (store.find === FIND.BY_OWNER) {
    const snap = await narrowed(db.collection(store.collection).where(store.owner, '==', uid)).get();
    return snap.docs;
  }
  if (store.find === FIND.BY_ID) {
    const ref = db.collection(store.collection).doc(uid);
    const [snap] = whole ? await db.getAll(ref) : await db.getAll(ref, { fieldMask: [...store.fields] });
    return snap?.exists ? [snap] : [];
  }
  if (store.find === FIND.UNDER_LEDGER) {
    const snap = await narrowed(db.collection(LEDGER_COLLECTION).doc(uid).collection(store.collection)).get();
    return snap.docs;
  }
  throw new Error(`findFor: unknown way to find ${store.key}`);
}

/**
 * Everything the copy reads for one player. Each store's documents proven the player's (`docs`: the path, and the
 * document itself for a store that goes in the file, null for one that stays out), and every anomaly. A document not
 * proven the player's is never in `docs`.
 * @returns {Promise<{ uid: string, stores: Array<{ key, label, whole: boolean, docs: Array<{ path: string, data: object|null }> }>,
 *   anomalies: Array<{ store: string, path: string, why: string }> }>}
 */
export async function readPlayerStores(db, uid) {
  const listProblems = storeListProblemsOf();
  if (listProblems.length > 0) throw new Error('readPlayerStores: the copy\'s list of stores is not the removal\'s; nothing is read');
  const stores = [];
  const anomalies = [];
  const refs = [];
  for (const store of STORES) {
    const whole = copyStoreOf(store.key).part !== null;
    const docs = [];
    for (const snap of await findFor(db, store, uid, { whole })) {
      const data = snap.data() ?? {};
      const reading = readingOf(store, data, uid);
      if (reading.anomaly) anomalies.push({ store: store.label, path: snap.ref.path, why: reading.anomaly });
      if (!reading.owned) continue;
      docs.push({ path: snap.ref.path, data: whole ? data : null });
      refs.push({ store, ref: snap.ref });
    }
    stores.push({ key: store.key, label: store.label, whole, docs });
  }
  // a subcollection this copy does not know would hold data the file leaves out without saying so: refused
  const subs = await inPool(refs, LIST_AT_ONCE, async ({ ref }) => (await ref.listCollections()).map((c) => c.id));
  refs.forEach(({ store, ref }, i) => {
    for (const name of subs[i]) {
      if (!store.subcollections.includes(name)) anomalies.push({ store: store.label, path: `${ref.path}/${name}`, why: ANOMALY.SUBCOLLECTION });
    }
  });
  return { uid, stores, anomalies };
}
