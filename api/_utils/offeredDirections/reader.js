// api/_utils/offeredDirections/reader.js
//
// Pilot build S2 — THE ONE FUNCTION THE ROUTE CALLS, and the one file of the folder that takes a database.
//
//   offeredDirectionsFor({ db, night, now })
//     db     the Admin SDK's database
//     now    a Date: the time of the request. It names the night (the latest market day whose prices are final) and is
//            the stored night's `createdAt`. This folder reads no clock of its own.
//     night  optional: a market night to READ in place of the one `now` names. The route leaves it out.
//   → { night, state, offered: [{ id, text, why, whyCode }], areas, missing, version }
//
// OFF (rule 6): while the switch is off it answers `off` before it looks at what it was handed. Nothing is read and
// nothing is written.
//
// ONLY THE NIGHT `now` NAMES IS EVER CHOSEN AND STORED. A night named that has passed is read: its stored three, or,
// with nothing stored, what it showed (`not_chosen`), and nothing is chosen for it now. A night named whose prices are
// not final yet at `now` is no night. So a stored night is always made while it is the night being shown, before the
// market night after it shows anything: what that next night steps past and bars does not change under it later. (One
// request can still be finishing a night's choice in the moments after the next night became the one shown, and a caller
// that passed an old `now` would choose an old night: `now` is the real time of the request. Both are in the build
// record's known limits.)
//
// WHAT IT READS AND WRITES.
//   a night already built   ONE document: offeredDirectionNights/{night} (rule 8 allows two). When that document is one
//                           this code cannot read, the stored night of the market night before as well: two.
//   a night named, passed, with nothing stored
//                           those two. Nothing is stored.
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
// it showed while nothing was chosen for it, and the three it stored once its facts were in (the offers change once that
// day). Both are barred:
//   what it stored          its stored three; or, for a stored night this code cannot read, each catalogue id that
//                           document still holds (night.js's storedIdsOf): what it showed while it could be read.
//   what it showed early    its rotation's three, stepped along its lane past what the night before IT stored:
//                           chooser.js's shownEarlyIds, the same function every answer with nothing chosen is made by
//                           (facts not in, a stored night not understood, a night that passed unchosen).
// TWO STORED NIGHTS TELL ALL OF IT, EXACTLY. What a night shows early steps past what the night before stored and past
// nothing else, and it never needs to step past what the night before showed early: two market nights running stand in
// different lanes of the rotation, and a slot that steps stays in its own lane (model.js, THE LANES). So no older night
// is read, and none could change the answer.
// Nothing about a player is asked for, read or stored (rule 7). No model is called and no request leaves the process.
// An error from the database is thrown on to the caller.

import { readHistories, readNightAnswers } from '../dailyBars/factsRun.js';
import { LISTED_BY_SECTOR, marksOf, sectorMovesOf } from './basis.js';
import { chooseOffered, shownEarlyIds } from './chooser.js';
import { offeredDirectionsIsOn } from './mode.js';
import { MARKET_SYMBOL, MARK_FACT, MARK_FIELDS, MISSING, OFFERED_NIGHTS_COLLECTION, SECTOR_MOVE_DAYS, STATES } from './model.js';
import { answerOf, nightDocOf, offAnswer, offeredOf, storedIdsOf, storedNightOf } from './night.js';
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

/** What a night shows while nothing is chosen for it: its rotation's three, stepped past what the night before stored, with no line. */
const shownUnchosen = (night, storedBefore) => shownEarlyIds(night, storedBefore ?? []).map((id) => offeredOf(night, { id, whyCode: null, blanks: null })).filter(Boolean);

/** The answer from a stored night this code can read whole; null for one it cannot. */
function chosenFrom(night, data) {
  const stored = storedNightOf(night, data);
  return stored ? answerOf({ night, state: STATES.chosen, offered: stored.offered, missing: stored.missing }) : null;
}

/** A stored night this code cannot read is said so, and shows what the night shows with nothing chosen: nothing is guessed from it. */
const notUnderstood = (night, storedBefore) => answerOf({ night, state: STATES.storedNotUnderstood, offered: shownUnchosen(night, storedBefore), missing: [MISSING.storedNight] });

/** The catalogue ids `night`'s stored document holds; null when it stored none, or when there is no such night. */
async function storedShownOn(db, night) {
  if (night === null) return null;
  const snap = await nightRef(db, night).get();
  return snap.exists ? storedIdsOf(night, snap.data()) : null;
}

export async function offeredDirectionsFor(asked) {
  if (!offeredDirectionsIsOn()) return offAnswer();
  const { db, now, night: named = null } = asked ?? {};
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) throw new TypeError('offeredDirectionsFor: now must be a Date');
  const latest = latestFetchableSession(now);
  const latestNight = latest.ok ? latest.session : null;
  const at = nightAndBefore(named ?? latestNight);
  if (!at || latestNight === null) return answerOf({ night: null, state: STATES.noNight, offered: [], missing: [MISSING.calendar] });
  const { night } = at;
  // a night named whose prices are not final yet at `now`: no night, and the database is not asked
  if (night > latestNight) return answerOf({ night: null, state: STATES.noNight, offered: [], missing: [MISSING.nightNotReached] });

  const ref = nightRef(db, night);
  const kept = await ref.get();
  if (kept.exists) return chosenFrom(night, kept.data()) ?? notUnderstood(night, await storedShownOn(db, at.before));
  // a night named that has passed with nothing stored: what it showed, and NOTHING IS CHOSEN FOR IT NOW (above)
  if (night < latestNight) return answerOf({ night, state: STATES.notChosen, offered: shownUnchosen(night, await storedShownOn(db, at.before)), missing: [MISSING.nightPassed] });

  const [tonight] = await db.getAll(db.collection(COLLECTIONS.nights).doc(night), { fieldMask: ['status', 'facts.status'] });
  const held = tonight.exists ? tonight.data() : null;
  const factsIn = held?.status === 'complete' && held?.facts?.status === 'complete';
  // THE NIGHT BEFORE (above): what it stored, and, once tonight's facts are in, what the night before IT stored
  const [storedBefore, storedBeforeThat] = await Promise.all([storedShownOn(db, at.before), factsIn ? storedShownOn(db, at.beforeThat) : null]);
  if (!factsIn) {
    return answerOf({ night, state: STATES.factsNotIn, offered: shownUnchosen(night, storedBefore), missing: [held?.status !== 'complete' ? MISSING.nightNotComplete : MISSING.factsNotComputed] });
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
    return (first.exists ? chosenFrom(night, first.data()) : null) ?? notUnderstood(night, storedBefore);
  }
  return chosenFrom(night, doc) ?? notUnderstood(night, storedBefore);
}
