// api/_utils/planChecks/spend.test.js
//
// THE CHECK'S PAID STEPS ON THE PLAYER'S LEDGER (beta task 3.2, rule 6; rulings 6 and 9 of 22 Dec 2026): what a step
// sets aside, how its reservation closes, and what the pure check is told. spend.js is pure; the rows that say "the
// ledger" run the real one (playerSpend/store.js) on the wake store's in-memory database, so a reservation this file
// states is one the ledger takes, and a lost call is charged what was set aside. No model, no search, no network.

import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  CALL_LOST, OUT_OF_TIME, REQUEST_TOO_LARGE, SEARCH_FAILED, checkReservationOf, checkRequestOverOf, checkSettlementOf, costUnknownOf, stepAnswerOf, stepMadeOf, lostCallAnswerOf,
  lostAnswerOf, notMadeAfterLossOf, outOfTimeAnswerOf, searchFailedAnswerOf, tooLargeAnswerOf,
} from './spend.js';
import { STEP_ONE_SCHEMA, STEP_TWO_SCHEMA } from './paid.js';
import { CHECK_SPEND_LINE, CHECK_STEPS, STEP_ONE_MAX_BYTES, STEP_ONE_OUTPUT_TOKENS, STEP_TWO_MAX_BYTES, STEP_TWO_OUTPUT_TOKENS } from './model.js';
import { MODELS } from '../sharedResearch/modelTurn.js';
import { FORM_CALL_ATTEMPTS, OUTPUT_FORMAT_ALLOWANCE_TOKENS, utf8BytesOf } from '../sharedResearch/formSpend.js';
import { reservePlayerSpend, settlePlayerSpend, releasePlayerSpend } from '../playerSpend/store.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';

afterEach(() => { vi.restoreAllMocks(); });

const UID = 'player-one';
const AT = '2026-12-19T13:00:00.000Z';
const LATER = '2026-12-19T13:00:20.000Z';
const USAGE = { input: 1_200, output: 90 };
const turnOf = (over = {}) => ({ ok: true, output: { flagged: [1] }, usage: USAGE, model: 'model-of-the-row', attempts: 1, elapsedMs: 5, costUsd: 0.008, stopReason: 'end_turn', ...over });

describe('what a step sets aside (rule 6, ruling 6)', () => {
  it.each([
    ['one', STEP_ONE_MAX_BYTES, STEP_ONE_SCHEMA, STEP_ONE_OUTPUT_TOKENS],
    ['two', STEP_TWO_MAX_BYTES, STEP_TWO_SCHEMA, STEP_TWO_OUTPUT_TOKENS],
  ])('step %s: the monitoring line, the form\'s model, two attempts, no cache, no server tool, and its own ceilings', (step, maxBytes, schema, maxOutputTokens) => {
    const r = checkReservationOf({ step });
    expect(r).toEqual({
      line: 'monitoring', purpose: `check_step_${step}`,
      model: { id: MODELS.step, maxInputTokens: maxBytes + utf8BytesOf(JSON.stringify(schema)) + OUTPUT_FORMAT_ALLOWANCE_TOKENS, maxOutputTokens, attempts: FORM_CALL_ATTEMPTS, cacheTtl: 'none', serverTools: [] },
      searches: 0,
    });
    expect(r.line).toBe(CHECK_SPEND_LINE);
    // the input ceiling is above the request's byte ceiling by the schema and the allowance, and by nothing else
    expect(r.model.maxInputTokens - maxBytes - OUTPUT_FORMAT_ALLOWANCE_TOKENS).toBe(utf8BytesOf(JSON.stringify(schema)));
    expect(r.model.attempts).toBe(2);
  });
  it('the two steps differ where they should: step two reads more and may answer longer', () => {
    const one = checkReservationOf({ step: 'one' });
    const two = checkReservationOf({ step: 'two' });
    expect(two.model.maxInputTokens).toBeGreaterThan(one.model.maxInputTokens);
    expect(two.model.maxOutputTokens).toBeGreaterThan(one.model.maxOutputTokens);
    expect([one.purpose, two.purpose]).toEqual(['check_step_one', 'check_step_two']);
    expect(one.model.id).toBe(two.model.id);
  });
  it('one search is set aside only for a step two that asks for one', () => {
    expect(checkReservationOf({ step: 'two', search: true }).searches).toBe(1);
    expect(checkReservationOf({ step: 'two', search: false }).searches).toBe(0);
    expect(checkReservationOf({ step: 'two' }).searches).toBe(0);
    expect(checkReservationOf({ step: 'one', search: true }).searches).toBe(0);
    // only `true` asks: a truthy word does not
    expect(checkReservationOf({ step: 'two', search: 'yes' }).searches).toBe(0);
  });
  it.each([['three'], [undefined], [null], [1], ['ONE']])('a step that is not one of the two throws (%j)', (step) => {
    expect(() => checkReservationOf({ step })).toThrow(TypeError);
    expect(() => checkRequestOverOf({ step, system: '', user: '' })).toThrow(TypeError);
  });
  it('the steps are the model\'s two', () => {
    expect(CHECK_STEPS).toEqual(['one', 'two']);
  });
});

/** The real ledger over an empty in-memory store: reserve a step as store.js reserveStep states it. */
const ledgerDb = () => makeWakeDb({}, { nested: true });
const opPath = (opId) => `playerSpend/${UID}/ops/${opId}`;
const reserve = (db, opId, r, over = {}) => db.runTransaction((tx) => reservePlayerSpend(tx, db, {
  uid: UID, opId, line: r.line, purpose: r.purpose, sessionId: 'plan-1', model: r.model, searches: r.searches, nowIso: AT, ...over,
}));
const settle = (db, opId, s) => db.runTransaction((tx) => (s.close === 'release'
  ? releasePlayerSpend(tx, db, { uid: UID, opId, nowIso: LATER, modelCalls: 0, searches: 0 })
  : settlePlayerSpend(tx, db, { uid: UID, opId, nowIso: LATER, attempts: s.attempts, searches: s.searches })));

describe('the ledger takes what this file states (the real playerSpend store)', () => {
  it.each([
    ['one', false],
    ['two', false],
    ['two', true],
  ])('step %s (search: %s) is reserved for a fresh player, on the monitoring line, with a price for the model', async (step, search) => {
    const db = ledgerDb();
    const r = checkReservationOf({ step, search });
    expect(await reserve(db, `op-${step}`, r)).toMatchObject({ ok: true });
    const op = db.peek(opPath(`op-${step}`));
    expect(op).toMatchObject({ line: 'monitoring', purpose: `check_step_${step}`, state: 'reserved', model: { id: MODELS.step, attempts: 2, cacheTtl: 'none', serverTools: [] }, searches: { count: search ? 1 : 0 } });
    // a price row exists for the form's model (ruling 6: no row is added to the price table now): its maximum is a real amount
    expect(op.model.attemptMaxUsd).toBeGreaterThan(0);
    expect(op.maxUsd).toBeGreaterThanOrEqual(2 * op.model.attemptMaxUsd);
    const line = db.peek(`playerSpend/${UID}`).current.lines.monitoring;
    expect(line.reservations).toBe(1);
    expect(line.reservedUsd).toBe(op.maxUsd);
    for (const other of ['research_forms', 'film_room', 'archetype']) expect(db.peek(`playerSpend/${UID}`).current.lines[other].reservations).toBe(0);
  });
  it('planted: the same reservation naming a model with no price row is refused, and nothing is written', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const db = ledgerDb();
    const r = checkReservationOf({ step: 'one' });
    const refused = await reserve(db, 'op-x', { ...r, model: { ...r.model, id: 'a-model-with-no-price-row' } });
    expect(refused.ok).toBe(false);
    expect(db.everything()).toEqual({});
  });
  it('a search costs more to set aside than none', async () => {
    const db = ledgerDb();
    await reserve(db, 'op-plain', checkReservationOf({ step: 'two' }));
    await reserve(db, 'op-search', checkReservationOf({ step: 'two', search: true }));
    expect(db.peek(opPath('op-search')).maxUsd).toBeGreaterThan(db.peek(opPath('op-plain')).maxUsd);
  });
});

describe('a request against its ceiling', () => {
  it.each([
    ['one', STEP_ONE_MAX_BYTES],
    ['two', STEP_TWO_MAX_BYTES],
  ])('step %s: exactly the ceiling fits, one byte more does not, and the sizes are said', (step, maxBytes) => {
    const system = 's'.repeat(100);
    expect(checkRequestOverOf({ step, system, user: 'u'.repeat(maxBytes - 100) })).toBe(null);
    expect(checkRequestOverOf({ step, system, user: 'u'.repeat(maxBytes - 99) })).toEqual({ systemBytes: 100, userBytes: maxBytes - 99, maxBytes });
    expect(checkRequestOverOf({ step, system: '', user: '' })).toBe(null);
  });
  it('the measure is bytes, not characters: a two-byte letter counts twice', () => {
    const half = STEP_ONE_MAX_BYTES / 2;
    expect(checkRequestOverOf({ step: 'one', system: '', user: 'é'.repeat(half) })).toBe(null);
    const over = checkRequestOverOf({ step: 'one', system: '', user: 'é'.repeat(half + 1) });
    expect(over).toEqual({ systemBytes: 0, userBytes: STEP_ONE_MAX_BYTES + 2, maxBytes: STEP_ONE_MAX_BYTES });
    // the same text counted in characters would fit with room to spare
    expect('é'.repeat(half + 1).length).toBeLessThan(STEP_ONE_MAX_BYTES);
    // step two's ceiling is its own: what is over for step one fits step two
    expect(checkRequestOverOf({ step: 'two', system: '', user: 'é'.repeat(half + 1) })).toBe(null);
  });
});

describe('how a reservation closes: from what the step STARTED', () => {
  it('nothing started is a release', () => {
    expect(checkSettlementOf()).toEqual({ close: 'release' });
    expect(checkSettlementOf({ called: false, searched: false })).toEqual({ close: 'release' });
    // a turn handed in without `called` is not a call: the caller says what it started
    expect(checkSettlementOf({ turn: turnOf() })).toEqual({ close: 'release' });
  });
  it('a call that reported its usage as the form\'s turn does settles that one attempt, cost known', () => {
    expect(checkSettlementOf({ called: true, turn: turnOf() })).toEqual({ close: 'settle', attempts: [{ inputTokens: 1_200, outputTokens: 90 }], searches: [], costUnknown: false });
    // a failed turn that still reported its usage is settled at that usage too
    expect(checkSettlementOf({ called: true, turn: turnOf({ ok: false, reason: 'refused' }) })).toEqual({ close: 'settle', attempts: [{ inputTokens: 1_200, outputTokens: 90 }], searches: [], costUnknown: false });
  });
  it('a call that retried once: the first attempt is unknown, the second is its usage', () => {
    expect(checkSettlementOf({ called: true, turn: turnOf({ attempts: 2 }) })).toEqual({ close: 'settle', attempts: [null, { inputTokens: 1_200, outputTokens: 90 }], searches: [], costUnknown: true });
  });
  it.each([
    ['the provider\'s own shape', { input_tokens: 1_200, output_tokens: 90 }],
    ['an extra field', { input: 1_200, output: 90, cache: 4 }],
    ['no input token', { input: 0, output: 90 }],
    ['none', null],
    ['a word', 'lots'],
  ])('a usage in any other shape (%s) is cost unknown, and every attempt the turn may have made is unknown', (_name, usage) => {
    expect(checkSettlementOf({ called: true, turn: turnOf({ usage }) })).toEqual({ close: 'settle', attempts: [null, null], searches: [], costUnknown: true });
  });
  it('a call that threw before it answered: every attempt unknown', () => {
    expect(checkSettlementOf({ called: true, turn: null })).toEqual({ close: 'settle', attempts: [null, null], searches: [], costUnknown: true });
  });
  it('a call lost in a crash (ruling 9): every attempt unknown, and one unknown search exactly when one was set aside', () => {
    expect(checkSettlementOf({ lost: true })).toEqual({ close: 'settle', attempts: [null, null], searches: [], costUnknown: true });
    expect(checkSettlementOf({ lost: true, reservedSearches: 0 })).toEqual({ close: 'settle', attempts: [null, null], searches: [], costUnknown: true });
    expect(checkSettlementOf({ lost: true, reservedSearches: 1 })).toEqual({ close: 'settle', attempts: [null, null], searches: [null], costUnknown: true });
    // lost is lost whatever else is handed in: a usage that looks known does not make it cheaper
    expect(checkSettlementOf({ lost: true, reservedSearches: 1, called: true, turn: turnOf(), searched: true, search: { costDollars: 0.005 } })).toEqual({ close: 'settle', attempts: [null, null], searches: [null], costUnknown: true });
    // only `true` is lost
    expect(checkSettlementOf({ lost: 'yes' })).toEqual({ close: 'release' });
  });
  it('a search alone (the request was then too large to send): the search at its reported cost, and no attempt', () => {
    expect(checkSettlementOf({ searched: true, search: { items: [], costDollars: 0.005 } })).toEqual({ close: 'settle', attempts: [], searches: [0.005], costUnknown: false });
  });
  it.each([
    ['it threw before answering', null],
    ['it answered an error', { error: 'retrieval_timeout', elapsedMs: 8_000 }],
    ['it reported no cost', { items: [] }],
    ['it reported a cost of nothing', { items: [], costDollars: 0 }],
    ['it reported a cost that is not a number', { items: [], costDollars: '0.005' }],
  ])('a search whose cost is not known (%s) is one unknown search', (_name, search) => {
    expect(checkSettlementOf({ searched: true, search })).toEqual({ close: 'settle', attempts: [], searches: [null], costUnknown: true });
  });
  it('a search and a call: both, each by its own rule', () => {
    expect(checkSettlementOf({ searched: true, search: { costDollars: 0.004 }, called: true, turn: turnOf() }))
      .toEqual({ close: 'settle', attempts: [{ inputTokens: 1_200, outputTokens: 90 }], searches: [0.004], costUnknown: false });
    expect(checkSettlementOf({ searched: true, search: null, called: true, turn: turnOf() }).costUnknown).toBe(true);
    expect(checkSettlementOf({ searched: true, search: { costDollars: 0.004 }, called: true, turn: null }).costUnknown).toBe(true);
  });
});

describe('the ledger\'s charge for each way of closing (the real playerSpend store)', () => {
  const closedOf = async ({ step = 'two', search = false, settlement }) => {
    const db = ledgerDb();
    await reserve(db, 'op-1', checkReservationOf({ step, search }));
    const answer = await settle(db, 'op-1', settlement);
    return { answer, op: db.peek(opPath('op-1')), ledger: db.peek(`playerSpend/${UID}`) };
  };
  it('a lost call is charged the whole amount set aside, its parts counted as unknown', async () => {
    const plain = await closedOf({ settlement: checkSettlementOf({ lost: true, reservedSearches: 0 }) });
    expect(plain.answer).toMatchObject({ ok: true });
    expect(plain.op).toMatchObject({ state: 'settled', closedBy: 'settle', attemptsMade: 2, searchesMade: 0, unknownParts: 2 });
    expect(plain.op.chargeUsd).toBe(plain.op.maxUsd);
    const searched = await closedOf({ search: true, settlement: checkSettlementOf({ lost: true, reservedSearches: 1 }) });
    expect(searched.op).toMatchObject({ state: 'settled', attemptsMade: 2, searchesMade: 1, unknownParts: 3 });
    expect(searched.op.chargeUsd).toBe(searched.op.maxUsd);
    expect(searched.ledger.current.lines.monitoring.reservedUsd).toBe(0);
  });
  it('a call whose usage is known is charged less than what was set aside, and nothing is counted as unknown', async () => {
    const { op, ledger } = await closedOf({ step: 'one', settlement: checkSettlementOf({ called: true, turn: turnOf() }) });
    expect(op).toMatchObject({ state: 'settled', attemptsMade: 1, unknownParts: 0 });
    expect(op.chargeUsd).toBeGreaterThan(0);
    expect(op.chargeUsd).toBeLessThan(op.model.attemptMaxUsd);
    expect(ledger.current.flags.unknownParts).toBe(0);
  });
  it('a usage in the provider\'s own shape is charged at the maximum: the whole amount set aside', async () => {
    const { op } = await closedOf({ step: 'one', settlement: checkSettlementOf({ called: true, turn: turnOf({ usage: { input_tokens: 1_200, output_tokens: 90 } }) }) });
    expect(op).toMatchObject({ attemptsMade: 2, unknownParts: 2 });
    expect(op.chargeUsd).toBe(op.maxUsd);
  });
  it('a release charges nothing', async () => {
    const { answer, op, ledger } = await closedOf({ settlement: checkSettlementOf() });
    expect(answer).toMatchObject({ ok: true });
    expect(op.state).not.toBe('reserved');
    expect(op.chargeUsd).toBe(0);
    expect(ledger.current.lines.monitoring).toMatchObject({ reservedUsd: 0, settledUsd: 0 });
  });
});

describe('what the pure check is told (check.js paidStep): never the model\'s words beyond the parsed output', () => {
  it('a turn that answered: the parsed output, the model, the cost, the usage, the attempts and what the search found', () => {
    const found = { items: [{ index: 1, url: 'https://example.com/a', title: 'A page' }], costDollars: 0.005 };
    const answer = stepAnswerOf({ turn: turnOf({ text: 'RAW-WORDS-OF-THE-MODEL', raw: { content: 'RAW-WORDS-OF-THE-MODEL' }, stopReason: 'end_turn' }), found, searched: true });
    expect(answer).toEqual({ ok: true, output: { flagged: [1] }, model: 'model-of-the-row', costUsd: 0.008, elapsedMs: 5, searchCostUsd: 0.005, searched: true, usage: USAGE, attempts: 1, found, costUnknown: false });
    // nothing else of the turn is passed on
    expect(Object.keys(answer).sort()).toEqual(['attempts', 'costUnknown', 'costUsd', 'elapsedMs', 'found', 'model', 'ok', 'output', 'searchCostUsd', 'searched', 'usage']);
    expect(JSON.stringify(answer)).not.toContain('RAW-WORDS-OF-THE-MODEL');
  });
  it('a turn with no model named, no cost and no attempt count: the form\'s model, and nulls', () => {
    // no usage the ledger can read: the step is charged at its set-aside, and the answer says its cost is not known
    expect(stepAnswerOf({ turn: { ok: true, output: { flagged: [] } } })).toEqual({ ok: true, output: { flagged: [] }, model: MODELS.step, costUsd: null, elapsedMs: null, searchCostUsd: null, searched: false, usage: null, attempts: null, found: null, costUnknown: true });
  });
  it('the cost is said to be not known exactly when the ledger charges a part at its set-aside: a retried turn, an unread usage, a search with no cost', () => {
    const turn = turnOf({});
    const found = { items: [], costDollars: 0.005 };
    // one attempt, its usage read, no search or a search that reported its cost: every part is known
    expect(stepAnswerOf({ turn }).costUnknown).toBe(false);
    expect(stepAnswerOf({ turn, found, searched: true }).costUnknown).toBe(false);
    // the turn answered on its second attempt: the first attempt's cost is not known (the ledger charges it at its maximum)
    expect(stepAnswerOf({ turn: { ...turn, attempts: 2 } }).costUnknown).toBe(true);
    expect(stepAnswerOf({ turn: { ...turn, ok: false, reason: 'model_error_529', attempts: 2 } }).costUnknown).toBe(true);
    // a search that reported no cost
    expect(stepAnswerOf({ turn, found: { items: [] }, searched: true }).costUnknown).toBe(true);
    expect(tooLargeAnswerOf({ found: { items: [] }, searched: true }).costUnknown).toBe(true);
    expect(tooLargeAnswerOf({ found, searched: true }).costUnknown).toBe(false);
    // and the flag never disagrees with the settlement the ledger is handed
    for (const made of [{ called: true, turn }, { called: true, turn: { ...turn, attempts: 2 } }, { called: true, turn, searched: true, found: { items: [] } }, { searched: true, found }, { searched: true, found: { error: 'retrieval_timeout' } }]) {
      expect(costUnknownOf(made)).toBe(checkSettlementOf({ ...made, search: made.found ?? null }).costUnknown);
    }
  });
  it('what a step made, as the check\'s document keeps it: was the model called, was the search made, and what each reported', () => {
    const turn = turnOf({});
    expect(stepMadeOf({})).toEqual({ called: false, searched: false, costUsd: null, searchCostUsd: null });
    expect(stepMadeOf({ called: true, turn })).toEqual({ called: true, searched: false, costUsd: 0.008, searchCostUsd: null });
    expect(stepMadeOf({ called: true, turn, searched: true, found: { items: [], costDollars: 0.005 } })).toEqual({ called: true, searched: true, costUsd: 0.008, searchCostUsd: 0.005 });
    // a search made and no call (the request was too large, the search failed, the time ran out): the search alone
    expect(stepMadeOf({ searched: true, found: { error: 'retrieval_timeout' } })).toEqual({ called: false, searched: true, costUsd: null, searchCostUsd: null });
    // a turn's cost is never kept for a call that was not made
    expect(stepMadeOf({ called: false, turn })).toEqual({ called: false, searched: false, costUsd: null, searchCostUsd: null });
  });
  it('the answers for a step that was not made: after a lost call, a search that did not answer, no time left', () => {
    // each says whether its search was made, so the record never says "searched" for a search that was not
    expect(notMadeAfterLossOf()).toMatchObject({ ok: false, reason: CALL_LOST, called: false, searched: false, costUnknown: false, costUsd: null });
    expect(searchFailedAnswerOf()).toMatchObject({ ok: false, reason: SEARCH_FAILED, called: false, searched: true, searchFailed: true, costUnknown: true, costUsd: null, searchCostUsd: null });
    expect(outOfTimeAnswerOf()).toMatchObject({ ok: false, reason: OUT_OF_TIME, called: false, searched: false, costUnknown: false, costUsd: null, searchCostUsd: null });
    expect(outOfTimeAnswerOf({ found: { items: [], costDollars: 0.005 }, searched: true })).toMatchObject({ called: false, searched: true, costUnknown: false, searchCostUsd: 0.005 });
    for (const a of [notMadeAfterLossOf(), searchFailedAnswerOf(), outOfTimeAnswerOf()]) expect(a).not.toHaveProperty('output');
  });
  it('a turn that failed: its reason, never an output; its cost is unknown exactly when its usage cannot be read', () => {
    const failed = stepAnswerOf({ turn: turnOf({ ok: false, reason: 'model_error_529', output: { flagged: [1] }, text: 'RAW-WORDS-OF-THE-MODEL' }) });
    expect(failed).toEqual({ ok: false, reason: 'model_error_529', model: 'model-of-the-row', costUsd: 0.008, elapsedMs: 5, searchCostUsd: null, searched: false, costUnknown: false });
    expect(JSON.stringify(failed)).not.toContain('RAW-WORDS-OF-THE-MODEL');
    expect(failed).not.toHaveProperty('output');
    expect(stepAnswerOf({ turn: turnOf({ ok: false, reason: 'aborted', usage: null, costUsd: null }) })).toEqual({ ok: false, reason: 'aborted', model: 'model-of-the-row', costUsd: null, elapsedMs: 5, searchCostUsd: null, searched: false, costUnknown: true });
    // no reason given, or no turn at all: a model error, said
    expect(stepAnswerOf({ turn: turnOf({ ok: false, reason: '' }) }).reason).toBe('model_error');
    expect(stepAnswerOf({ turn: null })).toEqual({ ok: false, reason: 'model_error', model: MODELS.step, costUsd: null, elapsedMs: null, searchCostUsd: null, searched: false, costUnknown: true });
  });
  it('the search\'s cost is said only when a search was made and reported one', () => {
    const found = { items: [], costDollars: 0.005 };
    expect(stepAnswerOf({ turn: turnOf(), found, searched: true }).searchCostUsd).toBe(0.005);
    expect(stepAnswerOf({ turn: turnOf(), found, searched: false }).searchCostUsd).toBe(null);
    expect(stepAnswerOf({ turn: turnOf(), found: null, searched: true }).searchCostUsd).toBe(null);
    expect(stepAnswerOf({ turn: turnOf(), found: { items: [], costDollars: 0 }, searched: true }).searchCostUsd).toBe(null);
    expect(stepAnswerOf({ turn: turnOf(), found: { error: 'retrieval_failed', costDollars: 0.005 }, searched: true }).searchCostUsd).toBe(null);
  });
  it('a call lost in a crash: no second call, its cost not known', () => {
    expect(CALL_LOST).toBe('call_lost');
    // `searched: null`: whether its search was made went with the run, so nobody knows
    expect(lostCallAnswerOf()).toEqual({ ok: false, reason: 'call_lost', searched: null, model: MODELS.step, costUsd: null, costUnknown: true, elapsedMs: null });
  });
  it('a step whose money is settled and whose answer was lost with its run: the same reason, its cost known', () => {
    expect(lostAnswerOf()).toEqual({ ok: false, reason: 'call_lost', searched: null, model: MODELS.step, costUsd: null, costUnknown: false, elapsedMs: null });
    // each call makes its own object: one answer changed does not change the next
    const first = lostAnswerOf();
    first.costUsd = 9;
    expect(lostAnswerOf().costUsd).toBe(null);
  });
  it('a request built larger than its ceiling: no call was made, and the search made before it keeps its cost', () => {
    expect(REQUEST_TOO_LARGE).toBe('request_too_large');
    expect(tooLargeAnswerOf()).toEqual({ ok: false, reason: 'request_too_large', called: false, searched: false, model: MODELS.step, costUsd: null, costUnknown: false, elapsedMs: null, searchCostUsd: null });
    expect(tooLargeAnswerOf({ found: { items: [], costDollars: 0.005 }, searched: true }).searched).toBe(true);
    expect(tooLargeAnswerOf({ found: { items: [], costDollars: 0.005 }, searched: true }).searchCostUsd).toBe(0.005);
    expect(tooLargeAnswerOf({ found: { items: [], costDollars: 0.005 }, searched: false }).searchCostUsd).toBe(null);
  });
});
