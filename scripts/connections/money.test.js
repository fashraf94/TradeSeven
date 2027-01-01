// scripts/connections/money.test.js
//
// Connections, first build: the money and the hosts. The cap is checked before every send, with the largest the next
// call can cost; every earlier real run's spend counts; one money check lets one request through, to one of three hosts.

import { describe, it, expect, vi } from 'vitest';
import {
  ALLOWED_HOSTS, CAP_USD, FORMAT_ALLOWANCE_TOKENS, HALT_AFTER_MODEL_ERRORS, HALT_AFTER_SEARCH_ERRORS, HALT_AFTER_VENDOR_ERRORS, MODEL_HOST, NOT_SENT_STATUS,
  SEARCH_HOST, SEARCH_LARGEST_USD, VENDOR_HOST, installFetchGuard, largestModelUsdOf, makeLedger, makeSeam, realModelUsdOf, reportedSearchUsdOf, usageOf,
} from './money.mjs';

// a made-up price table: two dollars a million tokens in, ten out
const PRICES = Object.freeze({ 'test-model': { inputPerMTok: 2, outputPerMTok: 10 } });
const bodyOf = (words = 'hello', extra = {}) => ({ model: 'test-model', max_tokens: 600, messages: [{ role: 'user', content: words }], ...extra });
const answerOf = (input, output) => ({ content: [{ type: 'text', text: '{}' }], usage: { input_tokens: input, output_tokens: output }, stop_reason: 'end_turn' });
const seamOf = ({ capUsd = CAP_USD, spentBeforeMicros = 0, model = async () => answerOf(1000, 100), search = async () => ({ results: [], costDollars: { total: 0.01 } }), vendor = async () => ({}), keys = {} } = {}) => {
  const saved = [];
  const ledger = makeLedger(capUsd, (state) => saved.push(JSON.parse(JSON.stringify(state))), { spentBeforeMicros });
  return { seam: makeSeam({ ledger, prices: PRICES, model, search, vendor, keys }), ledger, saved };
};

describe('the cap', () => {
  it('is six dollars, and the three hosts are the model\'s, the search\'s and the price vendor\'s', () => {
    expect(CAP_USD).toBe(6);
    expect(ALLOWED_HOSTS).toEqual(['api.anthropic.com', 'api.exa.ai', 'eodhd.com']);
    expect([MODEL_HOST, SEARCH_HOST, VENDOR_HOST]).toEqual([...ALLOWED_HOSTS]);
  });

  it('lets a call through only if the spend so far plus the call\'s largest charge fits under it', () => {
    const ledger = makeLedger(1);
    expect(ledger.refuse(1)).toBe(null); // exactly the cap fits
    expect(ledger.refuse(1.000001)).toBe('cap_usd');
    ledger.search(0.4);
    ledger.model(0.35);
    expect(ledger.state.spentMicros).toBe(750_000);
    expect(ledger.refuse(0.25)).toBe(null);
    expect(ledger.refuse(0.250001)).toBe('cap_usd');
    expect(ledger.spentUsd()).toBe(0.75);
  });

  it('counts the spend of every earlier real run from the first call', () => {
    const ledger = makeLedger(6, () => {}, { spentBeforeMicros: 5_950_000 });
    expect(ledger.refuse(0.05)).toBe(null);
    expect(ledger.refuse(0.06)).toBe('cap_usd');
    expect(ledger.state.spentMicros).toBe(0); // this run's own spend is still nothing
    const full = makeLedger(6, () => {}, { spentBeforeMicros: 6_000_000 });
    expect(full.refuse(0)).toBe(null); // a read that costs nothing still fits
    expect(full.refuse(0.000001)).toBe('cap_usd');
  });

  it('never lets a call with no known largest charge through, and is made only with a cap and a whole spend', () => {
    const ledger = makeLedger(6);
    for (const largest of [Infinity, NaN, -1, undefined]) expect(ledger.refuse(largest)).toBe('no_price');
    for (const cap of [0, -1, NaN, Infinity, '6']) expect(() => makeLedger(cap)).toThrow(/the cap must be a dollar figure above 0/);
    for (const before of [-1, 1.5, NaN, '5']) expect(() => makeLedger(6, () => {}, { spentBeforeMicros: before })).toThrow(/whole number of millionths/);
  });

  it('saves the ledger after every change, with a call\'s largest charge set aside while it is in flight', () => {
    const saved = [];
    const ledger = makeLedger(6, (state) => saved.push({ ...state }));
    ledger.reserve(0.06);
    ledger.search(0.01);
    ledger.reserve(0.03);
    ledger.model(0.02);
    ledger.reserve(0);
    ledger.vendor();
    ledger.notSent({ what: 'model', why: 'cap_usd' });
    expect(saved.map((s) => [s.reservedMicros, s.spentMicros])).toEqual([[60_000, 0], [0, 10_000], [30_000, 10_000], [0, 30_000], [0, 30_000], [0, 30_000], [0, 30_000]]);
    expect(saved.at(-1)).toMatchObject({ calls: 1, searches: 1, vendorReads: 1, modelMicros: 20_000, searchMicros: 10_000 });
    expect(saved.at(-1).notSent).toEqual([{ what: 'model', why: 'cap_usd' }]);
  });
});

describe('a model call\'s charges', () => {
  it('the largest: the request\'s bytes as input tokens plus the form\'s allowance, and the whole output allowance', () => {
    const body = bodyOf('x'.repeat(1000));
    const bytes = Buffer.byteLength(JSON.stringify(body), 'utf8');
    expect(largestModelUsdOf(body, PRICES)).toBeCloseTo(((bytes + FORMAT_ALLOWANCE_TOKENS) * 2 + 600 * 10) / 1e6, 12);
    // a letter of more than one byte counts for each of its bytes
    const wide = bodyOf(String.fromCodePoint(0x20ac).repeat(1000));
    expect(largestModelUsdOf(wide, PRICES)).toBeGreaterThan(largestModelUsdOf(body, PRICES) + 0.003);
  });

  it('has no largest, so is never sent, when its model has no price or its answer has no ceiling', () => {
    expect(largestModelUsdOf(bodyOf('x', { model: 'unknown-model' }), PRICES)).toBe(Infinity);
    expect(largestModelUsdOf(bodyOf('x', { max_tokens: undefined }), PRICES)).toBe(Infinity);
    expect(largestModelUsdOf(bodyOf('x', { max_tokens: 0 }), PRICES)).toBe(Infinity);
    expect(largestModelUsdOf(bodyOf('x'), { 'test-model': { inputPerMTok: 2 } })).toBe(Infinity);
    expect(largestModelUsdOf(bodyOf('x'), undefined)).toBe(Infinity);
  });

  it('the real one: the answer\'s own counts, a cached token never under-counted', () => {
    expect(usageOf(answerOf(1200, 300))).toEqual({ input: 1200, output: 300, cacheWrite: 0, cacheRead: 0 });
    expect(realModelUsdOf(bodyOf(), usageOf(answerOf(1200, 300)), PRICES)).toBeCloseTo((1200 * 2 + 300 * 10) / 1e6, 12);
    const cached = usageOf({ usage: { input_tokens: 100, output_tokens: 10, cache_creation_input_tokens: 50, cache_read_input_tokens: 40 } });
    expect(realModelUsdOf(bodyOf(), cached, PRICES)).toBeCloseTo(((100 + 2 * 50 + 40) * 2 + 10 * 10) / 1e6, 12);
    for (const broken of [null, {}, { usage: { input_tokens: 5 } }, { usage: { input_tokens: -1, output_tokens: 1 } }, { usage: { input_tokens: 1.5, output_tokens: 1 } }]) expect(usageOf(broken)).toBe(null);
    expect(realModelUsdOf(bodyOf(), null, PRICES)).toBe(null);
    expect(realModelUsdOf(bodyOf('x', { model: 'unknown-model' }), usageOf(answerOf(1, 1)), PRICES)).toBe(null);
  });

  it('a search\'s: what the vendor reports for it, or nothing readable', () => {
    expect(reportedSearchUsdOf({ costDollars: { total: 0.013 } })).toBe(0.013);
    expect(reportedSearchUsdOf({ costDollars: 0.005 })).toBe(0.005);
    expect(reportedSearchUsdOf({ costDollars: { total: 0 } })).toBe(0);
    for (const none of [{}, null, { costDollars: { total: '0.01' } }, { costDollars: { total: -1 } }, { costDollars: {} }]) expect(reportedSearchUsdOf(none)).toBe(null);
  });
});

describe('a model call through the cap', () => {
  it('is charged what its answer reports, and its largest charge was on the saved ledger while it was in flight', async () => {
    const { seam, ledger, saved } = seamOf();
    const body = bodyOf();
    const out = await seam.sendModel(body, {}, null);
    expect(out.usage.input_tokens).toBe(1000);
    expect(ledger.state.spentMicros).toBe(Math.round((1000 * 2 + 100 * 10) / 1e6 * 1e6));
    expect(saved[0].reservedMicros).toBe(Math.round(largestModelUsdOf(body, PRICES) * 1e6));
    expect(saved.at(-1).reservedMicros).toBe(0);
    expect(seam.sends).toHaveLength(1);
    expect(seam.sends[0]).toMatchObject({ n: 1, model: 'test-model', sent: true });
    expect(seam.sends[0].bodySha256).toMatch(/^[0-9a-f]{64}$/);
    expect(seam.ticket).toBe(null);
    expect(seam.halt).toBe(null);
  });

  it('PLANTED: a call that does not fit is not sent, and nothing after it is sent either', async () => {
    const model = vi.fn(async () => answerOf(1000, 100));
    const search = vi.fn(async () => ({ results: [], costDollars: { total: 0.01 } }));
    const vendor = vi.fn(async () => ({}));
    const body = bodyOf();
    const largestMicros = Math.round(largestModelUsdOf(body, PRICES) * 1e6);
    // one millionth short of the room this call needs
    const { seam, ledger } = seamOf({ capUsd: 1, spentBeforeMicros: 1_000_000 - largestMicros + 1, model, search, vendor });
    const err = await seam.sendModel(body, {}, null).catch((e) => e);
    expect(err).toMatchObject({ status: NOT_SENT_STATUS, notSent: 'cap_usd' });
    expect(model).not.toHaveBeenCalled();
    expect(seam.halt).toBe('cap_usd');
    expect(ledger.state.spentMicros).toBe(0);
    expect(ledger.state.notSent).toHaveLength(1);
    await expect(seam.sendSearch({ query: 'q' }, {}, null)).rejects.toMatchObject({ notSent: 'halted' });
    await expect(seam.readVendor('TLN', null)).rejects.toMatchObject({ notSent: 'halted' });
    await expect(seam.sendModel(bodyOf('small'), {}, null)).rejects.toMatchObject({ notSent: 'halted', status: NOT_SENT_STATUS });
    expect(search).not.toHaveBeenCalled();
    expect(vendor).not.toHaveBeenCalled();
    expect(seam.sends.map((s) => s.sent)).toEqual([false, false]);
    // with that one millionth, it is sent
    const fits = seamOf({ capUsd: 1, spentBeforeMicros: 1_000_000 - largestMicros, model });
    await fits.seam.sendModel(body, {}, null);
    expect(model).toHaveBeenCalledTimes(1);
  });

  it('is not sent to a model with no price row, and that ends the run', async () => {
    const model = vi.fn();
    const { seam } = seamOf({ model });
    await expect(seam.sendModel(bodyOf('x', { model: 'unknown-model' }), {}, null)).rejects.toMatchObject({ notSent: 'no_price' });
    expect(model).not.toHaveBeenCalled();
    expect(seam.halt).toBe('no_price');
  });

  it('is charged its largest when the answer has no readable counts, or when the call ended with no answer from the API', async () => {
    const body = bodyOf();
    const largestMicros = Math.round(largestModelUsdOf(body, PRICES) * 1e6);
    const noCounts = seamOf({ model: async () => ({ content: [], stop_reason: 'end_turn' }) });
    await noCounts.seam.sendModel(body, {}, null);
    expect(noCounts.ledger.state.spentMicros).toBe(largestMicros);
    const dropped = seamOf({ model: async () => { throw new Error('socket hang up'); } });
    await expect(dropped.seam.sendModel(body, {}, null)).rejects.toThrow('socket hang up');
    expect(dropped.ledger.state.spentMicros).toBe(largestMicros);
    expect(dropped.seam.halt).toBe(null);
  });

  it('is charged nothing when the API refused it with a status; a refusal of the run itself ends the run, a busy answer does not', async () => {
    const refused = seamOf({ model: async () => { throw Object.assign(new Error('bad request'), { status: 400 }); } });
    await expect(refused.seam.sendModel(bodyOf(), {}, null)).rejects.toThrow('bad request');
    expect(refused.ledger.state.spentMicros).toBe(0);
    expect(refused.ledger.state.calls).toBe(1);
    expect(refused.seam.halt).toBe('model_400');
    for (const status of [429, 500, 529]) {
      const busy = seamOf({ model: async () => { throw Object.assign(new Error('busy'), { status }); } });
      await expect(busy.seam.sendModel(bodyOf(), {}, null)).rejects.toThrow('busy');
      expect(busy.seam.halt).toBe(null);
      expect(busy.ledger.state.spentMicros).toBe(0);
    }
  });

  it(`ends the run after ${HALT_AFTER_MODEL_ERRORS} errors in a row, and a good answer starts the count again`, async () => {
    let fail = true;
    const { seam } = seamOf({ model: async () => { if (fail) throw Object.assign(new Error('busy'), { status: 500 }); return answerOf(10, 10); } });
    for (let i = 0; i < HALT_AFTER_MODEL_ERRORS - 1; i += 1) await seam.sendModel(bodyOf(), {}, null).catch(() => {});
    expect(seam.halt).toBe(null);
    fail = false;
    await seam.sendModel(bodyOf(), {}, null);
    fail = true;
    for (let i = 0; i < HALT_AFTER_MODEL_ERRORS - 1; i += 1) await seam.sendModel(bodyOf(), {}, null).catch(() => {});
    expect(seam.halt).toBe(null);
    await seam.sendModel(bodyOf(), {}, null).catch(() => {});
    expect(seam.halt).toBe('model_errors_in_a_row');
  });

  it('ends the run when an answer cost more than the largest the cap was checked with', async () => {
    const { seam, ledger } = seamOf({ model: async () => answerOf(1_000_000, 100) });
    await seam.sendModel(bodyOf(), {}, null);
    expect(seam.halt).toBe('model_over_largest');
    expect(ledger.state.spentMicros).toBe(2_001_000); // and what it really cost is what is counted
    expect(seam.sends[0].response.overLargest).toBe(true);
  });

  it('PLANTED: an error\'s words are kept with any key\'s value taken out before they are cut', async () => {
    const keys = { CLAUDE_API_KEY: 'planted-model-key-0123456789' };
    const { seam } = seamOf({ keys, model: async () => { throw Object.assign(new Error(`${'x'.repeat(280)} invalid x-api-key ${keys.CLAUDE_API_KEY}`), { status: 401 }); } });
    await seam.sendModel(bodyOf(), {}, null).catch(() => {});
    expect(JSON.stringify(seam.sends)).not.toContain('planted-model');
    expect(seam.sends[0].error.message).toHaveLength(300);
    expect(seam.sends[0].error.status).toBe(401);
    expect(seam.halt).toBe('model_401');
  });

  it('sends a real run\'s call to the client it is given, and a dry run\'s to the made-up model alone', async () => {
    const inner = vi.fn(async () => answerOf(10, 10));
    const madeUp = vi.fn(async () => answerOf(10, 10));
    const real = seamOf({ model: 'real' });
    await real.seam.sendModel(bodyOf(), { timeout: 5 }, inner);
    expect(inner).toHaveBeenCalledWith(bodyOf(), { timeout: 5 });
    const dry = seamOf({ model: madeUp });
    await dry.seam.sendModel(bodyOf(), {}, inner);
    expect(madeUp).toHaveBeenCalledTimes(1);
    expect(inner).toHaveBeenCalledTimes(1);
    await expect(real.seam.sendModel(bodyOf(), {}, null)).rejects.toThrow(/no model to send to/);
  });
});

describe('a search through the cap', () => {
  it('is checked with its largest charge, six cents, and charged what the vendor reports', async () => {
    expect(SEARCH_LARGEST_USD).toBe(0.06);
    const { seam, ledger, saved } = seamOf();
    const out = await seam.sendSearch({ query: 'q' }, { timeoutMs: 5 }, null);
    expect(out.results).toEqual([]);
    expect(saved[0].reservedMicros).toBe(60_000);
    expect(ledger.state).toMatchObject({ spentMicros: 10_000, searchMicros: 10_000, searches: 1, reservedMicros: 0 });
    expect(seam.searches[0]).toMatchObject({ sent: true, reportedUsd: 0.01, chargedUsd: 0.01, results: 0 });
  });

  it('is not sent when six cents do not fit, though it would have cost less, and the run ends', async () => {
    const search = vi.fn(async () => ({ results: [], costDollars: { total: 0.01 } }));
    const { seam } = seamOf({ capUsd: 0.1, spentBeforeMicros: 40_001, search });
    await expect(seam.sendSearch({ query: 'q' }, {}, null)).rejects.toMatchObject({ notSent: 'cap_usd' });
    expect(search).not.toHaveBeenCalled();
    expect(seam.halt).toBe('cap_usd');
    const fits = seamOf({ capUsd: 0.1, spentBeforeMicros: 40_000, search });
    await fits.seam.sendSearch({ query: 'q' }, {}, null);
    expect(search).toHaveBeenCalledTimes(1);
  });

  it('is charged its largest when the vendor reports nothing, and ends the run when the vendor reports more than the largest', async () => {
    const silent = seamOf({ search: async () => ({ results: [] }) });
    await silent.seam.sendSearch({ query: 'q' }, {}, null);
    expect(silent.ledger.state.spentMicros).toBe(60_000);
    expect(silent.seam.halt).toBe(null);
    const dear = seamOf({ search: async () => ({ results: [], costDollars: { total: 0.09 } }) });
    await dear.seam.sendSearch({ query: 'q' }, {}, null);
    expect(dear.ledger.state.spentMicros).toBe(90_000);
    expect(dear.seam.halt).toBe('search_over_largest');
  });

  it('PLANTED: the vendor\'s own answer inside an error is never kept or thrown on, so no part of a key can be', async () => {
    const key = 'planted-search-key-0123456789';
    const { seam, ledger } = seamOf({ keys: { EXA_API_KEY: key }, search: async () => { throw new Error(`Exa API error 401: {"error":"the key ${key.slice(0, 20)}`); } });
    const err = await seam.sendSearch({ query: 'q' }, {}, null).catch((e) => e);
    expect(err.message).toBe('Exa API error 401');
    expect(JSON.stringify(seam.searches)).not.toContain('planted');
    expect(seam.searches[0].error).toEqual({ message: 'Exa API error 401' });
    expect(ledger.state.spentMicros).toBe(0); // refused with a status: not billed
    expect(seam.halt).toBe('search_401');
  });

  it('reads the search client\'s other errors: no key ends the run unbilled, a timeout may be billed, a busy answer goes on', async () => {
    const noKey = seamOf({ search: async () => { throw new Error('EXA_API_KEY not configured'); } });
    await expect(noKey.seam.sendSearch({ query: 'q' }, {}, null)).rejects.toThrow('EXA_API_KEY not configured');
    expect(noKey.seam.halt).toBe('search_no_key');
    expect(noKey.ledger.state.spentMicros).toBe(0);
    const slow = seamOf({ search: async () => { throw new Error('Exa timeout after 20000ms'); } });
    await expect(slow.seam.sendSearch({ query: 'q' }, {}, null)).rejects.toThrow('Exa timeout');
    expect(slow.ledger.state.spentMicros).toBe(60_000);
    expect(slow.seam.halt).toBe(null);
    const odd = seamOf({ search: async () => { throw new Error('fetch failed: something of the vendor\'s'); } });
    await expect(odd.seam.sendSearch({ query: 'q' }, {}, null)).rejects.toThrow('the search ended with no answer');
    expect(odd.ledger.state.spentMicros).toBe(60_000);
    const busy = seamOf({ search: async () => { throw new Error('Exa API error 429: slow down'); } });
    await expect(busy.seam.sendSearch({ query: 'q' }, {}, null)).rejects.toThrow('Exa API error 429');
    expect(busy.seam.halt).toBe(null);
    expect(busy.ledger.state.spentMicros).toBe(0);
  });

  it(`ends the run after ${HALT_AFTER_SEARCH_ERRORS} errors in a row`, async () => {
    const { seam } = seamOf({ search: async () => { throw new Error('Exa API error 500: down'); } });
    for (let i = 0; i < HALT_AFTER_SEARCH_ERRORS - 1; i += 1) await seam.sendSearch({ query: 'q' }, {}, null).catch(() => {});
    expect(seam.halt).toBe(null);
    await seam.sendSearch({ query: 'q' }, {}, null).catch(() => {});
    expect(seam.halt).toBe('search_errors_in_a_row');
  });
});

describe('a read from the price vendor', () => {
  it('costs no dollars, is counted, and is not sent once the run has ended', async () => {
    const vendor = vi.fn(async (symbol) => ({ General: { Code: symbol } }));
    const { seam, ledger } = seamOf({ vendor });
    expect(await seam.readVendor('TLN', null)).toEqual({ General: { Code: 'TLN' } });
    expect(ledger.state).toMatchObject({ vendorReads: 1, spentMicros: 0 });
    seam.haltOn('cap_usd');
    await expect(seam.readVendor('CEG', null)).rejects.toMatchObject({ notSent: 'halted' });
    expect(vendor).toHaveBeenCalledTimes(1);
    expect(seam.reads.map((r) => [r.symbol, r.sent])).toEqual([['TLN', true], ['CEG', false]]);
  });

  it('PLANTED: an error\'s own words are never kept, because the address they can hold carries the key', async () => {
    const address = 'https://eodhd.com/api/fundamentals/TLN.US?api_token=planted-vendor-key-42';
    const { seam } = seamOf({ vendor: async () => { throw Object.assign(new Error(`request to ${address} failed`), { status: 500 }); } });
    const err = await seam.readVendor('TLN', null).catch((e) => e);
    expect(err.message).toBe('the price vendor answered with status 500');
    expect(JSON.stringify(seam.reads)).not.toContain('planted');
    expect(JSON.stringify(seam.reads)).not.toContain('eodhd');
    const none = seamOf({ vendor: async () => { throw new Error(`no answer from ${address}`); } });
    expect((await none.seam.readVendor('TLN', null).catch((e) => e)).message).toBe('the price vendor gave no answer');
  });

  it.each([401, 402, 403])('ends the run when the vendor refuses the run itself (%i)', async (status) => {
    const { seam } = seamOf({ vendor: async () => { throw Object.assign(new Error('refused'), { status }); } });
    await seam.readVendor('TLN', null).catch(() => {});
    expect(seam.halt).toBe(`vendor_${status}`);
  });

  it(`goes on past a company the vendor does not know, and ends the run after ${HALT_AFTER_VENDOR_ERRORS} errors in a row`, async () => {
    const { seam } = seamOf({ vendor: async () => { throw Object.assign(new Error('not found'), { status: 404 }); } });
    for (let i = 0; i < HALT_AFTER_VENDOR_ERRORS - 1; i += 1) await seam.readVendor('TLN', null).catch(() => {});
    expect(seam.halt).toBe(null);
    await seam.readVendor('TLN', null).catch(() => {});
    expect(seam.halt).toBe('vendor_errors_in_a_row');
  });
});

describe('the guard on every request', () => {
  const guarded = (allow = ALLOWED_HOSTS) => {
    const original = vi.fn(async () => ({ ok: true }));
    const target = { fetch: original };
    const { seam } = seamOf();
    const guard = installFetchGuard(seam, allow, target);
    return { original, target, seam, guard };
  };

  it('lets one request through to the host a money check handed a ticket for, over https, and never follows a redirect', async () => {
    const { original, target, seam, guard } = guarded();
    seam.ticket = MODEL_HOST;
    await target.fetch('https://api.anthropic.com/v1/messages', { method: 'POST', redirect: 'follow' });
    expect(original).toHaveBeenCalledWith('https://api.anthropic.com/v1/messages', { method: 'POST', redirect: 'error' });
    expect(seam.ticket).toBe(null);
    expect(guard.tally).toEqual({ allowed: 1, refused: [], hosts: { 'api.anthropic.com': 1 } });
    expect(seam.halt).toBe(null);
  });

  it('PLANTED: a second request on one money check is refused, and that ends the run', async () => {
    const { original, target, seam, guard } = guarded();
    seam.ticket = SEARCH_HOST;
    await target.fetch('https://api.exa.ai/search', { method: 'POST' });
    await expect(target.fetch('https://api.exa.ai/search', { method: 'POST' })).rejects.toThrow(/api\.exa\.ai with no money check of its own is refused/);
    expect(original).toHaveBeenCalledTimes(1);
    expect(seam.halt).toBe('guard_no_money_check');
    expect(guard.tally.allowed).toBe(1);
    expect(guard.tally.refused).toEqual(['api.exa.ai with no money check of its own']);
  });

  it('PLANTED: a client that tries again by itself inside one money check sends only its first request', async () => {
    const original = vi.fn(async () => { throw new Error('connection reset'); });
    const target = { fetch: original };
    // a made-up client with a retry of its own, as an SDK has unless it is told not to
    const client = async () => {
      try { return await target.fetch('https://api.anthropic.com/v1/messages', {}); } catch { return target.fetch('https://api.anthropic.com/v1/messages', {}); }
    };
    const saved = [];
    const ledger = makeLedger(CAP_USD, (s) => saved.push({ ...s }));
    const seam = makeSeam({ ledger, prices: PRICES, model: 'real', search: 'real', vendor: 'real', keys: {} });
    const guard = installFetchGuard(seam, ALLOWED_HOSTS, target);
    await expect(seam.sendModel(bodyOf(), {}, client)).rejects.toThrow(/with no money check of its own is refused/);
    expect(original).toHaveBeenCalledTimes(1);
    expect(seam.halt).toBe('guard_no_money_check');
    expect(guard.tally.allowed).toBe(1);
    await expect(seam.sendModel(bodyOf(), {}, client)).rejects.toMatchObject({ notSent: 'halted' });
    expect(original).toHaveBeenCalledTimes(1);
  });

  it('a ticket is for its own host only, and one left over is no later call\'s', async () => {
    const { original, target, seam } = guarded();
    seam.ticket = MODEL_HOST;
    await expect(target.fetch('https://eodhd.com/api/fundamentals/TLN.US', {})).rejects.toThrow(/refused/);
    expect(original).not.toHaveBeenCalled();
    expect(seam.halt).toBe('guard_no_money_check');
    const fresh = seamOf({ model: async () => answerOf(1, 1) });
    await fresh.seam.sendModel(bodyOf(), {}, null); // the made-up model sends nothing: its ticket is not used
    expect(fresh.seam.ticket).toBe(null);
  });

  it.each([
    ['another host', 'https://example.com/a'],
    ['a site of our own', 'https://our-live-site.example/api/x'],
    ['a database host', 'https://firestore.googleapis.com/v1/projects/x'],
    ['an allowed host without https', 'http://api.anthropic.com/v1/messages'],
    ['a host that only ends like an allowed one', 'https://evil-eodhd.com/api'],
    ['a host under an allowed one', 'https://sub.eodhd.com/api'],
    ['an allowed host on another port', 'https://api.exa.ai:8443/search'],
    ['an address that cannot be read', 'not an address'],
  ])('refuses %s, even with a ticket in hand, and ends the run', async (_what, url) => {
    const { original, target, seam, guard } = guarded();
    seam.ticket = MODEL_HOST;
    await expect(target.fetch(url, {})).rejects.toThrow(/is refused/);
    expect(original).not.toHaveBeenCalled();
    expect(seam.halt).toBe('guard_refused');
    expect(guard.tally.allowed).toBe(0);
    expect(guard.tally.refused).toHaveLength(1);
  });

  it('keeps a refused request\'s host and never its address', async () => {
    const { target, guard } = guarded();
    await target.fetch('https://example.com/path?api_token=planted-value', {}).catch(() => {});
    expect(JSON.stringify(guard.tally)).not.toContain('planted');
    expect(guard.tally.refused).toEqual(['example.com']);
    expect(guard.tally.hosts).toEqual({ 'example.com': 1 });
  });

  it('reads the address of a request given as an object or a URL', async () => {
    const { original, target, seam } = guarded();
    seam.ticket = VENDOR_HOST;
    await target.fetch(new URL('https://eodhd.com/api/fundamentals/TLN.US'), { method: 'GET' });
    seam.ticket = SEARCH_HOST;
    await target.fetch({ url: 'https://api.exa.ai/search' }, {});
    expect(original).toHaveBeenCalledTimes(2);
  });

  it('a dry run may reach no host at all', async () => {
    const { original, target, seam, guard } = guarded([]);
    seam.ticket = MODEL_HOST;
    for (const host of ALLOWED_HOSTS) await expect(target.fetch(`https://${host}/x`, {})).rejects.toThrow(/is refused/);
    expect(original).not.toHaveBeenCalled();
    expect(guard.tally.allowed).toBe(0);
    expect(seam.halt).toBe('guard_refused');
  });

  it('puts the process\'s own fetch back when the run is over', () => {
    const { original, target, guard } = guarded();
    expect(target.fetch).not.toBe(original);
    guard.undo();
    expect(target.fetch).toBe(original);
  });
});

describe('mended after the first review: the money', () => {
  it('PLANTED (review T-3): a call\'s largest charge is on the saved ledger at the moment it is sent, for the model and for the search', async () => {
    const atSend = [];
    const world = seamOf({
      model: async () => { atSend.push(world.saved.at(-1)?.reservedMicros); return answerOf(1000, 100); },
      search: async () => { atSend.push(world.saved.at(-1)?.reservedMicros); return { results: [], costDollars: { total: 0.01 } }; },
    });
    const body = bodyOf();
    await world.seam.sendModel(body, {}, null);
    await world.seam.sendSearch({ query: 'q' }, { timeoutMs: 5 }, null);
    expect(atSend).toEqual([Math.round(largestModelUsdOf(body, PRICES) * 1e6), 60_000]);
    expect(world.saved.at(-1).reservedMicros).toBe(0);
  });

  it('PLANTED (review T-6): a ticket that a search or a read from the price vendor did not use is no later request\'s', async () => {
    const world = seamOf(); // the made-up search and vendor send nothing, so the ticket each was handed is not used
    await world.seam.sendSearch({ query: 'q' }, { timeoutMs: 5 }, null);
    expect(world.seam.ticket).toBe(null);
    await world.seam.readVendor('MADE', null);
    expect(world.seam.ticket).toBe(null);
    const failing = seamOf({ search: async () => { throw new Error('early'); }, vendor: async () => { throw new Error('early'); } });
    await expect(failing.seam.sendSearch({ query: 'q' }, { timeoutMs: 5 }, null)).rejects.toThrow();
    expect(failing.seam.ticket).toBe(null);
    await expect(failing.seam.readVendor('MADE', null)).rejects.toThrow();
    expect(failing.seam.ticket).toBe(null);
  });
});
