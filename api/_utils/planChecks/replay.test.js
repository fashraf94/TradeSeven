// api/_utils/planChecks/replay.test.js
//
// THE REPLAY (beta task 3.2, session 1; the build prompt's section 3.2): made-up plans, nights and readings, the
// model's answers canned, and the expected result of each written out by hand in __fixtures__/replayCases.js. This
// file only walks the cases and compares; it computes no expectation. Case 30 (the wake job's second run meeting a
// check) is wakeRunMeets.test.js, on the wake store's own fixture. Cases 31 to 34 were added by hand after the
// rulings on session 1 (22 Dec 2026), and cases 10 and 21 rewritten by hand for them.
//
// The two numbers the replay prints for the report are held here against the hand count, and this file prints the
// line that says them each time it runs.

import { describe, it, expect, beforeAll } from 'vitest';
import { REPLAY_CASES, EXPECTED_SUMMARY, SESSION_1_SUMMARY } from './__fixtures__/replayCases.js';
import { runChain, summaryOf, summaryLineOf, lineOfCase, inputsOfCase, cannedPaidStepOf, runCase, lastOfCase, lastCheckCarriedOf } from './replay.js';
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
    // the flag that says whether the price test is running, and the items shown, where a case states them
    ...(e.priceTest === undefined ? {} : { priceTest: out.priceTest }),
    ...(e.items === undefined ? {} : { items: out.items.map((i) => i.id) }),
  }
  : { ran: false, why: out.why, ...(e.checkId === undefined ? {} : { checkId: out.checkId }) });

const rowsByCase = new Map();
// a chain that stops (a paid step asked for with no canned answer) is named by a row of its own, and the other cases still run
const chainsStopped = [];
beforeAll(async () => {
  for (const def of REPLAY_CASES) {
    try {
      rowsByCase.set(def.id, await runChain(def));
    } catch (e) {
      chainsStopped.push({ id: def.id, why: String(e?.message ?? e).slice(0, 120) });
      rowsByCase.set(def.id, []);
    }
  }
});

describe('the replay runs every case to its end', () => {
  it('no chain stops part of the way: every night of every case ran or was refused by the check itself', () => {
    expect(chainsStopped).toEqual([]);
    expect(REPLAY_CASES.map((def) => [def.id, rowsByCase.get(def.id).length])).toEqual(REPLAY_CASES.map((def) => [def.id, def.nights.length]));
  });
});

describe('the replay: each case, each night, against the result written by hand', () => {
  it('holds the 29 cases of session 1 and the four added after its rulings, each with a title and an expectation for every night', () => {
    expect(REPLAY_CASES.map((c) => c.id)).toEqual([...Array.from({ length: 29 }, (_, k) => String(k + 1).padStart(2, '0')), '31', '32', '33', '34']);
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
    expect(claimed.map((r) => r.def.id).sort()).toEqual(['04', '12', '15', '19', '33']);
    for (const r of claimed) expect([r.out.ends, r.out.result, r.out.health.after.state]).toEqual([null, 'strained', 'strained']);
  });

  it('no check that ran is paid more than two steps, and one that ran not at all asked for nothing', () => {
    for (const r of all()) {
      expect(r.calls.length, r.def.id).toBeLessThanOrEqual(2);
      if (!r.out.ran) expect(r.calls, r.def.id).toEqual([]);
      else expect(r.out.record.paid.length, r.def.id).toBe(r.calls.length);
    }
  });

  it('words a check removed, or did not judge, are nowhere in what it returns: not in the record, the update, the line or a known entry', () => {
    const withAbsent = all().filter((r) => Array.isArray(r.n.absent));
    // what became of each, written by hand: advice words, removed; a sentence about a report, not judged (its line is code's)
    const became = {
      15: { sentence: 'removed', removed: [{ code: 'forbidden', length: expect.any(Number), hash: expect.stringMatching(/^[0-9a-f]{64}$/) }] },
      33: { sentence: 'report_line_is_codes', removed: [] },
    };
    expect(withAbsent.map((r) => r.def.id)).toEqual(['15', '33']);
    for (const r of withAbsent) {
      const text = JSON.stringify(r.out);
      for (const words of r.n.absent) expect(text.includes(words), words).toBe(false);
      // what is kept of one that was removed: why, how long, and a hash
      const { sentence, removed } = r.out.record.paid.find((p) => p.step === 'two');
      expect({ sentence, removed }, r.def.id).toEqual(became[r.def.id]);
    }
    // and on every case whose verdict rests on a report, the sentence is that one state and the line is code's
    const onReport = ran().filter((r) => r.out.record.paid.some((p) => p.step === 'two' && String(p.itemId ?? '').includes('|')));
    expect(onReport.map((r) => r.def.id)).toEqual(['03', '22', '33']);
    for (const r of onReport) expect([r.out.record.paid[1].sentence, r.out.line.by, r.out.line.code.endsWith('_report')], r.def.id).toEqual(['report_line_is_codes', 'code', true]);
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
        // no update in the replay: only a strained plan's quiet check with no move to state, and the record names it
        expect([r.out.result, r.out.health.after.state, r.out.record.updateNotSent], `${r.def.id} ${r.n.night}`).toEqual(['quiet', 'strained', 'strained_quiet']);
        continue;
      }
      // every update has a line (ruling 8 on session 1), and the record of a check that sent one says so
      expect(r.out.line, `${r.def.id} ${r.n.night}`).not.toBe(null);
      expect(r.out.record.updateNotSent, `${r.def.id} ${r.n.night}`).toBe(null);
      expect(r.out.update).toMatchObject({ schema: 'fantasytrades.update/1', checkId: r.out.checkId, result: r.out.result, line: { text: r.out.line.text, by: r.out.line.by, code: r.out.line.code } });
      expect(r.out.update.line.text.length, `${r.def.id} ${r.n.night}`).toBeGreaterThan(0);
      // the flag that the price test is or is not running is on every update of a plan with a price wrong-if, and on no other
      expect(r.out.update.priceTest === null, `${r.def.id} ${r.n.night}`).toBe(r.def.plan.wrongIf.check !== 'price');
      expect(r.out.record.priceTest, `${r.def.id} ${r.n.night}`).toEqual(r.out.update.priceTest);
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

  it('a reading given up after three failures: the fourth check asks for nothing and shows the headline by its title, publication, date and link, with no quote (ruling 11 on session 1)', () => {
    const rows = rowsByCase.get('34');
    expect(rows.map((r) => r.calls.map((c) => c.step))).toEqual([['one', 'two'], ['one'], ['one'], []]);
    const { out } = rows[3];
    expect(out.update.items).toEqual([{ kind: 'headline', id: 'u1', title: 'Deere (DE) dealers report cancelled spring tractor orders', url: 'https://finance.example.com/made-up/u1', source: 'finance.example.com', publication: 'finance.example.com', publishedDate: '2027-02-11' }]);
    expect(out.update.line).toEqual({ text: 'This check could not finish its reading.', by: 'code', code: 'gap_reading_short' });
    // named in the record as not read, and why: three failed readings, the last a failed turn
    expect(out.record.gaps).toEqual([{ code: 'reading_given_up', things: [{ id: 'u1', kind: 'headline', failed: 3, why: 'timeout' }], result: true, forward: false, standing: false, run: null }]);
    // what each failed check left for the next: the count on the headline, and why it failed last
    expect(rows.map((r) => r.out.carry.unread)).toEqual([{ u1: { failed: 1, why: 'claim_refused' } }, { u1: { failed: 2, why: 'answer_unreadable' } }, { u1: { failed: 3, why: 'timeout' } }, {}]);
    // the printed line names the thing given up by itself, and not among the new ones
    expect(rows.map((r) => lineOfCase(r.c, r.out, { pass: 1 })).map((l) => [l.newItemIds, l.givenUpItemIds])).toEqual([[['u1'], []], [['u1'], []], [['u1'], []], [[], ['u1']]]);
  });

  it('a price test that cannot run is said by one check only; every later check records it as standing (ruling 2 on session 1)', () => {
    const rows = rowsByCase.get('31');
    expect(rows.map((r) => r.out.line.code)).toEqual(['price_test_stopped', null, 'quiet']);
    expect(rows.map((r) => r.out.record.gaps.map((g) => [g.code, g.result, g.standing]))).toEqual([[['price_split_no_ratio', true, false]], [['price_split_no_ratio', false, true]], [['price_split_no_ratio', false, true]]]);
    expect(rows.map((r) => r.out.carry.priceStopped)).toEqual(Array.from({ length: 3 }, () => ({ why: 'price_split_no_ratio', since: '2027-02-10' })));
    // the read-through on the later check returns the strained plan to holding, and its update says both
    expect(rows[1].out.update).toMatchObject({ result: 'read_through', health: { before: 'strained', after: 'holding' }, priceTest: { running: false, why: 'price_split_no_ratio', since: '2027-02-10' } });
  });

  it('the check that returns a strained plan to holding sends its update once, with the health change on it (ruling 10 on session 1)', () => {
    const rows = rowsByCase.get('21');
    expect(rows.map((r) => r.out.update === null)).toEqual([true, true, true, true, false]);
    expect(rows[4].out.update).toMatchObject({ result: 'quiet', health: { before: 'strained', after: 'holding' }, line: { by: 'code', code: 'back_to_holding' } });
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
    // 32 of 51, and 31 over 51
    expect(s.shareThatPaidNothing).toBeCloseTo(0.6275, 4);
    expect(s.paidStepsPerCheck).toBeCloseTo(0.6078, 4);
    expect(summaryOf([])).toMatchObject({ checks: 0, shareThatPaidNothing: null, paidStepsPerCheck: null });
    // the line the replay prints for the report
    expect(summaryLineOf(s)).toBe('51 checks ran. 32 paid nothing: 62.7% of them. 31 paid steps in all: 0.61 a check.');
    expect(summaryLineOf(summaryOf([]))).toBe('No check ran.');
    // the 29 cases of session 1 alone: the rulings on session 1 did not move their two numbers (28 of 42, 23 over 42)
    const first = summaryOf(REPLAY_CASES.filter((def) => Number(def.id) <= 29).flatMap((def) => rowsByCase.get(def.id).map((r) => r.out)));
    expect({ checks: first.checks, notRun: first.notRun, paidNothing: first.paidNothing, paidSteps: first.paidSteps }).toEqual(SESSION_1_SUMMARY);
    expect(summaryLineOf(first)).toBe('42 checks ran. 28 paid nothing: 66.7% of them. 23 paid steps in all: 0.55 a check.');
    // printed for the report (the build prompt's section 3.2)
    console.log(`plan-check replay: ${summaryLineOf(s)}`);
    console.log(`plan-check replay, the 29 cases of session 1 alone: ${summaryLineOf(first)}`);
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
      'caseId', 'costUsd', 'elapsedMs', 'flaggedItemIds', 'gaps', 'givenUpItemIds', 'healthAfter', 'healthBefore', 'itemId', 'knownAdded', 'line', 'lineBy', 'model',
      'newItemIds', 'nextCheck', 'paidSteps', 'pass', 'planEnded', 'priceTest', 'quote', 'ran', 'reason', 'refused', 'result', 'updateNotSent', 'updateSent', 'verdict',
    ]);
    expect(line).toMatchObject({
      caseId: 'k3-91c0', pass: 2, model: 'canned', result: 'strained', reason: 'model_strained', paidSteps: 2,
      newItemIds: ['report:DE:2027-01-31:2027-02-11', 'e1'], flaggedItemIds: ['report:DE:2027-01-31:2027-02-11', 'e1'], verdict: 'strained', itemId: 'e1',
      refused: null, lineBy: 'model', planEnded: false, nextCheck: '2027-02-12', knownAdded: true, priceTest: null, updateSent: true, updateNotSent: null,
    });
  });
  it('the printed line of a case whose price test cannot run carries the flag, and one of a check that sends nothing says why', async () => {
    const stopped = REPLAY_CASES.find((x) => x.id === '10');
    const s = { caseId: 'k3-10aa', symbols: [], ...stopped.nights[0], plan: stopped.plan, lastCheck: stopped.lastCheck };
    expect(lineOfCase(s, await runCase(s, cannedPaidStepOf({ canned: {} }).paidStep))).toMatchObject({ result: 'data_gap', lineBy: 'code', priceTest: { running: false, why: 'price_split_no_ratio', since: '2027-02-12' }, updateSent: true, updateNotSent: null });
    // a strained plan's quiet check: night 3 of case 11, from what night 2 left
    const rows = rowsByCase.get('11');
    expect(lineOfCase(rows[2].c, rows[2].out)).toMatchObject({ result: 'quiet', priceTest: null, updateSent: false, updateNotSent: 'strained_quiet' });
  });
  it('what a case states of the last check reaches the check, and a chain hands on what the check left: the price stop, the unread counts, the moves given up', async () => {
    const stated = { night: '2027-02-10', seenMoves: ['move:2027-02-09'], priceStopped: { why: 'price_split_no_ratio', since: '2027-02-09' }, unread: { n2: { failed: 2, why: 'timeout' } } };
    const last = lastOfCase(stated, 'DE');
    expect([last.seen.moves, last.priceStopped, last.unread]).toEqual([['move:2027-02-09'], { why: 'price_split_no_ratio', since: '2027-02-09' }, { n2: { failed: 2, why: 'timeout' } }]);
    // what the check is handed is a copy: the case is not changed through it
    last.unread.n2.failed = 9;
    last.priceStopped.why = 'changed';
    last.seen.moves.push('move:2027-02-10');
    expect(stated).toEqual({ night: '2027-02-10', seenMoves: ['move:2027-02-09'], priceStopped: { why: 'price_split_no_ratio', since: '2027-02-09' }, unread: { n2: { failed: 2, why: 'timeout' } } });
    // left out of a case: none
    const bare = lastOfCase({ night: '2027-02-10' }, 'DE');
    expect([bare.seen.moves, bare.priceStopped, bare.unread]).toEqual([[], null, {}]);
    // a chain's next night is handed exactly what the check left
    const carry = { night: '2027-02-11', checkId: 'c', seen: { news: ['a'], reports: [], moves: ['move:2027-02-11'] }, closes: null, priceTestedTo: null, dateReached: false, gapRuns: {}, rested: false, movesSince: '2027-02-11', moveSaid: null, priceStopped: { why: 'price_not_trusted', since: '2027-02-11' }, unread: { a: { failed: 1, why: 'timeout' } } };
    const next = lastOfCase(lastCheckCarriedOf({ ran: true, carry }, null), 'DE');
    expect([next.seen.moves, next.priceStopped, next.unread]).toEqual([['move:2027-02-11'], { why: 'price_not_trusted', since: '2027-02-11' }, { a: { failed: 1, why: 'timeout' } }]);
    // a case that states a move as given up: the move is not new, and nothing is said of it
    const moved = REPLAY_CASES.find((x) => x.id === '25');
    const given = { caseId: 'k3-25aa', symbols: [], ...moved.nights[0], plan: moved.plan, lastCheck: { ...moved.lastCheck, seenMoves: ['move:2027-02-11'] } };
    const out = await runCase(given, cannedPaidStepOf({ canned: {} }).paidStep);
    expect([out.result, out.reason, out.line.code]).toEqual(['quiet', 'nothing_new', 'quiet']);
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
