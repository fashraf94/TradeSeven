// api/_utils/ideaEvents/store.test.js
//
// The event record's one write (beta task 2.2, session 2; the founder's go of 17 Dec 2026, sections 2 and 3), on the
// transaction-faithful fake the plan store's race tests use (mandateFakeFirestore: versioned documents, a read-set check
// at commit, retries, create-if-absent, a barrier between a transaction's reads and its commit), with forms made by the
// form's own functions, every writer's transaction under the real SDK's read-before-write rule, which the fake does
// not keep (strictTx, through withTxQueries and logged(); review D2; a setup's own calls aside):
//   - the helper: each entry's document read before any write, only absent entries created, never an update or a
//     delete; a builder that throws (or builds another player's or form's entries, one entry twice, or a value the
//     database refuses) is a gap: one log line, no entry read or written; a real builder forced to throw logs no word
//     it was handed;
//   - each of the six writers: every read before every write, the entries' reads included; every entry created by
//     tx.create inside the writer's own transaction; with no builder, not one read or write more, and with one, nothing
//     stored but the entries differs;
//   - the races: a retried transaction, a rival that writes the same entry first, a double tap on a step, a read, an
//     open, a save and a stop, two failures at once, and a save beside a stop: no entry twice, none lost;
//   - a builder that throws: the thing written as without the record, one gap counted on the session;
//   - the censuses: this module writes by tx.create alone; the six writers each call it once, inside their
//     transaction; the route hands a builder on the form's own actions only, and every call of a writer outside the
//     tests hands a plain object (review B2); every throw in the folder's modules is one plain string or a template
//     of named codes, so the builders' error messages carry codes, never a player's words (review C1).
// Every sentence below is made up.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { makeMandateFakeDb } from '../__testsupport__/mandateFakeFirestore.js';
import { importSpecifiersOf, memberNamesOf, callNamesOf, PARSE_OPTIONS } from '../filmRoom/__fixtures__/jsSource.js';
import { appendEventsIn, eventRefOf, eventGapsOf, eventGapPatchOf, EVENT_GAPS_FIELD } from './store.js';
import {
  entryOf, IDEA_EVENTS_COLLECTION, openedEventsOf, readEventsOf, stepEventsOf, failedStepEventsOf, planFollowedEventOf, planStoppedEventOf,
} from './model.js';
import { openOwnWords, beginStep, recordStep, recordRead, failStep } from '../sharedResearch/store.js';
import { savePlan, stopPlan } from '../ideaPlans/store.js';
import { formDocs, formOf, sessionIdOf } from '../ideaPlans/__fixtures__/planForms.js';
import { readFormInput, openingFormOf, awaitingReadOf, formReadOf, failedFormStep } from '../sharedResearch/form.js';
import { formRouteOf } from '../sharedResearch/formRoute.js';
import { exchangeOf } from '../sharedResearch/session.js';
import { selectMethod } from '../sharedResearch/method.js';
import { gameUniverse } from '../sharedResearch/companies.js';
import { GAME_COMPANY_NAMES } from '../sharedResearch/gameCompanyNames.js';
import { normalizeQuestion } from '../researchRecords/model.js';
import { FORM_SHAPE, FORM_INTENT } from '../../../src/constants/sharedResearch.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const UID = 'u1';
const OTHER = 'u2';
const NOW = '2026-12-17T15:00:00.000Z';
const LATER = '2026-12-17T15:01:00.000Z';
const LAST = '2026-12-17T15:02:00.000Z';
const S = sessionIdOf(71);
const S2 = sessionIdOf(72);
const STEP = '9a8b7c6d-5e4f-4a3b-8c2d-000000000001';
const READ = '9a8b7c6d-5e4f-4a3b-8c2d-000000000100';
const OTHER_STEP = '9a8b7c6d-5e4f-4a3b-8c2d-000000000002';
const names = { ...GAME_COMPANY_NAMES };
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const TURN = { ok: true, output: null, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03 };
const TALLY = { calls: 1, costDollars: 0.005, elapsedMs: 300 };
const IDEA = 'Data centers are running short of power.';

const isEvent = (p) => p.startsWith(`${IDEA_EVENTS_COLLECTION}/`);
/** The stored entries, in their key order. */
const entriesIn = (db) => [...db._store.keys()].filter(isEvent).sort().map((p) => db._get(p));
/** Every stored document but the entries, by path, as JSON: what the record must never change. */
const restOf = (db) => JSON.stringify([...db._store.entries()].filter(([p]) => !isEvent(p)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, e]) => [p, e.data]));

/**
 * The fake, with a query read inside a transaction (openOwnWords reads a session by its request id, and the player's
 * agents, by query): read as a plain query read. The quota document every open reads and writes stays in the read set,
 * which is what puts two opens one after the other.
 */
/**
 * The real Admin SDK's rule the fakes do not keep (review D2): in one transaction, a read after any write throws
 * ("Firestore transactions require all reads to be executed before all writes"). Every transaction here runs under it.
 */
const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
function strictTx(tx, get = (ref) => tx.get(ref)) {
  let wrote = false;
  const w = (op) => (...a) => { wrote = true; return tx[op](...a); };
  return {
    ...tx,
    get: (ref) => { if (wrote) throw new Error(READ_AFTER_WRITE); return get(ref); },
    create: w('create'), set: w('set'), update: w('update'), delete: w('delete'),
  };
}
const withTxQueries = (db) => ({
  ...db,
  runTransaction: (fn, opts) => db.runTransaction((tx) => fn(strictTx(tx, (ref) => (typeof ref?.path === 'string' ? tx.get(ref) : ref.get()))), opts),
});
/** An array of two with a hole at 0 (written so, never as a sparse literal). */
const holeyLinks = () => { const a = new Array(2); a[1] = { name: 'x' }; return a; };
/** The fake, every transaction's operations logged in order: one list per attempt, each [op, path]. */
function logged(db) {
  const txs = [];
  return {
    txs,
    ...withTxQueries(db),
    runTransaction: (fn, opts) => db.runTransaction((tx) => {
      const ops = [];
      txs.push(ops);
      return fn({
        get: (ref) => {
          if (ops.some(([op]) => op !== 'get')) throw new Error(READ_AFTER_WRITE); // review D2: as the real SDK
          if (typeof ref?.path !== 'string') { ops.push(['get', 'query']); return ref.get(); }
          ops.push(['get', ref.path]);
          return tx.get(ref);
        },
        create: (ref, d) => { ops.push(['create', ref.path]); return tx.create(ref, d); },
        set: (ref, d, o) => { ops.push(['set', ref.path]); return tx.set(ref, d, o); },
        update: (ref, d) => { ops.push(['update', ref.path]); return tx.update(ref, d); },
        delete: (ref) => { ops.push(['delete', ref.path]); return tx.delete(ref); },
      });
    }, opts),
  };
}
/** One transaction's operations: every read before every write; the entries read, then created (never set, updated or deleted). */
function expectInOrder(ops) {
  const firstWrite = ops.findIndex(([op]) => op !== 'get');
  const lastRead = ops.map(([op]) => op).lastIndexOf('get');
  expect(firstWrite === -1 || lastRead < firstWrite, JSON.stringify(ops)).toBe(true);
  expect(ops.filter(([op, p]) => isEvent(p) && !['get', 'create'].includes(op)), JSON.stringify(ops)).toEqual([]);
}
/** The log lines a call made, as text, with every console method spied. */
async function linesOf(fn) {
  const lines = [];
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, args.join(' ')]); }));
  try { return { out: await fn(), lines }; } finally { for (const s of spies) s.mockRestore(); }
}
afterEach(() => { vi.restoreAllMocks(); });

// ── the six writers, each as the route calls it ─────────────────────────────

// each minted once, so two runs of a writer are handed the same exchange (its id is minted when it is made)
const OPEN_EXCHANGE = exchangeOf({ who: 'player', kind: 'observation', text: IDEA, at: NOW });
const STEP_EXCHANGE = exchangeOf({ who: 'partner', kind: 'step', text: 'Nothing new was found.', at: LATER, stepId: STEP, intent: FORM_INTENT, findingIds: [] });
const openArgs = ({ requestId = 'req-1', sessionId = S, events = null } = {}) => {
  const input = readFormInput(IDEA, { universe: gameUniverse });
  return {
    uid: UID, requestId, sessionId, nowIso: NOW, thesis: null, universe: null, findings: [],
    entry: { kind: 'observation', itemRef: null, question: normalizeQuestion('Who gets paid if data centers are running short of power?'), direction: null, observation: IDEA, topic: null, names: [] },
    exchanges: [OPEN_EXCHANGE],
    method: selectMethod({ entryKind: 'observation', uid: UID, nowIso: NOW }).stamp,
    form: awaitingReadOf(openingFormOf({ text: IDEA, input, universe: gameUniverse, names, nowIso: NOW })),
    events,
  };
};
const openBuilder = () => (session) => openedEventsOf({ userId: UID, session, at: NOW });
const readOf = (f) => formReadOf(f, { ...formRouteOf({ sentence: f.input.text, turn: { ...TURN, output: { reading: 'idea', area: null, company: null, noneKind: null, plain: 'An idea.' } }, universe: gameUniverse }), stepId: READ, calls: 1, costUsd: 0.001, elapsedMs: 400, at: LATER }, { names, nowIso: LATER });
const readArgs = (events) => ({
  uid: UID, sessionId: S, stepId: READ, turn: { ok: true, elapsedMs: 400, usage: TURN.usage }, partnerExchange: null, refundCall: false, nowIso: LATER,
  formUpdate: readOf, events,
});
const stepArgs = (events) => ({
  uid: UID, sessionId: S, stepId: STEP, findings: [], summary: null, expectedRev: 0, turn: { elapsedMs: 900, usage: TURN.usage },
  partnerExchange: STEP_EXCHANGE,
  retrieval: TALLY, query: 'Deere orders', nowIso: LATER, formUpdate: (f) => ({ ...f, stepsUsed: f.stepsUsed + 1 }), events,
});
const stepBuilder = (session, after) => stepEventsOf({
  userId: UID, session, after, kind: 'fill', stepId: STEP, attempt: session.lastStep.startedAt, at: LATER, turn: TURN, retrieval: TALLY, query: 'Deere orders',
  checked: { removedSentences: [], linkChecks: [] },
});
const failArgs = (events, reason = 'model_error_529') => ({
  uid: UID, sessionId: S, stepId: STEP, reason, nowIso: LATER,
  formFailed: (f) => failedFormStep(f, { step: { stepId: STEP, pass: 2, kind: 'fill', searched: true, calls: 1, failed: reason, costUsd: 0.035, elapsedMs: 900, at: LATER }, nowIso: LATER }),
  events,
});
const failBuilder = (reason = 'model_error_529') => (session, after) => failedStepEventsOf({
  userId: UID, session, after, kind: 'fill', stepId: STEP, attempt: session.lastStep.startedAt, at: LATER, reason, turn: TURN, retrieval: TALLY,
});
const saveBuilder = (plan) => [planFollowedEventOf({ userId: UID, plan, at: LATER })];
const stopBuilder = (plan) => [planStoppedEventOf({ userId: UID, plan, at: LAST })];

/** A db holding a form that waits for its read, its read begun. */
async function readingDb() {
  const db = makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'no_choice' }) });
  await beginStep(db, { uid: UID, sessionId: S, stepId: READ, intent: FORM_INTENT, nowIso: NOW, shape: FORM_SHAPE });
  return db;
}
/** A db holding a ticker form with a chosen stock, a step begun. */
async function steppingDb() {
  const db = makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }) });
  await beginStep(db, { uid: UID, sessionId: S, stepId: STEP, intent: FORM_INTENT, nowIso: NOW, shape: FORM_SHAPE });
  return db;
}
const planDb = () => makeMandateFakeDb({ ...formDocs({ sessionId: S }), ...formDocs({ sessionId: S2 }) });

/** Each writer: how to set it up, and how to call it with a builder (or none). */
const WRITERS = [
  ['openOwnWords', async () => withTxQueries(makeMandateFakeDb({ 'agents/agent-1': AGENT })), (db, events) => openOwnWords(db, openArgs({ events })), openBuilder(), ['form_opened']],
  ['recordRead', readingDb, (db, events) => recordRead(db, readArgs(events)), (s, after) => readEventsOf({ userId: UID, session: s, after, stepId: READ, attempt: s.lastStep.startedAt, at: LATER, turn: TURN, elapsedMs: 400 }), ['read_ran']],
  ['recordStep', steppingDb, (db, events) => recordStep(db, stepArgs(events)), stepBuilder, ['step_ran']],
  ['failStep', steppingDb, (db, events) => failStep(db, failArgs(events)), failBuilder(), ['step_ran']],
  // the refund branches (review A1): a read with no call, and a step refused before its call, also read both quota
  // documents; those reads come before every write too
  ['recordRead, a read with no call (refunded)', readingDb, (db, events) => recordRead(db, { ...readArgs(events), turn: null, refundCall: true }), (s, after) => readEventsOf({ userId: UID, session: s, after, stepId: READ, attempt: s.lastStep.startedAt, at: LATER, elapsedMs: 400 }), ['read_ran']],
  ['failStep, a step refused before its call (refunded)', steppingDb, (db, events) => failStep(db, { ...failArgs(events, 'prompt_too_large'), refundCall: true }), failBuilder('prompt_too_large'), ['step_ran']],
  ['savePlan', async () => planDb(), (db, events) => savePlan(db, { uid: UID, sessionId: S, nowIso: LATER, events }), saveBuilder, ['plan_followed']],
  ['stopPlan', async () => { const db = planDb(); await savePlan(db, { uid: UID, sessionId: S, nowIso: LATER }); return db; },
    (db, events) => stopPlan(db, { uid: UID, planId: S, rev: 1, nowIso: LAST, events }), stopBuilder, ['plan_stopped']],
];

describe('the helper: read before any write, create only the absent, never update or delete', () => {
  // three kinds, so three ids (an entry's id is its form, kind, step and attempt: model.js eventIdOf)
  const KINDS = [['form_opened', { input: 'words' }], ['plan_followed', { planId: S }], ['plan_stopped', { planId: S }]];
  const entry = (n, over = {}) => entryOf({ kind: KINDS[n][0], userId: UID, sessionId: S, at: NOW, rank: n, by: 'player', detail: KINDS[n][1], summary: `Line ${n}.`, ...over });
  it('each entry\'s document is read, in order; write() creates the absent ones and answers how many', async () => {
    const db = makeMandateFakeDb({ [`${IDEA_EVENTS_COLLECTION}/${entry(1).entryId}`]: entry(1) });
    const l = logged(db);
    const { out, lines } = await linesOf(() => l.runTransaction(async (tx) => {
      const appended = await appendEventsIn(tx, l, () => [entry(0), entry(1), entry(2)], { uid: UID, sessionId: S, kind: 'plan_stopped' });
      return { gap: appended.gap, written: appended.write() };
    }));
    expect(out).toEqual({ gap: false, written: 2 });
    expect(l.txs).toEqual([[
      ['get', `${IDEA_EVENTS_COLLECTION}/${entry(0).entryId}`], ['get', `${IDEA_EVENTS_COLLECTION}/${entry(1).entryId}`], ['get', `${IDEA_EVENTS_COLLECTION}/${entry(2).entryId}`],
      ['create', `${IDEA_EVENTS_COLLECTION}/${entry(0).entryId}`], ['create', `${IDEA_EVENTS_COLLECTION}/${entry(2).entryId}`],
    ]]);
    expect(entriesIn(db)).toHaveLength(3);
    // the one already there is left as it was, and said so (never its words)
    expect(db._versionOf(`${IDEA_EVENTS_COLLECTION}/${entry(1).entryId}`)).toBe(1);
    expect(lines).toEqual([['warn', `[idea-events] an entry already written is not written again: session ${S}, step none, kind plan_followed`]]);
  });
  it.each([
    ['the builder throws', () => { throw new TypeError('entryOf: the detail does not fit step_ran'); }, 'entryOf: the detail does not fit step_ran'],
    ['the builder answers no list', () => entry(0), 'the builder\'s answer is not this writer\'s entries'],
    ['an entry of another player', () => [entry(0), entry(1, { userId: OTHER })], 'the builder\'s answer is not this writer\'s entries'],
    ['an entry of another form', () => [entry(1, { sessionId: S2, detail: { planId: S2 } })], 'the builder\'s answer is not this writer\'s entries'],
    ['an entry that is not one (a plain object)', () => [{ ...entry(0), schema: 'x' }], 'the builder\'s answer is not this writer\'s entries'],
    ['one entry twice', () => [entry(0), entry(0)], 'the builder built one entry twice'],
    // the Admin SDK refuses these when tx.create is called, which would fail the whole transaction (no fake does)
    ['an entry with an undefined inside it', () => [{ ...entry(0), detail: { input: undefined } }], 'an entry holds a value the store cannot keep'],
    ['an entry with an array directly in an array', () => [entry(0), { ...entry(1), work: { queries: [['Deere orders']], links: [] } }], 'an entry holds a value the store cannot keep'],
    ['an entry holding a class instance', () => [{ ...entry(0), at: new Date(NOW) }], 'an entry holds a value the store cannot keep'],
    ['an entry holding a function', () => [{ ...entry(0), summary: () => 'Line.' }], 'an entry holds a value the store cannot keep'],
    ['an entry nested past any entry\'s depth', () => [{ ...entry(0), detail: JSON.parse(`${'{"a":'.repeat(14)}1${'}'.repeat(14)}`) }], 'an entry holds a value the store cannot keep'],
    // the database refuses these too, and Array.prototype.every would skip a hole (review D1)
    ['an entry with a hole in an array', () => [{ ...entry(0), work: { queries: [], links: holeyLinks() } }], 'an entry holds a value the store cannot keep'],
    ['an entry with an empty field name', () => [{ ...entry(0), work: { queries: [], links: [], '': 1 } }], 'an entry holds a value the store cannot keep'],
    ['an entry with a field name the database keeps for itself', () => [{ ...entry(0), work: { queries: [], links: [{ __name__: 'x' }] } }], 'an entry holds a value the store cannot keep'],
  ])('a gap when %s: nothing read or written, one log line with the session, the step, the kind and the message', async (_, build, message) => {
    const db = makeMandateFakeDb({});
    const l = logged(db);
    const { out, lines } = await linesOf(() => l.runTransaction(async (tx) => {
      const appended = await appendEventsIn(tx, l, build, { uid: UID, sessionId: S, stepId: STEP, kind: 'step_ran' });
      return { gap: appended.gap, written: appended.write() };
    }));
    expect(out).toEqual({ gap: true, written: 0 });
    expect(l.txs).toEqual([[]]);
    expect(lines).toEqual([['error', `[idea-events] an entry was not built, so this idea's record has a gap: session ${S}, step ${STEP}, kind step_ran: ${message}`]]);
  });
  it('a real builder that throws logs no word it was handed: each forced to throw with a sentence in every text field (review C1)', async () => {
    const WORD = 'quokka-sentence-REVIEW-C1';
    const words = { text: WORD, words: WORD, reason: WORD, summary: WORD, plain: WORD, question: WORD };
    const session = { userId: UID, sessionId: S, researchWorkId: null, kind: 'research', ...words, exchanges: [{ who: 'player', ...words }], form: { ...words, notes: [{ code: 'x', ...words }], steps: [] } };
    const stranger = { ...session, userId: 'someone-else' };
    const after = { ...words, route: { kind: 'not-a-route', ...words }, notes: [{ code: 'x', ...words }], choice: { symbol: WORD, name: WORD } };
    const forced = [
      ['form_opened', () => openedEventsOf({ userId: UID, session: stranger, at: NOW })],
      ['read_ran', () => readEventsOf({ userId: UID, session, after, stepId: STEP, attempt: NOW, at: LATER })],
      ['step_ran', () => stepEventsOf({ userId: UID, session, after, kind: 'fill', stepId: STEP, attempt: NOW, at: LATER, checked: { ...words, removedSentences: [{ kind: 'sentence', text: WORD }] } })],
      ['step_ran', () => failedStepEventsOf({ userId: UID, session: stranger, after, kind: 'fill', stepId: STEP, attempt: NOW, at: LATER, reason: 'model_error_529', checked: null })],
      ['plan_followed', () => [planFollowedEventOf({ userId: UID, plan: { ...words, userId: 'someone-else', planId: S }, at: NOW })]],
      ['plan_stopped', () => [planStoppedEventOf({ userId: UID, plan: { ...words, userId: 'someone-else', planId: S }, at: NOW })]],
    ];
    for (const [kind, build] of forced) {
      expect(build, kind).toThrow(); // the real builder throws on what it was handed
      const db = makeMandateFakeDb({});
      const { out, lines } = await linesOf(() => db.runTransaction(async (tx) => (await appendEventsIn(tx, db, build, { uid: UID, sessionId: S, stepId: STEP, kind })).gap));
      expect(out, kind).toBe(true);
      expect(lines, kind).toHaveLength(1);
      expect(lines[0][1], kind).toContain(`kind ${kind}: `);
      expect(lines[0][1], kind).not.toContain(WORD);
    }
  });
  it('the fakes here keep the real SDK\'s rule (review D2): a read after a write in one transaction throws', async () => {
    for (const db of [withTxQueries(makeMandateFakeDb({ 'a/1': { n: 1 } })), logged(makeMandateFakeDb({ 'a/1': { n: 1 } }))]) {
      await expect(db.runTransaction(async (tx) => { tx.update(db.doc('a/1'), { n: 2 }); await tx.get(db.doc('a/1')); })).rejects.toThrow(READ_AFTER_WRITE);
      await expect(db.runTransaction(async (tx) => { await tx.get(db.doc('a/1')); tx.update(db.doc('a/1'), { n: 2 }); return 'ok'; })).resolves.toBe('ok');
    }
  });
  it('a gap\'s log line holds no entry: a builder whose error carries a long message is cut, and nothing else is printed', async () => {
    const { lines } = await linesOf(() => makeMandateFakeDb({}).runTransaction((tx) => appendEventsIn(tx, makeMandateFakeDb({}), () => { throw new Error(`x${'y'.repeat(500)}`); }, { uid: UID, sessionId: S, kind: 'step_ran' })));
    expect(lines).toHaveLength(1);
    expect(lines[0][1].length).toBeLessThan(400);
  });
  it('what the store keeps: every value an entry holds may be null, text, a number, a yes or no, a plain object, or an array of such values', async () => {
    const keep = [{ a: null, b: 'x', c: 1.5, d: true, e: [{ f: [1, 'two', null] }], g: Object.assign(Object.create(null), { h: 0 }) }];
    const db = makeMandateFakeDb({});
    const out = await db.runTransaction(async (tx) => (await appendEventsIn(tx, db, () => [{ ...entry(0), work: { queries: [], links: keep } }], { uid: UID, sessionId: S, kind: 'form_opened' })).gap);
    expect(out).toBe(false);
  });
  it('the gap count: none stored reads 0; one more each time; a stored count that is not a count reads 0', () => {
    expect(eventGapsOf({})).toBe(0);
    expect(eventGapPatchOf({})).toEqual({ [EVENT_GAPS_FIELD]: 1 });
    expect(eventGapPatchOf({ [EVENT_GAPS_FIELD]: 2 })).toEqual({ [EVENT_GAPS_FIELD]: 3 });
    expect(eventGapsOf({ [EVENT_GAPS_FIELD]: -4 })).toBe(0);
    expect(eventGapsOf({ [EVENT_GAPS_FIELD]: '7' })).toBe(0);
    expect(EVENT_GAPS_FIELD).toBe('eventGaps');
    expect(eventRefOf(makeMandateFakeDb({}), 'abc').path).toBe(`${IDEA_EVENTS_COLLECTION}/abc`);
  });
});

describe('each of the six writers, inside the transaction that records the thing', () => {
  it.each(WRITERS)('%s: every read before every write, the entries\' reads included; each entry created by tx.create in that transaction', async (_, setup, call, builder, kinds) => {
    const db = await setup();
    const l = logged(db);
    await call(l, builder);
    expect(l.txs).toHaveLength(1);
    const [ops] = l.txs;
    expectInOrder(ops);
    // the entries are read after the writer's own reads (its own documents first), and created last
    const reads = ops.filter(([op]) => op === 'get');
    expect(isEvent(reads[0][1])).toBe(false);
    expect(ops.filter(([op, p]) => op === 'create' && isEvent(p)).map(([, p]) => p)).toEqual(ops.filter(([op, p]) => op === 'get' && isEvent(p)).map(([, p]) => p));
    // every stored entry was created by this transaction, and is this writer's kind
    const stored = entriesIn(db);
    expect(stored.map((e) => e.kind)).toEqual(kinds);
    expect(stored.map((e) => `${IDEA_EVENTS_COLLECTION}/${e.entryId}`).sort()).toEqual(ops.filter(([op, p]) => op === 'create' && isEvent(p)).map(([, p]) => p).sort());
    expect(stored.every((e) => e.userId === UID && e.sessionId === S)).toBe(true);
  });
  it.each(WRITERS)('%s: with no builder, not one read or write more; with one, nothing stored but the entries differs', async (_, setup, call, builder) => {
    const bare = await setup();
    const lb = logged(bare);
    const outBare = await call(lb, null);
    const withRecord = await setup();
    const lw = logged(withRecord);
    const outWith = await call(lw, builder);
    expect(lb.txs[0].filter(([, p]) => isEvent(p))).toEqual([]);
    expect(lw.txs[0].filter(([, p]) => !isEvent(p))).toEqual(lb.txs[0]);
    expect(entriesIn(bare)).toEqual([]);
    expect(restOf(withRecord)).toBe(restOf(bare));
    expect(JSON.stringify(outWith)).toBe(JSON.stringify(outBare));
  });
  it.each(WRITERS)('%s: a builder that throws leaves the thing as without the record, and counts one gap on the form session', async (name, setup, call) => {
    const bare = await setup();
    await call(withTxQueries(bare), null);
    const db = await setup();
    const l = logged(db);
    const { lines } = await linesOf(() => call(l, () => { throw new TypeError('test: the builder threw'); }));
    expectInOrder(l.txs[0]);
    expect(entriesIn(db)).toEqual([]);
    const session = db._get(`sharedResearchSessions/${S}`);
    expect(session[EVENT_GAPS_FIELD]).toBe(1);
    // everything else as without the record: the session but its count, and every other document
    const withoutGap = (d) => restOf(d).replace(`,"${EVENT_GAPS_FIELD}":1`, '');
    expect(withoutGap(db)).toBe(restOf(bare));
    expect(lines.filter(([m]) => m === 'error').map(([, t]) => t)).toEqual([expect.stringContaining(`session ${S}`)]);
    expect(lines.filter(([, t]) => t.includes('test: the builder threw'))).toHaveLength(1);
    // a second gap on a session that already holds gaps adds one (review A3: the stop's form session may hold gaps
    // from its open, read, steps or save); an open makes a new session, so it has none before
    if (name === 'openOwnWords') return;
    const again = await setup();
    const stored = again._get(`sharedResearchSessions/${S}`);
    again._store.set(`sharedResearchSessions/${S}`, { version: 9, data: { ...stored, [EVENT_GAPS_FIELD]: 4 } });
    await linesOf(() => call(withTxQueries(again), () => { throw new TypeError('test: the builder threw'); }));
    expect(again._get(`sharedResearchSessions/${S}`)[EVENT_GAPS_FIELD]).toBe(5);
  });
  it('the refund branches read both quota documents, and before the first write (review A1)', async () => {
    const refunded = WRITERS.filter(([n]) => n.includes('(refunded)'));
    expect(refunded).toHaveLength(2);
    for (const [name, setup, call, builder] of refunded) {
      const db = await setup();
      const l = logged(db);
      await call(l, builder);
      const [ops] = l.txs;
      expectInOrder(ops);
      expect(ops.filter(([op, p]) => op === 'get' && p.startsWith('sharedResearchQuota/')).map(([, p]) => p).sort(), name).toEqual(['sharedResearchQuota/_global', `sharedResearchQuota/${UID}`]);
      expect(ops.filter(([op, p]) => op === 'set' && p.startsWith('sharedResearchQuota/')).length, name).toBeGreaterThan(0);
    }
  });
  it('a failStep that is skipped calls no builder and writes nothing: the step already recorded, or another step running (review A2)', async () => {
    for (const [label, prepare, stepId] of [
      ['the step already recorded', (db) => recordStep(db, stepArgs(null)), STEP],
      ['another step running', async () => {}, OTHER_STEP],
    ]) {
      const db = await steppingDb();
      await prepare(db);
      const before = restOf(db);
      const built = vi.fn(failBuilder());
      expect(await failStep(withTxQueries(db), { ...failArgs(built), stepId }), label).toBe(true);
      expect(built, label).not.toHaveBeenCalled();
      expect(entriesIn(db), label).toEqual([]);
      expect(restOf(db), label).toBe(before);
    }
  });
  it('recordStep and recordRead hand formUpdate the form, the record and the session the transaction read, as on main (review A5)', async () => {
    for (const [name, setup, writer, argsOf] of [['recordStep', steppingDb, recordStep, stepArgs], ['recordRead', readingDb, recordRead, readArgs]]) {
      const db = await setup();
      const session = db._get(`sharedResearchSessions/${S}`);
      const record = db._get(`researchWork/${session.researchWorkId}`);
      expect(record, name).toBeTruthy();
      const args = argsOf(null);
      const seen = [];
      await writer(withTxQueries(db), { ...args, formUpdate: (...a) => { seen.push(structuredClone(a)); return args.formUpdate(...a); } });
      expect(seen, name).toHaveLength(1);
      expect(seen[0][0], name).toEqual(session.form);
      expect(seen[0][2], name).toEqual(session);
      // recordStep hands the record with this step's own patches applied (main's `r`: the record it then writes; the
      // refuter's note on A5), recordRead the record it read
      if (name === 'recordRead') expect(seen[0][1], name).toEqual(record);
      else {
        expect(seen[0][1], name).toEqual(db._get(`researchWork/${session.researchWorkId}`));
        expect(seen[0][1], name).not.toEqual(record);
      }
    }
  });
  it('stopPlan: a gap whose form session is not the player\'s is logged, and the stop goes on', async () => {
    const db = planDb();
    await savePlan(db, { uid: UID, sessionId: S, nowIso: LATER });
    db._store.delete(`sharedResearchSessions/${S}`);
    const { out, lines } = await linesOf(() => stopPlan(withTxQueries(db), { uid: UID, planId: S, rev: 1, nowIso: LAST, events: () => { throw new TypeError('test: the builder threw'); } }));
    expect(out.plan).toMatchObject({ status: 'ended' });
    expect(lines.map(([, t]) => t)).toEqual([expect.stringContaining('kind plan_stopped: test: the builder threw'), `[idea-events] the gap could not be counted: no form session ${S} of the player's`]);
  });
});

describe('the races (section 3): no entry twice, none lost', () => {
  // every writer here runs under the SDK's read-before-write rule too, retries included (refuter, D2)
  const strict = (db) => withTxQueries(db);
  it('a retried transaction (a rival commit between its reads and its commit) writes its entries once', async () => {
    const db = await steppingDb();
    const before = db._txAttempts();
    db.setBarrier(async () => { await db.doc('sharedResearchQuota/_global').set({ steps: 0, etDate: '2026-12-17' }); });
    await recordStep(strict(db), stepArgs(stepBuilder));
    expect(db._txAttempts() - before).toBe(2);
    expect(entriesIn(db).map((e) => e.kind)).toEqual(['step_ran']);
  });
  it('a rival writes the same entry first: the retry finds it and leaves it as the rival wrote it, the step still recorded', async () => {
    const db = await steppingDb();
    let rival = null;
    db.setBarrier(async () => {
      const s = db._get(`sharedResearchSessions/${S}`);
      [rival] = stepBuilder(s, { ...s.form, stepsUsed: s.form.stepsUsed + 1 });
      await db.doc(`${IDEA_EVENTS_COLLECTION}/${rival.entryId}`).create({ ...rival, summary: 'The rival wrote this.' });
    });
    const { lines } = await linesOf(() => recordStep(strict(db), stepArgs(stepBuilder)));
    expect(entriesIn(db)).toEqual([{ ...rival, summary: 'The rival wrote this.' }]);
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ stepId: STEP, status: 'completed' });
    expect(lines.map(([m]) => m)).toEqual(['warn']);
  });
  it('a double tap on a step: one records it and writes its entry, the other is refused and writes none', async () => {
    const db = await steppingDb();
    const out = await Promise.allSettled([recordStep(strict(db), stepArgs(stepBuilder)), recordStep(strict(db), stepArgs(stepBuilder))]);
    expect(out.map((o) => o.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(entriesIn(db).map((e) => e.kind)).toEqual(['step_ran']);
  });
  it('a double tap on a read: one entry', async () => {
    const db = await readingDb();
    const builder = (s, after) => readEventsOf({ userId: UID, session: s, after, stepId: READ, attempt: s.lastStep.startedAt, at: LATER, turn: TURN });
    const out = await Promise.allSettled([recordRead(strict(db), readArgs(builder)), recordRead(strict(db), readArgs(builder))]);
    expect(out.map((o) => o.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(entriesIn(db).map((e) => e.kind)).toEqual(['read_ran']);
  });
  it('two failures of one step at once: one lands its failure and its entry, the other writes nothing', async () => {
    const db = await steppingDb();
    const out = await Promise.all([failStep(strict(db), failArgs(failBuilder())), failStep(strict(db), failArgs(failBuilder()))]);
    expect(out.filter(Boolean)).toHaveLength(1);
    expect(entriesIn(db).map((e) => [e.kind, e.detail.failed])).toEqual([['step_ran', 'model_error_529']]);
  });
  it('a double tap on open (one request id): one form, one entry; the other is answered as a replay', async () => {
    const db = withTxQueries(makeMandateFakeDb({ 'agents/agent-1': AGENT }));
    const out = await Promise.all([
      openOwnWords(strict(db), openArgs({ sessionId: S, events: openBuilder() })),
      openOwnWords(strict(db), openArgs({ sessionId: S2, events: openBuilder() })),
    ]);
    expect(out.map((o) => o.replay).sort()).toEqual([false, true]);
    expect(entriesIn(db).map((e) => e.kind)).toEqual(['form_opened']);
    const opened = out.find((o) => !o.replay).session.sessionId;
    expect(entriesIn(db)[0].sessionId).toBe(opened);
  });
  it('a double tap on save: one plan, one entry', async () => {
    const db = planDb();
    const out = await Promise.all([savePlan(strict(db), { uid: UID, sessionId: S, nowIso: LATER, events: saveBuilder }), savePlan(strict(db), { uid: UID, sessionId: S, nowIso: LATER, events: saveBuilder })]);
    expect(out.map((o) => o.replay).sort()).toEqual([false, true]);
    expect(entriesIn(db).map((e) => e.kind)).toEqual(['plan_followed']);
  });
  it('a retried stop: one entry', async () => {
    const db = planDb();
    await savePlan(strict(db), { uid: UID, sessionId: S, nowIso: LATER });
    const out = await Promise.all([
      stopPlan(strict(db), { uid: UID, planId: S, rev: 1, nowIso: LAST, events: stopBuilder }), stopPlan(strict(db), { uid: UID, planId: S, rev: 1, nowIso: LAST, events: stopBuilder }),
    ]);
    expect(out.map((o) => o.replay).sort()).toEqual([false, true]);
    expect(entriesIn(db).map((e) => e.kind)).toEqual(['plan_stopped']);
  });
  it('a stop beside a save, on the same counter: one retries, and both entries are written', async () => {
    const db = planDb();
    await savePlan(strict(db), { uid: UID, sessionId: S, nowIso: LATER });
    const before = db._txAttempts();
    await Promise.all([
      stopPlan(strict(db), { uid: UID, planId: S, rev: 1, nowIso: LAST, events: stopBuilder }),
      savePlan(strict(db), { uid: UID, sessionId: S2, nowIso: LAST, events: (plan) => [planFollowedEventOf({ userId: UID, plan, at: LAST })] }),
    ]);
    expect(db._txAttempts() - before).toBe(3);
    expect(entriesIn(db).map((e) => [e.kind, e.sessionId]).sort()).toEqual([['plan_followed', S2], ['plan_stopped', S]]);
  });
});

// ── the censuses ─────────────────────────────────────────────────────────────

const sourceOf = (rel) => readFileSync(path.join(REPO, rel), 'utf8').replace(/\r\n/g, '\n');
/** Every call of `name` in `src`, with the function declaration it stands in and its first argument's source. */
function callsIn(src, name) {
  const ast = parse(src, PARSE_OPTIONS);
  const out = [];
  const walk = (node, fn) => {
    if (!node || typeof node.type !== 'string') return;
    const inside = node.type === 'FunctionDeclaration' ? node.id.name : fn;
    if (node.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === name) {
      out.push({ fn: inside, first: src.slice(node.arguments[0]?.start, node.arguments[0]?.end) });
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'loc') continue;
      if (Array.isArray(v)) v.forEach((x) => walk(x, inside));
      else if (v && typeof v === 'object') walk(v, inside);
    }
  };
  walk(ast.program, null);
  return out;
}
/** Every object property named `key` in `src`, with the function declaration it stands in. */
function propertiesIn(src, key) {
  const ast = parse(src, PARSE_OPTIONS);
  const out = [];
  const walk = (node, fn) => {
    if (!node || typeof node.type !== 'string') return;
    const inside = node.type === 'FunctionDeclaration' ? node.id.name : fn;
    if (node.type === 'ObjectProperty' && !node.computed && (node.key.name ?? node.key.value) === key) out.push(inside);
    for (const [k, v] of Object.entries(node)) {
      if (k === 'loc') continue;
      if (Array.isArray(v)) v.forEach((x) => walk(x, inside));
      else if (v && typeof v === 'object') walk(v, inside);
    }
  };
  walk(ast.program, null);
  return out;
}

/**
 * Every throw in a module's source (review C1), with the names its message interpolates: [] for one plain string, the
 * names for a template whose every interpolation is a bare name, and null for anything else (a second argument, a string
 * built by `+`, a message held in a variable, an interpolation that is not a bare name, a throw of something not made by
 * `new …Error(…)`), which the census refuses.
 */
function throwsIn(src) {
  const ast = parse(src, PARSE_OPTIONS);
  const out = [];
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'ThrowStatement') {
      const a = node.argument;
      const one = a?.type === 'NewExpression' && a.callee.type === 'Identifier' && /Error$/.test(a.callee.name) && a.arguments.length === 1 ? a.arguments[0] : null;
      const names = one?.type === 'StringLiteral' ? []
        : one?.type === 'TemplateLiteral' && one.expressions.every((x) => x.type === 'Identifier') ? one.expressions.map((x) => x.name) : null;
      out.push({ at: src.slice(node.start, node.end), names });
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'loc') continue;
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') walk(v);
    }
  };
  walk(ast.program);
  return out;
}

const WRITER_NAMES = ['openOwnWords', 'recordRead', 'recordStep', 'failStep', 'savePlan', 'stopPlan'];
/**
 * Every call of the six writers in a module's source (review B2): the function it sits in, whether its options are a
 * plain object literal (no spread, no computed key, not a variable), and whether they name `events`. An import of a
 * writer under another name counts as a call that is not plain, so a renamed writer cannot slip past.
 */
function writerCallsIn(src) {
  const ast = parse(src, PARSE_OPTIONS);
  const out = [];
  const walk = (node, fn, parent = null, grand = null) => {
    if (!node || typeof node.type !== 'string') return;
    const inside = node.type === 'FunctionDeclaration' ? node.id.name : fn;
    // a writer named anywhere else (an alias, `.call`, an argument, a re-export) is a call no census can read (refuter, B2)
    if (node.type === 'Identifier' && WRITER_NAMES.includes(node.name) && !isReadableUse(node, parent, grand)) out.push({ fn: inside, writer: node.name, plain: false, events: false });
    if (node.type === 'ImportSpecifier' && WRITER_NAMES.includes(node.imported.name ?? node.imported.value) && node.local.name !== (node.imported.name ?? node.imported.value)) {
      out.push({ fn: inside, writer: node.imported.name ?? node.imported.value, plain: false, events: false });
    }
    const callee = node.type === 'CallExpression' ? node.callee : null;
    const writer = callee?.type === 'Identifier' ? callee.name : callee?.type === 'MemberExpression' && !callee.computed ? callee.property.name : null;
    if (WRITER_NAMES.includes(writer)) {
      const opts = node.arguments[1];
      const props = opts?.type === 'ObjectExpression' ? opts.properties : null;
      const plain = props !== null && node.arguments.length === 2 && props.every((p) => p.type === 'ObjectProperty' && !p.computed);
      out.push({ fn: inside, writer, plain, events: (props ?? []).some((p) => p.type === 'ObjectProperty' && !p.computed && (p.key.name ?? p.key.value) === 'events') });
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'loc') continue;
      if (Array.isArray(v)) v.forEach((x) => walk(x, inside, node, parent));
      else if (v && typeof v === 'object') walk(v, inside, node, parent);
    }
  };
  walk(ast.program, null);
  return out;
}
/** A writer's name where the census reads it: a direct call, its own declaration, its import, a member called at once, or a plain key. */
function isReadableUse(node, parent, grand) {
  if (parent?.type === 'CallExpression') return parent.callee === node;
  if (parent?.type === 'ImportSpecifier') return true;
  if (parent?.type === 'FunctionDeclaration') return parent.id === node;
  if (parent?.type === 'MemberExpression') return parent.property === node && !parent.computed && grand?.type === 'CallExpression' && grand.callee === parent;
  // a key in a destructuring pattern names the writer to bind it to another name: an alias (the refuter's note on B2)
  if (['ObjectProperty', 'ObjectMethod', 'ClassMethod', 'ClassProperty'].includes(parent?.type)) return parent.key === node && !parent.computed && !parent.shorthand && grand?.type !== 'ObjectPattern';
  return false;
}
/** The modules under these roots, tests and their fixtures aside, whose text names any of these words. */
function modulesNaming(words, roots) {
  const out = [];
  const walk = (dir) => {
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (d.name.startsWith('.') || d.name === 'node_modules' || d.name === '__fixtures__' || d.name === '__testsupport__') continue;
      const abs = path.join(dir, d.name);
      if (d.isDirectory()) walk(abs);
      else if (/\.[cm]?jsx?$/.test(d.name) && !/\.test\.[cm]?jsx?$/.test(d.name)) {
        const text = readFileSync(abs, 'utf8');
        if (words.some((w) => text.includes(w))) out.push(path.relative(REPO, abs).split(path.sep).join('/'));
      }
    }
  };
  for (const r of roots) walk(path.join(REPO, r));
  return out.sort();
}
/** Every call of the six writers outside the tests, by module and writer (review B2). */
const CALLS_PINNED = {
  'api/forge/shared-research.js failStep': 8,
  'api/forge/shared-research.js openOwnWords': 2,
  'api/forge/shared-research.js recordRead': 1,
  'api/forge/shared-research.js recordStep': 3,
  'api/forge/shared-research.js savePlan': 1,
  'api/forge/shared-research.js stopPlan': 1,
  // beta task 3.3, the update panel: a Stop from the panel is the plan store's own stop, called once (stopFromPanel)
  'api/_utils/planUpdates/store.js stopPlan': 1,
};

describe('the censuses', () => {
  it('this module writes by tx.create alone: its imports pinned, no other write name, nothing by a computed key', () => {
    const src = sourceOf('api/_utils/ideaEvents/store.js');
    expect(importSpecifiersOf(src, 'store.js')).toEqual(['./model.js']);
    const WRITES = new Set(['create', 'set', 'update', 'delete', 'add', 'runTransaction', 'batch', 'commit', 'recursiveDelete', 'bulkWriter']);
    expect(memberNamesOf(src, 'store.js').filter((m) => WRITES.has(m.name)).map((m) => m.name)).toEqual(['create']);
    expect(src).toMatch(/tx\.create\(eventRefOf\(db, e\.entryId\), e\)/);
    expect(callNamesOf(src, 'store.js').filter((c) => c.name === '[computed]')).toEqual([]);
    // the scan is alive
    expect(memberNamesOf('tx.set(ref, e); ref.update({});', 'planted').map((m) => m.name).sort()).toEqual(['set', 'update']);
  });
  // plans from a direction, session 2 (the founder's answer 10 of 22 Dec 2026): a seventh writer, the run's fan-out
  // (directionPlans/store.js openRunForms), which writes `forms_opened` for a direction and the research's own choice
  // for an idea, inside its one transaction
  // the check on a followed plan (beta task 3.2, session 2; the plan thread's ruling 17 of 22 Dec 2026): an eighth
  // writer, the check's one transaction (planChecks/store.js finishCheck), which writes `check_ran` and, when the check
  // adds to what we know, `known_entry_added`
  // the update panel (beta task 3.3; the plan thread's ruling of 24 Dec 2026, answer 4): a ninth writer, the one
  // transaction of a player's answer to an update (planUpdates/store.js recordAnswer), which writes `update_answered`,
  // or `player_marked` for the mark. (A Stop from the panel writes its two entries through the plan store's own stop.)
  it('the nine writers each call it once, on their own transaction, and nothing else does', { timeout: 30_000 }, () => {
    const sr = callsIn(sourceOf('api/_utils/sharedResearch/store.js'), 'appendEventsIn');
    const plans = callsIn(sourceOf('api/_utils/ideaPlans/store.js'), 'appendEventsIn');
    const runs = callsIn(sourceOf('api/_utils/directionPlans/store.js'), 'appendEventsIn');
    const checks = callsIn(sourceOf('api/_utils/planChecks/store.js'), 'appendEventsIn');
    const panel = callsIn(sourceOf('api/_utils/planUpdates/store.js'), 'appendEventsIn');
    expect([...sr, ...plans, ...runs, ...checks, ...panel].map((c) => c.fn).sort()).toEqual(['failStep', 'finishCheck', 'openOwnWords', 'openRunForms', 'recordAnswer', 'recordRead', 'recordStep', 'savePlan', 'stopPlan']);
    expect([...sr, ...plans, ...runs, ...checks, ...panel].map((c) => c.first)).toEqual(Array(9).fill('tx'));
    // no other module under api/ calls it (a file that only names it in a comment is not a caller)
    const callers = execGrep('appendEventsIn').filter((f) => callsIn(sourceOf(f), 'appendEventsIn').length > 0);
    expect(callers).toEqual(['api/_utils/directionPlans/store.js', 'api/_utils/ideaEvents/store.test.js', 'api/_utils/ideaPlans/store.js', 'api/_utils/planChecks/store.js', 'api/_utils/planUpdates/store.js', 'api/_utils/sharedResearch/store.js']);
    // the walk is alive
    expect(callsIn('function f(tx) { appendEventsIn(db, 1); }', 'appendEventsIn')).toEqual([{ fn: 'f', first: 'db' }]);
  });
  it('the route hands a builder on the form\'s own actions only: openForm, stepForm, readStep, handlePlan', () => {
    const src = sourceOf('api/forge/shared-research.js');
    expect(propertiesIn(src, 'events').sort()).toEqual(['handlePlan', 'handlePlan', 'openForm', 'readStep', 'readStep', 'stepForm', 'stepForm', 'stepForm']);
    // those four are reached only through the form's actions, admitted only on the form's switch. Plans from a direction
    // (session 1, rulings 3.1 and 3.3 of 22 Dec 2026): `run` is a third action on that switch; its start opens through
    // openForm and its advance runs the route's own step (stepFormClosing), so there is one open and one step.
    // The update panel (beta task 3.3): `panel` is a fourth action on that switch. It hands no builder from the route:
    // its answers are written in the panel's own folder (planUpdates/store.js, counted in the two rows around this one).
    expect(src).toContain('const FORM_ACTIONS = { form: handleForm, plan: handlePlan, run: handleRun, panel: handlePanel };');
    expect(src).toContain('(sharedResearchFormOnFor(ctx.uid) ? FORM_ACTIONS[body.action] : null)');
    expect(src.match(/\bhandlePanel\b/g)).toHaveLength(3); // its declaration, FORM_ACTIONS and INVITED_ACTIONS: on the form's switch only
    expect(src.match(/\bpanelActionOf\(/g)).toHaveLength(1); // handlePanel's one call
    expect(src.match(/\breadPanelOp\(/g)).toHaveLength(1 + 1); // its declaration and handleGet's call, on the form's condition
    expect(src).toContain("req.query?.picture === undefined && (invited || sharedResearchFormOnFor(uid))) return readPanelOp(req, res, { db, uid, invited, nowMs: t0 });");
    // beta task 2.3, session 2 (review SA-1): handleForm reaches stepForm through stepFormClosing, which closes the step's
    // reservation when the request throws (it hands no builder)
    expect(src).toMatch(/async function handleForm\(body, res, ctx\) \{\n\s+if \(body\.op === 'open'\) return openForm\(body, res, ctx\);\n\s+if \(body\.op === 'step'\) return stepFormClosing\(body, res, ctx\);/);
    expect(src.match(/\bopenForm\(/g)).toHaveLength(1 + 2); // its declaration, handleForm's call and the run's start
    expect(src.match(/\bstepFormClosing\(/g)).toHaveLength(1 + 2); // its declaration, handleForm's call and the run's advance
    expect(src.match(/\bstartRun\(/g)).toHaveLength(1 + 1); // its declaration and handleRun's call
    expect(src.match(/\badvanceRunOp\(/g)).toHaveLength(1 + 1); // its declaration and handleRun's call
    expect(src.match(/\bhandleRun\b/g)).toHaveLength(3); // its declaration, FORM_ACTIONS and INVITED_ACTIONS: on the form's switch only
    expect(src.match(/\bstepForm\(/g)).toHaveLength(1 + 1); // its declaration and stepFormClosing's call
    expect(src.match(/\breadStep\(/g)).toHaveLength(1 + 1); // its declaration and stepForm's call
    // its declaration, FORM_ACTIONS, and (beta task 2.4) INVITED_ACTIONS: the invited players' actions, reached only when
    // the gate admitted the caller from the invited list, which it does only on the form's switch (gate.js)
    expect(src.match(/\bhandlePlan\b/g)).toHaveLength(3);
    expect(src).toContain('const INVITED_ACTIONS = { form: handleForm, plan: handlePlan, run: handleRun, panel: handlePanel, notice: handleNotice };');
    expect(src.match(/\bINVITED_ACTIONS\b/g)).toHaveLength(3); // its declaration and handleInvited's two reads
    expect(src).toContain('if (gated.invited === true) return handleInvited(req, res, gated);');
    expect(src.match(/\bhandleInvited\(/g)).toHaveLength(1 + 1); // its declaration and the handler's call
    const gate = sourceOf('api/_utils/sharedResearch/gate.js');
    expect(gate).toContain("return sharedResearchFormMode() === 'allowlist' && isInvitedPlayer(uid) === true;");
    expect(gate).toContain('return invited ? { user, invited: true } : { user };');
    // the walk is alive
    expect(propertiesIn('function handleStep() { recordStep(db, { events: f }); }', 'events')).toEqual(['handleStep']);
  });
  it('every call of the six writers outside the tests hands a plain object, so no builder slips in unseen (review B2): a builder only on the form\'s four', { timeout: 60_000 }, () => {
    const calls = modulesNaming(WRITER_NAMES, ['api', 'scripts']).flatMap((f) => writerCallsIn(sourceOf(f)).map((c) => ({ file: f, ...c })));
    expect(calls.filter((c) => !c.plain)).toEqual([]);
    // the walk is alive: every call it found, by module and writer (the writers' own modules call none of them)
    const counted = {};
    for (const c of calls) counted[`${c.file} ${c.writer}`] = (counted[`${c.file} ${c.writer}`] ?? 0) + 1;
    expect(counted).toEqual(CALLS_PINNED);
    // (stopFromPanel: the update panel's Stop, beta task 3.3, which hands the stop its two entries)
    expect(calls.filter((c) => c.events).map((c) => c.fn).sort()).toEqual(['handlePlan', 'handlePlan', 'openForm', 'readStep', 'readStep', 'stepForm', 'stepForm', 'stepForm', 'stopFromPanel']);
  });
  it('the writers\' census bites: options by a variable, a spread, a computed key, an assignment or a renamed import are each refused', () => {
    for (const planted of [
      'async function f() { const zz = { uid }; zz.events = () => []; await failStep(db, zz); }',
      'async function f() { await failStep(db, { ...args }); }',
      "async function f() { await failStep(db, { ['events']: b }); }",
      'async function f() { await store.recordStep(db, opts); }',
      "import { failStep as noteFailure } from '../_utils/sharedResearch/store.js';",
      'async function f() { await savePlan(db, { uid }, { events: b }); }',
      // a second call beside the first, by `.call` or an alias (the refuter's two, B2)
      'async function f() { await failStep.call(null, db, zz); }',
      'async function f() { const note = failStep; await note(db, zz); }',
      'async function f() { await run(failStep, db, zz); }',
      "async function f() { const { failStep: zzNote } = await import('../_utils/sharedResearch/store.js'); await zzNote(db, zz); }",
    ]) expect(writerCallsIn(planted).map((c) => c.plain), planted).toEqual([false]);
    expect(writerCallsIn('async function openForm() { await openOwnWords(db, { uid, events: b }); }')).toEqual([{ fn: 'openForm', writer: 'openOwnWords', plain: true, events: true }]);
  });
  it('the builders\' error messages carry codes, never a player\'s words: every throw in the folder\'s modules is one plain string or a template of named codes', () => {
    const FILES = ['model.js', 'words.js', 'read.js', 'store.js'];
    const found = FILES.map((f) => [f, throwsIn(sourceOf(`api/_utils/ideaEvents/${f}`))]);
    for (const [f, list] of found) for (const t of list) expect(t.names, `${f}: ${t.at}`).not.toBeNull();
    // the walk is alive: it finds each module's throws (the gap line prints store.js's own; every other is a builder's)
    // (model.js: 34 since beta task 3.3, the update panel: an answer's update that is not the player's own, or not of the plan)
    expect(Object.fromEntries(found.map(([f, list]) => [f, list.length]))).toEqual({ 'model.js': 34, 'words.js': 0, 'read.js': 2, 'store.js': 3 });
    // and the names a message may carry are codes, each one named here: an entry's kind, a step kind, a choice's by, a
    // maker's name, and two of the model's own limits
    expect([...new Set(found.flatMap(([, list]) => list.flatMap((t) => t.names)))].sort()).toEqual(['RANK_MAX', 'SUMMARY_MAX', 'by', 'kind', 'who']);
  });
  it('the census bites: a message built any other way is refused (the review\'s two planted throws among them)', () => {
    for (const planted of [
      'throw new TypeError(`entryOf: the detail does not fit ${kind}: ${JSON.stringify(detail)}`, { cause: detail });',
      'throw new TypeError(\'readEventsOf needs the read route: \' + JSON.stringify(after));',
      'throw new TypeError(message);',
      'throw err;',
      'throw new TypeError(`a ${after.words}`);',
      'throw new TypeError(\'one\', detail);',
      'throw Object.assign(new Error(\'x\'), { detail });',
      'throw new TypeError(String(detail));',
    ]) expect(throwsIn(planted)[0].names, planted).toBeNull();
    expect(throwsIn('throw new TypeError(`a ${kind}`);')[0].names).toEqual(['kind']);
    expect(throwsIn('throw new TypeError(\'plain\');')[0].names).toEqual([]);
  });
});

/** The files under api/ that name `word` (a plain text search, comments included). */
function execGrep(word) {
  const out = [];
  const walk = (dir) => {
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (d.name.startsWith('.') || d.name === 'node_modules') continue;
      const abs = path.join(dir, d.name);
      if (d.isDirectory()) walk(abs);
      else if (/\.[cm]?jsx?$/.test(d.name) && readFileSync(abs, 'utf8').includes(word)) out.push(path.relative(REPO, abs).split(path.sep).join('/'));
    }
  };
  walk(path.join(REPO, 'api'));
  return out.sort();
}
