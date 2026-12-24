// api/_utils/playerExport/model.js
//
// THE COPY OF ONE INVITED PLAYER'S WORK, BY HAND (the notice's third paragraph since version 2, 24 Dec 2026: "Want a
// copy? Ask and we send you a file of it, to use wherever you like"; the build prompt "the founder's command that copies
// one player's work to a file" of the same day). The removal's twin (playerRemoval/): it walks the removal's own list
// of stores, it only reads, and nothing in the app calls it. This module is what goes in the file, store by store and
// field by field, and the file itself. It is pure: no clock, no store, no network, no environment. firestore.js reads;
// scripts/export-player-data.mjs is the founder's door.
//
// WHAT GOES IN: what the player typed or dropped in, the research done for them (questions, findings with their sources
// and dates, the forms), the plans they follow or followed, and what each check on a followed plan had to tell them, each
// with its time. WHAT STAYS OUT: any other player's data or id, keys and secrets, our cost and model-call records, the
// shadow log (this copy never opens it), our rules' versions, and fields that mean nothing to a player.
//
// THE STORES, in the removal's order (playerRemoval/model.js STORES; model.test.js holds the two lists equal, so a store
// added later cannot be deletable and not copyable). "whole" is read with every field; the rest is read with the
// removal's own field mask (the owner fields only), counted, and never copied.
//   notice         IN   the version accepted and when. Out: the player's id.
//   refusals       OUT  our count of the times a spend limit refused a step: a cost record.
//   ops            OUT  the spend ledger's reservations: a cost record.
//   ledger         OUT  the month's spend ledger: a cost record.
//   quota          OUT  one day's usage counts, reset each day: a counter of ours, nothing the player made.
//   wakes          OUT  why a plan is checked again: our scheduling (planWakes/model.js: "a wake is internal").
//   checkRequests  IN   the player's own "check now" requests: the plan, each request's time, its session and how it
//                       ended. Out: the player's id, the request and wake ids, the rule version, the schema.
//   checks         OUT  a check's whole record: its inputs, its model calls and their cost ("never read by a player's
//                       route", planChecks/store.js). What a player may read of a check is its update, below.
//   updates        IN   what a check had to tell the player (planChecks/store.js: "what a player may read of a check"):
//                       the plan, the stock, the night, the time, the result, the health before and after, the line,
//                       the items it names (title, link, publication, date, quote; a report's dates and its two
//                       earnings figures; a move's day and the three moves), the moves side by side, whether a fact was
//                       added, whether the plan ended, the next check's date. Out: the player's id, the update's and
//                       the check's ids, each item's id, what woke the check and who wrote the line (our codes), the
//                       price test's state, the words' version, the schema.
//   plans          IN   the plan as an invited player reads it: playerView.js PLAYER_ANSWER.plan, the app's own list.
//                       Out: everything that list leaves out (the player's id, the schema, the source ids, the words'
//                       version, the last check's id, the counts of strained and calm checks, the reserved fields).
//   planIndex      OUT  the count of plans followed: a counter of ours; each plan says its own status.
//   records        IN   the research record as an invited player reads it: the route's own projection
//                       (sharedResearch/companies.js projectionOf) cut to PLAYER_ANSWER.record, less `age` (days since
//                       the summary, counted from the moment of a read: it would be stale in a file). Out: every id,
//                       the findings that a later finding replaced, our telemetry and cost.
//   events         IN   the dated history as a player may read it: the event record's own player view
//                       (ideaEvents/model.js playerViewOf): kind, by, at, summary, detail, and what a check took out as
//                       reason codes. Out: the run (model, tokens, cost), the work (queries, links), any removed text,
//                       every id of the entry, its order number. A kind this build does not know keeps no detail here.
//   sessions       IN   the research form and its session as an invited player reads them: the route's own views
//                       (session.js sessionViewOf, form.js formViewOf) cut to PLAYER_ANSWER.session and
//                       PLAYER_ANSWER.form. Out: the player's id, the request and item keys, the exchange ids, the
//                       research record's id, the model's own line on the route, costs and call counts.
// The three ids the app's lists name stay in, as the lists have them: a form's `sessionId`, a plan's `planId` (the same
// id: a plan is made from one form) and a step's `stepId`. They let a reader match a plan to its form.
//
// ONLY THAT PLAYER. firestore.js proves each document the player's from the document's own owner field before it is
// handed here (the removal's own check, playerRemoval/model.js readingOf), and refuses the whole copy otherwise.
//
// ONE SOURCE FOR WHAT A PLAYER MAY READ. Where the app already has a list of the fields an invited player may read
// (invitedPlayers/playerView.js), this module uses it, through the same views the route sends: a field added to a form
// or a plan reaches a copy only once it is named there. Two stores have no such list yet (the updates and the requests:
// no route answers a player with either), so their lists are here, named field by field.

import { STORES, ANOMALY, uidProblemOf, errorLineOf } from '../playerRemoval/model.js';
import { PLAYER_ANSWER, pick } from '../invitedPlayers/playerView.js';
import { sessionViewOf } from '../sharedResearch/session.js';
import { formViewOf } from '../sharedResearch/form.js';
import { projectionOf } from '../sharedResearch/companies.js';
import { playerViewOf as eventViewOf, EVENT_DETAIL_SHAPES, RESERVED_EVENT_KINDS } from '../ideaEvents/model.js';

// the removal's own list, id check, refusal codes and failure line, handed on: the command and the tests reach them
// through here, so the removal's folder has one door for the copy (playerRemoval/importers.census.test.js names it)
export { STORES as REMOVAL_STORES, ANOMALY, uidProblemOf, errorLineOf };

export const COPY_KIND = 'fantasytrades.playerCopy';
export const COPY_VERSION = 1;

/** A leaf of a list: kept when it is a string, a number, a boolean or null (playerView.js pick reads `true` so). */
const P = true;
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isLeaf = (v) => v === null || typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v));

/** `value` cut to `shape` (playerView.js pick); null when what comes back is not a record. */
function cut(value, shape) {
  const out = pick(value, shape);
  return isRecord(out) ? out : null;
}

/** The notice's acceptance: which words, and when. */
const NOTICE = Object.freeze({ version: P, acceptedAt: P });

/** One side of the three moves (planChecks/free.js pairOf): the symbol, the two closes and the move between them. */
const SIDE = Object.freeze({ symbol: P, fromClose: P, toClose: P, move: P });
/** A check's update (planChecks/check.js builds it): what it had to tell the player. */
const UPDATE = Object.freeze({
  planId: P, symbol: P, night: P, at: P, result: P,
  health: { before: P, after: P },
  line: { text: P },
  items: [{
    kind: P, title: P, url: P, source: P, publication: P, publishedDate: P, quote: P,
    symbol: P, date: P, period: P, epsActual: P, epsEstimate: P,
    day: P, move: P, fundSymbol: P, fundMove: P, marketSymbol: P, marketMove: P,
  }],
  moves: { from: P, to: P, stock: SIDE, fund: SIDE, market: SIDE },
  knownAdded: P, planEnded: P, nextCheckDate: P,
});

/** A plan's "check now" requests (planWakes/requests.js): the one still open, and the recent ones. */
const REQUESTS = Object.freeze({
  planId: P,
  open: { at: P, session: P },
  recent: [{ at: P, session: P, outcome: P, night: P }],
});

/** The research record's list, less `age`: days counted from the moment of a read, stale in a file. */
const RECORD = Object.freeze(Object.fromEntries(Object.entries(PLAYER_ANSWER.record).filter(([k]) => k !== 'age')));

/**
 * An entry of the history as a player may read it (the event record's own view), with nothing in it but plain values.
 * A kind this build does not know keeps no detail: the event record hands such a detail back as stored, which is right
 * for a later stage's route and wrong for a file that leaves the building.
 */
function historyEntryOf(entry) {
  if (!isRecord(entry)) return null;
  // the view is built from named fields: kind, by, at and summary are text or null, `removed` is reason codes or null
  const view = eventViewOf(entry);
  if (view.kind === null) return null;
  const known = Object.hasOwn(EVENT_DETAIL_SHAPES, view.kind) || Object.hasOwn(RESERVED_EVENT_KINDS, view.kind);
  const plain = (v) => isLeaf(v) || (Array.isArray(v) && v.every(isLeaf));
  const detail = known && isRecord(view.detail) ? Object.fromEntries(Object.entries(view.detail).filter(([, v]) => plain(v))) : null;
  return { kind: view.kind, by: view.by, at: view.at, summary: view.summary, detail, removed: view.removed };
}

const text = (v) => (typeof v === 'string' ? v : '');
const number = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/**
 * What the copy does with each of the removal's stores, in the removal's order. `part`: the file's part its documents
 * go to, or null for a store that stays out whole (read with the removal's field mask, counted, never copied). `one`:
 * the part is one document, not a list. `shape`: the stored document as it goes in the file (null: it could not be
 * read as one, and the whole copy is refused). `order`: what the part is sorted by, oldest first. `why`: one line for
 * the command's table.
 */
export const COPY_STORES = Object.freeze([
  { key: 'notice', part: 'notice', one: true, why: 'the version accepted and when', shape: (d) => cut(d, NOTICE), order: (d) => [text(d?.acceptedAt)] },
  { key: 'refusals', part: null, why: 'our count of refused spend: a cost record' },
  { key: 'ops', part: null, why: 'the spend ledger\'s reservations: a cost record' },
  { key: 'ledger', part: null, why: 'the month\'s spend ledger: a cost record' },
  { key: 'quota', part: null, why: 'one day\'s usage counts: a counter of ours' },
  { key: 'wakes', part: null, why: 'why a plan is checked again: our scheduling' },
  { key: 'checkRequests', part: 'checkRequests', why: 'the player\'s own "check now" requests', shape: (d) => cut(d, REQUESTS), order: (d) => [text(d?.planId)] },
  { key: 'checks', part: null, why: 'a check\'s whole record: inputs, model calls, cost' },
  { key: 'updates', part: 'planUpdates', why: 'what each check had to tell the player', shape: (d) => cut(d, UPDATE), order: (d) => [text(d?.night), text(d?.at)] },
  { key: 'plans', part: 'plans', why: 'the plans followed, as the player reads them', shape: (d) => cut(d, PLAYER_ANSWER.plan), order: (d) => [text(d?.createdAt)] },
  { key: 'planIndex', part: null, why: 'the count of plans followed: a counter of ours' },
  { key: 'records', part: 'research', why: 'the research records, as the player reads them', shape: (d, { madeAt }) => cut(projectionOf(d, { nowIso: madeAt }), RECORD), order: (d) => [text(d?.createdAt)] },
  { key: 'events', part: 'history', why: 'the dated history, as the player may read it', shape: (d) => historyEntryOf(d), order: (d) => [number(d?.seq), text(d?.entryId)] },
  {
    key: 'sessions', part: 'forms', why: 'the research forms, as the player reads them',
    shape: (d) => cut({ session: sessionViewOf(d), form: formViewOf(isRecord(d) ? d.form ?? null : null) }, { session: PLAYER_ANSWER.session, form: PLAYER_ANSWER.form }),
    order: (d) => [text(d?.createdAt)],
  },
].map((s) => Object.freeze(s)));

/**
 * The file's parts, in the order the file and its page list them: each part's name in the file, and the page's line
 * for it (words a player reads).
 */
export const COPY_PARTS = Object.freeze([
  { part: 'forms', words: 'Each research form you opened: the words you typed or dropped in, what the research filled in, and each step, with its time.' },
  { part: 'research', words: 'The research record behind each form: your question, the findings with their sources and dates, and the summary.' },
  { part: 'plans', words: 'Each plan you follow or followed: the stock you chose, the research as it stood when you chose to follow it, what was learned since, and the plan\'s story, each line with its time.' },
  { part: 'planUpdates', words: 'What each check on a followed plan had to tell you: its line, what it found, and its date.' },
  { part: 'checkRequests', words: 'Each time you asked for a plan to be checked, with its time.' },
  { part: 'history', words: 'The dated history of your forms and plans: one entry for each thing that happened, oldest first.' },
  { part: 'notice', words: 'The note on your work that you accepted before you started: which version, and when.' },
].map((p) => Object.freeze(p)));

/**
 * Where the two lists differ, by store key: a store of the removal's this copy has no entry for, an entry with no
 * store, or the two in another order. Empty when they are the same list. The command refuses to read while it is not.
 */
export function storeListProblemsOf(stores = STORES, copy = COPY_STORES) {
  const a = stores.map((s) => s.key);
  const b = copy.map((s) => s.key);
  const out = [
    ...a.filter((k) => !b.includes(k)).map((k) => `${k}: the removal deletes it and this copy has no entry for it`),
    ...b.filter((k) => !a.includes(k)).map((k) => `${k}: this copy has an entry for it and the removal's list does not`),
    ...b.filter((k, i) => b.indexOf(k) !== i).map((k) => `${k}: named twice`),
  ];
  if (out.length === 0 && a.some((k, i) => k !== b[i])) out.push('the two lists hold the same stores in another order');
  return out;
}

/** The copy's entry for a store of the removal's; it throws for a store this copy does not know (never skipped). */
export function copyStoreOf(key) {
  const found = COPY_STORES.find((s) => s.key === key);
  if (!found) throw new Error(`copyStoreOf: a store this copy does not know (${String(key).slice(0, 40)})`);
  return found;
}

function compareOrder(x, y) {
  for (let i = 0; i < Math.max(x.order.length, y.order.length); i += 1) {
    const a = x.order[i];
    const b = y.order[i];
    if (a === b) continue;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a) < String(b) ? -1 : 1;
  }
  return x.path < y.path ? -1 : x.path > y.path ? 1 : 0;
}

/**
 * The copy, from what firestore.js read: the file's body, one row per store for the command's table, and the documents
 * that could not be read as what their store holds (`unshaped`: paths only; the command then writes no file).
 * @param {{ stores: Array<{ key: string, label: string, docs: Array<{ path: string, data: object|null }> }>, madeAt: string }} p
 * @returns {{ file: object, rows: Array<{ key, label, found, copied, part, why }>, unshaped: Array<{ store, path }>, copied: number }}
 */
export function copyOf({ stores, madeAt }) {
  if (typeof madeAt !== 'string' || !Number.isFinite(Date.parse(madeAt))) throw new TypeError('copyOf needs the copy\'s time (ISO)');
  const parts = Object.fromEntries(COPY_PARTS.map((p) => [p.part, []]));
  const rows = [];
  const unshaped = [];
  for (const s of stores) {
    const spec = copyStoreOf(s.key);
    const docs = Array.isArray(s.docs) ? s.docs : [];
    if (spec.part === null) {
      rows.push({ key: s.key, label: s.label, found: docs.length, copied: 0, part: null, why: spec.why });
      continue;
    }
    const shaped = [];
    for (const d of docs) {
      let body = null;
      // a document a view cannot read, or one that holds no field its list names, is named by its path and refuses
      // the copy: never a half-read or an empty one in the file
      try { body = spec.shape(d.data, { madeAt }); } catch { body = null; }
      if (!isRecord(body) || Object.keys(body).length === 0) unshaped.push({ store: s.label, path: d.path });
      else shaped.push({ path: d.path, order: spec.order(d.data), body });
    }
    shaped.sort(compareOrder);
    for (const d of shaped) parts[spec.part].push(d.body);
    rows.push({ key: s.key, label: s.label, found: docs.length, copied: shaped.length, part: spec.part, why: spec.why });
  }
  for (const spec of COPY_STORES) {
    if (spec.one) parts[spec.part] = parts[spec.part].length > 0 ? parts[spec.part][0] : null;
  }
  const file = { kind: COPY_KIND, version: COPY_VERSION, madeAt, parts };
  return { file, rows, unshaped, copied: rows.reduce((n, r) => n + r.copied, 0) };
}

/** How many documents a part of the file holds. */
const partCountOf = (file, part) => (Array.isArray(file.parts[part]) ? file.parts[part].length : file.parts[part] === null ? 0 : 1);

/**
 * The short plain-text page that goes with the file: what the file is, how to open it, and what each part holds.
 * Words a player reads. It names no player and holds no value of the file but its counts and its time.
 */
export function pageOf({ file, fileName }) {
  const lines = [
    'FantasyTrades: a copy of your work',
    '',
    `Made ${file.madeAt} (UTC).`,
    '',
    `This page comes with one file: ${fileName}`,
    'The file holds what you made in FantasyTrades: the thoughts you typed or dropped in, the research your agent did for you, and the plans you follow or followed, each with its time.',
    'It is yours to use wherever you like. FantasyTrades is practice. No real money is used.',
    '',
    'HOW TO OPEN IT',
    'The file is plain text in the JSON format. Any text editor opens it, and so does any tool that reads JSON.',
    '',
    'WHAT EACH PART IS',
  ];
  for (const p of COPY_PARTS) lines.push(`${p.part} (${partCountOf(file, p.part)})`, `  ${p.words}`);
  lines.push(
    '',
    'ABOUT THE TIMES',
    'A time that ends in Z is in UTC. A date with no time is a calendar day.',
    '',
    'WHAT IS NOT IN IT',
    'Our own bookkeeping is not in the file: what the research cost us, our counters and limits, and our systems\' records of how each check ran. Nothing of any other player is in it.',
    '',
  );
  return lines.join('\n');
}

/** A time as a file's name holds it (an ISO time with ':' and '.' as '-'). */
export const stampOf = (iso) => String(iso).replace(/[:.]/g, '-');

/** The two files' shared name, without its ending: the time, then whose copy it is, so two players' files never look alike. */
export const copyStemOf = ({ uid, madeAt }) => `${stampOf(madeAt)}-player-copy-${uid}`;
