// src/components/PracticeField/ideaBookStore.js
//
// Practice Field build B7 — THE BOOK'S LAST GOOD VIEW, KEPT ON THE DEVICE (rulings B7-1 and B7-2, approved by the founder on
// 29 Nov 2026; they amend B3-7, where the view lived in memory only). The reader (useIdeaBook.js) keeps its last good answer
// here and starts from it on the next page load, so a book owner's Command Center draws the book at its first paint instead
// of today's layout and then a jump. It reads at once behind it, as before. Every figure in the view is already stamped
// "Marks as of the close, …", so an older view says what it is.
//
// ONE RECORD AT MOST, under one fixed key (IDEA_BOOK_STORE_KEY) in localStorage, never one per player. It is exactly
//   { uid, version, savedAt, view }
// the signed-in uid that asked, the view's version, when it was saved (milliseconds, the device's clock) and the view the
// route answered. Nothing else: no token, no credential, no other player's data.
//
// WHO REMOVES IT (B7-2), through clearStoredIdeaBook:
//   - the reader: the route answers { book: null } or 404; the identity resolves to nobody; a stored record it may not draw
//     (another uid's, another version's, not JSON, not the record's shape, saved more than 7 days ago or in the future);
//     the route refusing the view as another version;
//   - the app's sign-out path (firebase/authService.js signOut), whatever the screen's switch says;
//   - the identity source (services/authIdentity.js), on every identity change, through keepStoredIdeaBookOnlyFor: it
//     goes when the identity becomes nobody (a sign-out in another tab, or a session that ended on its own, reaches this
//     tab only there) or another player (review A2: one player to another with no sign-out between, as Firebase can answer).
// Every removal also moves a counter (the generation): a read that began before a removal never writes after it, so a read
// still out at sign-out cannot put the book back.
//
// IT IMPORTS NOTHING: the sign-out path and the identity source import it, and neither may reach React or the reader
// through it. Every function here swallows storage errors: storage that is missing, full, blocked or throwing (even on
// the `localStorage` property itself) leaves the reader as it was before B7, memory only.

/** The one key. A record of another version sits under the same key, so there is never more than one. */
export const IDEA_BOOK_STORE_KEY = 'practiceField.ideaBook.lastGoodView';
/** B7-2: a record saved more than this long ago is removed, not drawn. */
export const IDEA_BOOK_STORE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** The record's keys, in order. */
export const IDEA_BOOK_STORE_FIELDS = Object.freeze(['uid', 'version', 'savedAt', 'view']);

let generation = 0;

/** The device's storage, or null: missing, or a getter that throws (some privacy modes do). */
function storage() {
  try {
    const s = globalThis.localStorage;
    return s && typeof s.getItem === 'function' ? s : null;
  } catch {
    return null;
  }
}

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Moves with every removal: a write handed an older value is refused. */
export function storedIdeaBookGeneration() {
  return generation;
}

/** Remove the stored view. Never throws. */
export function clearStoredIdeaBook() {
  generation += 1;
  try {
    storage()?.removeItem(IDEA_BOOK_STORE_KEY);
  } catch {
    // Storage that throws keeps nothing this module could remove.
  }
}

/**
 * The identity source's one call, on every identity change (review A2): the record is kept only for `uid`, the player now
 * signed in. Nobody signed in, another player's record, or a record that cannot be read: removed. The owner's own sign-in
 * keeps it (the first paint reads it next). Reads nothing else and never throws.
 * @param {string|null} uid
 */
export function keepStoredIdeaBookOnlyFor(uid) {
  if (typeof uid !== 'string' || uid.length === 0) {
    clearStoredIdeaBook();
    return;
  }
  let text = null;
  try {
    text = storage()?.getItem(IDEA_BOOK_STORE_KEY) ?? null;
  } catch {
    return;
  }
  if (text === null) return;
  let rec = null;
  try {
    rec = JSON.parse(text);
  } catch {
    clearStoredIdeaBook();
    return;
  }
  if (!isPlain(rec) || rec.uid !== uid) clearStoredIdeaBook();
}

/** Is this record one the reader may draw for this uid and version, now? */
function drawable(rec, uid, version, now) {
  if (!isPlain(rec)) return false;
  const keys = Object.keys(rec);
  if (keys.length !== IDEA_BOOK_STORE_FIELDS.length || !IDEA_BOOK_STORE_FIELDS.every((k) => Object.hasOwn(rec, k))) return false;
  if (typeof uid !== 'string' || uid.length === 0 || rec.uid !== uid) return false;
  if (!Number.isInteger(version) || rec.version !== version) return false;
  if (typeof rec.savedAt !== 'number' || !Number.isFinite(rec.savedAt) || !Number.isFinite(now)) return false;
  const age = now - rec.savedAt;
  if (age < 0 || age > IDEA_BOOK_STORE_MAX_AGE_MS) return false;
  const view = rec.view;
  return isPlain(view) && view.version === version && isPlain(view.line) && Array.isArray(view.groups);
}

/**
 * What is stored, for this uid and version: `view`, the stored view when the reader may draw it, else null; `drop`, true
 * when a record is there that must be removed (B7-2). Reads only; removes nothing.
 * @param {{ uid: string|null, version: number, now: number }} p
 * @returns {{ view: object|null, drop: boolean }}
 */
export function readStoredIdeaBook({ uid, version, now }) {
  let text = null;
  try {
    text = storage()?.getItem(IDEA_BOOK_STORE_KEY) ?? null;
  } catch {
    return { view: null, drop: false };
  }
  if (text === null) return { view: null, drop: false };
  let rec = null;
  try {
    rec = JSON.parse(text);
  } catch {
    return { view: null, drop: true };
  }
  return drawable(rec, uid, version, now) ? { view: rec.view, drop: false } : { view: null, drop: true };
}

/**
 * Keep a view the route answered, for the uid that asked: the one record, replacing any other. Refused when a removal came
 * after the read began (`since`, the generation the read began at). A write that fails removes what was there. Never throws.
 * @param {{ uid: string, version: number, view: object, since: number, now: number }} p
 * @returns {boolean} whether the record was written
 */
export function storeIdeaBook({ uid, version, view, since, now }) {
  if (since !== generation) return false;
  if (typeof uid !== 'string' || uid.length === 0 || !Number.isInteger(version) || !isPlain(view) || !Number.isFinite(now)) return false;
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(IDEA_BOOK_STORE_KEY, JSON.stringify({ uid, version, savedAt: now, view }));
    return true;
  } catch {
    clearStoredIdeaBook();
    return false;
  }
}
