// api/_utils/plainLines/stage.test.js
//
// Plain plan ideas, Part B: THE STAGE (stage.js), with the two writers and the model as doubles: no store, no network.
// What is held:
//   - the order: the money is set aside, the call is made, one write closes the money and keeps the lines; the two
//     writes go through the request's turnstile and the call never does;
//   - the clock: no time, no call and no reservation; the clock is read again after the reservation;
//   - the ledger refusing: no call; the lines are kept as `missing`, and a `price` test's line by code is kept anyway;
//   - which forms: only a complete form with a chosen company, a filled test and a filled question, and only once;
//   - a failure never throws and never costs the form; money set aside is closed whatever happens after;
//   - the step's answer never waits for the stage past the step's own deadline: a write that does not answer is no
//     longer waited for, a write whose turn comes too late is never started, and the turnstile is given up;
//   - the log holds a name and a code: never a line, a stored test, a question, a typed word or a player's id.
// Made-up forms only; the lines the model double "writes" are filler about kettles and lanterns.

import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { PLAIN_STAGE_BY_MS, PLAIN_WRITE_MIN_MS, runPlainStage } from './stage.js';
import { PLAIN_WORDS_VERSION } from './prompt.js';
import { PLAIN_LINES_SCHEMA, isPlainLines, testHashOf, questionHashOf, writtenFor } from './lines.js';
import { PLAIN_CALL_BY_MS, plainOpIdOf, plainReservationOf } from './call.js';
import { MODELS } from '../sharedResearch/modelTurn.js';
import { STORED_QUESTION, STORED_TESTS, TYPED_WORDS, formOf } from './__fixtures__/forms.js';

const T0 = Date.parse('2026-12-27T20:00:00.000Z');
const UID = 'player-XYZZY-UID';
const S = 'session-1';
const STEP = 'step-1';
const ATTEMPT = '2026-12-27T19:59:50.000Z';
const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const USAGE = { input: 1234, output: 56 };
const okOf = (output, over = {}) => ({ ok: true, output, usage: USAGE, model: MODELS.step, attempts: 1, elapsedMs: 1500, costUsd: 0.003028, stopReason: 'end_turn', ...over });
const ANSWER = okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' });
const QUESTION_ONLY = okOf({ plainQuestion: ASKED, end: 'done' });
const SETTLED = { close: 'settle', attempts: [{ inputTokens: 1234, outputTokens: 56 }], searches: [] };

/**
 * One run of the stage on doubles. `elapsed`: how far into the request the stage starts. `reserveMs`, `callMs`: how
 * long the reservation and the call take on the stage's clock. `reserve`, `record`: what the writers answer, or a
 * function that answers (or throws). `between`: what happens to the stored session after the call and before the record.
 */
function world({ kind = 'figure', session, elapsed = 9_000, reserve = { ok: true }, record = null, answer, reserveMs = 0, callMs = 1500, between = null, inTurn: ownTurn } = {}) {
  const form = formOf({ kind });
  const sess = session === undefined ? { userId: UID, status: 'open', form } : session;
  let nowMs = T0 + elapsed;
  let inside = 0;
  const events = [];
  const state = { stored: sess === null ? null : structuredClone(sess) };
  const store = {
    reservePlainLines: async (_db, a) => {
      events.push({ what: 'reserve', a, inside, at: nowMs });
      nowMs += reserveMs;
      if (typeof reserve === 'function') return reserve(a, state);
      if (reserve.ok && a.admit(state.stored) !== true) return { ok: false, why: 'not_admitted' };
      return reserve;
    },
    recordPlainLines: async (_db, a) => {
      events.push({ what: 'record', a, inside, at: nowMs });
      if (typeof record === 'function') return record(a, state);
      const built = a.build(state.stored);
      if (built === null) return { stored: false, why: 'not_kept' };
      state.stored = { ...state.stored, plainLines: built };
      return { stored: true };
    },
  };
  const said = answer === undefined ? (kind === 'price' ? QUESTION_ONLY : ANSWER) : answer;
  const turn = async (args) => {
    events.push({ what: 'turn', a: args, inside, at: nowMs });
    nowMs += callMs;
    if (between) between(state);
    return typeof said === 'function' ? said(args) : said;
  };
  const inTurn = async (work) => { inside += 1; try { return await work(); } finally { inside -= 1; } };
  const run = () => runPlainStage({
    tests: true,
    db: { fake: true }, uid: UID, sessionId: S, stepId: STEP, attempt: ATTEMPT, t0: T0, session: sess, store, turn, now: () => nowMs,
    ...(ownTurn === null ? {} : { inTurn }),
  });
  return { run, events, state, form, whats: () => events.map((e) => e.what), of: (what) => events.filter((e) => e.what === what) };
}

async function linesOf(fn) {
  const lines = [];
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, args.join(' ')]); }));
  try { return { out: await fn(), lines }; } finally { for (const s of spies) s.mockRestore(); }
}
afterEach(() => { vi.restoreAllMocks(); });

describe('THE ORDER: the money is set aside, the call is made, one write closes the money and keeps the lines', () => {
  it('reserve, then the call, then the record; the lines are kept beside the form', async () => {
    const w = world();
    const out = await w.run();
    expect(w.whats()).toEqual(['reserve', 'turn', 'record']);
    expect(out.state).toBe('kept');
    expect(w.state.stored.plainLines).toEqual(out.plainLines);
    expect(isPlainLines(out.plainLines)).toBe(true);
    expect(out.plainLines).toMatchObject({
      schema: PLAIN_LINES_SCHEMA, wordsVersion: PLAIN_WORDS_VERSION, state: 'done', route: 'idea',
      startedAt: new Date(T0 + 9_000).toISOString(), at: new Date(T0 + 10_500).toISOString(),
      call: { made: true, why: null, failed: null, timedOut: false, model: MODELS.step, inputTokens: 1234, outputTokens: 56, costUsd: 0.003028, elapsedMs: 1500, budgetMs: 6000 },
      test: { by: 'model', written: LINE, trimmed: null, refused: null, shown: LINE, hash: testHashOf(w.form.fields.wrongIf) },
      question: { by: 'model', written: ASKED, trimmed: null, refused: null, shown: ASKED, hash: questionHashOf(w.form.fields.question) },
    });
    // the form itself is as it was
    expect(w.state.stored.form).toEqual(w.form);
  });
  it('what the reservation is handed: the player, the session, the ledger id of this step\'s attempt, the call\'s set-aside, and a look at the session', async () => {
    const w = world();
    await w.run();
    const [{ a }] = w.of('reserve');
    expect(a).toMatchObject({ uid: UID, sessionId: S, opId: plainOpIdOf({ sessionId: S, stepId: STEP, attempt: ATTEMPT }), nowIso: new Date(T0 + 9_000).toISOString(), reservation: plainReservationOf() });
    expect(Object.keys(a).sort()).toEqual(['admit', 'nowIso', 'opId', 'reservation', 'sessionId', 'uid']);
    expect(a.opId).not.toBe(plainOpIdOf({ sessionId: S, stepId: STEP, attempt: '2026-12-27T19:59:51.000Z' }));
  });
  it('what the record is handed: the same ledger id, how the money closes (settled at the call\'s real usage), and a builder', async () => {
    const w = world();
    await w.run();
    const [{ a }] = w.of('record');
    expect(a).toMatchObject({ uid: UID, sessionId: S, opId: plainOpIdOf({ sessionId: S, stepId: STEP, attempt: ATTEMPT }), nowIso: new Date(T0 + 10_500).toISOString(), close: SETTLED });
    expect(Object.keys(a).sort()).toEqual(['build', 'close', 'nowIso', 'opId', 'sessionId', 'uid']);
  });
  it('the two writes go through the request\'s turnstile; the call never does (three forms of a run call side by side)', async () => {
    const w = world();
    await w.run();
    expect(w.events.map((e) => [e.what, e.inside])).toEqual([['reserve', 1], ['turn', 0], ['record', 1]]);
  });
  it('with no turnstile handed in, the stage runs the same', async () => {
    const w = world({ inTurn: null });
    expect((await w.run()).state).toBe('kept');
    expect(w.whats()).toEqual(['reserve', 'turn', 'record']);
  });
  it('one attempt: the model is asked once, with a signal and a deadline that is the moment the call starts', async () => {
    const w = world();
    await w.run();
    const [{ a, at }] = w.of('turn');
    expect(w.of('turn')).toHaveLength(1);
    expect(a.kind).toBe('step');
    expect(a.deadlineAt).toBe(at);
    expect(a.signal).toBeInstanceOf(AbortSignal);
  });
  it('the model is sent the stored test, the stored question, the company and one route word: never what the player typed', async () => {
    const w = world();
    await w.run();
    const sent = JSON.stringify(w.of('turn')[0].a);
    expect(sent).toContain(STORED_TESTS.figure.text);
    expect(sent).toContain(STORED_QUESTION.text);
    expect(sent).not.toContain(TYPED_WORDS);
    expect(sent).not.toContain('XYZZY');
    expect(sent).not.toContain(UID);
  });
});

describe('THE CLOCK: under 2.5 seconds left, no call; the clock is read again after the reservation', () => {
  it('no time when the stage starts: nothing is set aside and no call is made; the lines are kept as missing', async () => {
    const w = world({ elapsed: 24_001 });
    const out = await w.run();
    expect(w.whats()).toEqual(['record']);
    expect(w.of('record')[0].a.close).toBeNull();
    expect(out.state).toBe('kept');
    expect(out.plainLines.call).toEqual({ made: false, why: 'no_time', failed: null, timedOut: false, model: null, inputTokens: null, outputTokens: null, costUsd: null, elapsedMs: null, budgetMs: 0 });
    for (const line of [out.plainLines.test, out.plainLines.question]) {
      expect(line).toMatchObject({ written: null, shown: null, refused: { reason: 'missing', category: 'no_time' } });
    }
  });
  it('exactly 2.5 seconds left: a call, with 2.5 seconds', async () => {
    const w = world({ elapsed: 24_000, callMs: 900 });
    const out = await w.run();
    expect(w.whats()).toEqual(['reserve', 'turn', 'record']);
    expect(out.plainLines.call).toMatchObject({ made: true, budgetMs: 2500 });
  });
  it('the reservation took the time: no call; the money is released', async () => {
    const w = world({ elapsed: 23_000, reserveMs: 1_001 });
    const out = await w.run();
    expect(w.whats()).toEqual(['reserve', 'record']);
    expect(w.of('record')[0].a.close).toEqual({ close: 'release' });
    expect(out.plainLines.call).toMatchObject({ made: false, why: 'no_time' });
    expect(out.plainLines.test.refused).toEqual({ reason: 'missing', category: 'no_time' });
  });
  it('the call gets what is left AFTER the reservation, not what was left before it', async () => {
    const w = world({ elapsed: 20_000, reserveMs: 3_000 });
    const out = await w.run();
    expect(out.plainLines.call).toMatchObject({ made: true, budgetMs: 3500 });
  });
  it('a `price` test with no time: the line code writes is kept all the same, and the question is missing', async () => {
    const w = world({ kind: 'price', elapsed: 26_000 });
    const out = await w.run();
    expect(w.whats()).toEqual(['record']);
    expect(out.plainLines.test).toMatchObject({ by: 'code', written: null, refused: null, shown: 'Zentrobe Sheds\'s stock falls 20% from its Dec 21 close' });
    expect(out.plainLines.question).toMatchObject({ shown: null, refused: { reason: 'missing', category: 'no_time' } });
    expect(out.plainLines.call.made).toBe(false);
  });
});

describe('THE LEDGER REFUSING: no call is made, and the form is not failed', () => {
  it.each([['month_limit'], ['paid_calls_stopped'], ['spend_state_invalid'], ['open_limit']])('refused (%s): no call; the lines are kept as missing; nothing is closed, for nothing was set aside', async (code) => {
    const w = world({ reserve: { ok: false, why: 'spend_refused', code } });
    const out = await w.run();
    expect(w.whats()).toEqual(['reserve', 'record']);
    expect(w.of('record')[0].a.close).toBeNull();
    expect(out.state).toBe('kept');
    expect(out.plainLines.call).toMatchObject({ made: false, why: 'spend_refused', costUsd: null });
    expect(out.plainLines.test.refused).toEqual({ reason: 'missing', category: 'spend_refused' });
    expect(out.plainLines.question.refused).toEqual({ reason: 'missing', category: 'spend_refused' });
  });
  it('refused, on a `price` test: code\'s line is kept, at no cost', async () => {
    const w = world({ kind: 'price', reserve: { ok: false, why: 'spend_refused', code: 'month_limit' } });
    const out = await w.run();
    expect(w.whats()).toEqual(['reserve', 'record']);
    expect(out.plainLines.test.shown).toBe('Zentrobe Sheds\'s stock falls 20% from its Dec 21 close');
    expect(out.plainLines.question.shown).toBeNull();
  });
  it.each([['session_not_found'], ['not_admitted']])('the session is not the player\'s finished form any more (%s): no call, nothing kept, nothing closed', async (why) => {
    const w = world({ reserve: { ok: false, why } });
    expect(await w.run()).toEqual({ state: 'not_kept' });
    expect(w.whats()).toEqual(['reserve']);
    expect(w.state.stored.plainLines).toBeUndefined();
  });
});

describe('ON WHICH FORMS, AND ONCE', () => {
  const sessionOf = (form, over = {}) => ({ userId: UID, status: 'open', form, ...over });
  it.each([
    ['no session', null],
    ['a session with no form', { userId: UID, status: 'open' }],
    ['a form still being filled', sessionOf(formOf({ over: { state: 'filling' } }))],
    ['a form that ended without a plan', sessionOf(formOf({ over: { state: 'failed' } }))],
    ['a form with no chosen company', sessionOf(formOf({ over: { choice: null } }))],
    ['a test that is not filled', sessionOf({ ...formOf(), fields: { ...formOf().fields, wrongIf: { ...STORED_TESTS.figure, state: 'not_verified' } } })],
    ['a test of no known kind', sessionOf({ ...formOf(), fields: { ...formOf().fields, wrongIf: { ...STORED_TESTS.figure, check: 'rumour' } } })],
    ['a question that is not filled', sessionOf({ ...formOf(), fields: { ...formOf().fields, question: { state: 'not_verified', text: null } } })],
  ])('%s: the stage does nothing at all', async (_name, session) => {
    const w = world({ session });
    expect(await w.run()).toBeNull();
    expect(w.whats()).toEqual([]);
  });
  it('lines already written from the stored test and question as they are: never written again', async () => {
    const first = world();
    const { plainLines } = await first.run();
    const again = world({ session: { userId: UID, status: 'open', form: first.form, plainLines } });
    expect(await again.run()).toBeNull();
    expect(again.whats()).toEqual([]);
  });
  it('a record of `missing` lines counts as written: no later pass writes them (the ruling: no later pass in this build)', async () => {
    const first = world({ elapsed: 26_000 });
    const { plainLines } = await first.run();
    expect(plainLines.test.shown).toBeNull();
    expect(writtenFor(plainLines, first.form)).toBe(true);
    const again = world({ session: { userId: UID, status: 'open', form: first.form, plainLines } });
    expect(await again.run()).toBeNull();
  });
  it('another request kept the lines while this one was calling: this one\'s are not kept, and its money is still closed', async () => {
    const other = { schema: PLAIN_LINES_SCHEMA, test: { hash: testHashOf(STORED_TESTS.figure) }, question: { hash: questionHashOf(STORED_QUESTION) } };
    const w = world({ between: (state) => { state.stored = { ...state.stored, plainLines: other }; } });
    expect(await w.run()).toEqual({ state: 'not_kept' });
    expect(w.whats()).toEqual(['reserve', 'turn', 'record']);
    expect(w.of('record')[0].a.close).toEqual(SETTLED);
    expect(w.state.stored.plainLines).toBe(other);
  });
  it.each([
    ['the stored test changed', (s) => ({ ...s, form: { ...s.form, fields: { ...s.form.fields, wrongIf: STORED_TESTS.news } } })],
    ['the stored question changed', (s) => ({ ...s, form: { ...s.form, fields: { ...s.form.fields, question: { state: 'filled', text: 'Another made-up question?' } } } })],
    ['the form is not complete any more', (s) => ({ ...s, form: { ...s.form, state: 'filling' } })],
    ['the session is gone', () => null],
  ])('%s while the call ran: lines written from the old one are not kept', async (_name, change) => {
    const w = world({ between: (state) => { state.stored = change(state.stored); } });
    expect(await w.run()).toEqual({ state: 'not_kept' });
    expect(w.of('record')[0].a.close).toEqual(SETTLED);
  });
});

describe('THE CALL FAILING: the lines are missing, the form is untouched, the money is closed', () => {
  it('cut off at its clock: both lines missing as `timeout`; settled as unknown, which the ledger charges at the maximum', async () => {
    const w = world({ answer: { ok: false, reason: 'aborted', usage: null, model: MODELS.step, elapsedMs: 6000, costUsd: null } });
    const out = await w.run();
    expect(out.state).toBe('kept');
    expect(out.plainLines.call).toMatchObject({ made: true, failed: 'timeout', timedOut: true, costUsd: null });
    expect(out.plainLines.test.refused).toEqual({ reason: 'missing', category: 'timeout' });
    expect(out.plainLines.question.refused).toEqual({ reason: 'missing', category: 'timeout' });
    expect(w.of('record')[0].a.close).toEqual({ close: 'settle', attempts: [null], searches: [] });
  });
  it('the model answered an error with its usage known: missing as `model_error`; settled at that usage', async () => {
    const w = world({ answer: { ok: false, reason: 'model_error_529', usage: USAGE, model: MODELS.step, elapsedMs: 800, costUsd: 0.003028 } });
    const out = await w.run();
    expect(out.plainLines.call).toMatchObject({ made: true, failed: 'model_error', timedOut: false });
    expect(out.plainLines.test.refused).toEqual({ reason: 'missing', category: 'model_error' });
    expect(w.of('record')[0].a.close).toEqual(SETTLED);
  });
  it('the adapter threw: missing as `model_error`; settled as unknown', async () => {
    const w = world({ answer: () => { throw new Error(`a failure that names ${LINE}`); } });
    const { out, lines } = await linesOf(() => w.run());
    expect(out.state).toBe('kept');
    expect(out.plainLines.call.failed).toBe('model_error');
    expect(w.of('record')[0].a.close).toEqual({ close: 'settle', attempts: [null], searches: [] });
    expect(lines).toEqual([]);
  });
  it('an answer whose last field is not the closed value: neither line is taken', async () => {
    const w = world({ answer: okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done.' }) });
    const out = await w.run();
    expect(out.plainLines.call.failed).toBe('bad_answer');
    expect(out.plainLines.test).toMatchObject({ written: null, shown: null, refused: { reason: 'missing', category: 'bad_answer' } });
    expect(out.plainLines.question).toMatchObject({ written: null, shown: null, refused: { reason: 'missing', category: 'bad_answer' } });
    expect(w.of('record')[0].a.close).toEqual(SETTLED);
  });
  it('the two lines are refused apart: a refused test beside a shown question, and the other way round', async () => {
    const badTest = await world({ answer: okOf({ plainTest: 'the kettle boils 40 times a day', plainQuestion: ASKED, end: 'done' }) }).run();
    expect(badTest.plainLines.test).toMatchObject({ written: 'the kettle boils 40 times a day', shown: null, refused: { reason: 'number' } });
    expect(badTest.plainLines.question).toMatchObject({ shown: ASKED, refused: null });
    const badQuestion = await world({ answer: okOf({ plainTest: LINE, plainQuestion: 'The lantern burns through the night.', end: 'done' }) }).run();
    expect(badQuestion.plainLines.test).toMatchObject({ shown: LINE, refused: null });
    expect(badQuestion.plainLines.question).toMatchObject({ shown: null, refused: { reason: 'shape', category: 'no_question_mark' } });
  });
  it('a `price` test: the model\'s own try at the test is never taken; code\'s line stands whatever the call did', async () => {
    const shown = 'Zentrobe Sheds\'s stock falls 20% from its Dec 21 close';
    for (const answer of [okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }), { ok: false, reason: 'aborted', usage: null }, okOf({ plainQuestion: ASKED, end: 'no' })]) {
      const out = await world({ kind: 'price', answer }).run();
      expect(out.plainLines.test).toEqual({ by: 'code', written: null, trimmed: null, refused: null, shown, hash: testHashOf(STORED_TESTS.price), keeps: true });
    }
  });
});

describe('IT NEVER THROWS, and money set aside is closed whatever happens after', () => {
  const boom = (name, code) => () => { throw Object.assign(new Error(`UNAVAILABLE: the write for ${UID} failed, near "${LINE}"`), { name, ...(code === undefined ? {} : { code }) }); };
  it('the reservation throws: its write may have landed all the same, so one more write releases it and keeps nothing; one log line, by name and code', async () => {
    const w = world({ reserve: boom('FirestoreError', 14) });
    const { out, lines } = await linesOf(() => w.run());
    expect(out).toEqual({ state: 'failed' });
    expect(w.whats()).toEqual(['reserve', 'record']);
    const [closing] = w.of('record');
    // a release, of the same ledger id the reservation was sent with: releasing what was never set aside changes nothing
    expect(closing.a.close).toEqual({ close: 'release' });
    expect(closing.a.opId).toBe(w.of('reserve')[0].a.opId);
    expect(closing.a.build({ userId: UID, status: 'open', form: w.form })).toBeNull();
    expect(closing.inside).toBe(1);
    expect(w.state.stored.plainLines).toBeUndefined();
    expect(lines).toEqual([['error', `[plain-lines] PLAIN_LINES_STAGE_FAILED ${S}: FirestoreError 14`]]);
  });
  it('a reservation that answers "nothing set aside" is not closed: no ledger write follows a refusal', async () => {
    const refusedBySession = world({ reserve: { ok: false, why: 'not_admitted' } });
    expect(await refusedBySession.run()).toEqual({ state: 'not_kept' });
    expect(refusedBySession.whats()).toEqual(['reserve']);
    const refusedByLedger = world({ reserve: { ok: false, why: 'spend_refused', code: 'month_limit' } });
    await refusedByLedger.run();
    expect(refusedByLedger.whats()).toEqual(['reserve', 'record']);
    expect(refusedByLedger.of('record')[0].a.close).toBeNull();
  });
  it('the keeping write throws after a call: one more write only closes the money, at the call\'s usage, and keeps nothing', async () => {
    let n = 0;
    const w = world({ record: (a) => { n += 1; if (n === 1) boom('FirestoreError', 10)(); return { stored: a.build({ anything: true }) !== null }; } });
    const { out, lines } = await linesOf(() => w.run());
    expect(out).toEqual({ state: 'failed' });
    expect(w.whats()).toEqual(['reserve', 'turn', 'record', 'record']);
    const [, closing] = w.of('record');
    expect(closing.a.close).toEqual(SETTLED);
    expect(closing.a.build({ userId: UID, status: 'open', form: w.form })).toBeNull();
    expect(closing.inside).toBe(1);
    expect(lines).toEqual([['error', `[plain-lines] PLAIN_LINES_STAGE_FAILED ${S}: FirestoreError 10`]]);
  });
  it('the keeping write throws after a reservation and no call: the closing write releases', async () => {
    let n = 0;
    const w = world({ elapsed: 23_000, reserveMs: 1_001, record: () => { n += 1; if (n === 1) boom('Error')(); return { stored: false }; } });
    const { out } = await linesOf(() => w.run());
    expect(out).toEqual({ state: 'failed' });
    expect(w.whats()).toEqual(['reserve', 'record', 'record']);
    expect(w.of('record')[1].a.close).toEqual({ close: 'release' });
  });
  it('the closing write throws too: a second log line; the ledger\'s own sweep closes it; still no throw', async () => {
    const w = world({ record: boom('FirestoreError', 4) });
    const { out, lines } = await linesOf(() => w.run());
    expect(out).toEqual({ state: 'failed' });
    expect(w.whats()).toEqual(['reserve', 'turn', 'record', 'record']);
    expect(lines).toEqual([
      ['error', `[plain-lines] PLAIN_LINES_STAGE_FAILED ${S}: FirestoreError 4`],
      ['error', `[plain-lines] PLAIN_LINES_SPEND_NOT_CLOSED ${S}: FirestoreError 4; the ledger's sweep closes it at its maximum`],
    ]);
  });
  it('the keeping write throws when nothing was set aside (no time): no closing write is made', async () => {
    const w = world({ elapsed: 26_000, record: boom('Error') });
    const { out } = await linesOf(() => w.run());
    expect(out).toEqual({ state: 'failed' });
    expect(w.whats()).toEqual(['record']);
  });
  it('a clock that throws, a store that is missing, a thrown value that is no error: still an answer, never a throw', async () => {
    const form = formOf();
    const session = { userId: UID, status: 'open', form };
    const base = { db: {}, uid: UID, sessionId: S, stepId: STEP, attempt: ATTEMPT, t0: T0, session };
    const { out } = await linesOf(() => Promise.all([
      runPlainStage({ tests: true, ...base, store: {}, now: () => T0 }),
      runPlainStage({ tests: true, ...base, store: undefined, now: () => T0 }),
      runPlainStage({ tests: true, ...base, store: { reservePlainLines: () => { throw null; } }, now: () => T0 }),
      runPlainStage({ tests: true, ...base, store: { reservePlainLines: async () => ({ ok: true }) }, now: () => { throw new Error('no clock'); } }),
      runPlainStage({ tests: true, ...base, attempt: null, store: {}, now: () => T0 }),
    ]));
    expect(out).toEqual([{ state: 'failed' }, { state: 'failed' }, { state: 'failed' }, { state: 'failed' }, { state: 'failed' }]);
  });
  it('no log line of the stage ever holds a line, a stored test, a question, a typed word or the player\'s id', async () => {
    const runs = [
      world({ reserve: boom('FirestoreError', 14) }),
      world({ record: boom('FirestoreError', 4) }),
      world({ answer: () => { throw new Error(LINE); } }),
      world({ answer: okOf({ plainTest: 'the kettle boils 40 times a day', plainQuestion: 'No mark', end: 'done' }) }),
      world({ elapsed: 26_000 }),
      world({ reserve: { ok: false, why: 'spend_refused', code: 'month_limit' } }),
      world(),
    ];
    const { lines } = await linesOf(async () => { for (const w of runs) await w.run(); });
    const said = lines.map(([, text]) => text).join('\n');
    for (const never of [LINE, ASKED, 'kettle', 'lantern', STORED_TESTS.figure.text, STORED_QUESTION.text, TYPED_WORDS, 'XYZZY', UID, 'Zentrobe']) expect(said).not.toContain(never);
    expect(lines.length).toBe(3);
    expect(lines.every(([level, text]) => level === 'error' && text.startsWith('[plain-lines] PLAIN_LINES_'))).toBe(true);
  });
});

describe('THE STEP\'S ANSWER NEVER WAITS FOR THE STAGE PAST THE STEP\'S OWN DEADLINE, second 28 of the request', () => {
  const never = () => new Promise(() => {});
  const form = formOf();
  const session = { userId: UID, status: 'open', form };
  const failing = (name, code) => () => Promise.reject(Object.assign(new Error(`the write for ${UID} failed`), { name, code }));
  let errors;
  beforeEach(() => {
    vi.useFakeTimers();
    errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => { vi.useRealTimers(); });
  /**
   * The stage on the test's own clock, started `elapsed` into the request. `reserve`, `record`: what the two writers
   * answer, or a promise that never does. The call's double answers `callMs` later.
   */
  function timed({ elapsed = 9_000, reserve = async () => ({ ok: true }), record = async () => ({ stored: true }), callMs = 1_500, inTurn } = {}) {
    vi.setSystemTime(T0 + elapsed);
    const calls = [];
    const w = { calls, inside: 0, out: undefined, whats: () => calls.map(([what, at]) => `${what}@${at}`) };
    const store = {
      reservePlainLines: (_db, a) => { calls.push(['reserve', Date.now() - T0, a]); return reserve(a); },
      recordPlainLines: (_db, a) => { calls.push(['record', Date.now() - T0, a]); return record(a); },
    };
    const turn = () => { calls.push(['turn', Date.now() - T0]); return new Promise((resolve) => { setTimeout(() => resolve(ANSWER), callMs); }); };
    const turnstile = inTurn ?? (async (work) => { w.inside += 1; try { return await work(); } finally { w.inside -= 1; } });
    runPlainStage({ tests: true, db: {}, uid: UID, sessionId: S, stepId: STEP, attempt: ATTEMPT, t0: T0, session, store, turn, inTurn: turnstile }).then((out) => { w.out = out; });
    return w;
  }
  const saidOf = () => errors.mock.calls.map((args) => args.join(' '));

  it('the stage\'s own numbers: second 28, and a quarter of a second as a write\'s least time', () => {
    expect(PLAIN_STAGE_BY_MS).toBe(28_000);
    expect(PLAIN_WRITE_MIN_MS).toBe(250);
    // the call's own clock ends before it, so a keeping write can always follow a call
    expect(PLAIN_STAGE_BY_MS - PLAIN_CALL_BY_MS).toBeGreaterThan(PLAIN_WRITE_MIN_MS);
  });
  it('a keeping write that never answers: the stage answers AT second 28, not kept, and gives the turnstile up at that moment', async () => {
    const w = timed({ record: never });
    await vi.advanceTimersByTimeAsync(1_500);
    expect(w.whats()).toEqual(['reserve@9000', 'turn@9000', 'record@10500']);
    await vi.advanceTimersByTimeAsync(28_000 - 10_500 - 1);
    expect(w.out).toBeUndefined();
    expect(w.inside).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(w.out).toEqual({ state: 'not_kept' });
    expect(w.inside).toBe(0);
    expect(saidOf()).toEqual([`[plain-lines] PLAIN_LINES_WRITE_LATE ${S}: no answer by the deadline; money set aside is closed by that write if it lands, else by the ledger's sweep at its maximum`]);
  });
  it('a keeping write that answers in time is waited for, and kept', async () => {
    const w = timed({ record: () => new Promise((resolve) => { setTimeout(() => resolve({ stored: true }), 17_000); }) });
    await vi.advanceTimersByTimeAsync(1_500 + 17_000);
    expect(w.out).toMatchObject({ state: 'kept' });
    expect(saidOf()).toEqual([]);
  });
  it('a write whose turn comes too late is NEVER STARTED, not even when its turn comes', async () => {
    let free;
    const held = new Promise((resolve) => { free = resolve; });
    // no time for a call: the stage goes straight to its keeping write, which waits behind another form's save
    const w = timed({ elapsed: 26_000, inTurn: async (work) => { await held; return work(); } });
    await vi.advanceTimersByTimeAsync(2_000 - 1);
    expect(w.out).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(w.out).toEqual({ state: 'not_kept' });
    free();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(w.calls).toEqual([]);
    expect(saidOf()).toEqual([`[plain-lines] PLAIN_LINES_WRITE_LATE ${S}: no time left to start`]);
  });
  // A turnstile that lets the first `free` writes through at once and holds every later one until `at` (milliseconds
  // into the request): another form's save has the turn.
  const heldFrom = (free, at) => {
    let n = 0;
    return async (work) => {
      n += 1;
      if (n > free) await new Promise((resolve) => { setTimeout(resolve, Math.max(0, T0 + at - Date.now())); });
      return work();
    };
  };
  it('MONEY SET ASIDE, then the keeping write\'s turn comes too late: it is never started, nothing is kept, and the log says the sweep closes the money (no write is left that could)', async () => {
    // the reservation and the call go through; the keeping write waits behind another form's save until second 27.8
    const w = timed({ inTurn: heldFrom(1, 27_800) });
    await vi.advanceTimersByTimeAsync(27_800 - 9_000 - 1);
    expect(w.whats()).toEqual(['reserve@9000', 'turn@9000']);
    expect(w.out).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(w.out).toEqual({ state: 'not_kept' });
    await vi.advanceTimersByTimeAsync(10_000);
    // no keeping write and no closing write was ever sent
    expect(w.whats()).toEqual(['reserve@9000', 'turn@9000']);
    expect(saidOf()).toEqual([`[plain-lines] PLAIN_LINES_WRITE_LATE ${S}: no time left to start; money set aside is closed by the ledger's sweep at its maximum`]);
  });
  it('THE RESERVATION\'S turn comes too late for a call to follow (past second 24): it is never sent, no call is made, no money is set aside, and the lines are kept as missing with nothing to close', async () => {
    // the reservation waits behind another form's save until second 25; its own wait ends at second 24
    const w = timed({ inTurn: heldFrom(0, 25_000) });
    await vi.advanceTimersByTimeAsync(24_000 - 9_000);
    expect(w.calls).toEqual([]);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(w.whats()).toEqual(['record@25000']);
    expect(w.calls[0][2].close).toBeNull();
    expect(w.out).toMatchObject({ state: 'kept', plainLines: { call: { made: false, why: 'no_time' }, test: { shown: null, refused: { reason: 'missing', category: 'no_time' } }, question: { shown: null, refused: { reason: 'missing', category: 'no_time' } } } });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(w.whats()).toEqual(['record@25000']);
    expect(saidOf()).toEqual([]);
  });
  it.each([
    ['a quarter of a second left: the write is started', 27_750, ['record@27750'], 'kept'],
    ['less than that: nothing is started', 27_751, [], 'not_kept'],
    ['the deadline already passed: nothing is started', 28_400, [], 'not_kept'],
  ])('%s', async (_name, elapsed, whats, state) => {
    const w = timed({ elapsed });
    await vi.advanceTimersByTimeAsync(0);
    expect(w.whats()).toEqual(whats);
    expect(w.out).toMatchObject({ state });
  });
  it('a reservation that never answers is waited for only while a call could follow it, to second 24: no call, and the keeping write releases it', async () => {
    const w = timed({ reserve: never });
    await vi.advanceTimersByTimeAsync(24_000 - 9_000 - 1);
    expect(w.whats()).toEqual(['reserve@9000']);
    expect(w.inside).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(w.whats()).toEqual(['reserve@9000', 'record@24000']);
    expect(w.calls[1][2].close).toEqual({ close: 'release' });
    expect(w.calls[1][2].opId).toBe(w.calls[0][2].opId);
    expect(w.out).toMatchObject({ state: 'kept', plainLines: { call: { made: false, why: 'no_time' }, test: { shown: null, refused: { reason: 'missing', category: 'no_time' } } } });
    expect(w.inside).toBe(0);
  });
  it('a reservation and a keeping write that both never answer: the stage still answers at second 28', async () => {
    const w = timed({ reserve: never, record: never });
    await vi.advanceTimersByTimeAsync(28_000 - 9_000 - 1);
    expect(w.out).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(w.out).toEqual({ state: 'not_kept' });
    expect(w.whats()).toEqual(['reserve@9000', 'record@24000']);
    expect(w.inside).toBe(0);
  });
  it('the keeping write fails and the closing write never answers: a second log line at second 28, and still an answer', async () => {
    let n = 0;
    const w = timed({ record: () => { n += 1; return n === 1 ? failing('FirestoreError', 10)() : never(); } });
    await vi.advanceTimersByTimeAsync(28_000 - 9_000);
    expect(w.out).toEqual({ state: 'failed' });
    expect(w.whats()).toEqual(['reserve@9000', 'turn@9000', 'record@10500', 'record@10500']);
    expect(w.calls[3][2].close).toEqual(SETTLED);
    expect(saidOf()).toEqual([
      `[plain-lines] PLAIN_LINES_STAGE_FAILED ${S}: FirestoreError 10`,
      // LK-2: the closing write was started and may still land, so the line does not say the sweep closes it
      `[plain-lines] PLAIN_LINES_SPEND_NOT_CLOSED ${S}: no answer by the deadline; closed by that write if it lands, else by the ledger's sweep at its maximum`,
    ]);
  });
  it('the keeping write fails too late for a closing write to start (past second 27.75): none is sent, and the log says the sweep closes the money (LK-2)', async () => {
    const w = timed({ record: () => new Promise((_resolve, reject) => { setTimeout(() => reject(Object.assign(new Error(`the write for ${UID} failed`), { name: 'FirestoreError', code: 10 })), 27_900 - 10_500); }) });
    await vi.advanceTimersByTimeAsync(27_900 - 9_000 - 1);
    expect(w.out).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(w.out).toEqual({ state: 'failed' });
    await vi.advanceTimersByTimeAsync(10_000);
    // the keeping write was the last write sent: no closing write followed it
    expect(w.whats()).toEqual(['reserve@9000', 'turn@9000', 'record@10500']);
    expect(saidOf()).toEqual([
      `[plain-lines] PLAIN_LINES_STAGE_FAILED ${S}: FirestoreError 10`,
      `[plain-lines] PLAIN_LINES_SPEND_NOT_CLOSED ${S}: no time left to start; the ledger's sweep closes it at its maximum`,
    ]);
    expect(w.inside).toBe(0);
  });
  it('a write that fails after the stage stopped waiting for it is nobody\'s to catch: no unhandled failure, no further line', async () => {
    const w = timed({ record: () => new Promise((_resolve, reject) => { setTimeout(() => reject(new Error('late failure')), 40_000); }) });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(w.out).toEqual({ state: 'not_kept' });
    expect(saidOf()).toHaveLength(1);
  });
  // two rows from the planted bugs' run on the final code: each of these two bugs was caught by no row
  it('with less than a write\'s least time left, the turnstile is not even asked', async () => {
    const asked = vi.fn(async (work) => work());
    // past second 27.75: no time for a call, and no time to start the keeping write
    const w = timed({ elapsed: 27_800, inTurn: asked });
    await vi.advanceTimersByTimeAsync(0);
    expect(w.out).toEqual({ state: 'not_kept' });
    expect(asked).not.toHaveBeenCalled();
    expect(w.calls).toEqual([]);
    expect(saidOf()).toEqual([`[plain-lines] PLAIN_LINES_WRITE_LATE ${S}: no time left to start`]);
  });
  it('writes that answered leave no timer of the stage running', async () => {
    const w = timed({});
    await vi.advanceTimersByTimeAsync(1_500);
    expect(w.out).toMatchObject({ state: 'kept' });
    expect(vi.getTimerCount()).toBe(0);
  });
});
