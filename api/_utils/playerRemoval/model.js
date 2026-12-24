// api/_utils/playerRemoval/model.js
//
// THE BY-HAND REMOVAL OF ONE INVITED PLAYER'S DATA (ruling R7 of 17 Dec 2026; its build prompt of 18 Dec 2026). The
// pilot's notice tells an invited player "Want it gone? Ask and we delete it, and tell you when it is done. Either way,
// write to [contact]." (its words since version 2, 24 Dec 2026; version 1 said "To have what we keep deleted, write to
// [contact]"). This module is the list of what is kept and the checks, and nothing else. It is pure: it reads
// no clock, no store, no network and no environment. firestore.js reads and deletes; shadow.js reads and deletes the
// shadow log's files; scripts/remove-player-data.mjs is the founder's door.
//
// THE STORES, in the order they are deleted (each found by the player's id; the inventory is the build record's):
//   playerNotices/{uid}                  the notice's acceptance            id = uid, owner field `userId`
//   playerSpendRefusals/{month}_{uid}    the ledger's refusal counts        a query on `uid`, every month
//   playerSpend/{uid}/ops/{opId}         the ledger's reservations          every document under the player's ledger, owner `uid`
//   playerSpend/{uid}                    the month's ledger                 id = uid, owner `uid` (deleted after its ops)
//   sharedResearchQuota/{uid}            the player's day counts            id = uid, NO owner field: see below
//   ideaWakes/{wakeId}                   why a plan is checked again         a query on `userId`
//   ideaCheckRequests/{planId}           the player's "check now" requests   a query on `userId` (both before the plans
//                                                                           they name; beta task 3.1)
//   ideaChecks/{checkId}                 each check's whole record          a query on `userId`
//   ideaUpdates/{updateId}               what the player may read of one    a query on `userId` (both before the plans
//                                                                           they name; beta task 3.2)
//   ideaPlans/{planId}                   the plans followed                 a query on `userId`
//   ideaPlanIndex/{uid}                  the plans' counter                 id = uid, owner `userId` (deleted after the plans)
//   researchWork/{researchWorkId}        the research records              a query on `userId`
//   the event record (IDEA_EVENTS_COLLECTION)                              a query on `userId`
//   sharedResearchSessions/{sessionId}   the research forms                 a query on `userId` (deleted last: the
//                                                                           sessions and the events date the shadow log)
// ideaWakeNights/{night} (beta task 3.1) is not on the list: it holds one night's counts over every player, and names no
// player, no plan and no wake, so nothing in it is a player's (its rows: planWakes/run.test.js). While a night is
// unfinished it can also hold the earnings dates read for its stocks, whoever follows them.
// Every query is one equality clause on the owner field and nothing else (no order, no range), which the automatic
// single-field index answers; firestore.indexes.json exempts none of these fields.
//
// ONLY THAT PLAYER. A document is the player's only when its own owner field holds the uid, read from the document
// itself. A document found by its id (the uid) whose owner field holds anything else is not the player's: it is never
// deleted, and the whole removal is refused until someone looks at it. The one store with no owner field is the day
// counter `sharedResearchQuota/{uid}` (session.js playerDayOf: etDate and three counts). It is taken as the player's
// only when it has a player's day's shape (`investigationsOpened`, and neither of the app-wide counter's `steps` and
// `framings`), and the uid can never be the app-wide counter's id (GLOBAL_QUOTA_ID), which the uid check refuses.
//
// PILOT DATA ONLY. A session that is not a research form, or a research record whose origin is not the shared research,
// is the mark of a history outside the pilot (the founder's account and the test account have both). The removal is
// then refused whole: nothing is deleted, and no flag overrides it. This is also what keeps the thesis census's PF-2
// true (api/_utils/sharedResearch/thesisRecord.census.test.js): a saved thesis is only ever written from a builder
// session (store.js adoptThesis) and a ledger save only from a ledger session (adoptIdea), so an account whose every
// session is a form has no saved thesis that could point at a record this removal deletes.
//
// No value of a player's document leaves this module's callers: the plan keeps paths, owner checks and times.

import { SESSIONS_COLLECTION, QUOTA_COLLECTION, GLOBAL_QUOTA_ID } from '../sharedResearch/session.js';
import { RESEARCH_WORK_COLLECTION } from '../researchRecords/model.js';
import { IDEA_PLANS_COLLECTION, IDEA_PLAN_INDEX_COLLECTION } from '../ideaPlans/model.js';
import { IDEA_EVENTS_COLLECTION } from '../ideaEvents/model.js';
import { IDEA_WAKES_COLLECTION, IDEA_CHECK_REQUESTS_COLLECTION } from '../planWakes/model.js';
import { IDEA_CHECKS_COLLECTION, IDEA_UPDATES_COLLECTION } from '../planChecks/model.js';
import { PLAYER_NOTICES_COLLECTION } from '../invitedPlayers/notice.js';
import { PLAYER_SPEND_COLLECTION, PLAYER_SPEND_OPS_COLLECTION } from '../playerSpend/ledger.js';
import { PLAYER_SPEND_REFUSALS_COLLECTION } from '../playerSpend/refusals.js';
import { FORM_SHAPE } from '../../../src/constants/sharedResearch.js';

/**
 * An account id's shape, as the invited list accepts one (api/_utils/invitedPlayers/list.js UID_SHAPE: letters,
 * digits, '_' and '-', 1 to 128 of them). Not imported: no module but the gate imports the list (list.test.js).
 */
export const ACCOUNT_ID_SHAPE = /^[A-Za-z0-9_-]{1,128}$/;
/** An id the server SDK refuses to read (`__x__`); never an account's. */
const RESERVED_ID = /^__.*__$/;
/** The research records' origin of the shared research (store.js mintRecord writes it; RESEARCH_ORIGINS holds it). */
export const PILOT_ORIGIN = 'shared_research';
/** How many deletes one batch commits. */
export const BATCH_MAX = 200;

/** How a store's documents are found. */
export const FIND = Object.freeze({ BY_OWNER: 'by_owner', BY_ID: 'by_id', UNDER_LEDGER: 'under_ledger' });

/** Why a plan refuses: codes only, never a value. */
export const ANOMALY = Object.freeze({
  OWNER: 'owner_not_this_player',        // a document found by the player's id whose owner field holds someone else
  NOT_A_DAY: 'not_a_player_day',         // the day counter does not have a player's day's shape
  NOT_A_FORM: 'session_not_a_form',      // a session that is not a research form: a history outside the pilot
  NOT_PILOT: 'record_not_shared_research', // a research record of another origin: a history outside the pilot
  SUBCOLLECTION: 'unexpected_subcollection', // a document holds a subcollection this removal does not know
});

/**
 * The stores, in the order they are deleted. `owner` is the field that holds the player's id (null: the day counter,
 * checked by shape). `fields` are the only fields read (owner, pilot and date fields: no text a player wrote).
 * `subcollections` are the subcollections a document may hold; any other is an anomaly.
 */
export const STORES = Object.freeze([
  { key: 'notice', label: PLAYER_NOTICES_COLLECTION, collection: PLAYER_NOTICES_COLLECTION, find: FIND.BY_ID, owner: 'userId', fields: ['userId'], subcollections: [] },
  { key: 'refusals', label: PLAYER_SPEND_REFUSALS_COLLECTION, collection: PLAYER_SPEND_REFUSALS_COLLECTION, find: FIND.BY_OWNER, owner: 'uid', fields: ['uid'], subcollections: [] },
  { key: 'ops', label: `${PLAYER_SPEND_COLLECTION}/{uid}/${PLAYER_SPEND_OPS_COLLECTION}`, collection: PLAYER_SPEND_OPS_COLLECTION, find: FIND.UNDER_LEDGER, owner: 'uid', fields: ['uid'], subcollections: [] },
  { key: 'ledger', label: PLAYER_SPEND_COLLECTION, collection: PLAYER_SPEND_COLLECTION, find: FIND.BY_ID, owner: 'uid', fields: ['uid'], subcollections: [PLAYER_SPEND_OPS_COLLECTION] },
  { key: 'quota', label: QUOTA_COLLECTION, collection: QUOTA_COLLECTION, find: FIND.BY_ID, owner: null, fields: ['etDate', 'investigationsOpened', 'steps', 'framings'], subcollections: [] },
  { key: 'wakes', label: IDEA_WAKES_COLLECTION, collection: IDEA_WAKES_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
  { key: 'checkRequests', label: IDEA_CHECK_REQUESTS_COLLECTION, collection: IDEA_CHECK_REQUESTS_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
  { key: 'checks', label: IDEA_CHECKS_COLLECTION, collection: IDEA_CHECKS_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
  { key: 'updates', label: IDEA_UPDATES_COLLECTION, collection: IDEA_UPDATES_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
  { key: 'plans', label: IDEA_PLANS_COLLECTION, collection: IDEA_PLANS_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId'], subcollections: [] },
  { key: 'planIndex', label: IDEA_PLAN_INDEX_COLLECTION, collection: IDEA_PLAN_INDEX_COLLECTION, find: FIND.BY_ID, owner: 'userId', fields: ['userId'], subcollections: [] },
  { key: 'records', label: RESEARCH_WORK_COLLECTION, collection: RESEARCH_WORK_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId', 'origin'], subcollections: [] },
  { key: 'events', label: IDEA_EVENTS_COLLECTION, collection: IDEA_EVENTS_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId', 'at'], subcollections: [] },
  { key: 'sessions', label: SESSIONS_COLLECTION, collection: SESSIONS_COLLECTION, find: FIND.BY_OWNER, owner: 'userId', fields: ['userId', 'shape', 'createdAt', 'updatedAt'], subcollections: [] },
].map((s) => Object.freeze({ ...s, fields: Object.freeze([...s.fields]), subcollections: Object.freeze([...s.subcollections]) })));

/** The ledger's path, for the ops found under it. */
export const LEDGER_COLLECTION = PLAYER_SPEND_COLLECTION;

/**
 * Why a uid pair cannot be used, or null. Checked before anything is read: a missing, mismatched, misshapen or reserved
 * uid reads nothing. `--uid` and `--confirm-uid` must be the same string exactly (no trimming).
 */
export function uidProblemOf(uid, confirmUid) {
  if (typeof uid !== 'string' || uid.length === 0 || typeof confirmUid !== 'string' || confirmUid.length === 0) return 'uid_missing';
  if (uid !== confirmUid) return 'uid_mismatch';
  if (!ACCOUNT_ID_SHAPE.test(uid)) return 'uid_shape';
  if (uid === GLOBAL_QUOTA_ID || RESERVED_ID.test(uid)) return 'uid_reserved';
  return null;
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** Has the day counter a player's day's shape (and not the app-wide counter's)? */
export function isPlayerDay(data) {
  return isPlainObject(data) && typeof data.etDate === 'string' && has(data, 'investigationsOpened') && !has(data, 'steps') && !has(data, 'framings');
}

/**
 * Is this document proven the player's, from its own fields? The owner field equals the uid (by type and value); the
 * day counter, by its shape alone (it has no owner field; its id is the uid, which the caller found it by).
 */
export function isProvenOwned(store, data, uid) {
  if (typeof uid !== 'string' || uid.length === 0) return false;
  if (store.owner === null) return isPlayerDay(data);
  return isPlainObject(data) && data[store.owner] === uid;
}

/**
 * The plan's reading of one document found for `uid`: proven the player's or not, and (for a player's document) the
 * pilot anomaly, if any. Codes only.
 * @returns {{ owned: boolean, anomaly: string|null }}
 */
export function readingOf(store, data, uid) {
  if (!isProvenOwned(store, data, uid)) return { owned: false, anomaly: store.owner === null ? ANOMALY.NOT_A_DAY : ANOMALY.OWNER };
  if (store.key === 'sessions' && data.shape !== FORM_SHAPE) return { owned: true, anomaly: ANOMALY.NOT_A_FORM };
  if (store.key === 'records' && data.origin !== PILOT_ORIGIN) return { owned: true, anomaly: ANOMALY.NOT_PILOT };
  return { owned: true, anomaly: null };
}

const isInstantText = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));

/**
 * The player's first and last activity, from the dates the sessions and the events carry (createdAt and updatedAt; at).
 * Null when there is none.
 * @param {Array<object>} dated  the dated fields of the player's sessions and events, as read
 * @returns {{ first: string, last: string } | null}
 */
export function activityWindowOf(dated) {
  let first = null;
  let last = null;
  for (const d of Array.isArray(dated) ? dated : []) {
    for (const v of [d?.createdAt, d?.updatedAt, d?.at]) {
      if (!isInstantText(v)) continue;
      const ms = Date.parse(v);
      if (first === null || ms < first) first = ms;
      if (last === null || ms > last) last = ms;
    }
  }
  return first === null ? null : { first: new Date(first).toISOString(), last: new Date(last).toISOString() };
}

/** Run `fn` over `items`, at most `n` at once, keeping their order in the answer. */
export async function inPool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}

/** Split a list into chunks of at most `size`. */
export function chunksOf(list, size = BATCH_MAX) {
  if (!Number.isSafeInteger(size) || size < 1) throw new Error('chunksOf: size must be a whole number of 1 or more');
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** The longest failure line the command prints. */
export const ERROR_LINE_MAX = 200;
/** Error classes the failure line may name; any other name prints as `Error` (a name is never trusted as text). */
const ERROR_CLASSES = Object.freeze(['Error', 'TypeError', 'RangeError', 'SyntaxError', 'ReferenceError', 'ApiError', 'GoogleError', 'FirebaseError', 'FirebaseAppError']);

/**
 * The command's failure line for any thrown value (review P-1): its class from a fixed list, and its message with key
 * blocks, addresses, paths and id-like tokens taken out, bounded to ERROR_LINE_MAX. An SDK's message carries the
 * server's own text (a storage 403 can name the calling service account), so it is never printed as it came. The film
 * room census's failure line's patterns (scripts/census-film-room-b1.mjs censusErrorLine), kept here because that
 * module's imports reach a database client, and one more: a Windows path (a '\' in a token) is a path too, since a
 * local file's error names the checkout's folder, and with it the machine's account name (refuter K).
 */
export function errorLineOf(err) {
  const errorLike = typeof err === 'function' || (err !== null && typeof err === 'object');
  let name = 'Error';
  try { if (errorLike && ERROR_CLASSES.includes(err.name)) name = err.name; } catch { name = 'Error'; }
  let text = '';
  try { text = String(errorLike ? err.message ?? '' : err ?? ''); } catch { text = ''; }
  text = text
    .replace(/-----BEGIN[\s\S]*?(?:-----END[^-]*-----|$)/g, '[key]')
    .replace(/[^\s@]+@[^\s@]+/g, '[address]')
    .replace(/\S*[/\\]\S*/g, '[path]')
    .replace(/[A-Za-z0-9_-]{8,}/g, (t) => ((/[0-9]/.test(t) && /[A-Za-z]/.test(t)) || (t.length >= 12 && /[a-z]/.test(t) && /[A-Z]/.test(t)) || /^[0-9]{9,}$/.test(t) ? '[id]' : t))
    .replace(/\s+/g, ' ')
    .trim();
  const line = text ? `${name}: ${text}` : name;
  return line.length > ERROR_LINE_MAX ? `${line.slice(0, ERROR_LINE_MAX - 3)}...` : line;
}
