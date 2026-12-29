// api/_utils/plainLines/writers.test.js
//
// Plain plan ideas, Part B: THE TWO WRITERS (sharedResearch/store.js reservePlainLines and recordPlainLines) on the
// race double (mandateFakeFirestore: buffered writes, atomic commits) with the player's REAL ledger under them, every
// transaction logged and held to the server SDK's rule that no read follows a write. What is held:
//   - reservePlainLines makes ONE ledger call, after the session's read, and writes nothing of the session; a session
//     that is not the player's, or that the stage does not admit, reads no ledger and writes nothing; a ledger that
//     refuses writes nothing;
//   - recordPlainLines makes at most ONE ledger call (a settle, a release, or none), after the session's read and
//     before its one write; that write is ONE field of the session, `plainLines`: the form, its row, its step, its
//     dates and everything else stored today stay byte for byte;
//   - the money: the set-aside is the call's maximum; a call is charged at its real usage; a call whose usage is not
//     known is charged at the maximum; no call is charged nothing;
//   - the stage on the real writers, end to end, and that it runs once.
// Made-up forms only. The ledger's own modules are not imported here: its fixtures are.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeMandateFakeDb } from '../__testsupport__/mandateFakeFirestore.js';
import { reservePlainLines, recordPlainLines } from '../sharedResearch/store.js';
import { SESSIONS_COLLECTION } from '../sharedResearch/session.js';
import { MODELS, MODEL_PRICES } from '../sharedResearch/modelTurn.js';
import { ledgerWith, lineLimit, reserveLimit, priced, usd } from '../playerSpend/__fixtures__/spendFixtures.js';
import { runPlainStage } from './stage.js';
import { plainOpIdOf, plainReservationOf, PLAIN_SPEND_LINE } from './call.js';
import { PLAIN_LINES_SCHEMA, testHashOf, questionHashOf, writtenFor } from './lines.js';
import { STORED_TESTS, formOf } from './__fixtures__/forms.js';

const UID = 'u1';
const NOW = '2026-12-17T15:00:00.000Z';
const LATER = '2026-12-17T15:00:04.000Z';
const S = 'session-plain-1';
const STEP = 'step-plain-1';
const SESSION = `${SESSIONS_COLLECTION}/${S}`;
const LEDGER = `playerSpend/${UID}`;
const SWITCH = 'playerSpendConfig/switch';
const OP = plainOpIdOf({ sessionId: S, stepId: STEP, attempt: NOW });
const OP_PATH = `${LEDGER}/ops/${OP}`;
const isSpend = (p) => typeof p === 'string' && p.startsWith('playerSpend');
const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const USAGE = { input: 1234, output: 56 };

/** The server SDK's rule, which the double does not keep: in one transaction, no read after a write. */
const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
function logged(db) {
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
          return tx.get(ref);
        },
        create: (ref, d) => { ops.push(['create', ref.path]); return tx.create(ref, d); },
        set: (ref, d, o) => { ops.push(['set', ref.path]); return tx.set(ref, d, o); },
        update: (ref, d) => { ops.push(['update', ref.path, Object.keys(d)]); return tx.update(ref, d); },
        delete: (ref) => { ops.push(['delete', ref.path]); return tx.delete(ref); },
      });
    }, opts),
  };
}
const snapshotOf = (db) => JSON.stringify([...db._store.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, e]) => [p, e.data]));
const docOf = (db, p) => db._get(p)?.data ?? db._store.get(p)?.data ?? null;
/** A session as the finishing step left it: the form complete, its row, its last step, its dates. */
const sessionOf = (over = {}) => ({
  sessionId: S, userId: UID, status: 'open', shape: 'form', stepBudget: 6, stepsUsed: 3, createdAt: '2026-12-17T14:58:00.000Z', updatedAt: NOW,
  lastStep: { stepId: STEP, status: 'done', startedAt: NOW }, exchanges: [{ who: 'player', kind: 'ask', text: 'made-up words', at: NOW }],
  planRow: { day: '2026-12-17', at: NOW, symbol: 'ZNTB' }, form: formOf(), ...over,
});
const dbOf = (seed = {}) => logged(makeMandateFakeDb({ [SESSION]: sessionOf(), ...seed }));
const admitAll = () => true;
const reserve = (db, over = {}) => reservePlainLines(db, { uid: UID, sessionId: S, opId: OP, nowIso: NOW, reservation: plainReservationOf(), admit: admitAll, ...over });
const PLAIN = Object.freeze({ schema: PLAIN_LINES_SCHEMA, state: 'done', test: { shown: LINE }, question: { shown: ASKED } });
const record = (db, over = {}) => recordPlainLines(db, { uid: UID, sessionId: S, opId: OP, nowIso: LATER, close: null, build: () => PLAIN, ...over });
const SETTLE = { close: 'settle', attempts: [{ inputTokens: USAGE.input, outputTokens: USAGE.output }], searches: [] };
/**
 * What the ledger sets aside for one call, and charges a call whose usage is not known: every input token of the
 * set-aside's ceiling at the price table's DEAREST input rate (a 5-minute cache write, 1.25 times the base rate; the
 * ledger's rule for every paid call, practiceField/spend.js maxCallChargeMicros), every output token at the output rate.
 */
const DEAREST_INPUT = 1.25;
const MOST = (() => {
  const { model } = plainReservationOf();
  const price = MODEL_PRICES[model.id];
  return (model.maxInputTokens * price.inputPerMTok * DEAREST_INPUT + model.maxOutputTokens * price.outputPerMTok) / 1e6;
})();
const monthOf = (db) => docOf(db, LEDGER)?.current ?? null;
async function quiet(fn) {
  const lines = [];
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, args.join(' ')]); }));
  try { return { out: await fn(), lines }; } finally { for (const s of spies) s.mockRestore(); }
}
afterEach(() => { vi.restoreAllMocks(); });

describe('reservePlainLines: the call\'s money is set aside, in one transaction, and nothing of the session is written', () => {
  it('one transaction: the session is read, then the ledger; every write is the ledger\'s own', async () => {
    const db = dbOf();
    const before = JSON.stringify(docOf(db, SESSION));
    expect(await reserve(db)).toEqual({ ok: true });
    expect(db.txs).toHaveLength(1);
    const [ops] = db.txs;
    expect(ops[0]).toEqual(['get', SESSION]);
    expect(ops.filter(([op, p]) => op === 'get' && !isSpend(p))).toEqual([['get', SESSION]]);
    expect(ops.filter(([op, p]) => op === 'get' && p === LEDGER)).toHaveLength(1);
    const writes = ops.filter(([op]) => op !== 'get');
    expect(writes.map(([op, p]) => [op, p])).toEqual([['create', OP_PATH], ['set', LEDGER]]);
    expect(JSON.stringify(docOf(db, SESSION))).toBe(before);
  });
  it('what is set aside: the call\'s maximum, on the research form\'s line, under the call\'s own name', async () => {
    const db = dbOf();
    await reserve(db);
    const op = docOf(db, OP_PATH);
    expect(op).toMatchObject({ line: PLAIN_SPEND_LINE, purpose: 'plain_lines', sessionId: S });
    expect(JSON.stringify(op)).toContain(MODELS.step);
    const month = monthOf(db);
    expect(month.lines[PLAIN_SPEND_LINE].reservations).toBe(1);
    expect(Number(month.reservedUsd ?? month.lines[PLAIN_SPEND_LINE].reservedUsd)).toBeCloseTo(MOST, 6);
    expect(MOST).toBeCloseTo(0.027995, 6);
  });
  it.each([
    ['another player\'s session', { [SESSION]: sessionOf({ userId: 'u2' }) }],
    ['no such session', { [SESSION]: undefined }],
    ['a session of no known status', { [SESSION]: sessionOf({ status: 'archived-by-hand' }) }],
  ])('%s: not found; the ledger is not read and nothing is written', async (_name, seed) => {
    const docs = { [SESSION]: sessionOf(), ...seed };
    if (docs[SESSION] === undefined) delete docs[SESSION];
    const db = logged(makeMandateFakeDb(docs));
    const before = snapshotOf(db);
    expect(await reserve(db)).toEqual({ ok: false, why: 'session_not_found' });
    expect(db.txs).toEqual([[['get', SESSION]]]);
    expect(snapshotOf(db)).toBe(before);
  });
  it('a session the stage does not admit: the ledger is not read and nothing is written; `admit` is handed the session as stored', async () => {
    const db = dbOf();
    const before = snapshotOf(db);
    const seen = [];
    for (const answer of [false, null, undefined, 'yes', 1, {}]) {
      expect(await reserve(db, { admit: (s) => { seen.push(s); return answer; } })).toEqual({ ok: false, why: 'not_admitted' });
    }
    expect(seen[0]).toEqual(sessionOf());
    expect(db.txs.every((ops) => JSON.stringify(ops) === JSON.stringify([['get', SESSION]]))).toBe(true);
    expect(snapshotOf(db)).toBe(before);
  });
  it.each([
    ['no room left this month', { [LEDGER]: ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit, reserveLimit] }) }, 'month_limit'],
    ['the paid calls switched off', { [SWITCH]: { paidCalls: 'stopped' } }, 'paid_calls_stopped'],
    ['a ledger not as written', { [LEDGER]: { ...ledgerWith({}), uid: 'u2' } }, 'spend_state_invalid'],
  ])('the ledger refuses (%s): spend_refused with its code; nothing is written anywhere', async (_name, seed, code) => {
    const db = dbOf(seed);
    const before = snapshotOf(db);
    const { out } = await quiet(() => reserve(db));
    expect(out).toEqual({ ok: false, why: 'spend_refused', code });
    expect(db.txs[0].filter(([op]) => op !== 'get')).toEqual([]);
    expect(snapshotOf(db)).toBe(before);
  });
  it('asked twice with the same id: set aside once', async () => {
    const db = dbOf();
    await reserve(db);
    const once = snapshotOf(db);
    expect(await reserve(db)).toEqual({ ok: true });
    expect(snapshotOf(db)).toBe(once);
  });
});

describe('recordPlainLines: one field of the session, and the money closed in the same transaction', () => {
  it('ONE FIELD: the session after is the session before with `plainLines` beside the form; its dates, its row, its step and its form are byte for byte', async () => {
    const db = dbOf();
    const before = docOf(db, SESSION);
    expect(await record(db)).toEqual({ stored: true });
    const after = docOf(db, SESSION);
    expect(after).toEqual({ ...before, plainLines: PLAIN });
    for (const k of Object.keys(before)) expect(JSON.stringify(after[k]), k).toBe(JSON.stringify(before[k]));
    expect(after.updatedAt).toBe(NOW);
    expect(after.form.plainLines).toBeUndefined();
    expect(db.txs).toEqual([[['get', SESSION], ['update', SESSION, ['plainLines']]]]);
  });
  it('no money to close (no call was set aside): the ledger is not read', async () => {
    const db = dbOf();
    await record(db, { close: null });
    expect(db.txs[0].filter(([, p]) => isSpend(p))).toEqual([]);
    expect(docOf(db, LEDGER)).toBeNull();
  });
  it('a call that was made: settled at its real usage, after the session\'s read and before the session\'s write', async () => {
    const db = dbOf();
    await reserve(db);
    expect(await record(db, { close: SETTLE })).toEqual({ stored: true });
    const ops = db.txs[1];
    expect(ops[0]).toEqual(['get', SESSION]);
    expect(ops.filter(([op, p]) => op === 'get' && p === LEDGER)).toHaveLength(1);
    const writes = ops.filter(([op]) => op !== 'get');
    expect(writes.map(([op, p]) => [op, p])).toEqual([['update', OP_PATH], ['set', LEDGER], ['update', SESSION]]);
    expect(writes[2]).toEqual(['update', SESSION, ['plainLines']]);
    const month = monthOf(db);
    expect(month.settledUsd).toBe(usd(priced({ inputTokens: USAGE.input, outputTokens: USAGE.output })));
    expect(Number(month.settledUsd)).toBeLessThan(0.005);
    expect(docOf(db, LEDGER).open).toEqual({});
  });
  it('a call whose usage is not known (cut off, or failed): charged at the call\'s maximum', async () => {
    const db = dbOf();
    await reserve(db);
    await quiet(() => record(db, { close: { close: 'settle', attempts: [null], searches: [] } }));
    expect(Number(monthOf(db).settledUsd)).toBeCloseTo(MOST, 6);
    expect(docOf(db, LEDGER).open).toEqual({});
  });
  it('no call was made after the money was set aside: released, at no charge', async () => {
    const db = dbOf();
    await reserve(db);
    await record(db, { close: { close: 'release' } });
    expect(Number(monthOf(db).settledUsd)).toBe(0);
    expect(docOf(db, LEDGER).open).toEqual({});
    expect(docOf(db, SESSION).plainLines).toEqual(PLAIN);
  });
  it.each([
    ['the builder keeps nothing (null)', () => null],
    ['the builder answers no record (a string)', () => 'lines'],
    ['the builder answers nothing', () => undefined],
  ])('%s: the money is still closed, and the session is not written', async (_name, build) => {
    const db = dbOf();
    await reserve(db);
    const before = JSON.stringify(docOf(db, SESSION));
    expect(await record(db, { close: SETTLE, build })).toEqual({ stored: false, why: 'not_kept' });
    expect(JSON.stringify(docOf(db, SESSION))).toBe(before);
    expect(db.txs[1].filter(([op, p]) => op !== 'get' && !isSpend(p))).toEqual([]);
    expect(docOf(db, LEDGER).open).toEqual({});
    expect(Number(monthOf(db).settledUsd)).toBeGreaterThan(0);
  });
  it('the session is not the player\'s any more: the money this player set aside is still closed; nothing is written to the session; the builder is not asked', async () => {
    const db = dbOf();
    await reserve(db);
    db._store.get(SESSION).data = sessionOf({ userId: 'u2' });
    const before = JSON.stringify(docOf(db, SESSION));
    const build = vi.fn(() => PLAIN);
    expect(await record(db, { close: SETTLE, build })).toEqual({ stored: false, why: 'session_not_found' });
    expect(build).not.toHaveBeenCalled();
    expect(JSON.stringify(docOf(db, SESSION))).toBe(before);
    expect(docOf(db, LEDGER).open).toEqual({});
  });
  it('the builder is handed the session as stored now, and what it answers is stored as it is', async () => {
    const db = dbOf();
    const seen = [];
    await record(db, { build: (s) => { seen.push(s); return { ...PLAIN, route: 'area' }; } });
    expect(seen).toEqual([sessionOf()]);
    expect(docOf(db, SESSION).plainLines).toEqual({ ...PLAIN, route: 'area' });
  });
  it('a settlement the ledger refuses (no such reservation) never fails the write: the lines are kept, the ledger is as it was', async () => {
    const db = dbOf({ [LEDGER]: ledgerWith({}) });
    const before = JSON.stringify(docOf(db, LEDGER));
    const { out } = await quiet(() => record(db, { close: SETTLE }));
    expect(out).toEqual({ stored: true });
    expect(JSON.stringify(docOf(db, LEDGER))).toBe(before);
    expect(docOf(db, SESSION).plainLines).toEqual(PLAIN);
  });
  it('closed twice (the keeping write, then a late closing write): charged once', async () => {
    const db = dbOf();
    await reserve(db);
    await record(db, { close: SETTLE });
    const once = JSON.stringify(docOf(db, LEDGER));
    await quiet(() => record(db, { close: SETTLE, build: () => null }));
    expect(JSON.stringify(docOf(db, LEDGER))).toBe(once);
  });
});

describe('THE STAGE on the real writers and the real ledger, end to end', () => {
  const T0 = Date.parse(NOW) - 9_000;
  const turnOf = (answer) => {
    const sent = [];
    return { sent, turn: async (args) => { sent.push(args); return answer; } };
  };
  const okOf = (output) => ({ ok: true, output, usage: USAGE, model: MODELS.step, attempts: 1, elapsedMs: 1500, costUsd: 0.003028 });
  const stage = (db, { turn, nowMs = Date.parse(NOW), session = docOf(db, SESSION) }) => {
    let t = nowMs;
    return runPlainStage({ tests: true, db, uid: UID, sessionId: S, stepId: STEP, attempt: NOW, t0: T0, session, store: { reservePlainLines, recordPlainLines }, turn, now: () => { t += 1; return t; } });
  };
  it('a finished form: two transactions; the lines are stored beside the form; the month is charged the call\'s real cost', async () => {
    const db = dbOf();
    const before = docOf(db, SESSION);
    const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    const out = await stage(db, { turn });
    expect(out.state).toBe('kept');
    expect(sent).toHaveLength(1);
    expect(db.txs).toHaveLength(2);
    const after = docOf(db, SESSION);
    expect(after).toEqual({ ...before, plainLines: out.plainLines });
    expect(after.plainLines).toMatchObject({
      schema: PLAIN_LINES_SCHEMA, state: 'done', route: 'idea',
      test: { by: 'model', shown: LINE, hash: testHashOf(STORED_TESTS.figure) }, question: { by: 'model', shown: ASKED, hash: questionHashOf(before.form.fields.question) },
      call: { made: true, failed: null, costUsd: 0.003028 },
    });
    expect(monthOf(db).settledUsd).toBe(usd(priced({ inputTokens: USAGE.input, outputTokens: USAGE.output })));
    expect(docOf(db, LEDGER).open).toEqual({});
    expect(writtenFor(after.plainLines, after.form)).toBe(true);
  });
  it('ONCE: the same step run again finds the lines written and does nothing: no call, no transaction, no charge', async () => {
    const db = dbOf();
    const first = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    await stage(db, { turn: first.turn });
    const once = snapshotOf(db);
    const second = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    expect(await stage(db, { turn: second.turn })).toBeNull();
    expect(second.sent).toEqual([]);
    expect(db.txs).toHaveLength(2);
    expect(snapshotOf(db)).toBe(once);
  });
  it('ONCE, by the store\'s own read: a request that still holds the session as it was before the lines were written sets nothing aside and calls nothing', async () => {
    const db = dbOf();
    const stale = docOf(db, SESSION);
    await stage(db, { turn: turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' })).turn });
    const once = snapshotOf(db);
    const late = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    expect(await stage(db, { turn: late.turn, session: stale })).toEqual({ state: 'not_kept' });
    expect(late.sent).toEqual([]);
    expect(snapshotOf(db)).toBe(once);
  });
  it('no room left this month: no call; the form is as it was; the lines are stored as missing and nothing is charged', async () => {
    const full = ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit, reserveLimit] });
    const db = dbOf({ [LEDGER]: full });
    const before = docOf(db, SESSION);
    const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    const { out } = await quiet(() => stage(db, { turn }));
    expect(sent).toEqual([]);
    expect(out.state).toBe('kept');
    expect(docOf(db, SESSION).form).toEqual(before.form);
    expect(docOf(db, SESSION).plainLines).toMatchObject({ call: { made: false, why: 'spend_refused' }, test: { shown: null, refused: { reason: 'missing', category: 'spend_refused' } } });
    expect(JSON.stringify(docOf(db, LEDGER))).toBe(JSON.stringify(full));
  });
  it('no time left: no transaction of the ledger at all; one write of the one field', async () => {
    const db = dbOf();
    const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    const out = await stage(db, { turn, nowMs: T0 + 26_000 });
    expect(sent).toEqual([]);
    expect(out.plainLines.call).toMatchObject({ made: false, why: 'no_time' });
    expect(db.txs).toEqual([[['get', SESSION], ['update', SESSION, ['plainLines']]]]);
    expect(docOf(db, LEDGER)).toBeNull();
  });
  it('the call cut off: the form is as it was, the lines are missing, and the month is charged the call\'s maximum', async () => {
    const db = dbOf();
    const before = docOf(db, SESSION);
    const { turn } = turnOf({ ok: false, reason: 'aborted', usage: null, model: MODELS.step, elapsedMs: 6000, costUsd: null });
    const { out } = await quiet(() => stage(db, { turn }));
    expect(out.plainLines.call).toMatchObject({ made: true, failed: 'timeout', timedOut: true });
    expect(docOf(db, SESSION).form).toEqual(before.form);
    expect(Number(monthOf(db).settledUsd)).toBeCloseTo(MOST, 6);
    expect(docOf(db, LEDGER).open).toEqual({});
  });
  it('THE RESERVATION LANDS AND ITS ANSWER IS LOST (the write commits, then throws): no call is made, the money is released at no charge and nothing stays open', async () => {
    const db = dbOf();
    const before = docOf(db, SESSION);
    const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    let t = Date.parse(NOW);
    const lost = async (...args) => { await reservePlainLines(...args); throw Object.assign(new Error('the answer was lost'), { name: 'FirestoreError', code: 4 }); };
    const { out, lines } = await quiet(() => runPlainStage({
      tests: true,
      db, uid: UID, sessionId: S, stepId: STEP, attempt: NOW, t0: T0, session: before, store: { reservePlainLines: lost, recordPlainLines }, turn, now: () => { t += 1; return t; },
    }));
    expect(out).toEqual({ state: 'failed' });
    expect(sent).toEqual([]);
    // two transactions: the reservation that landed, and the closing write that releases it
    expect(db.txs).toHaveLength(2);
    expect(docOf(db, OP_PATH)).toMatchObject({ state: 'released' });
    expect(docOf(db, LEDGER).open).toEqual({});
    expect(Number(monthOf(db)?.settledUsd ?? 0)).toBe(0);
    // the session is as it was: no plain line is kept by a closing write
    expect(docOf(db, SESSION)).toEqual(before);
    expect(lines).toEqual([['error', `[plain-lines] PLAIN_LINES_STAGE_FAILED ${S}: FirestoreError 4`]]);
  });
  it('the reservation throws and never landed: the closing write releases nothing, charges nothing, and the stage still answers', async () => {
    const db = dbOf();
    const before = snapshotOf(db);
    const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    let t = Date.parse(NOW);
    const never = async () => { throw Object.assign(new Error('never sent'), { name: 'FirestoreError', code: 14 }); };
    const { out, lines } = await quiet(() => runPlainStage({
      tests: true,
      db, uid: UID, sessionId: S, stepId: STEP, attempt: NOW, t0: T0, session: docOf(db, SESSION), store: { reservePlainLines: never, recordPlainLines }, turn, now: () => { t += 1; return t; },
    }));
    expect(out).toEqual({ state: 'failed' });
    expect(sent).toEqual([]);
    expect(docOf(db, OP_PATH)).toBeNull();
    expect(docOf(db, SESSION)).toEqual(JSON.parse(before).find(([p]) => p === SESSION)[1]);
    expect(Number(monthOf(db)?.settledUsd ?? 0)).toBe(0);
    expect(Object.keys(docOf(db, LEDGER)?.open ?? {})).toEqual([]);
    // the stage says one line; the ledger says its own, that there was no such reservation
    expect(lines.filter(([, text]) => text.startsWith('[plain-lines]'))).toEqual([['error', `[plain-lines] PLAIN_LINES_STAGE_FAILED ${S}: FirestoreError 14`]]);
  });
});
