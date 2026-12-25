// api/_utils/invitedPlayers/notice.js
//
// Beta task 2.4 (ruling R6 of 17 Dec 2026): THE NOTICE an invited player accepts once before their first form, its
// words word for word as the founder approved them, and the record of its acceptance.
//
// VERSION 2 (the founder's approval of 24 Dec 2026, 3:02 PM CT; the build prompt "the notice's new words" of the same
// day): new title, new button and five new paragraphs. The contact now sits in paragraph 3, which also promises a copy
// (scripts/export-player-data.mjs) beside the removal (scripts/remove-player-data.mjs). Nothing else changed: who is
// asked, when, where the acceptance is stored, and what refuses without it. An acceptance stored under version 1 does
// not stand for these words: noticeAcceptedBy reads it as not accepted, so that player is asked again, and accepting
// overwrites the record with version 2 and its new time. (None can exist: the contact has never been set, and no
// version is accepted while it is the placeholder.)
//
//   the words       NOTICE_TITLE, noticeParagraphsOf(), NOTICE_BUTTON: version NOTICE_VERSION. The contact is one
//                   named constant, NOTICE_CONTACT, in its own module (noticeContact.js). While it is still the
//                   placeholder the founder has not filled in, the notice MUST NOT be shown: noticeReady() is false, and
//                   accepting it is refused (403 notice_needed, nothing read or written), so no invited player can
//                   start a form until the founder gives the contact (the go of 18 Dec 2026: the first go-live step).
//                   FAIL-CLOSED by design: no acceptance can exist of words that still hold the placeholder, so filling
//                   the contact in never changes words a player has already accepted under the same version.
//   the record      playerNotices/{uid}: { userId, version, acceptedAt }. Written ONLY here, through the Admin SDK, by
//                   the route's `notice` action, with the uid from the signed-in request (never a body field); denied to
//                   every client by firestore.rules, the owner included. One document per player: a new version
//                   overwrites it when accepted, so a new version asks again.
//   the check       noticeAcceptedBy(): the record names this player and the current version. The route checks it
//                   before every invited `form` and `plan` operation, before any other read, so a player who has not
//                   accepted reaches no session, no plan and no ledger (403 notice_needed).
//
// No legal conclusion is stated, and the words promise only what the code does today (the Phase 0 report, Q8 and Q9).

import { refuse } from '../sharedResearch/session.js';
import { NOTICE_CONTACT, NOTICE_CONTACT_PLACEHOLDER } from './noticeContact.js';

export { NOTICE_CONTACT, NOTICE_CONTACT_PLACEHOLDER };

/** The notice's version. A new version (new words) asks every invited player again. */
export const NOTICE_VERSION = 2;

/** The record's collection: one document per player, written by the route alone (Admin SDK). */
export const PLAYER_NOTICES_COLLECTION = 'playerNotices';

export const NOTICE_TITLE = 'Your work here is yours';
export const NOTICE_BUTTON = 'Start';

/**
 * The notice's paragraphs, version 2, word for word as approved (24 Dec 2026), with the contact given. The contact is in
 * the third paragraph and nowhere else.
 */
export function noticeParagraphsOf(contact = NOTICE_CONTACT) {
  return Object.freeze([
    'FantasyTrades is practice. No real money is used.',
    'What you make here is yours: the thoughts you type or drop in, the research your agent does for you, and the plans you follow. We save it so you can pick it up later, on any device. From a screenshot we save the words, not the picture.',
    `Want a copy? Ask and we send you a file of it, to use wherever you like. Want it gone? Ask and we delete it, and tell you when it is done. Either way, write to ${contact}.`,
    "To do the research, what you type or drop in goes to the company that runs your agent's AI model (Anthropic), and your words go to our search service (Exa).",
    'To make the agents better, the small team that builds FantasyTrades may read the research done here. In this pilot, nothing you write or find is shown to another player.',
  ]);
}

/** May the notice be shown (and accepted)? Only once its contact is a real one, not the placeholder. Pure. */
export function noticeReady(contact = NOTICE_CONTACT) {
  return typeof contact === 'string' && contact.trim().length > 0 && contact !== NOTICE_CONTACT_PLACEHOLDER && !contact.includes('[');
}

/**
 * The notice as the Plans tab's read carries it (plans from a direction, session 2; the screens' contract v1.1, section
 * 1): its version, whether this player accepted it, whether it may be shown, and its words ONLY when it may, so the
 * contact line the founder has not filled in can never reach a screen. `notice`: readNotice's answer. Pure.
 */
export function noticeViewOf(notice, contact = NOTICE_CONTACT) {
  const ready = noticeReady(contact);
  return {
    version: notice.version, accepted: notice.accepted === true, ready,
    ...(ready ? { title: NOTICE_TITLE, paragraphs: [...noticeParagraphsOf(contact)], button: NOTICE_BUTTON } : {}),
  };
}

const noticeRefOf = (db, uid) => db.collection(PLAYER_NOTICES_COLLECTION).doc(uid);

/** Does this stored record say that `uid` accepted the CURRENT version? Pure. */
export const noticeAcceptedBy = (record, uid) => Boolean(record && record.userId === uid && record.version === NOTICE_VERSION);

/** The player's notice as the open list carries it: the current version, and whether this player accepted it. */
export async function readNotice(db, { uid }) {
  const snap = await noticeRefOf(db, uid).get();
  return { version: NOTICE_VERSION, accepted: noticeAcceptedBy(snap.exists ? snap.data() : null, uid) };
}

/** The check before every invited `form` and `plan` operation: 403 notice_needed, with the current version, until accepted. */
export async function assertNoticeAccepted(db, { uid }) {
  const notice = await readNotice(db, { uid });
  if (!notice.accepted) throw refuse(403, 'notice_needed', { notice });
  return notice;
}

/**
 * Accept the notice (`notice` action, op `accept`): the signed-in player's, never the body's. Refused while the notice is
 * not ready (403 notice_needed, nothing read or written) and for any version but the current one (400 invalid_request).
 * One transaction: the record read, then ONE tx.set when it does not already hold this version (an acceptance already
 * made is kept as it was, its first time unchanged).
 * @returns {Promise<{ notice: { version: number, accepted: true }, replay: boolean }>}
 */
export async function acceptNotice(db, { uid, version, nowIso }) {
  if (!noticeReady()) throw refuse(403, 'notice_needed', { notice: { version: NOTICE_VERSION, accepted: false } });
  if (version !== NOTICE_VERSION) throw refuse(400, 'invalid_request');
  const ref = noticeRefOf(db, uid);
  const replay = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (noticeAcceptedBy(snap.exists ? snap.data() : null, uid)) return true;
    tx.set(ref, { userId: uid, version: NOTICE_VERSION, acceptedAt: nowIso });
    return false;
  });
  return { notice: { version: NOTICE_VERSION, accepted: true }, replay };
}
