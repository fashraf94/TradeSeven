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
//   facts not in yet        that one, the night's own document (two small fields) and the stored night of the market
//                           night before: three documents (two on the first night the nightly prices hold). The three
//                           are rotation only, and NOTHING IS STORED (ruling 6 of 22 Dec).
//   the first request after the facts are in
//                           those, the stored night of the market night before that, the 21 nights' documents and split
//                           files, the 12 funds' kept prices (the nightly prices' own two readers), and one query for
//                           the stocks marked that night. Then the night's document is CREATED ONCE. Two requests at
//                           once: one creates it, the other is told it exists, reads it and answers from it, so both
//                           give the stored three and one document is left.
//
// THE NIGHT BEFORE. No entry offered on the market night before is offered again. A night can offer two sets: the three
// it showed before its facts came in, and the three it stored once they were in (the offers change once that day). Both
// are barred:
//   what it stored          its stored three; or, for a stored night this code cannot read, the rotation's own three,
//                           which is what its answer shows.
//   what it showed early    its rotation's three, stepped along its lane past what the night before IT stored (or
//                           showed, when that stored night cannot be read): chooser.js's shownEarlyIds, the same
//                           function the early answer itself is made by.
// TWO STORED NIGHTS TELL ALL OF IT, EXACTLY. What a night shows early steps past what the night before stored and past
// nothing else, and it never needs to step past what the night before showed early: two market nights running stand in
// different lanes of the rotation, and a slot that steps stays in its own lane (model.js, THE LANES). So no older night
// is read, and none could change the answer.
// Nothing about a player is asked for, read or stored (rule 7). No model is called and no request leaves the process.
// An error from the database is thrown on to the caller.

import { readHistories, readNightAnswers } from '../dailyBars/factsRun.js';
import { LISTED_BY_SECTOR, marksOf, sectorMovesOf } from './basis.js';
import { chooseOffered, rotationOnlyIds, shownEarlyIds } from './chooser.js';
import { offeredDirectionsIsOn } from './mode.js';
import { MARKET_SYMBOL, MARK_FACT, MARK_FIELDS, MISSING, OFFERED_NIGHTS_COLLECTION, SECTOR_MOVE_DAYS, STATES } from './model.js';
import { answerOf, nightDocOf, offAnswer, offeredOf, storedNightOf } from './night.js';
import { COLLECTIONS, SECTOR_FUNDS, latestFetchableSession, sessionsBack } from './source.js';

/** The database's own code for "a document is already there". */
const ALREADY_EXISTS = 6;

/** The night and the two market nights before it (null where the nightly prices hold none); or null when `night` is no market night they hold. */
function nightAndBefore(night) {
  if (typeof night !== 'string') return null;
  try {
    const [found, before = null, beforeThat = null] = sessionsBack(night, 3);
    return found === night ? { night, before, beforeThat } : null;
  } catch {
    return null;
  }
}

const nightRef = (db, night) => db.collection(OFFERED_NIGHTS_COLLECTION).doc(night);

/** The answer from a stored night; one this code cannot read is said so, with the rotation's three and nothing guessed. */
function fromStored(night, data) {
  const stored = storedNightOf(night, data);
  if (stored) return answerOf({ night, state: STATES.chosen, offered: stored.offered, missing: stored.missing });
  return answerOf({ night, state: STATES.storedNotUnderstood, offered: withoutLines(night, rotationOnlyIds(night)), missing: [MISSING.storedNight] });
}

/**
 * What `night`'s stored document showed: its three ids; the rotation's own three when it is one this code cannot read
 * (its answer shows those); null when it stored none.
 */
async function storedShownOn(db, night) {
  const snap = await nightRef(db, night).get();
  if (!snap.exists) return null;
  const stored = storedNightOf(night, snap.data());
  return stored ? stored.offered.map((o) => o.id) : rotationOnlyIds(night);
}

/** The rotation's entries as an answer carries them: no line. */
const withoutLines = (night, ids) => ids.map((id) => offeredOf(night, { id, whyCode: null, blanks: null })).filter(Boolean);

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
  const factsIn = held?.status === 'complete' && held?.facts?.status === 'complete';
  // THE NIGHT BEFORE (above): what it stored, and, once tonight's facts are in, what the night before IT stored
  const [storedBefore, storedBeforeThat] = await Promise.all([
    at.before === null ? null : storedShownOn(db, at.before),
    factsIn && at.beforeThat !== null ? storedShownOn(db, at.beforeThat) : null,
  ]);
  if (!factsIn) {
    const offered = withoutLines(night, shownEarlyIds(night, storedBefore ?? []));
    return answerOf({ night, state: STATES.factsNotIn, offered, missing: [held?.status !== 'complete' ? MISSING.nightNotComplete : MISSING.factsNotComputed] });
  }
  // what the night before offered: what it stored, then what it showed early, each once
  const before = at.before === null ? [] : [...new Set([...(storedBefore ?? []), ...shownEarlyIds(at.before, storedBeforeThat ?? [])])];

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
