// api/_utils/plainLines/call.test.js
//
// Plain plan ideas, Part B: THE CALL (call.js): its clock, its one attempt, what it sets aside and how that closes, and
// the two lines it leaves, each refused apart. The model is a double: no network. Made-up forms only; the lines the
// double "writes" are filler about kettles and lanterns.

import { describe, it, expect, vi } from 'vitest';
import {
  PLAIN_CALL_MS, PLAIN_CALL_BY_MS, PLAIN_CALL_MIN_MS, PLAIN_CALL_ATTEMPTS, PLAIN_SPEND_LINE, PLAIN_SPEND_PURPOSE, PLAIN_REQUEST_MAX_BYTES,
  callBudgetOf, plainReservationOf, plainOpIdOf, plainCloseOf, noCallOf, runPlainCall, plainLinesFrom,
} from './call.js';
import { PLAIN_OUTPUT_TOKENS, PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION, PLAIN_SYSTEM_BOTH, PLAIN_SYSTEM_QUESTION, plainRequestOf } from './prompt.js';
import { plainInputOf, priceClauseOf } from './lines.js';
import { MODELS, MODEL_PRICES, RETRY_MIN_REMAINING_MS, runTurn } from '../sharedResearch/modelTurn.js';
import { FORM_SPEND_LINE, OUTPUT_FORMAT_ALLOWANCE_TOKENS, utf8BytesOf } from '../sharedResearch/formSpend.js';
import { INVESTIGATION_QUESTION_MAX } from '../../../src/constants/sharedResearch.js';
import { TYPED_WORDS, formOf } from './__fixtures__/forms.js';

const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const inputOf = (o) => plainInputOf(formOf(o));
/** A model double: answers what it is told, and keeps what it was sent. */
const turnOf = (answer) => {
  const sent = [];
  const turn = async (args) => { sent.push(args); return typeof answer === 'function' ? answer(args) : answer; };
  return { turn, sent };
};
const okOf = (output, over = {}) => ({ ok: true, output, usage: { input: 1234, output: 56 }, model: MODELS.step, attempts: 1, elapsedMs: 1500, costUsd: 0.003028, stopReason: 'end_turn', ...over });

describe('THE CLOCK: the smaller of 6 seconds and the time left to second 26.5; under 2.5 seconds, no call', () => {
  it('its three numbers, and one attempt', () => {
    expect([PLAIN_CALL_MS, PLAIN_CALL_BY_MS, PLAIN_CALL_MIN_MS, PLAIN_CALL_ATTEMPTS]).toEqual([6000, 26500, 2500, 1]);
  });
  it.each([
    ['the form finished at second 9: the whole 6 seconds', 9_000, 6000],
    ['at second 20.5: exactly 6 seconds are left', 20_500, 6000],
    ['at second 20.501: a millisecond less', 20_501, 5999],
    ['at second 22: 4.5 seconds', 22_000, 4500],
    ['at second 24: exactly 2.5 seconds, a call', 24_000, 2500],
    ['at second 24.001: under 2.5 seconds, no call', 24_001, 0],
    ['at second 26.5: no call', 26_500, 0],
    ['past second 26.5: no call', 29_000, 0],
    ['at once', 0, 6000],
  ])('%s', (_name, elapsed, budget) => {
    const t0 = 1_800_000_000_000;
    expect(callBudgetOf({ t0, nowMs: t0 + elapsed })).toBe(budget);
  });
  it('a clock that cannot be read gives no call', () => {
    expect(callBudgetOf({ t0: undefined, nowMs: 5 })).toBe(0);
    expect(callBudgetOf({ t0: 5, nowMs: Number.NaN })).toBe(0);
  });
});

describe('THE MONEY: what the call sets aside', () => {
  it('on the research form\'s line, under its own name, for one attempt on the fill step\'s model, with no search', () => {
    expect(PLAIN_SPEND_LINE).toBe(FORM_SPEND_LINE);
    expect(PLAIN_SPEND_PURPOSE).toBe('plain_lines');
    expect(plainReservationOf()).toEqual({
      purpose: 'plain_lines',
      model: {
        id: MODELS.step,
        maxInputTokens: PLAIN_REQUEST_MAX_BYTES + utf8BytesOf(JSON.stringify(PLAIN_SCHEMA_BOTH)) + OUTPUT_FORMAT_ALLOWANCE_TOKENS,
        maxOutputTokens: PLAIN_OUTPUT_TOKENS,
        attempts: 1,
        cacheTtl: 'none',
        serverTools: [],
      },
      searches: 0,
    });
  });
  it('the most one call can cost, from the price list: about two cents; the ledger sets aside a little more, at its dearest input rate', () => {
    const { model } = plainReservationOf();
    const price = MODEL_PRICES[model.id];
    const most = (model.maxInputTokens * price.inputPerMTok + model.maxOutputTokens * price.outputPerMTok) / 1e6;
    expect(model.maxInputTokens).toBe(10398);
    expect(most).toBeCloseTo(0.022796, 6);
    // the ledger's own maximum (every input token as a 5-minute cache write, 1.25 times the base rate): what is set
    // aside, and what a call whose usage is not known is charged (writers.test.js holds it on the ledger itself)
    expect((model.maxInputTokens * price.inputPerMTok * 1.25 + model.maxOutputTokens * price.outputPerMTok) / 1e6).toBeCloseTo(0.027995, 6);
  });
  it('the larger answer shape is the one the set-aside counts', () => {
    expect(utf8BytesOf(JSON.stringify(PLAIN_SCHEMA_BOTH))).toBeGreaterThan(utf8BytesOf(JSON.stringify(PLAIN_SCHEMA_QUESTION)));
  });
  it('the largest request the stored fields allow fits under the bound the set-aside is sized on', () => {
    // a stored test at its longest (200 characters), a long figure, a question at its longest, a long name
    const request = plainRequestOf({
      tests: true,
      company: 'Z'.repeat(80), route: 'company',
      test: { check: 'figure', text: 'x'.repeat(200), figure: '9'.repeat(120), day: null },
      question: `${'q'.repeat(INVESTIGATION_QUESTION_MAX - 1)}?`,
    });
    expect(PLAIN_REQUEST_MAX_BYTES).toBe(7000);
    expect(utf8BytesOf(request.system) + utf8BytesOf(request.user)).toBe(6917);
    expect(utf8BytesOf(request.system) + utf8BytesOf(request.user)).toBeLessThanOrEqual(PLAIN_REQUEST_MAX_BYTES);
    expect(utf8BytesOf(PLAIN_SYSTEM_BOTH)).toBeGreaterThan(utf8BytesOf(PLAIN_SYSTEM_QUESTION));
  });
  it('the ledger id comes from the session, the finishing step and its attempt; each changes it', () => {
    const base = { sessionId: 'session-1', stepId: 'step-1', attempt: '2026-12-27T20:00:00.000Z' };
    const id = plainOpIdOf(base);
    expect(id).toMatch(/^plain-[0-9a-f]{64}$/);
    expect(plainOpIdOf({ ...base })).toBe(id);
    expect(plainOpIdOf({ ...base, sessionId: 'session-2' })).not.toBe(id);
    expect(plainOpIdOf({ ...base, stepId: 'step-2' })).not.toBe(id);
    expect(plainOpIdOf({ ...base, attempt: '2026-12-27T20:00:01.000Z' })).not.toBe(id);
    expect(() => plainOpIdOf({ sessionId: 'session-1', stepId: 'step-1' })).toThrow(/operation id/);
  });
  it('how the set-aside closes: released when no call was made; settled at the real usage; settled unknown when the usage is not known', () => {
    expect(plainCloseOf(noCallOf('no_time'))).toEqual({ close: 'release' });
    expect(plainCloseOf(null)).toEqual({ close: 'release' });
    expect(plainCloseOf({ call: { made: true }, usage: { input: 1234, output: 56 } })).toEqual({ close: 'settle', attempts: [{ inputTokens: 1234, outputTokens: 56 }], searches: [] });
    // a call that was cut off or failed may still have been billed: its one attempt is settled as unknown
    expect(plainCloseOf({ call: { made: true }, usage: null })).toEqual({ close: 'settle', attempts: [null], searches: [] });
  });
});

describe('runPlainCall: once, under its clock, and it never throws', () => {
  it('sends the request of the form\'s stored fields to the fill step\'s model, capped in what it may write', async () => {
    const input = inputOf({ kind: 'figure' });
    const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    const out = await runPlainCall({ tests: true, input, budgetMs: 6000, turn });
    expect(sent).toHaveLength(1);
    const request = plainRequestOf({ tests: true, company: input.company.short, route: input.route, test: input.test, question: input.question.text });
    expect(sent[0]).toMatchObject({ kind: 'step', system: request.system, user: request.user, schema: request.schema, maxOutputTokens: PLAIN_OUTPUT_TOKENS });
    expect(Object.keys(sent[0]).sort()).toEqual(['deadlineAt', 'kind', 'maxOutputTokens', 'schema', 'signal', 'system', 'user']);
    expect(out).toEqual({
      call: { made: true, why: null, failed: null, timedOut: false, model: MODELS.step, inputTokens: 1234, outputTokens: 56, costUsd: 0.003028, elapsedMs: 1500, budgetMs: 6000 },
      usage: { input: 1234, output: 56 },
      output: { plainTest: LINE, plainQuestion: ASKED, end: 'done' },
    });
  });
  it('NEVER sends the player\'s typed words, for any kind of test or route', async () => {
    for (const kind of ['figure', 'date', 'news', 'price']) {
      for (const route of ['idea', 'direction', 'one_company']) {
        const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
        await runPlainCall({ tests: true, input: inputOf({ kind, route }), budgetMs: 6000, turn });
        const all = JSON.stringify({ system: sent[0].system, user: sent[0].user, schema: sent[0].schema });
        expect(all, `${kind}/${route}`).not.toContain('XYZZY');
        expect(all).not.toContain(TYPED_WORDS);
      }
    }
  });
  it('ONE ATTEMPT: the adapter is handed a deadline that leaves no room for its retry', async () => {
    const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    const before = Date.now();
    await runPlainCall({ tests: true, input: inputOf(), budgetMs: 6000, turn });
    // the adapter retries only while deadlineAt - now >= RETRY_MIN_REMAINING_MS
    expect(sent[0].deadlineAt - before).toBeLessThan(RETRY_MIN_REMAINING_MS);
    expect(sent[0].deadlineAt).toBeLessThanOrEqual(Date.now());
  });
  it('ONE ATTEMPT, through the real adapter: a transport error is not tried again', async () => {
    const create = vi.fn(async () => { const err = new Error('socket hang up'); err.code = 'ECONNRESET'; throw err; });
    const turn = (args) => runTurn({ ...args, create });
    const out = await runPlainCall({ tests: true, input: inputOf(), budgetMs: 6000, turn });
    expect(create).toHaveBeenCalledTimes(1);
    expect(out.call).toMatchObject({ made: true, failed: 'model_error', timedOut: false, costUsd: null });
    expect(out.output).toBeNull();
    expect(out.usage).toBeNull();
  });
  it('under 2.5 seconds: no call is made', async () => {
    for (const budgetMs of [0, 2499, -5, undefined, Number.NaN]) {
      const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
      const out = await runPlainCall({ tests: true, input: inputOf(), budgetMs, turn });
      expect(sent).toHaveLength(0);
      expect(out).toEqual(noCallOf('no_time', 0));
      expect(out.call.made).toBe(false);
    }
  });
  it('the call is cut off at its budget: a timeout, counted', async () => {
    vi.useFakeTimers();
    try {
      const turn = ({ signal }) => new Promise((resolve) => {
        signal.addEventListener('abort', () => resolve({ ok: false, reason: 'aborted', usage: null, model: MODELS.step, attempts: 1, elapsedMs: 2500, costUsd: null, stopReason: null }));
      });
      const running = runPlainCall({ tests: true, input: inputOf(), budgetMs: 2500, turn });
      await vi.advanceTimersByTimeAsync(2499);
      let settled = false;
      running.then(() => { settled = true; });
      await Promise.resolve();
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      // at its budget the call has ended. Looked at, not waited for: a call with no deadline would leave this row waiting, not red
      for (let i = 0; i < 50 && !settled; i += 1) await Promise.resolve();
      expect(settled).toBe(true);
      const out = await running;
      expect(out.call).toMatchObject({ made: true, failed: 'timeout', timedOut: true, budgetMs: 2500, costUsd: null, inputTokens: null });
      expect(out.output).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
  it('a call that answers in time leaves no timer behind', async () => {
    vi.useFakeTimers();
    try {
      const { turn } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
      await runPlainCall({ tests: true, input: inputOf(), budgetMs: 6000, turn });
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
  it.each([
    ['the model errors', { ok: false, reason: 'model_error_529', usage: null, model: MODELS.step, elapsedMs: 900, costUsd: null }, 'model_error'],
    ['the model refuses', { ok: false, reason: 'model_refusal', usage: { input: 1200, output: 3 }, model: MODELS.step, elapsedMs: 900, costUsd: 0.00243 }, 'model_error'],
    ['the answer is cut off', { ok: false, reason: 'output_cut_off', usage: { input: 1200, output: 200 }, model: MODELS.step, elapsedMs: 900, costUsd: 0.0044 }, 'bad_answer'],
    ['the answer cannot be read', { ok: false, reason: 'unparseable_output', usage: { input: 1200, output: 40 }, model: MODELS.step, elapsedMs: 900, costUsd: 0.0028 }, 'bad_answer'],
    ['the answer\'s last field is not the closed value', okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'almost' }), 'bad_answer'],
    ['the answer has no last field', okOf({ plainTest: LINE, plainQuestion: ASKED }), 'bad_answer'],
    ['the answer is a list', okOf([LINE, ASKED]), 'bad_answer'],
    ['the answer is nothing', okOf(null), 'bad_answer'],
    ['the adapter answers nothing', undefined, 'bad_answer'],
  ])('a failure is told, and no line is taken: %s', async (_name, answer, failed) => {
    const out = await runPlainCall({ tests: true, input: inputOf(), budgetMs: 6000, turn: turnOf(answer).turn });
    expect(out.call.made).toBe(true);
    expect(out.call.failed).toBe(failed);
    expect(out.call.timedOut).toBe(false);
    expect(out.output).toBeNull();
  });
  it('a failed call that was billed keeps its usage, so it is settled at what it cost', async () => {
    const out = await runPlainCall({ tests: true, input: inputOf(), budgetMs: 6000, turn: turnOf({ ok: false, reason: 'output_cut_off', usage: { input: 1200, output: 200 }, model: MODELS.step, elapsedMs: 900, costUsd: 0.0044 }).turn });
    expect(out.usage).toEqual({ input: 1200, output: 200 });
    expect(out.call).toMatchObject({ inputTokens: 1200, outputTokens: 200, costUsd: 0.0044 });
    expect(plainCloseOf(out)).toEqual({ close: 'settle', attempts: [{ inputTokens: 1200, outputTokens: 200 }], searches: [] });
  });
  it('an adapter that throws does not throw here', async () => {
    const out = await runPlainCall({ tests: true, input: inputOf(), budgetMs: 6000, turn: async () => { throw new Error('boom'); } });
    expect(out.call).toMatchObject({ made: true, failed: 'model_error', timedOut: false });
    expect(out.output).toBeNull();
    expect(plainCloseOf(out)).toEqual({ close: 'settle', attempts: [null], searches: [] });
  });
  it('a request past the bound is not sent', async () => {
    const input = inputOf({ kind: 'figure' });
    const big = { ...input, test: { ...input.test, figure: '9'.repeat(PLAIN_REQUEST_MAX_BYTES) } };
    const { turn, sent } = turnOf(okOf({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }));
    const out = await runPlainCall({ tests: true, input: big, budgetMs: 6000, turn });
    expect(sent).toHaveLength(0);
    expect(out).toEqual(noCallOf('request_too_large', 6000));
    expect(plainCloseOf(out)).toEqual({ close: 'release' });
  });
  it('a price test: the question alone is asked for', async () => {
    const { turn, sent } = turnOf(okOf({ plainQuestion: ASKED, end: 'done' }));
    const out = await runPlainCall({ tests: true, input: inputOf({ kind: 'price' }), budgetMs: 6000, turn });
    expect(sent[0].schema).toBe(PLAIN_SCHEMA_QUESTION);
    expect(sent[0].system).toBe(PLAIN_SYSTEM_QUESTION);
    expect(out.output).toEqual({ plainQuestion: ASKED, end: 'done' });
  });
});

describe('THE TWO LINES, each refused apart', () => {
  const made = (output) => ({ call: { made: true, why: null, failed: null }, usage: { input: 1, output: 1 }, output });
  it('both pass', () => {
    const lines = plainLinesFrom({ tests: true, input: inputOf({ kind: 'news' }), outcome: made({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }) });
    expect(lines).toEqual({
      test: { written: LINE, trimmed: null, refused: null, shown: LINE },
      testBy: 'model',
      question: { written: ASKED, trimmed: null, refused: null, shown: ASKED },
    });
  });
  it('a refused test does not refuse the question', () => {
    const lines = plainLinesFrom({ tests: true, input: inputOf({ kind: 'news' }), outcome: made({ plainTest: `${LINE}.`, plainQuestion: ASKED, end: 'done' }) });
    expect(lines.test.refused).toEqual({ reason: 'shape', category: 'end_mark' });
    expect(lines.test.shown).toBeNull();
    expect(lines.question).toEqual({ written: ASKED, trimmed: null, refused: null, shown: ASKED });
  });
  it('a refused question does not refuse the test', () => {
    const lines = plainLinesFrom({ tests: true, input: inputOf({ kind: 'news' }), outcome: made({ plainTest: LINE, plainQuestion: 'Does the lantern still burn', end: 'done' }) });
    expect(lines.question.refused).toEqual({ reason: 'shape', category: 'no_question_mark' });
    expect(lines.test).toEqual({ written: LINE, trimmed: null, refused: null, shown: LINE });
  });
  it('a line the answer left out is missing, alone', () => {
    const lines = plainLinesFrom({ tests: true, input: inputOf({ kind: 'news' }), outcome: made({ plainQuestion: ASKED, end: 'done' }) });
    expect(lines.test.refused).toEqual({ reason: 'missing', category: 'left_out' });
    expect(lines.question.shown).toBe(ASKED);
  });
  it('each line is read against its own stored line: a number of the stored test is refused in the question', () => {
    // the made-up figure test holds 1,121; the made-up question does not
    const lines = plainLinesFrom({ tests: true, input: inputOf({ kind: 'figure' }), outcome: made({ plainTest: 'the kettle holds fewer than 1,121 cups', plainQuestion: 'Does the lantern hold 1,121 cups?', end: 'done' }) });
    expect(lines.test.refused).toBeNull();
    expect(lines.question.refused).toEqual({ reason: 'number', category: 'digit' });
  });
  it('a date test\'s own day may stand in its plain test', () => {
    const lines = plainLinesFrom({ tests: true, input: inputOf({ kind: 'date' }), outcome: made({ plainTest: 'the lantern is not lit by June 30', plainQuestion: ASKED, end: 'done' }) });
    expect(lines.test.refused).toBeNull();
  });
  it('the end of the model\'s own answer is dropped per line, and counted', () => {
    const lines = plainLinesFrom({ tests: true, input: inputOf({ kind: 'news' }), outcome: made({ plainTest: `${LINE}"`, plainQuestion: `${ASKED}"\n}`, end: 'done' }) });
    expect(lines.test).toEqual({ written: `${LINE}"`, trimmed: 'closers', refused: null, shown: LINE });
    expect(lines.question).toEqual({ written: `${ASKED}"\n}`, trimmed: 'closers', refused: null, shown: ASKED });
  });
  it.each([
    ['no time for a call', noCallOf('no_time'), 'no_time'],
    ['the spend record refused it', noCallOf('spend_refused'), 'spend_refused'],
    ['a timeout', { call: { made: true, failed: 'timeout' }, usage: null, output: null }, 'timeout'],
    ['a model error', { call: { made: true, failed: 'model_error' }, usage: null, output: null }, 'model_error'],
    ['a bad answer', { call: { made: true, failed: 'bad_answer' }, usage: null, output: null }, 'bad_answer'],
  ])('no answer, both lines missing, with why: %s', (_name, outcome, category) => {
    const lines = plainLinesFrom({ tests: true, input: inputOf({ kind: 'figure' }), outcome });
    const missing = { written: null, trimmed: null, refused: { reason: 'missing', category }, shown: null };
    expect(lines).toEqual({ test: missing, testBy: 'model', question: missing });
  });
  it('A PRICE TEST: code writes the line, whatever the call did', () => {
    const input = inputOf({ kind: 'price' });
    const { clause } = priceClauseOf(input);
    const byCode = { written: null, trimmed: null, refused: null, shown: clause };
    // the call answered
    expect(plainLinesFrom({ tests: true, input, outcome: made({ plainQuestion: ASKED, end: 'done' }) })).toEqual({ test: byCode, testBy: 'code', question: { written: ASKED, trimmed: null, refused: null, shown: ASKED } });
    // no call at all: the price line is still there, at no cost
    const none = plainLinesFrom({ tests: true, input, outcome: noCallOf('no_time') });
    expect(none.test).toEqual(byCode);
    expect(none.testBy).toBe('code');
    expect(none.question.refused).toEqual({ reason: 'missing', category: 'no_time' });
    // a model that writes a test all the same is not heard
    expect(plainLinesFrom({ tests: true, input, outcome: made({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }) }).test).toEqual(byCode);
  });
  it('a price test whose line code cannot write is missing, with why', () => {
    const form = formOf({ kind: 'price' });
    form.fields.wrongIf.value = { ...form.fields.wrongIf.value, closeDate: null };
    const lines = plainLinesFrom({ tests: true, input: plainInputOf(form), outcome: made({ plainQuestion: ASKED, end: 'done' }) });
    expect(lines.test).toEqual({ written: null, trimmed: null, refused: { reason: 'missing', category: 'no_close_day' }, shown: null });
    expect(lines.testBy).toBe('code');
  });
});
