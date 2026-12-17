// api/_utils/ideaEvents/store.js
//
// THE EVENT RECORD'S ONE WRITE (beta task 2.2, session 2; the founder's "go" and rulings of 17 Dec 2026; Phase 0 Q5 as
// accepted). Append only: an entry is created once, inside the transaction that already records the thing it records,
// and never updated or deleted. The six writers call appendEventsIn: sharedResearch/store.js openOwnWords, recordRead,
// recordStep and failStep, and ideaPlans/store.js savePlan and stopPlan. Each takes its entries through one optional
// argument, a builder the route hands in; a writer given none makes no read and no write more than on main.
//
// In a writer's transaction, every read before every write:
//   1. the writer's own reads, and its own checks;
//   2. appendEventsIn: the builder, then a read of each entry's document (ideaEvents/{entryId}, its id derived by
//      model.js eventIdOf, so a retried transaction builds the same ids);
//   3. the writer's own writes, then `write()`: one tx.create for each entry not yet written. An entry already there is
//      never written again (a retry writes once), and never overwritten.
//
// A builder that throws never blocks the player and is never silent (ruling 5): the thing is still written, without its
// entries; one line is logged with the session id, the step id, the kind and the error's message (never an entry, so
// never any removed text); and the writer adds one to the session's `eventGaps` in the same transaction, so a later
// reader knows this idea's record has a hole.
//
// The player's id is the caller's, from the verified token: an entry whose player or form is not the writer's own is
// refused like a builder's throw. The store is server-only: firestore.rules denies ideaEvents to every client, the owner
// included (test/rules/ideaEventsDenials.rules.mjs).

import { EVENT_SCHEMA_ID, IDEA_EVENTS_COLLECTION } from './model.js';

/** The session field that counts the entries this idea's writers could not build (ruling 5). */
export const EVENT_GAPS_FIELD = 'eventGaps';
/** An entry id is a SHA-256 in hex (model.js eventIdOf). */
const ENTRY_ID = /^[0-9a-f]{64}$/;
/** The longest error message a gap's log line carries. */
const MESSAGE_MAX = 200;

export const eventRefOf = (db, entryId) => db.collection(IDEA_EVENTS_COLLECTION).doc(entryId);

/** The session's gap count so far (none stored reads as 0). */
export const eventGapsOf = (session) => (Number.isSafeInteger(session?.[EVENT_GAPS_FIELD]) && session[EVENT_GAPS_FIELD] > 0 ? session[EVENT_GAPS_FIELD] : 0);
/** The session field that counts one more gap: spread into the session write the writer already makes. */
export const eventGapPatchOf = (session) => ({ [EVENT_GAPS_FIELD]: eventGapsOf(session) + 1 });

const messageOf = (err) => String(err?.message ?? err).replace(/\s+/g, ' ').slice(0, MESSAGE_MAX);
/** How deep an entry's values may nest (an entry's own deepest is four). */
const DEPTH_MAX = 12;

/** A field name the database takes: not empty, and not one it keeps for itself (`__name__`, any `__…__`). */
const isFieldName = (k) => k.length > 0 && !/^__.*__$/.test(k);

/**
 * A value the store can keep as written: null, a string, a number, a boolean, a plain object of such values under field
 * names the database takes, or an array of such values with no hole and no array directly inside it. A class instance
 * (a Date, a Map, any object whose prototype is not Object's) is not a plain object, so it is refused here. The database
 * refuses the rest: an `undefined`, a hole or an empty field name when tx.create is called, an array directly in an
 * array or a function when the transaction commits (review D3). Either way the writer's whole transaction would fail,
 * with an error it does not retry: checked here, so such an entry is a gap instead (ruling 5), and the thing it records
 * is still written. Stricter than the database (it would take a Date, for one): stricter only ever makes a gap, never
 * a failure.
 */
function isStorable(v, depth = 0) {
  if (v === null || typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number') return true;
  if (depth >= DEPTH_MAX || typeof v !== 'object') return false;
  if (Array.isArray(v)) {
    // by index, so a hole reads as the undefined it is to the database (refused below); every() would skip it (review D1)
    for (let i = 0; i < v.length; i += 1) if (Array.isArray(v[i]) || !isStorable(v[i], depth + 1)) return false;
    return true;
  }
  const proto = Object.getPrototypeOf(v);
  return (proto === Object.prototype || proto === null) && Object.entries(v).every(([k, x]) => isFieldName(k) && isStorable(x, depth + 1));
}

/** Is this one of the writer's own entries: this schema, an id as eventIdOf derives it, this player, this form? */
function isWritersEntry(e, uid, sessionId) {
  return e !== null && typeof e === 'object' && !Array.isArray(e) && e.schema === EVENT_SCHEMA_ID && typeof e.entryId === 'string'
    && ENTRY_ID.test(e.entryId) && typeof uid === 'string' && uid.length > 0 && e.userId === uid && e.sessionId === sessionId;
}

/**
 * Inside a writer's transaction, after its own reads and checks and before its first write: build its entries, then
 * read each entry's document. Resolves `{ gap, write }`:
 *   gap    true when the builder threw, or built something that is not the writer's own entries, or an entry the store
 *          cannot keep (isStorable): nothing is read or written for them, one line is logged, and the writer adds
 *          eventGapPatchOf(session) to its session write;
 *   write  called among the writer's writes: creates each entry not yet written (tx.create) and answers how many. It
 *          never updates and never deletes; an entry already written is left as it is.
 * `build()` returns the entries, in their order; `uid` is the signed-in player's id; `sessionId` the form's (the plan's)
 * id; `stepId` the step's id, or null; `kind` the writer's own kind, for the log.
 */
export async function appendEventsIn(tx, db, build, { uid, sessionId, stepId = null, kind }) {
  let entries;
  try {
    entries = build();
    if (!Array.isArray(entries) || !entries.every((e) => isWritersEntry(e, uid, sessionId))) throw new TypeError('the builder\'s answer is not this writer\'s entries');
    if (new Set(entries.map((e) => e.entryId)).size !== entries.length) throw new TypeError('the builder built one entry twice');
    if (!entries.every((e) => isStorable(e))) throw new TypeError('an entry holds a value the store cannot keep');
  } catch (err) {
    console.error(`[idea-events] an entry was not built, so this idea's record has a gap: session ${sessionId}, step ${stepId ?? 'none'}, kind ${kind}: ${messageOf(err)}`);
    return { gap: true, write: () => 0 };
  }
  const found = [];
  for (const e of entries) found.push(await tx.get(eventRefOf(db, e.entryId)));
  const absent = entries.filter((e, i) => {
    if (!found[i].exists) return true;
    console.warn(`[idea-events] an entry already written is not written again: session ${sessionId}, step ${stepId ?? 'none'}, kind ${e.kind}`);
    return false;
  });
  return {
    gap: false,
    write: () => {
      for (const e of absent) tx.create(eventRefOf(db, e.entryId), e);
      return absent.length;
    },
  };
}
