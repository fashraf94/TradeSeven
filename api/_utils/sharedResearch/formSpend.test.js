// api/_utils/sharedResearch/formSpend.test.js
//
// The research form's paid calls on the player's ledger (beta task 2.3, session 2): what each step kind sets aside
// (printed, per kind), that the ledger prices every kind's reservation, the read's bound against its largest possible
// request (no ceiling at run time: ruling 1 names the step only), the step's ceiling measured in UTF-8 bytes, the
// operation's id, and how a step's turn and search become a
// settlement, a release or an open reservation. Pure: no store, no clock, no network.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  FORM_SPEND_LINE, FORM_STEP_MAX_BYTES, FORM_READ_MAX_BYTES, OUTPUT_FORMAT_ALLOWANCE_TOKENS, FORM_CALL_ATTEMPTS, FORM_SPEND_SEARCHES,
  FORM_SPEND_KINDS, utf8BytesOf, formSchemaOf, formRequestMaxBytesOf, formReservationOf, formRequestOverOf, formSpendOpIdOf,
  ledgerUsageOf, attemptsOf, searchesOf, settlementOf, failureCloseOf, formSpendRefusalOf,
} from './formSpend.js';
import { FORM_SCHEMAS, SEARCHING_KINDS, FORM_AREA_SCHEMA, FORM_READ_SCHEMA } from './formSchema.js';
import { buildFormReadSystemPrompt, renderFormReadUser } from './formPrompt.js';
import { cleanPlayerText, OBSERVATION_MAX } from './session.js';
import { MODELS } from './modelTurn.js';
import { FORM_STEP_OUTPUT_TOKENS, FORM_READ_OUTPUT_TOKENS } from '../../../src/constants/sharedResearch.js';
import { planReserve } from '../playerSpend/ledger.js';
import { maxCallChargeMicros, nanosOf, usdOf, NANOS_PER_MICRO } from '../playerSpend/money.js';
import { SEARCH_SET_ASIDE_USD } from '../playerSpend/limits.js';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const source = (f) => readFileSync(`${HERE}${f}`, 'utf8').replace(/\r\n/g, '\n');
const NOW = '2026-12-17T15:00:00.000Z';
const RUNNING = Object.freeze({ running: true, state: 'missing' });

/** One attempt's maximum and the step's, in nano-dollars, as the ledger works them out from a kind's reservation. */
function maximaOf(kind) {
  const { model, searches } = formReservationOf(kind);
  const attempt = maxCallChargeMicros({ modelId: model.id, maxInputTokens: model.maxInputTokens, maxOutputTokens: model.maxOutputTokens }) * NANOS_PER_MICRO;
  return { attempt, step: model.attempts * attempt + searches * nanosOf(SEARCH_SET_ASIDE_USD) };
}

describe('what a step sets aside (the go\'s item 1)', () => {
  it('the kinds are the form\'s: the read, the area, and the four the schemas name; each searches as the route does', () => {
    expect([...FORM_SPEND_KINDS].sort()).toEqual(['area', 'read', ...Object.keys(FORM_SCHEMAS)].sort());
    // the route searches on every step but the retry, and the read is its own request with no search
    expect(Object.entries(FORM_SPEND_SEARCHES).filter(([, n]) => n === 1).map(([k]) => k).sort()).toEqual(['area', ...SEARCHING_KINDS].sort());
    expect(Object.entries(FORM_SPEND_SEARCHES).filter(([, n]) => n === 0).map(([k]) => k).sort()).toEqual(['read', 'retry']);
    expect(FORM_SPEND_LINE).toBe('research_forms');
  });

  it('each kind\'s ceilings: the request\'s bytes, its schema\'s bytes and the allowance; the output of its kind; two attempts; no cache, no server tool', () => {
    // the schema's bytes as the route sends it, pinned: a schema that grows moves its reservation, and this row
    // (the area's schema grew by 400 bytes with its words version 2, 24 Dec 2026: longer descriptions, the same fields)
    const SCHEMA_BYTES = { read: 894, area: 3_968, find: 4_684, link: 2_278, fill: 3_535, retry: 2_340 };
    for (const kind of FORM_SPEND_KINDS) {
      expect(formSchemaOf(kind), kind).toBe(kind === 'read' ? FORM_READ_SCHEMA : kind === 'area' ? FORM_AREA_SCHEMA : FORM_SCHEMAS[kind]);
      expect(utf8BytesOf(JSON.stringify(formSchemaOf(kind))), kind).toBe(SCHEMA_BYTES[kind]);
      const r = formReservationOf(kind);
      expect(r, kind).toEqual({
        purpose: `form_${kind}`,
        model: {
          id: MODELS.step,
          maxInputTokens: formRequestMaxBytesOf(kind) + SCHEMA_BYTES[kind] + OUTPUT_FORMAT_ALLOWANCE_TOKENS,
          maxOutputTokens: kind === 'read' ? FORM_READ_OUTPUT_TOKENS : FORM_STEP_OUTPUT_TOKENS,
          attempts: FORM_CALL_ATTEMPTS,
          cacheTtl: 'none',
          serverTools: [],
        },
        searches: FORM_SPEND_SEARCHES[kind],
      });
    }
    expect(Object.fromEntries(FORM_SPEND_KINDS.map((k) => [k, formReservationOf(k).model.maxInputTokens]))).toEqual({
      read: 7_894, area: 46_968, find: 47_684, link: 45_278, fill: 46_535, retry: 45_340,
    });
    expect([FORM_STEP_MAX_BYTES, FORM_READ_MAX_BYTES, OUTPUT_FORMAT_ALLOWANCE_TOKENS]).toEqual([40_000, 4_000, 3_000]);
    expect(() => formReservationOf('summary')).toThrow(TypeError);
  });

  it('two attempts, as runTurn makes at most (one transport retry), and no cache sent', () => {
    const turn = source('modelTurn.js');
    expect(turn).toMatch(/while \(attempts < 2\) \{/);
    expect(turn).toMatch(/maxRetries: 0/);
    // its code, its comments aside (one says it sends no cache_control)
    expect(turn.split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n')).not.toMatch(/cache_control|cache/);
    expect(FORM_CALL_ATTEMPTS).toBe(2);
  });

  it('one search a step, never retried, as the set-aside assumes (review SC-11): retrieve calls the search once, and queryExa makes one fetch', () => {
    const retrieval = source('retrieval.js');
    const retrieveBody = retrieval.slice(retrieval.indexOf('export async function retrieve('));
    expect(retrieveBody.slice(0, retrieveBody.indexOf('\n}\n')).match(/\bawait search\(/g)).toHaveLength(1);
    expect(retrieveBody.slice(0, retrieveBody.indexOf('\n}\n'))).not.toMatch(/\b(while|for)\s*\(/);
    const exa = readFileSync(`${HERE}../../helpers/exaClient.js`, 'utf8').replace(/\r\n/g, '\n');
    const query = exa.slice(exa.indexOf('export async function queryExa('));
    const body = query.slice(0, query.indexOf('\n}\n'));
    expect(body.match(/\bfetch\(/g)).toHaveLength(1);
    expect(body).not.toMatch(/\b(while|for)\s*\(|retry/i);
    expect(FORM_SPEND_SEARCHES).toEqual({ read: 0, area: 1, find: 1, link: 1, fill: 1, retry: 0 });
  });

  it('the ledger prices every kind\'s reservation, at two attempts and its searches; the maxima, printed', () => {
    const rows = [];
    for (const kind of FORM_SPEND_KINDS) {
      const planned = planReserve({ ledger: null, op: null, switchState: RUNNING }, {
        uid: 'u1', opId: `form-${kind}`, line: FORM_SPEND_LINE, sessionId: 's1', nowIso: NOW, ...formReservationOf(kind),
      });
      expect(planned.result, kind).toMatchObject({ ok: true });
      const { attempt, step } = maximaOf(kind);
      expect(planned.opDoc.maxUsd, kind).toBe(usdOf(step));
      expect(planned.opDoc.model.attemptMaxUsd, kind).toBe(usdOf(attempt));
      rows.push(`${kind.padEnd(6)} input ${String(formReservationOf(kind).model.maxInputTokens).padStart(6)}  output ${String(formReservationOf(kind).model.maxOutputTokens).padStart(5)}  searches ${FORM_SPEND_SEARCHES[kind]}  one attempt $${usdOf(attempt)}  the step $${usdOf(step)}`);
    }
    console.log(`[formSpend] the maximum set aside per step kind (two attempts, plus each search):\n${rows.join('\n')}`);
    // a step's maximum is the read's several times over: the read sets aside less than a quarter of the dearest step
    expect(maximaOf('read').step * 4).toBeLessThan(Math.max(...FORM_SPEND_KINDS.map((k) => maximaOf(k).step)));
  });
});

describe('the ceilings, in UTF-8 bytes (ruling 1, option A; the go\'s item 2)', () => {
  it('bytes, not characters: one, two, three and four bytes a character', () => {
    expect(['a', 'é', '€', '😀'].map(utf8BytesOf)).toEqual([1, 2, 3, 4]);
    expect(utf8BytesOf(null)).toBe(0);
  });

  it('a request at its ceiling fits; a byte more is over, and what comes back is lengths only', () => {
    const system = 'x'.repeat(10_000);
    expect(formRequestOverOf({ kind: 'find', system, user: 'y'.repeat(30_000) })).toBeNull();
    const over = formRequestOverOf({ kind: 'find', system, user: 'y'.repeat(30_001) });
    expect(over).toEqual({ systemBytes: 10_000, userBytes: 30_001, maxBytes: FORM_STEP_MAX_BYTES });
    // measured in bytes: 13,334 three-byte characters are 40,002 bytes, over, though only 13,334 characters long
    expect(formRequestOverOf({ kind: 'fill', system: '', user: '€'.repeat(13_334) })).toEqual({ systemBytes: 0, userBytes: 40_002, maxBytes: FORM_STEP_MAX_BYTES });
    expect(formRequestOverOf({ kind: 'read', system: '', user: 'z'.repeat(FORM_READ_MAX_BYTES + 1) })).toMatchObject({ maxBytes: FORM_READ_MAX_BYTES });
  });

  it('the read\'s largest possible request is under the bound its set-aside is sized on: the player\'s words at their cap, three or four bytes a character', () => {
    const system = buildFormReadSystemPrompt();
    for (const ch of ['\u0800', '\u{10000}']) {
      // the longest words the store keeps (cleanPlayerText caps by length, in UTF-16 units)
      let words = ch.repeat(OBSERVATION_MAX);
      while (cleanPlayerText(words) === null) words = words.slice(0, -1);
      const user = renderFormReadUser({ observation: cleanPlayerText(words) });
      const bytes = utf8BytesOf(system) + utf8BytesOf(user);
      expect(bytes, ch).toBeLessThan(FORM_READ_MAX_BYTES);
      expect(formRequestOverOf({ kind: 'read', system, user })).toBeNull();
    }
    expect(utf8BytesOf(system)).toBe(1_115);
  });
});

describe('the operation\'s id (the go\'s item 7)', () => {
  it('from the session, the step and the attempt: the same three, the same id; any one changed, another', () => {
    const base = { sessionId: 'sess-1', stepId: 'step-1', attempt: NOW };
    const id = formSpendOpIdOf(base);
    expect(id).toMatch(/^form-[0-9a-f]{64}$/);
    expect(formSpendOpIdOf({ ...base })).toBe(id);
    for (const over of [{ sessionId: 'sess-2' }, { stepId: 'step-2' }, { attempt: '2026-12-17T15:00:00.001Z' }]) expect(formSpendOpIdOf({ ...base, ...over })).not.toBe(id);
    // the three are kept apart: a separator moved between them is another id
    expect(formSpendOpIdOf({ sessionId: 'a|b', stepId: 'c', attempt: NOW })).not.toBe(formSpendOpIdOf({ sessionId: 'a', stepId: 'b|c', attempt: NOW }));
    expect(() => formSpendOpIdOf({ sessionId: 'sess-1', stepId: 'step-1', attempt: null })).toThrow(TypeError);
  });
});

describe('what a step is charged (the go\'s items 4 and 5)', () => {
  const turnOf = (over = {}) => ({ ok: true, usage: { input: 8_000, output: 900 }, attempts: 1, ...over });

  it('the adapter\'s usage, exactly { input, output }, is the ledger\'s { inputTokens, outputTokens }; any other shape is unknown', () => {
    expect(ledgerUsageOf({ input: 8_000, output: 900 })).toEqual({ inputTokens: 8_000, outputTokens: 900 });
    expect(ledgerUsageOf({ input: 1, output: 0 })).toEqual({ inputTokens: 1, outputTokens: 0 });
    // no input token is no call the ledger can price (its own rule): unknown, like any other shape
    for (const bad of [null, undefined, 3, [], {}, { input: 1 }, { input: 1, output: 2, cache: 3 }, { inputTokens: 1, outputTokens: 2 }, { input: -1, output: 2 }, { input: 1.5, output: 2 }, { input: '1', output: 2 }, { input: 0, output: 0 }, { input: 0, output: 300 }]) {
      expect(ledgerUsageOf(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it('the attempts: one with its usage; a transport retry adds an unknown one before it; an unknown usage is every attempt at its maximum', () => {
    expect(attemptsOf(turnOf())).toEqual([{ inputTokens: 8_000, outputTokens: 900 }]);
    expect(attemptsOf(turnOf({ attempts: 2 }))).toEqual([null, { inputTokens: 8_000, outputTokens: 900 }]);
    expect(attemptsOf(turnOf({ attempts: undefined }))).toEqual([null, { inputTokens: 8_000, outputTokens: 900 }]);
    expect(attemptsOf(turnOf({ usage: null }))).toEqual([null, null]);
    expect(attemptsOf(turnOf({ usage: { inputTokens: 1, outputTokens: 2 } }))).toEqual([null, null]);
    expect(attemptsOf(turnOf({ usage: null, attempts: 2 }))).toEqual([null, null]);
    expect(attemptsOf(turnOf({ usage: { input: 0, output: 0 } }))).toEqual([null, null]);
  });

  it('the search: none; one at its reported cost; one whose cost is not known (failed, missing, zero) at its set-aside', () => {
    expect(searchesOf(null)).toEqual([]);
    expect(searchesOf({ items: [], costDollars: 0.005 })).toEqual([0.005]);
    for (const s of [{ error: 'timeout' }, { items: [], costDollars: null }, { items: [] }, { items: [], costDollars: 0 }, { error: 'x', costDollars: 0.005 }]) expect(searchesOf(s), JSON.stringify(s)).toEqual([null]);
  });

  it('recordStep and recordRead: no call and no search, released; otherwise settled at the real charge, an unknown part at its maximum', () => {
    expect(settlementOf({})).toEqual({ close: 'release' });
    expect(settlementOf({ turn: null, search: null })).toEqual({ close: 'release' });
    expect(settlementOf({ turn: turnOf(), search: { costDollars: 0.005 } })).toEqual({ close: 'settle', attempts: [{ inputTokens: 8_000, outputTokens: 900 }], searches: [0.005] });
    expect(settlementOf({ turn: turnOf() })).toEqual({ close: 'settle', attempts: [{ inputTokens: 8_000, outputTokens: 900 }], searches: [] });
    // an unknown shape is charged the maximum (every attempt null), never released
    expect(settlementOf({ turn: turnOf({ usage: { tokens: 3 } }) })).toEqual({ close: 'settle', attempts: [null, null], searches: [] });
  });

  it('failStep: no call and no search, released; a search but no call, the search settled; a call with its usage known, settled; anything else left open', () => {
    expect(failureCloseOf({ turn: null, search: null })).toEqual({ close: 'release' });
    expect(failureCloseOf({ turn: null, search: { costDollars: 0.005 } })).toEqual({ close: 'settle', attempts: [], searches: [0.005] });
    expect(failureCloseOf({ turn: null, search: { error: 'timeout' } })).toEqual({ close: 'settle', attempts: [], searches: [null] });
    expect(failureCloseOf({ turn: turnOf({ ok: false, reason: 'output_cut_off' }), search: null })).toEqual({ close: 'settle', attempts: [{ inputTokens: 8_000, outputTokens: 900 }], searches: [] });
    for (const reason of ['aborted', 'model_error_529', 'read_threw']) {
      expect(failureCloseOf({ turn: turnOf({ ok: false, reason, usage: null, attempts: 2 }), search: { costDollars: 0.005 } }), reason).toEqual({ close: 'open' });
    }
  });
});

describe('what the player is told for a refused reservation (the go\'s item 3)', () => {
  it('no room: month_limit; a full open list: step_in_flight; a stop, a failed read and every fault on our side: research_paused', () => {
    expect(formSpendRefusalOf('month_limit')).toEqual({ status: 429, code: 'month_limit' });
    expect(formSpendRefusalOf('open_full')).toEqual({ status: 409, code: 'step_in_flight' });
    for (const code of ['paid_calls_stopped', 'read_failed', 'op_id_conflict', 'op_already_closed', 'model_unpriced', 'pricing_unsupported', 'clock_behind_spend_month', 'spend_state_invalid', 'anything_else']) {
      expect(formSpendRefusalOf(code), code).toEqual({ status: 503, code: 'research_paused' });
    }
  });
});

describe('the module is pure', () => {
  it('its imports: the model\'s id, the schemas, the output ceilings and node:crypto; no store, no clock, no network, no environment', () => {
    const src = source('formSpend.js');
    expect([...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1])).toEqual(['node:crypto', './modelTurn.js', './formSchema.js', '../../../src/constants/sharedResearch.js']);
    expect(src).not.toMatch(/process\.env|Date\.now|new Date|fetch\(|runTransaction|\.collection\(/);
  });
});
