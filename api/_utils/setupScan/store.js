// api/_utils/setupScan/store.js
//
// Beta task 5.2, session 3 — THE SETUP SCAN'S STORE: every read the nightly job makes and every write of the four
// collections (series.js). With reader.js, the only file of this folder that takes a database. Server-only: firestore.rules
// denies the four to every client. NO RULE ABOUT SETUPS IS HERE: what is written was planned by night.js.
//
// THE WRITES, each one batch, and what each refuses:
//   createRows, createCases   a document is created once. One already there is left as it is and named in `refused`: a
//                             second write is never an overwrite
//   addFillChecks             one case each, in a transaction: only while it still waits for its fill check
//   addEndings                one case each, in a transaction: only while it is open
//   finishNight               the summary and the series' last finished night, in ONE transaction, only while the series
//                             still stands where the run read it. The job calls it after every other write is held
//   noteWaiting               the summary of a night that waits, and since when. Never over a finished night's
//
// THE READS. Each query is a range on one field, or equalities only, so the automatic single-field indexes answer them and
// no composite index is needed. A query returns every family's documents and the id's last part picks this family's: a
// filter on the family beside the range would need a composite index.
//
// THE NIGHTLY PRICES (task 5.1) are read through that task's own readers, called as they are: the nights with their split
// answers, the histories, the stored facts, the list, and the latest session whose file is final. source.js stays the door
// to its pure functions; this file is the door to the ones that take a database.

import { LIST_STOCKS, SECTOR_FUNDS } from '../dailyBars/list.js';
import { FACTS_CHUNK } from '../dailyBars/constants.js';
import { readHistories as readKeptHistories, readNightAnswers } from '../dailyBars/factsRun.js';
import { latestFetchableSession } from '../dailyBars/run.js';
import { stateOf } from './case.js';
import { readSeries } from './reader.js';
import { familyOf, nightIdOf } from './series.js';
import { historyOf } from './source.js';

const ALREADY_EXISTS = 6;

/** One batch of single writes, all awaited before any failure is thrown, so nothing is still being written after it. */
async function batchOf(list, write) {
  const settled = await Promise.allSettled(list.map(write));
  const failed = settled.find((s) => s.status === 'rejected');
  if (failed) throw failed.reason;
  return { refused: list.filter((_, i) => settled[i].value === false).map((x) => x.id) };
}

/** Create a document once: false when it is already there. */
async function createOnce(ref, data) {
  try {
    await ref.create(data);
    return true;
  } catch (err) {
    if (err?.code !== ALREADY_EXISTS) throw err;
    return false;
  }
}

/** Add fields to a case once: only while it stands at `from` (case.js stateOf). False when it does not, or is not there. */
async function addOnce(db, id, from, fields) {
  const ref = db.collection('setupScanCases').doc(id);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || stateOf(snap.data()) !== from) return false;
    tx.update(ref, fields);
    return true;
  });
}

/**
 * The series' document and a night's, written together, only while the series' last finished night is still `previous` and
 * the night is not finished. False when it is not: another run got there first.
 */
async function writeNight(db, { family, night, previous, state, summary }) {
  const stateRef = db.collection('setupScanState').doc(family);
  const nightRef = db.collection('setupScanNights').doc(nightIdOf(night, family));
  return db.runTransaction(async (tx) => {
    const [stateSnap, nightSnap] = [await tx.get(stateRef), await tx.get(nightRef)];
    const lastFinished = stateSnap.exists ? stateSnap.data().lastFinished ?? null : null;
    if (lastFinished !== previous || (nightSnap.exists && nightSnap.data().status === 'finished')) return false;
    tx.set(nightRef, summary);
    tx.set(stateRef, state);
    return true;
  });
}

const byId = (snaps, family) => new Map(snaps.flatMap((s) => s.docs).filter((d) => familyOf(d.id) === family).map((d) => [d.id, d.data()]));

/** A history with only its bars from `from` on: a run keeps a whole list's in memory, and no plan reads an older bar. */
function trimmed(history, from) {
  const bars = [...history.byDate.values()].filter((b) => b.date >= from);
  return historyOf({ symbol: history.symbol, bars, splits: [...history.exact.values()], heldBefore: history.heldBefore || bars.length < history.byDate.size });
}

/**
 * The store over one database, as the job uses it (run.js takes this and never the database).
 * @param {object} db the admin Firestore
 * @param {{ stocks?: readonly string[] }} [options] the list's stocks; the rows' tests hand in a few
 */
export function storeOf(db, { stocks = LIST_STOCKS } = {}) {
  return Object.freeze({
    stocks,
    sectorFunds: SECTOR_FUNDS,
    /** The latest session whose prices file is final at `at`: `{ ok, session }`, or `{ ok: false, reason }`. */
    latestNight: (at) => latestFetchableSession(at),

    // ── reads ──
    readState: (family) => readSeries(db, family),
    /** session → its night's document with its split answers, or null. */
    readNights: (sessions) => readNightAnswers(db, sessions),
    /** symbol → its history, its bars from `from` on, for the years `sessions` span. */
    async readHistories(symbols, sessions, from) {
      const out = new Map();
      for (let i = 0; i < symbols.length; i += FACTS_CHUNK) {
        for (const [s, h] of await readKeptHistories(db, symbols.slice(i, i + FACTS_CHUNK), sessions)) out.set(s, trimmed(h, from));
      }
      return out;
    },
    /** symbol → its stored facts for `night`, only those in `names`, or null when none is stored. */
    async readFacts(night, symbols, names) {
      const fieldMask = names.map((n) => `facts.${n}`);
      const out = new Map();
      for (let i = 0; i < symbols.length; i += FACTS_CHUNK) {
        const part = symbols.slice(i, i + FACTS_CHUNK);
        const snaps = await db.getAll(...part.map((s) => db.collection('dailyRiskFacts').doc(`${night}_${s}`)), { fieldMask });
        part.forEach((s, k) => out.set(s, snaps[k].exists ? snaps[k].data().facts ?? null : null));
      }
      return out;
    },
    /** The family's rows already held for `night`, by id: none, but for a night an earlier run left half written. */
    async readHeldRows(family, night) {
      return byId([await db.collection('setupScanRows').where('session', '==', night).get()], family);
    },
    /** The family's cases found on or after `from`, and every older one still to be followed, by id. */
    async readHeldCases(family, from) {
      const cases = db.collection('setupScanCases');
      return byId(await Promise.all([
        cases.where('signalSession', '>=', from).get(),
        cases.where('followed', '==', null).get(),
        cases.where('followed', '==', true).where('ending', '==', null).get(),
      ]), family);
    },

    // ── writes: `{ refused: [ids] }`, the second writes that were refused ──
    createRows: (rows) => batchOf(rows, (r) => createOnce(db.collection('setupScanRows').doc(r.id), r)),
    createCases: (cases) => batchOf(cases, (c) => createOnce(db.collection('setupScanCases').doc(c.id), c)),
    addFillChecks: (list) => batchOf(list, ({ id, followed, notFollowedWhy, fillCheck }) => addOnce(db, id, 'awaiting_fill_check', { followed, notFollowedWhy, fillCheck })),
    addEndings: (list) => batchOf(list, ({ id, ending }) => addOnce(db, id, 'open', { ending })),
    finishNight: (args) => writeNight(db, args),
    noteWaiting: (args) => writeNight(db, args),
  });
}
