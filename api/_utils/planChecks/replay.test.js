// api/_utils/planChecks/replay.test.js
//
// THE REPLAY (beta task 3.2, session 1; the build prompt's section 3.2): made-up plans, nights and readings, the
// model's answers canned, and the expected result of each written out by hand in __fixtures__/replayCases.js. This
// file only walks the cases and compares; it computes no expectation. Case 30 (the wake job's second run meeting a
// check) is wakeRunMeets.test.js, on the wake store's own fixture.
//
// The two numbers the replay prints for the report are held here against the hand count, and this file prints the
// line that says them each time it runs.

import { describe, it, expect, beforeAll } from 'vitest';
import { REPLAY_CASES, EXPECTED_SUMMARY } from './__fixtures__/replayCases.js';
import { runChain, summaryOf, summaryLineOf, lineOfCase, inputsOfCase, cannedPaidStepOf, runCase } from './replay.js';
import { LINES } from './lines.js';

/** What a check answered, in the fixture's own words. */
const saidOf = (out, e) => (out.ran
  ? {
    result: out.result, reason: out.reason, ...(e.refused === undefined ? {} : { refused: out.record.refusedClaim }), paidSteps: out.paidSteps,
    health: [out.health.after.state, out.health.after.strainedChecks, out.health.after.calmChecks], ended: out.ends !== null,
    nextCheck: out.nextCheck?.ok ? out.nextCheck.date : null, line: out.line?.text ?? null, lineBy: out.line?.by ?? null,
    gaps: out.record.gaps.map((g) => g.code), known: out.known.add !== null, update: out.update !== null,
    // which headlines a finished reading has seen: a set, so its order is not part of the claim
    ...(e.seenNews === undefined ? {} : { seenNews: [...out.carry.seen.news].sort() }),
  }
  : { ran: false, why: out.why, ...(e.checkId === undefined ? {} : { checkId: out.checkId }) });

const rowsByCase = new Map();
beforeAll(async () => {
  for (const def of REPLAY_CASES) rowsByCase.set(def.id, await runChain(def));
});

describe('the replay: each case, each night, against the result written by hand', () => {
  it('holds the 29 cases of the pure check, each with a title and an expectation for every night', () => {
    expect(REPLAY_CASES.map((c) => c.id)).toEqual(Array.from({ length: 29 }, (_, k) => String(k + 1).padStart(2, '0')));
    for (const def of REPLAY_CASES) {
      expect(def.title.length, def.id).toBeGreaterThan(10);
      expect(def.nights.length, def.id).toBeGreaterThan(0);
      for (const n of def.nights) expect(n.expect, `${def.id} ${n.night}`).toBeTypeOf('object');
    }
  });

  for (const def of REPLAY_CASES) {
    describe(`case ${def.id}: ${def.title}`, () => {
      def.nights.forEach((n, k) => {
        it(`night ${k + 1} of ${def.nights.length}, ${n.night}`, () => {
          const { out } = rowsByCase.get(def.id)[k];
          const expected = n.expect.seenNews === undefined ? n.expect : { ...n.expect, seenNews: [...n.expect.seenNews].sort() };
          expect(saidOf(out, n.expect)).toEqual(expected);
        });
      });
    });
  }
});

describe('what holds on every replayed check', () => {
  const all = () => REPLAY_CASES.flatMap((def) => rowsByCase.get(def.id).map((row, k) => ({ def, n: def.nights[k], ...row })));
  const ran = () => all().filter((r) => r.out.ran);

  it('a plan ends only on the price path: every ended plan has a price hit that code recorded, and no model was asked', () => {
    const ended = ran().filter((r) => r.out.ends !== null);
    expect(ended.map((r) => r.def.id)).toEqual(['07', '09']);
    for (const r of ended) {
      expect(r.out.result).toBe('wrong_if');
      expect(r.out.ends).toMatchObject({ by: 'code', reason: 'wrong_if_price' });
      expect(r.out.record.decisions.find((d) => d.step === 'price')).toMatchObject({ code: 'hit' });
      expect(r.calls).toEqual([]);
      expect(r.out.health.after.state).toBe('broken');
    }
    // and wherever a model answered "strained" or "the wrong-if was met", the plan goes on
    const claimed = ran().filter((r) => r.out.record.paid.some((p) => ['strained', 'wrong_if_claim'].includes(p.verdict)));
    expect(claimed.map((r) => r.def.id).sort()).toEqual(['04', '12', '15', '19']);
    for (const r of claimed) expect([r.out.ends, r.out.result, r.out.health.after.state]).toEqual([null, 'strained', 'strained']);
  });

  it('no check that ran is paid more than two steps, and one that ran not at all asked for nothing', () => {
    for (const r of all()) {
      expect(r.calls.length, r.def.id).toBeLessThanOrEqual(2);
      if (!r.out.ran) expect(r.calls, r.def.id).toEqual([]);
      else expect(r.out.record.paid.length, r.def.id).toBe(r.calls.length);
    }
  });

  it('words a check removed are nowhere in what it returns: not in the record, the update, the line or a known entry', () => {
    const withAbsent = all().filter((r) => Array.isArray(r.n.absent));
    expect(withAbsent.map((r) => r.def.id)).toEqual(['15']);
    for (const r of withAbsent) {
      const text = JSON.stringify(r.out);
      for (const words of r.n.absent) expect(text.includes(words), words).toBe(false);
      // what is kept of it: why, how long, and a hash
      const removed = r.out.record.paid.find((p) => p.step === 'two').removed;
      expect(removed).toEqual([{ code: 'forbidden', length: expect.any(Number), hash: expect.stringMatching(/^[0-9a-f]{64}$/) }]);
    }
    // and a refused claim's quote and sentence are kept nowhere either
    for (const id of ['13', '14']) {
      const [{ out }] = rowsByCase.get(id);
      const text = JSON.stringify(out);
      expect(text.includes('Deere will close three factories')).toBe(false);
      expect(text.includes('Deere dealers said farms cancelled')).toBe(false);
      expect(out.update.line.code).toBe('gap_reading');
    }
  });

  it('every line code wrote is one of the approved lines, and every model line passed the paid step\'s checks', () => {
    for (const r of ran()) {
      if (r.out.line === null) continue;
      if (r.out.line.by === 'code') expect(Object.keys(LINES), r.def.id).toContain(r.out.line.code);
      else {
        expect(r.out.line.by).toBe('model');
        expect(r.out.record.paid.find((p) => p.step === 'two')).toMatchObject({ sentence: 'passed', removed: [] });
      }
    }
  });

  it('every record can be replayed: the plan and night, the wakes, what was read, each decision with its reason and rule version, and each paid step', () => {
    for (const r of ran()) {
      const rec = r.out.record;
      expect(rec).toMatchObject({ schema: 'fantasytrades.check/1', ruleVersion: 'plan-check/1', planId: `plan-${r.def.id}`, night: r.n.night, nightCloseIso: `${r.n.night}T21:00:00.000Z` });
      expect(rec.planRev).toBeGreaterThan(0);
      expect(rec.wakes.map((w) => w.reason)).toEqual(r.n.wokenBy);
      expect(rec.inputs.prices.sessions).toEqual(r.n.prices.sessions);
      expect(rec.decisions.map((d) => d.step)).toEqual(expect.arrayContaining(['price', 'reports', 'news', 'moves', 'paid', 'result', 'health', 'known', 'next_check']));
      for (const d of rec.decisions) expect(d).toMatchObject({ code: expect.any(String), facts: expect.any(Object), ruleVersion: 'plan-check/1' });
      for (const p of rec.paid) {
        expect(p.promptVersion).toMatch(/^plan-check-(one|two)\/1:[0-9a-f]{12}$/);
        if (p.called) expect(p).toMatchObject({ model: 'canned', costUsd: expect.any(Number) });
      }
      expect(rec.moves).toMatchObject({ to: r.n.night, stock: expect.any(Object), fund: expect.any(Object), market: expect.any(Object) });
      // a record carries no article text whole: each headline is its title, link, length and hash
      for (const item of rec.inputs.news.items) expect(Object.keys(item).sort()).toEqual(['bodyCut', 'bodyHash', 'bodyLength', 'handed', 'id', 'new', 'publishedAt', 'source', 'title', 'url']);
    }
  });

  it('the update a player gets carries the three moves side by side, and none when the plan stays strained with nothing to say', () => {
    for (const r of ran()) {
      if (r.out.update === null) {
        // no update: a strained plan's quiet check, or a check with no line that fits it and no item to show
        if (r.out.line !== null) expect([r.out.result, r.out.health.after.state], r.def.id).toEqual(['quiet', 'strained']);
        else expect(r.out.items, r.def.id).toEqual([]);
        continue;
      }
      expect(r.out.update).toMatchObject({ schema: 'fantasytrades.update/1', checkId: r.out.checkId, result: r.out.result, line: r.out.line === null ? null : { text: r.out.line.text, by: r.out.line.by } });
      expect(Object.keys(r.out.update.moves).sort()).toEqual(['from', 'fund', 'market', 'stock', 'to']);
      // no difference between the three is computed, and no cause is written
      expect(JSON.stringify(r.out.update.moves)).not.toMatch(/diff|excess|relative|because|cause/i);
    }
  });

  it('a data_gap update still shows the items that were found (ruling 7)', () => {
    for (const id of ['13', '14', '16', '17', '28']) {
      const [{ out }] = rowsByCase.get(id);
      expect(out.result, id).toBe('data_gap');
      expect(out.update.items.map((i) => i.kind), id).toEqual(['headline']);
      expect(out.update.items[0]).toMatchObject({ title: expect.any(String), url: expect.stringMatching(/^https:/), publication: 'finance.example.com', publishedDate: '2027-02-11' });
    }
  });

  it('a lost call is settled at what was set aside, marked as cost unknown, and no second call is asked for', () => {
    const [{ out, calls }] = rowsByCase.get('28');
    expect(calls).toEqual([{ step: 'one', lost: true }]);
    expect(out.record.paid).toMatchObject([{ step: 'one', called: true, ok: false, failed: 'call_lost', costUsd: 0.008, costUnknown: true }]);
  });

  it('woken for a move with one search: step two is handed what the search found and nothing else is paid', () => {
    const [{ out, calls }] = rowsByCase.get('29');
    expect(calls.map((c) => c.step)).toEqual(['two']);
    expect(calls[0].search).toEqual({ symbol: 'DE', question: 'Why did Deere & Company (DE) shares move on 2027-02-12?' });
    expect(out.record.paid[0]).toMatchObject({ searched: true, searchFor: 'move:2027-02-12', verdict: 'none' });
    expect(out.record.paid[0].handed.map((h) => h.kind)).toEqual(['move', 'found']);
  });
});

describe('the two numbers the replay prints', () => {
  it('are the hand count: the share of its checks that paid nothing, and paid steps per check', () => {
    const outs = REPLAY_CASES.flatMap((def) => rowsByCase.get(def.id).map((r) => r.out));
    const s = summaryOf(outs);
    expect({ checks: s.checks, notRun: s.notRun, paidNothing: s.paidNothing, paidSteps: s.paidSteps }).toEqual(EXPECTED_SUMMARY);
    // 28 of 42, and 23 over 42
    expect(s.shareThatPaidNothing).toBeCloseTo(0.6667, 4);
    expect(s.paidStepsPerCheck).toBeCloseTo(0.5476, 4);
    expect(summaryOf([])).toMatchObject({ checks: 0, shareThatPaidNothing: null, paidStepsPerCheck: null });
    // the line the replay prints for the report
    expect(summaryLineOf(s)).toBe('42 checks ran. 28 paid nothing: 66.7% of them. 23 paid steps in all: 0.55 a check.');
    expect(summaryLineOf(summaryOf([]))).toBe('No check ran.');
    // printed for the report (the build prompt's section 3.2)
    console.log(`plan-check replay: ${summaryLineOf(s)}`);
  });
});

describe('the case runner itself (the Gate B sitting uses the same path)', () => {
  const def = REPLAY_CASES.find((c) => c.id === '04');
  const c = { caseId: 'k3-91c0', symbols: [], ...def.nights[0], plan: def.plan, lastCheck: def.lastCheck };
  it('prints one line for a case with the fields the case shape names, and never a refused text', async () => {
    const { paidStep } = cannedPaidStepOf({ canned: def.nights[0].canned });
    const out = await runCase(c, paidStep);
    const line = lineOfCase(c, out, { pass: 2 });
    expect(Object.keys(line).sort()).toEqual([
      'caseId', 'costUsd', 'elapsedMs', 'flaggedItemIds', 'gaps', 'healthAfter', 'healthBefore', 'itemId', 'knownAdded', 'line', 'lineBy', 'model',
      'newItemIds', 'nextCheck', 'paidSteps', 'pass', 'planEnded', 'quote', 'ran', 'reason', 'refused', 'result', 'verdict',
    ]);
    expect(line).toMatchObject({
      caseId: 'k3-91c0', pass: 2, model: 'canned', result: 'strained', reason: 'model_strained', paidSteps: 2,
      newItemIds: ['report:DE:2027-01-31:2027-02-11', 'e1'], flaggedItemIds: ['report:DE:2027-01-31:2027-02-11', 'e1'], verdict: 'strained', itemId: 'e1',
      refused: null, lineBy: 'model', planEnded: false, nextCheck: '2027-02-12', knownAdded: true,
    });
  });
  it('a headline the news reader\'s own filter drops never reaches the check', () => {
    const other = REPLAY_CASES.find((x) => x.id === '02');
    const inputs = inputsOfCase({ caseId: 'x', symbols: [], ...other.nights[0], plan: other.plan, lastCheck: other.lastCheck });
    expect(inputs.readings.news.items).toEqual([]);
    // the same item with a title that names the ticker in a ticker form is kept
    const kept = inputsOfCase({ caseId: 'x', symbols: [], ...other.nights[0], items: [{ ...other.nights[0].items[0], title: 'Caterpillar and Deere (DE) both raise dividends' }], plan: other.plan, lastCheck: other.lastCheck });
    expect(kept.readings.news.items.map((i) => i.newsId)).toEqual(['o1']);
  });
  it('a case that should pay nothing fails loudly if a paid step is asked for with no answer written', async () => {
    const { paidStep } = cannedPaidStepOf({ canned: {} });
    await expect(runCase(c, paidStep)).rejects.toThrow(/step one was asked for/);
  });
  it('refuses a case with no id, night or plan', () => {
    for (const bad of [null, {}, { caseId: 'a', night: '2027-02-11' }, { caseId: 'a', night: 'soon', plan: {} }]) expect(() => inputsOfCase(bad)).toThrow(TypeError);
  });
});
