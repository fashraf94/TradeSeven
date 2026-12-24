// api/_utils/sharedResearch/store.spend.test.js
//
// The research form's four writers on the player's ledger (beta task 2.3, session 2), on the race double
// (mandateFakeFirestore: buffered writes, atomic commits) with every transaction logged and held to the server SDK's
// rule that no read follows a write (which the double does not keep). What is held:
//   - beginStep reserves the step's maximum after every read and check and before its first write; a refusal (no room,
//     a stop, a full open list, a ledger not as written, a failed read of the switch) throws the player's answer and
//     writes nothing: no quota, no lastStep, no operation, no ledger; a replay never reserves; startedAt is written once,
//     and the operation's id is the session's, the step's and that start time's;
//   - recordStep, recordRead and failStep make ONE ledger call each, after the entries' reads and before the first
//     write; a builder that throws still counts its gap and never changes the ledger; a settlement the ledger refuses
//     never fails the write and never counts a gap; failStep releases, settles the search, settles the call, or leaves
//     the reservation open, as the go's item 5 says; a failStep that finds the step no longer its own still closes
//     the reservation its own attempt made (review SB-1, SD-7);
//   - closeThrownFormStep (review SA-1, SB-2) closes the reservation of a request that threw before a writer took the
//     step, by what it had started, in its own transaction that writes nothing but the ledger;
//   - given no `spend`, no writer reads or writes anything under playerSpend.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeMandateFakeDb } from '../__testsupport__/mandateFakeFirestore.js';
import { beginStep, recordStep, recordRead, failStep, closeThrownFormStep } from './store.js';
import { formSpendOpIdOf } from './formSpend.js';
import { formDocs, sessionIdOf } from '../ideaPlans/__fixtures__/planForms.js';
import { formReadOf, failedFormStep } from './form.js';
import { formRouteOf } from './formRoute.js';
import { exchangeOf } from './session.js';
import { gameUniverse } from './companies.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { stepEventsOf, failedStepEventsOf, readEventsOf, IDEA_EVENTS_COLLECTION } from '../ideaEvents/model.js';
import { FORM_SHAPE, FORM_INTENT } from '../../../src/constants/sharedResearch.js';
import { reservePlayerSpend } from '../playerSpend/store.js';
import { OPEN_MAX, SEARCH_SET_ASIDE_USD } from '../playerSpend/limits.js';
import { usdOf, incurredChargeNanos } from '../playerSpend/money.js';
import { ledgerWith, lineLimit, reserveLimit, argsOf, priced } from '../playerSpend/__fixtures__/spendFixtures.js';

const UID = 'u1';
const NOW = '2026-12-17T15:00:00.000Z';
const LATER = '2026-12-17T15:01:00.000Z';
const S = sessionIdOf(81);
const STEP = '9a8b7c6d-5e4f-4a3b-8c2d-000000000001';
const READ = '9a8b7c6d-5e4f-4a3b-8c2d-000000000100';
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const USAGE = { input: 8000, output: 900 };
const TURN = { ok: true, output: null, usage: USAGE, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03 };
/** A read's call within the read's own ceilings (7,894 tokens in, 300 out; formSpend.test.js), as a read's call is. */
const READ_USAGE = { input: 1200, output: 120 };
const READ_TURN = { ...TURN, usage: READ_USAGE, elapsedMs: 400, costUsd: 0.0036 };
const SEARCH = { items: [], costDollars: 0.005, elapsedMs: 300, readAt: NOW };
const TALLY = { calls: 1, costDollars: 0.005, elapsedMs: 300 };
const LEDGER = `playerSpend/${UID}`;
const SWITCH = 'playerSpendConfig/switch';
const opIdOf = (stepId = STEP, attempt = NOW) => formSpendOpIdOf({ sessionId: S, stepId, attempt });
const opPath = (stepId = STEP, attempt = NOW) => `${LEDGER}/ops/${opIdOf(stepId, attempt)}`;
const isSpend = (p) => typeof p === 'string' && p.startsWith('playerSpend');
const isEvent = (p) => typeof p === 'string' && p.startsWith(`${IDEA_EVENTS_COLLECTION}/`);
/** What the settled step cost, as the ledger charges it: the usage priced, and the search at its reported cost. */
const charged = ({ usage = USAGE, search = 0.005 } = {}) => usdOf(priced({ inputTokens: usage.input, outputTokens: usage.output }) + (search === null ? 0 : incurredChargeNanos(search)));

/** The server SDK's rule, which the double does not keep: in one transaction, no read after a write. */
const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
/**
 * The double, each transaction's operations logged in order (one list per attempt, each [op, path]) and held to the
 * SDK's rule. `failGet`: a path whose read rejects, as a read the store could not answer.
 */
function logged(db, { failGet = null, failCode = 14, failMessage = 'UNAVAILABLE: the read failed' } = {}) {
  const txs = [];
  return {
    txs,
    _get: (p) => db._get(p),
    _store: db._store,
    collection: (...a) => db.collection(...a),
    doc: (...a) => db.doc(...a),
    runTransaction: (fn, opts) => db.runTransaction((tx) => {
      const ops = [];
      txs.push(ops);
      return fn({
        get: (ref) => {
          if (ops.some(([op]) => op !== 'get')) throw new Error(READ_AFTER_WRITE);
          ops.push(['get', ref.path]);
          if (failGet && ref.path === failGet) return Promise.reject(Object.assign(new Error(failMessage), failCode === null ? {} : { code: failCode }));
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
/**
 * A database whose every transaction fails as a store's write does: at once, or after `afterMs` of real time. The
 * failure's message names the player's ledger, as a store's message can. `settled` ends once the failure was handed on.
 */
function failingDb(inner, { afterMs = 0 } = {}) {
  let ended;
  const settled = new Promise((r) => { ended = r; });
  const failure = () => Object.assign(new Error(`UNAVAILABLE: the write of ${LEDGER} failed`), { code: 14 });
  return {
    ...inner,
    settled,
    runTransaction: () => new Promise((_, reject) => {
      const go = () => { reject(failure()); ended(); };
      if (afterMs) setTimeout(go, afterMs); else go();
    }),
  };
}
/** Every stored document, by path, as JSON. */
const snapshotOf = (db) => JSON.stringify([...db._store.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, e]) => [p, e.data]));
/** A transaction's ledger calls: each one reads the ledger once, so its reads of the ledger are its calls. */
const ledgerCallsIn = (ops) => ops.filter(([op, p]) => op === 'get' && p === LEDGER).length;
/** In one transaction: every read before every write; the ledger's reads after every other read; its writes first. */
function expectLedgerOrder(ops) {
  const firstWrite = ops.findIndex(([op]) => op !== 'get');
  const reads = ops.slice(0, firstWrite === -1 ? ops.length : firstWrite);
  expect(ops.slice(reads.length).filter(([op]) => op === 'get'), JSON.stringify(ops)).toEqual([]);
  const firstLedgerRead = reads.findIndex(([, p]) => isSpend(p));
  expect(firstLedgerRead, JSON.stringify(ops)).toBeGreaterThan(-1);
  // the writer's own reads and the entries' reads all come before the ledger's
  expect(reads.slice(firstLedgerRead).filter(([, p]) => !isSpend(p)), JSON.stringify(ops)).toEqual([]);
  // and the ledger's writes are the transaction's first writes
  const writes = ops.slice(reads.length);
  const lastLedgerWrite = writes.map(([, p]) => isSpend(p)).lastIndexOf(true);
  expect(writes.slice(0, lastLedgerWrite + 1).every(([, p]) => isSpend(p)), JSON.stringify(ops)).toBe(true);
}
async function linesOf(fn) {
  const lines = [];
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, args.join(' ')]); }));
  try { return { out: await fn(), lines }; } finally { for (const s of spies) s.mockRestore(); }
}
afterEach(() => { vi.restoreAllMocks(); });

const fillSpend = { kindOf: () => 'fill' };
const readSpend = { kindOf: () => 'read' };
const begin = (db, { stepId = STEP, spend = fillSpend, uid = UID, nowIso = NOW } = {}) => beginStep(db, { uid, sessionId: S, stepId, intent: FORM_INTENT, nowIso, shape: FORM_SHAPE, spend });
const stepDb = (seed = {}) => logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }), ...seed }));
const readDb = (seed = {}) => logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'no_choice' }), ...seed }));

const STEP_EXCHANGE = exchangeOf({ who: 'partner', kind: 'step', text: 'Nothing new was found.', at: LATER, stepId: STEP, intent: FORM_INTENT, findingIds: [] });
const stepBuilder = (session, after) => stepEventsOf({
  userId: UID, session, after, kind: 'fill', stepId: STEP, attempt: session.lastStep.startedAt, at: LATER, turn: TURN, retrieval: TALLY, query: 'Deere orders',
  checked: { removedSentences: [], linkChecks: [] },
});
const throwing = () => { throw new Error('test: the builder threw'); };
/** A closer's spend: the attempt its request began is NOW unless a row says otherwise. */
const closing = (spend) => (spend ? { attempt: NOW, ...spend } : null);
const record = (db, { spend = { turn: TURN, search: SEARCH }, events = stepBuilder } = {}) => recordStep(db, {
  uid: UID, sessionId: S, stepId: STEP, findings: [], summary: null, expectedRev: 0, turn: { elapsedMs: 900, usage: USAGE }, partnerExchange: STEP_EXCHANGE,
  retrieval: TALLY, query: 'Deere orders', nowIso: LATER, formUpdate: (f) => ({ ...f, stepsUsed: f.stepsUsed + 1 }), events, spend: closing(spend),
});
const failBuilder = (session, after) => failedStepEventsOf({
  userId: UID, session, after, kind: 'fill', stepId: STEP, attempt: session.lastStep.startedAt, at: LATER, reason: 'model_error_529', turn: TURN, retrieval: TALLY,
});
const fail = (db, { spend, events = failBuilder, reason = 'model_error_529', refundCall = false, deadlineMs } = {}) => failStep(db, {
  uid: UID, sessionId: S, stepId: STEP, reason, nowIso: LATER, refundCall, ...(deadlineMs ? { deadlineMs } : {}),
  formFailed: (f) => failedFormStep(f, { step: { stepId: STEP, pass: 2, kind: 'fill', searched: true, calls: 1, failed: reason, costUsd: 0.035, elapsedMs: 900, at: LATER }, nowIso: LATER }),
  events, spend: closing(spend),
});
const names = { ...GAME_COMPANY_NAMES };
const readOf = (f) => formReadOf(f, { ...formRouteOf({ sentence: f.input.text, turn: { ...TURN, output: { reading: 'idea', area: null, company: null, noneKind: null, plain: 'An idea.' } }, universe: gameUniverse }), stepId: READ, calls: 1, costUsd: 0.001, elapsedMs: 400, at: LATER }, { names, nowIso: LATER });
const read = (db, { turn = READ_TURN, events = (s, after) => readEventsOf({ userId: UID, session: s, after, stepId: READ, attempt: s.lastStep.startedAt, at: LATER, turn, elapsedMs: 400 }) } = {}) => recordRead(db, {
  uid: UID, sessionId: S, stepId: READ, turn: turn ? { ok: true, elapsedMs: 400, usage: turn.usage } : null, partnerExchange: null, refundCall: turn === null, nowIso: LATER,
  formUpdate: readOf, events, spend: { turn, attempt: NOW },
});

describe('the strict wrapper keeps the server SDK\'s rule (the go\'s proof: a read after a write fails)', () => {
  it('a transaction that writes, then reads, fails; nothing it wrote is kept', async () => {
    const db = stepDb();
    const before = snapshotOf(db);
    await expect(db.runTransaction(async (tx) => {
      tx.set(db.doc('scratch/a'), { a: 1 });
      await tx.get(db.doc(LEDGER));
    })).rejects.toThrow(READ_AFTER_WRITE);
    expect(snapshotOf(db)).toBe(before);
  });
});

describe('beginStep reserves the step (the go\'s items 1, 3 and 7)', () => {
  it('after every read and check, before the first write: the switch, the ledger and the operation read, then the operation created and the ledger set, then the quota and the session', async () => {
    const db = stepDb();
    const begun = await begin(db);
    expect(begun.replay).toBe(false);
    const [ops] = db.txs;
    expect(ops).toEqual([
      ['get', `sharedResearchSessions/${S}`], ['get', `researchWork/sr_${S}`], ['get', 'sharedResearchQuota/_global'], ['get', `sharedResearchQuota/${UID}`],
      ['get', SWITCH], ['get', LEDGER], ['get', opPath()],
      ['create', opPath()], ['set', LEDGER],
      ['set', `sharedResearchQuota/${UID}`], ['set', 'sharedResearchQuota/_global'], ['update', `sharedResearchSessions/${S}`],
    ]);
    expectLedgerOrder(ops);
    expect(db._get(opPath())).toMatchObject({ opId: opIdOf(), uid: UID, sessionId: S, line: 'research_forms', purpose: 'form_fill', state: 'reserved', reservedAt: NOW, searches: { count: 1 } });
    expect(Object.keys(db._get(LEDGER).open)).toEqual([opIdOf()]);
    // startedAt is the begin's own time, written once; the operation's id is built from it
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ stepId: STEP, status: 'running', startedAt: NOW });
  });

  it('the read reserves as a read: its own purpose and maximum, no search', async () => {
    const db = readDb();
    await begin(db, { stepId: READ, spend: readSpend });
    expect(db._get(opPath(READ))).toMatchObject({ purpose: 'form_read', searches: { count: 0 }, model: { maxOutputTokens: 300, attempts: 2 } });
  });

  it('a replay (the same step id, completed) never reserves: no ledger read, no ledger write', async () => {
    const db = stepDb();
    await begin(db);
    await record(db);
    const before = snapshotOf(db);
    const again = await begin(db, { nowIso: LATER });
    expect(again.replay).toBe(true);
    expect(db.txs.at(-1).filter(([, p]) => isSpend(p))).toEqual([]);
    expect(snapshotOf(db)).toBe(before);
    expect(db._get(`sharedResearchSessions/${S}`).lastStep.startedAt).toBe(NOW);
  });

  it('the same step still running: refused step_in_flight before any ledger read; startedAt untouched', async () => {
    const db = stepDb();
    await begin(db);
    await expect(begin(db, { nowIso: '2026-12-17T15:00:01.000Z' })).rejects.toMatchObject({ status: 409, code: 'step_in_flight' });
    expect(db.txs.at(-1).filter(([, p]) => isSpend(p))).toEqual([]);
    expect(db._get(`sharedResearchSessions/${S}`).lastStep.startedAt).toBe(NOW);
  });

  it('a failed step run again: a new reservation under its new start time; the first, closed, is not touched', async () => {
    const db = stepDb();
    await begin(db);
    await linesOf(() => fail(db, { spend: { turn: null, search: null }, reason: 'deadline', refundCall: true }));
    const first = JSON.stringify(db._get(opPath()));
    await begin(db, { nowIso: LATER });
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ stepId: STEP, status: 'running', startedAt: LATER });
    expect(db._get(opPath(STEP, LATER))).toMatchObject({ state: 'reserved', reservedAt: LATER });
    expect(JSON.stringify(db._get(opPath()))).toBe(first);
    expect(opIdOf(STEP, LATER)).not.toBe(opIdOf());
  });

  it('another player\'s session: refused as not found, before any ledger read (the uid is the owner-checked one)', async () => {
    const db = stepDb();
    await expect(begin(db, { uid: 'u2' })).rejects.toMatchObject({ status: 404, code: 'session_not_found' });
    expect(db.txs.flat().filter(([, p]) => isSpend(p))).toEqual([]);
  });

  const full = async (db) => {
    for (let i = 0; i < OPEN_MAX; i += 1) {
      const r = await db.runTransaction((tx) => reservePlayerSpend(tx, db, argsOf({ opId: `o${i}`, nowIso: NOW, searches: 0, model: { ...argsOf().model, attempts: 1 } })));
      expect(r.ok).toBe(true);
    }
  };
  it.each([
    ['no room left this month', { [LEDGER]: ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit, reserveLimit] }) }, null, { status: 429, code: 'month_limit', spendRefusal: 'month_limit' }],
    ['the switch stopped', { [SWITCH]: { paidCalls: 'stopped' } }, null, { status: 503, code: 'research_paused', spendRefusal: 'paid_calls_stopped' }],
    ['the switch malformed', { [SWITCH]: { paidCalls: 'runing' } }, null, { status: 503, code: 'research_paused', spendRefusal: 'paid_calls_stopped' }],
    ['the ledger not as written', { [LEDGER]: { ...ledgerWith({}), uid: 'u2' } }, null, { status: 503, code: 'research_paused', spendRefusal: 'spend_state_invalid' }],
    ['the open list full', {}, full, { status: 409, code: 'step_in_flight', spendRefusal: 'open_full' }],
  ])('%s: refused with the player\'s answer, and nothing written (no quota, no lastStep, no operation, no ledger)', async (_, seed, setup, refusal) => {
    const db = stepDb(seed);
    if (setup) await setup(db);
    const before = snapshotOf(db);
    const { out, lines } = await linesOf(() => begin(db).then(() => null, (e) => e));
    expect(out).toMatchObject(refusal);
    expect(snapshotOf(db)).toBe(before);
    expect(db.txs.at(-1).filter(([op]) => op !== 'get')).toEqual([]);
    // the ledger logged its refusal, with its code and no figure
    expect(lines.filter(([, l]) => /PLAYER_SPEND_REFUSED|PLAYER_SPEND_STATE_INVALID/.test(l))).toHaveLength(1);
    expect(lines.map(([, l]) => l).join('\n')).not.toMatch(/\$|\d+\.\d+/);
  });

  it('a read of the switch that fails: refused with the research_paused line, never run, nothing written, one line logged', async () => {
    const db = logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }) }), { failGet: SWITCH });
    const before = snapshotOf(db);
    const { out, lines } = await linesOf(() => begin(db).then(() => null, (e) => e));
    expect(out).toMatchObject({ status: 503, code: 'research_paused', spendRefusal: 'read_failed' });
    expect(snapshotOf(db)).toBe(before);
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_READ_FAILED'))).toHaveLength(1);
    // by its session, the failure's name and code: no player id, and no message (the follow-up of 24 Dec 2026 to plans
    // from a direction)
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_READ_FAILED'))).toEqual([['error', `[shared-research] PLAYER_SPEND_READ_FAILED beginStep ${S}: Error 14; the step is refused, never run`]]);
  });

  it('the SDK\'s one codeless read failure (a document the store never sent back) is a failed read too: the research_paused line (review SD-16)', async () => {
    const db = logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }) }), { failGet: SWITCH, failCode: null, failMessage: `Did not receive document for "${SWITCH}".` });
    const before = snapshotOf(db);
    const { out, lines } = await linesOf(() => begin(db).then(() => null, (e) => e));
    expect(out).toMatchObject({ status: 503, code: 'research_paused', spendRefusal: 'read_failed' });
    expect(snapshotOf(db)).toBe(before);
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_READ_FAILED'))).toHaveLength(1);
    // a failure with no code is logged by its name alone; its message, which names a document, is not printed (the
    // follow-up of 24 Dec 2026 to plans from a direction)
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_READ_FAILED'))).toEqual([['error', `[shared-research] PLAYER_SPEND_READ_FAILED beginStep ${S}: Error; the step is refused, never run`]]);
    expect(lines.some(([, l]) => l.includes('Did not receive document'))).toBe(false);
    // the installed SDK throws exactly that message (fix check: the row's own string is not proof)
    // found as Node finds the package from here: the nearest node_modules above this file (a worktree runs its parent's).
    // Read as a file, never loaded: the event census (ideaEvents/read.test.js) refuses a module loader in a test that
    // names its folder
    let sdk = null;
    for (let d = path.dirname(fileURLToPath(import.meta.url)); !sdk; d = path.dirname(d)) {
      const f = path.join(d, 'node_modules', '@google-cloud', 'firestore', 'build', 'src', 'document-reader.js');
      if (existsSync(f)) sdk = f;
      else if (path.dirname(d) === d) break;
    }
    expect(sdk).not.toBeNull();
    expect(readFileSync(sdk, 'utf8')).toContain('throw new Error(`Did not receive document for "${docRef.path}".`);');
    // the message alone, anywhere but its start, is not it
    const a = logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }) }), { failGet: SWITCH, failCode: null, failMessage: `a fault: Did not receive document for "${SWITCH}".` });
    const err = await linesOf(() => begin(a).then(() => null, (e) => e));
    expect(err.out.sharedResearch).toBeUndefined();
  });

  it('a throw that is not the store\'s is a fault in the code, not the research_paused line: it stays as thrown, and nothing is written', async () => {
    // a read that rejects with no store code
    const a = logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }) }), { failGet: SWITCH, failCode: null });
    const before = snapshotOf(a);
    const out = await linesOf(() => begin(a).then(() => null, (e) => e));
    expect(out.out).toBeInstanceOf(Error);
    expect(out.out.sharedResearch).toBeUndefined();
    expect(out.out.message).toBe('UNAVAILABLE: the read failed');
    expect(snapshotOf(a)).toBe(before);
    // a kind the form has no reservation for
    const b = stepDb();
    const err = await begin(b, { spend: { kindOf: () => null } }).then(() => null, (e) => e);
    expect(err).toBeInstanceOf(TypeError);
    expect(err.sharedResearch).toBeUndefined();
    expect([...b._store.keys()].filter(isSpend)).toEqual([]);
  });

  it('a store error that is not the reservation\'s (the session\'s read, coded) stays as thrown: never the research_paused line (review SC-5)', async () => {
    const db = logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }) }), { failGet: `sharedResearchSessions/${S}` });
    const before = snapshotOf(db);
    const err = await begin(db).then(() => null, (e) => e);
    expect(err).toMatchObject({ code: 14, message: 'UNAVAILABLE: the read failed' });
    expect(err.sharedResearch).toBeUndefined();
    expect(err.spendRefusal).toBeUndefined();
    expect(snapshotOf(db)).toBe(before);
    // and on a step with no spend (any other shape), a coded failure of its own reads stays as thrown too
    const other = logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }) }), { failGet: 'sharedResearchQuota/_global' });
    const err2 = await begin(other, { spend: null }).then(() => null, (e) => e);
    expect(err2).toMatchObject({ code: 14 });
    expect(err2.sharedResearch).toBeUndefined();
  });

  it('a refusal before the reservation (a closed session) reads no ledger', async () => {
    const db = logged(makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete', status: 'closed' }) }));
    await expect(begin(db)).rejects.toMatchObject({ status: 404 });
    expect(db.txs.flat().filter(([, p]) => isSpend(p))).toEqual([]);
  });
});

describe('recordStep settles the step (the go\'s items 4 and 6)', () => {
  it('ONE ledger call, after the entries\' reads and before the first write; settled at the real charge; the entries kept', async () => {
    const db = stepDb();
    await begin(db);
    await record(db);
    const ops = db.txs.at(-1);
    expectLedgerOrder(ops);
    expect(ledgerCallsIn(ops)).toBe(1);
    expect(ops.filter(([op, p]) => op !== 'get' && isSpend(p))).toEqual([['update', opPath()], ['set', LEDGER]]);
    // the entries were read before the ledger
    expect(ops.findIndex(([, p]) => isEvent(p))).toBeLessThan(ops.findIndex(([, p]) => isSpend(p)));
    expect(db._get(opPath())).toMatchObject({ state: 'settled', closedBy: 'settle', chargeUsd: charged(), attemptsMade: 1 });
    expect(db._get(LEDGER).open).toEqual({});
    expect([...db._store.keys()].filter(isEvent)).toHaveLength(1);
    // entries keep their shape: no spend field on an entry
    for (const p of [...db._store.keys()].filter(isEvent)) expect(JSON.stringify(db._get(p))).not.toMatch(/spend|chargeUsd|maxUsd/i);
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ startedAt: NOW, status: 'completed' });
  });

  it('a search whose cost is not known is charged its set-aside; a retried call, the first attempt at its maximum', async () => {
    const db = stepDb();
    await begin(db);
    await record(db, { spend: { turn: { ...TURN, attempts: 2 }, search: { error: 'timeout' } } });
    const op = db._get(opPath());
    expect(op).toMatchObject({ state: 'settled', attemptsMade: 2 });
    expect(op.chargeUsd).toBeGreaterThan(charged({ search: null }));
  });

  it('a builder that throws: one gap counted on the session, and the ledger settled as without it (a builder never changes the ledger)', async () => {
    const a = stepDb();
    await begin(a);
    await linesOf(() => record(a, { events: throwing }));
    const b = stepDb();
    await begin(b);
    await record(b);
    expect(a._get(`sharedResearchSessions/${S}`).eventGaps).toBe(1);
    expect(a._get(opPath())).toEqual(b._get(opPath()));
    expect(a._get(LEDGER)).toEqual(b._get(LEDGER));
    expectLedgerOrder(a.txs.at(-1));
  });

  it('closed by the attempt its request began: a stale run and its rerun each settle their own reservation (review SB-1)', async () => {
    const db = stepDb();
    await begin(db);
    const RERUN = '2026-12-17T15:00:40.000Z'; // past the running step's stale window: the same step id is admitted again
    await begin(db, { nowIso: RERUN });
    expect(db._get(`sharedResearchSessions/${S}`).lastStep.startedAt).toBe(RERUN);
    // the first request ends: its own reservation is settled, the rerun's left as it is (the first request's result
    // lands on the step the rerun began, as on main)
    await record(db);
    expect(db._get(opPath())).toMatchObject({ state: 'settled' });
    expect(db._get(opPath(STEP, RERUN))).toMatchObject({ state: 'reserved' });
    // the rerun ends: its save is refused (the step no longer runs), and its failure write, which leaves the step as it
    // is, still settles the rerun's own reservation by its own attempt; nothing else is written
    await expect(record(db, { spend: { turn: TURN, search: SEARCH, attempt: RERUN } })).rejects.toMatchObject({ status: 409, code: 'step_in_flight' });
    const session = JSON.stringify(db._get(`sharedResearchSessions/${S}`));
    await linesOf(() => fail(db, { spend: { turn: TURN, search: SEARCH, attempt: RERUN } }));
    expect(db._get(opPath(STEP, RERUN))).toMatchObject({ state: 'settled', chargeUsd: charged() });
    expect(db._get(LEDGER).open).toEqual({});
    expect(JSON.stringify(db._get(`sharedResearchSessions/${S}`))).toBe(session);
    const ops = db.txs.at(-1);
    expect(ledgerCallsIn(ops)).toBe(1);
    expect(ops.filter(([op, p]) => op !== 'get' && !isSpend(p))).toEqual([]);
  });

  it('the rerun finished first: the first request\'s late failStep closes its own reservation at its own usage, never the rerun\'s (fix check M12)', async () => {
    const db = stepDb();
    await begin(db);
    const RERUN = '2026-12-17T15:00:40.000Z';
    await begin(db, { nowIso: RERUN });
    await record(db, { spend: { turn: TURN, search: SEARCH, attempt: RERUN } });
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ status: 'completed', startedAt: RERUN });
    const rerunOp = JSON.stringify(db._get(opPath(STEP, RERUN)));
    const OWN = { input: 2_000, output: 100 };
    await linesOf(() => fail(db, { spend: { turn: { ...TURN, usage: OWN }, search: SEARCH, attempt: NOW } }));
    expect(db._get(opPath())).toMatchObject({ state: 'settled', chargeUsd: charged({ usage: OWN }) });
    expect(JSON.stringify(db._get(opPath(STEP, RERUN)))).toBe(rerunOp);
    expect(db._get(LEDGER).open).toEqual({});
  });

  it('the same, with the first request\'s usage unknown: its reservation is left open, as item 5 says, never settled (fix check M13)', async () => {
    const db = stepDb();
    await begin(db);
    const RERUN = '2026-12-17T15:00:40.000Z';
    await begin(db, { nowIso: RERUN });
    await record(db, { spend: { turn: TURN, search: SEARCH, attempt: RERUN } });
    await linesOf(() => fail(db, { spend: { turn: { ...TURN, ok: false, usage: null }, search: SEARCH, attempt: NOW } }));
    expect(db._get(opPath())).toMatchObject({ state: 'reserved' });
    expect(Object.keys(db._get(LEDGER).open)).toHaveLength(1);
  });

  it('a closer handed no attempt leaves the reservation open: one line logged, the step recorded as before', async () => {
    const db = stepDb();
    await begin(db);
    const { lines } = await linesOf(() => record(db, { spend: { turn: TURN, search: SEARCH, attempt: null } }));
    expect(db._get(opPath())).toMatchObject({ state: 'reserved' });
    expect(db._get(`sharedResearchSessions/${S}`).lastStep.status).toBe('completed');
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_NOT_CLOSED'))).toHaveLength(1);
    // by its session and its step, with no player id (the follow-up of 24 Dec 2026 to plans from a direction)
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_NOT_CLOSED'))).toEqual([['error', `[shared-research] PLAYER_SPEND_NOT_CLOSED ${S} ${STEP}: no attempt to find its reservation by; left open`]]);
    expect(db.txs.at(-1).filter(([, p]) => isSpend(p))).toEqual([]);
  });

  it('a settlement the ledger refuses (no reservation was made): the step is recorded as without the ledger, no gap counted, one line logged', async () => {
    const db = stepDb();
    await begin(db, { spend: null });
    const { lines } = await linesOf(() => record(db));
    expect(db._get(`sharedResearchSessions/${S}`).lastStep.status).toBe('completed');
    expect(db._get(`sharedResearchSessions/${S}`).eventGaps ?? 0).toBe(0);
    expect([...db._store.keys()].filter(isSpend)).toEqual([]);
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_REFUSED'))).toHaveLength(1);
  });
});

describe('recordRead settles or releases the read', () => {
  it('a read that made its call: settled at its usage, after the entries\' reads, before the first write', async () => {
    const db = readDb();
    await begin(db, { stepId: READ, spend: readSpend });
    await read(db);
    expectLedgerOrder(db.txs.at(-1));
    expect(ledgerCallsIn(db.txs.at(-1))).toBe(1);
    expect(db._get(opPath(READ))).toMatchObject({ state: 'settled', chargeUsd: charged({ usage: READ_USAGE, search: null }), chargeAboveReservation: null });
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ stepId: READ, status: 'completed', startedAt: NOW });
  });
  it('a read whose usage is above its own ceilings (as no read is): recorded as charged, flagged, one line logged (choice A)', async () => {
    const db = readDb();
    await begin(db, { stepId: READ, spend: readSpend });
    const { lines } = await linesOf(() => read(db, { turn: TURN }));
    expect(db._get(opPath(READ))).toMatchObject({ state: 'settled', chargeUsd: charged({ search: null }), chargeAboveReservation: expect.anything() });
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_CHARGE_ABOVE_RESERVATION'))).toHaveLength(1);
  });
  it('a settlement the ledger refuses (no reservation was made): the read is recorded as without the ledger, no gap counted, one line logged', async () => {
    const db = readDb();
    await begin(db, { stepId: READ, spend: null });
    const { lines } = await linesOf(() => read(db));
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ stepId: READ, status: 'completed' });
    expect(db._get(`sharedResearchSessions/${S}`).eventGaps ?? 0).toBe(0);
    expect([...db._store.keys()].filter(isSpend)).toEqual([]);
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_REFUSED'))).toHaveLength(1);
  });
  it('a builder that throws: one gap counted on the session, and the ledger settled as without it', async () => {
    const a = readDb();
    await begin(a, { stepId: READ, spend: readSpend });
    await linesOf(() => read(a, { events: throwing }));
    const b = readDb();
    await begin(b, { stepId: READ, spend: readSpend });
    await read(b);
    expect(a._get(`sharedResearchSessions/${S}`).eventGaps).toBe(1);
    expect(a._get(opPath(READ))).toEqual(b._get(opPath(READ)));
    expect(a._get(LEDGER)).toEqual(b._get(LEDGER));
    expectLedgerOrder(a.txs.at(-1));
  });
  it('a read that made no call: released at no charge', async () => {
    const db = readDb();
    await begin(db, { stepId: READ, spend: readSpend });
    await read(db, { turn: null });
    expect(db._get(opPath(READ))).toMatchObject({ state: 'released', chargeUsd: 0 });
    expect(db._get(LEDGER).open).toEqual({});
  });
});

describe('failStep closes the reservation as the go\'s item 5 says', () => {
  const failed = async (spend, opts = {}) => {
    const db = stepDb();
    await begin(db);
    await linesOf(() => fail(db, { spend, ...opts }));
    return db;
  };
  it('no model call and no search: released; the step\'s start time kept as beginStep wrote it', async () => {
    const db = await failed({ turn: null, search: null }, { reason: 'deadline', refundCall: true });
    expect(db._get(opPath())).toMatchObject({ state: 'released', chargeUsd: 0 });
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ stepId: STEP, status: 'failed', startedAt: NOW });
  });
  it('a search but no call: the search settled, never released', async () => {
    const db = await failed({ turn: null, search: SEARCH }, { reason: 'prompt_too_large', refundCall: true });
    expect(db._get(`sharedResearchSessions/${S}`).lastStep.startedAt).toBe(NOW);
    expect(db._get(opPath())).toMatchObject({ state: 'settled', chargeUsd: usdOf(incurredChargeNanos(0.005)) });
    expect(db._get(opPath()).chargeUsd).toBeGreaterThan(0);
  });
  it('a call with its usage known: settled at its charge', async () => {
    const db = await failed({ turn: { ...TURN, ok: false, reason: 'output_cut_off' }, search: SEARCH });
    expect(db._get(opPath())).toMatchObject({ state: 'settled', chargeUsd: charged() });
  });
  it('a call whose usage is not known (an abort, a model error): left open, for the sweep to charge its maximum', async () => {
    const db = await failed({ turn: { ...TURN, ok: false, reason: 'aborted', usage: null }, search: SEARCH });
    expect(db._get(opPath())).toMatchObject({ state: 'reserved' });
    expect(Object.keys(db._get(LEDGER).open)).toEqual([opIdOf()]);
    expect(db.txs.at(-1).filter(([, p]) => isSpend(p))).toEqual([]);
  });
  it('ONE ledger call, after the entries\' reads (and a refund\'s quota reads) and before the first write', async () => {
    for (const refundCall of [false, true]) {
      const db = await failed({ turn: null, search: SEARCH }, { refundCall, reason: 'prompt_too_large' });
      const ops = db.txs.at(-1);
      expectLedgerOrder(ops);
      expect(ledgerCallsIn(ops)).toBe(1);
    }
  });
  it('a builder that throws: the gap counted, the reservation closed as without it', async () => {
    const db = await failed({ turn: null, search: SEARCH }, { events: throwing, reason: 'prompt_too_large', refundCall: true });
    expect(db._get(`sharedResearchSessions/${S}`).eventGaps).toBe(1);
    expect(db._get(opPath())).toMatchObject({ state: 'settled' });
  });
  it('a failStep after the step\'s own save landed (its answer lost): the same settlement again is a replay, nothing written', async () => {
    const db = stepDb();
    await begin(db);
    await record(db);
    const before = snapshotOf(db);
    await linesOf(() => fail(db, { spend: { turn: TURN, search: SEARCH } }));
    expect(snapshotOf(db)).toBe(before);
    expect(ledgerCallsIn(db.txs.at(-1))).toBe(1);
  });
  it('a settlement the ledger refuses (no reservation was made): the failure is recorded as without the ledger, no gap counted, one line logged', async () => {
    const db = stepDb();
    await begin(db, { spend: null });
    const { out, lines } = await linesOf(() => fail(db, { spend: { turn: TURN, search: SEARCH } }));
    expect(out).toBe(true);
    expect(db._get(`sharedResearchSessions/${S}`).lastStep).toMatchObject({ stepId: STEP, status: 'failed' });
    expect(db._get(`sharedResearchSessions/${S}`).eventGaps ?? 0).toBe(0);
    expect([...db._store.keys()].filter(isSpend)).toEqual([]);
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_REFUSED'))).toHaveLength(1);
  });
  it('failStep itself failing (its write lost): the reservation stays open', async () => {
    const inner = stepDb();
    await begin(inner);
    const lost = { ...inner, runTransaction: () => Promise.reject(new Error('UNAVAILABLE: the write failed')) };
    await linesOf(() => fail(lost, { spend: { turn: null, search: null }, reason: 'deadline', refundCall: true }));
    expect(inner._get(opPath())).toMatchObject({ state: 'reserved' });
  });
  // The follow-up of 24 Dec 2026 to plans from a direction (the plan thread's second ruling on review QA-1). This write
  // touches the player's count and closes the ledger's step, so a store's message here can carry a path that holds the
  // player's id: the failure is logged by its name and its code.
  it('failStep itself failing is logged by the failure\'s name and its code: no message, which here names the player\'s ledger', async () => {
    const inner = stepDb();
    await begin(inner);
    const { out, lines } = await linesOf(() => fail(failingDb(inner), { spend: { turn: null, search: null }, reason: 'deadline', refundCall: true }));
    expect(out).toBe(false);
    expect(lines).toEqual([['error', '[shared-research] step failure not noted: Error 14']]);
    expect(inner._get(opPath())).toMatchObject({ state: 'reserved' });
  });
  it('a failStep whose write fails after its deadline: the late failure is logged the same way, by its name and its code', async () => {
    const inner = stepDb();
    await begin(inner);
    const { out, lines } = await linesOf(async () => {
      const db = failingDb(inner, { afterMs: 150 });
      const noted = await fail(db, { spend: { turn: null, search: null }, reason: 'deadline', refundCall: true, deadlineMs: 5 });
      // the write fails later than the deadline: wait for it, and for the line it logs, inside the capture
      await db.settled;
      await new Promise((r) => { setTimeout(r, 0); });
      return noted;
    });
    expect(out).toBe(false);
    expect(lines).toEqual([
      ['error', '[shared-research] step failure unconfirmed after 5 ms'],
      ['error', '[shared-research] late step-failure write failed: Error 14'],
    ]);
    expect(inner._get(opPath())).toMatchObject({ state: 'reserved' });
  });
});

describe('the close of a step whose request threw before a writer took it (review SA-1, SB-2)', () => {
  const SESSION = `sharedResearchSessions/${S}`;
  const close = (db, spend, { uid = UID } = {}) => closeThrownFormStep(db, { uid, sessionId: S, stepId: STEP, attempt: NOW, nowIso: LATER, spend });
  it.each([
    ['nothing started (a read failed before the search): released', { searched: false, search: null, called: false, turn: null }, { state: 'released', chargeUsd: 0 }, true],
    ['a search and no call: the search settled', { searched: true, search: SEARCH, called: false, turn: null }, { state: 'settled', chargeUsd: usdOf(incurredChargeNanos(0.005)), attemptsMade: 0 }, true],
    ['a search that threw before it answered: settled at its set-aside', { searched: true, search: null, called: false, turn: null }, { state: 'settled', searchChargeUsd: SEARCH_SET_ASIDE_USD, modelChargeUsd: 0 }, true],
    ['a call that returned with its usage known (a read failed after it): settled at the real charge', { searched: true, search: SEARCH, called: true, turn: TURN }, { state: 'settled', chargeUsd: charged() }, true],
    ['a call that threw before it returned: left open, for the sweep to charge its maximum', { searched: true, search: SEARCH, called: true, turn: null }, { state: 'reserved' }, false],
    ['a call whose usage is unknown: left open', { searched: true, search: SEARCH, called: true, turn: { ...TURN, ok: false, usage: null } }, { state: 'reserved' }, false],
  ])('%s', async (_, spend, want, closes) => {
    const db = stepDb();
    await begin(db);
    const session = JSON.stringify(db._get(SESSION));
    const txs = db.txs.length;
    const { out } = await linesOf(() => close(db, spend));
    expect(out).toBe(closes);
    expect(db._get(opPath())).toMatchObject(want);
    // the session (its step still running, as on main), the form, the entries and the counts exactly as they were
    expect(JSON.stringify(db._get(SESSION))).toBe(session);
    if (!closes) { expect(db.txs.length).toBe(txs); return; }
    const ops = db.txs.at(-1);
    expect(ops[0]).toEqual(['get', SESSION]);
    expectLedgerOrder(ops);
    expect(ledgerCallsIn(ops)).toBe(1);
    expect(ops.filter(([op, p]) => op !== 'get' && !isSpend(p))).toEqual([]);
  });
  it('never throws: a ledger read that fails leaves the reservation open and logs one line', async () => {
    const inner = makeMandateFakeDb({ 'agents/agent-1': AGENT, ...formDocs({ sessionId: S, kind: 'complete' }) });
    await begin(logged(inner));
    const { out, lines } = await linesOf(() => close(logged(inner, { failGet: LEDGER }), { searched: false, search: null, called: false, turn: null }));
    expect(out).toBe(false);
    expect(inner._get(opPath())).toMatchObject({ state: 'reserved' });
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_NOT_CLOSED'))).toHaveLength(1);
    // by its session and its step, the failure's name and code: no player id, and no message (the follow-up of 24 Dec
    // 2026 to plans from a direction). The ledger whose read failed here is the player's own document
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_NOT_CLOSED'))).toEqual([['error', `[shared-research] PLAYER_SPEND_NOT_CLOSED ${S} ${STEP}: the close of a thrown step failed; left open: Error 14`]]);
    expect(lines.some(([, l]) => l.includes(LEDGER) || l.includes('the read failed'))).toBe(false);
  });
  // The same ruling, for the close that fails after its deadline: this write closes the ledger's step
  it('a close whose write fails after its deadline: the late failure is logged by its name and its code, no message', async () => {
    const inner = stepDb();
    await begin(inner);
    const { out, lines } = await linesOf(async () => {
      const db = failingDb(inner, { afterMs: 150 });
      const closed = await closeThrownFormStep(db, { uid: UID, sessionId: S, stepId: STEP, attempt: NOW, nowIso: LATER, spend: { searched: false, search: null, called: false, turn: null }, deadlineMs: 5 });
      await db.settled;
      await new Promise((r) => { setTimeout(r, 0); });
      return closed;
    });
    expect(out).toBe(false);
    expect(lines).toEqual([
      ['error', '[shared-research] the close of a thrown step unconfirmed after 5 ms'],
      ['error', '[shared-research] late close of a thrown step failed: Error 14'],
    ]);
    expect(inner._get(opPath())).toMatchObject({ state: 'reserved' });
  });
  it('one attempt only, as failStep: its transaction is run with maxAttempts 1 (fix check M14)', () => {
    const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'store.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = src.slice(src.indexOf('export async function closeThrownFormStep('));
    const body = fn.slice(0, fn.indexOf('\n}\n'));
    expect(body.match(/runTransaction\(/g)).toHaveLength(1);
    expect(body).toMatch(/\}, \{ maxAttempts: 1 \}\);/);
  });
  it('another player\'s session: nothing under playerSpend read, nothing written', async () => {
    const db = stepDb();
    await begin(db);
    const before = snapshotOf(db);
    expect(await close(db, { searched: false, search: null, called: false, turn: null }, { uid: 'u2' })).toBe(false);
    expect(db.txs.at(-1).filter(([, p]) => isSpend(p))).toEqual([]);
    expect(snapshotOf(db)).toBe(before);
  });
});

describe('dark: given no spend, no writer reads or writes the ledger', () => {
  it('beginStep, recordStep, failStep and recordRead, each without spend: nothing under playerSpend read or written', async () => {
    const a = stepDb();
    await begin(a, { spend: null });
    await record(a, { spend: null });
    const b = stepDb();
    await begin(b, { spend: null });
    await linesOf(() => fail(b, { spend: null }));
    const c = readDb();
    await begin(c, { stepId: READ, spend: null });
    await recordRead(c, { uid: UID, sessionId: S, stepId: READ, turn: { ok: true, elapsedMs: 400, usage: USAGE }, partnerExchange: null, nowIso: LATER, formUpdate: readOf });
    for (const db of [a, b, c]) {
      expect(db.txs.flat().filter(([, p]) => isSpend(p))).toEqual([]);
      expect([...db._store.keys()].filter(isSpend)).toEqual([]);
    }
  });
});
