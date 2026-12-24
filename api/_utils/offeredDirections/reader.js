// api/_utils/offeredDirections/reader.js
//
// Pilot build S2 — THE ONE FUNCTION THE ROUTE CALLS, and the one file of the folder that takes a database.
//
//   offeredDirectionsFor({ db, night, now })
//     db     the Admin SDK's database
//     now    a Date: the time of the request. It names the night (the latest market day whose prices are final) and is
//            the stored night's `createdAt`. This folder reads no clock of its own.
//     night  optional: a market night to answer for in place of the one `now` names.
//   → { night, state, offered: [{ id, text, why, whyCode }], areas, missing, version }
//
// OFF (rule 6): while the switch is off it answers `off` before it looks at what it was handed. Nothing is read and
// nothing is written.
//
// WHAT IT READS AND WRITES.
//   a night already built   ONE document: offeredDirectionNights/{night} (rule 8 allows two).
//   facts not in yet        that one, the night's own document (two small fields) and the night before's stored three:
//                           the three are rotation only, and NOTHING IS STORED (ruling 6 of 22 Dec).
//   the first request after the facts are in
//                           the 21 nights' documents and split files, the 12 funds' kept prices (the nightly prices' own
//                           two readers), and one query for the stocks marked that night. Then the night's document is
//                           CREATED ONCE. Two requests at once: one creates it, the other is told it exists, reads it
//                           and answers from it, so both give the stored three and one document is left.
// Nothing about a player is asked for, read or stored (rule 7). No model is called and no request leaves the process.
// An error from the database is thrown on to the caller.

import { readHistories, readNightAnswers } from '../dailyBars/factsRun.js';
import { LISTED_BY_SECTOR, marksOf, sectorMovesOf } from './basis.js';
import { chooseOffered, rotationOnlyIds } from './chooser.js';
import { offeredDirectionsIsOn } from './mode.js';
import { MARKET_SYMBOL, MARK_FACT, MARK_FIELDS, MISSING, OFFERED_NIGHTS_COLLECTION, SECTOR_MOVE_DAYS, STATES } from './model.js';
import { answerOf, nightDocOf, offAnswer, offeredOf, storedNightOf } from './night.js';
import { COLLECTIONS, SECTOR_FUNDS, latestFetchableSession, sessionsBack } from './source.js';

/** The database's own code for "a document is already there". */
const ALREADY_EXISTS = 6;

/** The night, and the market night before it; or null when `night` is no market night the nightly prices hold. */
function nightAndBefore(night) {
  if (typeof night !== 'string') return null;
  try {
    const [found, before = null] = sessionsBack(night, 2);
    return found === night ? { night, before } : null;
  } catch {
    return null;
  }
}

const nightRef = (db, night) => db.collection(OFFERED_NIGHTS_COLLECTION).doc(night);

/** The answer from a stored night; one this code cannot read is said so, with the rotation's three and nothing guessed. */
function fromStored(night, data) {
  const stored = storedNightOf(night, data);
  if (stored) return answerOf({ night, state: STATES.chosen, offered: stored.offered, missing: stored.missing });
  const offered = rotationOnlyIds(night).map((id) => offeredOf(night, { id, whyCode: null, blanks: null })).filter(Boolean);
  return answerOf({ night, state: STATES.storedNotUnderstood, offered, missing: [MISSING.storedNight] });
}

/** The ids offered on `night`: its stored three, or the rotation's three when it stored none it can read. */
async function offeredOn(db, night) {
  const snap = await nightRef(db, night).get();
  const stored = snap.exists ? storedNightOf(night, snap.data()) : null;
  return stored ? stored.offered.map((o) => o.id) : rotationOnlyIds(night);
}

export async function offeredDirectionsFor(asked) {
  if (!offeredDirectionsIsOn()) return offAnswer();
  const { db, now, night: named = null } = asked ?? {};
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) throw new TypeError('offeredDirectionsFor: now must be a Date');
  const latest = named === null ? latestFetchableSession(now) : null;
  const at = nightAndBefore(named ?? (latest.ok ? latest.session : null));
  if (!at) return answerOf({ night: null, state: STATES.noNight, offered: [], missing: [MISSING.calendar] });
  const { night } = at;

  const ref = nightRef(db, night);
  const kept = await ref.get();
  if (kept.exists) return fromStored(night, kept.data());

  const [tonight] = await db.getAll(db.collection(COLLECTIONS.nights).doc(night), { fieldMask: ['status', 'facts.status'] });
  const held = tonight.exists ? tonight.data() : null;
  const before = at.before ? await offeredOn(db, at.before) : [];
  if (held?.status !== 'complete' || held?.facts?.status !== 'complete') {
    const chosen = chooseOffered({ night, before });
    const offered = chosen.offered.map((o) => offeredOf(night, o)).filter(Boolean);
    return answerOf({ night, state: STATES.factsNotIn, offered, missing: [held?.status !== 'complete' ? MISSING.nightNotComplete : MISSING.factsNotComputed] });
  }

  const sessions = sessionsBack(night, SECTOR_MOVE_DAYS + 1);
  const [nights, histories, marked] = await Promise.all([
    readNightAnswers(db, sessions),
    readHistories(db, [...SECTOR_FUNDS, MARKET_SYMBOL], sessions),
    db.collection(COLLECTIONS.facts).where('session', '==', night).where(`facts.${MARK_FACT}.beyond`, '==', true).select(...MARK_FIELDS).get(),
  ]);
  const sectorMoves = sectorMovesOf({ night, histories, nights });
  const marks = marksOf({ night, docs: marked.docs.map((d) => d.data()) });
  const chosen = chooseOffered({ night, sectorMoves, marks, listed: LISTED_BY_SECTOR, before });
  const doc = nightDocOf({
    night,
    createdAt: now.toISOString(),
    chosen,
    basis: { sectorMoves: sectorMoves.record, marks: marks.record, nightBefore: at.before, offeredBefore: before },
  });
  try {
    await ref.create(doc);
  } catch (err) {
    if (err?.code !== ALREADY_EXISTS) throw err;
    const first = await ref.get();
    return fromStored(night, first.exists ? first.data() : null);
  }
  return fromStored(night, doc);
}
