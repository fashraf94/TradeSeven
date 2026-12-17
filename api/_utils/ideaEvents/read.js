// api/_utils/ideaEvents/read.js
//
// THE EVENT RECORD'S READERS (beta task 2.2, session 1; Phase 0 Q7). Server-side only: no request returns entries to a
// player in this task (rule 6), and the census in read.test.js fails any module but this folder's tests that reaches this
// one by any chain of imports.
// The database rules deny every client read and write of ideaEvents, the owner included (session 2: firestore.rules,
// proven by test/rules/ideaEventsDenials.rules.mjs).
//
//   readIdeaEvents           one form's entries (`sessionId`, the form session's id, which is the plan's id), the
//                            caller's own, in order: by `seq`, then by entry id. INTERNAL: every field as stored, run
//                            tags, removed text and the step's work included. An entry of a kind this task does not
//                            write (a later stage's) comes back as stored — never dropped, never a throw.
//   readIdeaEventsForPlayer  the same entries as a player may read them (model.js playerViewOf): kind, by, at, summary,
//                            detail, and removed as reason codes only — never run, work or any removed text.
//
// The player's id is the caller's, handed in from the verified token; no body field reaches this module as an id. The
// query is equality-only on two fields and sorted here, so it needs no composite index (store.js readPrevious is the
// precedent). Each document is checked again after the query: an entry is the caller's only when it carries this
// schema, the caller's id and this form's id.

import { EVENT_SCHEMA_ID, IDEA_EVENTS_COLLECTION, eventOrder, playerViewOf } from './model.js';
import { isHostId } from '../researchRecords/model.js';

const hasText = (v) => typeof v === 'string' && v.length > 0;

/** Is this stored entry the caller's, on this form? */
export const isOwnedEvent = (entry, uid, sessionId) => entry !== null && typeof entry === 'object' && !Array.isArray(entry)
  && entry.schema === EVENT_SCHEMA_ID && hasText(uid) && entry.userId === uid && entry.sessionId === sessionId
  && Number.isFinite(entry.seq) && hasText(entry.entryId);

/** The caller's entries on one form, in order, every field as stored (internal). */
export async function readIdeaEvents(db, { uid, sessionId }) {
  if (!hasText(uid)) throw new TypeError('readIdeaEvents needs the signed-in player\'s id');
  if (!isHostId(sessionId)) throw new TypeError('readIdeaEvents needs a form session\'s id');
  const snap = await db.collection(IDEA_EVENTS_COLLECTION).where('userId', '==', uid).where('sessionId', '==', sessionId).get();
  return snap.docs.map((d) => d.data()).filter((e) => isOwnedEvent(e, uid, sessionId)).sort(eventOrder);
}

/** The same entries as a player may read them: no internal tag, no removed text. */
export async function readIdeaEventsForPlayer(db, { uid, sessionId }) {
  return (await readIdeaEvents(db, { uid, sessionId })).map(playerViewOf);
}
