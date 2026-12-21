// api/_utils/playerRemoval/firestore.js
//
// THE BY-HAND REMOVAL'S READS AND DELETES IN FIRESTORE (ruling R7 of 17 Dec 2026; model.js says what is kept and why).
// Two calls, and the database is handed in (the Admin SDK on the founder's machine, the emulator or a test double):
//   planFirestore   reads, writes nothing: every store's documents found for the uid, each one's owner read from the
//                   document itself, the anomalies that refuse the removal, the subcollections each document holds,
//                   and the player's first and last activity (for the shadow log's days)
//   deleteFound     deletes what a plan found, in batches, store by store in model.js's order. Each delete is tied to
//                   the version the plan read and checked (a precondition on its update time): a document written
//                   since the plan is not deleted, its batch fails whole, and a fresh run finishes the job
// Only the owner, pilot and date fields are read (a field mask): a player's words are never read here.

import {
  STORES, FIND, ANOMALY, LEDGER_COLLECTION, BATCH_MAX, readingOf, isProvenOwned, isPlayerDay, activityWindowOf, chunksOf, inPool,
} from './model.js';

/** How many subcollection lists run at once. */
const LIST_AT_ONCE = 8;

/**
 * One store's documents for the uid, as snapshots that exist. One equality clause on the owner field and nothing else
 * (no order, no range: the automatic single-field index answers it); a document keyed by the uid, read by its id; the
 * ledger's ops, every document under the player's own ledger.
 */
export async function findIn(db, store, uid) {
  if (store.find === FIND.BY_OWNER) {
    const snap = await db.collection(store.collection).where(store.owner, '==', uid).select(...store.fields).get();
    return snap.docs;
  }
  if (store.find === FIND.BY_ID) {
    const [snap] = await db.getAll(db.collection(store.collection).doc(uid), { fieldMask: [...store.fields] });
    return snap?.exists ? [snap] : [];
  }
  if (store.find === FIND.UNDER_LEDGER) {
    const snap = await db.collection(LEDGER_COLLECTION).doc(uid).collection(store.collection).select(...store.fields).get();
    return snap.docs;
  }
  throw new Error(`findIn: unknown way to find ${store.key}`);
}

/**
 * The plan: every store's documents proven the player's (`found`), and every anomaly. A document not proven the
 * player's is never in `found`; it is an anomaly. Writes nothing.
 * `window` spans the dates of the player's sessions and events; `undated` counts those of them with no date at all, whose
 * days the window cannot hold (review T-5: the command refuses to date the shadow log then).
 * @returns {Promise<{ uid, stores: Array<{ key, label, found: Array<{ path, ref, updateTime, owner, playerDay }> }>,
 *   anomalies: Array<{ store, path, why }>, window: { first, last } | null, undated: number }>}
 */
export async function planFirestore(db, uid) {
  const stores = [];
  const anomalies = [];
  const dated = [];
  for (const store of STORES) {
    const docs = await findIn(db, store, uid);
    const found = [];
    for (const snap of docs) {
      const data = snap.data() ?? {};
      const reading = readingOf(store, data, uid);
      if (reading.anomaly) anomalies.push({ store: store.label, path: snap.ref.path, why: reading.anomaly });
      if (!reading.owned) continue;
      // what proved it the player's, kept for the check before its delete: the owner as read, or the day's shape
      found.push({
        path: snap.ref.path, ref: snap.ref, updateTime: snap.updateTime,
        owner: store.owner === null ? null : data[store.owner], playerDay: store.owner === null ? isPlayerDay(data) : false,
      });
      if (store.key === 'sessions' || store.key === 'events') dated.push({ createdAt: data.createdAt, updatedAt: data.updatedAt, at: data.at });
    }
    stores.push({ key: store.key, label: store.label, store, found });
  }
  // a subcollection this removal does not know would be left behind, holding the player's data: refused
  const everyDoc = stores.flatMap((s) => s.found.map((f) => ({ s, f })));
  const subs = await inPool(everyDoc, LIST_AT_ONCE, async ({ f }) => (await f.ref.listCollections()).map((c) => c.id));
  everyDoc.forEach(({ s, f }, i) => {
    for (const name of subs[i]) {
      if (!s.store.subcollections.includes(name)) anomalies.push({ store: s.label, path: `${f.path}/${name}`, why: ANOMALY.SUBCOLLECTION });
    }
  });
  return { uid, stores, anomalies, window: activityWindowOf(dated), undated: dated.filter((d) => activityWindowOf([d]) === null).length };
}

/** Each store's count of documents found. */
export const countsOf = (plan) => Object.fromEntries(plan.stores.map((s) => [s.key, s.found.length]));

/**
 * Delete what `plan` found, in batches of at most `batchSize`, store by store in model.js's order. Refused (throws,
 * nothing deleted) while the plan holds an anomaly. Each document is checked again before its delete is added (its
 * owner as the plan read it from the document), and each delete carries the plan's update time as a precondition.
 * A batch that fails (a document written since the plan) throws, with every earlier batch committed: run again.
 * @returns {Promise<Object<string, number>>} each store's count of documents deleted
 */
export async function deleteFound(db, plan, { batchSize = BATCH_MAX, afterCommit = null } = {}) {
  if (!plan || !Array.isArray(plan.stores) || !Array.isArray(plan.anomalies)) throw new Error('deleteFound: not a plan');
  if (plan.anomalies.length > 0) throw new Error('deleteFound: the plan holds an anomaly; nothing is deleted');
  const deleted = Object.fromEntries(plan.stores.map((s) => [s.key, 0]));
  for (const s of plan.stores) {
    for (const chunk of chunksOf(s.found, batchSize)) {
      const batch = db.batch();
      for (const f of chunk) {
        // the day counter has no owner field: its proof is its id (the uid) and a player's day's shape, both
        const proven = s.store.owner === null
          ? f.playerDay === true && f.path === `${s.store.collection}/${plan.uid}`
          : isProvenOwned(s.store, { [s.store.owner]: f.owner }, plan.uid);
        if (!proven) {
          throw new Error(`deleteFound: ${f.path} is not proven the player's; nothing more is deleted`);
        }
        batch.delete(f.ref, { lastUpdateTime: f.updateTime });
      }
      await batch.commit();
      deleted[s.key] += chunk.length;
      if (typeof afterCommit === 'function') await afterCommit({ store: s.key, count: chunk.length });
    }
  }
  return deleted;
}
