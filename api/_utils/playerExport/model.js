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
//   notice         OUT  which version of the notice was accepted, and when: an act of the player's, but not work they
//                       made, and not in the build prompt's list of what goes in (a question for the founder).
//   refusals       OUT  our count of the times a spend limit refused a step: a cost record.
//   ops            OUT  the spend ledger's reservations: a cost record.
//   ledger         OUT  the month's spend ledger: a cost record.
//   quota          OUT  one day's usage counts, reset each day: a counter of ours, nothing the player made.
//   wakes          OUT  why a plan is checked again: our scheduling (planWakes/model.js: "a wake is internal").
//   checkRequests  OUT  the player's "check now" requests: an act of theirs, but not work they made, and not in the
//                       build prompt's list (a question for the founder).
//   checks         OUT  a check's whole record: its inputs, its model calls and their cost ("never read by a player's
//                       route", planChecks/store.js). What a player may read of a check is its update, below.
//   updates        IN   what a check had to tell the player (planChecks/store.js: "what a player may read of a check"):
//                       the plan, the stock, the night, the time, the result, the health before and after, the line and
//                       who wrote it, the items it names (title, link, publication, date, quote; a report's dates and
//                       its two earnings figures; a move's day and the three moves), the moves side by side, the price
//                       moves that woke the check early, whether the plan's price test runs and since when it does not,
//                       what the check read (four counts), whether a fact was added, whether the plan ended, the next
//                       check's date. So every stored field the panel shows of an update is in the file (the plan thread's
//                       ruling 12 of 27 Dec 2026; model.test.js holds it). Out: the player's id, the update's and the
//                       check's ids, each item's id, our codes (what woke the check, which line it is, why the price
//                       test stopped, what a report's figures are), the words' version, the schema.
//   plans          IN   the plan as an invited player reads it: playerView.js PLAYER_ANSWER.plan, the app's own list.
//                       Out: everything that list leaves out (the player's id, the schema, the source ids, the words'
//                       version, the last check's id, the counts of strained and calm checks, the reserved fields, and
//                       the archetype the plan was followed with, our stamp for the pattern's replay). A plan its own
//                       price test ended carries the day of the close that ended it, as the list names it.
//                       And what the plan keeps FROM THE MOMENT IT WAS FOLLOWED (the plan thread's page of 31 Dec 2026,
//                       part 2: the copy of a player's data shows the new field): `atFollow`, whole, under its own name:
//                       the pattern family of its archetype (a code of ours, in by that page's letter), its stock's
//                       sector fund with the version of the list it was looked up in, and its "Follow until" day with
//                       where that day comes from. Its list is here, leaf by leaf (AT_FOLLOW): no list of an invited
//                       player's names it, and no route sends it.
//   planIndex      OUT  the count of plans followed: a counter of ours; each plan says its own status.
//   records        IN   the research record as an invited player reads it: the route's own projection
//                       (sharedResearch/companies.js projectionOf) cut to PLAYER_ANSWER.record, less `age` (days since
//                       the summary, counted from the moment of a read: it would be stale in a file). Out: every id,
//                       the findings that a later finding replaced, our telemetry and cost.
//   events         OUT  the dated history of forms and plans. No route shows it to a player yet; a check's entry holds
//                       the check's id and what woke it, which are ours (the review's NC-1); and it is not in the build
//                       prompt's list (a question for the founder). What happened to a plan is in the plan's own
//                       story, and each step of a form is in the form, with its time: both go in.
//   sessions       IN   the research form and its session as an invited player reads them: the route's own views
//                       (session.js sessionViewOf, form.js formViewOf) cut to PLAYER_ANSWER.session and
//                       PLAYER_ANSWER.form. And where its direction started, when the player said so: the place and
//                       their own words, stored at the top of the session (directionPlans/startedFrom.js) and read by
//                       that module's own reader, cut to PLAYER_ANSWER.run.startedFrom, the list the run and the
//                       plan's page are sent by. Out: the player's id, the request and item keys, the exchange ids,
//                       the research record's id, the model's own line on the route, costs and call counts, and the
//                       plan's row for the board (its facts are the form's; its `startedFrom` is this same one), but
//                       for the two facts that row keeps for the sentence a plan opens with (plain plan ideas, Part A:
//                       "the player's copy and removal cover what is newly stored"). Those two go IN, beside the form:
//                       `cameFrom.kind`, where the plan came from as its code (directionPlans/row.js CAME_FROM_KINDS),
//                       and `sells`, the company's own line, each cut to the list the tab's rows are sent by
//                       (PLAYER_ANSWER.rows). OUT: the id of the offered direction the plan came from, on that row and
//                       at the top of the session (directionPlans/store.js runStartOf): the plan thread's ruling of
//                       27 Dec 2026, "The offered id stays out of a player's copy of their data." The direction's own
//                       words are the form's typed text, and go in. The sentence itself is stored nowhere.
//                       And the plan's PLAIN LINES (plain plan ideas, Part B: "a new stored field of a player's plan
//                       joins the player's copy"), stored beside the form at the top of the session and, once the plan
//                       is followed, on the plan (plainLines/lines.js): of that field, the two lines a screen may show
//                       go IN, under the field's own name: `plainLines.test.shown` and `plainLines.question.shown`
//                       (null where the line was refused or never came). OUT: the rest of the field: the lines as the
//                       model wrote them, a refused line's reason, the hashes, the route word, the call's cost and time.
//                       The copy does not read the plain lines' switch: a line that is stored is the player's.
//                       Its list is here, field by field (PLAIN_LINES): no list of an invited player's names it yet.
// The three ids the app's lists name stay in, as the lists have them: a form's `sessionId`, a plan's `planId` (the same
// id: a plan is made from one form) and a step's `stepId`. They let a reader match a plan to its form.
//
// ONLY THAT PLAYER. firestore.js proves each document the player's from the document's own owner field before it is
// handed here (the removal's own check, playerRemoval/model.js readingOf), and refuses the whole copy otherwise.
//
// ONE SOURCE FOR WHAT A PLAYER MAY READ. Where the app already has a list of the fields an invited player may read
// (invitedPlayers/playerView.js), this module uses it, through the same views the route sends: a field added to a form
// or a plan reaches a copy only once it is named there. An update's list is here, named field by field: the route shows
// a player one inside the update panel, in the words and the days of the moment it is read, and the file keeps what is
// stored. model.test.js holds the two together: a stored field that the panel shows and this list leaves out turns it red.
//
// THE LETTER. The build prompt lists what goes in: what the player typed or dropped in, the research done for them, the
// plans they follow or followed, and the checks' updates. Four stores hold that, and only those four go in. Putting
// another store in the file is the founder's decision, never a default: model.test.js names each store in or out.

import { STORES, ANOMALY, uidProblemOf, errorLineOf } from '../playerRemoval/model.js';
import { PLAYER_ANSWER, pick } from '../invitedPlayers/playerView.js';
import { sessionViewOf } from '../sharedResearch/session.js';
import { formViewOf } from '../sharedResearch/form.js';
import { projectionOf } from '../sharedResearch/companies.js';
import { startedFromOf } from '../directionPlans/startedFrom.js';

// the removal's own list, id check, refusal codes and failure line, handed on: the command and the tests reach them
// through here, so the removal's folder has one door for the copy (playerRemoval/importers.census.test.js names it)
export { STORES as REMOVAL_STORES, ANOMALY, uidProblemOf, errorLineOf };

export const COPY_KIND = 'fantasytrades.playerCopy';
export const COPY_VERSION = 1;

/** A leaf of a list: kept when it is a string, a number, a boolean or null (playerView.js pick reads `true` so). */
const P = true;
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasText = (v) => typeof v === 'string' && v.length > 0;

/** `value` cut to `shape` (playerView.js pick); null when what comes back is not a record. */
function cut(value, shape) {
  const out = pick(value, shape);
  return isRecord(out) ? out : null;
}

/** One side of the three moves (planChecks/free.js pairOf): the symbol, the two closes and the move between them. */
const SIDE = Object.freeze({ symbol: P, fromClose: P, toClose: P, move: P });
/** A price move (planChecks/check.js itemViewOf): the stock's, its sector fund's and the market's, on one day. */
const MOVE = Object.freeze({ kind: P, symbol: P, day: P, move: P, fundSymbol: P, fundMove: P, marketSymbol: P, marketMove: P });
/** A check's update (planChecks/check.js builds it): what it had to tell the player. */
const UPDATE = Object.freeze({
  planId: P, symbol: P, night: P, at: P, result: P,
  health: { before: P, after: P },
  line: { text: P, by: P },
  items: [{
    ...MOVE,
    title: P, url: P, source: P, publication: P, publishedDate: P, quote: P,
    date: P, period: P, epsActual: P, epsEstimate: P,
  }],
  moves: { from: P, to: P, stock: SIDE, fund: SIDE, market: SIDE },
  wokenMoves: [MOVE],
  priceTest: { running: P, since: P },
  read: { headlines: P, headlinesCut: P, priceNights: P, reportCalendar: P },
  knownAdded: P, planEnded: P, nextCheckDate: P,
});

/** The research record's list, less `age`: days counted from the moment of a read, stale in a file. */
const RECORD = Object.freeze(Object.fromEntries(Object.entries(PLAYER_ANSWER.record).filter(([k]) => k !== 'age')));

const text = (v) => (typeof v === 'string' ? v : '');

/** Where a plan came from, as the board's row keeps it (directionPlans/row.js CAME_FROM_KINDS; model.test.js holds the two lists equal). */
export const CAME_FROM_KINDS = Object.freeze(['offered', 'thought', 'area', 'company']);
/** The tab's row as an invited player is sent it: the list that names `cameFrom` and `sells`. */
const [TAB_ROW] = PLAYER_ANSWER.rows;
/** A plan's plain lines, of the stored field (plainLines/lines.js, on a session and on a followed plan): the two lines a screen may show. */
const PLAIN_LINES = Object.freeze({ test: { shown: P }, question: { shown: P } });
/** Of a stored `plainLines`, the two lines that may be shown; null when it is no record or holds neither. */
function plainLinesOf(stored) {
  const kept = isRecord(stored) ? cut(stored, PLAIN_LINES) : null;
  return kept && (isRecord(kept.test) || isRecord(kept.question)) ? kept : null;
}

/**
 * A form's session as it goes in the file. One whose direction began without a thought has no `startedFrom`, and no line says so.
 * A finished form's row for the board keeps two facts for the sentence a plan opens with: where the plan came from, as a code, and
 * the company's own "sells" line. Both go in, each only when the row holds it: `cameFrom` as its kind alone, never the offered
 * direction's id.
 */
function formOf(d) {
  const from = isRecord(d) ? startedFromOf(d.startedFrom) : null;
  const row = isRecord(d) && isRecord(d.planRow) ? d.planRow : null;
  const kind = isRecord(row?.cameFrom) && CAME_FROM_KINDS.includes(row.cameFrom.kind) ? row.cameFrom.kind : null;
  const sells = hasText(row?.sells) ? row.sells : null;
  const plainLines = isRecord(d) ? plainLinesOf(d.plainLines) : null;
  return cut(
    {
      session: sessionViewOf(d), form: formViewOf(isRecord(d) ? d.form ?? null : null),
      ...(from ? { startedFrom: from } : {}), ...(kind ? { cameFrom: { kind } } : {}), ...(sells ? { sells } : {}), ...(plainLines ? { plainLines } : {}),
    },
    {
      session: PLAYER_ANSWER.session, form: PLAYER_ANSWER.form, startedFrom: PLAYER_ANSWER.run.startedFrom, cameFrom: { kind: TAB_ROW.cameFrom.kind }, sells: TAB_ROW.sells,
      plainLines: PLAIN_LINES,
    },
  );
}

/**
 * What a plan keeps from the moment it was followed, of the stored field (ideaPlans/model.js `atFollow`): the pattern
 * family of its archetype, its stock's sector fund with the version of the list it was looked up in, and its "Follow
 * until" day with where that day comes from. The whole field goes in, leaf by leaf.
 */
const AT_FOLLOW = Object.freeze({ family: P, sectorFund: { fund: P, listVersion: P }, until: { day: P, from: P } });

/**
 * A followed plan as it goes in the file: as an invited player reads it, and of its copy of the plain lines the two that
 * may be shown. And what it keeps from its follow (the plan thread's page of 31 Dec 2026, part 2: the copy of a player's
 * data shows the new field): under the field's own name, on a plan that holds it, null where the plan holds null (the rule
 * that makes it failed at the follow). A plan made before that build holds no such field, and its copy has none.
 */
function planOf(d) {
  const plan = cut(d, PLAYER_ANSWER.plan);
  if (!plan) return plan;
  const plainLines = plainLinesOf(d.plainLines);
  const atFollow = Object.hasOwn(d, 'atFollow') ? { atFollow: isRecord(d.atFollow) ? cut(d.atFollow, AT_FOLLOW) : null } : {};
  return { ...plan, ...(plainLines ? { plainLines } : {}), ...atFollow };
}

/**
 * What the copy does with each of the removal's stores, in the removal's order. `part`: the file's part its documents
 * go to, or null for a store that stays out whole (read with the removal's field mask, counted, never copied).
 * `shape`: the stored document as it goes in the file (null: it could not be read as one). `whole`: does what came out
 * hold the fields every document of its store has? A document that fails either refuses the whole copy: a half-read
 * or an empty one never goes in a file. `order`: what the part is sorted by, oldest first. `why`: one line for the
 * command's table.
 */
export const COPY_STORES = Object.freeze([
  { key: 'notice', part: null, why: 'the notice\'s acceptance: not work the player made' },
  { key: 'refusals', part: null, why: 'our count of refused spend: a cost record' },
  { key: 'ops', part: null, why: 'the spend ledger\'s reservations: a cost record' },
  { key: 'ledger', part: null, why: 'the month\'s spend ledger: a cost record' },
  { key: 'quota', part: null, why: 'one day\'s usage counts: a counter of ours' },
  { key: 'wakes', part: null, why: 'why a plan is checked again: our scheduling' },
  { key: 'checkRequests', part: null, why: 'the "check now" requests: not work the player made' },
  { key: 'checks', part: null, why: 'a check\'s whole record: inputs, model calls, cost' },
  {
    key: 'updates', part: 'planUpdates', why: 'what each check had to tell the player',
    shape: (d) => cut(d, UPDATE),
    whole: (b) => hasText(b.planId) && hasText(b.at),
    order: (d) => [text(d?.night), text(d?.at)],
  },
  {
    key: 'plans', part: 'plans', why: 'the plans followed, as the player reads them',
    shape: planOf,
    whole: (b) => hasText(b.planId) && hasText(b.createdAt),
    order: (d) => [text(d?.createdAt)],
  },
  { key: 'planIndex', part: null, why: 'the count of plans followed: a counter of ours' },
  {
    key: 'records', part: 'research', why: 'the research records, as the player reads them',
    shape: (d, { madeAt }) => cut(projectionOf(d, { nowIso: madeAt }), RECORD),
    whole: (b) => hasText(b.createdAt) && hasText(b.state),
    order: (d) => [text(d?.createdAt)],
  },
  { key: 'events', part: null, why: 'the dated history: not shown to a player yet, holds our ids' },
  {
    key: 'sessions', part: 'forms', why: 'the research forms, as the player reads them',
    shape: formOf,
    whole: (b) => isRecord(b.form) && isRecord(b.session) && hasText(b.session.sessionId) && hasText(b.session.createdAt),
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
      // a document a view cannot read, or one without the fields every document of its store has (`whole`: so one
      // that holds no field its list names, too), is named by its path and refuses the copy: never a half-read or
      // an empty one in the file
      try { body = spec.shape(d.data, { madeAt }); } catch { body = null; }
      if (!isRecord(body) || !spec.whole(body)) unshaped.push({ store: s.label, path: d.path });
      else shaped.push({ path: d.path, order: spec.order(d.data), body });
    }
    shaped.sort(compareOrder);
    for (const d of shaped) parts[spec.part].push(d.body);
    rows.push({ key: s.key, label: s.label, found: docs.length, copied: shaped.length, part: spec.part, why: spec.why });
  }
  const file = { kind: COPY_KIND, version: COPY_VERSION, madeAt, parts };
  return { file, rows, unshaped, copied: rows.reduce((n, r) => n + r.copied, 0) };
}

/** How many documents a part of the file holds. */
const partCountOf = (file, part) => (Array.isArray(file.parts[part]) ? file.parts[part].length : 0);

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
