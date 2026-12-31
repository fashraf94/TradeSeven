// scripts/experiments/directions-exam-run/seams.test.js
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE CAP AND THE GUARD, on their parts:
//   · the money set aside is added up for every open call before each send, whatever form made it
//   · a ticket is one call's own: two calls in flight never use each other's, and none outlives its call
//   · a failed search blocks no other call; a halt stops all of them
//   · what the earlier real runs spent counts; a call whose cost cannot be written down is not sent
//   · every call lands on the case and the form it was made for, however late it ends
// The same through the route's own handler, the SDK's client and the search client: realRun.test.js.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PLAIN_OUTPUT_TOKENS, PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION } from '../../../api/_utils/plainLines/prompt.js';
import { OUTPUT_FORMAT_ALLOWANCE_TOKENS } from '../../../api/_utils/sharedResearch/formSpend.js';
import { MODEL_PRICES } from '../../../api/_utils/sharedResearch/modelTurn.js';
import * as offered from '../offered-directions-run/seams.mjs';
import {
  ALLOWED_HOSTS, CAP_USD, FORMAT_ALLOWANCE_TOKENS, HALT_AFTER, MODEL_HOST, SEARCH_HOST, SEARCH_LARGEST_USD,
  contextNow, inCase, inForm, installFetchGuard, kindOfBody, largestModelUsdOf, makeLedger, newCase, realModelUsdOf, resetRun, seam, searchThroughSeam, sendThroughSeam,
} from './seams.mjs';

const MODEL = 'claude-sonnet-5-5';
const body = (over = {}) => ({ model: MODEL, max_tokens: 2500, system: 'A system prompt.', messages: [{ role: 'user', content: 'Some words.' }], ...over });
const answer = (usage = { input_tokens: 1000, output_tokens: 200 }) => ({ content: [{ type: 'text', text: '{"a":1}' }], stop_reason: 'end_turn', usage });
const kaseOf = (id = 'W1') => newCase({ id, part: 'whole_run', run: 1 });
/** Calls that wait until they are let go, one by one. */
const gate = (make = () => answer()) => { const open = []; return { open, send: () => new Promise((resolve, reject) => { open.push({ go: (v) => resolve(v ?? make()), fail: reject }); }) }; };
const settled = () => new Promise((r) => { setTimeout(r, 0); });

beforeEach(() => {
  resetRun();
  seam.prices = MODEL_PRICES;
  seam.ledger = makeLedger(CAP_USD);
  seam.transport = async () => answer();
  seam.searchTransport = async () => ({ results: [], costDollars: { total: 0.005 } });
});
afterEach(() => { resetRun(); seam.ledger = null; seam.transport = null; seam.searchTransport = null; seam.prices = null; });

describe('the cap', () => {
  it('is $3 over every real run of this exam, and the largest charge of a call is the app\'s own arithmetic', () => {
    expect([CAP_USD, SEARCH_LARGEST_USD]).toEqual([3, 0.06]);
    expect(FORMAT_ALLOWANCE_TOKENS).toBe(OUTPUT_FORMAT_ALLOWANCE_TOKENS);
    const p = MODEL_PRICES[MODEL];
    expect(largestModelUsdOf(body())).toBe((Buffer.byteLength(JSON.stringify(body()), 'utf8') + FORMAT_ALLOWANCE_TOKENS) * p.inputPerMTok / 1e6 + 2500 * p.outputPerMTok / 1e6);
    expect(largestModelUsdOf(body({ model: 'one-with-no-price' }))).toBe(Infinity);
    expect(largestModelUsdOf(body({ max_tokens: undefined }))).toBe(Infinity);
    expect(realModelUsdOf(body(), { input: 100, output: 10, cacheRead: 5, cacheWrite: 7 })).toBeCloseTo((100 + 14 + 5) * p.inputPerMTok / 1e6 + 10 * p.outputPerMTok / 1e6, 12);
  });

  it('counts the money set aside for EVERY open call: with room for two, the third of three calls at one moment is not sent, and the run halts', async () => {
    const largest = largestModelUsdOf(body());
    seam.ledger = makeLedger(largest * 2.5);
    const held = gate();
    seam.transport = held.send;
    const kase = kaseOf();
    const calls = await inCase(kase, async () => {
      const made = ['a', 'b', 'c'].map((sessionId) => inForm({ sessionId, stepId: `s-${sessionId}` }, () => sendThroughSeam(body(), {}, null)).catch((err) => err));
      await settled();
      return made;
    });
    // three asked at one moment; two are open, and the third never reached the transport
    expect([held.open.length, seam.ledger.openCalls()]).toEqual([2, 2]);
    expect(seam.ledger.state.reservedMicros).toBe(2 * Math.ceil(largest * 1e6 - 1e-6));
    expect((await calls[2]).message).toBe('directions exam: model call not sent (cap_usd)');
    expect(seam.halt).toBe('cap_usd');
    held.open.forEach((o) => o.go());
    await Promise.all(calls);
    expect(kase.sends.map((s) => [s.sessionId, s.sent, s.notSent ?? null])).toEqual([['a', true, null], ['b', true, null], ['c', false, 'cap_usd']]);
    expect([seam.ledger.state.reservedMicros, seam.ledger.state.calls, seam.ledger.state.notSent.length]).toEqual([0, 2, 1]);
  });

  it('holds at every moment of a run of calls that overlap in every way: spent plus set aside is never above it', async () => {
    const largest = largestModelUsdOf(body());
    const capUsd = largest * 6.3;
    const seen = [];
    seam.ledger = makeLedger(capUsd, (s) => { seen.push(s.spentBeforeMicros + s.spentMicros + s.reservedMicros); });
    const held = gate(() => answer({ input_tokens: 3000, output_tokens: 2400 }));
    seam.transport = held.send;
    let sent = 0;
    await inCase(kaseOf(), async () => {
      const all = [];
      for (let i = 0; i < 40; i += 1) {
        all.push(sendThroughSeam(body(), {}, null).then(() => { sent += 1; }, () => {}));
        await settled();
        if (i % 3 === 2) held.open.splice(0, 2).forEach((o) => o.go());
      }
      while (held.open.length > 0) { held.open.splice(0).forEach((o) => o.go()); await settled(); }
      await Promise.all(all);
    });
    expect(sent).toBeGreaterThan(5);
    expect(sent).toBeLessThan(40);
    expect(Math.max(...seen)).toBeLessThanOrEqual(Math.round(capUsd * 1e6));
  });

  it('counts what the earlier real runs spent', async () => {
    const largest = largestModelUsdOf(body());
    seam.ledger = makeLedger(1, () => {}, { spentBeforeMicros: 1_000_000 - Math.floor(largest * 1e6 / 2) });
    await expect(inCase(kaseOf(), () => sendThroughSeam(body(), {}, null))).rejects.toThrow('not sent (cap_usd)');
    expect(seam.ledger.state.calls).toBe(0);
    expect(() => makeLedger(1, () => {}, { spentBeforeMicros: -1 })).toThrow('whole number');
    expect(() => makeLedger(0)).toThrow('above 0');
  });

  it('a search is held to it too, at six cents, beside the model calls that are open', async () => {
    const largest = largestModelUsdOf(body());
    seam.ledger = makeLedger(largest + 0.03);
    const held = gate();
    seam.transport = held.send;
    await inCase(kaseOf(), async () => {
      const open = sendThroughSeam(body(), {}, null);
      await settled();
      await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('search not sent (cap_usd)');
      held.open[0].go();
      await open;
    });
    expect([seam.halt, seam.ledger.state.searches]).toEqual(['cap_usd', 0]);
  });

  it('a handle is settled once, and one never handed out is refused', () => {
    const l = makeLedger(1);
    const { handle } = l.take('model', 0.1);
    l.settle(handle, 0.05);
    expect(() => l.settle(handle, 0.05)).toThrow('settled twice');
    expect(() => l.settle(99, 0.05)).toThrow('settled twice, or never set aside');
    expect([l.state.spentMicros, l.state.reservedMicros]).toEqual([50_000, 0]);
    expect(l.take('model', Infinity)).toEqual({ refused: 'no_price' });
  });

  it('a call whose cost cannot be written down is not sent, and halts the run', async () => {
    let reached = 0;
    seam.transport = async () => { reached += 1; return answer(); };
    seam.ledger = makeLedger(CAP_USD, () => { throw new Error('the disk is full'); });
    await expect(inCase(kaseOf(), () => sendThroughSeam(body(), {}, null))).rejects.toThrow('the disk is full');
    expect([reached, seam.halt]).toEqual([0, 'ledger_not_saved']);
  });

  it('a ledger that cannot be saved AFTER an answer keeps what was paid for on the record, at its real charge, and halts the run', async () => {
    for (const what of ['model', 'search']) {
      resetRun();
      let saves = 0;
      seam.ledger = makeLedger(CAP_USD, () => { saves += 1; if (saves === 2) throw new Error('the disk is full'); });
      seam.transport = async () => answer();
      seam.searchTransport = async () => ({ results: [], costDollars: { total: 0.005 } });
      const kase = kaseOf();
      await expect(inCase(kase, () => (what === 'model' ? sendThroughSeam(body(), {}, null) : searchThroughSeam({ query: 'q' }, {}, null))), what).rejects.toThrow('the disk is full');
      const [rec] = what === 'model' ? kase.sends : kase.searches;
      expect([rec.error, seam.halt, seam.ledger.openCalls(), seam.ledger.state.reservedMicros], what).toEqual([undefined, 'ledger_not_saved', 0, 0]);
      const charged = what === 'model' ? rec.response.chargedUsd : rec.chargedUsd;
      expect(Math.round(charged * 1e6), what).toBe(seam.ledger.state.spentMicros);
      expect(charged, what).toBeLessThan(rec.largestUsd);
    }
  });
  it('charges: the answer\'s own counts; its largest where they cannot be read, or where no answer came; nothing where the API refused it with a status', async () => {
    const largest = Math.round(largestModelUsdOf(body()) * 1e6);
    const p = MODEL_PRICES[MODEL];
    const one = async (send) => { seam.ledger = makeLedger(CAP_USD); seam.transport = send; await inCase(kaseOf(), () => sendThroughSeam(body(), {}, null).catch(() => {})); return seam.ledger.state.spentMicros; };
    expect(await one(async () => answer())).toBe(Math.round(1000 * p.inputPerMTok + 200 * p.outputPerMTok));
    expect(await one(async () => ({ content: [] }))).toBe(largest);
    expect(await one(async () => { throw Object.assign(new Error('Request was aborted.'), { name: 'AbortError' }); })).toBe(largest);
    expect(await one(async () => { throw Object.assign(new Error('Overloaded'), { status: 529 }); })).toBe(0);
    // and a search: what it reports; six cents where it reports nothing or never answered; nothing where it was refused
    const search = async (send) => { seam.ledger = makeLedger(CAP_USD); seam.searchTransport = send; await inCase(kaseOf(), () => searchThroughSeam({ query: 'q' }, {}, null).catch(() => {})); return seam.ledger.state.spentMicros; };
    expect(await search(async () => ({ results: [], costDollars: { total: 0.005 } }))).toBe(5000);
    expect(await search(async () => ({ results: [] }))).toBe(60_000);
    expect(await search(async () => { throw new Error('socket hang up'); })).toBe(60_000);
    expect(await search(async () => { throw new Error('Exa API error 500: busy'); })).toBe(0);
  });
});

describe('no call of another form is blocked', () => {
  it('a failed search leaves the next model call to go: its own form\'s and the two others\'', async () => {
    seam.searchTransport = async () => { throw new Error('Exa API error 500: busy'); };
    const kase = kaseOf();
    await inCase(kase, () => Promise.all(['a', 'b', 'c'].map((sessionId) => inForm({ sessionId }, async () => {
      if (sessionId === 'a') await searchThroughSeam({ query: 'q' }, {}, null).catch(() => {});
      await sendThroughSeam(body(), {}, null);
    }))));
    expect(kase.sends.map((s) => s.sent)).toEqual([true, true, true]);
    expect([seam.halt, seam.ledger.state.notSent]).toEqual([null, []]);
  });
  it('a halt stops every form\'s: a refused key ends the run where it is', async () => {
    seam.transport = async () => { throw Object.assign(new Error('no such key'), { status: 401 }); };
    const kase = kaseOf();
    await inCase(kase, async () => {
      await sendThroughSeam(body(), {}, null).catch(() => {});
      await inForm({ sessionId: 'b' }, () => sendThroughSeam(body(), {}, null)).catch(() => {});
      await inForm({ sessionId: 'c' }, () => searchThroughSeam({ query: 'q' }, {}, null)).catch(() => {});
    });
    expect(seam.halt).toBe('model_401');
    expect(kase.sends.map((s) => s.notSent ?? null)).toEqual([null, 'halted']);
    expect(kase.searches.map((s) => s.notSent)).toEqual(['halted']);
  });
  it('while forms move side by side, one bad moment does not halt a run (six model errors, three search errors); two in a row do; an answer between starts the count again', async () => {
    expect(HALT_AFTER).toEqual({ oneForm: { model: 4, search: 3 }, sideBySide: { model: 12, search: 6 } });
    const sideBySide = () => Object.assign(kaseOf(), { phase: 'form' });
    const busy = async () => { throw Object.assign(new Error('Overloaded'), { status: 529 }); };
    await inCase(sideBySide(), async () => {
      const ask = async (n) => { for (let i = 0; i < n; i += 1) await sendThroughSeam(body(), {}, null).catch(() => {}); };
      seam.transport = busy;
      await ask(11);
      expect(seam.halt).toBeNull();
      seam.transport = async () => answer();
      await ask(1);
      seam.transport = busy;
      await ask(11);
      expect(seam.halt).toBeNull();
      await ask(1);
      expect(seam.halt).toBe('model_errors_in_a_row');
    });
    resetRun();
    seam.searchTransport = async () => { throw new Error('Exa API error 503: busy'); };
    await inCase(sideBySide(), async () => { for (let i = 0; i < 6; i += 1) { expect(seam.halt).toBeNull(); await searchThroughSeam({ query: 'q' }, {}, null).catch(() => {}); } });
    expect(seam.halt).toBe('search_errors_in_a_row');
  });
  it('where one form moves at a time, an outage halts the run sooner: four model errors, three search errors, over as many cases', async () => {
    for (const part of ['read', 'first_look', 'filled_form']) {
      resetRun();
      seam.transport = async () => { throw Object.assign(new Error('Overloaded'), { status: 529 }); };
      for (let i = 0; i < 4; i += 1) { expect(seam.halt, part).toBeNull(); await inCase(newCase({ id: `S${i + 1}`, part, run: 1 }), () => sendThroughSeam(body(), {}, null)).catch(() => {}); }
      expect(seam.halt, part).toBe('model_errors_in_a_row');
    }
    resetRun();
    seam.searchTransport = async () => { throw new Error('Exa API error 503: busy'); };
    for (let i = 0; i < 3; i += 1) { expect(seam.halt).toBeNull(); await inCase(kaseOf(), () => searchThroughSeam({ query: 'q' }, {}, null)).catch(() => {}); }
    expect(seam.halt).toBe('search_errors_in_a_row');
  });
  it('a vendor that charges more than its largest halts the run', async () => {
    seam.transport = async () => answer({ input_tokens: 900_000, output_tokens: 1 });
    await inCase(kaseOf(), () => sendThroughSeam(body(), {}, null));
    expect(seam.halt).toBe('model_over_largest');
    resetRun();
    seam.searchTransport = async () => ({ results: [], costDollars: { total: 0.07 } });
    await inCase(kaseOf(), () => searchThroughSeam({ query: 'q' }, {}, null));
    expect(seam.halt).toBe('search_over_largest');
  });
});

describe('whose call it is', () => {
  it('a call lands on its own case and form, however late it ends', async () => {
    const held = gate();
    seam.transport = held.send;
    const [one, two] = [kaseOf('W1'), newCase({ id: 'F2', part: 'first_look', run: 2 })];
    const late = inCase(one, () => inForm({ sessionId: 'a', stepId: 'x' }, () => sendThroughSeam(body(), {}, null)));
    await settled();
    seam.transport = async () => answer();
    await inCase(two, () => sendThroughSeam(body(), {}, null));
    held.open[0].go();
    await late;
    expect([one.sends.length, two.sends.length]).toEqual([1, 1]);
    expect(seam.ledger.state.lines.map((l) => [l.id, l.part, l.run, l.sessionId])).toEqual([['F2', 'first_look', 2, null], ['W1', 'whole_run', 1, 'a']]);
  });
  it('a call outside every case is not sent, and halts the run; a form\'s step outside a case is refused', async () => {
    let reached = 0;
    seam.transport = async () => { reached += 1; return answer(); };
    await expect(sendThroughSeam(body(), {}, null)).rejects.toThrow('not sent (no_case)');
    expect([reached, seam.halt]).toEqual([0, 'no_case']);
    expect(() => inForm({ sessionId: 'a' }, () => 1)).toThrow('outside every case');
    expect(contextNow()).toBeNull();
  });
  it('a ledger\'s line holds ids, codes and counts: no words of a request or an answer', async () => {
    seam.transport = async () => ({ ...answer(), content: [{ type: 'text', text: 'WORDS OF AN ANSWER' }] });
    const said = 'WORDS OF A REQUEST';
    await inCase(kaseOf(), async () => { await sendThroughSeam(body({ messages: [{ role: 'user', content: said }] }), {}, null); await searchThroughSeam({ query: said }, {}, null); });
    expect(JSON.stringify(seam.ledger.state)).not.toMatch(/WORDS/);
  });
  it('a request\'s kind is read from what its answer must hold', () => {
    const of = (...keys) => kindOfBody({ output_config: { format: { schema: { properties: Object.fromEntries(keys.map((k) => [k, {}])) } } } });
    expect([of('reading'), of('sellers', 'candidates'), of('flow', 'candidates'), of('links'), of('question', 'wrongIf', 'findings'), of('question', 'wrongIf'), of('plainTest', 'plainQuestion', 'end'), of()]).toEqual(['read', 'area', 'find', 'link', 'fill', 'retry', 'other', 'other']);
    // the plain wording's, in the app's own two shapes and its own room (with no room said, above, it is a call this harness does not know)
    for (const schema of [PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION]) expect(kindOfBody({ max_tokens: PLAIN_OUTPUT_TOKENS, output_config: { format: { schema } } })).toBe('wording');
  });
  it('the plain wording\'s call counts under the cap like every other: its largest charge is set aside before it is sent, what it cost is counted on its own form, and with no room for it it is not sent', async () => {
    const wording = body({ max_tokens: PLAIN_OUTPUT_TOKENS, output_config: { format: { type: 'json_schema', schema: PLAIN_SCHEMA_BOTH } } });
    const largest = largestModelUsdOf(wording);
    const send = () => inCase(kaseOf(), () => inForm({ sessionId: 'a', stepId: 'x' }, () => sendThroughSeam(wording, {}, null)));
    const held = gate();
    seam.transport = held.send;
    const sent = send();
    await settled();
    expect([held.open.length, seam.ledger.state.reservedMicros, seam.ledger.state.spentMicros]).toEqual([1, Math.ceil(largest * 1e6 - 1e-6), 0]);
    held.open[0].go();
    await sent;
    const [line] = seam.ledger.state.lines;
    expect([seam.ledger.state.reservedMicros, seam.ledger.state.spentMicros, line.kind, line.sessionId]).toEqual([0, line.micros, 'wording', 'a']);
    expect(line.micros).toBeGreaterThan(0);
    // a cap with less room than its largest charge
    resetRun();
    seam.ledger = makeLedger(largest * 0.9);
    await expect(send()).rejects.toThrow('model call not sent (cap_usd)');
    expect([held.open.length, seam.halt, seam.ledger.state.notSent.map((l) => l.kind)]).toEqual([1, 'cap_usd', ['wording']]);
  });
});

describe('the guard', () => {
  const MODEL_URL = 'https://api.anthropic.com/v1/messages';
  const SEARCH_URL = 'https://api.exa.ai/search';
  const targetOf = () => { const sent = []; return { sent, fetch: async (url, init) => { sent.push([typeof url === 'string' ? url : url.url, init?.redirect ?? null]); return 'ok'; } }; };

  it('two hosts, the market vendor\'s not one of them; every other address is refused and halts the run', async () => {
    expect(ALLOWED_HOSTS).toEqual([MODEL_HOST, SEARCH_HOST]);
    expect(ALLOWED_HOSTS).toEqual(['api.anthropic.com', 'api.exa.ai']);
    const target = targetOf();
    const guard = installFetchGuard(ALLOWED_HOSTS, target);
    const bad = ['https://eodhd.com/api/eod-bulk-last-day/US', 'http://api.anthropic.com/v1/messages', 'https://api.anthropic.com.evil.test/v1', 'https://firestore.googleapis.com/v1/x', 'https://api.exa.ai:8443/search', 'not an address'];
    for (const url of bad) {
      resetRun();
      seam.transport = () => target.fetch(url);
      await expect(inCase(kaseOf(), () => sendThroughSeam(body(), {}, null)), url).rejects.toThrow('is refused');
      expect(seam.halt, url).toBe('guard_refused');
    }
    expect([target.sent, guard.tally.allowed, guard.tally.refused.length]).toEqual([[], 0, bad.length]);
    guard.undo();
    expect(await target.fetch('https://example.com/x')).toBe('ok');
  });

  it('one cap check, one request: a second on the same ticket, one on the other host\'s, one with none, and one after its call ended are refused', async () => {
    const target = targetOf();
    installFetchGuard(ALLOWED_HOSTS, target);
    const kase = kaseOf();
    await expect(target.fetch(MODEL_URL)).rejects.toThrow('no cap check of its own');
    resetRun();
    seam.transport = async () => { await target.fetch(MODEL_URL); return target.fetch(MODEL_URL); };
    await expect(inCase(kase, () => sendThroughSeam(body(), {}, null))).rejects.toThrow('no cap check of its own');
    expect(seam.halt).toBe('guard_no_cap_check');
    resetRun();
    seam.transport = () => target.fetch(SEARCH_URL);
    await expect(inCase(kase, () => sendThroughSeam(body(), {}, null))).rejects.toThrow('no cap check of its own');
    resetRun();
    seam.transport = async () => answer();
    await inCase(kase, async () => {
      await sendThroughSeam(body(), {}, null);
      await expect(target.fetch(MODEL_URL)).rejects.toThrow('no cap check of its own');
    });
    expect(target.sent).toEqual([[MODEL_URL, 'error']]);
  });

  it('THREE CALLS IN FLIGHT, EACH ITS OWN TICKET: made side by side, asked for in another order, one of them a search; each passes once and no redirect is followed', async () => {
    const target = targetOf();
    const guard = installFetchGuard(ALLOWED_HOSTS, target);
    const waits = [];
    const wait = () => new Promise((r) => { waits.push(r); });
    seam.transport = async () => { await wait(); await target.fetch(MODEL_URL, { redirect: 'follow' }); return answer(); };
    seam.searchTransport = async () => { await wait(); await target.fetch(SEARCH_URL); return { results: [], costDollars: { total: 0.005 } }; };
    await inCase(kaseOf(), async () => {
      const all = [
        inForm({ sessionId: 'a' }, () => sendThroughSeam(body(), {}, null)), inForm({ sessionId: 'b' }, () => searchThroughSeam({ query: 'q' }, {}, null)), inForm({ sessionId: 'c' }, () => sendThroughSeam(body(), {}, null)),
      ];
      await settled();
      expect(waits).toHaveLength(3);
      for (const go of waits.reverse()) { go(); await settled(); }
      await Promise.all(all);
    });
    expect(target.sent).toEqual([[MODEL_URL, 'error'], [SEARCH_URL, 'error'], [MODEL_URL, 'error']]);
    expect([guard.tally.allowed, guard.tally.refused, seam.halt]).toEqual([3, [], null]);
  });

  it('a call that ended leaves its unused ticket to no other: the next request in the same case needs its own', async () => {
    const target = targetOf();
    installFetchGuard(ALLOWED_HOSTS, target);
    let leftOver = null;
    // a fake that answers without a request leaves its ticket unused; what it started asks after the call has ended
    seam.transport = async () => { leftOver = (async () => { await settled(); await settled(); return target.fetch(MODEL_URL).catch((err) => err.message); })(); return answer(); };
    await inCase(kaseOf(), () => sendThroughSeam(body(), {}, null));
    expect(await leftOver).toContain('no cap check of its own');
    expect(target.sent).toEqual([]);
  });

  it('a dry run lets no host through', async () => {
    const target = targetOf();
    installFetchGuard([], target);
    seam.transport = () => target.fetch(MODEL_URL);
    await expect(inCase(kaseOf(), () => sendThroughSeam(body(), {}, null))).rejects.toThrow('is refused');
    expect(target.sent).toEqual([]);
  });
});

describe('the offered directions\' own seams', () => {
  it('are another object: nothing here writes to them', async () => {
    const before = JSON.stringify(offered.seam);
    await inCase(kaseOf(), async () => { await sendThroughSeam(body(), {}, null); await searchThroughSeam({ query: 'q' }, {}, null); });
    expect(offered.seam).not.toBe(seam);
    expect(JSON.stringify(offered.seam)).toBe(before);
  });
});
